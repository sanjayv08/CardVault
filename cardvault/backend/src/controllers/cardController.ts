import { Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../utils/prisma.js';
import { ApiError } from '../middlewares/errorHandler.js';
import { AuthRequest } from '../middlewares/auth.js';
import { logActivity, createNotification, generateLuhnNumber, hashCardNumber } from '../utils/helpers.js';

export const getCards = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { status, type, programId } = req.query;
    const user = req.user!;

    const filters: any = {};
    if (status) filters.status = status as string;
    if (type) filters.type = type as string;
    if (programId) filters.programId = programId as string;

    // Route guards
    if (user.role === 'CARDHOLDER') {
      filters.userId = user.id;
    }

    const cards = await prisma.card.findMany({
      where: filters,
      include: {
        user: { select: { id: true, name: true, email: true } },
        program: { select: { id: true, name: true, scheme: true, cardType: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({ success: true, cards });
  } catch (error) {
    next(error);
  }
};

export const getCardById = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const user = req.user!;

    const card = await prisma.card.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true, kycStatus: true } },
        program: { select: { id: true, name: true, scheme: true, cardType: true } },
        transactions: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });

    if (!card) {
      throw new ApiError(404, 'Card not found.');
    }

    if (user.role === 'CARDHOLDER' && card.userId !== user.id) {
      throw new ApiError(403, 'Forbidden. You do not own this card.');
    }

    return res.json({ success: true, card });
  } catch (error) {
    next(error);
  }
};

export const issueCard = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { userId, programId, type, creditLimit, balance, pin } = req.body;
    const adminOrIssuer = req.user!;

    // Verify program exists
    const program = await prisma.cardProgram.findUnique({ where: { id: programId } });
    if (!program) {
      throw new ApiError(404, 'Card program not found.');
    }

    // Verify cardholder exists and has verified KYC
    const cardholder = await prisma.user.findUnique({ where: { id: userId } });
    if (!cardholder) {
      throw new ApiError(404, 'Cardholder not found.');
    }
    if (cardholder.kycStatus !== 'VERIFIED') {
      throw new ApiError(400, 'Cannot issue a card to a customer with unverified KYC.');
    }

    // Generate real Luhn compliant 16-digit card number based on program scheme/BIN
    let bin = '411111'; // default Visa
    if (program.scheme.toLowerCase() === 'mastercard') bin = '522222';
    else if (program.scheme.toLowerCase() === 'rupay') bin = '607111';

    const fullCardNumber = generateLuhnNumber(bin);
    const last4 = fullCardNumber.slice(-4);
    const maskedNumber = `${fullCardNumber.slice(0, 4)}-XXXX-XXXX-${last4}`;
    
    // Hash card number token for storage reference
    const token = hashCardNumber(fullCardNumber);
    
    const expiry = new Date();
    expiry.setFullYear(expiry.getFullYear() + 3); // Valid for 3 years

    const pinHash = pin ? await bcrypt.hash(pin, 10) : null;

    const card = await prisma.card.create({
      data: {
        userId,
        programId,
        type,
        network: program.scheme,
        status: 'PENDING',
        maskedNumber,
        token,
        creditLimit: type === 'Credit' ? (creditLimit ?? program.defaultLimit) : 0,
        balance: type !== 'Credit' ? (balance ?? 0) : 0,
        expiryDate: expiry,
        pinHash,
      },
    });

    await logActivity(adminOrIssuer.id, 'ISSUE_CARD', `Issued card ${maskedNumber} for User ${userId}`);
    await createNotification(userId, `A new ${networkName(program.scheme)} ${type} card (${maskedNumber}) has been issued to you. It is pending activation.`);

    return res.status(201).json({ success: true, message: 'Card issued successfully (PENDING status).', card });
  } catch (error) {
    next(error);
  }
};

export const updateCardStatus = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const requester = req.user!;

    const card = await prisma.card.findUnique({
      where: { id },
      include: { user: true },
    });

    if (!card) {
      throw new ApiError(404, 'Card not found.');
    }

    // Security check
    if (requester.role === 'CARDHOLDER') {
      if (card.userId !== requester.id) {
        throw new ApiError(403, 'Forbidden. You do not own this card.');
      }
      // Cardholder can only freeze/block or unblock their active cards
      // They cannot CLOSED cards manually if closed means deactivated permanently, but can transition active/blocked
      if (status === 'CLOSED') {
        throw new ApiError(403, 'Forbidden. Cardholders cannot permanently close cards. Contact support.');
      }
    }

    const updatedCard = await prisma.card.update({
      where: { id },
      data: { status },
    });

    await logActivity(requester.id, 'UPDATE_CARD_STATUS', `Status of card ${card.maskedNumber} changed from ${card.status} to ${status}`);
    await createNotification(card.userId, `Your Card Vault card ending in ${card.maskedNumber.slice(-4)} status is now ${status}.`);

    return res.json({ success: true, message: `Card status updated to ${status}.`, card: updatedCard });
  } catch (error) {
    next(error);
  }
};

export const updateCardPin = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { pin } = req.body;
    const requester = req.user!;

    const card = await prisma.card.findUnique({ where: { id } });
    if (!card) {
      throw new ApiError(404, 'Card not found.');
    }

    if (requester.role === 'CARDHOLDER' && card.userId !== requester.id) {
      throw new ApiError(403, 'Forbidden. You do not own this card.');
    }

    const pinHash = await bcrypt.hash(pin, 10);
    await prisma.card.update({
      where: { id },
      data: { pinHash },
    });

    await logActivity(requester.id, 'UPDATE_CARD_PIN', `PIN updated for card ${card.maskedNumber}`);
    await createNotification(card.userId, `PIN has been set successfully for card ending in ${card.maskedNumber.slice(-4)}.`);

    return res.json({ success: true, message: 'Card PIN updated successfully.' });
  } catch (error) {
    next(error);
  }
};

export const generateVirtualCard = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { programId, creditLimit, balance } = req.body;
    const cardholder = req.user!;

    // Check cardholder KYC
    const cardholderDb = await prisma.user.findUnique({ where: { id: cardholder.id } });
    if (!cardholderDb || cardholderDb.kycStatus !== 'VERIFIED') {
      throw new ApiError(400, 'Virtual card generation requires VERIFIED KYC status.');
    }

    // Verify program exists
    const program = await prisma.cardProgram.findUnique({ where: { id: programId } });
    if (!program) {
      throw new ApiError(404, 'Card program not found.');
    }

    // Generate real Luhn number
    let bin = '411111'; // Visa default
    if (program.scheme.toLowerCase() === 'mastercard') bin = '522222';
    else if (program.scheme.toLowerCase() === 'rupay') bin = '607111';

    const fullCardNumber = generateLuhnNumber(bin);
    const last4 = fullCardNumber.slice(-4);
    const maskedNumber = `${fullCardNumber.slice(0, 4)}-XXXX-XXXX-${last4}`;
    
    // Hash token
    const token = hashCardNumber(fullCardNumber);
    
    const expiry = new Date();
    expiry.setFullYear(expiry.getFullYear() + 3);

    // Default pin for virtual card: '0000'
    const pinHash = await bcrypt.hash('0000', 10);

    const card = await prisma.card.create({
      data: {
        userId: cardholder.id,
        programId: programId,
        type: 'Virtual',
        network: program.scheme,
        status: 'ACTIVE', // Virtual card active immediately
        maskedNumber,
        token,
        creditLimit: program.cardType === 'Credit' ? (creditLimit ?? program.defaultLimit) : 0,
        balance: program.cardType !== 'Credit' ? (balance ?? 1000) : 0, // default dummy balance
        expiryDate: expiry,
        pinHash,
      },
    });

    await logActivity(cardholder.id, 'GENERATE_VIRTUAL_CARD', `Generated virtual card ${maskedNumber}`);
    await createNotification(cardholder.id, `Your new virtual ${program.scheme} card ending in ${last4} has been generated and activated.`);

    return res.status(201).json({ success: true, message: 'Virtual card generated successfully.', card });
  } catch (error) {
    next(error);
  }
};

const networkName = (scheme: string) => {
  return scheme.charAt(0).toUpperCase() + scheme.slice(1).toLowerCase();
};

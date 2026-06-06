import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../utils/prisma.js';
import { ApiError } from '../middlewares/errorHandler.js';
import { AuthRequest } from '../middlewares/auth.js';
import { logActivity, createNotification, hashCardNumber } from '../utils/helpers.js';
import { globalConfig } from './settingsController.js';

export const getTransactions = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { cardId, status, category, startDate, endDate } = req.query;
    const user = req.user!;

    const filters: any = {};
    if (status) filters.status = status as string;
    if (category) filters.category = category as string;

    if (startDate || endDate) {
      filters.createdAt = {};
      if (startDate) filters.createdAt.gte = new Date(startDate as string);
      if (endDate) filters.createdAt.lte = new Date(endDate as string);
    }

    if (user.role === 'CARDHOLDER') {
      // Cardholder can only view transactions for cards they own
      filters.card = { userId: user.id };
      if (cardId) {
        // Verify ownership
        const card = await prisma.card.findUnique({ where: { id: cardId as string } });
        if (card && card.userId === user.id) {
          filters.cardId = cardId as string;
        } else {
          return res.json({ success: true, transactions: [] });
        }
      }
    } else {
      if (cardId) filters.cardId = cardId as string;
    }

    const transactions = await prisma.transaction.findMany({
      where: filters,
      include: {
        card: {
          select: {
            id: true,
            maskedNumber: true,
            type: true,
            user: { select: { name: true, email: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({ success: true, transactions });
  } catch (error) {
    next(error);
  }
};

export const simulateTransaction = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { cardNumber, merchant, amount, currency, category, pin } = req.body;

    // Hash the input card number to search
    const token = hashCardNumber(cardNumber);
    const card = await prisma.card.findUnique({
      where: { token },
      include: { user: true },
    });

    if (!card) {
      throw new ApiError(404, 'Card not found or unrecognized.');
    }

    let status = 'APPROVED';
    let declineReason = '';

    // 1. Check Card Expiry
    const now = new Date();
    if (card.expiryDate < now) {
      status = 'DECLINED';
      declineReason = 'Card has expired';
    }

    // 2. Check Card Status (ACTIVE)
    if (status === 'APPROVED' && card.status !== 'ACTIVE') {
      status = 'DECLINED';
      declineReason = `Card is ${card.status.toLowerCase()}`;
    }

    // 3. Check PIN (if pin was set)
    if (status === 'APPROVED' && card.pinHash) {
      if (!pin) {
        status = 'DECLINED';
        declineReason = 'PIN is required';
      } else {
        const pinMatch = await bcrypt.compare(pin, card.pinHash);
        if (!pinMatch) {
          status = 'DECLINED';
          declineReason = 'Incorrect PIN';
        }
      }
    }

    // 4. Check Credit Limit / Balance
    if (status === 'APPROVED') {
      if (card.type === 'Credit') {
        // In credit card, balance is the utilized credit
        if (card.balance + amount > card.creditLimit) {
          status = 'DECLINED';
          declineReason = 'Exceeded credit limit';
        }
      } else {
        // Debit / Prepaid / Virtual has positive balance
        if (card.balance < amount) {
          status = 'DECLINED';
          declineReason = 'Insufficient balance';
        }
      }
    }

    // Process Transaction in DB
    const transaction = await prisma.$transaction(async (tx) => {
      // 1. Create the Transaction Record
      const createdTx = await tx.transaction.create({
        data: {
          cardId: card.id,
          amount,
          currency,
          merchant,
          category,
          status,
        },
      });

      // 2. If approved, update card balance
      if (status === 'APPROVED') {
        if (card.type === 'Credit') {
          await tx.card.update({
            where: { id: card.id },
            data: { balance: card.balance + amount },
          });
        } else {
          await tx.card.update({
            where: { id: card.id },
            data: { balance: card.balance - amount },
          });
        }
      }

      return createdTx;
    });

    // Write audit activity log & user notification
    await logActivity(card.userId, 'TRANSACTION_SIMULATION', `Card ending in ${card.maskedNumber.slice(-4)} processed transaction: ${status} (${merchant} - ${currency} ${amount})`);
    
    if (status === 'APPROVED') {
      await createNotification(
        card.userId,
        `Transaction of ${currency} ${amount} at ${merchant} was APPROVED on card ending in ${card.maskedNumber.slice(-4)}.`
      );
    } else {
      await createNotification(
        card.userId,
        `Alert: Transaction of ${currency} ${amount} at ${merchant} was DECLINED on card ending in ${card.maskedNumber.slice(-4)}. Reason: ${declineReason}`
      );
    }

    // 5. Fraud Engine Checks
    // Check A: Amount > globalConfig.fraudThreshold threshold
    if (amount >= globalConfig.fraudThreshold && status === 'APPROVED') {
      await prisma.fraudAlert.create({
        data: {
          cardId: card.id,
          transactionId: transaction.id,
          reason: `High value transaction: ${currency} ${amount} exceeded configured threshold (₹${globalConfig.fraudThreshold}).`,
          status: 'PENDING',
        },
      });
      // Notify admin
      console.log(`[FRAUD ENGINE] High value transaction alert triggered for Card ${card.maskedNumber}`);
    }

    // Check B: >3 failed transactions in 10 minutes
    if (status === 'DECLINED') {
      const tenMinutesAgo = new Date();
      tenMinutesAgo.setMinutes(tenMinutesAgo.getMinutes() - 10);

      const failedCount = await prisma.transaction.count({
        where: {
          cardId: card.id,
          status: 'DECLINED',
          createdAt: { gte: tenMinutesAgo },
        },
      });

      if (failedCount > 3) {
        await prisma.fraudAlert.create({
          data: {
            cardId: card.id,
            transactionId: transaction.id,
            reason: `Velocity alert: ${failedCount} declined transactions within 10 minutes (suspicious brute force attempt).`,
            status: 'PENDING',
          },
        });

        // Automatically block the card for safety
        await prisma.card.update({
          where: { id: card.id },
          data: { status: 'BLOCKED' },
        });

        await logActivity(card.userId, 'AUTO_BLOCK_FRAUD', `Card ${card.maskedNumber} auto-blocked due to high velocity declines`);
        await createNotification(card.userId, `CRITICAL: Your card ending in ${card.maskedNumber.slice(-4)} has been BLOCKED due to multiple declined transaction attempts.`);
      }
    }

    return res.json({
      success: status === 'APPROVED',
      message: status === 'APPROVED' ? 'Transaction approved' : `Transaction declined: ${declineReason}`,
      transaction,
    });
  } catch (error) {
    next(error);
  }
};

export const exportTransactions = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const user = req.user!;
    const filters: any = {};

    if (user.role === 'CARDHOLDER') {
      filters.card = { userId: user.id };
    }

    const transactions = await prisma.transaction.findMany({
      where: filters,
      include: {
        card: {
          select: { maskedNumber: true, type: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=transactions.csv');

    const csvHeaders = 'Transaction ID,Card Number,Card Type,Amount,Currency,Merchant,Category,Status,Timestamp\n';
    const csvRows = transactions.map((t) => {
      const escapedMerchant = t.merchant.replace(/"/g, '""');
      return `"${t.id}","${t.card.maskedNumber}","${t.card.type}",${t.amount},"${t.currency}","${escapedMerchant}","${t.category}","${t.status}","${t.createdAt.toISOString()}"`;
    });

    res.send(csvHeaders + csvRows.join('\n'));
  } catch (error) {
    next(error);
  }
};

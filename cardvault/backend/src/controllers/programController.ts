import { Response, NextFunction } from 'express';
import { prisma } from '../utils/prisma.js';
import { ApiError } from '../middlewares/errorHandler.js';
import { AuthRequest } from '../middlewares/auth.js';
import { logActivity } from '../utils/helpers.js';

export const createProgram = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { name, cardType, scheme, defaultLimit, maxCards } = req.body;
    const issuer = req.user!;

    const existing = await prisma.cardProgram.findFirst({ where: { name } });
    if (existing) {
      throw new ApiError(400, 'A program with this name already exists.');
    }

    const program = await prisma.cardProgram.create({
      data: {
        issuerId: issuer.id,
        name,
        cardType,
        scheme,
        defaultLimit,
        maxCards,
      },
    });

    await logActivity(issuer.id, 'CREATE_PROGRAM', `Created card program: ${name}`);

    return res.status(201).json({ success: true, message: 'Card program created successfully.', program });
  } catch (error) {
    next(error);
  }
};

export const getPrograms = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const programs = await prisma.cardProgram.findMany({
      include: {
        issuer: { select: { id: true, name: true, email: true } },
        cards: {
          select: {
            id: true,
            transactions: {
              where: { status: 'APPROVED' },
              select: { amount: true },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const programsWithStats = programs.map((p) => {
      const cardsIssued = p.cards.length;
      let totalSpend = 0;
      p.cards.forEach((c) => {
        c.transactions.forEach((t) => {
          totalSpend += t.amount;
        });
      });

      // Remove the full cards array before sending response to optimize payload
      const { cards, ...programDetails } = p;

      return {
        ...programDetails,
        cardsIssued,
        totalSpend,
      };
    });

    return res.json({ success: true, programs: programsWithStats });
  } catch (error) {
    next(error);
  }
};

export const getProgramById = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const program = await prisma.cardProgram.findUnique({
      where: { id },
      include: {
        issuer: { select: { name: true, email: true } },
        _count: { select: { cards: true } },
      },
    });

    if (!program) {
      throw new ApiError(404, 'Card program not found.');
    }

    return res.json({ success: true, program });
  } catch (error) {
    next(error);
  }
};

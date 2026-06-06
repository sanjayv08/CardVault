import { Response, NextFunction } from 'express';
import { prisma } from '../utils/prisma.js';
import { AuthRequest } from '../middlewares/auth.js';

export const getStats = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const user = req.user!;
    const role = user.role;

    if (role === 'ADMIN') {
      const totalCards = await prisma.card.count();
      const activeCards = await prisma.card.count({ where: { status: 'ACTIVE' } });
      const blockedCards = await prisma.card.count({ where: { status: 'BLOCKED' } });
      const pendingCards = await prisma.card.count({ where: { status: 'PENDING' } });
      
      const kycPending = await prisma.user.count({
        where: { role: 'CARDHOLDER', kycStatus: 'PENDING' },
      });

      const txVolume = await prisma.transaction.aggregate({
        where: { status: 'APPROVED' },
        _sum: { amount: true },
      });

      const recentAlerts = await prisma.fraudAlert.findMany({
        take: 5,
        include: {
          card: {
            select: { maskedNumber: true, user: { select: { name: true } } },
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      // Top cardholders by approved spend
      const topHoldersRaw = await prisma.transaction.groupBy({
        by: ['cardId'],
        where: { status: 'APPROVED' },
        _sum: { amount: true },
        orderBy: { _sum: { amount: 'desc' } },
        take: 5,
      });

      const topCardholders = [];
      for (const group of topHoldersRaw) {
        const card = await prisma.card.findUnique({
          where: { id: group.cardId },
          include: { user: { select: { name: true, email: true } } },
        });
        if (card) {
          topCardholders.push({
            name: card.user.name,
            email: card.user.email,
            maskedNumber: card.maskedNumber,
            totalSpend: group._sum.amount || 0,
          });
        }
      }

      return res.json({
        success: true,
        stats: {
          totalCards,
          activeCards,
          blockedCards,
          pendingCards,
          kycPending,
          totalVolume: txVolume._sum.amount || 0,
          recentAlerts,
          topCardholders,
        },
      });
    }

    if (role === 'ISSUER') {
      const totalCards = await prisma.card.count({
        where: { program: { issuerId: user.id } },
      });
      const activeCards = await prisma.card.count({
        where: { status: 'ACTIVE', program: { issuerId: user.id } },
      });
      const blockedCards = await prisma.card.count({
        where: { status: 'BLOCKED', program: { issuerId: user.id } },
      });
      const pendingCards = await prisma.card.count({
        where: { status: 'PENDING', program: { issuerId: user.id } },
      });

      const txVolume = await prisma.transaction.aggregate({
        where: { status: 'APPROVED', card: { program: { issuerId: user.id } } },
        _sum: { amount: true },
      });

      const pendingApprovals = await prisma.card.findMany({
        where: { status: 'PENDING', program: { issuerId: user.id } },
        include: { user: { select: { name: true, email: true } }, program: { select: { name: true } } },
        take: 5,
      });

      const fraudAlerts = await prisma.fraudAlert.findMany({
        where: { card: { program: { issuerId: user.id } } },
        include: { card: { select: { maskedNumber: true, user: { select: { name: true } } } } },
        take: 5,
        orderBy: { createdAt: 'desc' },
      });

      return res.json({
        success: true,
        stats: {
          totalCards,
          activeCards,
          blockedCards,
          pendingCards,
          totalVolume: txVolume._sum.amount || 0,
          pendingApprovals,
          recentAlerts: fraudAlerts,
        },
      });
    }

    if (role === 'CARDHOLDER') {
      const myCards = await prisma.card.findMany({
        where: { userId: user.id },
      });

      const cardCount = myCards.length;

      // Available balance is sum of debit/prepaid balances
      const balance = myCards
        .filter((c) => c.type !== 'Credit')
        .reduce((sum, c) => sum + c.balance, 0);

      // Credit limit minus balance (utilization)
      const creditAvailable = myCards
        .filter((c) => c.type === 'Credit')
        .reduce((sum, c) => sum + (c.creditLimit - c.balance), 0);

      const txVolume = await prisma.transaction.aggregate({
        where: { card: { userId: user.id }, status: 'APPROVED' },
        _sum: { amount: true },
      });

      const recentTransactions = await prisma.transaction.findMany({
        where: { card: { userId: user.id } },
        take: 5,
        orderBy: { createdAt: 'desc' },
      });

      return res.json({
        success: true,
        stats: {
          cardCount,
          balance,
          creditAvailable,
          totalSpend: txVolume._sum.amount || 0,
          recentTransactions,
        },
      });
    }
  } catch (error) {
    next(error);
  }
};

export const getChartData = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const user = req.user!;
    const { range } = req.query; // 7d, 30d, 90d

    let days = 7;
    if (range === '30d') days = 30;
    else if (range === '90d') days = 90;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const filters: any = {
      status: 'APPROVED',
      createdAt: { gte: startDate },
    };

    if (user.role === 'CARDHOLDER') {
      filters.card = { userId: user.id };
    } else if (user.role === 'ISSUER') {
      filters.card = { program: { issuerId: user.id } };
    }

    const transactions = await prisma.transaction.findMany({
      where: filters,
      select: { amount: true, createdAt: true },
      orderBy: { createdAt: 'asc' },
    });

    // Aggregate by day
    const chartMap = new Map<string, number>();

    // Prepopulate map with all dates in the range
    for (let i = 0; i <= days; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      chartMap.set(dateStr, 0);
    }

    transactions.forEach((tx) => {
      const dateStr = tx.createdAt.toISOString().split('T')[0];
      if (chartMap.has(dateStr)) {
        chartMap.set(dateStr, (chartMap.get(dateStr) || 0) + tx.amount);
      }
    });

    const chartData = Array.from(chartMap.entries())
      .map(([date, amount]) => ({
        date: formatDateLabel(date),
        amount: parseFloat(amount.toFixed(2)),
        rawDate: date,
      }))
      .sort((a, b) => a.rawDate.localeCompare(b.rawDate));

    return res.json({ success: true, chartData });
  } catch (error) {
    next(error);
  }
};

const formatDateLabel = (dateStr: string): string => {
  const parts = dateStr.split('-');
  const date = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

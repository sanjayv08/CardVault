import { z } from 'zod';
import { Role } from '@prisma/client';

export const registerSchema = z.object({
  body: z.object({
    name: z.string().min(2, 'Name must be at least 2 characters long'),
    email: z.string().email('Invalid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters long'),
    role: z.nativeEnum(Role).optional(),
    phone: z.string().optional(),
    address: z.string().optional(),
  }),
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(1, 'Password is required'),
  }),
});

export const forgotPasswordSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email address'),
  }),
});

export const resetPasswordSchema = z.object({
  body: z.object({
    token: z.string().min(1, 'Token is required'),
    newPassword: z.string().min(6, 'Password must be at least 6 characters long'),
  }),
});

export const issueCardSchema = z.object({
  body: z.object({
    userId: z.string().uuid('Invalid User ID'),
    programId: z.string().uuid('Invalid Program ID'),
    type: z.enum(['Credit', 'Debit', 'Prepaid', 'Virtual']),
    creditLimit: z.number().nonnegative().optional(),
    balance: z.number().nonnegative().optional(),
    pin: z.string().length(4, 'PIN must be exactly 4 digits').optional(),
  }),
});

export const updateCardStatusSchema = z.object({
  body: z.object({
    status: z.enum(['ACTIVE', 'BLOCKED', 'CLOSED']),
  }),
  params: z.object({
    id: z.string().uuid('Invalid Card ID'),
  }),
});

export const updateCardPinSchema = z.object({
  body: z.object({
    pin: z.string().length(4, 'PIN must be exactly 4 digits'),
  }),
  params: z.object({
    id: z.string().uuid('Invalid Card ID'),
  }),
});

export const virtualCardSchema = z.object({
  body: z.object({
    programId: z.string().uuid('Invalid Program ID'),
    creditLimit: z.number().nonnegative().optional(),
    balance: z.number().nonnegative().optional(),
  }),
});

export const createCardholderSchema = z.object({
  body: z.object({
    name: z.string().min(2, 'Name must be at least 2 characters long'),
    email: z.string().email('Invalid email address'),
    phone: z.string().min(10, 'Phone must be at least 10 digits'),
    address: z.string().min(5, 'Address is required'),
  }),
});

export const updateKycSchema = z.object({
  body: z.object({
    kycStatus: z.enum(['PENDING', 'VERIFIED', 'REJECTED']),
  }),
  params: z.object({
    id: z.string().uuid('Invalid Cardholder ID'),
  }),
});

export const simulateTransactionSchema = z.object({
  body: z.object({
    cardNumber: z.string().min(12, 'Card number must be valid').max(19),
    merchant: z.string().min(1, 'Merchant name is required'),
    amount: z.number().positive('Amount must be greater than zero'),
    currency: z.enum(['INR', 'USD', 'AED']),
    category: z.enum(['Shopping', 'Food', 'Travel', 'Utilities', 'Others']),
    pin: z.string().length(4, 'PIN is required to simulate transaction').optional(),
  }),
});

export const createProgramSchema = z.object({
  body: z.object({
    name: z.string().min(2, 'Program name must be at least 2 characters'),
    cardType: z.enum(['Credit', 'Debit', 'Prepaid']),
    scheme: z.enum(['Visa', 'Mastercard', 'RuPay']),
    defaultLimit: z.number().nonnegative('Limit must be non-negative'),
    maxCards: z.number().int().positive('Max cards must be positive'),
  }),
});

export const updateSettingsSchema = z.object({
  body: z.object({
    name: z.string().min(2).optional(),
    phone: z.string().optional(),
    address: z.string().optional(),
    password: z.string().min(6).optional(),
    fraudThreshold: z.number().positive().optional(),
    emailNotifications: z.boolean().optional(),
  }),
});

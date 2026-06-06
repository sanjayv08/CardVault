import { prisma } from './prisma.js';
import crypto from 'crypto';

export const logActivity = async (userId: string, action: string, target: string) => {
  try {
    await prisma.activityLog.create({
      data: {
        userId,
        action,
        target,
      },
    });
  } catch (error) {
    console.error('Failed to write activity log:', error);
  }
};

export const createNotification = async (userId: string, message: string) => {
  try {
    await prisma.notification.create({
      data: {
        userId,
        message,
      },
    });
  } catch (error) {
    console.error('Failed to create notification:', error);
  }
};

// Deterministic hash of card number for token queries
export const hashCardNumber = (cardNumber: string): string => {
  const cleanNumber = cardNumber.replace(/\s+/g, '').replace(/-/g, '');
  return crypto.createHash('sha256').update(cleanNumber).digest('hex');
};

// Generates a 16-digit card number complying with Luhn algorithm
export const generateLuhnNumber = (bin: string = '411111'): string => {
  let number = bin;
  while (number.length < 15) {
    number += Math.floor(Math.random() * 10).toString();
  }

  // Calculate checksum
  let sum = 0;
  let shouldDouble = true;
  for (let i = number.length - 1; i >= 0; i--) {
    let digit = parseInt(number.charAt(i), 10);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }

  const checkDigit = ((Math.floor(sum / 10) + 1) * 10 - sum) % 10;
  return number + checkDigit.toString();
};

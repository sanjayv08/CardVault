import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Clearing database...');
  await prisma.activityLog.deleteMany({});
  await prisma.notification.deleteMany({});
  await prisma.fraudAlert.deleteMany({});
  await prisma.transaction.deleteMany({});
  await prisma.card.deleteMany({});
  await prisma.cardProgram.deleteMany({});
  await prisma.user.deleteMany({});

  console.log('Seeding users...');
  
  // Hashed passwords
  const adminPasswordHash = await bcrypt.hash('Admin@123', 10);
  const issuerPasswordHash = await bcrypt.hash('Issuer@123', 10);
  const holderPasswordHash = await bcrypt.hash('Holder@123', 10);

  // 1 Admin
  const admin = await prisma.user.create({
    data: {
      name: 'System Admin',
      email: 'admin@cardvault.com',
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
      kycStatus: 'VERIFIED',
      phone: '+919999999999',
      address: 'CardVault Headquarters, Tech City',
    },
  });

  // 2 Issuers
  const issuer1 = await prisma.user.create({
    data: {
      name: 'Sarah Jenkins (Visa Operations)',
      email: 'issuer1@cardvault.com',
      passwordHash: issuerPasswordHash,
      role: Role.ISSUER,
      kycStatus: 'VERIFIED',
      phone: '+918888888888',
      address: 'Central Issuing Hub, Building A',
    },
  });

  const issuer2 = await prisma.user.create({
    data: {
      name: 'David Miller (Mastercard Ops)',
      email: 'issuer2@cardvault.com',
      passwordHash: issuerPasswordHash,
      role: Role.ISSUER,
      kycStatus: 'VERIFIED',
      phone: '+917777777777',
      address: 'Central Issuing Hub, Building B',
    },
  });

  // 5 Cardholders
  const holders = [];
  const holderData = [
    { name: 'John Doe', email: 'holder1@cardvault.com', kyc: 'VERIFIED', phone: '+919876543210', address: '123 Park Avenue, Mumbai' },
    { name: 'Jane Smith', email: 'holder2@cardvault.com', kyc: 'VERIFIED', phone: '+919876543211', address: '456 Ring Road, Delhi' },
    { name: 'Amit Patel', email: 'holder3@cardvault.com', kyc: 'PENDING', phone: '+919876543212', address: '789 Tech Hub, Bangalore' },
    { name: 'Priya Sharma', email: 'holder4@cardvault.com', kyc: 'VERIFIED', phone: '+919876543213', address: '101 Coast Road, Chennai' },
    { name: 'Vikram Singh', email: 'holder5@cardvault.com', kyc: 'REJECTED', phone: '+919876543214', address: '202 Lake View, Kolkata' },
  ];

  for (const h of holderData) {
    const user = await prisma.user.create({
      data: {
        name: h.name,
        email: h.email,
        passwordHash: holderPasswordHash,
        role: Role.CARDHOLDER,
        kycStatus: h.kyc,
        phone: h.phone,
        address: h.address,
      },
    });
    holders.push(user);
  }

  console.log('Seeding programs...');
  
  // 3 Programs
  const prog1 = await prisma.cardProgram.create({
    data: {
      issuerId: issuer1.id,
      name: 'Visa Credit Gold',
      cardType: 'Credit',
      scheme: 'Visa',
      defaultLimit: 100000,
      maxCards: 50,
    },
  });

  const prog2 = await prisma.cardProgram.create({
    data: {
      issuerId: issuer2.id,
      name: 'Mastercard Premium Debit',
      cardType: 'Debit',
      scheme: 'Mastercard',
      defaultLimit: 50000,
      maxCards: 100,
    },
  });

  const prog3 = await prisma.cardProgram.create({
    data: {
      issuerId: issuer1.id,
      name: 'RuPay Student Prepaid',
      cardType: 'Prepaid',
      scheme: 'RuPay',
      defaultLimit: 15000,
      maxCards: 200,
    },
  });

  console.log('Seeding cards...');
  
  // 15 Cards distributed across cardholders
  const cards = [];
  const cardData = [
    // Holder 1 (Verified)
    { userId: holders[0].id, programId: prog1.id, type: 'Credit', network: 'Visa', status: 'ACTIVE', masked: '4111-XXXX-XXXX-8821', limit: 120000, balance: 15000 },
    { userId: holders[0].id, programId: prog2.id, type: 'Debit', network: 'Mastercard', status: 'ACTIVE', masked: '5222-XXXX-XXXX-9912', limit: 0, balance: 45000 },
    { userId: holders[0].id, programId: prog1.id, type: 'Virtual', network: 'Visa', status: 'ACTIVE', masked: '4111-XXXX-XXXX-1144', limit: 30000, balance: 5000 },
    
    // Holder 2 (Verified)
    { userId: holders[1].id, programId: prog2.id, type: 'Debit', network: 'Mastercard', status: 'ACTIVE', masked: '5222-XXXX-XXXX-3419', limit: 0, balance: 12000 },
    { userId: holders[1].id, programId: prog3.id, type: 'Prepaid', network: 'RuPay', status: 'ACTIVE', masked: '6071-XXXX-XXXX-5678', limit: 0, balance: 8500 },
    { userId: holders[1].id, programId: prog1.id, type: 'Credit', network: 'Visa', status: 'BLOCKED', masked: '4111-XXXX-XXXX-9876', limit: 100000, balance: 95000 }, // Over-limit / high spend
    
    // Holder 3 (Pending)
    { userId: holders[2].id, programId: prog1.id, type: 'Credit', network: 'Visa', status: 'PENDING', masked: '4111-XXXX-XXXX-4530', limit: 100000, balance: 0 },
    { userId: holders[2].id, programId: prog3.id, type: 'Prepaid', network: 'RuPay', status: 'PENDING', masked: '6071-XXXX-XXXX-0987', limit: 0, balance: 0 },
    
    // Holder 4 (Verified)
    { userId: holders[3].id, programId: prog1.id, type: 'Credit', network: 'Visa', status: 'ACTIVE', masked: '4111-XXXX-XXXX-2233', limit: 150000, balance: 25000 },
    { userId: holders[3].id, programId: prog2.id, type: 'Debit', network: 'Mastercard', status: 'ACTIVE', masked: '5222-XXXX-XXXX-4455', limit: 0, balance: 89000 },
    { userId: holders[3].id, programId: prog3.id, type: 'Prepaid', network: 'RuPay', status: 'ACTIVE', masked: '6071-XXXX-XXXX-6677', limit: 0, balance: 14000 },
    { userId: holders[3].id, programId: prog1.id, type: 'Virtual', network: 'Visa', status: 'CLOSED', masked: '4111-XXXX-XXXX-5599', limit: 10000, balance: 0 },
    
    // Holder 5 (Rejected)
    { userId: holders[4].id, programId: prog3.id, type: 'Prepaid', network: 'RuPay', status: 'BLOCKED', masked: '6071-XXXX-XXXX-1111', limit: 0, balance: 0 },
    { userId: holders[4].id, programId: prog2.id, type: 'Debit', network: 'Mastercard', status: 'CLOSED', masked: '5222-XXXX-XXXX-2222', limit: 0, balance: 0 },
    { userId: holders[4].id, programId: prog1.id, type: 'Credit', network: 'Visa', status: 'EXPIRED', masked: '4111-XXXX-XXXX-3333', limit: 50000, balance: 0 },
  ];

  // Hash a dummy card PIN: '1234'
  const pinHash = await bcrypt.hash('1234', 10);

  console.log('\nGenerating seeded card numbers (save for testing simulated transactions):');
  console.log('--------------------------------------------------');

  const sha256 = (str: string) => {
    const crypto = require('crypto');
    return crypto.createHash('sha256').update(str).digest('hex');
  };

  for (let i = 0; i < cardData.length; i++) {
    const c = cardData[i];
    
    // Construct a deterministic 16-digit card number matching the scheme
    const last4 = c.masked.slice(-4);
    let bin = '411111';
    if (c.network.toLowerCase() === 'mastercard') bin = '522222';
    else if (c.network.toLowerCase() === 'rupay') bin = '607111';
    
    const middle = String(100000 + i).slice(1); // 5 digits: '00000', '00001' ...
    const cardNumNoCheck = bin + middle + last4; // 15 digits
    
    // Calculate Luhn check digit
    let sum = 0;
    let shouldDouble = true;
    for (let k = cardNumNoCheck.length - 1; k >= 0; k--) {
      let digit = parseInt(cardNumNoCheck.charAt(k), 10);
      if (shouldDouble) {
        digit *= 2;
        if (digit > 9) digit -= 9;
      }
      sum += digit;
      shouldDouble = !shouldDouble;
    }
    const checkDigit = ((Math.floor(sum / 10) + 1) * 10 - sum) % 10;
    const fullCardNumber = cardNumNoCheck + checkDigit.toString();
    
    // The mask will reflect the true number generated
    const formattedMask = `${fullCardNumber.slice(0, 4)}-XXXX-XXXX-${last4}`;
    const token = sha256(fullCardNumber);

    const expiry = new Date();
    if (c.status === 'EXPIRED') {
      expiry.setFullYear(expiry.getFullYear() - 1);
    } else {
      expiry.setFullYear(expiry.getFullYear() + 3);
    }

    const card = await prisma.card.create({
      data: {
        userId: c.userId,
        programId: c.programId,
        type: c.type,
        network: c.network,
        status: c.status,
        maskedNumber: formattedMask,
        token: token,
        creditLimit: c.limit,
        balance: c.balance,
        expiryDate: expiry,
        pinHash: pinHash,
      },
    });
    cards.push(card);
    
    console.log(`Holder: ${holderData.find(h => h.phone === holders.find(usr => usr.id === c.userId)?.phone)?.name || 'User'} | Status: ${c.status} | Type: ${c.type} | Number: ${fullCardNumber} | PIN: 1234`);
  }
  console.log('--------------------------------------------------\n');

  console.log('Seeding transactions...');
  
  // 50 Transactions across cards (approved, declined, pending, reversed)
  const merchants = [
    { name: 'Amazon India', cat: 'Shopping' },
    { name: 'Starbucks Coffee', cat: 'Food' },
    { name: 'Uber Rides', cat: 'Travel' },
    { name: 'Netflix Subscription', cat: 'Others' },
    { name: 'Reliance Digital', cat: 'Shopping' },
    { name: 'Swiggy Delivery', cat: 'Food' },
    { name: 'MakeMyTrip Booking', cat: 'Travel' },
    { name: 'Tata Power', cat: 'Utilities' },
    { name: 'Airbnb Stay', cat: 'Travel' },
    { name: 'App Store Purchases', cat: 'Others' },
  ];

  const txs = [];
  const activeCards = cards.filter(c => c.status === 'ACTIVE');

  // Let's seed 50 transactions with date ranges over the last 30 days
  for (let i = 0; i < 50; i++) {
    // Pick a card
    const card = activeCards[i % activeCards.length];
    
    // Pick a merchant
    const merchant = merchants[i % merchants.length];
    
    // Generate amount
    let amount = parseFloat((Math.random() * 800 + 20).toFixed(2)); // Regular transactions (20 to 820)
    
    // Mix in some high value ones
    if (i % 10 === 0) {
      amount = parseFloat((Math.random() * 60000 + 40000).toFixed(2)); // High-value (40k to 100k)
    }

    // Determine status
    let status = 'APPROVED';
    if (i % 8 === 0) {
      status = 'DECLINED';
    } else if (i % 15 === 0) {
      status = 'PENDING';
    } else if (i % 25 === 0) {
      status = 'REVERSED';
    }

    // Adjust transaction date to be historical
    const txDate = new Date();
    txDate.setDate(txDate.getDate() - (i % 30)); // scattered over the last 30 days

    const tx = await prisma.transaction.create({
      data: {
        cardId: card.id,
        amount: amount,
        currency: 'INR',
        merchant: merchant.name,
        category: merchant.cat,
        status: status,
        createdAt: txDate,
      },
    });
    txs.push(tx);
  }

  console.log('Seeding fraud alerts...');
  
  // Seed 5 fraud alerts
  // Let's take some high value approved or declined transactions, or create specific events
  const fraudReasons = [
    'Transaction amount exceeded the system threshold (₹50,000)',
    'Multiple failed transaction attempts in a short timeframe (>3 in 10 minutes)',
    'Suspicious international merchant request',
    'High-frequency repeating transaction signature',
    'Manual risk flag triggered by pattern analysis',
  ];

  for (let i = 0; i < 5; i++) {
    const tx = txs[i * 7]; // select some spaced out transactions
    const card = cards.find(c => c.id === tx.cardId) || activeCards[0];
    
    await prisma.fraudAlert.create({
      data: {
        cardId: card.id,
        transactionId: tx.id,
        reason: fraudReasons[i],
        status: i % 2 === 0 ? 'PENDING' : 'RESOLVED',
        createdAt: tx.createdAt,
      },
    });
  }

  console.log('Seeding notifications...');
  // Seed some read and unread notifications for admin, issuers, and cardholders
  await prisma.notification.create({
    data: {
      userId: admin.id,
      message: 'System Alert: Fraud threshold settings updated successfully.',
      isRead: true,
    },
  });

  await prisma.notification.create({
    data: {
      userId: admin.id,
      message: 'New KYC verification pending for applicant: Amit Patel.',
      isRead: false,
    },
  });

  await prisma.notification.create({
    data: {
      userId: issuer1.id,
      message: 'New Visa Credit card issued under Visa Credit Gold program.',
      isRead: false,
    },
  });

  await prisma.notification.create({
    data: {
      userId: holders[0].id,
      message: 'Your virtual card 4111-XXXX-XXXX-1144 has been generated and is ready to use.',
      isRead: false,
    },
  });

  console.log('Seeding activity logs...');
  // Seed some audit trails
  await prisma.activityLog.create({
    data: {
      userId: admin.id,
      action: 'APPROVE_KYC',
      target: `User Profile: ${holders[0].name}`,
    },
  });

  await prisma.activityLog.create({
    data: {
      userId: issuer1.id,
      action: 'CREATE_PROGRAM',
      target: `Card Program: Visa Credit Gold`,
    },
  });

  await prisma.activityLog.create({
    data: {
      userId: admin.id,
      action: 'BLOCK_CARD',
      target: `Card ID: ${cards[5].id} (${cards[5].maskedNumber})`,
    },
  });

  console.log('Database seeded successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

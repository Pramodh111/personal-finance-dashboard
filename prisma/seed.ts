import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const account = await prisma.bankAccount.upsert({
    where: { plaidAccountId: 'demo_acc_1' },
    update: {},
    create: {
      plaidAccountId: 'demo_acc_1',
      name: 'Main Checking',
      institution: 'Demo Bank',
      type: 'checking',
      balance: 54000,
    },
  });

  const budgets = [
    { category: 'Food & Dining', monthlyLimit: 10000 },
    { category: 'Rent & Bills', monthlyLimit: 20000 },
    { category: 'Transport', monthlyLimit: 4000 },
    { category: 'Shopping', monthlyLimit: 6000 },
  ];

  for (const b of budgets) {
    await prisma.budget.upsert({
      where: { category: b.category },
      update: { monthlyLimit: b.monthlyLimit },
      create: b,
    });
  }

  const txs = [
    { externalId: 's1', date: new Date('2026-12-01'), merchant: 'Salary Deposit', amount: -65000, category: 'Income' },
    { externalId: 's2', date: new Date('2026-12-02'), merchant: 'House Rent', amount: 18000, category: 'Rent & Bills' },
    { externalId: 's3', date: new Date('2026-12-03'), merchant: 'Swiggy', amount: 550, category: 'Food & Dining' },
    { externalId: 's4', date: new Date('2026-12-04'), merchant: 'Metro Recharge', amount: 400, category: 'Transport' },
    { externalId: 's5', date: new Date('2026-12-05'), merchant: 'Amazon', amount: 2400, category: 'Shopping' },
    { externalId: 's6', date: new Date('2026-11-01'), merchant: 'Salary Deposit', amount: -65000, category: 'Income' },
    { externalId: 's7', date: new Date('2026-11-05'), merchant: 'House Rent', amount: 18000, category: 'Rent & Bills' },
    { externalId: 's8', date: new Date('2026-11-15'), merchant: 'Groceries', amount: 4200, category: 'Food & Dining' },
  ];

  for (const t of txs) {
    await prisma.transaction.upsert({
      where: { externalId: t.externalId },
      update: {},
      create: { ...t, accountId: account.id },
    });
  }
  console.log('Database seeded!');
}

main().finally(() => prisma.$disconnect());
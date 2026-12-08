import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const [accounts, transactions, budgets] = await Promise.all([
      prisma.bankAccount.findMany({
        select: { id: true, name: true, institution: true, type: true, balance: true, createdAt: true },
      }),
      prisma.transaction.findMany({ orderBy: { date: 'desc' } }),
      prisma.budget.findMany(),
    ]);

    return NextResponse.json({ accounts, transactions, budgets });
  } catch (err) {
    console.error('Dashboard GET error:', err);
    return NextResponse.json({ error: 'Failed to load dashboard data' }, { status: 500 });
  }
}
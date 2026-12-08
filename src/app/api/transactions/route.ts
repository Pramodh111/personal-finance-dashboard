import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(req: Request) {
  try {
    const { merchant, amount, category, date } = await req.json();
    const numericAmount = Number(amount);

    if (!merchant || Number.isNaN(numericAmount) || numericAmount === 0) {
      return NextResponse.json({ error: 'Valid merchant and non-zero amount required' }, { status: 400 });
    }

    const account = await prisma.bankAccount.findFirst();
    if (!account) {
      return NextResponse.json({ error: 'No bank account found' }, { status: 400 });
    }

    const tx = await prisma.transaction.create({
      data: {
        accountId: account.id,
        merchant: String(merchant).trim(),
        amount: numericAmount,
        category: category || 'General',
        date: new Date(date || Date.now()),
      },
    });

    return NextResponse.json(tx, { status: 201 });
  } catch (err) {
    console.error('Transaction POST error:', err);
    return NextResponse.json({ error: 'Failed to create transaction' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const { id, category } = await req.json();
    const updated = await prisma.transaction.update({
      where: { id },
      data: { category },
    });
    return NextResponse.json(updated);
  } catch (err) {
    console.error('Transaction PATCH error:', err);
    return NextResponse.json({ error: 'Failed to update transaction' }, { status: 500 });
  }
}
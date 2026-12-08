import { NextResponse } from 'next/server';
import { plaidClient } from '@/lib/plaid';
import { prisma } from '@/lib/prisma';

export async function POST(req: Request) {
  try {
    const { public_token, institution } = await req.json();
    const exchange = await plaidClient.itemPublicTokenExchange({ public_token });
    const accessToken = exchange.data.access_token;

    const accountsRes = await plaidClient.accountsGet({ access_token: accessToken });
    const firstAcc = accountsRes.data.accounts[0];

    const savedAcc = await prisma.bankAccount.upsert({
      where: { plaidAccountId: firstAcc.account_id },
      update: { balance: firstAcc.balances.current || 0, accessToken },
      create: {
        plaidAccountId: firstAcc.account_id,
        name: firstAcc.name,
        institution: institution?.name || 'Plaid Bank',
        type: firstAcc.subtype || 'checking',
        balance: firstAcc.balances.current || 0,
        accessToken,
      },
    });

    const syncRes = await plaidClient.transactionsSync({ access_token: accessToken });
    for (const tx of syncRes.data.added) {
      await prisma.transaction.upsert({
        where: { externalId: tx.transaction_id },
        update: {},
        create: {
          externalId: tx.transaction_id,
          accountId: savedAcc.id,
          date: new Date(tx.date),
          merchant: tx.merchant_name || tx.name,
          amount: tx.amount,
          category: tx.personal_finance_category?.primary || 'General',
        },
      });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Plaid exchange error:', err);
    return NextResponse.json({ error: 'Failed to sync Plaid account' }, { status: 500 });
  }
}
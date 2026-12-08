import { NextResponse } from 'next/server';
import { CountryCode, Products } from 'plaid/legacy';
import { plaidClient } from '@/lib/plaid';

export async function POST() {
  try {
    const clientId = process.env.PLAID_CLIENT_ID || '';
    const secret = process.env.PLAID_SECRET || '';

    if (!clientId || !secret || clientId.startsWith('your_') || secret.startsWith('your_')) {
      return NextResponse.json({ link_token: null, demoMode: true });
    }

    const res = await plaidClient.linkTokenCreate({
      user: { client_user_id: 'user-1' },
      client_name: 'Personal Finance Dashboard',
      products: [Products.Transactions],
      country_codes: [CountryCode.Us],
      language: 'en',
    });

    return NextResponse.json({ link_token: res.data.link_token, demoMode: false });
  } catch (err) {
    console.error('Plaid link token error:', err);
    return NextResponse.json({ link_token: null, demoMode: true });
  }
}
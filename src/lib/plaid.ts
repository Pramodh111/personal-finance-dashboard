import { Configuration, PlaidApi, PlaidEnvironments } from 'plaid/legacy';

const envName = process.env.PLAID_ENV || 'sandbox';
const basePath =
  PlaidEnvironments[envName as keyof typeof PlaidEnvironments] || PlaidEnvironments.sandbox;

const config = new Configuration({
  basePath,
  baseOptions: {
    headers: {
      'PLAID-CLIENT-ID': process.env.PLAID_CLIENT_ID || '',
      'PLAID-SECRET': process.env.PLAID_SECRET || '',
    },
  },
});

export const plaidClient = new PlaidApi(config);
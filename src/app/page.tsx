'use client';

import { useEffect, useState, useCallback } from 'react';
import { usePlaidLink } from 'react-plaid-link';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

const COLORS = ['#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];
const CATEGORIES = [
  'Food & Dining',
  'Rent & Bills',
  'Transport',
  'Shopping',
  'Entertainment',
  'Income',
  'General',
];

interface BankAccountItem {
  id: string;
  name: string;
  institution: string;
  type: string;
  balance: number;
}

interface TransactionItem {
  id: string;
  date: string;
  merchant: string;
  amount: number;
  category: string;
}

interface BudgetItem {
  id: string;
  category: string;
  monthlyLimit: number;
}

export default function DashboardPage() {
  const [data, setData] = useState<{
    accounts: BankAccountItem[];
    transactions: TransactionItem[];
    budgets: BudgetItem[];
  }>({
    accounts: [],
    transactions: [],
    budgets: [],
  });
  const [linkToken, setLinkToken] = useState<string | null>(null);
  const [demoMode, setDemoMode] = useState(true);
  const [merchant, setMerchant] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food & Dining');
  const [statusMsg, setStatusMsg] = useState('');

  const loadDashboard = useCallback(async () => {
    const res = await fetch('/api/dashboard');
    if (res.ok) {
      const json = await res.json();
      setData(json);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
    fetch('/api/plaid/create-link-token', { method: 'POST' })
      .then((r) => r.json())
      .then((d) => {
        setLinkToken(d.link_token);
        setDemoMode(Boolean(d.demoMode));
      })
      .catch(() => setDemoMode(true));
  }, [loadDashboard]);

  const { open, ready } = usePlaidLink({
    token: linkToken,
    onSuccess: async (public_token, metadata) => {
      const res = await fetch('/api/plaid/exchange-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          public_token,
          institution: metadata.institution,
        }),
      });
      if (res.ok) {
        setStatusMsg('Bank account and transactions synced!');
        loadDashboard();
      }
    },
  });

  const handleAddTx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!merchant.trim() || !amount) return;

    const res = await fetch('/api/transactions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        merchant: merchant.trim(),
        amount: Number(amount),
        category,
      }),
    });

    if (res.ok) {
      setMerchant('');
      setAmount('');
      setStatusMsg('Transaction added!');
      loadDashboard();
    }
  };

  const handleCategoryChange = async (id: string, newCat: string) => {
    const res = await fetch('/api/transactions', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, category: newCat }),
    });
    if (res.ok) {
      loadDashboard();
    }
  };

  const expenses = data.transactions.filter((t) => t.amount > 0);
  const income = data.transactions
    .filter((t) => t.amount < 0)
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);
  const totalSpent = expenses.reduce((sum, t) => sum + t.amount, 0);
  const totalBalance = data.accounts.reduce((sum, a) => sum + a.balance, 0);

  const categoryMap: Record<string, number> = {};
  expenses.forEach((t) => {
    categoryMap[t.category] = (categoryMap[t.category] || 0) + t.amount;
  });
  const categoryData = Object.entries(categoryMap).map(([name, value]) => ({
    name,
    value,
  }));

  const monthMap: Record<string, number> = {};
  expenses.forEach((t) => {
    const m = new Date(t.date).toLocaleString('en-IN', {
      month: 'short',
      year: '2-digit',
    });
    monthMap[m] = (monthMap[m] || 0) + t.amount;
  });
  const monthlyData = Object.entries(monthMap)
    .map(([month, spent]) => ({ month, spent }))
    .reverse();

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-10">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Personal Finance Dashboard</h1>
            <p className="text-slate-400 text-sm">
              Track spending, organize categories, and visualize monthly cash flow
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (demoMode || !linkToken) {
                setStatusMsg(
                  'Add PLAID_CLIENT_ID and PLAID_SECRET in .env to launch Plaid Sandbox Link, or add transactions manually below.'
                );
              } else {
                open();
              }
            }}
            disabled={!demoMode && !ready}
            className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 px-4 py-2 rounded-lg font-medium cursor-pointer"
          >
            + Connect Bank (Plaid Sandbox)
          </button>
        </div>

        {statusMsg && (
          <div className="bg-slate-900 border border-blue-500/40 text-blue-200 px-4 py-3 rounded-lg text-sm">
            {statusMsg}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
            <p className="text-slate-400 text-sm">Total Balance</p>
            <p className="text-2xl font-bold mt-1">₹{totalBalance.toLocaleString('en-IN')}</p>
          </div>
          <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
            <p className="text-slate-400 text-sm">Total Income</p>
            <p className="text-2xl font-bold text-emerald-400 mt-1">
              ₹{income.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
            <p className="text-slate-400 text-sm">Total Expenses</p>
            <p className="text-2xl font-bold text-rose-400 mt-1">
              ₹{totalSpent.toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl h-80">
            <h2 className="font-semibold mb-4">Monthly Spending</h2>
            <ResponsiveContainer width="100%" height="85%">
              <BarChart data={monthlyData}>
                <XAxis dataKey="month" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip />
                <Bar dataKey="spent" fill="#3b82f6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl h-80">
            <h2 className="font-semibold mb-4">Spending by Category</h2>
            <ResponsiveContainer width="100%" height="85%">
              <PieChart>
                <Pie
                  data={categoryData}
                  dataKey="value"
                  nameKey="name"
                  outerRadius={90}
                  label
                >
                  {categoryData.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <form
          onSubmit={handleAddTx}
          className="bg-slate-900 border border-slate-800 p-5 rounded-xl flex flex-wrap gap-3"
        >
          <input
            type="text"
            placeholder="Merchant (e.g., Zomato)"
            value={merchant}
            onChange={(e) => setMerchant(e.target.value)}
            className="bg-slate-800 px-3 py-2 rounded-lg flex-1 min-w-[180px]"
          />
          <input
            type="number"
            placeholder="Amount (negative for income)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="bg-slate-800 px-3 py-2 rounded-lg w-52"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="bg-slate-800 px-3 py-2 rounded-lg"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="bg-emerald-600 hover:bg-emerald-500 px-4 py-2 rounded-lg font-medium cursor-pointer"
          >
            Add Transaction
          </button>
        </form>

        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-800/70 text-slate-300">
              <tr>
                <th className="p-3">Date</th>
                <th className="p-3">Merchant</th>
                <th className="p-3">Category</th>
                <th className="p-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {data.transactions.map((tx) => (
                <tr key={tx.id} className="border-t border-slate-800">
                  <td className="p-3 text-slate-400">
                    {new Date(tx.date).toLocaleDateString('en-IN')}
                  </td>
                  <td className="p-3 font-medium">{tx.merchant}</td>
                  <td className="p-3">
                    <select
                      value={tx.category}
                      onChange={(e) => handleCategoryChange(tx.id, e.target.value)}
                      className="bg-slate-800 px-2 py-1 rounded text-xs"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td
                    className={`p-3 text-right font-semibold ${
                      tx.amount < 0 ? 'text-emerald-400' : 'text-slate-100'
                    }`}
                  >
                    {tx.amount < 0
                      ? `+₹${Math.abs(tx.amount).toLocaleString('en-IN')}`
                      : `-₹${tx.amount.toLocaleString('en-IN')}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
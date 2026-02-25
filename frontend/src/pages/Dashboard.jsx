import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { DollarSign, Package, AlertTriangle, Receipt, TrendingUp } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/api/reports/dashboard').then(({ data }) => {
      setStats(data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary-500 border-t-transparent" />
      </div>
    );
  }

  const cards = [
    {
      title: 'Sales Today',
      value: `₹${(stats?.total_sales_today || 0).toLocaleString('en-IN')}`,
      icon: DollarSign,
      color: 'text-green-400',
      bg: 'bg-green-500/10',
    },
    {
      title: 'Total Revenue',
      value: `₹${(stats?.total_revenue || 0).toLocaleString('en-IN')}`,
      icon: TrendingUp,
      color: 'text-primary-400',
      bg: 'bg-primary-500/10',
    },
    {
      title: 'Low Stock Alerts',
      value: stats?.low_stock_count ?? 0,
      icon: AlertTriangle,
      color: 'text-amber-400',
      bg: 'bg-amber-500/10',
      link: '/products?low_stock=1',
    },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">Dashboard</h1>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => (
          <Card key={c.title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-400">{c.title}</CardTitle>
              <div className={`rounded-full p-2 ${c.bg} ${c.color}`}>
                <c.icon className="h-5 w-5" />
              </div>
            </CardHeader>
            <CardContent>
              {c.link ? (
                <Link to={c.link}>
                  <p className="text-2xl font-bold text-white">{c.value}</p>
                </Link>
              ) : (
                <p className="text-2xl font-bold text-white">{c.value}</p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Monthly Sales</CardTitle>
            <CardDescription>Last 6 months</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats?.monthly_sales || []}>
                  <XAxis dataKey="month" stroke="#9ca3af" fontSize={12} />
                  <YAxis stroke="#9ca3af" fontSize={12} tickFormatter={(v) => `₹${v / 1000}k`} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151' }}
                    formatter={(v) => [`₹${Number(v).toLocaleString()}`, 'Sales']}
                    labelFormatter={(l) => `Month: ${l}`}
                  />
                  <Bar dataKey="total" fill="#dc2626" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Invoices</CardTitle>
            <CardDescription>Latest transactions</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {(stats?.recent_invoices || []).slice(0, 5).map((inv) => (
                <Link
                  key={inv.id}
                  to={`/invoices/${inv.id}`}
                  className="flex items-center justify-between rounded-lg border border-gray-700 p-3 transition hover:bg-gray-800"
                >
                  <div className="flex items-center gap-3">
                    <Receipt className="h-4 w-4 text-gray-400" />
                    <div>
                      <p className="font-medium text-white">{inv.invoice_number}</p>
                      <p className="text-sm text-gray-400">{inv.customer_name}</p>
                    </div>
                  </div>
                  <p className="font-semibold text-primary-400">₹{Number(inv.total_amount).toLocaleString()}</p>
                </Link>
              ))}
              {(!stats?.recent_invoices || stats.recent_invoices.length === 0) && (
                <p className="py-8 text-center text-gray-500">No recent invoices</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import api from '../lib/api';
import { Card, CardContent } from '../components/ui/card';
import { RotateCcw } from 'lucide-react';

export default function Returns() {
  const [returns, setReturns] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/api/returns').then(({ data }) => {
      setReturns(data);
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

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">Sale Returns</h1>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-700 bg-gray-800/50">
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-300">Return No</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-300">Invoice ID</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-gray-300">Amount</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-300">Reason</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-300">Date</th>
                </tr>
              </thead>
              <tbody>
                {returns.map((r) => (
                  <tr key={r.id} className="border-b border-gray-800 hover:bg-gray-800/30">
                    <td className="px-4 py-3 font-medium text-white">{r.return_number}</td>
                    <td className="px-4 py-3 text-gray-400">{r.invoice_id}</td>
                    <td className="px-4 py-3 text-right font-semibold text-primary-400">₹{Number(r.total_amount).toLocaleString()}</td>
                    <td className="px-4 py-3 text-gray-400 max-w-xs truncate">{r.reason || '-'}</td>
                    <td className="px-4 py-3 text-gray-400">{r.created_at ? new Date(r.created_at).toLocaleString() : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {returns.length === 0 && <p className="py-12 text-center text-gray-500">No returns yet</p>}
        </CardContent>
      </Card>
    </div>
  );
}

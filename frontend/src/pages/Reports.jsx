import { useEffect, useState } from 'react';
import api from '../lib/api';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { FileSpreadsheet, FileText } from 'lucide-react';

export default function Reports() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    const params = {};
    if (startDate) params.start_date = startDate;
    if (endDate) params.end_date = endDate;
    api.get('/api/reports/sales', { params }).then(({ data }) => {
      setReports(data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [startDate, endDate]);

  const handleExportExcel = async () => {
    try {
      const params = {};
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      const { data } = await api.get('/api/reports/sales/export/excel', { params, responseType: 'blob' });
      const url = URL.createObjectURL(data);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'sales_report.xlsx';
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      alert('Export failed');
    }
  };

  const handleExportCsv = async () => {
    try {
      const params = {};
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      const { data } = await api.get('/api/reports/sales/export/csv', { params, responseType: 'text' });
      const blob = new Blob([data], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'sales_report.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      alert('Export failed');
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">Sales Reports</h1>

      <Card>
        <CardHeader>
          <CardTitle>Date Range</CardTitle>
          <CardContent className="flex flex-wrap gap-4 pt-4">
            <div>
              <Label>Start Date</Label>
              <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="mt-1 w-40" />
            </div>
            <div>
              <Label>End Date</Label>
              <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="mt-1 w-40" />
            </div>
            <div className="flex items-end gap-2">
              <Button variant="outline" onClick={handleExportExcel}>
                <FileSpreadsheet className="mr-2 h-4 w-4" />
                Export Excel
              </Button>
              <Button variant="outline" onClick={handleExportCsv}>
                <FileText className="mr-2 h-4 w-4" />
                Export CSV
              </Button>
            </div>
          </CardContent>
        </CardHeader>
      </Card>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-700 bg-gray-800/50">
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-300">Date</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-300">Invoice No</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-300">Customer</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-gray-300">Amount</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-gray-300">GST</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-300">Payment</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((r) => (
                  <tr key={r.id} className="border-b border-gray-800 hover:bg-gray-800/30">
                    <td className="px-4 py-3 text-gray-300">{r.date}</td>
                    <td className="px-4 py-3 font-medium text-white">{r.invoice_number}</td>
                    <td className="px-4 py-3 text-gray-400">{r.customer_name}</td>
                    <td className="px-4 py-3 text-right font-semibold text-primary-400">₹{Number(r.total_amount).toLocaleString()}</td>
                    <td className="px-4 py-3 text-right text-gray-400">₹{Number(r.gst_amount).toLocaleString()}</td>
                    <td className="px-4 py-3 text-gray-400 capitalize">{r.payment_mode}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {reports.length === 0 && <p className="py-12 text-center text-gray-500">No sales data</p>}
        </CardContent>
      </Card>
    </div>
  );
}

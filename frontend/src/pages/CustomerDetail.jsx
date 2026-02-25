import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Download } from 'lucide-react';

export default function CustomerDetail() {
  const { id } = useParams();
  const [customer, setCustomer] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get(`/api/customers/${id}`),
      api.get(`/api/customers/${id}/invoices`),
    ]).then(([c, inv]) => {
      setCustomer(c.data);
      setInvoices(inv.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [id]);

  const downloadPdf = async (invoiceId) => {
    try {
      const { data } = await api.get(`/api/invoices/${invoiceId}/pdf`, { responseType: 'blob' });
      const url = URL.createObjectURL(data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `invoice_${invoiceId}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      alert('Could not download PDF');
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary-500 border-t-transparent" />
      </div>
    );
  }
  if (!customer) return <p className="text-gray-400">Customer not found</p>;

  return (
    <div className="space-y-6">
      <Link to="/customers" className="text-sm text-primary-400 hover:underline">← Back to Customers</Link>
      <h1 className="text-2xl font-bold text-white">Customer: {customer.customer_name}</h1>

      <Card>
        <CardHeader>
          <CardTitle>Details</CardTitle>
          <CardContent className="pt-0">
            <div className="grid gap-2 text-sm">
              <p><span className="text-gray-400">Phone:</span> {customer.phone || '-'}</p>
              <p><span className="text-gray-400">Address:</span> {customer.address || '-'}</p>
              <p><span className="text-gray-400">GST No:</span> {customer.gst_number || '-'}</p>
            </div>
          </CardContent>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Purchase History</CardTitle>
          <CardDescription>Invoices for this customer</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {invoices.map((inv) => (
              <div key={inv.id} className="flex items-center justify-between rounded-lg border border-gray-700 p-3">
                <div>
                  <p className="font-medium text-white">{inv.invoice_number}</p>
                  <p className="text-sm text-gray-400">{new Date(inv.created_at).toLocaleString()}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-primary-400">₹{Number(inv.total_amount).toLocaleString()}</span>
                  <Button size="sm" variant="outline" onClick={() => downloadPdf(inv.id)}>
                    <Download className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
            {invoices.length === 0 && <p className="py-8 text-center text-gray-500">No invoices yet</p>}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

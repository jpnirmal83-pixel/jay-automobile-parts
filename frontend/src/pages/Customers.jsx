import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../lib/api';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent } from '../components/ui/card';
import * as Dialog from '@radix-ui/react-dialog';
import { Plus, Pencil, Trash2, Users } from 'lucide-react';

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState({ open: false, customer: null });
  const [form, setForm] = useState({ customer_name: '', phone: '', address: '', gst_number: '' });

  const load = () => {
    api.get('/api/customers', { params: search ? { search } : {} }).then(({ data }) => setCustomers(data));
  };

  useEffect(() => {
    api.get('/api/customers', { params: search ? { search } : {} }).then(({ data }) => {
      setCustomers(data);
      setLoading(false);
    });
  }, [search]);

  const handleSave = async () => {
    if (modal.customer) {
      await api.put(`/api/customers/${modal.customer.id}`, form);
    } else {
      await api.post('/api/customers', form);
    }
    setModal({ open: false, customer: null });
    load();
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this customer?')) return;
    await api.delete(`/api/customers/${id}`);
    load();
  };

  const openEdit = (c) => {
    setForm({ customer_name: c.customer_name, phone: c.phone || '', address: c.address || '', gst_number: c.gst_number || '' });
    setModal({ open: true, customer: c });
  };

  const openNew = () => {
    setForm({ customer_name: '', phone: '', address: '', gst_number: '' });
    setModal({ open: true, customer: null });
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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold text-white">Customers</h1>
        <div className="flex gap-2">
          <Input placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-xs" />
          <Button onClick={openNew}><Plus className="mr-2 h-4 w-4" />Add Customer</Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-700 bg-gray-800/50">
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-300">Name</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-300">Phone</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-300">Address</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-300">GST No</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-gray-300">Actions</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.id} className="border-b border-gray-800 hover:bg-gray-800/30">
                    <td className="px-4 py-3">
                      <Link to={`/customers/${c.id}`} className="flex items-center gap-2 font-medium text-white hover:text-primary-400">
                        <Users className="h-4 w-4 text-gray-500" />
                        {c.customer_name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-gray-400">{c.phone || '-'}</td>
                    <td className="px-4 py-3 text-gray-400 max-w-xs truncate">{c.address || '-'}</td>
                    <td className="px-4 py-3 text-gray-400">{c.gst_number || '-'}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" size="sm" onClick={() => openEdit(c)}><Pencil className="h-4 w-4" /></Button>
                        <Button variant="destructive" size="sm" onClick={() => handleDelete(c.id)}><Trash2 className="h-4 w-4" /></Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Dialog.Root open={modal.open} onOpenChange={(o) => setModal({ ...modal, open: o })}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-lg border border-gray-700 bg-gray-900 p-6">
            <Dialog.Title className="text-xl font-bold text-white">{modal.customer ? 'Edit Customer' : 'Add Customer'}</Dialog.Title>
            <div className="mt-4 space-y-4">
              <div>
                <Label>Name</Label>
                <Input
                  value={form.customer_name}
                  onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                  className="mt-1"
                  required
                />
              </div>
              <div>
                <Label>Mobile No</Label>
                <Input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="Customer mobile number"
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Address</Label>
                <Input
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="mt-1"
                />
              </div>
              <div>
                <Label>GST Number</Label>
                <Input
                  value={form.gst_number}
                  onChange={(e) => setForm({ ...form, gst_number: e.target.value })}
                  className="mt-1"
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setModal({ open: false, customer: null })}>Cancel</Button>
              <Button onClick={handleSave}>Save</Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}

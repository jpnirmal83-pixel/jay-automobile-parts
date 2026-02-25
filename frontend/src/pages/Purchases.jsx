import { useEffect, useState } from 'react';
import api from '../lib/api';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent } from '../components/ui/card';
import * as Dialog from '@radix-ui/react-dialog';
import { Plus, Truck } from 'lucide-react';

export default function Purchases() {
  const [purchases, setPurchases] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ supplier_id: '', notes: '', items: [{ product_id: '', quantity: 1, price: 0 }] });

  const load = () => {
    api.get('/api/purchases').then(({ data }) => setPurchases(data));
  };

  useEffect(() => {
    Promise.all([api.get('/api/purchases'), api.get('/api/suppliers'), api.get('/api/products')]).then(([p, s, pr]) => {
      setPurchases(p.data);
      setSuppliers(s.data);
      setProducts(pr.data);
      setLoading(false);
    });
  }, []);

  const addItem = () => setForm({ ...form, items: [...form.items, { product_id: '', quantity: 1, price: 0 }] });
  const removeItem = (i) => setForm({ ...form, items: form.items.filter((_, idx) => idx !== i) });
  const updateItem = (i, f) => setForm({ ...form, items: form.items.map((it, idx) => (idx === i ? { ...it, ...f(it) } : it)) });

  const handleSave = async () => {
    const items = form.items.filter((it) => it.product_id && it.quantity > 0);
    if (!form.supplier_id || items.length === 0) {
      alert('Select supplier and add at least one product.');
      return;
    }
    try {
      await api.post('/api/purchases', { supplier_id: Number(form.supplier_id), items: items.map((it) => ({ product_id: Number(it.product_id), quantity: Number(it.quantity), price: parseFloat(it.price) || 0 })), notes: form.notes || null });
      setModal(false);
      setForm({ supplier_id: '', notes: '', items: [{ product_id: '', quantity: 1, price: 0 }] });
      load();
    } catch (e) {
      alert(e.response?.data?.detail || 'Failed');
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
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Purchases</h1>
        <Button onClick={() => setModal(true)}><Plus className="mr-2 h-4 w-4" />New Purchase</Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-700 bg-gray-800/50">
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-300">Date</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-300">Supplier</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-gray-300">Amount</th>
                </tr>
              </thead>
              <tbody>
                {purchases.map((p) => (
                  <tr key={p.id} className="border-b border-gray-800 hover:bg-gray-800/30">
                    <td className="px-4 py-3 text-gray-300">{p.created_at ? new Date(p.created_at).toLocaleDateString() : '-'}</td>
                    <td className="px-4 py-3 font-medium text-white">{p.supplier_name}</td>
                    <td className="px-4 py-3 text-right font-semibold text-primary-400">₹{Number(p.total_amount).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {purchases.length === 0 && <p className="py-12 text-center text-gray-500">No purchases yet</p>}
        </CardContent>
      </Card>

      <Dialog.Root open={modal} onOpenChange={setModal}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-full max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-lg border border-gray-700 bg-gray-900 p-6">
            <Dialog.Title className="text-xl font-bold text-white">New Purchase Entry</Dialog.Title>
            <div className="mt-4 space-y-4">
              <div>
                <Label>Supplier</Label>
                <select value={form.supplier_id} onChange={(e) => setForm({ ...form, supplier_id: e.target.value })} className="mt-1 flex h-10 w-full rounded-md border border-gray-600 bg-gray-900 px-3 py-2 text-sm text-white">
                  <option value="">Select supplier (e.g. Bosch, TVS, MGP)</option>
                  {suppliers.map((s) => <option key={s.id} value={s.id}>{s.supplier_name}</option>)}
                </select>
              </div>
              <div>
                <Label>Notes</Label>
                <Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="mt-1" />
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <Label>Items</Label>
                  <Button variant="outline" size="sm" onClick={addItem}>Add Item</Button>
                </div>
                <div className="mt-2 space-y-2">
                  {form.items.map((it, i) => (
                    <div key={i} className="flex gap-2 items-center">
                      <select value={it.product_id} onChange={(e) => updateItem(i, () => ({ product_id: e.target.value, price: products.find((p) => String(p.id) === e.target.value)?.purchase_price || 0 }))} className="h-10 flex-1 rounded-md border border-gray-600 bg-gray-900 px-3 py-2 text-sm text-white">
                        <option value="">Product</option>
                        {products.map((p) => <option key={p.id} value={p.id}>{p.product_name}</option>)}
                      </select>
                      <Input type="number" min="1" value={it.quantity} onChange={(e) => updateItem(i, () => ({ quantity: parseInt(e.target.value) || 1 }))} className="w-20" />
                      <Input type="number" step="0.01" value={it.price} onChange={(e) => updateItem(i, () => ({ price: parseFloat(e.target.value) || 0 }))} className="w-24" placeholder="Price" />
                      <Button variant="ghost" size="icon" onClick={() => removeItem(i)}>×</Button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setModal(false)}>Cancel</Button>
              <Button onClick={handleSave}>Save Purchase</Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}

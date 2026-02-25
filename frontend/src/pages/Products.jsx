import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../lib/api';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import * as Dialog from '@radix-ui/react-dialog';
import { Plus, Pencil, Trash2, Package } from 'lucide-react';

export default function Products() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [searchParams] = useSearchParams();
  const lowStockOnly = searchParams.get('low_stock') === '1';
  const [modal, setModal] = useState({ open: false, product: null });
  const [form, setForm] = useState({
    product_name: '',
    part_number: '',
    category_id: '',
    supplier_id: '',
    purchase_price: 0,
    selling_price: 0,
    gst_percentage: 18,
    hsn_code: '8708',
    stock_quantity: 0,
    min_stock_alert: 5,
    barcode: '',
  });

  const loadProducts = () => {
    const params = {};
    if (search) params.search = search;
    if (lowStockOnly) params.low_stock_only = true;
    api.get('/api/products', { params }).then(({ data }) => setProducts(data));
  };

  useEffect(() => {
    const params = {};
    if (search) params.search = search;
    if (lowStockOnly) params.low_stock_only = true;
    Promise.all([
      api.get('/api/products', { params }),
      api.get('/api/categories'),
      api.get('/api/suppliers'),
    ]).then(([pr, cat, sup]) => {
      setProducts(pr.data);
      setCategories(cat.data);
      setSuppliers(sup.data);
      setLoading(false);
    });
  }, [search, lowStockOnly]);

  const handleSave = async () => {
    const payload = { ...form };
    payload.category_id = form.category_id ? Number(form.category_id) : null;
    payload.supplier_id = form.supplier_id ? Number(form.supplier_id) : null;
    if (modal.product) {
      await api.put(`/api/products/${modal.product.id}`, payload);
    } else {
      await api.post('/api/products', payload);
    }
    setModal({ open: false, product: null });
    loadProducts();
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this product?')) return;
    await api.delete(`/api/products/${id}`);
    loadProducts();
  };

  const openEdit = (p) => {
    setForm({
      product_name: p.product_name,
      part_number: p.part_number || '',
      category_id: p.category_id || '',
      supplier_id: p.supplier_id || '',
      purchase_price: p.purchase_price || 0,
      selling_price: p.selling_price,
      gst_percentage: p.gst_percentage || 18,
      hsn_code: p.hsn_code || '8708',
      stock_quantity: p.stock_quantity || 0,
      min_stock_alert: p.min_stock_alert || 5,
      barcode: p.barcode || '',
    });
    setModal({ open: true, product: p });
  };

  const openNew = () => {
    setForm({
      product_name: '',
      part_number: '',
      category_id: '',
      supplier_id: '',
      purchase_price: 0,
      selling_price: 0,
      gst_percentage: 18,
      hsn_code: '8708',
      stock_quantity: 0,
      min_stock_alert: 5,
      barcode: '',
    });
    setModal({ open: true, product: null });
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
        <h1 className="text-2xl font-bold text-white">Products</h1>
        <div className="flex gap-2">
          <Input
            placeholder="Search by name, part no, barcode..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="max-w-xs"
          />
          <Button onClick={openNew}>
            <Plus className="mr-2 h-4 w-4" />
            Add Product
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-700 bg-gray-800/50">
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-300">Product</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-300">Part No</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-gray-300">Price</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-gray-300">Stock</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-gray-300">GST %</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-gray-300">Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id} className="border-b border-gray-800 hover:bg-gray-800/30">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Package className="h-4 w-4 text-gray-500" />
                        <span className="font-medium text-white">{p.product_name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-400">{p.part_number || '-'}</td>
                    <td className="px-4 py-3 text-right font-medium text-white">₹{Number(p.selling_price).toFixed(2)}</td>
                    <td className="px-4 py-3 text-right">
                      <span className={p.stock_quantity <= p.min_stock_alert ? 'text-amber-400' : 'text-gray-300'}>
                        {p.stock_quantity}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-gray-400">{p.gst_percentage}%</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" size="sm" onClick={() => openEdit(p)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="destructive" size="sm" onClick={() => handleDelete(p.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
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
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-full max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-lg border border-gray-700 bg-gray-900 p-6">
            <Dialog.Title className="text-xl font-bold text-white">
              {modal.product ? 'Edit Product' : 'Add Product'}
            </Dialog.Title>
            <div className="mt-4 space-y-4">
              <div>
                <Label>Product Name</Label>
                <Input value={form.product_name} onChange={(e) => setForm({ ...form, product_name: e.target.value })} className="mt-1" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Part Number</Label>
                  <Input value={form.part_number} onChange={(e) => setForm({ ...form, part_number: e.target.value })} className="mt-1" />
                </div>
                <div>
                  <Label>Barcode</Label>
                  <Input value={form.barcode} onChange={(e) => setForm({ ...form, barcode: e.target.value })} className="mt-1" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Category</Label>
                  <select
                    value={form.category_id}
                    onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                    className="mt-1 flex h-10 w-full rounded-md border border-gray-600 bg-gray-900 px-3 py-2 text-sm text-white"
                  >
                    <option value="">Select category (e.g. Engine Parts, Brake System)</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.category_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label>Supplier</Label>
                  <select
                    value={form.supplier_id}
                    onChange={(e) => setForm({ ...form, supplier_id: e.target.value })}
                    className="mt-1 flex h-10 w-full rounded-md border border-gray-600 bg-gray-900 px-3 py-2 text-sm text-white"
                  >
                    <option value="">Select supplier (e.g. Bosch, TVS, MGP)</option>
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>{s.supplier_name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Purchase Price (₹)</Label>
                  <Input type="number" step="0.01" value={form.purchase_price} onChange={(e) => setForm({ ...form, purchase_price: parseFloat(e.target.value) || 0 })} className="mt-1" />
                </div>
                <div>
                  <Label>Selling Price (₹)</Label>
                  <Input type="number" step="0.01" value={form.selling_price} onChange={(e) => setForm({ ...form, selling_price: parseFloat(e.target.value) || 0 })} className="mt-1" required />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>GST %</Label>
                  <Input type="number" step="0.01" value={form.gst_percentage} onChange={(e) => setForm({ ...form, gst_percentage: parseFloat(e.target.value) || 18 })} className="mt-1" />
                </div>
                <div>
                  <Label>HSN Code</Label>
                  <Input value={form.hsn_code} onChange={(e) => setForm({ ...form, hsn_code: e.target.value })} className="mt-1" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Stock Qty</Label>
                  <Input type="number" value={form.stock_quantity} onChange={(e) => setForm({ ...form, stock_quantity: parseInt(e.target.value) || 0 })} className="mt-1" />
                </div>
                <div>
                  <Label>Min Stock Alert</Label>
                  <Input type="number" value={form.min_stock_alert} onChange={(e) => setForm({ ...form, min_stock_alert: parseInt(e.target.value) || 5 })} className="mt-1" />
                </div>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setModal({ open: false, product: null })}>Cancel</Button>
              <Button onClick={handleSave}>Save</Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}

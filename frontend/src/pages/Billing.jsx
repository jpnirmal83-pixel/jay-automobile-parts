import { useState, useEffect, useRef } from 'react';
import api from '../lib/api';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent } from '../components/ui/card';
import { Search, Plus, Minus, Trash2, Receipt, Download } from 'lucide-react';

export default function Billing() {
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [cart, setCart] = useState([]);
  const [customerId, setCustomerId] = useState('');
  const [discount, setDiscount] = useState(0);
  const [paymentMode, setPaymentMode] = useState('cash');
  const [loading, setLoading] = useState(false);
  const searchInputRef = useRef(null);

  useEffect(() => {
    api.get('/api/customers').then(({ data }) => setCustomers(data));
  }, []);

  const createWalkIn = async () => {
    try {
      const { data } = await api.post('/api/customers', { customer_name: 'Walk-in Customer', phone: '', address: '', gst_number: '' });
      setCustomers([...customers, data]);
      setCustomerId(String(data.id));
    } catch (e) {
      alert('Could not create walk-in customer');
    }
  };

  useEffect(() => {
    if (search.length < 1) {
      setSearchResults([]);
      return;
    }
    const t = search.trim();
    api.get('/api/products', { params: { search: t } }).then(({ data }) => setSearchResults(data.slice(0, 8)));
  }, [search]);

  const addByBarcode = async (barcode) => {
    try {
      const { data } = await api.get(`/api/products/barcode/${encodeURIComponent(barcode)}`);
      addToCart(data);
    } catch {
      setSearch(barcode);
      searchInputRef.current?.focus();
    }
  };

  const addToCart = (product) => {
    const existing = cart.find((c) => c.product_id === product.id);
    if (existing) {
      if (existing.quantity >= product.stock_quantity) return;
      const newQty = existing.quantity + 1;
      const taxable = existing.price * newQty;
      const gstPct = existing.gst_percentage || 18;
      const gstAmt = taxable * (gstPct / 100);
      setCart(cart.map((c) => (c.product_id === product.id ? { ...c, quantity: newQty, gst_amount: gstAmt, subtotal: taxable + gstAmt } : c)));
    } else {
      const gstPct = product.gst_percentage || 18;
      const price = product.selling_price;
      const taxable = price * 1;
      const gstAmt = taxable * (gstPct / 100);
      const subtotal = taxable + gstAmt;
      setCart([...cart, { product, product_id: product.id, quantity: 1, price, gst_percentage: gstPct, gst_amount: gstAmt, subtotal }]);
    }
    setSearch('');
    setSearchResults([]);
  };

  const updateQty = (productId, delta) => {
    setCart(cart.map((c) => {
      if (c.product_id !== productId) return c;
      const product = c.product;
      const newQty = Math.max(0, Math.min(product.stock_quantity, c.quantity + delta));
      if (newQty === 0) return null;
      const taxable = c.price * newQty;
      const gstAmt = taxable * ((c.gst_percentage || 18) / 100);
      return { ...c, quantity: newQty, gst_amount: gstAmt, subtotal: taxable + gstAmt };
    }).filter(Boolean));
  };

  const removeFromCart = (productId) => {
    setCart(cart.filter((c) => c.product_id !== productId));
  };

  const subtotalBeforeGst = cart.reduce((s, c) => s + c.price * c.quantity, 0);
  const totalGst = cart.reduce((s, c) => s + c.gst_amount, 0);
  const totalAmount = cart.reduce((s, c) => s + c.subtotal, 0) - discount;

  const handleCheckout = async () => {
    const custId = customerId ? Number(customerId) : null;
    if (!custId) {
      alert('Please select a customer. Use "Add Walk-in" if billing to a walk-in customer.');
      return;
    }
    setLoading(true);
    try {
      const payload = {
        customer_id: custId,
        discount,
        payment_mode: paymentMode,
        items: cart.map((c) => ({ product_id: c.product_id, quantity: c.quantity, price: c.price })),
      };
      const { data } = await api.post('/api/invoices', payload);
      setCart([]);
      setDiscount(0);
      const pdfResp = await api.get(`/api/invoices/${data.id}/pdf`, { responseType: 'blob' });
      const url = URL.createObjectURL(pdfResp.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `invoice_${data.invoice_number}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      alert(`Invoice ${data.invoice_number} created and PDF downloaded.`);
    } catch (err) {
      alert(err.response?.data?.detail || 'Checkout failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">Billing</h1>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardContent className="p-4">
              <Label>Search product (name / part no / barcode)</Label>
              <div className="mt-2 flex gap-2">
                <Input
                  ref={searchInputRef}
                  placeholder="Type or scan barcode..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && search.trim()) {
                      addByBarcode(search.trim());
                    }
                  }}
                  className="flex-1"
                />
              </div>
              {searchResults.length > 0 && (
                <div className="mt-2 max-h-48 overflow-y-auto rounded border border-gray-700">
                  {searchResults.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => addToCart(p)}
                      className="flex w-full items-center justify-between px-4 py-2 text-left hover:bg-gray-800"
                    >
                      <span className="font-medium text-white">{p.product_name}</span>
                      <span className="text-primary-400">₹{Number(p.selling_price).toFixed(2)} (Stock: {p.stock_quantity})</span>
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <h3 className="mb-4 font-semibold text-white">Cart</h3>
              <div className="space-y-2">
                {cart.map((c) => (
                  <div key={c.product_id} className="flex items-center justify-between rounded border border-gray-700 p-3">
                    <div>
                      <p className="font-medium text-white">{c.product.product_name}</p>
                      <p className="text-sm text-gray-400">₹{Number(c.price).toFixed(2)} × {c.quantity} | GST {c.gst_percentage}%</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="icon" onClick={() => updateQty(c.product_id, -1)}>
                        <Minus className="h-4 w-4" />
                      </Button>
                      <span className="w-8 text-center font-medium text-white">{c.quantity}</span>
                      <Button variant="outline" size="icon" onClick={() => updateQty(c.product_id, 1)}>
                        <Plus className="h-4 w-4" />
                      </Button>
                      <span className="w-24 text-right font-semibold text-primary-400">₹{Number(c.subtotal).toFixed(2)}</span>
                      <Button variant="ghost" size="icon" onClick={() => removeFromCart(c.product_id)}>
                        <Trash2 className="h-4 w-4 text-red-400" />
                      </Button>
                    </div>
                  </div>
                ))}
                {cart.length === 0 && <p className="py-8 text-center text-gray-500">Cart is empty</p>}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardContent className="p-4 space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <Label>Customer</Label>
                  <Button variant="link" size="sm" onClick={createWalkIn}>Add Walk-in</Button>
                </div>
                <select
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  className="mt-1 flex h-10 w-full rounded-md border border-gray-600 bg-gray-900 px-3 py-2 text-sm text-white"
                >
                  <option value="">Select customer</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>{c.customer_name}</option>
                  ))}
                </select>
              </div>
              <div>
                <Label>Discount (₹)</Label>
                <Input type="number" min="0" step="0.01" value={discount} onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)} className="mt-1" />
              </div>
              <div>
                <Label>Payment Mode</Label>
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                  className="mt-1 flex h-10 w-full rounded-md border border-gray-600 bg-gray-900 px-3 py-2 text-sm text-white"
                >
                  <option value="cash">Cash</option>
                  <option value="upi">UPI</option>
                  <option value="card">Card</option>
                </select>
              </div>
              <div className="border-t border-gray-700 pt-4">
                <div className="flex justify-between text-sm text-gray-400"><span>Subtotal</span><span>₹{subtotalBeforeGst.toFixed(2)}</span></div>
                <div className="flex justify-between text-sm text-gray-400"><span>GST</span><span>₹{totalGst.toFixed(2)}</span></div>
                <div className="flex justify-between text-sm text-gray-400"><span>Discount</span><span>-₹{discount.toFixed(2)}</span></div>
                <div className="mt-2 flex justify-between text-lg font-bold text-white"><span>Grand Total</span><span>₹{totalAmount.toFixed(2)}</span></div>
              </div>
              <Button className="w-full" size="lg" onClick={handleCheckout} disabled={cart.length === 0 || loading}>
                {loading ? 'Processing...' : 'Generate Invoice & Download PDF'}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

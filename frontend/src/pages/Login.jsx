import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../lib/api';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { ShoppingCart, Cog, Zap, Wrench, Percent } from 'lucide-react';

const offers = [
  'Up to 25% OFF on brake pads & discs',
  'Free installation on orders above ₹5000',
  'Genuine OEM parts – Best prices guaranteed',
  'Engine oil change – Flat 15% discount',
  'Bulk orders – Special wholesale rates',
];

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/api/auth/login', { email, password });
      localStorage.setItem('token', data.access_token);
      localStorage.setItem('user', JSON.stringify(data.user));
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.detail || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = (e) => {
    e.preventDefault();
    setEmail('');
    setPassword('');
    setError('');
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gray-950">
      {/* Background images & overlay */}
      <div className="absolute inset-0">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-15"
          style={{
            backgroundImage: 'url(https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?w=1920&auto=format&fit=crop)',
          }}
        />
        <div
          className="absolute inset-0 opacity-15"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23dc2626' fill-opacity='0.3'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          }}
        />
        <div
          className="absolute inset-0 bg-gradient-to-br from-gray-950 via-gray-900/95 to-primary-900/40"
          style={{ mixBlendMode: 'multiply' }}
        />
        {/* Decorative auto part icons */}
        <div className="absolute left-[10%] top-[20%] opacity-10">
          <Wrench className="h-24 w-24 text-primary-500" />
        </div>
        <div className="absolute right-[15%] top-[30%] opacity-10">
          <Cog className="h-20 w-20 text-primary-400" />
        </div>
        <div className="absolute bottom-[25%] left-[20%] opacity-10">
          <Zap className="h-16 w-16 text-primary-500" />
        </div>
        <div className="absolute bottom-[15%] right-[10%] opacity-10">
          <Cog className="h-28 w-28 text-primary-400" />
        </div>
      </div>

      {/* Scrolling offers bar */}
      <div className="absolute left-0 right-0 top-0 z-10 overflow-hidden border-b border-gray-800 bg-gray-900/95 py-2 backdrop-blur">
        <div className="flex animate-marquee whitespace-nowrap text-sm text-primary-400">
          {[...offers, ...offers].map((offer, i) => (
            <span key={i} className="mx-8 flex items-center gap-2">
              <Percent className="h-4 w-4 shrink-0 text-primary-500" />
              {offer}
            </span>
          ))}
        </div>
      </div>

      {/* Login card */}
      <div className="relative z-20 w-full max-w-md rounded-xl border border-gray-800 bg-gray-900/95 p-8 shadow-2xl backdrop-blur">
        <div className="mb-8 flex items-center justify-center gap-2">
          <ShoppingCart className="h-12 w-12 text-primary-500" />
          <h1 className="text-2xl font-bold text-white">JPND Auto Parts</h1>
        </div>
        <h2 className="mb-6 text-center text-lg text-gray-300">Sign in to your account</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-md bg-red-900/50 p-3 text-sm text-red-200">{error}</div>
          )}
          <div>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              className="mt-1"
            />
          </div>
          <div className="flex gap-3">
            <Button type="submit" className="flex-1" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign in'}
            </Button>
            <Button type="button" variant="outline" onClick={handleReset} className="flex-1">
              Reset
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

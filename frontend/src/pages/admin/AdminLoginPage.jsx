import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Mail, Lock, AlertCircle, UserCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

export default function AdminLoginPage() {
  const { loginAdmin, continueAsGuest } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await loginAdmin({ email, password });
      navigate('/admin/dashboard');
    } catch (err) {
      setError(err.message || 'Admin authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGuest = async () => {
    setError('');
    setSubmitting(true);
    try {
      await continueAsGuest('SUPER_ADMIN');
      navigate('/admin/dashboard');
    } catch (err) {
      setError(err.message || 'Failed to start Guest Admin demo.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <div className="lab-card w-full max-w-md rounded-2xl p-8">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-[#0B1F33]">Super Admin Login</h1>
          <p className="mt-1 text-sm text-slate-600">
            Private platform owner portal for hospital verification and governance
          </p>
        </div>

        {import.meta.env.DEV && (
          <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
            <p className="font-semibold">Initial Super Admin (Dev Mode Only)</p>
            <p className="mt-0.5">
              Email: <code>admin@esaral.demo</code> — Password configured via <code>SEED_ADMIN_PASSWORD</code>.
            </p>
          </div>
        )}

        {error && (
          <div className="mt-5 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">Admin Email</label>
            <div className="relative mt-1.5">
              <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@esaral.demo"
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Password</label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter Super Admin password"
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#0B1F33] py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#132F4C] disabled:opacity-60"
          >
            {submitting ? 'Authenticating...' : 'Sign In as Super Admin'}
          </button>
        </form>

        <div className="mt-4">
          <button
            type="button"
            disabled={submitting}
            onClick={handleGuest}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 py-2.5 text-sm font-semibold text-amber-900 transition hover:bg-amber-100"
          >
            <UserCheck className="h-4 w-4 text-amber-700" />
            Continue as Guest (Admin Demo)
          </button>
          <p className="mt-2 text-center text-[11px] text-slate-500">
            Guest Admin operates on isolated simulated demo data only.
          </p>
        </div>
      </div>
    </div>
  );
}

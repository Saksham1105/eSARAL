import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, Mail, Lock, AlertCircle, UserCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

export default function HospitalLoginPage() {
  const { loginHospital, continueAsGuest } = useAuth();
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
      await loginHospital({ email, password });
      navigate('/hospital/dashboard');
    } catch (err) {
      setError(err.message || 'Failed to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGuest = async () => {
    setError('');
    setSubmitting(true);
    try {
      await continueAsGuest('HOSPITAL');
      navigate('/hospital/dashboard');
    } catch (err) {
      setError(err.message || 'Failed to start guest hospital session.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <div className="lab-card w-full max-w-md rounded-2xl p-8">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF4FF] text-[#1677C8]">
            <Building2 className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-[#0B1F33]">Hospital Portal Login</h1>
          <p className="mt-1 text-sm text-slate-600">
            Access your verified hospital dashboard and authorized patient records
          </p>
        </div>

        {import.meta.env.DEV && (
          <div className="mt-4 rounded-xl border border-[#1677C8]/30 bg-[#EAF4FF]/60 p-3 text-xs text-slate-700">
            <p className="font-semibold text-[#0B1F33]">Demo Hospital Account (Dev Mode Only)</p>
            <p className="mt-0.5">Email: <code>hospital@esaral.demo</code> | Password: <code>Hospital@123</code></p>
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
            <label className="block text-sm font-medium text-slate-700">Official Hospital Email</label>
            <div className="relative mt-1.5">
              <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="hospital@example.org"
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 outline-none focus:border-[#1677C8]"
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
                placeholder="Enter your password"
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 outline-none focus:border-[#1677C8]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#1677C8] py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1262A8] disabled:opacity-60"
          >
            {submitting ? 'Signing in...' : 'Sign In as Hospital'}
          </button>
        </form>

        <div className="mt-4">
          <button
            type="button"
            disabled={submitting}
            onClick={handleGuest}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#14B8A6]/40 bg-[#DFF6F7]/50 py-2.5 text-sm font-semibold text-[#0B1F33] transition hover:bg-[#DFF6F7]"
          >
            <UserCheck className="h-4 w-4 text-[#0E7490]" />
            Continue as Guest (Hospital Demo)
          </button>
        </div>

        <p className="mt-6 text-center text-sm text-slate-600">
          New healthcare facility?{' '}
          <Link to="/hospital/register" className="font-semibold text-[#1677C8] hover:underline">
            Register Hospital
          </Link>
        </p>
      </div>
    </div>
  );
}

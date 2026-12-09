import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, Mail, Lock, AlertCircle, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const { login, continueAsGuest } = useAuth();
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
      await login({ email, password });
      navigate('/dashboard');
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
      await continueAsGuest('USER');
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Failed to start guest session.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <div className="lab-card w-full max-w-md rounded-2xl p-8">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#DFF6F7] text-[#0E7490]">
            <Activity className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-[#0B1F33]">Patient / User Login</h1>
          <p className="mt-1 text-sm text-slate-600">
            Sign in to view your medical reports and health insights
          </p>
        </div>

        {import.meta.env.DEV && (
          <div className="mt-4 rounded-xl border border-[#14B8A6]/30 bg-[#DFF6F7]/50 p-3 text-xs text-slate-700">
            <p className="font-semibold text-[#0B1F33]">Demo Patient Account (Dev Mode Only)</p>
            <p className="mt-0.5">Email: <code>patient@esaral.demo</code> | Password: <code>Patient@123</code></p>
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
            <label className="block text-sm font-medium text-slate-700">Email</label>
            <div className="relative mt-1.5">
              <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 outline-none focus:border-[#14B8A6]"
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
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 outline-none focus:border-[#14B8A6]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="lab-btn-primary w-full rounded-xl py-2.5 text-sm font-semibold text-white disabled:opacity-60"
          >
            {submitting ? 'Signing in...' : 'Sign In as Patient'}
          </button>
        </form>

        <div className="mt-4">
          <button
            type="button"
            disabled={submitting}
            onClick={handleGuest}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#1677C8]/30 bg-[#EAF4FF]/60 py-2.5 text-sm font-semibold text-[#0B1F33] transition hover:bg-[#EAF4FF]"
          >
            <UserCheck className="h-4 w-4 text-[#1677C8]" />
            Continue as Guest (Patient)
          </button>
        </div>

        <p className="mt-6 text-center text-sm text-slate-600">
          Don&apos;t have a patient account?{' '}
          <Link to="/register" className="font-semibold text-[#1677C8] hover:underline">
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
}

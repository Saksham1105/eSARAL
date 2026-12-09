import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

export default function HospitalRegisterPage() {
  const { registerHospital } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    hospitalName: '',
    email: '',
    password: '',
    address: '',
    contactNumber: '',
    registrationNumber: '',
    documentNote: '',
  });
  const [docFile, setDocFile] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (v) fd.append(k, v);
      });
      if (docFile) fd.append('document', docFile);

      await registerHospital(fd);
      navigate('/hospital/dashboard');
    } catch (err) {
      setError(err.message || 'Hospital registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-10">
      <div className="lab-card w-full max-w-lg rounded-2xl p-8">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF4FF] text-[#1677C8]">
            <Building2 className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-[#0B1F33]">Register Hospital</h1>
          <p className="mt-1 text-sm text-slate-600">
            All new hospital applications start in <strong>PENDING</strong> status until verified by Super Admin.
          </p>
        </div>

        {error && (
          <div className="mt-5 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">Hospital Name</label>
            <input
              name="hospitalName"
              type="text"
              required
              value={form.hospitalName}
              onChange={handleChange}
              placeholder="City Care Diagnostic Hospital"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#1677C8]"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">Official Email</label>
              <input
                name="email"
                type="email"
                required
                value={form.email}
                onChange={handleChange}
                placeholder="admin@hospital.org"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#1677C8]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Password</label>
              <input
                name="password"
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={handleChange}
                placeholder="Min 6 characters"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#1677C8]"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">Contact Number</label>
              <input
                name="contactNumber"
                type="text"
                required
                value={form.contactNumber}
                onChange={handleChange}
                placeholder="+91-141-555-0100"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#1677C8]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Registration / License No.</label>
              <input
                name="registrationNumber"
                type="text"
                required
                value={form.registrationNumber}
                onChange={handleChange}
                placeholder="MED-REG-2026-881"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#1677C8]"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Hospital Address</label>
            <input
              name="address"
              type="text"
              required
              value={form.address}
              onChange={handleChange}
              placeholder="Street, City, State"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#1677C8]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">
              Verification Document (PDF/PNG/JPG, optional)
            </label>
            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg"
              onChange={(e) => setDocFile(e.target.files?.[0] || null)}
              className="mt-1 w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-[#EAF4FF] file:px-3 file:py-1.5 file:font-semibold file:text-[#1677C8]"
            />
            <input
              name="documentNote"
              type="text"
              value={form.documentNote}
              onChange={handleChange}
              placeholder="Document reference / accreditation note (optional)"
              className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#1677C8]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#1677C8] py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1262A8] disabled:opacity-60"
          >
            {submitting ? 'Submitting Application...' : 'Submit Hospital Application'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Already registered?{' '}
          <Link to="/hospital/login" className="font-semibold text-[#1677C8] hover:underline">
            Hospital Login
          </Link>
        </p>
      </div>
    </div>
  );
}

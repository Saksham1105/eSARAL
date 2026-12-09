import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Save, LogOut, CheckCircle2, AlertCircle } from 'lucide-react';
import { api } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';

export default function HospitalProfilePage() {
  const { hospital, setHospital, logout } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    hospitalName: hospital?.hospitalName || '',
    address: hospital?.address || '',
    contactNumber: hospital?.contactNumber || '',
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState('');
  const [error, setError] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaved('');
    setError('');
    try {
      const res = await api.updateHospitalProfile(form);
      setHospital(res.hospital);
      setSaved('Hospital profile updated.');
    } catch (err) {
      setError(err.message || 'Failed to update hospital profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="lab-navy-card lab-dark-grid flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6 text-white">
        <div className="flex items-center gap-3">
          <Building2 className="h-7 w-7 text-[#14B8A6]" />
          <div>
            <h1 className="text-xl font-bold">{hospital?.hospitalName || 'Hospital Profile'}</h1>
            <p className="text-xs text-slate-300">
              {hospital?.officialEmail} · Status: <strong>{hospital?.verificationStatus}</strong>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={async () => {
            await logout();
            navigate('/');
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20"
        >
          <LogOut className="h-4 w-4" /> Logout
        </button>
      </div>

      {saved && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          <CheckCircle2 className="h-4 w-4" /> {saved}
        </div>
      )}
      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          <AlertCircle className="h-4 w-4" /> {error}
        </div>
      )}

      <form onSubmit={handleSave} className="lab-card space-y-4 rounded-2xl p-6">
        <div>
          <label className="block text-sm font-medium text-slate-700">Hospital Name</label>
          <input
            type="text"
            required
            value={form.hospitalName}
            onChange={(e) => setForm((p) => ({ ...p, hospitalName: e.target.value }))}
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#1677C8]"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">Address</label>
          <input
            type="text"
            required
            value={form.address}
            onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#1677C8]"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">Contact Number</label>
          <input
            type="text"
            required
            value={form.contactNumber}
            onChange={(e) => setForm((p) => ({ ...p, contactNumber: e.target.value }))}
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#1677C8]"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="lab-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
        >
          <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}

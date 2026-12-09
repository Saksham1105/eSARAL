import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Search, UserPlus, ArrowRight, ShieldCheck, ShieldOff, AlertCircle } from 'lucide-react';
import { api } from '../../api/client.js';

export default function HospitalPatientsPage() {
  const [patients, setPatients] = useState([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    name: '',
    patientCode: '',
    email: '',
    phone: '',
    age: '',
    sex: 'prefer_not_to_say',
    consentGranted: false,
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const loadPatients = async (query = q) => {
    setLoading(true);
    setError('');
    try {
      const data = await api.listHospitalPatients(query);
      setPatients(data.patients || []);
    } catch (err) {
      setError(err.message || 'Failed to load patients.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPatients('');
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.createHospitalPatient({
        ...form,
        age: form.age ? Number(form.age) : null,
      });
      setShowAdd(false);
      setForm({ name: '', patientCode: '', email: '', phone: '', age: '', sex: 'prefer_not_to_say', consentGranted: false, notes: '' });
      await loadPatients(q);
    } catch (err) {
      setError(err.message || 'Failed to register patient.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1F33]">Authorized Patient Directory</h1>
          <p className="text-sm text-slate-600">Search patients by name or Patient ID and manage consent-backed records.</p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="lab-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white"
        >
          <UserPlus className="h-4 w-4" /> Register Patient
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          loadPatients(q);
        }}
        className="flex flex-wrap gap-2"
      >
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by patient name or Patient ID..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-[#1677C8]"
          />
        </div>
        <button type="submit" className="rounded-xl bg-[#0B1F33] px-5 py-2 text-xs font-semibold text-white">
          Search
        </button>
      </form>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#14B8A6] border-t-transparent" />
        </div>
      ) : patients.length === 0 ? (
        <div className="lab-card rounded-2xl p-8 text-center text-sm text-slate-500">
          No patients registered yet.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {patients.map((p) => (
            <div key={p._id} className="lab-card flex flex-col justify-between rounded-2xl p-5">
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-lg bg-[#EAF4FF] px-2.5 py-0.5 font-mono text-xs font-bold text-[#1677C8]">
                    {p.patientCode}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      p.consentStatus === 'GRANTED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {p.consentStatus === 'GRANTED' ? (
                      <><ShieldCheck className="h-3 w-3" /> Consent Active</>
                    ) : (
                      <><ShieldOff className="h-3 w-3" /> Revoked</>
                    )}
                  </span>
                </div>
                <h2 className="mt-3 text-base font-bold text-[#0B1F33]">{p.name}</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Age: {p.age ?? 'N/A'} · Sex: {p.sex} · Reports: {p.reportCount || 0}
                </p>
              </div>
              <Link
                to={`/hospital/patients/${p._id}`}
                className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#1677C8]/30 bg-[#EAF4FF]/60 px-3 py-2 text-xs font-semibold text-[#0B1F33] hover:bg-[#EAF4FF]"
              >
                Open Patient Record <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ))}
        </div>
      )}

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <form onSubmit={handleCreate} className="w-full max-w-lg space-y-3 rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-[#0B1F33]">Register Authorized Patient</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                placeholder="Patient Full Name"
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#1677C8]"
              />
              <input
                type="text"
                placeholder="Patient ID (optional auto)"
                value={form.patientCode}
                onChange={(e) => setForm((prev) => ({ ...prev, patientCode: e.target.value }))}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#1677C8]"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="number"
                min={0}
                max={120}
                placeholder="Age"
                value={form.age}
                onChange={(e) => setForm((prev) => ({ ...prev, age: e.target.value }))}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#1677C8]"
              />
              <select
                value={form.sex}
                onChange={(e) => setForm((prev) => ({ ...prev, sex: e.target.value }))}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#1677C8]"
              >
                <option value="prefer_not_to_say">Prefer not to say</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <label className="flex items-start gap-2 rounded-xl border border-[#14B8A6]/30 bg-[#DFF6F7]/40 p-3 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={form.consentGranted}
                onChange={(e) => setForm((prev) => ({ ...prev, consentGranted: e.target.checked }))}
                className="mt-0.5 h-4 w-4 rounded"
              />
              <span>
                I confirm explicit patient consent has been obtained to store and process their
                laboratory reports through eSaral.
              </span>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !form.consentGranted}
                className="lab-btn-primary rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                {submitting ? 'Saving...' : 'Register Patient'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

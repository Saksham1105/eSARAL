import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Upload, FileDown, ShieldCheck, ShieldOff, TrendingUp, AlertCircle } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip } from 'recharts';
import { api } from '../../api/client.js';

export default function HospitalPatientDetailPage() {
  const { patientId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [comparison, setComparison] = useState(null);

  const loadDetail = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getHospitalPatientDetail(patientId);
      setData(res);
    } catch (err) {
      setError(err.message || 'Failed to load patient.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetail();
  }, [patientId]);

  const toggleConsent = async (action) => {
    setError('');
    try {
      await api.updateHospitalPatientConsent(patientId, action);
      setComparison(null);
      await loadDetail();
    } catch (err) {
      setError(err.message || 'Failed to update consent.');
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('report', file);
      await api.uploadHospitalPatientReport(patientId, fd);
      setFile(null);
      await loadDetail();
    } catch (err) {
      setError(err.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleCompare = async () => {
    if (selectedIds.length < 2) return;
    try {
      const res = await api.compareHospitalReports(patientId, selectedIds);
      setComparison(res);
    } catch (err) {
      setError(err.message || 'Comparison failed.');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#14B8A6] border-t-transparent" />
      </div>
    );
  }

  const patient = data?.patient;
  const restricted = Boolean(data?.consentRestricted);
  const reports = data?.reports || [];

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="lab-navy-card lab-dark-grid flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6 text-white">
        <div>
          <span className="rounded-md bg-white/10 px-2.5 py-0.5 font-mono text-xs text-[#14B8A6]">
            {patient?.patientCode}
          </span>
          <h1 className="mt-2 text-2xl font-bold">{patient?.name}</h1>
          <p className="text-xs text-slate-300">
            Consent Status: <strong>{patient?.consentStatus}</strong>
          </p>
        </div>
        {restricted ? (
          <button
            type="button"
            onClick={() => toggleConsent('grant')}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <ShieldCheck className="h-4 w-4" /> Record / Re-Grant Consent
          </button>
        ) : (
          <button
            type="button"
            onClick={() => toggleConsent('revoke')}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-400/50 bg-rose-500/20 px-4 py-2 text-xs font-semibold text-rose-100 hover:bg-rose-500/30"
          >
            <ShieldOff className="h-4 w-4" /> Revoke Patient Consent
          </button>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {restricted ? (
        <div className="lab-card rounded-2xl border border-rose-200 bg-rose-50/50 p-8 text-center">
          <ShieldOff className="mx-auto h-10 w-10 text-rose-600" />
          <h2 className="mt-3 text-lg font-bold text-[#0B1F33]">Access Restricted — Consent Revoked</h2>
          <p className="mt-1 text-sm text-slate-600">
            Medical reports and uploads are blocked until explicit patient consent is re-granted.
          </p>
        </div>
      ) : (
        <>
          <form onSubmit={handleUpload} className="lab-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6">
            <div>
              <h2 className="text-base font-bold text-[#0B1F33]">Upload Patient Medical Report</h2>
              <p className="text-xs text-slate-500">PDF, PNG, or JPG/JPEG (max 10 MB)</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="text-xs text-slate-600"
              />
              <button
                type="submit"
                disabled={!file || uploading}
                className="lab-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                <Upload className="h-4 w-4" />
                {uploading ? 'Processing...' : 'Upload & Analyze'}
              </button>
            </div>
          </form>

          <div className="lab-card rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-bold text-[#0B1F33]">Patient Medical Reports</h2>
              {selectedIds.length >= 2 && (
                <button
                  type="button"
                  onClick={handleCompare}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1677C8] px-3.5 py-2 text-xs font-semibold text-white"
                >
                  <TrendingUp className="h-3.5 w-3.5" /> Compare Selected ({selectedIds.length})
                </button>
              )}
            </div>

            {reports.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">No reports uploaded for this patient yet.</p>
            ) : (
              <div className="mt-4 divide-y divide-slate-100">
                {reports.map((r) => (
                  <div key={r._id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
                    <label className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(r._id)}
                        onChange={(e) =>
                          setSelectedIds((prev) =>
                            e.target.checked ? [...prev, r._id] : prev.filter((x) => x !== r._id)
                          )
                        }
                      />
                      <div>
                        <p className="font-semibold text-[#0B1F33]">{r.originalFileName}</p>
                        <p className="text-slate-500">
                          {new Date(r.uploadedAt).toLocaleString()} · {r.summaryStats?.totalTests || 0} tests
                        </p>
                      </div>
                    </label>
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/hospital/reports/${r._id}`}
                        className="rounded-lg bg-[#EAF4FF] px-3 py-1.5 font-semibold text-[#1677C8]"
                      >
                        Open Analysis &amp; AI Chat
                      </Link>
                      <button
                        type="button"
                        onClick={() => api.downloadHospitalReportPdf(r._id, r.originalFileName)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700"
                      >
                        <FileDown className="h-3.5 w-3.5" /> PDF
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {comparison && (
            <div className="lab-card space-y-4 rounded-2xl p-6">
              <h3 className="text-base font-bold text-[#0B1F33]">Biomarker Comparison</h3>
              <div className="grid gap-4 md:grid-cols-2">
                {(comparison.comparisons || []).slice(0, 6).map((c) => (
                  <div key={c.normalizedName} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex items-center justify-between text-xs font-bold text-[#0B1F33]">
                      <span>{c.testName} ({c.unit})</span>
                      {c.delta !== null && <span className="text-[#1677C8]">Delta: {c.delta > 0 ? `+${c.delta}` : c.delta}</span>}
                    </div>
                    <div className="mt-2 h-36">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={c.points}>
                          <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                          <YAxis tick={{ fontSize: 10 }} />
                          <Tooltip />
                          <Line type="monotone" dataKey="value" stroke="#14B8A6" strokeWidth={2} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

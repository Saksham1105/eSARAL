import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, FileText, FileDown, Search, ExternalLink, AlertCircle } from 'lucide-react';
import { api } from '../../api/client.js';

export default function HospitalReportsPage() {
  const [reports, setReports] = useState([]);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .listHospitalReports()
      .then((res) => setReports(res.reports || []))
      .catch((err) => setError(err.message || 'Failed to load hospital reports.'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return reports.filter((r) => {
      if (statusFilter && r.processingStatus !== statusFilter) return false;
      if (!term) return true;
      return (
        (r.originalFileName || '').toLowerCase().includes(term) ||
        (r.patientName || '').toLowerCase().includes(term) ||
        (r.patientCode || '').toLowerCase().includes(term)
      );
    });
  }, [reports, q, statusFilter]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/hospital/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1677C8] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Hospital Overview
          </Link>
          <h1 className="mt-1.5 text-2xl font-bold text-[#0B1F33]">Hospital Medical Reports</h1>
          <p className="text-sm text-slate-600">
            All laboratory reports processed for consenting patients under your hospital.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {['', 'completed', 'needs_confirmation'].map((st) => (
            <button
              key={st || 'ALL'}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === st
                  ? 'bg-[#0B1F33] text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {st ? st.replace('_', ' ') : 'All'}
            </button>
          ))}
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by report name, patient name, or Patient ID..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-[#1677C8]"
        />
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="lab-card overflow-hidden rounded-2xl">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#14B8A6] border-t-transparent" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No matching medical reports found. Open{' '}
            <Link to="/hospital/patients" className="font-semibold text-[#1677C8] underline">
              Patients
            </Link>{' '}
            to upload a report for an authorized patient.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Report</th>
                  <th className="px-5 py-3">Patient</th>
                  <th className="px-5 py-3">Uploaded</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Biomarkers</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-semibold text-[#0B1F33]">
                      <span className="inline-flex items-center gap-2">
                        <FileText className="h-4 w-4 text-[#1677C8]" />
                        {r.originalFileName}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">
                      {r.patientName}{' '}
                      {r.patientCode && (
                        <span className="ml-1 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">
                          {r.patientCode}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-slate-500">
                      {new Date(r.uploadedAt).toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          r.processingStatus === 'completed'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {r.processingStatus}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {r.summaryStats?.normalCount || 0} normal ·{' '}
                      {(r.summaryStats?.abnormalCount || 0) + (r.summaryStats?.borderlineCount || 0)} flagged
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          to={`/hospital/reports/${r._id}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#EAF4FF] px-3 py-1.5 font-semibold text-[#1677C8] hover:bg-[#DFF6F7]"
                        >
                          <ExternalLink className="h-3.5 w-3.5" /> View Analysis
                        </Link>
                        <button
                          type="button"
                          onClick={() => api.downloadHospitalReportPdf(r._id, r.originalFileName)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <FileDown className="h-3.5 w-3.5" /> PDF
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, FileText, ShieldCheck, AlertCircle } from 'lucide-react';
import { api } from '../../api/client.js';

export default function AdminReportsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getAdminReports()
      .then(setData)
      .catch((err) => setError(err.message || 'Failed to load platform report metadata.'))
      .finally(() => setLoading(false));
  }, []);

  const summary = data?.summary || {
    totalReports: 0,
    completedReports: 0,
    hospitalUploaded: 0,
    patientUploaded: 0,
  };
  const reports = data?.reports || [];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <Link
          to="/admin/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1677C8] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Admin Overview
        </Link>
        <h1 className="mt-1.5 text-2xl font-bold text-[#0B1F33]">
          Platform Report Statistics &amp; Metadata
        </h1>
        <p className="text-sm text-slate-600">
          Aggregated report metadata across the platform. Private medical test contents and
          patient notes are intentionally excluded for privacy.
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="lab-card rounded-2xl p-5">
          <span className="text-xs font-medium text-slate-500">Total Reports</span>
          <p className="mt-2 text-3xl font-extrabold text-[#0B1F33]">{summary.totalReports}</p>
        </div>
        <div className="lab-card rounded-2xl p-5">
          <span className="text-xs font-medium text-slate-500">Completed Analyses</span>
          <p className="mt-2 text-3xl font-extrabold text-emerald-700">{summary.completedReports}</p>
        </div>
        <div className="lab-card rounded-2xl p-5">
          <span className="text-xs font-medium text-slate-500">Hospital Uploads</span>
          <p className="mt-2 text-3xl font-extrabold text-[#1677C8]">{summary.hospitalUploaded}</p>
        </div>
        <div className="lab-card rounded-2xl p-5">
          <span className="text-xs font-medium text-slate-500">Patient Uploads</span>
          <p className="mt-2 text-3xl font-extrabold text-[#0E7490]">{summary.patientUploaded}</p>
        </div>
      </div>

      <div className="lab-card overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <h2 className="text-sm font-bold text-[#0B1F33]">Recent Report Records (Metadata Only)</h2>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" /> Medical Contents Redacted
          </span>
        </div>
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#14B8A6] border-t-transparent" />
          </div>
        ) : reports.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No reports processed on the platform yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">File Name</th>
                  <th className="px-5 py-3">Format</th>
                  <th className="px-5 py-3">Uploaded By Role</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Test Counts</th>
                  <th className="px-5 py-3">Uploaded At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reports.map((r) => (
                  <tr key={r._id}>
                    <td className="px-5 py-3 font-semibold text-[#0B1F33]">
                      <span className="inline-flex items-center gap-2">
                        <FileText className="h-4 w-4 text-[#1677C8]" />
                        {r.originalFileName}
                      </span>
                    </td>
                    <td className="px-5 py-3 uppercase text-slate-600">{r.fileType}</td>
                    <td className="px-5 py-3 font-semibold text-[#0B1F33]">{r.uploadedByRole || 'USER'}</td>
                    <td className="px-5 py-3">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                        {r.processingStatus}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      {r.summaryStats?.totalTests || 0} total ({r.summaryStats?.normalCount || 0} normal)
                    </td>
                    <td className="px-5 py-3 text-slate-500">
                      {new Date(r.uploadedAt).toLocaleString()}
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

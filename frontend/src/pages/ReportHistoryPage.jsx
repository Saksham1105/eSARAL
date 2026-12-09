import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Trash2, GitCompare, Download, ExternalLink, Clock } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { api } from '../api/client.js';
import { useAccessibility } from '../context/AccessibilityContext.jsx';

export default function ReportHistoryPage() {
  const { t } = useAccessibility();
  const [reports, setReports] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [comparison, setComparison] = useState(null);
  const [loading, setLoading] = useState(true);
  const [comparing, setComparing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    api
      .listReports()
      .then((data) => setReports(data.reports || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCompare = async () => {
    if (selectedIds.length < 2) return;
    setComparing(true);
    setError('');
    try {
      const data = await api.compareReports(selectedIds);
      setComparison(data);
    } catch (err) {
      setError(err.message || 'Failed to compare reports.');
    } finally {
      setComparing(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.deleteReport(id);
      setReports((prev) => prev.filter((r) => r._id !== id));
      setSelectedIds((prev) => prev.filter((item) => item !== id));
      setComparison(null);
    } catch (err) {
      setError(err.message || 'Failed to delete report.');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#14B8A6] border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="lab-navy-card lab-dark-grid flex flex-col justify-between gap-4 rounded-2xl p-6 text-white sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold">{t('historyTitle')}</h1>
          <p className="mt-1 text-sm text-slate-300">
            {t('historySub')}
          </p>
        </div>

        <button
          onClick={handleCompare}
          disabled={selectedIds.length < 2 || comparing}
          className="lab-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
        >
          <GitCompare className="h-4 w-4" />
          {comparing ? '...' : `${t('compareSelected')} (${selectedIds.length})`}
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {comparison && (
        <div className="lab-card space-y-4 rounded-2xl p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#0B1F33]">Biomarker Trend Comparison</h2>
            <button
              onClick={() => setComparison(null)}
              className="text-xs font-semibold text-slate-500 hover:text-[#0B1F33]"
            >
              Close Comparison
            </button>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {(comparison.comparisons || []).map((item) => (
              <div
                key={item.normalizedName}
                className="rounded-xl border border-[#1677C8]/15 bg-white p-4 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-[#0B1F33]">{item.testName}</h3>
                    <p className="text-xs text-slate-500">
                      Unit: {item.unit || 'N/A'} • Ref: {item.referenceRange || 'N/A'}
                    </p>
                  </div>
                  {item.delta !== null && (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        item.delta > 0
                          ? 'bg-[#EAF4FF] text-[#1677C8]'
                          : item.delta < 0
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {item.delta > 0 ? `+${item.delta}` : item.delta} {item.unit}
                    </span>
                  )}
                </div>

                <div className="mt-3 h-40">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={item.points}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Line
                        type="monotone"
                        dataKey="value"
                        stroke="#14B8A6"
                        strokeWidth={2.5}
                        dot={{ r: 4, fill: '#1677C8' }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="lab-card rounded-2xl">
        {reports.length === 0 ? (
          <div className="p-10 text-center">
            <FileText className="mx-auto h-10 w-10 text-[#1677C8]/50" />
            <p className="mt-3 text-sm font-medium text-[#0B1F33]">{t('noHistory')}</p>
            <Link
              to="/upload"
              className="lab-btn-primary mt-4 inline-block rounded-xl px-4 py-2 text-sm font-semibold text-white"
            >
              {t('uploadFirst')}
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {reports.map((report) => (
              <div
                key={report._id}
                className="flex flex-col justify-between gap-4 p-5 transition hover:bg-[#EAF4FF]/30 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(report._id)}
                    onChange={() => toggleSelect(report._id)}
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-[#14B8A6]"
                  />
                  <div>
                    <Link
                      to={`/reports/${report._id}`}
                      className="font-semibold text-[#0B1F33] hover:text-[#1677C8]"
                    >
                      {report.originalFileName}
                    </Link>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-[#1677C8]" />
                        {new Date(report.uploadedAt).toLocaleString()}
                      </span>
                      <span>
                        {report.summaryStats?.totalTests || 0} tests •{' '}
                        {report.summaryStats?.normalCount || 0} normal •{' '}
                        {(report.summaryStats?.abnormalCount || 0) +
                          (report.summaryStats?.borderlineCount || 0)}{' '}
                        flagged
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/reports/${report._id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#1677C8]/25 bg-white px-3 py-1.5 text-xs font-semibold text-[#1677C8] hover:bg-[#EAF4FF]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    {t('viewBtn')}
                  </Link>
                  <button
                    onClick={() => api.downloadReportPdf(report._id, report.originalFileName)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0B1F33] hover:bg-slate-50"
                  >
                    <Download className="h-3.5 w-3.5 text-[#14B8A6]" />
                    PDF
                  </button>
                  <button
                    onClick={() => handleDelete(report._id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {t('deleteBtn')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

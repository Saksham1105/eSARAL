import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { X, Search, ExternalLink, FileText, CheckCircle2, AlertTriangle, FlaskConical } from 'lucide-react';
import StatusBadge from './StatusBadge.jsx';

const MODAL_META = {
  reports: {
    title: 'All Analyzed Medical Reports',
    subtitle: 'Complete list of your uploaded laboratory reports',
    icon: FileText,
  },
  normal: {
    title: 'Normal Laboratory Tests',
    subtitle: 'All biomarkers classified within their applicable reference ranges',
    icon: CheckCircle2,
  },
  flagged: {
    title: 'Flagged Biomarkers',
    subtitle: 'Abnormal, borderline, and critical results requiring attention',
    icon: AlertTriangle,
  },
  inRange: {
    title: 'In-Range Biomarkers Breakdown',
    subtitle: 'Detailed view of biomarkers within normal laboratory reference ranges',
    icon: FlaskConical,
  },
};

export default function DashboardDetailModal({
  activeView,
  onClose,
  reports = [],
  normalTests = [],
  flaggedTests = [],
  normalRatio = 100,
  totalClassified = 0,
}) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    setQuery('');
  }, [activeView]);

  useEffect(() => {
    if (!activeView) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeView, onClose]);

  if (!activeView) return null;

  const meta = MODAL_META[activeView];
  const Icon = meta.icon;
  const q = query.trim().toLowerCase();

  const filteredReports = reports.filter(
    (r) =>
      !q ||
      r.originalFileName?.toLowerCase().includes(q) ||
      r.processingStatus?.toLowerCase().includes(q)
  );

  const filteredNormal = normalTests.filter(
    (t) =>
      !q ||
      t.testName.toLowerCase().includes(q) ||
      t.reportName.toLowerCase().includes(q)
  );

  const filteredFlagged = flaggedTests.filter(
    (t) =>
      !q ||
      t.testName.toLowerCase().includes(q) ||
      t.reportName.toLowerCase().includes(q) ||
      t.status.toLowerCase().includes(q)
  );

  const totalCount =
    activeView === 'reports'
      ? reports.length
      : activeView === 'flagged'
        ? flaggedTests.length
        : normalTests.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F33]/60 p-3 backdrop-blur-xs sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={meta.title}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#1677C8]/25 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Deep Navy Modal Header */}
        <div className="lab-navy-card lab-dark-grid flex items-start justify-between gap-4 p-5 text-white sm:p-6">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#14B8A6]/20 text-[#14B8A6]">
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-lg font-bold text-white sm:text-xl">{meta.title}</h2>
                <span className="rounded-full border border-[#14B8A6]/40 bg-[#14B8A6]/15 px-2.5 py-0.5 text-xs font-semibold text-[#DFF6F7]">
                  {activeView === 'inRange'
                    ? `${normalRatio}% (${normalTests.length}/${totalClassified})`
                    : `${totalCount} total`}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-300 sm:text-sm">{meta.subtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Search / Filter Bar */}
        <div className="border-b border-slate-200 bg-slate-50/70 px-5 py-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                activeView === 'reports'
                  ? 'Filter by report name or status...'
                  : 'Filter by test name, report name, or status...'
              }
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-[#0B1F33] outline-none focus:border-[#14B8A6]"
            />
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {activeView === 'reports' && (
            filteredReports.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500">
                No medical reports found.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <th className="py-3 pr-4">Report Name</th>
                      <th className="py-3 pr-4">Upload Date</th>
                      <th className="py-3 pr-4">Tests</th>
                      <th className="py-3 pr-4">Normal</th>
                      <th className="py-3 pr-4">Abnormal / Flagged</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredReports.map((r) => (
                      <tr key={r._id} className="hover:bg-[#EAF4FF]/35">
                        <td className="py-3 pr-4 font-semibold text-[#0B1F33]">
                          {r.originalFileName}
                        </td>
                        <td className="py-3 pr-4 text-slate-600">
                          {new Date(r.uploadedAt).toLocaleDateString()}
                        </td>
                        <td className="py-3 pr-4 font-medium text-[#0B1F33]">
                          {r.summaryStats?.totalTests || 0}
                        </td>
                        <td className="py-3 pr-4 font-semibold text-emerald-700">
                          {r.summaryStats?.normalCount || 0}
                        </td>
                        <td className="py-3 pr-4 font-semibold text-amber-600">
                          {(r.summaryStats?.abnormalCount || 0) +
                            (r.summaryStats?.borderlineCount || 0)}
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                              r.processingStatus === 'completed'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {r.processingStatus.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <Link
                            to={`/reports/${r._id}`}
                            onClick={onClose}
                            className="inline-flex items-center gap-1 rounded-xl border border-[#1677C8]/25 bg-white px-3 py-1.5 text-xs font-semibold text-[#1677C8] hover:bg-[#EAF4FF]"
                          >
                            View Report
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}

          {(activeView === 'normal' || activeView === 'inRange') && (
            filteredNormal.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500">
                No normal / in-range biomarkers found.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <th className="py-3 pr-4">Test</th>
                      <th className="py-3 pr-4">Measured Value</th>
                      <th className="py-3 pr-4">Reference Range</th>
                      <th className="py-3 pr-4">Report</th>
                      <th className="py-3 pr-4">Date</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredNormal.map((t, idx) => (
                      <tr key={`${t.reportId}-${t.testName}-${idx}`} className="hover:bg-[#EAF4FF]/35">
                        <td className="py-3 pr-4 font-semibold text-[#0B1F33]">{t.testName}</td>
                        <td className="py-3 pr-4 font-semibold text-[#1677C8]">
                          {t.measuredValue ?? t.rawValue ?? 'N/A'} {t.unit}
                        </td>
                        <td className="py-3 pr-4 text-slate-600">{t.referenceRange}</td>
                        <td className="py-3 pr-4 text-slate-700">{t.reportName}</td>
                        <td className="py-3 pr-4 text-slate-500">
                          {new Date(t.reportDate).toLocaleDateString()}
                        </td>
                        <td className="py-3 pr-4">
                          <StatusBadge status={t.status} severity={t.severity} />
                        </td>
                        <td className="py-3 text-right">
                          <Link
                            to={`/reports/${t.reportId}`}
                            onClick={onClose}
                            className="inline-flex items-center gap-1 rounded-xl border border-[#1677C8]/25 bg-white px-3 py-1.5 text-xs font-semibold text-[#1677C8] hover:bg-[#EAF4FF]"
                          >
                            View
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}

          {activeView === 'flagged' && (
            filteredFlagged.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500">
                No flagged or abnormal biomarkers found across your completed reports.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <th className="py-3 pr-4">Test</th>
                      <th className="py-3 pr-4">Measured Value</th>
                      <th className="py-3 pr-4">Reference Range</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3 pr-4">Report & Date</th>
                      <th className="py-3 pr-4">What It Measures</th>
                      <th className="py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredFlagged.map((t, idx) => (
                      <tr key={`${t.reportId}-${t.testName}-${idx}`} className="hover:bg-[#EAF4FF]/35">
                        <td className="py-3 pr-4 font-semibold text-[#0B1F33]">{t.testName}</td>
                        <td className="py-3 pr-4 font-bold text-[#0B1F33]">
                          {t.measuredValue ?? t.rawValue ?? 'N/A'} {t.unit}
                        </td>
                        <td className="py-3 pr-4 text-slate-600">{t.referenceRange}</td>
                        <td className="py-3 pr-4">
                          <StatusBadge status={t.status} severity={t.severity} />
                        </td>
                        <td className="py-3 pr-4 text-xs text-slate-600">
                          <p className="font-medium text-[#0B1F33]">{t.reportName}</p>
                          <p>{new Date(t.reportDate).toLocaleDateString()}</p>
                        </td>
                        <td className="max-w-xs py-3 pr-4 text-xs leading-relaxed text-slate-600">
                          {t.explanation || 'Evaluated as part of your laboratory panel.'}
                        </td>
                        <td className="py-3 text-right">
                          <Link
                            to={`/reports/${t.reportId}`}
                            onClick={onClose}
                            className="inline-flex items-center gap-1 rounded-xl border border-[#1677C8]/25 bg-white px-3 py-1.5 text-xs font-semibold text-[#1677C8] hover:bg-[#EAF4FF]"
                          >
                            View Details
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}

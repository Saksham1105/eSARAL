import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Upload,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  Clock,
  FlaskConical,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
} from 'recharts';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useAccessibility } from '../context/AccessibilityContext.jsx';
import MedicalDisclaimer from '../components/MedicalDisclaimer.jsx';
import { TestTubeMeter } from '../components/LabIcons.jsx';
import DashboardDetailModal from '../components/DashboardDetailModal.jsx';

export default function DashboardPage() {
  const { user } = useAuth();
  const { t } = useAccessibility();
  const [data, setData] = useState(null);
  const [allReports, setAllReports] = useState([]);
  const [activeModal, setActiveModal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.getDashboard(), api.listReports()])
      .then(([dashData, listData]) => {
        setData(dashData);
        setAllReports(listData?.reports || []);
      })
      .catch((err) => setError(err.message || 'Failed to load dashboard.'))
      .finally(() => setLoading(false));
  }, []);

  const { normalTests, flaggedTests } = useMemo(() => {
    const normal = [];
    const flagged = [];

    for (const report of allReports) {
      if (report.processingStatus !== 'completed') continue;

      const seenInReport = new Set();
      const explanationMap = new Map();
      for (const exp of report.analysis?.abnormalExplanations || []) {
        if (exp?.testName) {
          explanationMap.set(exp.testName.toLowerCase(), exp.whatItMeasures || exp.whyAbnormal || '');
        }
      }

      for (const t of report.testResults || []) {
        const key = (t.normalizedName || t.testName || '').toLowerCase();
        if (!key || seenInReport.has(key)) continue;
        seenInReport.add(key);

        const row = {
          reportId: report._id,
          reportName: report.originalFileName,
          reportDate: report.uploadedAt,
          testName: t.testName,
          measuredValue: t.measuredValue,
          rawValue: t.rawValue,
          unit: t.unit || '',
          referenceRange: t.referenceRange?.text || 'Not provided',
          status: t.status || 'uncertain',
          severity: t.severity || 'uncertain',
          explanation: explanationMap.get((t.testName || '').toLowerCase()) || t.notes || '',
        };

        if (t.severity === 'normal') {
          normal.push(row);
        } else if (
          t.severity === 'borderline' ||
          t.severity === 'abnormal' ||
          t.severity === 'critical'
        ) {
          flagged.push(row);
        }
      }
    }

    return { normalTests: normal, flaggedTests: flagged };
  }, [allReports]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#14B8A6] border-t-transparent" />
      </div>
    );
  }

  const stats = data?.stats || {
    totalReports: 0,
    normalTestCount: 0,
    abnormalTestCount: 0,
  };
  const recentReports = data?.recentReports || [];
  const healthInsights = data?.healthInsights || [];

  const totalClassified = stats.normalTestCount + stats.abnormalTestCount;
  const normalRatio =
    totalClassified > 0 ? Math.round((stats.normalTestCount / totalClassified) * 100) : 100;

  const chartData = [
    { name: 'Normal', value: stats.normalTestCount, color: '#10b981' },
    { name: 'Flagged', value: stats.abnormalTestCount, color: '#f59e0b' },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Deep Navy Clinical Welcome Header */}
      <div className="lab-navy-card lab-dark-grid relative overflow-hidden rounded-2xl p-6 text-white sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-[#14B8A6]/20 blur-2xl" />
        <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#14B8A6]/40 bg-[#14B8A6]/15 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#DFF6F7]">
              <FlaskConical className="h-3.5 w-3.5 text-[#14B8A6]" />
              {t('clinicalOverview')}
            </span>
            <h1 className="mt-2.5 text-2xl font-bold text-white sm:text-3xl">
              {t('welcomeBack')}, {user?.name || 'Guest User'}
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              {t('dashboardSub')}
            </p>
          </div>
          <Link
            to="/upload"
            className="lab-btn-primary inline-flex shrink-0 items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white"
          >
            <Upload className="h-4 w-4" />
            {t('uploadCta')}
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Interactive Summary KPI Cards */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => setActiveModal('reports')}
          className="lab-card group cursor-pointer rounded-2xl p-6 text-left active:scale-[0.98]"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">{t('totalReportsCard')}</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF4FF] text-[#1677C8] transition-transform group-hover:scale-110">
              <FileText className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-end justify-between">
            <p className="text-3xl font-bold text-[#0B1F33]">{stats.totalReports}</p>
            <span className="text-[11px] font-semibold text-[#1677C8] opacity-75 transition-opacity group-hover:opacity-100">
              {t('viewAll')} →
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveModal('normal')}
          className="lab-card group cursor-pointer rounded-2xl p-6 text-left active:scale-[0.98]"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">{t('normalTestsCard')}</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 transition-transform group-hover:scale-110">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-end justify-between">
            <p className="text-3xl font-bold text-emerald-700">{stats.normalTestCount}</p>
            <span className="text-[11px] font-semibold text-emerald-700 opacity-75 transition-opacity group-hover:opacity-100">
              {t('inspect')} →
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveModal('flagged')}
          className="lab-card group cursor-pointer rounded-2xl p-6 text-left active:scale-[0.98]"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">{t('flaggedCard')}</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 transition-transform group-hover:scale-110">
              <AlertTriangle className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-end justify-between">
            <p className="text-3xl font-bold text-amber-600">{stats.abnormalTestCount}</p>
            <span className="text-[11px] font-semibold text-amber-700 opacity-75 transition-opacity group-hover:opacity-100">
              {t('review')} →
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveModal('inRange')}
          className="lab-card group flex cursor-pointer items-center justify-between rounded-2xl p-6 text-left active:scale-[0.98]"
        >
          <TestTubeMeter percentage={normalRatio} label={t('inRangeCard')} />
          <span className="self-end whitespace-nowrap text-[11px] font-semibold text-[#14B8A6] opacity-75 transition-opacity group-hover:opacity-100">
            {t('details')} →
          </span>
        </button>
      </div>

      {/* Main Content Grid: Health Insights + Chart + Recent Reports */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-1">
          <div className="lab-card rounded-2xl p-6">
            <div className="flex items-center gap-2 text-[#0B1F33]">
              <Sparkles className="h-5 w-5 text-[#14B8A6]" />
              <h2 className="text-base font-semibold">{t('latestInsights')}</h2>
            </div>
            {healthInsights.length > 0 ? (
              <ul className="mt-4 space-y-2.5">
                {healthInsights.map((insight, idx) => (
                  <li
                    key={idx}
                    className="rounded-xl border border-[#1677C8]/10 bg-[#EAF4FF]/60 px-3.5 py-2.5 text-sm text-[#0B1F33]"
                  >
                    {insight}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-slate-500">
                {t('noInsights')}
              </p>
            )}
          </div>

          <div className="lab-card rounded-2xl p-6">
            <h2 className="text-base font-semibold text-[#0B1F33]">{t('biomarkerDist')}</h2>
            <div className="mt-4 h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                    {chartData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Recent Reports */}
        <div className="lab-card rounded-2xl p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#0B1F33]">{t('recentReports')}</h2>
            <Link
              to="/history"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#1677C8] hover:text-[#14B8A6]"
            >
              {t('viewAllHistory')}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {recentReports.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-dashed border-[#1677C8]/25 bg-[#EAF4FF]/40 p-8 text-center">
              <FileText className="mx-auto h-10 w-10 text-[#1677C8]/50" />
              <p className="mt-3 text-sm font-medium text-[#0B1F33]">{t('noReportsYet')}</p>
              <p className="mt-1 text-xs text-slate-500">
                {t('uploadHint')}
              </p>
              <Link
                to="/upload"
                className="lab-btn-primary mt-4 inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white"
              >
                <Upload className="h-4 w-4" />
                Upload Report
              </Link>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {recentReports.map((report) => (
                <div
                  key={report._id}
                  className="flex flex-col justify-between gap-3 py-4 transition hover:bg-[#EAF4FF]/30 sm:flex-row sm:items-center sm:px-2 sm:rounded-xl"
                >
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
                        {new Date(report.uploadedAt).toLocaleDateString()}
                      </span>
                      <span>
                        {report.summaryStats?.totalTests || 0} tests •{' '}
                        <span className="font-medium text-emerald-600">
                          {report.summaryStats?.normalCount || 0} normal
                        </span>{' '}
                        •{' '}
                        <span className="font-medium text-amber-600">
                          {(report.summaryStats?.abnormalCount || 0) +
                            (report.summaryStats?.borderlineCount || 0)}{' '}
                          flagged
                        </span>
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                        report.processingStatus === 'completed'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {report.processingStatus.replace('_', ' ')}
                    </span>
                    <Link
                      to={`/reports/${report._id}`}
                      className="rounded-xl border border-[#1677C8]/25 bg-white px-3 py-1.5 text-xs font-semibold text-[#1677C8] transition hover:bg-[#EAF4FF]"
                    >
                      {t('openAnalysis')}
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <MedicalDisclaimer compact />

      <DashboardDetailModal
        activeView={activeModal}
        onClose={() => setActiveModal(null)}
        reports={allReports}
        normalTests={normalTests}
        flaggedTests={flaggedTests}
        normalRatio={normalRatio}
        totalClassified={totalClassified}
      />
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Building2,
  Users,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Clock,
  XCircle,
  Ban,
  ArrowRight,
  FileDown,
  X,
  ExternalLink,
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';
import { api } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';

export default function HospitalDashboardPage() {
  const { hospital: authHospital } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(authHospital);
  const [data, setData] = useState(null);
  const [allReports, setAllReports] = useState([]);
  const [biomarkerModal, setBiomarkerModal] = useState(null); // 'normal' | 'flagged' | null
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getHospitalProfile()
      .then((res) => {
        const hosp = res.hospital;
        setProfile(hosp);
        if (hosp?.verificationStatus === 'APPROVED') {
          return Promise.all([api.getHospitalOverview(), api.listHospitalReports()]).then(
            ([overviewRes, reportsRes]) => {
              setData(overviewRes);
              setAllReports(reportsRes.reports || []);
            }
          );
        }
        return null;
      })
      .catch((err) => setError(err.message || 'Failed to load hospital dashboard.'))
      .finally(() => setLoading(false));
  }, []);

  const { normalMarkers, flaggedMarkers } = useMemo(() => {
    const normal = [];
    const flagged = [];

    for (const rep of allReports) {
      if (rep.processingStatus !== 'completed') continue;
      for (const t of rep.testResults || []) {
        const item = {
          reportId: rep._id,
          reportName: rep.originalFileName,
          patientName: rep.patientName || 'Authorized Patient',
          patientCode: rep.patientCode || '',
          testName: t.testName,
          measuredValue: t.measuredValue ?? t.rawValue ?? 'N/A',
          unit: t.unit || '',
          referenceRange: t.referenceRange?.text || 'Not provided',
          status: t.status || 'uncertain',
          severity: t.severity || 'uncertain',
        };
        if (t.severity === 'normal') {
          normal.push(item);
        } else if (
          t.severity === 'borderline' ||
          t.severity === 'abnormal' ||
          t.severity === 'critical'
        ) {
          flagged.push(item);
        }
      }
    }
    return { normalMarkers: normal, flaggedMarkers: flagged };
  }, [allReports]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#14B8A6] border-t-transparent" />
      </div>
    );
  }

  const status = profile?.verificationStatus || 'PENDING';

  if (status === 'PENDING') {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <div className="lab-card rounded-2xl p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
            <Clock className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-[#0B1F33]">Application Under Review</h1>
          <p className="mt-2 text-sm text-slate-600">
            Thank you for registering <strong>{profile?.hospitalName}</strong>. Your hospital
            verification status is currently <strong>PENDING</strong> and awaiting Super Admin
            approval before patient management features are unlocked.
          </p>
        </div>
      </div>
    );
  }

  if (status === 'REJECTED') {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <div className="lab-card rounded-2xl p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-700">
            <XCircle className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-[#0B1F33]">Application Rejected</h1>
          <p className="mt-2 text-sm text-slate-600">
            Your application for <strong>{profile?.hospitalName}</strong> was not approved.
          </p>
          {profile?.rejectionReason && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              <strong>Reason:</strong> {profile.rejectionReason}
            </div>
          )}
          <p className="mt-4 text-xs text-slate-500">
            Please contact platform administration or re-submit updated verification details.
          </p>
        </div>
      </div>
    );
  }

  if (status === 'SUSPENDED') {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <div className="lab-card rounded-2xl p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-200 text-slate-800">
            <Ban className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-[#0B1F33]">Hospital Access Suspended</h1>
          <p className="mt-2 text-sm text-slate-600">
            Access for <strong>{profile?.hospitalName}</strong> has been suspended by the Super Admin.
          </p>
          {profile?.suspensionReason && (
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
              <strong>Reason:</strong> {profile.suspensionReason}
            </div>
          )}
        </div>
      </div>
    );
  }

  const stats = data?.stats || {
    totalPatients: 0,
    totalReports: 0,
    normalBiomarkers: 0,
    flaggedBiomarkers: 0,
  };
  const recentReports = data?.recentReports || [];
  const chartData = [
    { name: 'Normal', value: stats.normalBiomarkers, color: '#10b981', type: 'normal' },
    { name: 'Flagged', value: stats.flaggedBiomarkers, color: '#f59e0b', type: 'flagged' },
  ];

  const modalRows = biomarkerModal === 'normal' ? normalMarkers : flaggedMarkers;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="lab-navy-card lab-dark-grid flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6 text-white">
        <div>
          <div className="flex items-center gap-2 text-[#14B8A6]">
            <Building2 className="h-5 w-5" />
            <span className="text-xs font-bold uppercase tracking-widest">
              Verified Hospital Portal
            </span>
          </div>
          <h1 className="mt-1.5 text-2xl font-bold sm:text-3xl">{profile?.hospitalName}</h1>
          <p className="mt-1 text-sm text-slate-300">
            Manage consenting patients, upload diagnostic reports, and review AI-assisted insights.
          </p>
        </div>
        <Link
          to="/hospital/patients"
          className="lab-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white"
        >
          Manage Patients
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Interactive Statistic Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => navigate('/hospital/patients')}
          className="lab-card group cursor-pointer rounded-2xl p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#1677C8]/40 hover:shadow-md active:scale-[0.99]"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Registered Patients</span>
            <Users className="h-5 w-5 text-[#1677C8] transition-transform group-hover:scale-110" />
          </div>
          <p className="mt-3 text-3xl font-extrabold text-[#0B1F33]">{stats.totalPatients}</p>
          <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#1677C8]">
            Open patient directory <ArrowRight className="h-3 w-3" />
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate('/hospital/reports')}
          className="lab-card group cursor-pointer rounded-2xl p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#14B8A6]/50 hover:shadow-md active:scale-[0.99]"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Reports Processed</span>
            <FileText className="h-5 w-5 text-[#14B8A6] transition-transform group-hover:scale-110" />
          </div>
          <p className="mt-3 text-3xl font-extrabold text-[#0B1F33]">{stats.totalReports}</p>
          <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#0E7490]">
            View all reports <ArrowRight className="h-3 w-3" />
          </p>
        </button>

        <button
          type="button"
          onClick={() => setBiomarkerModal('normal')}
          className="lab-card group cursor-pointer rounded-2xl p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-400/60 hover:shadow-md active:scale-[0.99]"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Normal Biomarkers</span>
            <CheckCircle2 className="h-5 w-5 text-emerald-600 transition-transform group-hover:scale-110" />
          </div>
          <p className="mt-3 text-3xl font-extrabold text-emerald-700">{stats.normalBiomarkers}</p>
          <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
            Inspect normal markers <ArrowRight className="h-3 w-3" />
          </p>
        </button>

        <button
          type="button"
          onClick={() => setBiomarkerModal('flagged')}
          className="lab-card group cursor-pointer rounded-2xl p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-400/60 hover:shadow-md active:scale-[0.99]"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Flagged Biomarkers</span>
            <AlertTriangle className="h-5 w-5 text-amber-600 transition-transform group-hover:scale-110" />
          </div>
          <p className="mt-3 text-3xl font-extrabold text-amber-700">{stats.flaggedBiomarkers}</p>
          <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700">
            Inspect flagged markers <ArrowRight className="h-3 w-3" />
          </p>
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Interactive Biomarker Distribution Chart */}
        <div className="lab-card rounded-2xl p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#0B1F33]">Biomarker Distribution</h2>
            <span className="text-[11px] text-slate-400">Click bar to filter</span>
          </div>
          <div className="mt-4 h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar
                  dataKey="value"
                  radius={[8, 8, 0, 0]}
                  cursor="pointer"
                  onClick={(entry) => {
                    if (entry?.type) setBiomarkerModal(entry.type);
                  }}
                >
                  {chartData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={entry.color}
                      onClick={() => setBiomarkerModal(entry.type)}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => setBiomarkerModal('normal')}
              className="flex-1 rounded-xl border border-emerald-200 bg-emerald-50/70 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
            >
              Normal ({stats.normalBiomarkers})
            </button>
            <button
              type="button"
              onClick={() => setBiomarkerModal('flagged')}
              className="flex-1 rounded-xl border border-amber-200 bg-amber-50/70 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
            >
              Flagged ({stats.flaggedBiomarkers})
            </button>
          </div>
        </div>

        {/* Interactive Recent Uploaded Reports */}
        <div className="lab-card rounded-2xl p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#0B1F33]">Recent Uploaded Reports</h2>
            <Link to="/hospital/reports" className="text-xs font-semibold text-[#1677C8] hover:underline">
              View all
            </Link>
          </div>
          {recentReports.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              No reports uploaded yet. Open{' '}
              <Link to="/hospital/patients" className="font-semibold text-[#1677C8] underline">
                Patients
              </Link>{' '}
              to upload a report.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {recentReports.map((r) => (
                <div
                  key={r._id}
                  role="button"
                  tabIndex={0}
                  onClick={() => navigate(`/hospital/reports/${r._id}`)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') navigate(`/hospital/reports/${r._id}`);
                  }}
                  className="flex cursor-pointer flex-wrap items-center justify-between gap-3 rounded-xl px-2 py-3 text-xs transition hover:bg-slate-50"
                >
                  <div>
                    <p className="font-semibold text-[#0B1F33]">{r.originalFileName}</p>
                    <p className="text-slate-500">
                      {r.patientName} {r.patientCode ? `(${r.patientCode})` : ''} ·{' '}
                      {new Date(r.uploadedAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-[#EAF4FF] px-3 py-1.5 font-semibold text-[#1677C8]">
                      View Analysis
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        api.downloadHospitalReportPdf(r._id, r.originalFileName);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <FileDown className="h-3.5 w-3.5" /> PDF
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Biomarker Detail Modal */}
      {biomarkerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="text-lg font-bold text-[#0B1F33]">
                  {biomarkerModal === 'normal' ? 'Normal Biomarkers' : 'Flagged Biomarkers'}
                </h3>
                <p className="text-xs text-slate-500">
                  {modalRows.length} biomarker(s) across authorized hospital patient reports
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBiomarkerModal(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="overflow-y-auto p-6">
              {modalRows.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">
                  No {biomarkerModal} biomarkers recorded yet. Upload a patient laboratory report to
                  see validated biomarker details here.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 uppercase text-slate-500">
                      <tr>
                        <th className="px-3 py-2.5">Test Name</th>
                        <th className="px-3 py-2.5">Value</th>
                        <th className="px-3 py-2.5">Reference Range</th>
                        <th className="px-3 py-2.5">Status</th>
                        <th className="px-3 py-2.5">Patient / Report</th>
                        <th className="px-3 py-2.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {modalRows.map((m, idx) => (
                        <tr key={`${m.reportId}-${idx}`}>
                          <td className="px-3 py-2.5 font-semibold text-[#0B1F33]">{m.testName}</td>
                          <td className="px-3 py-2.5">
                            {m.measuredValue} {m.unit}
                          </td>
                          <td className="px-3 py-2.5 text-slate-600">{m.referenceRange}</td>
                          <td className="px-3 py-2.5">
                            <StatusBadge status={m.status} />
                          </td>
                          <td className="px-3 py-2.5 text-slate-600">
                            {m.patientName} · <span className="text-slate-400">{m.reportName}</span>
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <Link
                              to={`/hospital/reports/${m.reportId}`}
                              onClick={() => setBiomarkerModal(null)}
                              className="inline-flex items-center gap-1 font-semibold text-[#1677C8] hover:underline"
                            >
                              Open <ExternalLink className="h-3 w-3" />
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

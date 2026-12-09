import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Users,
  Building2,
  Clock,
  CheckCircle2,
  XCircle,
  Ban,
  FileText,
  ArrowRight,
} from 'lucide-react';
import { api } from '../../api/client.js';

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getAdminOverview()
      .then(setData)
      .catch((err) => setError(err.message || 'Failed to load admin overview.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#14B8A6] border-t-transparent" />
      </div>
    );
  }

  const stats = data?.stats || {};
  const activity = data?.recentActivity || [];

  const cards = [
    {
      label: 'Total Registered Users',
      value: stats.totalUsers ?? 0,
      icon: Users,
      color: 'text-[#1677C8] bg-[#EAF4FF]',
      to: '/admin/users',
      hint: 'View registered users',
    },
    {
      label: 'Total Hospitals',
      value: stats.totalHospitals ?? 0,
      icon: Building2,
      color: 'text-[#0E7490] bg-[#DFF6F7]',
      to: '/admin/hospitals',
      hint: 'View all hospitals',
    },
    {
      label: 'Pending Hospitals',
      value: stats.pendingHospitals ?? 0,
      icon: Clock,
      color: 'text-amber-700 bg-amber-50',
      to: '/admin/hospitals?status=PENDING',
      hint: 'Review pending applications',
    },
    {
      label: 'Approved Hospitals',
      value: stats.approvedHospitals ?? 0,
      icon: CheckCircle2,
      color: 'text-emerald-700 bg-emerald-50',
      to: '/admin/hospitals?status=APPROVED',
      hint: 'Manage verified hospitals',
    },
    {
      label: 'Rejected Hospitals',
      value: stats.rejectedHospitals ?? 0,
      icon: XCircle,
      color: 'text-rose-700 bg-rose-50',
      to: '/admin/hospitals?status=REJECTED',
      hint: 'View rejected applications',
    },
    {
      label: 'Suspended Hospitals',
      value: stats.suspendedHospitals ?? 0,
      icon: Ban,
      color: 'text-slate-700 bg-slate-100',
      to: '/admin/hospitals?status=SUSPENDED',
      hint: 'Reactivate suspended hospitals',
    },
    {
      label: 'Reports Processed',
      value: stats.totalReportsProcessed ?? 0,
      icon: FileText,
      color: 'text-[#14B8A6] bg-[#DFF6F7]/70',
      to: '/admin/reports',
      hint: 'View report metadata',
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="lab-navy-card lab-dark-grid flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6 text-white">
        <div>
          <div className="flex items-center gap-2 text-amber-300">
            <ShieldCheck className="h-5 w-5" />
            <span className="text-xs font-bold uppercase tracking-widest">
              Super Admin Control Center {data?.isDemoGuest ? '· Isolated Demo Mode' : ''}
            </span>
          </div>
          <h1 className="mt-1.5 text-2xl font-bold sm:text-3xl">Platform Administration Overview</h1>
          <p className="mt-1 text-sm text-slate-300">
            {data?.isDemoGuest
              ? 'Operating on isolated simulated demo data. Real platform records are protected.'
              : 'Live platform metrics, hospital verification queue, and audit activity.'}
          </p>
        </div>
        <Link
          to="/admin/hospitals"
          className="lab-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white"
        >
          Manage Hospitals
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, color, to, hint }) => (
          <button
            key={label}
            type="button"
            onClick={() => navigate(to)}
            className="lab-card group cursor-pointer rounded-2xl p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#1677C8]/40 hover:shadow-md active:scale-[0.99]"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">{label}</span>
              <div className={`flex h-9 w-9 items-center justify-center rounded-xl transition-transform group-hover:scale-110 ${color}`}>
                <Icon className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 text-3xl font-extrabold text-[#0B1F33]">{value}</p>
            <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#1677C8]">
              {hint} <ArrowRight className="h-3 w-3" />
            </p>
          </button>
        ))}
      </div>

      <div className="lab-card rounded-2xl p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#0B1F33]">Recent Platform Activity</h2>
          <Link to="/admin/audit-logs" className="text-xs font-semibold text-[#1677C8] hover:underline">
            View all logs
          </Link>
        </div>
        {activity.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">No activity recorded yet.</p>
        ) : (
          <div className="mt-4 divide-y divide-slate-100">
            {activity.map((item) => (
              <div key={item._id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs">
                <div>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#0B1F33]">
                    {item.action}
                  </span>
                  <span className="ml-2 text-slate-700">{item.summary}</span>
                </div>
                <span className="text-slate-400">
                  {new Date(item.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

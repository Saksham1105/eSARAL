export default function StatusBadge({ status, severity }) {
  const label = (status || 'uncertain').replace(/_/g, ' ');

  let classes = 'bg-slate-100 text-slate-700 border-slate-200';
  let dot = 'bg-slate-400';

  if (severity === 'normal' || status === 'normal') {
    classes = 'bg-emerald-50 text-emerald-700 border-emerald-200';
    dot = 'bg-emerald-500';
  } else if (
    severity === 'borderline' ||
    status === 'borderline_low' ||
    status === 'borderline_high'
  ) {
    classes = 'bg-amber-50 text-amber-800 border-amber-300';
    dot = 'bg-amber-500';
  } else if (
    severity === 'critical' ||
    status === 'critical_low' ||
    status === 'critical_high'
  ) {
    classes = 'bg-red-50 text-red-700 border-red-300';
    dot = 'bg-red-600 animate-pulse';
  } else if (severity === 'abnormal' || status === 'low' || status === 'high') {
    classes = 'bg-orange-50 text-orange-700 border-orange-300';
    dot = 'bg-orange-500';
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${classes}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {label}
    </span>
  );
}

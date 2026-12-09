/**
 * Custom animated medical laboratory SVG motifs (DNA Helix & Test Tube).
 */
export function DnaHelixIcon({ className = 'h-6 w-6' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M4 3c0 4.5 16 4.5 16 9s-16 4.5-16 9" />
      <path d="M20 3c0 4.5-16 4.5-16 9s16 4.5 16 9" />
      <line x1="7" y1="6" x2="17" y2="6" />
      <line x1="6" y1="12" x2="18" y2="12" />
      <line x1="7" y1="18" x2="17" y2="18" />
    </svg>
  );
}

export function TestTubeMeter({ percentage = 68, label = 'Normal Ratio' }) {
  const clamped = Math.max(8, Math.min(100, percentage));
  return (
    <div className="flex items-center gap-3">
      <div className="relative h-14 w-5 overflow-hidden rounded-b-full rounded-t-md border-2 border-[#1677C8]/40 bg-[#EAF4FF]">
        <div
          className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-[#1677C8] to-[#14B8A6] transition-all duration-700"
          style={{ height: `${clamped}%` }}
        />
        <div className="absolute inset-x-0 top-1/3 h-px bg-white/50" />
        <div className="absolute inset-x-0 top-2/3 h-px bg-white/50" />
      </div>
      <div>
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <p className="text-lg font-bold text-[#0B1F33]">{clamped}%</p>
      </div>
    </div>
  );
}

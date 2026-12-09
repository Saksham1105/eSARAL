import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext.jsx';

export default function MedicalDisclaimer({ compact = false }) {
  const { t } = useAccessibility();

  return (
    <div
      className={`lab-surface rounded-2xl border border-[#1677C8]/20 bg-white/80 backdrop-blur-md text-[#0B1F33] shadow-sm ${
        compact ? 'px-4 py-3 text-xs' : 'p-4 text-sm'
      }`}
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#EAF4FF] text-[#1677C8]">
          <ShieldAlert className="h-4 w-4" />
        </div>
        <p className="leading-relaxed text-slate-700">
          <span className="font-semibold text-[#0B1F33]">{t('disclaimerTitle')}</span>{' '}
          {t('disclaimerText')}{' '}
          <Link to="/privacy-policy" className="font-medium text-[#1677C8] underline hover:text-[#0E7490]">
            Privacy Policy
          </Link>
        </p>
      </div>
    </div>
  );
}

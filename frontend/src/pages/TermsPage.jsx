import { Link } from 'react-router-dom';
import { FileText } from 'lucide-react';
import MedicalDisclaimer from '../components/MedicalDisclaimer.jsx';

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="lab-navy-card lab-dark-grid rounded-2xl p-6 text-white">
        <div className="flex items-center gap-2 text-[#14B8A6]">
          <FileText className="h-5 w-5" />
          <span className="text-xs font-bold uppercase tracking-widest">Platform Terms</span>
        </div>
        <h1 className="mt-1.5 text-2xl font-bold">Terms and Conditions</h1>
        <p className="mt-1 text-sm text-slate-300">
          eSaral is currently a project under development. Made and Maintained by Tech Bros.
        </p>
      </div>

      <div className="lab-card space-y-4 rounded-2xl p-6 text-sm leading-relaxed text-slate-600">
        <p>
          <strong className="text-[#0B1F33]">1. Educational Purpose Only:</strong> eSaral provides
          automated document extraction, deterministic reference-range comparison, and AI-assisted
          explanations strictly for educational and informational purposes. It does not provide
          medical diagnoses, prescriptions, or clinical advice.
        </p>
        <p>
          <strong className="text-[#0B1F33]">2. Hospital Verification &amp; Consent:</strong> Hospital
          accounts require Super Admin approval prior to accessing patient-management features and
          must obtain explicit patient consent before uploading or viewing patient medical reports.
        </p>
        <p>
          <strong className="text-[#0B1F33]">3. Guest Demo Mode:</strong> Guest sessions operate in
          isolated temporary environments and are intended for platform exploration only.
        </p>
        <div className="pt-2">
          <Link to="/" className="font-semibold text-[#1677C8] hover:underline">
            ← Return to Home
          </Link>
        </div>
      </div>

      <MedicalDisclaimer />
    </div>
  );
}

import { Link } from 'react-router-dom';
import {
  FileSearch,
  ShieldCheck,
  MessageSquareHeart,
  TrendingUp,
  FileDown,
  Upload,
  Lock,
  CheckCircle2,
  ArrowRight,
  FlaskConical,
  Building2,
  User,
  Sparkles,
  Languages,
  Activity,
  FileCheck2,
} from 'lucide-react';
import MedicalDisclaimer from '../components/MedicalDisclaimer.jsx';

export default function LandingPage() {
  const workflowSteps = [
    { step: '01', title: 'Upload Medical Report', desc: 'Upload a PDF, PNG, or JPG laboratory report up to 10 MB.', icon: Upload },
    { step: '02', title: 'Extract Test Data', desc: 'Extract test names, numeric values, units, and reference ranges via PDF.js or OCR.', icon: FileSearch },
    { step: '03', title: 'Validate Results', desc: 'Deterministic code classifies normal, borderline, abnormal, and critical thresholds.', icon: FlaskConical },
    { step: '04', title: 'Generate AI Explanations', desc: 'Google Gemini produces a structured, plain-language seven-part summary.', icon: Sparkles },
    { step: '05', title: 'Understand Findings', desc: 'Review abnormal markers, possible health associations, symptoms, and precautions.', icon: FileCheck2 },
    { step: '06', title: 'Track Over Time', desc: 'Compare historical reports, visualize biomarker trends, and export PDF summaries.', icon: TrendingUp },
  ];

  const features = [
    { title: 'AI Medical Report Analysis', desc: 'Structured plain-language explanations grounded strictly in validated lab values.', icon: Sparkles },
    { title: 'OCR & PDF Extraction', desc: 'Supports selectable-text PDFs via PDF.js and scanned images via Tesseract.js OCR.', icon: FileSearch },
    { title: 'Smart Biomarker Detection', desc: 'Normalises 33 canonical laboratory test groups for consistent longitudinal tracking.', icon: Activity },
    { title: 'Reference-Range Validation', desc: 'Deterministic rules classify severity and enforce an un-overridable urgency floor.', icon: ShieldCheck },
    { title: 'AI Health Assistant', desc: 'Conversational Q&A grounded strictly in the analysed report without unsupported diagnoses.', icon: MessageSquareHeart },
    { title: 'English & Hindi Support', desc: 'Bilingual chat explanations and multi-language UI controls for broader accessibility.', icon: Languages },
    { title: 'Report Comparison', desc: 'Side-by-side multi-report comparison with deltas and interactive Recharts trend graphs.', icon: TrendingUp },
    { title: 'Privacy & Security', desc: 'AES-256-GCM field encryption, role-based access, consent controls, and audit logs.', icon: Lock },
  ];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="lab-dark-grid relative overflow-hidden border-b border-white/10 bg-[#0B1F33] text-white">
        <div className="pointer-events-none absolute -left-24 top-10 h-80 w-80 rounded-full bg-[#14B8A6]/15 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 bottom-0 h-96 w-96 rounded-full bg-[#1677C8]/20 blur-3xl" />

        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="mx-auto max-w-4xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#14B8A6]/40 bg-[#14B8A6]/10 px-3.5 py-1 text-xs font-semibold tracking-wide text-[#DFF6F7]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#14B8A6]" />
              AI-Powered Medical Report Analyzer &amp; Healthcare Platform
            </span>
            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl lg:leading-[1.1]">
              Making Healthcare Reports{' '}
              <span className="bg-gradient-to-r from-[#DFF6F7] via-[#14B8A6] to-[#1677C8] bg-clip-text text-transparent">
                Easier to Understand.
              </span>
            </h1>
            <p className="mx-auto mt-5 max-w-3xl text-base leading-relaxed text-slate-300 sm:text-lg">
              eSaral is an AI-powered healthcare platform that helps people understand complex medical
              laboratory reports through intelligent document extraction, laboratory value validation
              and easy-to-understand health explanations.
            </p>
          </div>

          {/* Three Role Login Portals */}
          <div className="mx-auto mt-12 grid max-w-5xl gap-5 md:grid-cols-3">
            {/* Patient Portal */}
            <div className="lab-navy-card flex flex-col justify-between rounded-2xl p-6 transition hover:border-[#14B8A6]/60">
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#14B8A6]/20 text-[#14B8A6]">
                  <User className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-lg font-bold text-white">User / Patient Portal</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  Upload lab reports, review validated biomarkers, chat in English or Hindi, and track health trends.
                </p>
              </div>
              <div className="mt-5 space-y-2">
                <Link
                  to="/login"
                  className="lab-btn-primary flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white"
                >
                  Login as User
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/register"
                  className="block w-full rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-center text-xs font-semibold text-[#DFF6F7] hover:bg-white/10"
                >
                  Create Patient Account
                </Link>
              </div>
            </div>

            {/* Hospital Portal */}
            <div className="lab-navy-card flex flex-col justify-between rounded-2xl p-6 transition hover:border-[#1677C8]/70">
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1677C8]/25 text-[#60A5FA]">
                  <Building2 className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-lg font-bold text-white">Hospital Portal</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  Manage authorized patients with explicit consent, upload diagnostic reports, and review AI insights.
                </p>
              </div>
              <div className="mt-5 space-y-2">
                <Link
                  to="/hospital/login"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1677C8] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1262A8]"
                >
                  Login as Hospital
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/hospital/register"
                  className="block w-full rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-center text-xs font-semibold text-[#DFF6F7] hover:bg-white/10"
                >
                  Register Hospital
                </Link>
              </div>
            </div>

            {/* Admin Portal */}
            <div className="lab-navy-card flex flex-col justify-between rounded-2xl p-6 transition hover:border-amber-400/50">
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-lg font-bold text-white">Admin Portal</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  Platform governance for verifying hospital applications, managing user status, and auditing activity.
                </p>
              </div>
              <div className="mt-5 space-y-2">
                <Link
                  to="/admin/login"
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/20 px-4 py-2.5 text-sm font-semibold text-amber-100 transition hover:bg-amber-500/30"
                >
                  Admin Login
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <p className="py-2 text-center text-[11px] text-slate-400">
                  Authorized Super Admin access &amp; Guest Demo
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* What is eSaral */}
      <section id="about" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="lab-card rounded-2xl p-8">
          <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#1677C8]">
                What is eSaral?
              </span>
              <h2 className="mt-2 text-2xl font-bold text-[#0B1F33] sm:text-3xl">
                Bridging Clinical Laboratory Data and Patient Clarity
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-600">
                Laboratory reports are formatted for clinicians—filled with abbreviations, numeric
                results, and reference intervals that can leave patients confused or anxious. eSaral
                was developed to solve this gap by combining deterministic laboratory validation with
                grounded AI explanations.
              </p>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                Instead of letting a language model guess whether a value is normal, eSaral uses
                deterministic code to evaluate every biomarker against the printed or standard
                reference range first, then passes only validated values to Google Gemini for
                clear, educational explanations.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#14B8A6]/25 bg-[#DFF6F7]/40 p-5">
                <h3 className="text-sm font-bold text-[#0B1F33]">For Patients</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  Understand flagged markers, prepare informed doctor questions, track changes across
                  visits, and chat in English or Hindi—with complete ownership of your records.
                </p>
              </div>
              <div className="rounded-2xl border border-[#1677C8]/25 bg-[#EAF4FF]/50 p-5">
                <h3 className="text-sm font-bold text-[#0B1F33]">For Hospitals</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  Manage consenting patients, upload and structure diagnostic reports, review
                  longitudinal biomarker trends, and generate clean PDF summaries.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How eSaral Works */}
      <section className="mx-auto max-w-7xl px-4 pb-14 sm:px-6 lg:px-8">
        <div className="text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-[#1677C8]">
            6-Stage Clinical Pipeline
          </span>
          <h2 className="mt-2 text-2xl font-bold text-[#0B1F33] sm:text-3xl">How eSaral Works</h2>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {workflowSteps.map(({ step, title, desc, icon: Icon }) => (
            <div key={step} className="lab-card rounded-2xl p-6">
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#1677C8]/15 to-[#14B8A6]/20 text-[#1677C8]">
                  <Icon className="h-5 w-5" />
                </div>
                <span className="text-xs font-bold text-[#14B8A6]">STEP {step}</span>
              </div>
              <h3 className="mt-4 text-base font-bold text-[#0B1F33]">{title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features Grid */}
      <section className="mx-auto max-w-7xl px-4 pb-14 sm:px-6 lg:px-8">
        <div className="text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-[#1677C8]">
            Platform Capabilities
          </span>
          <h2 className="mt-2 text-2xl font-bold text-[#0B1F33] sm:text-3xl">
            Features &amp; Security Highlights
          </h2>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ title, desc, icon: Icon }) => (
            <div key={title} className="lab-card rounded-2xl p-5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF4FF] text-[#1677C8]">
                <Icon className="h-4 w-4" />
              </div>
              <h3 className="mt-3 text-sm font-bold text-[#0B1F33]">{title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Medical Disclaimer */}
      <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8">
        <MedicalDisclaimer />
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-[#0B1F33] text-slate-300">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-3">
            <div>
              <h3 className="text-base font-bold text-white">eSaral Healthcare Platform</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                eSaral is currently a project under development.
              </p>
              <p className="mt-1 text-xs font-semibold text-[#14B8A6]">
                Made and Maintained by Tech Bros.
              </p>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">Navigation</h4>
              <ul className="mt-2.5 space-y-1.5 text-xs">
                <li><a href="#about" className="hover:text-[#14B8A6]">About eSaral</a></li>
                <li><Link to="/privacy-policy" className="hover:text-[#14B8A6]">Privacy Policy</Link></li>
                <li><Link to="/terms" className="hover:text-[#14B8A6]">Terms and Conditions</Link></li>
                <li><a href="mailto:support@esaral.demo" className="hover:text-[#14B8A6]">Contact: support@esaral.demo</a></li>
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">Safety Notice</h4>
              <p className="mt-2.5 text-xs leading-relaxed text-slate-400">
                eSaral is an educational health-information platform. It is not a certified medical
                device or clinically validated diagnostic system. Always consult a qualified
                physician.
              </p>
            </div>
          </div>
          <div className="mt-8 border-t border-white/10 pt-5 text-center text-xs text-slate-400">
            © {new Date().getFullYear()} eSaral — Made and Maintained by Tech Bros. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}

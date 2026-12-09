import { Link } from 'react-router-dom';
import { ShieldCheck, Lock, Eye, Cpu, Trash2, Clock, FileCheck2 } from 'lucide-react';
import MedicalDisclaimer from '../components/MedicalDisclaimer.jsx';

export default function PrivacyPolicyPage() {
  const sections = [
    {
      icon: Eye,
      title: '1. Data Collection and Usage',
      items: [
        'Account or Session Information: When you use eSaral without registering, an isolated guest session is created with a unique session token so your reports and chats are not shared with other visitors. If you choose to register, we store your name, email address, bcrypt-hashed password, and optional profile details (age, sex, preferred language).',
        'Uploaded Report Metadata & Values: We store the original filename, file type, file size, optional age/sex context, extracted text, structured laboratory test entries, and generated explanations.',
        'Chat History: Follow-up questions and assistant replies for each report are stored so you can continue your conversation.',
      ],
    },
    {
      icon: FileCheck2,
      title: '2. Medical Report Processing',
      items: [
        'Uploaded PDF, PNG, and JPG/JPEG files (up to 10 MB) are validated by extension, MIME type, and file-header signature.',
        'Text is extracted locally on the backend using PDF.js (for selectable-text PDFs) or Tesseract.js OCR (for images).',
        'Temporary uploaded files are stored only for the duration of text extraction and are deleted immediately afterward; raw files are not served via public URLs.',
      ],
    },
    {
      icon: Cpu,
      title: '3. AI Provider Involvement (Google Gemini)',
      items: [
        'When AI explanation or chat is enabled and you consent to AI processing, eSaral sends only de-identified structured test values (test name, measured value, unit, reference range, deterministic status/severity) together with optional age and sex to the Google Gemini API.',
        'Your name, email address, raw uploaded file, filename, and unparsed raw report text are not sent to Gemini.',
        'If the AI service is unavailable or not configured, eSaral falls back to a deterministic explanation without sending data to an external AI provider.',
      ],
    },
    {
      icon: Lock,
      title: '4. Data Storage and Security',
      items: [
        'Sensitive stored fields—specifically extracted raw report text and AI chat message contents—are encrypted at rest in MongoDB using AES-256-GCM before persistence.',
        'Optional user passwords are hashed with bcrypt (12 salt rounds). Authenticated sessions use signed JWTs with server-side token-version revocation on logout.',
        'All report, PDF download, and chat endpoints enforce strict user ownership checks and return no-cache headers so private health information is not cached by intermediaries.',
        'eSaral is an educational prototype and is not certified under HIPAA, GDPR, or clinical medical-device regulations.',
      ],
    },
    {
      icon: Clock,
      title: '5. Data Retention',
      items: [
        'Your reports, analyses, and chat histories remain stored in your isolated guest or registered account until you delete them.',
        'Temporary uploaded files on disk are deleted immediately after text extraction finishes (and purged on server startup).',
        'If you delete an individual report, its extracted text, analysis, and associated chat history are permanently removed from the database.',
      ],
    },
    {
      icon: Trash2,
      title: '6. User Rights and Deletion Process',
      items: [
        'View Stored Data: You can inspect a summary of all stored profile fields, reports, and chat counts from the Privacy & Data Controls section in your Profile.',
        'Granular Deletion: You can delete any individual medical report (along with its chat), clear only the AI/deterministic analysis of a report, or clear all AI chat history.',
        'Complete Account & Data Deletion: You can permanently delete your account (or isolated guest session) and all associated reports, analyses, and chats in one action from the Profile page.',
      ],
    },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="lab-navy-card lab-dark-grid rounded-2xl p-6 text-white">
        <div className="flex items-center gap-2 text-[#14B8A6]">
          <ShieldCheck className="h-5 w-5" />
          <span className="text-xs font-bold uppercase tracking-widest">Privacy & Data Security</span>
        </div>
        <h1 className="mt-1.5 text-2xl font-bold sm:text-3xl">eSaral Privacy Policy</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          How eSaral collects, processes, encrypts, and lets you delete your laboratory report data.
        </p>
      </div>

      <div className="space-y-4">
        {sections.map(({ icon: Icon, title, items }) => (
          <section key={title} className="lab-card rounded-2xl p-6">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#DFF6F7] text-[#0E7490]">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-bold text-[#0B1F33]">{title}</h2>
            </div>
            <ul className="mt-3 space-y-2 text-sm leading-relaxed text-slate-600">
              {items.map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#14B8A6]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <div className="lab-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5">
        <p className="text-sm text-slate-600">
          Manage your stored data, clear chat history, or delete your account anytime.
        </p>
        <div className="flex items-center gap-3">
          <Link
            to="/profile"
            className="lab-btn-primary rounded-xl px-4 py-2 text-sm font-semibold text-white"
          >
            Open Privacy Controls
          </Link>
          <Link
            to="/upload"
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-[#0B1F33] hover:bg-slate-50"
          >
            Upload Report
          </Link>
        </div>
      </div>

      <MedicalDisclaimer />
    </div>
  );
}

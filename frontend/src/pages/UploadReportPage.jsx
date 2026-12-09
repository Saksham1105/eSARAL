import { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  UploadCloud,
  FileText,
  Image as ImageIcon,
  X,
  AlertCircle,
  CheckCircle2,
  Loader2,
  FlaskConical,
  ShieldCheck,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useAccessibility } from '../context/AccessibilityContext.jsx';
import MedicalDisclaimer from '../components/MedicalDisclaimer.jsx';

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = ['application/pdf', 'image/png', 'image/jpeg', 'image/jpg'];

export default function UploadReportPage() {
  const { user, refreshProfile } = useAuth();
  const { t } = useAccessibility();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [age, setAge] = useState(user?.age ?? '');
  const [sex, setSex] = useState(user?.sex || 'prefer_not_to_say');
  const [consent, setConsent] = useState(true);
  const [privacyAck, setPrivacyAck] = useState(Boolean(user?.privacyConsentAccepted));

  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusLabel, setStatusLabel] = useState('');

  const handleSelectedFile = (selected) => {
    setError('');
    if (!selected) return;

    const ext = selected.name.split('.').pop()?.toLowerCase();
    const validExt = ['pdf', 'png', 'jpg', 'jpeg'].includes(ext);

    if (!ALLOWED_TYPES.includes(selected.type) && !validExt) {
      setError('Unsupported file format. Please upload a PDF, PNG, or JPG/JPEG file.');
      return;
    }

    if (selected.size > MAX_FILE_BYTES) {
      setError('File size exceeds the 10 MB limit.');
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(selected);
    if (selected.type.startsWith('image/')) {
      setPreviewUrl(URL.createObjectURL(selected));
    } else {
      setPreviewUrl('');
    }
  };

  const clearFile = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setPreviewUrl('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files?.[0]) {
      handleSelectedFile(e.dataTransfer.files[0]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a medical report file first.');
      return;
    }
    if (!user?.privacyConsentAccepted && !privacyAck) {
      setError('Please review and acknowledge the First-Upload Privacy Notice before uploading.');
      return;
    }

    setError('');
    setUploading(true);
    setProgress(0);
    setStatusLabel('Uploading laboratory report...');

    try {
      const formData = new FormData();
      formData.append('report', file);
      if (age !== '') formData.append('age', String(age));
      formData.append('sex', sex);
      formData.append('consentToAiProcessing', String(consent));
      formData.append('privacyConsentAccepted', String(Boolean(user?.privacyConsentAccepted || privacyAck)));

      const data = await api.uploadReport(formData, (pct) => {
        setProgress(pct);
        if (pct === 100) {
          setStatusLabel('Scanning biomarkers, validating reference ranges & running AI analysis...');
        }
      });

      await refreshProfile().catch(() => {});
      navigate(`/reports/${data.report._id}`);
    } catch (err) {
      setError(err.message || 'Failed to process report.');
      setUploading(false);
      setStatusLabel('');
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="lab-navy-card lab-dark-grid rounded-2xl p-6 text-white">
        <div className="flex items-center gap-2 text-[#14B8A6]">
          <FlaskConical className="h-4 w-4" />
          <span className="text-xs font-bold uppercase tracking-widest">{t('uploadIntake')}</span>
        </div>
        <h1 className="mt-1.5 text-2xl font-bold">{t('uploadTitle')}</h1>
        <p className="mt-1 text-sm text-slate-300">
          {t('uploadSub')}
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="lab-card relative space-y-6 overflow-hidden rounded-2xl p-6">
        {uploading && (
          <div className="lab-scan-beam pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-transparent via-[#14B8A6]/15 to-transparent" />
        )}

        {/* Drag and Drop Area */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          onClick={() => !file && fileInputRef.current?.click()}
          className={`group flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition-all duration-200 ${
            dragActive
              ? 'border-[#14B8A6] bg-[#DFF6F7]/50 shadow-[0_0_24px_rgba(20,184,166,0.2)]'
              : file
                ? 'cursor-default border-emerald-400 bg-emerald-50/40'
                : 'border-[#1677C8]/30 bg-[#EAF4FF]/40 hover:border-[#14B8A6] hover:bg-[#DFF6F7]/30'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
            className="hidden"
            onChange={(e) => handleSelectedFile(e.target.files?.[0])}
          />

          {!file ? (
            <>
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1677C8]/15 to-[#14B8A6]/20 text-[#1677C8] transition-transform duration-300 group-hover:scale-110">
                <UploadCloud className="h-7 w-7" />
              </div>
              <p className="mt-4 text-sm font-semibold text-[#0B1F33]">
                {t('dropPrompt')}{' '}
                <span className="text-[#1677C8] underline">{t('browseFiles')}</span>
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {t('fileLimit')}
              </p>
            </>
          ) : (
            <div className="w-full space-y-4">
              <div className="flex items-center justify-between rounded-xl border border-[#1677C8]/20 bg-white p-3.5 text-left shadow-sm">
                <div className="flex items-center gap-3">
                  {previewUrl ? (
                    <ImageIcon className="h-8 w-8 text-[#14B8A6]" />
                  ) : (
                    <FileText className="h-8 w-8 text-[#1677C8]" />
                  )}
                  <div>
                    <p className="text-sm font-semibold text-[#0B1F33]">{file.name}</p>
                    <p className="text-xs text-slate-500">
                      {(file.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={clearFile}
                  disabled={uploading}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  aria-label="Remove file"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {previewUrl && (
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                  <img
                    src={previewUrl}
                    alt="Report preview"
                    className="mx-auto max-h-64 object-contain"
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Patient Context */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-[#0B1F33]">
              {t('patientAge')}
            </label>
            <input
              type="number"
              min={0}
              max={120}
              value={age}
              onChange={(e) => setAge(e.target.value)}
              placeholder="e.g. 34"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-[#0B1F33] outline-none transition focus:border-[#14B8A6] focus:ring-2 focus:ring-[#14B8A6]/20"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#0B1F33]">
              {t('patientSex')}
            </label>
            <select
              value={sex}
              onChange={(e) => setSex(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-[#0B1F33] outline-none transition focus:border-[#14B8A6] focus:ring-2 focus:ring-[#14B8A6]/20"
            >
              <option value="prefer_not_to_say">Prefer not to say</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>
        </div>

        {/* First-Upload Privacy Consent Notice */}
        {!user?.privacyConsentAccepted && (
          <div className="space-y-2.5 rounded-xl border border-[#14B8A6]/30 bg-[#DFF6F7]/40 p-4 text-xs text-slate-700">
            <div className="flex items-center gap-2 font-semibold text-[#0B1F33]">
              <ShieldCheck className="h-4 w-4 text-[#0E7490]" />
              <span>First-Upload Privacy & Data Processing Notice</span>
            </div>
            <ul className="space-y-1 pl-4 text-[11.5px] leading-relaxed list-disc">
              <li><strong>Collected:</strong> Report file metadata, extracted test values, and optional age/sex context.</li>
              <li><strong>Processing & Storage:</strong> Temporary uploaded files are deleted immediately after text extraction. Extracted text and chat messages are encrypted at rest (AES-256-GCM) in your isolated account/session.</li>
              <li><strong>Gemini AI Sharing:</strong> Only de-identified structured test values, age, and sex are sent when AI processing is enabled—never your name, email, or raw file.</li>
              <li><strong>Your Control:</strong> You can view your stored data, delete individual reports/analyses, clear chats, or delete your entire account anytime in{' '}
                <Link to="/profile" className="font-semibold text-[#1677C8] underline">Profile</Link>. Read our full{' '}
                <Link to="/privacy-policy" className="font-semibold text-[#1677C8] underline">Privacy Policy</Link>.
              </li>
            </ul>
            <label className="flex items-start gap-2 pt-1 font-medium text-[#0B1F33]">
              <input
                type="checkbox"
                checked={privacyAck}
                onChange={(e) => setPrivacyAck(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#14B8A6] focus:ring-[#14B8A6]"
              />
              <span>I understand how my medical report data is processed, stored, and protected.</span>
            </label>
          </div>
        )}

        {/* Consent Checkbox */}
        <label className="flex items-start gap-2.5 rounded-xl border border-[#1677C8]/15 bg-[#EAF4FF]/50 p-3.5 text-xs text-slate-700">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#14B8A6] focus:ring-[#14B8A6]"
          />
          <span>
            {t('consentText')}
          </span>
        </label>

        {/* Progress Indicator */}
        {uploading && (
          <div className="space-y-2 rounded-xl border border-[#14B8A6]/40 bg-[#DFF6F7]/50 p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-[#0B1F33]">
              <span className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-[#1677C8]" />
                {statusLabel}
              </span>
              <span>{progress}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-white">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#1677C8] to-[#14B8A6] transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={!file || uploading}
          className="lab-btn-primary flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold text-white disabled:opacity-50"
        >
          <CheckCircle2 className="h-4 w-4" />
          {uploading ? t('processingReport') : t('extractAnalyze')}
        </button>
      </form>

      <MedicalDisclaimer compact />
    </div>
  );
}

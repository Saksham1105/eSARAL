import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  Save,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Eye,
  Trash2,
  MessageSquareOff,
  FileX,
  LogOut,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useAccessibility } from '../context/AccessibilityContext.jsx';

export default function ProfilePage() {
  const { user, setUser, logout, deleteAccount } = useAuth();
  const { t } = useAccessibility();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: user?.name || '',
    age: user?.age ?? '',
    sex: user?.sex || 'prefer_not_to_say',
    preferredLanguage: user?.preferredLanguage || 'en',
  });
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');

  // Privacy & Data Controls state
  const [privacyData, setPrivacyData] = useState(null);
  const [loadingPrivacy, setLoadingPrivacy] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [privacyStatus, setPrivacyStatus] = useState('');
  const [confirmAction, setConfirmAction] = useState(null);
  const [busyAction, setBusyAction] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    setError('');
    try {
      const data = await api.updateProfile({
        name: form.name,
        age: form.age === '' ? null : Number(form.age),
        sex: form.sex,
        preferredLanguage: form.preferredLanguage,
      });
      setUser(data.user);
      setSavedMsg(t('profileSaved'));
    } catch (err) {
      setError(err.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const loadPrivacyData = async () => {
    setLoadingPrivacy(true);
    setError('');
    try {
      const data = await api.getPrivacyData();
      setPrivacyData(data);
      setPrivacyOpen(true);
    } catch (err) {
      setError(err.message || 'Failed to load stored personal data.');
    } finally {
      setLoadingPrivacy(false);
    }
  };

  const executeConfirmedAction = async () => {
    if (!confirmAction) return;
    setBusyAction(true);
    setError('');
    setPrivacyStatus('');
    try {
      if (confirmAction.type === 'delete_report') {
        await api.deleteReport(confirmAction.id);
        setPrivacyStatus(`Permanently deleted report "${confirmAction.label}" and its chat history.`);
        await loadPrivacyData();
      } else if (confirmAction.type === 'delete_analysis') {
        await api.deleteReportAnalysis(confirmAction.id);
        setPrivacyStatus(`Cleared generated analysis for "${confirmAction.label}".`);
        await loadPrivacyData();
      } else if (confirmAction.type === 'clear_all_chats') {
        const res = await api.clearAllChats();
        setPrivacyStatus(res.message || 'All AI chat history cleared.');
        if (privacyOpen) await loadPrivacyData();
      } else if (confirmAction.type === 'delete_account') {
        await deleteAccount();
        setConfirmAction(null);
        navigate('/');
        return;
      }
      setConfirmAction(null);
    } catch (err) {
      setError(err.message || 'Action failed.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="lab-navy-card lab-dark-grid flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6 text-white">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#14B8A6]/20 text-[#14B8A6]">
            <User className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">{t('profileTitle')}</h1>
            <p className="text-sm text-slate-300">
              {user?.isGuest ? 'Isolated Guest Session' : user?.email}
            </p>
          </div>
        </div>
        {!user?.isGuest && (
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        )}
      </div>

      {savedMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{savedMsg}</span>
        </div>
      )}

      {privacyStatus && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{privacyStatus}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="lab-card space-y-4 rounded-2xl p-6">
        <div>
          <label className="block text-sm font-medium text-[#0B1F33]">{t('fullName')}</label>
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#14B8A6]"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-[#0B1F33]">{t('defaultAge')}</label>
            <input
              type="number"
              min={0}
              max={120}
              value={form.age}
              onChange={(e) => setForm((p) => ({ ...p, age: e.target.value }))}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#14B8A6]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#0B1F33]">{t('sexLabel')}</label>
            <select
              value={form.sex}
              onChange={(e) => setForm((p) => ({ ...p, sex: e.target.value }))}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#14B8A6]"
            >
              <option value="prefer_not_to_say">Prefer not to say</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-[#0B1F33]">{t('prefLang')}</label>
          <select
            value={form.preferredLanguage}
            onChange={(e) => setForm((p) => ({ ...p, preferredLanguage: e.target.value }))}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#14B8A6]"
          >
            <option value="en">English</option>
            <option value="hi">Hindi (हिंदी)</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="lab-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {saving ? t('saving') : t('saveChanges')}
        </button>
      </form>

      {/* Privacy & Security Controls */}
      <section className="lab-card space-y-5 rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#DFF6F7] text-[#0E7490]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#0B1F33]">Privacy & Data Controls</h2>
              <p className="text-xs text-slate-500">
                Inspect your stored health data or permanently delete reports, analyses, chats, or your account.
              </p>
            </div>
          </div>
          <Link
            to="/privacy-policy"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1677C8] hover:underline"
          >
            Privacy Policy
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <button
            type="button"
            onClick={loadPrivacyData}
            disabled={loadingPrivacy}
            className="flex items-center justify-center gap-2 rounded-xl border border-[#1677C8]/30 bg-[#EAF4FF]/60 px-4 py-2.5 text-xs font-semibold text-[#0B1F33] transition hover:bg-[#EAF4FF]"
          >
            {loadingPrivacy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Eye className="h-4 w-4 text-[#1677C8]" />}
            View Personal Stored Data
          </button>

          <button
            type="button"
            onClick={() =>
              setConfirmAction({
                type: 'clear_all_chats',
                title: 'Clear All AI Chat History?',
                description:
                  'This will permanently remove all AI assistant conversations across all of your medical reports. Your reports will remain intact.',
              })
            }
            className="flex items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50/70 px-4 py-2.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100/70"
          >
            <MessageSquareOff className="h-4 w-4 text-amber-700" />
            Clear All Chat History
          </button>

          <button
            type="button"
            onClick={() =>
              setConfirmAction({
                type: 'delete_account',
                title: 'Delete Account & All Personal Data?',
                description:
                  'This permanently deletes your profile, all uploaded medical report records, all analyses, and all AI chat histories. This action cannot be undone.',
              })
            }
            className="flex items-center justify-center gap-2 rounded-xl border border-red-300 bg-red-50/70 px-4 py-2.5 text-xs font-semibold text-red-800 transition hover:bg-red-100/70"
          >
            <Trash2 className="h-4 w-4 text-red-600" />
            Delete Account & All Data
          </button>
        </div>

        {/* Personal Stored Data Inspector */}
        {privacyOpen && privacyData && (
          <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#0B1F33]">Stored Personal Data Summary</h3>
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                AES-256-GCM Encrypted at Rest
              </span>
            </div>

            <div className="grid gap-2 text-xs text-slate-600 sm:grid-cols-3">
              <div className="rounded-lg bg-white p-3 shadow-xs">
                <p className="text-[11px] text-slate-400">Account Type</p>
                <p className="mt-0.5 font-semibold text-[#0B1F33]">
                  {privacyData.profile.isGuest ? 'Isolated Guest Session' : 'Registered Account'}
                </p>
              </div>
              <div className="rounded-lg bg-white p-3 shadow-xs">
                <p className="text-[11px] text-slate-400">Stored Reports</p>
                <p className="mt-0.5 font-semibold text-[#0B1F33]">
                  {privacyData.summary.totalReports}
                </p>
              </div>
              <div className="rounded-lg bg-white p-3 shadow-xs">
                <p className="text-[11px] text-slate-400">Stored Chat Messages</p>
                <p className="mt-0.5 font-semibold text-[#0B1F33]">
                  {privacyData.summary.totalChatMessages} ({privacyData.summary.totalChatSessions} sessions)
                </p>
              </div>
            </div>

            {privacyData.reports.length === 0 ? (
              <p className="text-xs text-slate-500">No medical reports are currently stored for your session.</p>
            ) : (
              <div className="space-y-2">
                {privacyData.reports.map((rep) => (
                  <div
                    key={rep.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#0B1F33]">{rep.originalFileName}</p>
                      <p className="text-[11px] text-slate-500">
                        {rep.fileType.toUpperCase()} · {new Date(rep.uploadedAt).toLocaleDateString()} ·{' '}
                        {rep.hasAnalysis ? 'Analysis stored' : 'Analysis cleared'} · {rep.chatMessageCount} chat msgs
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {rep.hasAnalysis && (
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmAction({
                              type: 'delete_analysis',
                              id: rep.id,
                              label: rep.originalFileName,
                              title: 'Delete Report Analysis?',
                              description: `This will clear the generated AI/deterministic analysis for "${rep.originalFileName}" while keeping the extracted test values.`,
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-800 hover:bg-amber-100"
                        >
                          <FileX className="h-3.5 w-3.5" />
                          Delete Analysis
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmAction({
                            type: 'delete_report',
                            id: rep.id,
                            label: rep.originalFileName,
                            title: 'Delete Medical Report?',
                            description: `This will permanently delete "${rep.originalFileName}", its extracted text, analysis, and associated chat history.`,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] font-semibold text-red-700 hover:bg-red-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete Report
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Confirmation Dialog */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-[#0B1F33]">{confirmAction.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{confirmAction.description}</p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={busyAction}
                onClick={() => setConfirmAction(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyAction}
                onClick={executeConfirmedAction}
                className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {busyAction && <Loader2 className="h-4 w-4 animate-spin" />}
                Confirm Permanent Deletion
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

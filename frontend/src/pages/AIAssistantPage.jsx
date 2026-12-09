import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Send, MessageSquareHeart, Trash2, Languages, Loader2 } from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useAccessibility } from '../context/AccessibilityContext.jsx';
import MedicalDisclaimer from '../components/MedicalDisclaimer.jsx';

const SUGGESTED_QUESTIONS = [
  'Which results should I discuss with my doctor?',
  'What precautions should I take based on this report?',
  'What symptoms are associated with my abnormal results?',
  'Can you explain my entire report in simple Hindi?',
];

function FormattedMessage({ text }) {
  const lines = String(text || '').split('\n');
  return (
    <div className="space-y-1.5">
      {lines.map((line, i) => {
        const cleaned = line.replace(/^#{1,4}\s*/, '');
        const isHeading = /^#{1,4}\s+/.test(line);
        const parts = cleaned.split(/(\*\*[^*]+\*\*)/g);
        const rendered = parts.map((part, idx) =>
          part.startsWith('**') && part.endsWith('**') ? (
            <strong key={idx} className="font-semibold">
              {part.slice(2, -2)}
            </strong>
          ) : (
            part
          )
        );

        if (!cleaned.trim()) return <div key={i} className="h-1" />;
        if (isHeading) {
          return (
            <p key={i} className="font-bold text-[#0B1F33]">
              {rendered}
            </p>
          );
        }
        return <p key={i}>{rendered}</p>;
      })}
    </div>
  );
}

export default function AIAssistantPage() {
  const { reportId: paramReportId } = useParams();
  const { user } = useAuth();
  const { language: appLanguage, t } = useAccessibility();

  const [reports, setReports] = useState([]);
  const [selectedReportId, setSelectedReportId] = useState(paramReportId || '');
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [language, setLanguage] = useState(
    appLanguage === 'hi' ? 'hi' : user?.preferredLanguage || 'en'
  );
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setLanguage(appLanguage === 'hi' ? 'hi' : 'en');
  }, [appLanguage]);

  useEffect(() => {
    api
      .listReports()
      .then((data) => {
        const completed = (data.reports || []).filter((r) => r.processingStatus === 'completed');
        setReports(completed);
        if (!paramReportId && completed.length > 0) {
          setSelectedReportId(completed[0]._id);
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [paramReportId]);

  useEffect(() => {
    if (!selectedReportId) {
      setMessages([]);
      return;
    }
    api
      .getChatHistory(selectedReportId)
      .then((data) => setMessages(data.messages || []))
      .catch((err) => setError(err.message));
  }, [selectedReportId]);

  const handleSend = async (textToSend) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed || !selectedReportId || sending) return;

    setError('');
    setSending(true);
    if (!textToSend) setInput('');

    try {
      const data = await api.sendChatMessage(selectedReportId, {
        message: trimmed,
        language,
      });
      setMessages(data.messages || []);
    } catch (err) {
      setError(err.message || 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const handleClear = async () => {
    if (!selectedReportId) return;
    await api.clearChatHistory(selectedReportId);
    setMessages([]);
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#14B8A6] border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-8 sm:px-6 lg:px-8">
      <div className="lab-navy-card lab-dark-grid flex flex-col justify-between gap-4 rounded-2xl p-5 text-white sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="lab-pulse-glow flex h-10 w-10 items-center justify-center rounded-xl bg-[#14B8A6]/20 text-[#14B8A6]">
            <MessageSquareHeart className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white">{t('aiChatTitle')}</h1>
            <p className="text-xs text-slate-300">
              {t('aiChatSub')}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedReportId}
            onChange={(e) => setSelectedReportId(e.target.value)}
            className="rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-medium text-white outline-none"
          >
            {reports.length === 0 && (
              <option value="" className="text-slate-900">
                No analyzed reports yet
              </option>
            )}
            {reports.map((r) => (
              <option key={r._id} value={r._id} className="text-slate-900">
                {r.originalFileName} ({new Date(r.uploadedAt).toLocaleDateString()})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setLanguage((prev) => (prev === 'en' ? 'hi' : 'en'))}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#14B8A6]/40 bg-[#14B8A6]/15 px-3 py-2 text-xs font-semibold text-[#DFF6F7] transition hover:bg-[#14B8A6]/25"
          >
            <Languages className="h-3.5 w-3.5 text-[#14B8A6]" />
            {language === 'en' ? 'English' : 'हिंदी (Hindi)'}
          </button>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              className="rounded-xl border border-white/20 p-2 text-slate-300 transition hover:bg-red-500/20 hover:text-red-300"
              title="Clear chat"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {appLanguage !== 'en' && appLanguage !== 'hi' && (
        <div className="rounded-xl border border-[#1677C8]/25 bg-[#EAF4FF]/70 px-4 py-2.5 text-xs text-[#0B1F33]">
          {t('aiLangLimitNote')}
        </div>
      )}

      {reports.length === 0 ? (
        <div className="lab-card rounded-2xl p-10 text-center">
          <p className="text-sm font-medium text-[#0B1F33]">
            {t('aiChatEmpty')}
          </p>
          <Link
            to="/upload"
            className="lab-btn-primary mt-4 inline-block rounded-xl px-4 py-2 text-sm font-semibold text-white"
          >
            {t('navUpload')}
          </Link>
        </div>
      ) : (
        <div className="lab-card flex h-[60vh] flex-col rounded-2xl">
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {messages.length === 0 ? (
              <div className="space-y-4 py-6 text-center">
                <p className="text-sm text-slate-500">
                  {t('aiChatTry')}
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  {SUGGESTED_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => handleSend(q)}
                      className="rounded-full border border-[#1677C8]/25 bg-[#EAF4FF]/70 px-3.5 py-1.5 text-xs font-medium text-[#0B1F33] transition hover:border-[#14B8A6] hover:bg-[#DFF6F7]"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-gradient-to-r from-[#1677C8] to-[#14B8A6] text-white shadow-sm'
                        : 'border border-[#1677C8]/15 bg-white text-[#0B1F33] shadow-xs'
                    }`}
                  >
                    {msg.role === 'assistant' ? (
                      <FormattedMessage text={msg.content} />
                    ) : (
                      msg.content
                    )}
                  </div>
                </div>
              ))
            )}
            {sending && (
              <div className="flex justify-start">
                <div className="flex items-center gap-2 rounded-2xl border border-[#1677C8]/15 bg-white px-4 py-3 text-xs text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin text-[#14B8A6]" />
                  Analyzing report context...
                </div>
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2 border-t border-[#1677C8]/15 bg-white/70 p-3 rounded-b-2xl"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                language === 'hi'
                  ? 'अपनी रिपोर्ट के बारे में पूछें...'
                  : t('aiInputPlaceholder')
              }
              className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-[#0B1F33] outline-none focus:border-[#14B8A6]"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="lab-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {t('sendBtn')}
            </button>
          </form>
        </div>
      )}

      <MedicalDisclaimer compact />
    </div>
  );
}

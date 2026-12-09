import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { FileDown, Send, MessageSquareHeart } from 'lucide-react';
import { api } from '../../api/client.js';
import StatusBadge from '../../components/StatusBadge.jsx';
import MedicalDisclaimer from '../../components/MedicalDisclaimer.jsx';

export default function HospitalReportDetailPage() {
  const { reportId } = useParams();
  const [report, setReport] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [language, setLanguage] = useState('en');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.getHospitalReport(reportId), api.getHospitalChat(reportId)])
      .then(([repRes, chatRes]) => {
        setReport(repRes.report);
        setMessages(chatRes.messages || []);
      })
      .catch((err) => setError(err.message || 'Failed to load report.'))
      .finally(() => setLoading(false));
  }, [reportId]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    setSending(true);
    try {
      const res = await api.sendHospitalChat(reportId, { message: input.trim(), language });
      setMessages(res.messages || []);
      setInput('');
    } catch (err) {
      setError(err.message || 'Chat failed.');
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#14B8A6] border-t-transparent" />
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error || 'Report not found.'}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="lab-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6">
        <div>
          <h1 className="text-xl font-bold text-[#0B1F33]">{report.originalFileName}</h1>
          <p className="text-xs text-slate-500">
            Urgency: <strong className="uppercase">{report.analysis?.nextSteps?.urgencyLevel || 'routine'}</strong> ·{' '}
            {report.summaryStats?.totalTests || 0} biomarkers extracted
          </p>
        </div>
        <button
          type="button"
          onClick={() => api.downloadHospitalReportPdf(report._id, report.originalFileName)}
          className="lab-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white"
        >
          <FileDown className="h-4 w-4" /> Download PDF Summary
        </button>
      </div>

      <div className="lab-card rounded-2xl p-6">
        <h2 className="text-base font-bold text-[#0B1F33]">1. Overall Summary</h2>
        <p className="mt-2 text-sm text-slate-700">{report.analysis?.overallSummary}</p>
      </div>

      <div className="lab-card overflow-hidden rounded-2xl p-6">
        <h2 className="text-base font-bold text-[#0B1F33]">2. Laboratory Test Results</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2.5">Test</th>
                <th className="px-3 py-2.5">Value</th>
                <th className="px-3 py-2.5">Unit</th>
                <th className="px-3 py-2.5">Reference Range</th>
                <th className="px-3 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(report.testResults || []).map((t, i) => (
                <tr key={i}>
                  <td className="px-3 py-2.5 font-semibold text-[#0B1F33]">{t.testName}</td>
                  <td className="px-3 py-2.5">{t.measuredValue ?? t.rawValue}</td>
                  <td className="px-3 py-2.5">{t.unit}</td>
                  <td className="px-3 py-2.5">{t.referenceRange?.text || 'N/A'}</td>
                  <td className="px-3 py-2.5"><StatusBadge status={t.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Embedded Hospital Gemini Assistant */}
      <div className="lab-card space-y-4 rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquareHeart className="h-5 w-5 text-[#14B8A6]" />
            <h2 className="text-base font-bold text-[#0B1F33]">AI Report Assistant (Gemini)</h2>
          </div>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs"
          >
            <option value="en">English</option>
            <option value="hi">Hindi (हिंदी)</option>
          </select>
        </div>

        <div className="max-h-64 space-y-2 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50/70 p-4 text-xs">
          {messages.length === 0 ? (
            <p className="text-slate-500">Ask a question about this patient&apos;s validated laboratory report.</p>
          ) : (
            messages.map((m, idx) => (
              <div
                key={idx}
                className={`rounded-xl p-3 ${
                  m.role === 'user' ? 'ml-8 bg-[#1677C8] text-white' : 'mr-8 bg-white text-slate-800 shadow-xs'
                }`}
              >
                {m.content}
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleSend} className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about abnormal markers or follow-up tests..."
            className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#14B8A6]"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="lab-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" /> {sending ? '...' : 'Send'}
          </button>
        </form>
      </div>

      <MedicalDisclaimer />
    </div>
  );
}

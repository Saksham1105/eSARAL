import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Download,
  MessageSquareHeart,
  AlertTriangle,
  CheckCircle2,
  Stethoscope,
  HeartPulse,
  Compass,
  Plus,
  Trash2,
  Loader2,
  Microscope,
} from 'lucide-react';
import { api } from '../api/client.js';
import StatusBadge from '../components/StatusBadge.jsx';
import MedicalDisclaimer from '../components/MedicalDisclaimer.jsx';
import { useAccessibility } from '../context/AccessibilityContext.jsx';

export default function ReportAnalysisPage() {
  const { id } = useParams();
  const { t } = useAccessibility();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);

  const [editableTests, setEditableTests] = useState([]);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    setLoading(true);
    api
      .getReport(id)
      .then((data) => {
        setReport(data.report);
        if (data.report.processingStatus === 'needs_confirmation') {
          const initial = (data.report.testResults || []).map((t) => ({
            testName: t.testName || '',
            measuredValue: t.measuredValue ?? '',
            unit: t.unit || '',
            low: t.referenceRange?.low ?? '',
            high: t.referenceRange?.high ?? '',
          }));
          setEditableTests(
            initial.length > 0
              ? initial
              : [{ testName: '', measuredValue: '', unit: '', low: '', high: '' }]
          );
        }
      })
      .catch((err) => setError(err.message || 'Failed to load report.'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      await api.downloadReportPdf(report._id, report.originalFileName);
    } catch (err) {
      setError(err.message || 'Failed to download PDF.');
    } finally {
      setDownloading(false);
    }
  };

  const handleConfirmTests = async (e) => {
    e.preventDefault();
    setConfirming(true);
    setError('');
    try {
      const payload = {
        testResults: editableTests
          .filter((t) => t.testName.trim())
          .map((t) => ({
            testName: t.testName.trim(),
            measuredValue: t.measuredValue === '' ? null : Number(t.measuredValue),
            unit: t.unit.trim(),
            referenceRange: {
              low: t.low === '' ? null : Number(t.low),
              high: t.high === '' ? null : Number(t.high),
              source: t.low !== '' || t.high !== '' ? 'lab_report' : 'unavailable',
            },
          })),
      };
      const data = await api.confirmReport(report._id, payload);
      setReport(data.report);
    } catch (err) {
      setError(err.message || 'Failed to confirm test values.');
    } finally {
      setConfirming(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#14B8A6] border-t-transparent" />
      </div>
    );
  }

  if (error && !report) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <p className="font-medium text-red-600">{error}</p>
        <Link to="/dashboard" className="mt-4 inline-block text-sm font-semibold text-[#1677C8]">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  if (report.processingStatus === 'needs_confirmation') {
    return (
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-amber-300 bg-amber-50/90 p-5 shadow-sm">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 text-amber-700" />
            <div>
              <h1 className="text-lg font-bold text-amber-900">Manual Confirmation Required</h1>
              <p className="mt-1 text-sm text-amber-800">
                {report.ocrConfidence !== null
                  ? `OCR confidence was ${report.ocrConfidence}%. `
                  : ''}
                To ensure medical accuracy, eSaral never guesses unclear values. Please verify or
                enter the laboratory test values below before generating your analysis.
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleConfirmTests} className="lab-card space-y-4 rounded-2xl p-6">
          <div className="space-y-3">
            {editableTests.map((row, idx) => (
              <div key={idx} className="grid items-center gap-2 sm:grid-cols-12">
                <input
                  type="text"
                  required
                  placeholder="Test Name (e.g. Hemoglobin)"
                  value={row.testName}
                  onChange={(e) => {
                    const next = [...editableTests];
                    next[idx].testName = e.target.value;
                    setEditableTests(next);
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm sm:col-span-4"
                />
                <input
                  type="number"
                  step="any"
                  required
                  placeholder="Value"
                  value={row.measuredValue}
                  onChange={(e) => {
                    const next = [...editableTests];
                    next[idx].measuredValue = e.target.value;
                    setEditableTests(next);
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm sm:col-span-2"
                />
                <input
                  type="text"
                  placeholder="Unit (g/dL)"
                  value={row.unit}
                  onChange={(e) => {
                    const next = [...editableTests];
                    next[idx].unit = e.target.value;
                    setEditableTests(next);
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm sm:col-span-2"
                />
                <input
                  type="number"
                  step="any"
                  placeholder="Ref Low"
                  value={row.low}
                  onChange={(e) => {
                    const next = [...editableTests];
                    next[idx].low = e.target.value;
                    setEditableTests(next);
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm sm:col-span-1.5"
                />
                <input
                  type="number"
                  step="any"
                  placeholder="Ref High"
                  value={row.high}
                  onChange={(e) => {
                    const next = [...editableTests];
                    next[idx].high = e.target.value;
                    setEditableTests(next);
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm sm:col-span-1.5"
                />
                <button
                  type="button"
                  onClick={() => setEditableTests((prev) => prev.filter((_, i) => i !== idx))}
                  className="flex justify-center p-2 text-slate-400 hover:text-red-600 sm:col-span-1"
                  aria-label="Remove row"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() =>
                setEditableTests((prev) => [
                  ...prev,
                  { testName: '', measuredValue: '', unit: '', low: '', high: '' },
                ])
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#1677C8]/30 bg-white px-3.5 py-2 text-sm font-medium text-[#1677C8] hover:bg-[#EAF4FF]"
            >
              <Plus className="h-4 w-4" />
              Add Test Row
            </button>

            <button
              type="submit"
              disabled={confirming}
              className="lab-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
            >
              {confirming && <Loader2 className="h-4 w-4 animate-spin" />}
              {confirming ? 'Analyzing...' : 'Confirm & Analyze Report'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  const analysis = report.analysis || {};
  const nextSteps = analysis.nextSteps || {};
  const precautions = analysis.precautionsAndLifestyle || {};
  const urgencyBadge =
    nextSteps.urgencyLevel === 'urgent'
      ? 'bg-red-100 text-red-800 border-red-300'
      : nextSteps.urgencyLevel === 'prompt'
        ? 'bg-orange-100 text-orange-800 border-orange-300'
        : 'bg-emerald-100 text-emerald-800 border-emerald-300';

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Deep Navy Report Header */}
      <div className="lab-navy-card lab-dark-grid flex flex-col justify-between gap-4 rounded-2xl p-6 text-white sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-[#14B8A6]">
            <Microscope className="h-4 w-4" />
            <span className="text-xs font-bold uppercase tracking-widest">
              {t('reportHeaderTag')}
            </span>
          </div>
          <h1 className="mt-1.5 text-2xl font-bold text-white">{report.originalFileName}</h1>
          <p className="mt-1 text-xs text-slate-300">
            Analyzed on {new Date(report.uploadedAt).toLocaleString()} •{' '}
            {report.summaryStats?.totalTests || 0} biomarkers identified
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to={`/assistant/${report._id}`}
            className="lab-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white"
          >
            <MessageSquareHeart className="h-4 w-4" />
            {t('askAiBtn')}
          </Link>
          <button
            onClick={handleDownloadPdf}
            disabled={downloading}
            className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:border-[#14B8A6] hover:bg-white/15 disabled:opacity-60"
          >
            <Download className="h-4 w-4 text-[#14B8A6]" />
            {downloading ? t('preparingPdf') : t('downloadPdf')}
          </button>
        </div>
      </div>

      {/* 1. Overall Report Summary */}
      <section className="lab-card rounded-2xl p-6">
        <div className="flex items-center gap-2 text-[#14B8A6]">
          <CheckCircle2 className="h-5 w-5" />
          <h2 className="text-lg font-bold text-[#0B1F33]">{t('sec1Title')}</h2>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-slate-700">
          {analysis.overallSummary || 'Summary not available.'}
        </p>
        {analysis.keyFindings?.length > 0 && (
          <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {analysis.keyFindings.map((finding, idx) => (
              <li
                key={idx}
                className="rounded-xl border border-[#1677C8]/10 bg-[#EAF4FF]/60 px-3.5 py-2.5 text-sm text-[#0B1F33]"
              >
                • {finding}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 2. Structured Test Results Table */}
      <section className="lab-card rounded-2xl p-6">
        <h2 className="text-lg font-bold text-[#0B1F33]">{t('sec2Title')}</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#1677C8]/15 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 pr-4">{t('colTestName')}</th>
                <th className="py-3 pr-4">{t('colMeasured')}</th>
                <th className="py-3 pr-4">{t('colUnit')}</th>
                <th className="py-3 pr-4">{t('colRefRange')}</th>
                <th className="py-3">{t('colStatus')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(report.testResults || []).map((t, idx) => (
                <tr key={idx} className="transition hover:bg-[#EAF4FF]/40">
                  <td className="py-3.5 pr-4 font-semibold text-[#0B1F33]">{t.testName}</td>
                  <td className="py-3.5 pr-4 font-bold text-[#1677C8]">
                    {t.measuredValue ?? t.rawValue ?? 'N/A'}
                  </td>
                  <td className="py-3.5 pr-4 text-slate-600">{t.unit || '—'}</td>
                  <td className="py-3.5 pr-4 text-slate-600">
                    {t.referenceRange?.text || 'Not provided'}
                  </td>
                  <td className="py-3.5">
                    <StatusBadge status={t.status} severity={t.severity} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. Abnormal Test Explanation */}
      {analysis.abnormalExplanations?.length > 0 && (
        <section className="lab-card space-y-4 rounded-2xl p-6">
          <h2 className="text-lg font-bold text-[#0B1F33]">{t('sec3Title')}</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {analysis.abnormalExplanations.map((exp, idx) => (
              <div
                key={idx}
                className="space-y-2.5 rounded-2xl border border-[#1677C8]/15 bg-[#EAF4FF]/40 p-5 transition hover:border-[#14B8A6]/50 hover:bg-white"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-[#0B1F33]">{exp.testName}</h3>
                  <span className="rounded-full border border-orange-200 bg-orange-50 px-2.5 py-0.5 text-xs font-semibold text-orange-800">
                    {exp.measuredValue} {exp.unit}
                  </span>
                </div>
                <p className="text-xs text-slate-500">Reference: {exp.referenceRange}</p>
                <p className="text-sm text-slate-700">
                  <span className="font-semibold text-[#0B1F33]">What it measures:</span>{' '}
                  {exp.whatItMeasures}
                </p>
                <p className="text-sm text-slate-700">
                  <span className="font-semibold text-[#0B1F33]">Why it matters:</span>{' '}
                  {exp.whyImportant}
                </p>
                <p className="text-sm text-slate-700">
                  <span className="font-semibold text-[#0B1F33]">Why it may be out of range:</span>{' '}
                  {exp.whyAbnormal}
                </p>
                <p className="rounded-xl border border-[#14B8A6]/20 bg-[#DFF6F7]/60 p-2.5 text-sm text-[#0B1F33]">
                  <span className="font-semibold text-[#1677C8]">What to understand:</span>{' '}
                  {exp.whatToUnderstand}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4. Possible Health Conditions */}
      {analysis.possibleConditions?.length > 0 && (
        <section className="lab-card space-y-4 rounded-2xl p-6">
          <div className="flex items-center gap-2">
            <Stethoscope className="h-5 w-5 text-[#1677C8]" />
            <h2 className="text-lg font-bold text-[#0B1F33]">
              {t('sec4Title')}
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Note: These are possible associations for educational discussion with your physician, not
            confirmed diagnoses.
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            {analysis.possibleConditions.map((cond, idx) => (
              <div
                key={idx}
                className="space-y-2 rounded-2xl border border-[#1677C8]/15 bg-white p-5 shadow-xs"
              >
                <h3 className="font-bold text-[#0B1F33]">{cond.conditionName}</h3>
                <p className="text-sm text-slate-700">{cond.associationReason}</p>
                {cond.supportingTests?.length > 0 && (
                  <p className="text-xs text-slate-600">
                    <span className="font-semibold text-[#1677C8]">Supporting markers:</span>{' '}
                    {cond.supportingTests.join(', ')}
                  </p>
                )}
                {cond.additionalTestsNeeded?.length > 0 && (
                  <p className="text-xs text-slate-600">
                    <span className="font-semibold text-[#14B8A6]">Additional evaluation:</span>{' '}
                    {cond.additionalTestsNeeded.join(', ')}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 5. Symptoms & 6. Precautions */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="lab-card rounded-2xl p-6">
          <div className="flex items-center gap-2">
            <HeartPulse className="h-5 w-5 text-red-500" />
            <h2 className="text-lg font-bold text-[#0B1F33]">{t('sec5Title')}</h2>
          </div>
          <ul className="mt-3 space-y-2 text-sm text-slate-700">
            {(analysis.symptoms?.commonSymptoms || []).map((s, i) => (
              <li key={i}>• {s}</li>
            ))}
          </ul>
          {analysis.symptoms?.asymptomaticNote && (
            <p className="mt-4 rounded-xl bg-[#EAF4FF]/60 p-3 text-xs italic text-slate-600">
              {analysis.symptoms.asymptomaticNote}
            </p>
          )}
        </section>

        <section className="lab-card rounded-2xl p-6">
          <h2 className="text-lg font-bold text-[#0B1F33]">{t('sec6Title')}</h2>
          <div className="mt-3 space-y-2 text-sm text-slate-700">
            {[
              ...(precautions.dietary || []),
              ...(precautions.hydration || []),
              ...(precautions.physicalActivity || []),
              ...(precautions.lifestyleModifications || []),
              ...(precautions.monitoring || []),
              ...(precautions.whenToConsult || []),
            ].map((item, idx) => (
              <p key={idx}>• {item}</p>
            ))}
          </div>
        </section>
      </div>

      {/* 7. What Should I Do Next? */}
      <section className="lab-card rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Compass className="h-5 w-5 text-[#14B8A6]" />
            <h2 className="text-lg font-bold text-[#0B1F33]">{t('sec7Title')}</h2>
          </div>
          <span
            className={`rounded-full border px-3 py-1 text-xs font-bold uppercase ${urgencyBadge}`}
          >
            Urgency: {nextSteps.urgencyLevel || 'routine'}
          </span>
        </div>

        <p className="mt-3 text-sm text-slate-700">{nextSteps.urgencyExplanation}</p>

        {nextSteps.recommendations?.length > 0 && (
          <ul className="mt-4 space-y-1.5 text-sm text-slate-700">
            {nextSteps.recommendations.map((rec, idx) => (
              <li key={idx}>• {rec}</li>
            ))}
          </ul>
        )}

        {nextSteps.doctorQuestions?.length > 0 && (
          <div className="mt-5 rounded-xl border border-[#1677C8]/15 bg-[#EAF4FF]/70 p-4">
            <h3 className="text-sm font-semibold text-[#0B1F33]">{t('questionsDoctor')}</h3>
            <ul className="mt-2 space-y-1 text-sm text-[#0B1F33]">
              {nextSteps.doctorQuestions.map((q, idx) => (
                <li key={idx}>• {q}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <MedicalDisclaimer />
    </div>
  );
}

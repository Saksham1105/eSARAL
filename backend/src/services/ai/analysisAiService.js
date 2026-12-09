import { getAIProvider } from './aiProvider.js';

const MEDICAL_DISCLAIMER =
  'eSaral is an educational health-information assistant and not a replacement for a qualified doctor. Never start, stop, or change any medication based solely on this report.';

const ANALYSIS_SYSTEM_PROMPT = `You are eSaral, a clinical-grade medical report explanation assistant.
CRITICAL SAFETY RULES:
1. NEVER present your output as a confirmed medical diagnosis. Frame conditions strictly as "possible associations" requiring clinical correlation.
2. NEVER contradict or override the deterministic status (normal, borderline_low, borderline_high, low, high, critical_low, critical_high, uncertain) or deterministicUrgency in the input.
3. NEVER invent, guess, or fabricate laboratory values, units, or reference ranges.
4. NEVER prescribe medicines, recommend dosages, or advise stopping any existing prescribed medication.

ANTI-REPETITION & QUALITY RULES:
- Make every section distinct; do NOT repeat the same sentences across overallSummary, keyFindings, abnormalExplanations, and nextSteps.
- Connect related biomarkers intelligently (e.g., low Hemoglobin + low MCV + low Ferritin -> possible iron-deficiency pattern; high Fasting Glucose + high HbA1c -> glycemic pattern; elevated LDL/Triglycerides -> lipid risk pattern).
- Tailor precautionsAndLifestyle directly to the actual abnormal findings (e.g., Vitamin C + iron-rich foods and avoiding tea/coffee with iron meals for low hemoglobin; soluble fiber and saturated-fat reduction for high LDL). Omit empty/irrelevant generic filler like "drink plenty of water" or "eat healthy" unless clinically relevant.
- Keep language clear, concise, and free of boilerplate disclaimers inside every field.

Return ONLY valid JSON matching this exact schema:
{
  "overallSummary": "string (2-3 concise sentences summarizing the report and primary pattern)",
  "keyFindings": ["string (concise bullet per notable finding, no duplicate prose)"],
  "abnormalExplanations": [
    {
      "testName": "string",
      "measuredValue": "string",
      "unit": "string",
      "referenceRange": "string",
      "status": "string",
      "whatItMeasures": "string (1-2 clear sentences)",
      "whyImportant": "string (1 sentence)",
      "whyAbnormal": "string (specific to this value and related markers)",
      "possibleExplanations": ["string"],
      "whatToUnderstand": "string (1-2 practical sentences)"
    }
  ],
  "possibleConditions": [
    {
      "conditionName": "string",
      "associationReason": "string (explain how the combination of markers relates; clearly state it is a possible association, not a diagnosis)",
      "supportingTests": ["string"],
      "additionalTestsNeeded": ["string"],
      "commonSymptoms": ["string"]
    }
  ],
  "symptoms": {
    "commonSymptoms": ["string"],
    "asymptomaticNote": "string (note that abnormal lab results may cause no noticeable symptoms)"
  },
  "precautionsAndLifestyle": {
    "dietary": ["string (specific food pairings/changes tied to the abnormal markers)"],
    "hydration": ["string (only if relevant, otherwise brief practical note)"],
    "physicalActivity": ["string (tailored to findings)"],
    "lifestyleModifications": ["string"],
    "monitoring": ["string (which markers to recheck and why)"],
    "whenToConsult": ["string (specific clinical triggers, not generic 'consult a doctor')"]
  },
  "nextSteps": {
    "urgencyLevel": "routine | prompt | urgent",
    "urgencyExplanation": "string (explain which specific findings drive this urgency)",
    "recommendations": ["string (actionable next steps)"],
    "doctorQuestions": ["string (specific questions referencing the user's actual abnormal tests)"]
  }
}`;

function buildDeterministicFallbackAnalysis(testResults, summaryStats, deterministicUrgency, reason) {
  const abnormalTests = testResults.filter(
    (t) => t.severity === 'abnormal' || t.severity === 'borderline' || t.severity === 'critical'
  );
  const normalTests = testResults.filter((t) => t.severity === 'normal');

  const keyFindings = [];
  if (normalTests.length > 0) {
    keyFindings.push(`${normalTests.length} test(s) are within the reference range.`);
  }
  for (const t of abnormalTests) {
    keyFindings.push(
      `${t.testName}: ${t.measuredValue ?? t.rawValue} ${t.unit} (${t.status.replace(/_/g, ' ')})`
    );
  }
  if (summaryStats.uncertainCount > 0) {
    keyFindings.push(
      `${summaryStats.uncertainCount} test(s) could not be classified automatically due to missing value or reference range.`
    );
  }

  return {
    overallSummary: `Out of ${summaryStats.totalTests} extracted test(s), ${summaryStats.normalCount} are within range, ${summaryStats.borderlineCount} are borderline, and ${summaryStats.abnormalCount} are outside the reference range. ${reason ? `(${reason})` : ''}`.trim(),
    keyFindings,
    abnormalExplanations: abnormalTests.map((t) => ({
      testName: t.testName,
      measuredValue: String(t.measuredValue ?? t.rawValue ?? 'N/A'),
      unit: t.unit || '',
      referenceRange: t.referenceRange?.text || 'Not provided',
      status: t.status,
      whatItMeasures: `${t.testName} is a laboratory marker evaluated as part of your health panel.`,
      whyImportant: 'Clinicians review this marker alongside your symptoms and history to assess organ or metabolic status.',
      whyAbnormal: t.notes || 'The measured value falls outside the available reference range.',
      possibleExplanations: [
        'Physiological variation or temporary factors (hydration, fasting state, recent illness)',
        'Nutritional, metabolic, or clinical factors that warrant targeted follow-up',
      ],
      whatToUnderstand: 'A single out-of-range lab value is not a diagnosis on its own and should be interpreted in clinical context.',
    })),
    possibleConditions: [],
    symptoms: {
      commonSymptoms:
        abnormalTests.length > 0
          ? ['Symptoms depend on which marker is affected and how far it deviates from range (for example, fatigue with low blood counts)']
          : ['No out-of-range markers were detected that typically indicate active symptoms'],
      asymptomaticNote:
        'Many abnormal laboratory results do not cause noticeable symptoms early on.',
    },
    precautionsAndLifestyle: {
      dietary: ['Focus on whole, nutrient-dense foods tailored to your out-of-range markers rather than unprescribed supplements.'],
      hydration: ['Maintain normal daily water intake unless your doctor has advised fluid limits.'],
      physicalActivity: ['Continue moderate, regular physical activity appropriate for your current energy level.'],
      lifestyleModifications: ['Avoid starting or stopping medications or high-dose supplements without medical review.'],
      monitoring: ['Keep this report for side-by-side trend comparison on your next lab panel.'],
      whenToConsult: ['Seek prompt care if you develop dizziness, chest pain, severe shortness of breath, or rapid worsening of symptoms.'],
    },
    nextSteps: {
      urgencyLevel: deterministicUrgency,
      urgencyExplanation:
        deterministicUrgency === 'urgent'
          ? 'One or more values crossed a critical safety threshold requiring prompt medical evaluation.'
          : deterministicUrgency === 'prompt'
            ? 'Multiple values are outside the reference range; schedule a timely clinical review.'
            : 'Review these results at your next routine healthcare visit.',
      recommendations: [
        'Share the original laboratory report with your healthcare provider.',
        'Note any current symptoms, diet changes, or medications to discuss during your visit.',
      ],
      doctorQuestions: [
        'Which of these out-of-range values are clinically significant for me?',
        'Do I need confirmatory or follow-up tests?',
      ],
    },
    aiProvider: 'deterministic-fallback',
    aiGenerated: false,
    disclaimer: MEDICAL_DISCLAIMER,
  };
}

export async function generateReportAnalysis({
  testResults,
  summaryStats,
  deterministicUrgency,
  patientContext,
}) {
  const provider = getAIProvider();

  if (!provider.isConfigured()) {
    return buildDeterministicFallbackAnalysis(
      testResults,
      summaryStats,
      deterministicUrgency,
      'AI narrative requires GEMINI_API_KEY in backend/.env'
    );
  }

  // Only pass de-identified clinical context (age, sex, validated lab values)
  const payload = {
    patientContext: {
      age: patientContext?.age ?? null,
      sex: patientContext?.sex ?? 'prefer_not_to_say',
    },
    summaryStats,
    deterministicUrgency,
    testResults: testResults.map((t) => ({
      testName: t.testName,
      measuredValue: t.measuredValue ?? t.rawValue,
      unit: t.unit,
      referenceRange: t.referenceRange?.text || 'Not provided',
      referenceSource: t.referenceRange?.source || 'unavailable',
      status: t.status,
      severity: t.severity,
    })),
  };

  try {
    const aiResult = await provider.generateJson(
      ANALYSIS_SYSTEM_PROMPT,
      `Analyze these validated laboratory results and return the structured JSON explanation:\n${JSON.stringify(payload, null, 2)}`
    );

    // Enforce deterministic urgency level (never let LLM downgrade critical urgency)
    const urgencyOrder = { routine: 0, prompt: 1, urgent: 2 };
    const finalUrgency =
      (urgencyOrder[aiResult?.nextSteps?.urgencyLevel] ?? 0) > urgencyOrder[deterministicUrgency]
        ? aiResult.nextSteps.urgencyLevel
        : deterministicUrgency;

    return {
      ...aiResult,
      nextSteps: {
        ...aiResult.nextSteps,
        urgencyLevel: finalUrgency,
      },
      aiProvider: provider.name,
      aiGenerated: true,
      disclaimer: MEDICAL_DISCLAIMER,
    };
  } catch (err) {
    console.error('AI analysis failed, using deterministic fallback:', err.message);
    return buildDeterministicFallbackAnalysis(
      testResults,
      summaryStats,
      deterministicUrgency,
      'AI service temporarily unavailable; showing validated deterministic analysis'
    );
  }
}

/**
 * Classifies the user's chat question so the prompt guides response length,
 * focus, and structure without forcing every answer into the same template.
 */
function classifyQuestionIntent(message = '') {
  const q = message.trim().toLowerCase();

  if (/^(what is|what does|define|meaning of|kya hota|kya hai)\b/.test(q) && q.split(/\s+/).length <= 8) {
    return 'definition';
  }
  if (/(entire report|full report|whole report|is my report normal|summary|sabse important|compare|related)/i.test(q)) {
    return 'overview_or_relation';
  }
  if (/(symptom|feel|tired|fatigue|weak|dizz|chakkar|lakshan)/i.test(q)) {
    return 'symptoms';
  }
  if (/(eat|food|diet|khana|precaution|avoid|lifestyle|improve|badhane)/i.test(q)) {
    return 'diet_and_guidance';
  }
  return 'targeted_clinical';
}

/**
 * Builds a compact, prioritized report context so the model focuses on relevant
 * biomarkers without re-ingesting repetitive prose on every turn.
 */
function buildCompactReportContext(report) {
  const tests = report.testResults || [];
  const formatTest = (t) => ({
    test: t.testName,
    value: t.measuredValue ?? t.rawValue,
    unit: t.unit || '',
    ref: t.referenceRange?.text || 'Not provided',
    status: t.status,
  });

  const flagged = tests
    .filter((t) => t.severity !== 'normal' && t.severity !== 'uncertain')
    .map(formatTest);
  const normal = tests.filter((t) => t.severity === 'normal').map(formatTest);
  const uncertain = tests.filter((t) => t.severity === 'uncertain').map(formatTest);

  return {
    patient: {
      age: report.patientContext?.age ?? null,
      sex: report.patientContext?.sex ?? 'prefer_not_to_say',
    },
    counts: report.summaryStats || {},
    urgency: report.analysis?.nextSteps?.urgencyLevel || 'routine',
    flaggedResults: flagged,
    normalResults: normal,
    ...(uncertain.length > 0 ? { uncertainResults: uncertain } : {}),
  };
}

export async function generateChatReply({ report, history, userMessage, language = 'en' }) {
  const provider = getAIProvider();
  const isHindiRequested =
    language === 'hi' || /\b(hindi|hinglish|kya|kyu|kyun|mera|meri|mujhe|khana|batao)\b/i.test(userMessage);
  const langLabel = isHindiRequested
    ? 'simple, natural Hindi (or easy Hinglish if the user wrote in Hinglish), keeping exact lab numbers and units accurate'
    : 'clear, simple English';

  if (!provider.isConfigured()) {
    const abnormalList = (report.testResults || [])
      .filter((t) => t.severity !== 'normal' && t.severity !== 'uncertain')
      .map((t) => `${t.testName}: ${t.measuredValue ?? t.rawValue} ${t.unit} (${t.status.replace(/_/g, ' ')})`)
      .join('; ');

    return (
      `AI chat is currently in offline mode because GEMINI_API_KEY is not configured in backend/.env. ` +
      `Report summary (${report.summaryStats?.totalTests || 0} tests): ` +
      `${abnormalList ? `Flagged: ${abnormalList}.` : 'All classified tests are within reference range.'}`
    );
  }

  const intent = classifyQuestionIntent(userMessage);
  const intentGuidance = {
    definition:
      'INTENT: Basic definition. Answer in 2-4 concise sentences: define the marker, why it is measured, and mention the user’s value from the report if present (or state it is not in the report). Do NOT summarize other tests or add generic "consult a doctor" endings.',
    overview_or_relation:
      'INTENT: Report overview or biomarker relation. Give a concise, structured overview prioritizing flagged results and how related markers connect (e.g., Hemoglobin+MCV+Ferritin, Glucose+HbA1c, or Lipid panel). Do not pad with generic filler.',
    symptoms:
      'INTENT: Symptoms. Focus directly on symptoms linked to the relevant abnormal marker(s) in the report, note that symptoms vary and may be absent, and avoid repeating the entire report summary.',
    diet_and_guidance:
      'INTENT: Diet & practical guidance. Give specific, evidence-based food pairings and reasons tied to the report (e.g., iron-rich foods + Vitamin C and avoiding tea/coffee with iron meals; soluble fiber for high LDL). Skip generic advice like "eat healthy" or "drink water".',
    targeted_clinical:
      'INTENT: Specific clinical question. Answer the exact question in the first sentence using the user’s actual lab values and reference ranges, connect related markers in the report, and mention what additional info or tests could clarify the cause.',
  }[intent];

  const compactContext = buildCompactReportContext(report);

  const systemInstruction = `You are eSaral, a precise, context-aware medical report assistant.
Respond in ${langLabel}.

${intentGuidance}

RESPONSE QUALITY & ANTI-REPETITION RULES:
1. Answer the user's exact question in the very first sentence.
2. Length: 2-4 sentences for simple questions; 4-7 sentences for explanatory questions; short bullets only when comparing multiple tests or listing specific foods/steps.
3. NEVER repeat information already explained in earlier turns of this conversation. Build only on what is new. Resolve pronouns ("it", "this result", "that test") from recent chat history.
4. NEVER repeat the full report summary, generic introductions, or boilerplate disclaimers.
5. NEVER end basic informational questions with "Please consult a doctor." Only recommend medical evaluation when clinically relevant to abnormal/critical findings, and specify WHICH results to discuss and WHY (or what follow-up tests a clinician might consider).
6. Use ONLY the validated report data below. NEVER invent values, units, or reference ranges. If a test or comparison (like a previous report) is not in the context, state clearly that it is not available in this report.
7. Frame condition patterns strictly as possible associations, never confirmed diagnoses. Never prescribe drugs or dosages.

VALIDATED REPORT CONTEXT:
${JSON.stringify(compactContext)}`;

  return provider.generateText(systemInstruction, history, userMessage);
}

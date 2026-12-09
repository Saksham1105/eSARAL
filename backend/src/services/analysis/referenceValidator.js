import { normalizeTestName } from './labParser.js';

/**
 * Fallback reference ranges ONLY used when the laboratory report itself
 * did not provide a reference range. Clearly tagged as `standard_reference`
 * and never presented as universal across all laboratories.
 */
function getStandardReference(normalizedName, patientContext = {}) {
  const sex = patientContext.sex || 'prefer_not_to_say';
  const isMale = sex === 'male';
  const isFemale = sex === 'female';

  const catalog = {
    hemoglobin: isMale
      ? { low: 13.5, high: 17.5, unit: 'g/dL' }
      : isFemale
        ? { low: 12.0, high: 15.5, unit: 'g/dL' }
        : { low: 12.0, high: 17.5, unit: 'g/dL' },
    wbc: { low: 4000, high: 11000, unit: 'cells/µL' },
    platelets: { low: 150000, high: 450000, unit: '/µL' },
    fasting_glucose: { low: 70, high: 99, unit: 'mg/dL' },
    random_glucose: { low: 70, high: 140, unit: 'mg/dL' },
    hba1c: { low: 4.0, high: 5.6, unit: '%' },
    total_cholesterol: { low: null, high: 200, unit: 'mg/dL' },
    ldl_cholesterol: { low: null, high: 100, unit: 'mg/dL' },
    hdl_cholesterol: isMale
      ? { low: 40, high: null, unit: 'mg/dL' }
      : { low: 50, high: null, unit: 'mg/dL' },
    triglycerides: { low: null, high: 150, unit: 'mg/dL' },
    tsh: { low: 0.4, high: 4.2, unit: 'µIU/mL' },
    vitamin_d: { low: 30, high: 100, unit: 'ng/mL' },
    vitamin_b12: { low: 200, high: 900, unit: 'pg/mL' },
    creatinine: isMale
      ? { low: 0.7, high: 1.3, unit: 'mg/dL' }
      : { low: 0.6, high: 1.1, unit: 'mg/dL' },
    sodium: { low: 135, high: 145, unit: 'mEq/L' },
    potassium: { low: 3.5, high: 5.1, unit: 'mEq/L' },
    calcium: { low: 8.5, high: 10.5, unit: 'mg/dL' },
  };

  const entry = catalog[normalizedName];
  if (!entry) return null;

  const text =
    entry.low !== null && entry.high !== null
      ? `${entry.low} - ${entry.high}`
      : entry.high !== null
        ? `< ${entry.high}`
        : `> ${entry.low}`;

  return {
    low: entry.low,
    high: entry.high,
    text,
    source: 'standard_reference',
  };
}

/**
 * Critical value thresholds that warrant urgent medical evaluation.
 */
const CRITICAL_THRESHOLDS = {
  hemoglobin: { criticalLow: 7.0, criticalHigh: 20.0 },
  potassium: { criticalLow: 2.5, criticalHigh: 6.2 },
  sodium: { criticalLow: 120, criticalHigh: 158 },
  fasting_glucose: { criticalLow: 50, criticalHigh: 400 },
  random_glucose: { criticalLow: 50, criticalHigh: 450 },
  platelets: { criticalLow: 50000, criticalHigh: 1000000 },
  wbc: { criticalLow: 1500, criticalHigh: 30000 },
  calcium: { criticalLow: 6.5, criticalHigh: 13.0 },
};

/**
 * Deterministically classifies a single test result against its reference range.
 * Never allows the LLM alone to decide normal vs abnormal status.
 */
export function evaluateTestResult(test, patientContext = {}) {
  const normalizedName = test.normalizedName || normalizeTestName(test.testName);
  const measuredValue =
    typeof test.measuredValue === 'number' && !Number.isNaN(test.measuredValue)
      ? test.measuredValue
      : null;

  let ref = test.referenceRange;
  const hasLabRange =
    ref && (typeof ref.low === 'number' || typeof ref.high === 'number');

  if (!hasLabRange) {
    const standardRef = getStandardReference(normalizedName, patientContext);
    ref = standardRef || {
      low: null,
      high: null,
      text: ref?.text || 'Not provided',
      source: 'unavailable',
    };
  } else {
    ref = {
      low: typeof ref.low === 'number' ? ref.low : null,
      high: typeof ref.high === 'number' ? ref.high : null,
      text:
        ref.text ||
        (ref.low !== null && ref.high !== null
          ? `${ref.low} - ${ref.high}`
          : ref.high !== null
            ? `< ${ref.high}`
            : `> ${ref.low}`),
      source: ref.source || 'lab_report',
    };
  }

  if (measuredValue === null || (ref.low === null && ref.high === null)) {
    return {
      ...test,
      normalizedName,
      measuredValue,
      referenceRange: ref,
      status: 'uncertain',
      severity: 'uncertain',
      notes:
        measuredValue === null
          ? 'Measured value could not be reliably extracted.'
          : 'No numeric reference range available to classify this result.',
    };
  }

  // Check critical thresholds first
  const crit = CRITICAL_THRESHOLDS[normalizedName];
  if (crit) {
    if (crit.criticalLow !== undefined && measuredValue <= crit.criticalLow) {
      return {
        ...test,
        normalizedName,
        measuredValue,
        referenceRange: ref,
        status: 'critical_low',
        severity: 'critical',
        notes: 'Significantly below critical safety threshold. Prompt medical evaluation recommended.',
      };
    }
    if (crit.criticalHigh !== undefined && measuredValue >= crit.criticalHigh) {
      return {
        ...test,
        normalizedName,
        measuredValue,
        referenceRange: ref,
        status: 'critical_high',
        severity: 'critical',
        notes: 'Significantly above critical safety threshold. Prompt medical evaluation recommended.',
      };
    }
  }

  // Check lower bound
  if (ref.low !== null && measuredValue < ref.low) {
    const span = ref.high !== null ? Math.max(ref.high - ref.low, ref.low * 0.2) : ref.low * 0.2;
    const isBorderline = ref.low - measuredValue <= span * 0.15;
    return {
      ...test,
      normalizedName,
      measuredValue,
      referenceRange: ref,
      status: isBorderline ? 'borderline_low' : 'low',
      severity: isBorderline ? 'borderline' : 'abnormal',
      notes: isBorderline ? 'Slightly below reference range.' : 'Below reference range.',
    };
  }

  // Check upper bound
  if (ref.high !== null && measuredValue > ref.high) {
    const span = ref.low !== null ? Math.max(ref.high - ref.low, ref.high * 0.2) : ref.high * 0.2;
    const isBorderline = measuredValue - ref.high <= span * 0.15;
    return {
      ...test,
      normalizedName,
      measuredValue,
      referenceRange: ref,
      status: isBorderline ? 'borderline_high' : 'high',
      severity: isBorderline ? 'borderline' : 'abnormal',
      notes: isBorderline ? 'Slightly above reference range.' : 'Above reference range.',
    };
  }

  return {
    ...test,
    normalizedName,
    measuredValue,
    referenceRange: ref,
    status: 'normal',
    severity: 'normal',
    notes: 'Within reference range.',
  };
}

/**
 * Evaluates all extracted tests and computes deterministic summary stats & urgency.
 */
export function validateAndClassifyTests(rawTests = [], patientContext = {}) {
  const evaluatedTests = rawTests.map((t) => evaluateTestResult(t, patientContext));

  let normalCount = 0;
  let borderlineCount = 0;
  let abnormalCount = 0;
  let uncertainCount = 0;
  let hasCritical = false;

  for (const t of evaluatedTests) {
    if (t.severity === 'normal') normalCount += 1;
    else if (t.severity === 'borderline') borderlineCount += 1;
    else if (t.severity === 'critical') {
      abnormalCount += 1;
      hasCritical = true;
    } else if (t.severity === 'abnormal') abnormalCount += 1;
    else uncertainCount += 1;
  }

  let urgencyLevel = 'routine';
  if (hasCritical) urgencyLevel = 'urgent';
  else if (abnormalCount >= 2) urgencyLevel = 'prompt';

  return {
    testResults: evaluatedTests,
    summaryStats: {
      totalTests: evaluatedTests.length,
      normalCount,
      borderlineCount,
      abnormalCount,
      uncertainCount,
    },
    deterministicUrgency: urgencyLevel,
  };
}

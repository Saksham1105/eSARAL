/**
 * Canonical test name normalization map for reliable cross-report comparison
 * and deterministic reference-range lookup.
 */
const CANONICAL_ALIASES = [
  { canonical: 'hemoglobin', patterns: [/^hb$/i, /ha?emoglobin/i] },
  { canonical: 'wbc', patterns: [/wbc/i, /white\s*blood\s*cell/i, /total\s*leuk?ocyte/i, /^tlc$/i] },
  { canonical: 'rbc', patterns: [/^rbc$/i, /red\s*blood\s*cell/i] },
  { canonical: 'platelets', patterns: [/platelet/i, /^plt$/i] },
  { canonical: 'hematocrit', patterns: [/h(a)?ematocrit/i, /^pcv$/i, /^hct$/i] },
  { canonical: 'mcv', patterns: [/^mcv$/i] },
  { canonical: 'mch', patterns: [/^mch$/i] },
  { canonical: 'mchc', patterns: [/^mchc$/i] },
  { canonical: 'fasting_glucose', patterns: [/fasting.*glucose/i, /glucose.*fasting/i, /^fbs$/i] },
  { canonical: 'random_glucose', patterns: [/random.*glucose/i, /^rbs$/i, /^blood\s*sugar/i] },
  { canonical: 'hba1c', patterns: [/hba1c/i, /glycated\s*h(a)?emoglobin/i, /a1c/i] },
  { canonical: 'total_cholesterol', patterns: [/total\s*cholesterol/i, /^cholesterol$/i] },
  { canonical: 'ldl_cholesterol', patterns: [/ldl/i] },
  { canonical: 'hdl_cholesterol', patterns: [/hdl/i] },
  { canonical: 'triglycerides', patterns: [/triglyceride/i] },
  { canonical: 'tsh', patterns: [/^tsh$/i, /thyroid\s*stimulating/i] },
  { canonical: 't3', patterns: [/^t3$/i, /triiodothyronine/i] },
  { canonical: 't4', patterns: [/^t4$/i, /thyroxine/i] },
  { canonical: 'vitamin_d', patterns: [/vitamin\s*d/i, /25-?oh/i] },
  { canonical: 'vitamin_b12', patterns: [/vitamin\s*b12/i, /b-?12/i, /cobalamin/i] },
  { canonical: 'creatinine', patterns: [/creatinine/i] },
  { canonical: 'bun', patterns: [/^bun$/i, /blood\s*urea\s*nitrogen/i, /^urea$/i] },
  { canonical: 'uric_acid', patterns: [/uric\s*acid/i] },
  { canonical: 'alt', patterns: [/^alt$/i, /^sgpt$/i, /alanine\s*aminotransferase/i] },
  { canonical: 'ast', patterns: [/^ast$/i, /^sgot$/i, /aspartate\s*aminotransferase/i] },
  { canonical: 'bilirubin_total', patterns: [/total\s*bilirubin/i, /bilirubin.*total/i] },
  { canonical: 'sodium', patterns: [/^sodium$/i, /^na\+?$/i] },
  { canonical: 'potassium', patterns: [/^potassium$/i, /^k\+?$/i] },
  { canonical: 'calcium', patterns: [/^calcium$/i, /^ca$/i] },
  { canonical: 'iron', patterns: [/serum\s*iron/i, /^iron$/i] },
  { canonical: 'ferritin', patterns: [/ferritin/i] },
  { canonical: 'crp', patterns: [/^crp$/i, /c-?reactive\s*protein/i] },
  { canonical: 'esr', patterns: [/^esr$/i, /erythrocyte\s*sedimentation/i] },
];

const IGNORE_LINE_PATTERNS = [
  /^(patient|name|age|sex|gender|date|lab|report|doctor|dr\.|ref\s*by|sample|collected|received|page|address|phone|email|printed|reg\s*no|uhid|mrn|id\s*:)/i,
  /^(test\s*name|parameter|investigation|result|value|unit|reference|biological\s*ref)/i,
  /(lab\s*report|laboratory\s*report|diagnostic\s*center|pathology\s*lab|hospital|clinic|department\s*of)/i,
  /^[-=_*.\s]{3,}$/,
];

export function normalizeTestName(name) {
  const cleaned = (name || '').trim();
  for (const entry of CANONICAL_ALIASES) {
    if (entry.patterns.some((p) => p.test(cleaned))) {
      return entry.canonical;
    }
  }
  return cleaned
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

function parseReferenceRange(rangeText) {
  if (!rangeText) {
    return { low: null, high: null, text: '', source: 'unavailable' };
  }

  const cleaned = rangeText.replace(/[()[\]]/g, '').replace(/ref\s*:?/i, '').trim();

  // Pattern: 13.0 - 17.0 or 13.0 to 17.0 or 13.0–17.0
  const bandMatch = cleaned.match(/(-?\d+(?:\.\d+)?)\s*(?:-|–|—|to)\s*(-?\d+(?:\.\d+)?)/i);
  if (bandMatch) {
    const low = parseFloat(bandMatch[1]);
    const high = parseFloat(bandMatch[2]);
    if (!Number.isNaN(low) && !Number.isNaN(high) && low <= high) {
      return { low, high, text: `${low} - ${high}`, source: 'lab_report' };
    }
  }

  // Pattern: < 200 or <= 200
  const upperMatch = cleaned.match(/^(?:<|<=|up\s*to)\s*(-?\d+(?:\.\d+)?)/i);
  if (upperMatch) {
    const high = parseFloat(upperMatch[1]);
    if (!Number.isNaN(high)) {
      return { low: null, high, text: `< ${high}`, source: 'lab_report' };
    }
  }

  // Pattern: > 40 or >= 40
  const lowerMatch = cleaned.match(/^(?:>|>=)\s*(-?\d+(?:\.\d+)?)/i);
  if (lowerMatch) {
    const low = parseFloat(lowerMatch[1]);
    if (!Number.isNaN(low)) {
      return { low, high: null, text: `> ${low}`, source: 'lab_report' };
    }
  }

  return { low: null, high: null, text: cleaned, source: 'unavailable' };
}

/**
 * Parses raw OCR or PDF text into candidate structured lab test entries.
 * Never fabricates missing numeric values.
 */
export function parseLabReportText(rawText) {
  if (!rawText || typeof rawText !== 'string') return [];

  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length >= 4);

  const results = [];
  const seenNames = new Set();

  for (const line of lines) {
    if (IGNORE_LINE_PATTERNS.some((p) => p.test(line))) {
      continue;
    }

    // Normalize pipe/tab separators into double-spaces for uniform parsing
    const normalizedLine = line.replace(/\s*\|\s*/g, '  ').replace(/\t+/g, '  ');

    // Match: <Test Name> <separator or colon> <numeric value> <optional unit> <optional ref range>
    const match = normalizedLine.match(
      /^([A-Za-z][A-Za-z0-9\s\-()/.,]{1,55}?)\s*(?::|\s{2,}|\s+(?=\d))\s*(-?\d+(?:,\d{3})*(?:\.\d+)?)\s*([A-Za-z%/µu0-9^.*\-]+(?:\s*\/\s*[A-Za-z0-9^]+)?)?(?:\s+(.*))?$/
    );

    if (!match) continue;

    const rawTestName = match[1].replace(/[:\-]+$/, '').trim();
    if (rawTestName.length < 2 || /^\d+$/.test(rawTestName)) continue;

    const numericStr = match[2].replace(/,/g, '');
    const measuredValue = parseFloat(numericStr);
    if (Number.isNaN(measuredValue)) continue;

    // Avoid mistaking dates/years/ages in stray lines for lab tests
    if (/^(19|20)\d{2}$/.test(numericStr) && !match[3] && !match[4]) continue;

    let unit = (match[3] || '').trim();
    let remainder = (match[4] || '').trim();

    // If unit actually looks like part of a range (e.g., "13.0-17.0" or "Ref:"), shift it to remainder
    if (unit && (/^\d/.test(unit) || /^(ref|normal|range|<|>)/i.test(unit))) {
      remainder = `${unit} ${remainder}`.trim();
      unit = '';
    }

    const referenceRange = parseReferenceRange(remainder);
    const normalizedName = normalizeTestName(rawTestName);

    if (seenNames.has(normalizedName)) continue;
    seenNames.add(normalizedName);

    results.push({
      testName: rawTestName,
      normalizedName,
      measuredValue,
      rawValue: match[2],
      unit,
      referenceRange,
      confidence: referenceRange.source === 'lab_report' ? 'high' : 'medium',
    });
  }

  return results;
}

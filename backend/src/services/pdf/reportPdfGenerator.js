import PDFDocument from 'pdfkit';

function addSectionTitle(doc, title) {
  doc.moveDown(0.8);
  doc
    .fontSize(13)
    .fillColor('#0F766E')
    .font('Helvetica-Bold')
    .text(title);
  doc
    .moveTo(doc.x, doc.y + 2)
    .lineTo(545, doc.y + 2)
    .strokeColor('#CCFBF1')
    .lineWidth(1)
    .stroke();
  doc.moveDown(0.4);
  doc.font('Helvetica').fontSize(10).fillColor('#1E293B');
}

function addBulletList(doc, items = []) {
  if (!items || items.length === 0) return;
  for (const item of items) {
    doc.text(`• ${item}`, { indent: 10, lineGap: 2 });
  }
}

export function generateReportPdfBuffer(report, user) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    const chunks = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header
    doc
      .fontSize(20)
      .fillColor('#0F766E')
      .font('Helvetica-Bold')
      .text('eSaral Medical Report Analysis');
    doc
      .fontSize(9)
      .fillColor('#64748B')
      .font('Helvetica')
      .text(
        `Generated: ${new Date().toLocaleDateString()} | Source File: ${report.originalFileName} | Patient: ${user?.name || 'Patient'}`
      );
    doc.moveDown(0.5);

    // Overall Summary
    addSectionTitle(doc, '1. Overall Report Summary');
    doc.text(report.analysis?.overallSummary || 'No summary available.', { lineGap: 3 });
    if (report.analysis?.keyFindings?.length) {
      doc.moveDown(0.3);
      addBulletList(doc, report.analysis.keyFindings);
    }

    // Test Results Table
    addSectionTitle(doc, '2. Extracted Laboratory Test Results');
    const tests = report.testResults || [];
    if (tests.length === 0) {
      doc.text('No structured test results were extracted.');
    } else {
      for (const t of tests) {
        const val = `${t.measuredValue ?? t.rawValue ?? 'N/A'} ${t.unit || ''}`.trim();
        const ref = t.referenceRange?.text || 'Not provided';
        const status = (t.status || 'uncertain').replace(/_/g, ' ').toUpperCase();
        const statusColor =
          t.severity === 'normal'
            ? '#15803D'
            : t.severity === 'borderline'
              ? '#C2410C'
              : t.severity === 'abnormal' || t.severity === 'critical'
                ? '#B91C1C'
                : '#475569';

        doc
          .font('Helvetica-Bold')
          .fillColor('#0F172A')
          .text(`${t.testName}`, { continued: true })
          .font('Helvetica')
          .fillColor('#334155')
          .text(` — Value: ${val} | Ref: ${ref} | `, { continued: true })
          .font('Helvetica-Bold')
          .fillColor(statusColor)
          .text(status);
        doc.fillColor('#1E293B').font('Helvetica');
      }
    }

    // Abnormal Explanations
    if (report.analysis?.abnormalExplanations?.length) {
      addSectionTitle(doc, '3. Abnormal Test Explanations');
      for (const exp of report.analysis.abnormalExplanations) {
        doc
          .font('Helvetica-Bold')
          .text(`${exp.testName} (${exp.measuredValue} ${exp.unit || ''}) — ${exp.status}`);
        doc.font('Helvetica');
        if (exp.whatItMeasures) doc.text(`What it measures: ${exp.whatItMeasures}`, { indent: 8 });
        if (exp.whyAbnormal) doc.text(`Why out of range: ${exp.whyAbnormal}`, { indent: 8 });
        if (exp.whatToUnderstand) doc.text(`Key takeaway: ${exp.whatToUnderstand}`, { indent: 8 });
        doc.moveDown(0.3);
      }
    }

    // Possible Health Conditions
    if (report.analysis?.possibleConditions?.length) {
      addSectionTitle(doc, '4. Possible Health Condition Associations (Not a Diagnosis)');
      for (const cond of report.analysis.possibleConditions) {
        doc.font('Helvetica-Bold').text(cond.conditionName);
        doc.font('Helvetica');
        if (cond.associationReason) doc.text(cond.associationReason, { indent: 8 });
        if (cond.supportingTests?.length) {
          doc.text(`Supporting tests: ${cond.supportingTests.join(', ')}`, { indent: 8 });
        }
        doc.moveDown(0.3);
      }
    }

    // Symptoms & Precautions
    addSectionTitle(doc, '5. Symptoms & Lifestyle Precautions');
    if (report.analysis?.symptoms?.commonSymptoms?.length) {
      doc.font('Helvetica-Bold').text('Commonly Associated Symptoms:');
      doc.font('Helvetica');
      addBulletList(doc, report.analysis.symptoms.commonSymptoms);
    }
    if (report.analysis?.symptoms?.asymptomaticNote) {
      doc.moveDown(0.2);
      doc.font('Helvetica-Oblique').text(report.analysis.symptoms.asymptomaticNote);
      doc.font('Helvetica');
    }

    const precautions = report.analysis?.precautionsAndLifestyle || {};
    const allPrecautions = [
      ...(precautions.dietary || []),
      ...(precautions.hydration || []),
      ...(precautions.physicalActivity || []),
      ...(precautions.lifestyleModifications || []),
      ...(precautions.monitoring || []),
    ];
    if (allPrecautions.length) {
      doc.moveDown(0.3);
      doc.font('Helvetica-Bold').text('General Precautions & Lifestyle Guidance:');
      doc.font('Helvetica');
      addBulletList(doc, allPrecautions);
    }

    // Next Steps
    addSectionTitle(doc, '6. Recommended Next Steps');
    const nextSteps = report.analysis?.nextSteps || {};
    doc
      .font('Helvetica-Bold')
      .text(`Urgency Level: ${(nextSteps.urgencyLevel || 'routine').toUpperCase()}`);
    doc.font('Helvetica');
    if (nextSteps.urgencyExplanation) doc.text(nextSteps.urgencyExplanation);
    addBulletList(doc, nextSteps.recommendations);
    if (nextSteps.doctorQuestions?.length) {
      doc.moveDown(0.3);
      doc.font('Helvetica-Bold').text('Questions to Ask Your Doctor:');
      doc.font('Helvetica');
      addBulletList(doc, nextSteps.doctorQuestions);
    }

    // Disclaimer
    doc.moveDown(1);
    doc
      .fontSize(8.5)
      .fillColor('#64748B')
      .font('Helvetica-Oblique')
      .text(
        `MEDICAL DISCLAIMER: ${report.analysis?.disclaimer || 'eSaral is an educational health-information assistant and does not replace professional medical advice.'}`
      );

    doc.end();
  });
}

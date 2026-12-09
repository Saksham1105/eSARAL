import path from 'path';
import mongoose from 'mongoose';
import { MedicalReport } from '../models/MedicalReport.js';
import { Chat } from '../models/Chat.js';
import { cleanupTempFile, validateUploadedFileSignature } from '../middleware/uploadMiddleware.js';
import { extractTextFromPdf } from '../services/pdf/pdfExtractor.js';
import { extractTextFromImage } from '../services/ocr/ocrService.js';
import { parseLabReportText } from '../services/analysis/labParser.js';
import { validateAndClassifyTests } from '../services/analysis/referenceValidator.js';
import { generateReportAnalysis } from '../services/ai/analysisAiService.js';
import { generateReportPdfBuffer } from '../services/pdf/reportPdfGenerator.js';
import { confirmTestsSchema } from '../validators/schemas.js';

export async function uploadAndAnalyzeReport(req, res, next) {
  const filePath = req.file?.path;
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please upload a PDF, PNG, or JPG medical report.' });
    }

    const ext = path.extname(req.file.originalname).toLowerCase().replace('.', '');
    if (!validateUploadedFileSignature(filePath, ext)) {
      return res.status(400).json({
        message: 'File content does not match its declared PDF, PNG, or JPG format.',
      });
    }

    if (req.body.privacyConsentAccepted === 'true' && !req.user.privacyConsentAccepted) {
      req.user.privacyConsentAccepted = true;
      req.user.privacyConsentAt = new Date();
      await req.user.save();
    }

    const ageInput = req.body.age ? Number(req.body.age) : req.user.age;
    const sexInput = req.body.sex || req.user.sex || 'prefer_not_to_say';
    const consentToAiProcessing = req.body.consentToAiProcessing !== 'false';

    const patientContext = {
      age: Number.isFinite(ageInput) ? ageInput : null,
      sex: sexInput,
      consentToAiProcessing,
    };

    let extractedText = '';
    let ocrConfidence = null;
    let isLowConfidence = false;

    if (ext === 'pdf') {
      const pdfResult = await extractTextFromPdf(filePath);
      extractedText = pdfResult.text;
      if (!pdfResult.hasSelectableText) {
        isLowConfidence = true;
      }
    } else {
      const ocrResult = await extractTextFromImage(filePath);
      extractedText = ocrResult.text;
      ocrConfidence = ocrResult.confidence;
      isLowConfidence = ocrResult.isLowConfidence;
    }

    const parsedTests = parseLabReportText(extractedText);
    const needsConfirmation = isLowConfidence || parsedTests.length === 0;

    if (needsConfirmation) {
      const draftValidation = validateAndClassifyTests(parsedTests, patientContext);
      const report = await MedicalReport.create({
        userId: req.user._id,
        originalFileName: req.file.originalname,
        fileType: ext,
        fileSize: req.file.size,
        patientContext,
        extractedText,
        ocrConfidence,
        requiresManualConfirmation: true,
        processingStatus: 'needs_confirmation',
        testResults: draftValidation.testResults,
        summaryStats: draftValidation.summaryStats,
      });

      return res.status(201).json({
        report,
        requiresManualConfirmation: true,
        message:
          parsedTests.length === 0
            ? 'Could not automatically extract structured lab values. Please review and add/confirm your test values.'
            : 'OCR confidence is low. Please verify the extracted values before running full analysis.',
      });
    }

    const { testResults, summaryStats, deterministicUrgency } = validateAndClassifyTests(
      parsedTests,
      patientContext
    );

    const analysis = await generateReportAnalysis({
      testResults,
      summaryStats,
      deterministicUrgency,
      patientContext,
    });

    const report = await MedicalReport.create({
      userId: req.user._id,
      originalFileName: req.file.originalname,
      fileType: ext,
      fileSize: req.file.size,
      patientContext,
      extractedText,
      ocrConfidence,
      requiresManualConfirmation: false,
      processingStatus: 'completed',
      testResults,
      summaryStats,
      analysis,
    });

    res.status(201).json({ report, requiresManualConfirmation: false });
  } catch (err) {
    next(err);
  } finally {
    cleanupTempFile(filePath);
  }
}

export async function confirmAndAnalyzeReport(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid report ID.' });
    }

    const report = await MedicalReport.findOne({ _id: id, userId: req.user._id });
    if (!report) {
      return res.status(404).json({ message: 'Report not found.' });
    }

    const parsed = confirmTestsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: parsed.error.errors[0]?.message || 'Invalid test confirmation payload.',
      });
    }

    const patientContext = {
      age: parsed.data.age ?? report.patientContext?.age ?? req.user.age,
      sex: parsed.data.sex || report.patientContext?.sex || req.user.sex,
      consentToAiProcessing: report.patientContext?.consentToAiProcessing ?? true,
    };

    const { testResults, summaryStats, deterministicUrgency } = validateAndClassifyTests(
      parsed.data.testResults,
      patientContext
    );

    const analysis = await generateReportAnalysis({
      testResults,
      summaryStats,
      deterministicUrgency,
      patientContext,
    });

    report.patientContext = patientContext;
    report.testResults = testResults;
    report.summaryStats = summaryStats;
    report.analysis = analysis;
    report.requiresManualConfirmation = false;
    report.processingStatus = 'completed';

    await report.save();
    res.json({ report });
  } catch (err) {
    next(err);
  }
}

export async function getDashboardStats(req, res, next) {
  try {
    const reports = await MedicalReport.find({ userId: req.user._id })
      .sort({ uploadedAt: -1 })
      .select('-extractedText');

    const completedReports = reports.filter((r) => r.processingStatus === 'completed');
    let normalTestCount = 0;
    let abnormalTestCount = 0;

    for (const r of completedReports) {
      normalTestCount += r.summaryStats?.normalCount || 0;
      abnormalTestCount +=
        (r.summaryStats?.abnormalCount || 0) + (r.summaryStats?.borderlineCount || 0);
    }

    const recentReports = reports.slice(0, 5);
    const latestCompleted = completedReports[0] || null;
    const healthInsights = latestCompleted?.analysis?.keyFindings?.slice(0, 4) || [];

    res.json({
      stats: {
        totalReports: reports.length,
        completedReports: completedReports.length,
        normalTestCount,
        abnormalTestCount,
      },
      recentReports,
      healthInsights,
    });
  } catch (err) {
    next(err);
  }
}

export async function listReports(req, res, next) {
  try {
    const reports = await MedicalReport.find({ userId: req.user._id })
      .sort({ uploadedAt: -1 })
      .select('-extractedText');
    res.json({ reports });
  } catch (err) {
    next(err);
  }
}

export async function getReportById(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid report ID.' });
    }

    const report = await MedicalReport.findOne({ _id: id, userId: req.user._id });
    if (!report) {
      return res.status(404).json({ message: 'Report not found.' });
    }

    res.json({ report });
  } catch (err) {
    next(err);
  }
}

export async function compareReports(req, res, next) {
  try {
    const rawIds = String(req.query.reportIds || '')
      .split(',')
      .map((s) => s.trim())
      .filter((s) => mongoose.Types.ObjectId.isValid(s));

    if (rawIds.length < 2) {
      return res.status(400).json({
        message: 'Please select at least 2 valid reports to compare.',
      });
    }

    const reports = await MedicalReport.find({
      _id: { $in: rawIds },
      userId: req.user._id,
    }).sort({ uploadedAt: 1 });

    if (reports.length < 2) {
      return res.status(404).json({ message: 'Could not find at least 2 matching reports.' });
    }

    const testMap = new Map();
    for (const report of reports) {
      const label = new Date(report.uploadedAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });

      for (const t of report.testResults || []) {
        const key = t.normalizedName || t.testName.toLowerCase();
        if (!testMap.has(key)) {
          testMap.set(key, {
            normalizedName: key,
            testName: t.testName,
            unit: t.unit || '',
            referenceRange: t.referenceRange?.text || '',
            points: [],
          });
        }
        testMap.get(key).points.push({
          reportId: report._id,
          date: report.uploadedAt,
          label,
          fileName: report.originalFileName,
          value: t.measuredValue,
          status: t.status,
          severity: t.severity,
        });
      }
    }

    const comparisons = Array.from(testMap.values()).map((entry) => {
      const numericPoints = entry.points.filter((p) => typeof p.value === 'number');
      let delta = null;
      if (numericPoints.length >= 2) {
        const first = numericPoints[0].value;
        const last = numericPoints[numericPoints.length - 1].value;
        delta = Number((last - first).toFixed(2));
      }
      return { ...entry, delta };
    });

    res.json({
      reports: reports.map((r) => ({
        _id: r._id,
        originalFileName: r.originalFileName,
        uploadedAt: r.uploadedAt,
        summaryStats: r.summaryStats,
      })),
      comparisons,
    });
  } catch (err) {
    next(err);
  }
}

export async function downloadReportPdf(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid report ID.' });
    }

    const report = await MedicalReport.findOne({ _id: id, userId: req.user._id });
    if (!report) {
      return res.status(404).json({ message: 'Report not found.' });
    }

    const pdfBuffer = await generateReportPdfBuffer(report, req.user);
    const safeName = report.originalFileName.replace(/[^a-zA-Z0-9._-]/g, '_');

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="eSaral-Analysis-${safeName}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
}

export async function deleteReport(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid report ID.' });
    }

    const report = await MedicalReport.findOneAndDelete({ _id: id, userId: req.user._id });
    if (!report) {
      return res.status(404).json({ message: 'Report not found.' });
    }

    await Chat.deleteMany({ reportId: report._id, userId: req.user._id });
    res.json({ message: 'Report and associated chat history deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

export async function deleteReportAnalysis(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid report ID.' });
    }

    const report = await MedicalReport.findOne({ _id: id, userId: req.user._id });
    if (!report) {
      return res.status(404).json({ message: 'Report not found.' });
    }

    report.analysis = {
      overallSummary: '',
      keyFindings: [],
      abnormalExplanations: [],
      possibleConditions: [],
      symptoms: { commonSymptoms: [], asymptomaticNote: '' },
      precautionsAndLifestyle: {
        dietary: [],
        hydration: [],
        physicalActivity: [],
        lifestyleModifications: [],
        monitoring: [],
        whenToConsult: [],
      },
      nextSteps: {
        urgencyLevel: 'routine',
        urgencyExplanation: '',
        recommendations: [],
        doctorQuestions: [],
      },
      aiProvider: 'cleared',
      aiGenerated: false,
    };
    await report.save();

    res.json({ message: 'Report analysis cleared successfully.', report });
  } catch (err) {
    next(err);
  }
}

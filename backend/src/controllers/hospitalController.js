import path from 'path';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { Hospital } from '../models/Hospital.js';
import { PatientProfile } from '../models/PatientProfile.js';
import { ConsentRecord } from '../models/ConsentRecord.js';
import { MedicalReport } from '../models/MedicalReport.js';
import { Chat } from '../models/Chat.js';
import { AuditLog } from '../models/AuditLog.js';
import {
  cleanupTempFile,
  validateUploadedFileSignature,
} from '../middleware/uploadMiddleware.js';
import { extractTextFromPdf } from '../services/pdf/pdfExtractor.js';
import { extractTextFromImage } from '../services/ocr/ocrService.js';
import { parseLabReportText } from '../services/analysis/labParser.js';
import { validateAndClassifyTests } from '../services/analysis/referenceValidator.js';
import { generateReportAnalysis, generateChatReply } from '../services/ai/analysisAiService.js';
import { generateReportPdfBuffer } from '../services/pdf/reportPdfGenerator.js';
import {
  createPatientSchema,
  hospitalProfileUpdateSchema,
  confirmTestsSchema,
  chatMessageSchema,
} from '../validators/schemas.js';
import { recordAudit } from '../utils/audit.js';

async function getActiveConsent(hospitalId, patientProfileId) {
  return ConsentRecord.findOne({ hospitalId, patientProfileId });
}

export async function getHospitalOverview(req, res, next) {
  try {
    const hospitalId = req.hospital._id;
    const [totalPatients, grantedConsents, recentActivity] = await Promise.all([
      PatientProfile.countDocuments({ hospitalId }),
      ConsentRecord.find({ hospitalId, status: 'GRANTED' }).select('patientProfileId'),
      AuditLog.find({ actorId: req.user._id }).sort({ createdAt: -1 }).limit(12),
    ]);

    const allowedPatientIds = grantedConsents.map((c) => c.patientProfileId);
    const [patients, reports] = await Promise.all([
      PatientProfile.find({ _id: { $in: allowedPatientIds }, hospitalId }).select('name patientCode'),
      MedicalReport.find({ hospitalId, patientProfileId: { $in: allowedPatientIds } })
        .sort({ uploadedAt: -1 })
        .select('-extractedText'),
    ]);

    const patientMap = new Map(patients.map((p) => [String(p._id), p]));

    const completedReports = reports.filter((r) => r.processingStatus === 'completed');
    let normalBiomarkers = 0;
    let flaggedBiomarkers = 0;
    for (const r of completedReports) {
      normalBiomarkers += r.summaryStats?.normalCount || 0;
      flaggedBiomarkers +=
        (r.summaryStats?.abnormalCount || 0) + (r.summaryStats?.borderlineCount || 0);
    }

    const enrichedRecent = reports.slice(0, 6).map((r) => {
      const p = patientMap.get(String(r.patientProfileId));
      return {
        ...r.toJSON(),
        patientName: p?.name || 'Authorized Patient',
        patientCode: p?.patientCode || '',
      };
    });

    res.json({
      hospital: req.hospital,
      stats: {
        totalPatients,
        totalReports: reports.length,
        normalBiomarkers,
        flaggedBiomarkers,
      },
      recentReports: enrichedRecent,
      recentActivity,
    });
  } catch (err) {
    next(err);
  }
}

export async function listHospitalReports(req, res, next) {
  try {
    const hospitalId = req.hospital._id;
    const grantedConsents = await ConsentRecord.find({ hospitalId, status: 'GRANTED' }).select(
      'patientProfileId'
    );
    const allowedPatientIds = grantedConsents.map((c) => c.patientProfileId);

    const [patients, reports] = await Promise.all([
      PatientProfile.find({ _id: { $in: allowedPatientIds }, hospitalId }).select('name patientCode'),
      MedicalReport.find({ hospitalId, patientProfileId: { $in: allowedPatientIds } })
        .sort({ uploadedAt: -1 })
        .select('-extractedText'),
    ]);

    const patientMap = new Map(patients.map((p) => [String(p._id), p]));
    const enriched = reports.map((r) => {
      const p = patientMap.get(String(r.patientProfileId));
      return {
        ...r.toJSON(),
        patientName: p?.name || 'Authorized Patient',
        patientCode: p?.patientCode || '',
      };
    });

    res.json({ reports: enriched });
  } catch (err) {
    next(err);
  }
}

export async function getHospitalProfile(req, res, next) {
  try {
    const hospital = req.hospital || (await Hospital.findOne({ userId: req.user._id }));
    res.json({ hospital, user: req.user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
}

export async function updateHospitalProfile(req, res, next) {
  try {
    const parsed = hospitalProfileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: parsed.error.errors[0]?.message || 'Invalid hospital profile update.',
      });
    }

    const updates = parsed.data;
    if (updates.hospitalName !== undefined) {
      req.hospital.hospitalName = updates.hospitalName;
      req.user.name = updates.hospitalName;
      await req.user.save();
    }
    if (updates.address !== undefined) req.hospital.address = updates.address;
    if (updates.contactNumber !== undefined) req.hospital.contactNumber = updates.contactNumber;

    await req.hospital.save();
    res.json({ hospital: req.hospital, user: req.user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
}

export async function listHospitalPatients(req, res, next) {
  try {
    const q = String(req.query.q || '').trim();
    const query = { hospitalId: req.hospital._id };
    if (q) {
      query.$or = [
        { name: { $regex: q, $options: 'i' } },
        { patientCode: { $regex: q, $options: 'i' } },
      ];
    }

    const patients = await PatientProfile.find(query).sort({ createdAt: -1 });
    const consents = await ConsentRecord.find({
      hospitalId: req.hospital._id,
      patientProfileId: { $in: patients.map((p) => p._id) },
    });
    const consentMap = new Map(consents.map((c) => [String(c.patientProfileId), c]));

    const reportCounts = await MedicalReport.aggregate([
      { $match: { hospitalId: req.hospital._id } },
      { $group: { _id: '$patientProfileId', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(reportCounts.map((r) => [String(r._id), r.count]));

    res.json({
      patients: patients.map((p) => {
        const c = consentMap.get(String(p._id));
        return {
          ...p.toJSON(),
          consentStatus: c?.status || 'REVOKED',
          consentGrantedAt: c?.grantedAt || null,
          reportCount: countMap.get(String(p._id)) || 0,
        };
      }),
    });
  } catch (err) {
    next(err);
  }
}

export async function createHospitalPatient(req, res, next) {
  try {
    const parsed = createPatientSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: parsed.error.errors[0]?.message || 'Invalid patient registration data.',
      });
    }

    const data = parsed.data;
    const patientCode =
      data.patientCode ||
      `PAT-${Date.now().toString().slice(-4)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    const existing = await PatientProfile.findOne({
      hospitalId: req.hospital._id,
      patientCode,
    });
    if (existing) {
      return res.status(409).json({ message: 'A patient with this Patient ID already exists.' });
    }

    const patient = await PatientProfile.create({
      hospitalId: req.hospital._id,
      patientCode,
      name: data.name,
      email: data.email || '',
      phone: data.phone || '',
      age: data.age ?? null,
      sex: data.sex || 'prefer_not_to_say',
      notes: data.notes || '',
    });

    const consent = await ConsentRecord.create({
      hospitalId: req.hospital._id,
      patientProfileId: patient._id,
      status: 'GRANTED',
      purpose:
        data.consentPurpose ||
        'Laboratory report upload, AI-assisted explanation, and authorized clinical review.',
      grantedAt: new Date(),
      recordedBy: req.user._id,
    });

    await recordAudit({
      req,
      action: 'PATIENT_CREATE',
      targetType: 'patient',
      targetId: patient._id,
      summary: `Registered patient ${patient.patientCode} with explicit consent`,
    });

    res.status(201).json({
      patient: {
        ...patient.toJSON(),
        consentStatus: consent.status,
        consentGrantedAt: consent.grantedAt,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getHospitalPatientDetail(req, res, next) {
  try {
    const { patientId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(patientId)) {
      return res.status(400).json({ message: 'Invalid patient ID.' });
    }

    const patient = await PatientProfile.findOne({
      _id: patientId,
      hospitalId: req.hospital._id,
    });
    if (!patient) {
      return res.status(404).json({ message: 'Patient not found.' });
    }

    const consent = await getActiveConsent(req.hospital._id, patient._id);
    if (!consent || consent.status !== 'GRANTED') {
      return res.json({
        patient: {
          _id: patient._id,
          patientCode: patient.patientCode,
          name: patient.name,
          consentStatus: consent?.status || 'REVOKED',
          revokedAt: consent?.revokedAt || null,
        },
        consentRestricted: true,
        reports: [],
      });
    }

    const reports = await MedicalReport.find({
      hospitalId: req.hospital._id,
      patientProfileId: patient._id,
    })
      .sort({ uploadedAt: -1 })
      .select('-extractedText');

    await recordAudit({
      req,
      action: 'VIEW_PATIENT',
      targetType: 'patient',
      targetId: patient._id,
      summary: `Viewed authorized patient ${patient.patientCode}`,
    });

    res.json({
      patient: {
        ...patient.toJSON(),
        consentStatus: consent.status,
        consentGrantedAt: consent.grantedAt,
      },
      consentRestricted: false,
      reports,
    });
  } catch (err) {
    next(err);
  }
}

export async function updatePatientConsent(req, res, next) {
  try {
    const { patientId, action } = req.params;
    if (!mongoose.Types.ObjectId.isValid(patientId)) {
      return res.status(400).json({ message: 'Invalid patient ID.' });
    }

    const patient = await PatientProfile.findOne({
      _id: patientId,
      hospitalId: req.hospital._id,
    });
    if (!patient) {
      return res.status(404).json({ message: 'Patient not found.' });
    }

    let consent = await getActiveConsent(req.hospital._id, patient._id);
    if (!consent) {
      consent = new ConsentRecord({
        hospitalId: req.hospital._id,
        patientProfileId: patient._id,
        recordedBy: req.user._id,
      });
    }

    if (action === 'revoke') {
      consent.status = 'REVOKED';
      consent.revokedAt = new Date();
    } else {
      consent.status = 'GRANTED';
      consent.grantedAt = new Date();
      consent.revokedAt = null;
    }
    await consent.save();

    await recordAudit({
      req,
      action: action === 'revoke' ? 'CONSENT_REVOKE' : 'CONSENT_GRANT',
      targetType: 'patient',
      targetId: patient._id,
      summary: `Consent ${consent.status} for patient ${patient.patientCode}`,
    });

    res.json({ consent });
  } catch (err) {
    next(err);
  }
}

export async function uploadHospitalPatientReport(req, res, next) {
  const filePath = req.file?.path;
  try {
    const { patientId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(patientId)) {
      return res.status(400).json({ message: 'Invalid patient ID.' });
    }
    if (!req.file) {
      return res.status(400).json({ message: 'Please upload a PDF, PNG, or JPG medical report.' });
    }

    const patient = await PatientProfile.findOne({
      _id: patientId,
      hospitalId: req.hospital._id,
    });
    if (!patient) {
      return res.status(404).json({ message: 'Patient not found.' });
    }

    const consent = await getActiveConsent(req.hospital._id, patient._id);
    if (!consent || consent.status !== 'GRANTED') {
      return res.status(403).json({
        message: 'Patient consent has been revoked. Cannot upload or process medical reports.',
      });
    }

    const ext = path.extname(req.file.originalname).toLowerCase().replace('.', '');
    if (!validateUploadedFileSignature(filePath, ext)) {
      return res.status(400).json({
        message: 'File content does not match its declared PDF, PNG, or JPG format.',
      });
    }

    const patientContext = {
      age: req.body.age ? Number(req.body.age) : patient.age,
      sex: req.body.sex || patient.sex || 'prefer_not_to_say',
      consentToAiProcessing: req.body.consentToAiProcessing !== 'false',
    };

    let extractedText = '';
    let ocrConfidence = null;
    let isLowConfidence = false;

    if (ext === 'pdf') {
      const pdfResult = await extractTextFromPdf(filePath);
      extractedText = pdfResult.text;
      if (!pdfResult.hasSelectableText) isLowConfidence = true;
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
        hospitalId: req.hospital._id,
        patientProfileId: patient._id,
        uploadedByRole: 'HOSPITAL',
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
        message: 'Extraction needs manual review before running AI analysis.',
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
      hospitalId: req.hospital._id,
      patientProfileId: patient._id,
      uploadedByRole: 'HOSPITAL',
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

    await recordAudit({
      req,
      action: 'REPORT_UPLOAD',
      targetType: 'report',
      targetId: report._id,
      summary: `Uploaded report for patient ${patient.patientCode}`,
    });

    res.status(201).json({ report, requiresManualConfirmation: false });
  } catch (err) {
    next(err);
  } finally {
    cleanupTempFile(filePath);
  }
}

export async function getHospitalReportById(req, res, next) {
  try {
    const { reportId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(reportId)) {
      return res.status(400).json({ message: 'Invalid report ID.' });
    }

    const report = await MedicalReport.findOne({
      _id: reportId,
      hospitalId: req.hospital._id,
    });
    if (!report) {
      return res.status(404).json({ message: 'Report not found.' });
    }

    const consent = await getActiveConsent(req.hospital._id, report.patientProfileId);
    if (!consent || consent.status !== 'GRANTED') {
      return res.status(403).json({
        message: 'Patient consent has been revoked. Access to this report is restricted.',
      });
    }

    await recordAudit({
      req,
      action: 'REPORT_VIEW',
      targetType: 'report',
      targetId: report._id,
      summary: 'Viewed patient medical report',
    });

    res.json({ report });
  } catch (err) {
    next(err);
  }
}

export async function confirmHospitalReport(req, res, next) {
  try {
    const { reportId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(reportId)) {
      return res.status(400).json({ message: 'Invalid report ID.' });
    }

    const report = await MedicalReport.findOne({
      _id: reportId,
      hospitalId: req.hospital._id,
    });
    if (!report) return res.status(404).json({ message: 'Report not found.' });

    const consent = await getActiveConsent(req.hospital._id, report.patientProfileId);
    if (!consent || consent.status !== 'GRANTED') {
      return res.status(403).json({ message: 'Patient consent has been revoked.' });
    }

    const parsed = confirmTestsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: parsed.error.errors[0]?.message || 'Invalid test confirmation payload.',
      });
    }

    const patientContext = {
      age: parsed.data.age ?? report.patientContext?.age,
      sex: parsed.data.sex || report.patientContext?.sex || 'prefer_not_to_say',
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

export async function compareHospitalPatientReports(req, res, next) {
  try {
    const { patientId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(patientId)) {
      return res.status(400).json({ message: 'Invalid patient ID.' });
    }

    const consent = await getActiveConsent(req.hospital._id, patientId);
    if (!consent || consent.status !== 'GRANTED') {
      return res.status(403).json({ message: 'Patient consent has been revoked.' });
    }

    const rawIds = String(req.query.reportIds || '')
      .split(',')
      .map((s) => s.trim())
      .filter((s) => mongoose.Types.ObjectId.isValid(s));

    if (rawIds.length < 2) {
      return res.status(400).json({ message: 'Select at least 2 reports to compare.' });
    }

    const reports = await MedicalReport.find({
      _id: { $in: rawIds },
      hospitalId: req.hospital._id,
      patientProfileId: patientId,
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
        delta = Number(
          (numericPoints[numericPoints.length - 1].value - numericPoints[0].value).toFixed(2)
        );
      }
      return { ...entry, delta };
    });

    res.json({ reports, comparisons });
  } catch (err) {
    next(err);
  }
}

export async function downloadHospitalReportPdf(req, res, next) {
  try {
    const { reportId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(reportId)) {
      return res.status(400).json({ message: 'Invalid report ID.' });
    }

    const report = await MedicalReport.findOne({
      _id: reportId,
      hospitalId: req.hospital._id,
    });
    if (!report) return res.status(404).json({ message: 'Report not found.' });

    const consent = await getActiveConsent(req.hospital._id, report.patientProfileId);
    if (!consent || consent.status !== 'GRANTED') {
      return res.status(403).json({ message: 'Patient consent has been revoked.' });
    }

    const patient = await PatientProfile.findById(report.patientProfileId);
    const pdfBuffer = await generateReportPdfBuffer(report, {
      name: patient?.name || req.hospital.hospitalName,
    });
    const safeName = report.originalFileName.replace(/[^a-zA-Z0-9._-]/g, '_');

    await recordAudit({
      req,
      action: 'REPORT_PDF_DOWNLOAD',
      targetType: 'report',
      targetId: report._id,
      summary: 'Downloaded hospital report PDF summary',
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="eSaral-Analysis-${safeName}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
}

export async function getHospitalChatHistory(req, res, next) {
  try {
    const { reportId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(reportId)) {
      return res.status(400).json({ message: 'Invalid report ID.' });
    }

    const report = await MedicalReport.findOne({ _id: reportId, hospitalId: req.hospital._id });
    if (!report) return res.status(404).json({ message: 'Report not found.' });

    const consent = await getActiveConsent(req.hospital._id, report.patientProfileId);
    if (!consent || consent.status !== 'GRANTED') {
      return res.status(403).json({ message: 'Patient consent has been revoked.' });
    }

    const chat = await Chat.findOne({ reportId, userId: req.user._id });
    res.json({ messages: chat?.messages || [] });
  } catch (err) {
    next(err);
  }
}

export async function sendHospitalChatMessage(req, res, next) {
  try {
    const { reportId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(reportId)) {
      return res.status(400).json({ message: 'Invalid report ID.' });
    }

    const parsed = chatMessageSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: parsed.error.errors[0]?.message || 'Invalid chat message.',
      });
    }

    const report = await MedicalReport.findOne({ _id: reportId, hospitalId: req.hospital._id });
    if (!report) return res.status(404).json({ message: 'Report not found.' });

    const consent = await getActiveConsent(req.hospital._id, report.patientProfileId);
    if (!consent || consent.status !== 'GRANTED') {
      return res.status(403).json({ message: 'Patient consent has been revoked.' });
    }

    const language = parsed.data.language || 'en';
    const userMessage = parsed.data.message;

    let chat = await Chat.findOne({ reportId, userId: req.user._id });
    if (!chat) {
      chat = await Chat.create({ userId: req.user._id, reportId, messages: [] });
    }

    const replyText = await generateChatReply({
      report,
      history: chat.messages.slice(-12),
      userMessage,
      language,
    });

    chat.messages.push(
      { role: 'user', content: userMessage, language, timestamp: new Date() },
      { role: 'assistant', content: replyText, language, timestamp: new Date() }
    );
    await chat.save();

    res.json({ reply: replyText, messages: chat.messages });
  } catch (err) {
    next(err);
  }
}

export async function clearHospitalChatHistory(req, res, next) {
  try {
    const { reportId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(reportId)) {
      return res.status(400).json({ message: 'Invalid report ID.' });
    }
    await Chat.findOneAndDelete({ reportId, userId: req.user._id });
    res.json({ message: 'Chat history cleared.' });
  } catch (err) {
    next(err);
  }
}

export async function getHospitalAuditLogs(req, res, next) {
  try {
    const logs = await AuditLog.find({ actorId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(100);
    res.json({ logs });
  } catch (err) {
    next(err);
  }
}

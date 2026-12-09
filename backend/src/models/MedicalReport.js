import mongoose from 'mongoose';
import { encryptSensitiveText, decryptSensitiveText } from '../utils/crypto.js';

const testResultSchema = new mongoose.Schema(
  {
    testName: { type: String, required: true, trim: true },
    normalizedName: { type: String, trim: true, index: true },
    measuredValue: { type: Number, default: null },
    rawValue: { type: String, default: '' },
    unit: { type: String, default: '' },
    referenceRange: {
      low: { type: Number, default: null },
      high: { type: Number, default: null },
      text: { type: String, default: '' },
      source: {
        type: String,
        enum: ['lab_report', 'standard_reference', 'unavailable'],
        default: 'unavailable',
      },
    },
    status: {
      type: String,
      enum: [
        'normal',
        'low',
        'high',
        'borderline_low',
        'borderline_high',
        'critical_low',
        'critical_high',
        'uncertain',
      ],
      default: 'uncertain',
    },
    severity: {
      type: String,
      enum: ['normal', 'borderline', 'abnormal', 'critical', 'uncertain'],
      default: 'uncertain',
    },
    confidence: {
      type: String,
      enum: ['high', 'medium', 'low'],
      default: 'medium',
    },
    notes: { type: String, default: '' },
  },
  { _id: false }
);

const medicalReportSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    hospitalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hospital',
      default: null,
      index: true,
    },
    patientProfileId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PatientProfile',
      default: null,
      index: true,
    },
    uploadedByRole: {
      type: String,
      enum: ['USER', 'HOSPITAL'],
      default: 'USER',
    },
    originalFileName: { type: String, required: true },
    fileType: { type: String, enum: ['pdf', 'png', 'jpg', 'jpeg'], required: true },
    fileSize: { type: Number, default: 0 },
    patientContext: {
      age: { type: Number, default: null },
      sex: {
        type: String,
        enum: ['male', 'female', 'other', 'prefer_not_to_say'],
        default: 'prefer_not_to_say',
      },
      consentToAiProcessing: { type: Boolean, default: true },
    },
    extractedText: {
      type: String,
      default: '',
      set: encryptSensitiveText,
      get: decryptSensitiveText,
    },
    ocrConfidence: { type: Number, default: null },
    requiresManualConfirmation: { type: Boolean, default: false },
    processingStatus: {
      type: String,
      enum: ['pending', 'processing', 'needs_confirmation', 'completed', 'failed'],
      default: 'pending',
    },
    processingError: { type: String, default: '' },
    testResults: { type: [testResultSchema], default: [] },
    summaryStats: {
      totalTests: { type: Number, default: 0 },
      normalCount: { type: Number, default: 0 },
      borderlineCount: { type: Number, default: 0 },
      abnormalCount: { type: Number, default: 0 },
      uncertainCount: { type: Number, default: 0 },
    },
    analysis: {
      overallSummary: { type: String, default: '' },
      keyFindings: { type: [String], default: [] },
      abnormalExplanations: { type: [mongoose.Schema.Types.Mixed], default: [] },
      possibleConditions: { type: [mongoose.Schema.Types.Mixed], default: [] },
      symptoms: {
        commonSymptoms: { type: [String], default: [] },
        asymptomaticNote: { type: String, default: '' },
      },
      precautionsAndLifestyle: {
        dietary: { type: [String], default: [] },
        hydration: { type: [String], default: [] },
        physicalActivity: { type: [String], default: [] },
        lifestyleModifications: { type: [String], default: [] },
        monitoring: { type: [String], default: [] },
        whenToConsult: { type: [String], default: [] },
      },
      nextSteps: {
        urgencyLevel: {
          type: String,
          enum: ['routine', 'prompt', 'urgent'],
          default: 'routine',
        },
        urgencyExplanation: { type: String, default: '' },
        recommendations: { type: [String], default: [] },
        doctorQuestions: { type: [String], default: [] },
      },
      aiProvider: { type: String, default: 'gemini' },
      aiGenerated: { type: Boolean, default: false },
      disclaimer: {
        type: String,
        default:
          'eSaral is an educational health-information assistant and does not provide medical diagnoses, prescriptions, or replace professional medical advice. Always consult a qualified healthcare provider.',
      },
    },
    uploadedAt: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
    toJSON: { getters: true },
    toObject: { getters: true },
  }
);

export const MedicalReport = mongoose.model('MedicalReport', medicalReportSchema);

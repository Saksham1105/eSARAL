import mongoose from 'mongoose';

const consentRecordSchema = new mongoose.Schema(
  {
    hospitalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hospital',
      required: true,
      index: true,
    },
    patientProfileId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PatientProfile',
      required: true,
      index: true,
    },
    patientUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    status: {
      type: String,
      enum: ['GRANTED', 'REVOKED'],
      default: 'GRANTED',
      index: true,
    },
    purpose: {
      type: String,
      default: 'Laboratory report upload, AI-assisted explanation, and authorized clinical review.',
    },
    grantedAt: { type: Date, default: Date.now },
    revokedAt: { type: Date, default: null },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

consentRecordSchema.index({ hospitalId: 1, patientProfileId: 1 }, { unique: true });

export const ConsentRecord = mongoose.model('ConsentRecord', consentRecordSchema);

import mongoose from 'mongoose';
import { encryptSensitiveText, decryptSensitiveText } from '../utils/crypto.js';

const patientProfileSchema = new mongoose.Schema(
  {
    hospitalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hospital',
      required: true,
      index: true,
    },
    patientCode: {
      type: String,
      required: true,
      trim: true,
      maxlength: 40,
    },
    name: {
      type: String,
      required: [true, 'Patient name is required'],
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    email: {
      type: String,
      lowercase: true,
      trim: true,
      default: '',
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    age: {
      type: Number,
      min: 0,
      max: 120,
      default: null,
    },
    sex: {
      type: String,
      enum: ['male', 'female', 'other', 'prefer_not_to_say'],
      default: 'prefer_not_to_say',
    },
    linkedUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    notes: {
      type: String,
      default: '',
      set: encryptSensitiveText,
      get: decryptSensitiveText,
    },
  },
  {
    timestamps: true,
    toJSON: { getters: true },
    toObject: { getters: true },
  }
);

patientProfileSchema.index({ hospitalId: 1, patientCode: 1 }, { unique: true });

export const PatientProfile = mongoose.model('PatientProfile', patientProfileSchema);

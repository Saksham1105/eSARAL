import mongoose from 'mongoose';
import { encryptSensitiveText, decryptSensitiveText } from '../utils/crypto.js';

const messageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: {
      type: String,
      required: true,
      set: encryptSensitiveText,
      get: decryptSensitiveText,
    },
    language: { type: String, enum: ['en', 'hi'], default: 'en' },
    timestamp: { type: Date, default: Date.now },
  },
  {
    _id: false,
    toJSON: { getters: true },
    toObject: { getters: true },
  }
);

const chatSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    reportId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MedicalReport',
      required: true,
      index: true,
    },
    messages: { type: [messageSchema], default: [] },
    createdAt: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
    toJSON: { getters: true },
    toObject: { getters: true },
  }
);

chatSchema.index({ userId: 1, reportId: 1 }, { unique: true });

export const Chat = mongoose.model('Chat', chatSchema);

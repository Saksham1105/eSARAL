import mongoose from 'mongoose';
import { Chat } from '../models/Chat.js';
import { MedicalReport } from '../models/MedicalReport.js';
import { generateChatReply } from '../services/ai/analysisAiService.js';
import { chatMessageSchema } from '../validators/schemas.js';

export async function getChatHistory(req, res, next) {
  try {
    const { reportId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(reportId)) {
      return res.status(400).json({ message: 'Invalid report ID.' });
    }

    const report = await MedicalReport.findOne({ _id: reportId, userId: req.user._id });
    if (!report) {
      return res.status(404).json({ message: 'Report not found.' });
    }

    const chat = await Chat.findOne({ reportId, userId: req.user._id });
    res.json({ messages: chat?.messages || [] });
  } catch (err) {
    next(err);
  }
}

export async function sendChatMessage(req, res, next) {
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

    const report = await MedicalReport.findOne({ _id: reportId, userId: req.user._id });
    if (!report) {
      return res.status(404).json({ message: 'Report not found.' });
    }

    const language = parsed.data.language || req.user.preferredLanguage || 'en';
    const userMessage = parsed.data.message;

    let chat = await Chat.findOne({ reportId, userId: req.user._id });
    if (!chat) {
      chat = await Chat.create({ userId: req.user._id, reportId, messages: [] });
    }

    const history = chat.messages.slice(-12);
    const replyText = await generateChatReply({
      report,
      history,
      userMessage,
      language,
    });

    chat.messages.push(
      { role: 'user', content: userMessage, language, timestamp: new Date() },
      { role: 'assistant', content: replyText, language, timestamp: new Date() }
    );
    await chat.save();

    res.json({
      reply: replyText,
      messages: chat.messages,
    });
  } catch (err) {
    next(err);
  }
}

export async function clearChatHistory(req, res, next) {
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

export async function clearAllChats(req, res, next) {
  try {
    const result = await Chat.deleteMany({ userId: req.user._id });
    res.json({
      message: 'All AI chat history cleared permanently.',
      deletedCount: result.deletedCount || 0,
    });
  } catch (err) {
    next(err);
  }
}

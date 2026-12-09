import { GoogleGenerativeAI } from '@google/generative-ai';
import { env } from '../../config/env.js';

/**
 * Provider-agnostic AI interface so additional LLM providers can be plugged in
 * without changing controllers or business logic.
 */
class GeminiProvider {
  constructor(apiKey, modelName) {
    this.name = 'gemini';
    this.apiKey = apiKey;
    this.modelName = modelName || 'gemini-3.5-flash-lite';
    this.client = apiKey ? new GoogleGenerativeAI(apiKey) : null;
  }

  isConfigured() {
    return Boolean(this.client && this.apiKey && !this.apiKey.startsWith('your_'));
  }

  async generateJson(systemInstruction, userPrompt) {
    if (!this.isConfigured()) {
      throw new Error('GEMINI_API_KEY is not configured.');
    }

    const model = this.client.getGenerativeModel({
      model: this.modelName,
      systemInstruction,
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.2,
      },
    });

    const result = await model.generateContent(userPrompt);
    const text = result.response.text();
    return JSON.parse(text);
  }

  async generateText(systemInstruction, history, userMessage) {
    if (!this.isConfigured()) {
      throw new Error('GEMINI_API_KEY is not configured.');
    }

    const model = this.client.getGenerativeModel({
      model: this.modelName,
      systemInstruction,
      generationConfig: {
        temperature: 0.3,
      },
    });

    const chat = model.startChat({
      history: history.map((msg) => ({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content }],
      })),
    });

    const result = await chat.sendMessage(userMessage);
    return result.response.text();
  }
}

export function getAIProvider() {
  const provider = (env.aiProvider || 'gemini').toLowerCase();
  if (provider === 'gemini') {
    return new GeminiProvider(env.geminiApiKey, env.geminiModel);
  }
  throw new Error(`Unsupported AI_PROVIDER: ${env.aiProvider}`);
}

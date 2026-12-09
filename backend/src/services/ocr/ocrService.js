import { createWorker } from 'tesseract.js';

const LOW_CONFIDENCE_THRESHOLD = 65;

/**
 * Runs independent OCR on PNG/JPG images using Tesseract.js.
 * Returns extracted text and mean confidence score (0-100).
 */
export async function extractTextFromImage(filePath) {
  const worker = await createWorker('eng');
  try {
    const {
      data: { text, confidence },
    } = await worker.recognize(filePath);

    const cleanedText = (text || '').trim();
    const numericConfidence = typeof confidence === 'number' ? Math.round(confidence) : 0;

    return {
      text: cleanedText,
      confidence: numericConfidence,
      isLowConfidence: numericConfidence < LOW_CONFIDENCE_THRESHOLD || cleanedText.length < 20,
    };
  } finally {
    await worker.terminate();
  }
}

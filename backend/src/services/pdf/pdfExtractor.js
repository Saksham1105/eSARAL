import fs from 'fs/promises';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

/**
 * Extracts selectable text from a PDF file using Mozilla PDF.js (pdfjs-dist).
 * Preserves line structure so lab test rows can be parsed reliably.
 * Does not fabricate text if the PDF is scanned/image-only.
 */
export async function extractTextFromPdf(filePath) {
  const dataBuffer = await fs.readFile(filePath);
  const uint8Array = new Uint8Array(dataBuffer);

  const loadingTask = pdfjsLib.getDocument({
    data: uint8Array,
    useSystemFonts: true,
    verbosity: 0,
  });

  const pdfDoc = await loadingTask.promise;
  const pageTexts = [];

  for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum += 1) {
    const page = await pdfDoc.getPage(pageNum);
    const content = await page.getTextContent();

    let lines = [];
    let currentLine = [];
    let lastY = null;

    for (const item of content.items) {
      if (!('str' in item)) continue;
      const y = item.transform?.[5];

      if (lastY !== null && y !== undefined && Math.abs(y - lastY) > 2) {
        if (currentLine.length > 0) {
          lines.push(currentLine.join(' ').trim());
          currentLine = [];
        }
      }

      if (item.str.trim()) {
        currentLine.push(item.str.trim());
      }

      if (item.hasEOL && currentLine.length > 0) {
        lines.push(currentLine.join(' ').trim());
        currentLine = [];
      }

      if (y !== undefined) lastY = y;
    }

    if (currentLine.length > 0) {
      lines.push(currentLine.join(' ').trim());
    }

    pageTexts.push(lines.filter(Boolean).join('\n'));
  }

  const text = pageTexts.join('\n').trim();

  return {
    text,
    numPages: pdfDoc.numPages || 1,
    hasSelectableText: text.length >= 20,
  };
}

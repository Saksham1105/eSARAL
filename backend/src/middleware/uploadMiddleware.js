import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import { fileURLToPath } from 'url';
import { env } from '../config/env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const TEMP_UPLOAD_DIR = path.resolve(__dirname, '../../tmp/uploads');

fs.mkdirSync(TEMP_UPLOAD_DIR, { recursive: true });

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/jpg',
]);

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.png', '.jpg', '.jpeg']);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(TEMP_UPLOAD_DIR, { recursive: true });
    cb(null, TEMP_UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueName = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
    cb(null, uniqueName);
  },
});

function fileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(file.mimetype) || !ALLOWED_EXTENSIONS.has(ext)) {
    const err = new Error('Unsupported file type. Only PDF, PNG, and JPG/JPEG files are allowed.');
    err.statusCode = 400;
    return cb(err);
  }
  cb(null, true);
}

export const uploadReportFile = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: env.maxFileSizeMb * 1024 * 1024,
  },
});

export function cleanupTempFile(filePath) {
  if (!filePath) return;
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (err) {
    console.error('Failed to clean up temp file:', err.message);
  }
}

export function validateUploadedFileSignature(filePath, ext) {
  if (!filePath || !fs.existsSync(filePath)) return false;
  const fd = fs.openSync(filePath, 'r');
  try {
    const buf = Buffer.alloc(12);
    const bytesRead = fs.readSync(fd, buf, 0, 12, 0);
    if (bytesRead < 4) return false;

    const normalizedExt = String(ext || '').toLowerCase().replace('.', '');
    if (normalizedExt === 'pdf') {
      // %PDF-
      return buf.subarray(0, 5).toString('ascii') === '%PDF-';
    }
    if (normalizedExt === 'png') {
      // 89 50 4E 47 0D 0A 1A 0A
      return (
        bytesRead >= 8 &&
        buf[0] === 0x89 &&
        buf[1] === 0x50 &&
        buf[2] === 0x4e &&
        buf[3] === 0x47 &&
        buf[4] === 0x0d &&
        buf[5] === 0x0a &&
        buf[6] === 0x1a &&
        buf[7] === 0x0a
      );
    }
    if (normalizedExt === 'jpg' || normalizedExt === 'jpeg') {
      // FF D8 FF
      return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    }
    return false;
  } finally {
    fs.closeSync(fd);
  }
}

export function purgeTempUploadDir() {
  try {
    if (!fs.existsSync(TEMP_UPLOAD_DIR)) return;
    for (const entry of fs.readdirSync(TEMP_UPLOAD_DIR)) {
      const fullPath = path.join(TEMP_UPLOAD_DIR, entry);
      if (fs.statSync(fullPath).isFile()) {
        fs.unlinkSync(fullPath);
      }
    }
  } catch (err) {
    console.error('Failed to purge temp upload directory:', err.message);
  }
}

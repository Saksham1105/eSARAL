import crypto from 'crypto';
import { env } from '../config/env.js';

const PREFIX = 'enc:v1:';
const ALGORITHM = 'aes-256-gcm';

function getDerivedKey() {
  const secret = env.dataEncryptionKey || env.jwtSecret;
  return crypto.scryptSync(secret, 'esaral-data-protection-salt-v1', 32);
}

export function encryptSensitiveText(plainText) {
  if (plainText === null || plainText === undefined || plainText === '') {
    return plainText;
  }
  const str = String(plainText);
  if (str.startsWith(PREFIX)) {
    return str;
  }

  const key = getDerivedKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(str, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();

  return `${PREFIX}${iv.toString('base64')}:${tag.toString('base64')}:${encrypted.toString('base64')}`;
}

export function decryptSensitiveText(cipherText) {
  if (cipherText === null || cipherText === undefined || cipherText === '') {
    return cipherText;
  }
  const str = String(cipherText);
  if (!str.startsWith(PREFIX)) {
    return str;
  }

  try {
    const payload = str.slice(PREFIX.length);
    const [ivB64, tagB64, dataB64] = payload.split(':');
    if (!ivB64 || !tagB64 || !dataB64) return '';

    const key = getDerivedKey();
    const iv = Buffer.from(ivB64, 'base64');
    const tag = Buffer.from(tagB64, 'base64');
    const data = Buffer.from(dataB64, 'base64');

    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(data), decipher.final()]);
    return decrypted.toString('utf8');
  } catch {
    return '';
  }
}

import crypto from 'node:crypto';

export interface EncryptedEnvelope {
  version: 1;
  algorithm: 'RSA-OAEP-256+A256GCM';
  wrappedKey: string;
  iv: string;
  authTag: string;
  ciphertext: string;
}
function pem(name: string): string {
  const value = process.env[name]?.replace(/\\n/g, '\n').trim();
  if (!value) throw new Error(name + ' is required.');
  return value;
}
export function encryptEnvelope(input: Buffer | string, publicKey = pem('BACKUP_RSA_PUBLIC_KEY')): EncryptedEnvelope {
  const key = crypto.randomBytes(32), iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const plain = Buffer.isBuffer(input) ? input : Buffer.from(input, 'utf8');
  const ciphertext = Buffer.concat([cipher.update(plain), cipher.final()]);
  const wrappedKey = crypto.publicEncrypt({ key: publicKey, padding: crypto.constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' }, key);
  return { version: 1, algorithm: 'RSA-OAEP-256+A256GCM', wrappedKey: wrappedKey.toString('base64'), iv: iv.toString('base64'), authTag: cipher.getAuthTag().toString('base64'), ciphertext: ciphertext.toString('base64') };
}
export function decryptEnvelope(value: EncryptedEnvelope, privateKey = pem('BACKUP_RSA_PRIVATE_KEY')): Buffer {
  if (value.version !== 1 || value.algorithm !== 'RSA-OAEP-256+A256GCM') throw new Error('Unsupported envelope format.');
  const key = crypto.privateDecrypt({ key: privateKey, padding: crypto.constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' }, Buffer.from(value.wrappedKey, 'base64'));
  if (key.length !== 32) throw new Error('Invalid data key.');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(value.iv, 'base64'));
  decipher.setAuthTag(Buffer.from(value.authTag, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(value.ciphertext, 'base64')), decipher.final()]);
}

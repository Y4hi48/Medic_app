import crypto from 'crypto';

// Ensure the key is exactly 32 bytes (256 bits) for AES-256
function getKey(): Buffer {
  const key = process.env.MODEL_CONFIG_ENCRYPTION_KEY;
  if (!key) {
    throw new Error(
      'MODEL_CONFIG_ENCRYPTION_KEY environment variable is required'
    );
  }
  // Hash the key to ensure it's always 32 bytes
  return crypto.createHash('sha256').update(String(key)).digest();
}

const ALGORITHM = 'aes-256-gcm';

export function encrypt(text: string): {
  encryptedData: string;
  iv: string;
  tag: string;
} {
  const iv = crypto.randomBytes(12); // 12 bytes for GCM
  const key = getKey();
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');

  return {
    encryptedData: encrypted,
    iv: iv.toString('hex'),
    tag: cipher.getAuthTag().toString('hex'),
  };
}

export function decrypt(
  encryptedData: string,
  iv: string,
  tag: string
): string {
  const key = getKey();
  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    key,
    Buffer.from(iv, 'hex')
  );

  decipher.setAuthTag(Buffer.from(tag, 'hex'));

  let decrypted = decipher.update(encryptedData, 'hex', 'utf8');
  decrypted += decipher.final('utf8');

  return decrypted;
}

export function encryptForStorage(text: string): string {
  const { encryptedData, iv, tag } = encrypt(text);
  return JSON.stringify({ encryptedData, iv, tag });
}

export function decryptFromStorage(encryptedJson: string): string {
  const { encryptedData, iv, tag } = JSON.parse(encryptedJson);
  return decrypt(encryptedData, iv, tag);
}

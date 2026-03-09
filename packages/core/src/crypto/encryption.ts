/**
 * AES-256-GCM Encryption Module
 * Cross-platform encryption using Web Crypto API
 */

import nacl from 'tweetnacl';

/**
 * Encrypted data structure
 */
export interface EncryptedData {
  /** Initialization vector (12 bytes for GCM) */
  iv: Uint8Array;
  /** Ciphertext with authentication tag */
  ciphertext: Uint8Array;
  /** Optional additional authenticated data */
  aad?: Uint8Array;
}

/**
 * Result of encryption with all components
 */
export interface EncryptionResult {
  /** IV used for encryption */
  iv: Uint8Array;
  /** Encrypted data (ciphertext + tag) */
  data: Uint8Array;
  /** Authentication tag (16 bytes) */
  tag: Uint8Array;
}

/**
 * Generate a random initialization vector for AES-GCM
 * @param length - IV length in bytes (default 12 for GCM)
 * @returns Random IV
 */
export function generateIV(length: number = 12): Uint8Array {
  return nacl.randomBytes(length);
}

/**
 * Helper to convert Uint8Array to ArrayBuffer
 */
function toArrayBuffer(arr: Uint8Array): ArrayBuffer {
  return arr.buffer.slice(arr.byteOffset, arr.byteOffset + arr.byteLength) as ArrayBuffer;
}

/**
 * Encrypt data using AES-256-GCM
 * @param plaintext - Data to encrypt
 * @param key - 32-byte encryption key
 * @param iv - Optional 12-byte IV (generated if not provided)
 * @param aad - Optional additional authenticated data
 * @returns Promise resolving to encrypted data
 */
export async function encrypt(
  plaintext: Uint8Array,
  key: Uint8Array,
  iv?: Uint8Array,
  aad?: Uint8Array
): Promise<EncryptedData> {
  // Validate inputs
  if (key.length !== 32) {
    throw new Error('Key must be 32 bytes for AES-256');
  }

  // Use provided IV or generate new one
  const actualIV = iv ?? generateIV(12);
  if (actualIV.length !== 12) {
    throw new Error('IV must be 12 bytes for AES-GCM');
  }

  const crypto = getCrypto();

  // Import the key
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    toArrayBuffer(key),
    { name: 'AES-GCM' },
    false,
    ['encrypt']
  );

  // Encrypt the data
  const algorithm: AesGcmParams = {
    name: 'AES-GCM',
    iv: toArrayBuffer(actualIV),
    tagLength: 128 // 16 bytes
  };

  if (aad) {
    algorithm.additionalData = toArrayBuffer(aad);
  }

  const ciphertext = await crypto.subtle.encrypt(
    algorithm,
    cryptoKey,
    toArrayBuffer(plaintext)
  );

  return {
    iv: actualIV,
    ciphertext: new Uint8Array(ciphertext),
    aad
  };
}

/**
 * Decrypt data using AES-256-GCM
 * @param encryptedData - Encrypted data with IV
 * @param key - 32-byte decryption key
 * @returns Promise resolving to decrypted plaintext
 */
export async function decrypt(
  encryptedData: EncryptedData,
  key: Uint8Array
): Promise<Uint8Array> {
  return decryptWithComponents(
    encryptedData.ciphertext,
    key,
    encryptedData.iv,
    encryptedData.aad
  );
}

/**
 * Decrypt data using AES-256-GCM with individual components
 * @param ciphertext - Encrypted data (ciphertext + tag)
 * @param key - 32-byte decryption key
 * @param iv - 12-byte IV used for encryption
 * @param aad - Optional additional authenticated data
 * @returns Promise resolving to decrypted plaintext
 */
export async function decryptWithComponents(
  ciphertext: Uint8Array,
  key: Uint8Array,
  iv: Uint8Array,
  aad?: Uint8Array
): Promise<Uint8Array> {
  // Validate inputs
  if (key.length !== 32) {
    throw new Error('Key must be 32 bytes for AES-256');
  }
  if (iv.length !== 12) {
    throw new Error('IV must be 12 bytes for AES-GCM');
  }

  const crypto = getCrypto();

  // Import the key
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    toArrayBuffer(key),
    { name: 'AES-GCM' },
    false,
    ['decrypt']
  );

  // Decrypt the data
  const algorithm: AesGcmParams = {
    name: 'AES-GCM',
    iv: toArrayBuffer(iv),
    tagLength: 128
  };

  if (aad) {
    algorithm.additionalData = toArrayBuffer(aad);
  }

  try {
    const plaintext = await crypto.subtle.decrypt(
      algorithm,
      cryptoKey,
      toArrayBuffer(ciphertext)
    );
    return new Uint8Array(plaintext);
  } catch {
    throw new Error('Decryption failed: authentication tag verification failed');
  }
}

/**
 * Encrypt data and return separate ciphertext and tag
 * @param plaintext - Data to encrypt
 * @param key - 32-byte encryption key
 * @param iv - Optional 12-byte IV
 * @param aad - Optional additional authenticated data
 * @returns Promise resolving to encryption result with separate tag
 */
export async function encryptWithSeparateTag(
  plaintext: Uint8Array,
  key: Uint8Array,
  iv?: Uint8Array,
  aad?: Uint8Array
): Promise<EncryptionResult> {
  const result = await encrypt(plaintext, key, iv, aad);

  // AES-GCM tag is always 16 bytes at the end
  const ciphertext = result.ciphertext.slice(0, -16);
  const tag = result.ciphertext.slice(-16);

  return {
    iv: result.iv,
    data: ciphertext,
    tag
  };
}

/**
 * Decrypt data with separate ciphertext and tag
 * @param ciphertext - Encrypted data without tag
 * @param key - 32-byte decryption key
 * @param iv - 12-byte IV
 * @param tag - 16-byte authentication tag
 * @param aad - Optional additional authenticated data
 * @returns Promise resolving to decrypted plaintext
 */
export async function decryptWithSeparateTag(
  ciphertext: Uint8Array,
  key: Uint8Array,
  iv: Uint8Array,
  tag: Uint8Array,
  aad?: Uint8Array
): Promise<Uint8Array> {
  if (tag.length !== 16) {
    throw new Error('Tag must be 16 bytes');
  }

  // Combine ciphertext and tag
  const combined = new Uint8Array(ciphertext.length + tag.length);
  combined.set(ciphertext, 0);
  combined.set(tag, ciphertext.length);

  return decryptWithComponents(combined, key, iv, aad);
}

/**
 * Encrypt a string using AES-256-GCM
 * @param text - String to encrypt
 * @param key - 32-byte encryption key
 * @param iv - Optional IV
 * @returns Promise resolving to encrypted data
 */
export async function encryptString(
  text: string,
  key: Uint8Array,
  iv?: Uint8Array
): Promise<EncryptedData> {
  const encoder = new TextEncoder();
  return encrypt(encoder.encode(text), key, iv);
}

/**
 * Decrypt to a string using AES-256-GCM
 * @param encryptedData - Encrypted data
 * @param key - 32-byte decryption key
 * @returns Promise resolving to decrypted string
 */
export async function decryptToString(
  encryptedData: EncryptedData,
  key: Uint8Array
): Promise<string> {
  const plaintext = await decrypt(encryptedData, key);
  const decoder = new TextDecoder();
  return decoder.decode(plaintext);
}

/**
 * Helper to encode Uint8Array to base64
 */
function toBase64(arr: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < arr.length; i++) {
    binary += String.fromCharCode(arr[i]);
  }
  return btoa(binary);
}

/**
 * Helper to decode base64 to Uint8Array
 */
function fromBase64(base64: string): Uint8Array {
  const binary = atob(base64);
  const arr = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    arr[i] = binary.charCodeAt(i);
  }
  return arr;
}

/**
 * Serialize encrypted data to a portable format
 * @param data - Encrypted data
 * @returns Base64-encoded string
 */
export function serializeEncryptedData(data: EncryptedData): string {
  const hasAad = data.aad !== undefined;
  const aadLength = hasAad ? data.aad!.length : 0;

  // Format: [1 byte aad flag][4 bytes aad length if has aad][aad if has aad][12 bytes iv][rest is ciphertext]
  const totalLength = 1 + (hasAad ? 4 + aadLength : 0) + 12 + data.ciphertext.length;
  const buffer = new Uint8Array(totalLength);
  let offset = 0;

  // Aad flag
  buffer[offset++] = hasAad ? 1 : 0;

  // Aad length and data if present
  if (hasAad) {
    const view = new DataView(buffer.buffer);
    view.setUint32(offset, aadLength, false);
    offset += 4;
    buffer.set(data.aad!, offset);
    offset += aadLength;
  }

  // IV
  buffer.set(data.iv, offset);
  offset += 12;

  // Ciphertext
  buffer.set(data.ciphertext, offset);

  // Return as base64
  return toBase64(buffer);
}

/**
 * Deserialize encrypted data from portable format
 * @param serialized - Base64-encoded string
 * @returns Encrypted data
 */
export function deserializeEncryptedData(serialized: string): EncryptedData {
  const buffer = fromBase64(serialized);
  let offset = 0;

  // Aad flag
  const hasAad = buffer[offset++] === 1;

  // Aad if present
  let aad: Uint8Array | undefined;
  if (hasAad) {
    const view = new DataView(buffer.buffer);
    const aadLength = view.getUint32(offset, false);
    offset += 4;
    aad = buffer.slice(offset, offset + aadLength);
    offset += aadLength;
  }

  // IV
  const iv = buffer.slice(offset, offset + 12);
  offset += 12;

  // Ciphertext
  const ciphertext = buffer.slice(offset);

  return { iv, ciphertext, aad };
}

/**
 * Get the Web Crypto API in a cross-platform way
 */
function getCrypto(): Crypto {
  // Node.js environment (Node 18+)
  if (typeof globalThis !== 'undefined' && globalThis.crypto) {
    return globalThis.crypto;
  }

  // Browser environment
  if (typeof window !== 'undefined' && window.crypto) {
    return window.crypto;
  }

  // Fallback to Node.js crypto module
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { webcrypto } = require('crypto');
  return webcrypto as unknown as Crypto;
}
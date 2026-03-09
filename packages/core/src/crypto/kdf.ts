/**
 * HKDF (HMAC-based Key Derivation Function) implementation
 * Uses SHA-256 for the hash function
 * Cross-platform compatible using Web Crypto API
 */

/**
 * Result of HKDF extract phase
 */
export interface HKDFExtractResult {
  /** Pseudo-random key */
  prk: Uint8Array;
}

/**
 * Helper to convert Uint8Array to ArrayBuffer
 */
function toArrayBuffer(arr: Uint8Array): ArrayBuffer {
  return arr.buffer.slice(arr.byteOffset, arr.byteOffset + arr.byteLength) as ArrayBuffer;
}

/**
 * HKDF extract phase - extracts a pseudorandom key from the input keying material
 * @param ikm - Input Keying Material (the secret to derive from)
 * @param salt - Optional salt value (recommended to be a random value)
 * @returns Promise resolving to PRK (Pseudo-Random Key)
 */
export async function hkdfExtract(
  ikm: Uint8Array,
  salt: Uint8Array = new Uint8Array(32)
): Promise<Uint8Array> {
  // Validate inputs
  if (ikm.length === 0) {
    throw new Error('IKM cannot be empty');
  }

  // Get the Web Crypto API
  const crypto = getCrypto();

  // Import the salt as an HMAC key
  const saltKey = await crypto.subtle.importKey(
    'raw',
    toArrayBuffer(salt),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  // Compute PRK = HMAC-SHA256(salt, IKM)
  const prk = await crypto.subtle.sign('HMAC', saltKey, toArrayBuffer(ikm));

  return new Uint8Array(prk);
}

/**
 * HKDF expand phase - expands the PRK into one or more output keys
 * @param prk - Pseudo-Random Key from extract phase
 * @param info - Context and application specific information
 * @param length - Length of output keying material in bytes
 * @returns Promise resolving to output keying material
 */
export async function hkdfExpand(
  prk: Uint8Array,
  info: Uint8Array = new Uint8Array(0),
  length: number = 32
): Promise<Uint8Array> {
  // Validate inputs
  if (prk.length === 0) {
    throw new Error('PRK cannot be empty');
  }
  if (length > 255 * 32) {
    // SHA-256 output is 32 bytes, max iterations is 255
    throw new Error('Length too large for HKDF expand');
  }

  const crypto = getCrypto();

  // Import PRK as HMAC key
  const prkKey = await crypto.subtle.importKey(
    'raw',
    toArrayBuffer(prk),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  // Calculate number of iterations needed
  const hashLen = 32; // SHA-256 output length
  const n = Math.ceil(length / hashLen);

  // Build output iteratively: T(0) = empty, T(1) = HMAC(PRK, T(0) | info | 0x01), ...
  const output = new Uint8Array(n * hashLen);
  let previousT = new Uint8Array(0);

  for (let i = 1; i <= n; i++) {
    // T(i) = HMAC(PRK, T(i-1) | info | i)
    const input = new Uint8Array(
      previousT.length + info.length + 1
    );
    input.set(previousT, 0);
    input.set(info, previousT.length);
    input[input.length - 1] = i;

    const t = await crypto.subtle.sign('HMAC', prkKey, toArrayBuffer(input));
    previousT = new Uint8Array(t);
    output.set(previousT, (i - 1) * hashLen);
  }

  return output.slice(0, length);
}

/**
 * Full HKDF function (extract + expand)
 * Derives keying material from input secret using salt and context info
 * @param ikm - Input Keying Material (the secret to derive from)
 * @param salt - Optional salt value (recommended for security)
 * @param info - Context and application specific information
 * @param length - Length of output keying material in bytes
 * @returns Promise resolving to derived keying material
 */
export async function hkdf(
  ikm: Uint8Array,
  salt: Uint8Array = new Uint8Array(32),
  info: Uint8Array = new Uint8Array(0),
  length: number = 32
): Promise<Uint8Array> {
  // Extract phase
  const prk = await hkdfExtract(ikm, salt);

  // Expand phase
  return hkdfExpand(prk, info, length);
}

/**
 * Derive a key for AES-256-GCM encryption from a shared secret
 * @param sharedSecret - The shared secret from X25519 key exchange
 * @param context - Application-specific context string
 * @returns Promise resolving to 32-byte AES key
 */
export async function deriveAESKey(
  sharedSecret: Uint8Array,
  context: string
): Promise<Uint8Array> {
  const encoder = new TextEncoder();
  const info = encoder.encode(context);

  // Derive 32 bytes for AES-256
  return hkdf(sharedSecret, new Uint8Array(32), info, 32);
}

/**
 * Derive multiple keys from a master secret
 * Useful for deriving encryption key, MAC key, etc.
 * @param masterSecret - The master secret (32 bytes)
 * @param keyIds - Array of key identifiers
 * @param keyLength - Length of each derived key in bytes
 * @returns Promise resolving to array of derived keys
 */
export async function deriveMultipleKeys(
  masterSecret: Uint8Array,
  keyIds: string[],
  keyLength: number = 32
): Promise<Uint8Array[]> {
  const encoder = new TextEncoder();
  const keys: Uint8Array[] = [];

  for (let i = 0; i < keyIds.length; i++) {
    const info = encoder.encode(keyIds[i]);
    const key = await hkdf(masterSecret, new Uint8Array(32), info, keyLength);
    keys.push(key);
  }

  return keys;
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
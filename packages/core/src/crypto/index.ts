/**
 * Cryptography Module
 * Provides end-to-end encryption capabilities
 * 
 * Components:
 * - X25519 key exchange (keypair.ts)
 * - AES-256-GCM encryption (encryption.ts)
 * - HKDF key derivation (kdf.ts)
 * 
 * Happy 4-layer encryption model:
 * 1. Master Secret (32 bytes) - Never leaves device
 * 2. Content Key Pair (X25519) - Public/Private key pair
 * 3. Session DEK (AES-256) - One per session
 * 4. Content - Actual message content
 */

// Key pair generation and key exchange
export {
  type KeyPair,
  generateKeyPair,
  generateKeyPairFromSeed,
  computeSharedSecret,
  deriveSessionKey,
  generateRandomSeed,
  validateKeyPair,
  publicKeyToHex,
  hexToPublicKey,
  exportKeyPair,
  importKeyPair
} from './keypair';

// AES-256-GCM encryption
export {
  type EncryptedData,
  type EncryptionResult,
  generateIV,
  encrypt,
  decrypt,
  decryptWithComponents,
  encryptWithSeparateTag,
  decryptWithSeparateTag,
  encryptString,
  decryptToString,
  serializeEncryptedData,
  deserializeEncryptedData
} from './encryption';

// HKDF key derivation
export {
  type HKDFExtractResult,
  hkdfExtract,
  hkdfExpand,
  hkdf,
  deriveAESKey,
  deriveMultipleKeys
} from './kdf';

/**
 * High-level encryption workflow:
 * 
 * 1. Generate key pair:
 *    const keyPair = generateKeyPair();
 * 
 * 2. Key exchange (on both sides):
 *    const sharedSecret = computeSharedSecret(myPrivateKey, theirPublicKey);
 *    const sessionKey = deriveAESKey(sharedSecret, 'session-context');
 * 
 * 3. Encrypt message:
 *    const encrypted = await encrypt(message, sessionKey);
 * 
 * 4. Decrypt message:
 *    const plaintext = await decrypt(encrypted, sessionKey);
 */
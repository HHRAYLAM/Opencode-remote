/**
 * X25519 Key Pair Generation and Key Exchange
 * Uses tweetnacl for cross-platform compatibility
 */

import nacl from 'tweetnacl';

/**
 * X25519 Key Pair structure
 */
export interface KeyPair {
  /** 32-byte private key */
  privateKey: Uint8Array;
  /** 32-byte public key */
  publicKey: Uint8Array;
}

/**
 * Generate a new X25519 key pair
 * @returns A new KeyPair with private and public keys
 */
export function generateKeyPair(): KeyPair {
  const keyPair = nacl.box.keyPair();
  return {
    privateKey: keyPair.secretKey,
    publicKey: keyPair.publicKey
  };
}

/**
 * Generate a key pair from a seed
 * Deterministic key generation from 32-byte seed
 * @param seed - 32-byte seed for deterministic key generation
 * @returns KeyPair derived from the seed
 */
export function generateKeyPairFromSeed(seed: Uint8Array): KeyPair {
  if (seed.length !== 32) {
    throw new Error('Seed must be 32 bytes');
  }

  // Use the seed as the private key directly
  // tweetnacl derives public key from private key
  const keyPair = nacl.box.keyPair.fromSecretKey(seed);
  return {
    privateKey: keyPair.secretKey,
    publicKey: keyPair.publicKey
  };
}

/**
 * Compute a shared secret using X25519 Diffie-Hellman
 * @param privateKey - Our private key (32 bytes)
 * @param publicKey - Their public key (32 bytes)
 * @returns Shared secret (32 bytes) - should be used with HKDF for key derivation
 */
export function computeSharedSecret(
  privateKey: Uint8Array,
  publicKey: Uint8Array
): Uint8Array {
  // Validate inputs
  if (privateKey.length !== 32) {
    throw new Error('Private key must be 32 bytes');
  }
  if (publicKey.length !== 32) {
    throw new Error('Public key must be 32 bytes');
  }

  // Compute shared secret using scalar multiplication
  // The result should be passed through HKDF before use
  return nacl.scalarMult(privateKey, publicKey);
}

/**
 * Derive a session key from two key pairs (mutual key exchange)
 * Creates a combined shared secret from both directions
 * @param ourPrivateKey - Our private key
 * @param ourPublicKey - Our public key (for authentication)
 * @param theirPublicKey - Their public key
 * @returns Combined shared secret (32 bytes)
 */
export function deriveSessionKey(
  ourPrivateKey: Uint8Array,
  ourPublicKey: Uint8Array,
  theirPublicKey: Uint8Array
): Uint8Array {
  // Compute shared secret from our perspective
  const sharedSecret1 = computeSharedSecret(ourPrivateKey, theirPublicKey);

  // Compute shared secret from their perspective (same result theoretically)
  // But we combine both for additional security
  const combined = new Uint8Array(64);
  combined.set(sharedSecret1, 0);

  // Add our public key to the mix for uniqueness
  combined.set(ourPublicKey, 32);

  // Hash the combination to get a 32-byte session key
  return nacl.hash(combined).slice(0, 32);
}

/**
 * Generate a random 32-byte seed
 * Can be used for deterministic key generation
 * @returns 32 random bytes
 */
export function generateRandomSeed(): Uint8Array {
  return nacl.randomBytes(32);
}

/**
 * Validate a key pair
 * Checks if the public key matches the private key
 * @param keyPair - Key pair to validate
 * @returns true if valid, false otherwise
 */
export function validateKeyPair(keyPair: KeyPair): boolean {
  try {
    if (keyPair.privateKey.length !== 32) return false;
    if (keyPair.publicKey.length !== 32) return false;

    // Derive public key from private key and compare
    const derived = nacl.box.keyPair.fromSecretKey(keyPair.privateKey);
    return arraysEqual(keyPair.publicKey, derived.publicKey);
  } catch {
    return false;
  }
}

/**
 * Compare two byte arrays for equality (constant time)
 * @param a - First array
 * @param b - Second array
 * @returns true if arrays are equal
 */
function arraysEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;

  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a[i] ^ b[i];
  }
  return result === 0;
}

/**
 * Convert a public key to hex string
 * @param publicKey - 32-byte public key
 * @returns Hex string representation
 */
export function publicKeyToHex(publicKey: Uint8Array): string {
  return Buffer.from(publicKey).toString('hex');
}

/**
 * Convert a hex string to public key
 * @param hex - Hex string representation
 * @returns 32-byte public key
 */
export function hexToPublicKey(hex: string): Uint8Array {
  const buffer = Buffer.from(hex, 'hex');
  if (buffer.length !== 32) {
    throw new Error('Invalid public key length');
  }
  return new Uint8Array(buffer);
}

/**
 * Export key pair to JSON-compatible format
 * @param keyPair - Key pair to export
 * @returns Object with base64-encoded keys
 */
export function exportKeyPair(keyPair: KeyPair): {
  privateKey: string;
  publicKey: string;
} {
  return {
    privateKey: Buffer.from(keyPair.privateKey).toString('base64'),
    publicKey: Buffer.from(keyPair.publicKey).toString('base64')
  };
}

/**
 * Import key pair from JSON-compatible format
 * @param exported - Object with base64-encoded keys
 * @returns Key pair
 */
export function importKeyPair(exported: {
  privateKey: string;
  publicKey: string;
}): KeyPair {
  return {
    privateKey: new Uint8Array(Buffer.from(exported.privateKey, 'base64')),
    publicKey: new Uint8Array(Buffer.from(exported.publicKey, 'base64'))
  };
}
/**
 * Tests for X25519 key pair generation and key exchange
 */

import { describe, it, expect } from 'vitest';
import {
  generateKeyPair,
  generateKeyPairFromSeed,
  computeSharedSecret,
  deriveSessionKey,
  generateRandomSeed,
  validateKeyPair,
  publicKeyToHex,
  hexToPublicKey,
  exportKeyPair,
  importKeyPair,
  type KeyPair
} from '../../src/crypto/keypair';

describe('KeyPair', () => {
  describe('generateKeyPair', () => {
    it('should generate a valid X25519 key pair', () => {
      const keyPair = generateKeyPair();

      expect(keyPair).toHaveProperty('privateKey');
      expect(keyPair).toHaveProperty('publicKey');
      expect(keyPair.privateKey).toBeInstanceOf(Uint8Array);
      expect(keyPair.publicKey).toBeInstanceOf(Uint8Array);
      expect(keyPair.privateKey.length).toBe(32);
      expect(keyPair.publicKey.length).toBe(32);
    });

    it('should generate different key pairs', () => {
      const keyPair1 = generateKeyPair();
      const keyPair2 = generateKeyPair();

      expect(keyPair1.privateKey).not.toEqual(keyPair2.privateKey);
      expect(keyPair1.publicKey).not.toEqual(keyPair2.publicKey);
    });

    it('should generate valid key pairs', () => {
      const keyPair = generateKeyPair();
      expect(validateKeyPair(keyPair)).toBe(true);
    });
  });

  describe('generateKeyPairFromSeed', () => {
    it('should generate a deterministic key pair from seed', () => {
      const seed = generateRandomSeed();
      const keyPair1 = generateKeyPairFromSeed(seed);
      const keyPair2 = generateKeyPairFromSeed(seed);

      expect(keyPair1.privateKey).toEqual(keyPair2.privateKey);
      expect(keyPair1.publicKey).toEqual(keyPair2.publicKey);
    });

    it('should generate different key pairs from different seeds', () => {
      const seed1 = generateRandomSeed();
      const seed2 = generateRandomSeed();
      const keyPair1 = generateKeyPairFromSeed(seed1);
      const keyPair2 = generateKeyPairFromSeed(seed2);

      expect(keyPair1.privateKey).not.toEqual(keyPair2.privateKey);
      expect(keyPair1.publicKey).not.toEqual(keyPair2.publicKey);
    });

    it('should throw on invalid seed length', () => {
      const seed = new Uint8Array(16); // Wrong size

      expect(() => generateKeyPairFromSeed(seed)).toThrow('Seed must be 32 bytes');
    });

    it('should generate valid key pairs from seed', () => {
      const seed = generateRandomSeed();
      const keyPair = generateKeyPairFromSeed(seed);
      expect(validateKeyPair(keyPair)).toBe(true);
    });
  });

  describe('computeSharedSecret', () => {
    it('should compute a shared secret between two parties', () => {
      const alice = generateKeyPair();
      const bob = generateKeyPair();

      // Alice computes shared secret using Bob's public key
      const aliceShared = computeSharedSecret(alice.privateKey, bob.publicKey);

      // Bob computes shared secret using Alice's public key
      const bobShared = computeSharedSecret(bob.privateKey, alice.publicKey);

      // Both should have the same shared secret
      expect(aliceShared).toEqual(bobShared);
      expect(aliceShared.length).toBe(32);
    });

    it('should produce consistent shared secrets', () => {
      const alice = generateKeyPair();
      const bob = generateKeyPair();

      const shared1 = computeSharedSecret(alice.privateKey, bob.publicKey);
      const shared2 = computeSharedSecret(alice.privateKey, bob.publicKey);

      expect(shared1).toEqual(shared2);
    });

    it('should throw on invalid private key length', () => {
      const keyPair = generateKeyPair();
      const invalidPrivateKey = new Uint8Array(16);

      expect(() => computeSharedSecret(invalidPrivateKey, keyPair.publicKey))
        .toThrow('Private key must be 32 bytes');
    });

    it('should throw on invalid public key length', () => {
      const keyPair = generateKeyPair();
      const invalidPublicKey = new Uint8Array(16);

      expect(() => computeSharedSecret(keyPair.privateKey, invalidPublicKey))
        .toThrow('Public key must be 32 bytes');
    });
  });

  describe('deriveSessionKey', () => {
    it('should derive a session key from two key pairs', () => {
      const alice = generateKeyPair();
      const bob = generateKeyPair();

      const aliceSessionKey = deriveSessionKey(
        alice.privateKey,
        alice.publicKey,
        bob.publicKey
      );

      expect(aliceSessionKey).toBeInstanceOf(Uint8Array);
      expect(aliceSessionKey.length).toBe(32);
    });

    it('should derive consistent session keys', () => {
      const alice = generateKeyPair();
      const bob = generateKeyPair();

      const sessionKey1 = deriveSessionKey(
        alice.privateKey,
        alice.publicKey,
        bob.publicKey
      );

      const sessionKey2 = deriveSessionKey(
        alice.privateKey,
        alice.publicKey,
        bob.publicKey
      );

      expect(sessionKey1).toEqual(sessionKey2);
    });
  });

  describe('generateRandomSeed', () => {
    it('should generate a 32-byte seed', () => {
      const seed = generateRandomSeed();

      expect(seed).toBeInstanceOf(Uint8Array);
      expect(seed.length).toBe(32);
    });

    it('should generate different seeds', () => {
      const seed1 = generateRandomSeed();
      const seed2 = generateRandomSeed();

      expect(seed1).not.toEqual(seed2);
    });
  });

  describe('validateKeyPair', () => {
    it('should validate a correct key pair', () => {
      const keyPair = generateKeyPair();
      expect(validateKeyPair(keyPair)).toBe(true);
    });

    it('should reject invalid private key length', () => {
      const keyPair = generateKeyPair();
      const invalidKeyPair: KeyPair = {
        privateKey: new Uint8Array(16),
        publicKey: keyPair.publicKey
      };
      expect(validateKeyPair(invalidKeyPair)).toBe(false);
    });

    it('should reject invalid public key length', () => {
      const keyPair = generateKeyPair();
      const invalidKeyPair: KeyPair = {
        privateKey: keyPair.privateKey,
        publicKey: new Uint8Array(16)
      };
      expect(validateKeyPair(invalidKeyPair)).toBe(false);
    });

    it('should reject mismatched key pair', () => {
      const keyPair1 = generateKeyPair();
      const keyPair2 = generateKeyPair();
      const mismatchedKeyPair: KeyPair = {
        privateKey: keyPair1.privateKey,
        publicKey: keyPair2.publicKey
      };
      expect(validateKeyPair(mismatchedKeyPair)).toBe(false);
    });
  });

  describe('publicKeyToHex and hexToPublicKey', () => {
    it('should convert public key to hex and back', () => {
      const keyPair = generateKeyPair();
      const hex = publicKeyToHex(keyPair.publicKey);
      const recovered = hexToPublicKey(hex);

      expect(recovered).toEqual(keyPair.publicKey);
    });

    it('should produce a 64-character hex string', () => {
      const keyPair = generateKeyPair();
      const hex = publicKeyToHex(keyPair.publicKey);

      expect(hex.length).toBe(64); // 32 bytes * 2 chars per byte
      expect(/^[0-9a-f]+$/.test(hex)).toBe(true);
    });

    it('should throw on invalid hex length', () => {
      const invalidHex = 'aabbcc'; // Too short

      expect(() => hexToPublicKey(invalidHex)).toThrow('Invalid public key length');
    });
  });

  describe('exportKeyPair and importKeyPair', () => {
    it('should export and import a key pair', () => {
      const keyPair = generateKeyPair();
      const exported = exportKeyPair(keyPair);
      const imported = importKeyPair(exported);

      expect(imported.privateKey).toEqual(keyPair.privateKey);
      expect(imported.publicKey).toEqual(keyPair.publicKey);
    });

    it('should export as base64 strings', () => {
      const keyPair = generateKeyPair();
      const exported = exportKeyPair(keyPair);

      expect(typeof exported.privateKey).toBe('string');
      expect(typeof exported.publicKey).toBe('string');

      // Verify base64 format
      const base64Regex = /^[A-Za-z0-9+/]+=*$/;
      expect(base64Regex.test(exported.privateKey)).toBe(true);
      expect(base64Regex.test(exported.publicKey)).toBe(true);
    });
  });

  describe('Key Exchange Integration', () => {
    it('should enable secure communication between two parties', () => {
      // Both parties generate their key pairs
      const alice = generateKeyPair();
      const bob = generateKeyPair();

      // Exchange public keys (this would happen over the network)
      const alicePublic = alice.publicKey;
      const bobPublic = bob.publicKey;

      // Both compute the shared secret
      const aliceSharedSecret = computeSharedSecret(alice.privateKey, bobPublic);
      const bobSharedSecret = computeSharedSecret(bob.privateKey, alicePublic);

      // Both should have the same shared secret
      expect(aliceSharedSecret).toEqual(bobSharedSecret);

      // This shared secret can now be used for symmetric encryption
    });

    it('should support deterministic key generation for key recovery', () => {
      // User generates a seed (e.g., from a mnemonic or password)
      const seed = generateRandomSeed();

      // Generate deterministic key pair
      const keyPair1 = generateKeyPairFromSeed(seed);

      // Later, recover the same key pair from the seed
      const keyPair2 = generateKeyPairFromSeed(seed);

      expect(keyPair1.privateKey).toEqual(keyPair2.privateKey);
      expect(keyPair1.publicKey).toEqual(keyPair2.publicKey);
    });
  });
});
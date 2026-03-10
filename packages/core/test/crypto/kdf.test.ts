/**
 * Tests for HKDF key derivation
 */

import { describe, it, expect } from 'vitest';
import {
  hkdfExtract,
  hkdfExpand,
  hkdf,
  deriveAESKey,
  deriveMultipleKeys
} from '../../src/crypto/kdf';

describe('HKDF', () => {
  describe('hkdfExtract', () => {
    it('should extract a PRK from IKM', async () => {
      const ikm = new Uint8Array(32).fill(1);
      const salt = new Uint8Array(32).fill(2);

      const prk = await hkdfExtract(ikm, salt);

      expect(prk).toBeInstanceOf(Uint8Array);
      expect(prk.length).toBe(32); // SHA-256 output
    });

    it('should produce consistent results with same inputs', async () => {
      const ikm = new Uint8Array(32).fill(1);
      const salt = new Uint8Array(32).fill(2);

      const prk1 = await hkdfExtract(ikm, salt);
      const prk2 = await hkdfExtract(ikm, salt);

      expect(prk1).toEqual(prk2);
    });

    it('should produce different results with different IKM', async () => {
      const ikm1 = new Uint8Array(32).fill(1);
      const ikm2 = new Uint8Array(32).fill(2);
      const salt = new Uint8Array(32).fill(3);

      const prk1 = await hkdfExtract(ikm1, salt);
      const prk2 = await hkdfExtract(ikm2, salt);

      expect(prk1).not.toEqual(prk2);
    });

    it('should produce different results with different salt', async () => {
      const ikm = new Uint8Array(32).fill(1);
      const salt1 = new Uint8Array(32).fill(2);
      const salt2 = new Uint8Array(32).fill(3);

      const prk1 = await hkdfExtract(ikm, salt1);
      const prk2 = await hkdfExtract(ikm, salt2);

      expect(prk1).not.toEqual(prk2);
    });

    it('should use default zero salt when not provided', async () => {
      const ikm = new Uint8Array(32).fill(1);

      const prk = await hkdfExtract(ikm);

      expect(prk).toBeInstanceOf(Uint8Array);
      expect(prk.length).toBe(32);
    });

    it('should throw on empty IKM', async () => {
      const ikm = new Uint8Array(0);
      const salt = new Uint8Array(32);

      await expect(hkdfExtract(ikm, salt)).rejects.toThrow('IKM cannot be empty');
    });

    it('should work with non-32-byte IKM', async () => {
      const ikm = new Uint8Array(16).fill(1);
      const salt = new Uint8Array(32).fill(2);

      const prk = await hkdfExtract(ikm, salt);

      expect(prk.length).toBe(32);
    });
  });

  describe('hkdfExpand', () => {
    it('should expand PRK into output keying material', async () => {
      const prk = new Uint8Array(32).fill(1);
      const info = new TextEncoder().encode('test-context');

      const okm = await hkdfExpand(prk, info, 32);

      expect(okm).toBeInstanceOf(Uint8Array);
      expect(okm.length).toBe(32);
    });

    it('should produce consistent results', async () => {
      const prk = new Uint8Array(32).fill(1);
      const info = new TextEncoder().encode('test-context');

      const okm1 = await hkdfExpand(prk, info, 32);
      const okm2 = await hkdfExpand(prk, info, 32);

      expect(okm1).toEqual(okm2);
    });

    it('should produce different results with different info', async () => {
      const prk = new Uint8Array(32).fill(1);
      const info1 = new TextEncoder().encode('context-1');
      const info2 = new TextEncoder().encode('context-2');

      const okm1 = await hkdfExpand(prk, info1, 32);
      const okm2 = await hkdfExpand(prk, info2, 32);

      expect(okm1).not.toEqual(okm2);
    });

    it('should support variable length output', async () => {
      const prk = new Uint8Array(32).fill(1);
      const info = new TextEncoder().encode('test');

      const okm16 = await hkdfExpand(prk, info, 16);
      const okm32 = await hkdfExpand(prk, info, 32);
      const okm64 = await hkdfExpand(prk, info, 64);

      expect(okm16.length).toBe(16);
      expect(okm32.length).toBe(32);
      expect(okm64.length).toBe(64);
    });

    it('should work with empty info', async () => {
      const prk = new Uint8Array(32).fill(1);

      const okm = await hkdfExpand(prk, new Uint8Array(0), 32);

      expect(okm.length).toBe(32);
    });

    it('should throw on empty PRK', async () => {
      const prk = new Uint8Array(0);
      const info = new TextEncoder().encode('test');

      await expect(hkdfExpand(prk, info, 32)).rejects.toThrow('PRK cannot be empty');
    });

    it('should throw on too large length', async () => {
      const prk = new Uint8Array(32).fill(1);
      const info = new TextEncoder().encode('test');

      // Max is 255 * 32 = 8160 bytes
      await expect(hkdfExpand(prk, info, 8161)).rejects.toThrow('Length too large');
    });
  });

  describe('hkdf', () => {
    it('should perform full HKDF extract and expand', async () => {
      const ikm = new Uint8Array(32).fill(1);
      const salt = new Uint8Array(32).fill(2);
      const info = new TextEncoder().encode('test-context');

      const okm = await hkdf(ikm, salt, info, 32);

      expect(okm).toBeInstanceOf(Uint8Array);
      expect(okm.length).toBe(32);
    });

    it('should be equivalent to separate extract and expand', async () => {
      const ikm = new Uint8Array(32).fill(1);
      const salt = new Uint8Array(32).fill(2);
      const info = new TextEncoder().encode('test-context');

      const okmDirect = await hkdf(ikm, salt, info, 32);

      const prk = await hkdfExtract(ikm, salt);
      const okmSeparate = await hkdfExpand(prk, info, 32);

      expect(okmDirect).toEqual(okmSeparate);
    });

    it('should use default parameters', async () => {
      const ikm = new Uint8Array(32).fill(1);

      const okm = await hkdf(ikm);

      expect(okm.length).toBe(32);
    });
  });

  describe('deriveAESKey', () => {
    it('should derive a 32-byte AES key from shared secret', async () => {
      const sharedSecret = new Uint8Array(32).fill(1);
      const context = 'encryption-key';

      const key = await deriveAESKey(sharedSecret, context);

      expect(key).toBeInstanceOf(Uint8Array);
      expect(key.length).toBe(32);
    });

    it('should derive different keys for different contexts', async () => {
      const sharedSecret = new Uint8Array(32).fill(1);

      const key1 = await deriveAESKey(sharedSecret, 'context-1');
      const key2 = await deriveAESKey(sharedSecret, 'context-2');

      expect(key1).not.toEqual(key2);
    });

    it('should derive same key for same inputs', async () => {
      const sharedSecret = new Uint8Array(32).fill(1);
      const context = 'test-context';

      const key1 = await deriveAESKey(sharedSecret, context);
      const key2 = await deriveAESKey(sharedSecret, context);

      expect(key1).toEqual(key2);
    });
  });

  describe('deriveMultipleKeys', () => {
    it('should derive multiple keys from master secret', async () => {
      const masterSecret = new Uint8Array(32).fill(1);
      const keyIds = ['encryption', 'mac', 'iv'];

      const keys = await deriveMultipleKeys(masterSecret, keyIds);

      expect(keys.length).toBe(3);
      expect(keys[0].length).toBe(32);
      expect(keys[1].length).toBe(32);
      expect(keys[2].length).toBe(32);
    });

    it('should derive different keys for each ID', async () => {
      const masterSecret = new Uint8Array(32).fill(1);
      const keyIds = ['key-a', 'key-b', 'key-c'];

      const keys = await deriveMultipleKeys(masterSecret, keyIds);

      // All keys should be different
      expect(keys[0]).not.toEqual(keys[1]);
      expect(keys[1]).not.toEqual(keys[2]);
      expect(keys[0]).not.toEqual(keys[2]);
    });

    it('should support custom key length', async () => {
      const masterSecret = new Uint8Array(32).fill(1);
      const keyIds = ['key-1', 'key-2'];

      const keys = await deriveMultipleKeys(masterSecret, keyIds, 16);

      expect(keys[0].length).toBe(16);
      expect(keys[1].length).toBe(16);
    });

    it('should derive same keys for same inputs', async () => {
      const masterSecret = new Uint8Array(32).fill(1);
      const keyIds = ['key-a', 'key-b'];

      const keys1 = await deriveMultipleKeys(masterSecret, keyIds);
      const keys2 = await deriveMultipleKeys(masterSecret, keyIds);

      expect(keys1[0]).toEqual(keys2[0]);
      expect(keys1[1]).toEqual(keys2[1]);
    });
  });

  describe('RFC 5869 Test Vectors', () => {
    // Test vector from RFC 5869 Appendix A.1
    it('should match RFC 5869 test vector A.1', async () => {
      // IKM = 0x0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b (22 bytes)
      const ikm = new Uint8Array([
        0x0b, 0x0b, 0x0b, 0x0b, 0x0b, 0x0b, 0x0b, 0x0b,
        0x0b, 0x0b, 0x0b, 0x0b, 0x0b, 0x0b, 0x0b, 0x0b,
        0x0b, 0x0b, 0x0b, 0x0b, 0x0b, 0x0b
      ]);

      // Salt = 0x000102030405060708090a0b0c (13 bytes)
      const salt = new Uint8Array([
        0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07,
        0x08, 0x09, 0x0a, 0x0b, 0x0c
      ]);

      // Info = 0xf0f1f2f3f4f5f6f7f8f9 (10 bytes)
      const info = new Uint8Array([
        0xf0, 0xf1, 0xf2, 0xf3, 0xf4, 0xf5, 0xf6, 0xf7,
        0xf8, 0xf9
      ]);

      // L = 42
      const length = 42;

      // OKM = 0x3cb25f25faac... (42 bytes)
      const expectedOkm = new Uint8Array([
        0x3c, 0xb2, 0x5f, 0x25, 0xfa, 0xac, 0xd5, 0x7a,
        0x90, 0x43, 0x4f, 0x64, 0xd0, 0x36, 0x2f, 0x2a,
        0x2d, 0x2d, 0x0a, 0x90, 0xcf, 0x1a, 0x5a, 0x4c,
        0x5d, 0xb0, 0x2d, 0x56, 0xec, 0xc4, 0xc5, 0xbf,
        0x34, 0x00, 0x72, 0x08, 0xd5, 0xb8, 0x87, 0x18,
        0x58, 0x65
      ]);

      const okm = await hkdf(ikm, salt, info, length);

      expect(okm).toEqual(expectedOkm);
    });
  });
});
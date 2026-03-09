/**
 * Tests for AES-256-GCM encryption
 */

import { describe, it, expect } from 'vitest';
import nacl from 'tweetnacl';
import {
  generateIV,
  encrypt,
  decrypt,
  decryptWithComponents,
  encryptWithSeparateTag,
  decryptWithSeparateTag,
  encryptString,
  decryptToString,
  serializeEncryptedData,
  deserializeEncryptedData,
  type EncryptedData
} from '../../src/crypto/encryption';

describe('Encryption', () => {
  // Helper to generate a random 32-byte key
  const generateKey = (): Uint8Array => nacl.randomBytes(32);

  describe('generateIV', () => {
    it('should generate a 12-byte IV by default', () => {
      const iv = generateIV();

      expect(iv).toBeInstanceOf(Uint8Array);
      expect(iv.length).toBe(12);
    });

    it('should generate a custom length IV', () => {
      const iv = generateIV(16);

      expect(iv.length).toBe(16);
    });

    it('should generate different IVs', () => {
      const iv1 = generateIV();
      const iv2 = generateIV();

      expect(iv1).not.toEqual(iv2);
    });
  });

  describe('encrypt and decrypt', () => {
    it('should encrypt and decrypt data', async () => {
      const plaintext = new TextEncoder().encode('Hello, World!');
      const key = generateKey();

      const encrypted = await encrypt(plaintext, key);
      const decrypted = await decrypt(encrypted, key);

      expect(decrypted).toEqual(plaintext);
    });

    it('should produce different ciphertexts for same plaintext', async () => {
      const plaintext = new TextEncoder().encode('Hello, World!');
      const key = generateKey();

      const encrypted1 = await encrypt(plaintext, key);
      const encrypted2 = await encrypt(plaintext, key);

      // Different IVs should produce different ciphertexts
      expect(encrypted1.iv).not.toEqual(encrypted2.iv);
      expect(encrypted1.ciphertext).not.toEqual(encrypted2.ciphertext);
    });

    it('should use provided IV', async () => {
      const plaintext = new TextEncoder().encode('Hello, World!');
      const key = generateKey();
      const iv = generateIV();

      const encrypted = await encrypt(plaintext, key, iv);

      expect(encrypted.iv).toEqual(iv);
    });

    it('should encrypt empty data', async () => {
      const plaintext = new Uint8Array(0);
      const key = generateKey();

      const encrypted = await encrypt(plaintext, key);
      const decrypted = await decrypt(encrypted, key);

      expect(decrypted.length).toBe(0);
    });

    it('should encrypt large data', async () => {
      const plaintext = nacl.randomBytes(10000); // 10KB
      const key = generateKey();

      const encrypted = await encrypt(plaintext, key);
      const decrypted = await decrypt(encrypted, key);

      expect(decrypted).toEqual(plaintext);
    });

    it('should fail with wrong key', async () => {
      const plaintext = new TextEncoder().encode('Hello, World!');
      const key1 = generateKey();
      const key2 = generateKey();

      const encrypted = await encrypt(plaintext, key1);

      await expect(decrypt(encrypted, key2)).rejects.toThrow('Decryption failed');
    });

    it('should throw on invalid key length', async () => {
      const plaintext = new TextEncoder().encode('Hello');
      const key = new Uint8Array(16); // Wrong size

      await expect(encrypt(plaintext, key)).rejects.toThrow('Key must be 32 bytes');
    });

    it('should throw on invalid IV length', async () => {
      const plaintext = new TextEncoder().encode('Hello');
      const key = generateKey();
      const iv = new Uint8Array(8); // Wrong size

      await expect(encrypt(plaintext, key, iv)).rejects.toThrow('IV must be 12 bytes');
    });
  });

  describe('Additional Authenticated Data (AAD)', () => {
    it('should encrypt with AAD', async () => {
      const plaintext = new TextEncoder().encode('Hello, World!');
      const key = generateKey();
      const aad = new TextEncoder().encode('additional-data');

      const encrypted = await encrypt(plaintext, key, undefined, aad);
      const decrypted = await decrypt(encrypted, key);

      expect(decrypted).toEqual(plaintext);
    });

    it('should fail decryption with wrong AAD', async () => {
      const plaintext = new TextEncoder().encode('Hello, World!');
      const key = generateKey();
      const aad = new TextEncoder().encode('correct-aad');

      const encrypted = await encrypt(plaintext, key, undefined, aad);

      // Try to decrypt with wrong AAD
      const wrongAadEncrypted: EncryptedData = {
        ...encrypted,
        aad: new TextEncoder().encode('wrong-aad')
      };

      await expect(decrypt(wrongAadEncrypted, key)).rejects.toThrow('Decryption failed');
    });
  });

  describe('decryptWithComponents', () => {
    it('should decrypt with individual components', async () => {
      const plaintext = new TextEncoder().encode('Hello, World!');
      const key = generateKey();
      const iv = generateIV();

      const encrypted = await encrypt(plaintext, key, iv);

      const decrypted = await decryptWithComponents(
        encrypted.ciphertext,
        key,
        encrypted.iv,
        encrypted.aad
      );

      expect(decrypted).toEqual(plaintext);
    });
  });

  describe('encryptWithSeparateTag and decryptWithSeparateTag', () => {
    it('should encrypt and decrypt with separate tag', async () => {
      const plaintext = new TextEncoder().encode('Hello, World!');
      const key = generateKey();

      const result = await encryptWithSeparateTag(plaintext, key);

      expect(result.iv).toBeInstanceOf(Uint8Array);
      expect(result.iv.length).toBe(12);
      expect(result.data).toBeInstanceOf(Uint8Array);
      expect(result.tag).toBeInstanceOf(Uint8Array);
      expect(result.tag.length).toBe(16);

      const decrypted = await decryptWithSeparateTag(
        result.data,
        key,
        result.iv,
        result.tag
      );

      expect(decrypted).toEqual(plaintext);
    });

    it('should fail with wrong tag', async () => {
      const plaintext = new TextEncoder().encode('Hello, World!');
      const key = generateKey();

      const result = await encryptWithSeparateTag(plaintext, key);
      const wrongTag = nacl.randomBytes(16);

      await expect(
        decryptWithSeparateTag(result.data, key, result.iv, wrongTag)
      ).rejects.toThrow('Decryption failed');
    });

    it('should throw on invalid tag length', async () => {
      const plaintext = new TextEncoder().encode('Hello');
      const key = generateKey();
      const iv = generateIV();
      const wrongTag = new Uint8Array(8);

      await expect(
        decryptWithSeparateTag(plaintext, key, iv, wrongTag)
      ).rejects.toThrow('Tag must be 16 bytes');
    });
  });

  describe('encryptString and decryptToString', () => {
    it('should encrypt and decrypt strings', async () => {
      const text = 'Hello, 世界! 🌍';
      const key = generateKey();

      const encrypted = await encryptString(text, key);
      const decrypted = await decryptToString(encrypted, key);

      expect(decrypted).toBe(text);
    });

    it('should handle empty strings', async () => {
      const text = '';
      const key = generateKey();

      const encrypted = await encryptString(text, key);
      const decrypted = await decryptToString(encrypted, key);

      expect(decrypted).toBe(text);
    });

    it('should handle long strings', async () => {
      const text = 'A'.repeat(10000);
      const key = generateKey();

      const encrypted = await encryptString(text, key);
      const decrypted = await decryptToString(encrypted, key);

      expect(decrypted).toBe(text);
    });
  });

  describe('serializeEncryptedData and deserializeEncryptedData', () => {
    it('should serialize and deserialize encrypted data', async () => {
      const plaintext = new TextEncoder().encode('Hello, World!');
      const key = generateKey();

      const encrypted = await encrypt(plaintext, key);
      const serialized = serializeEncryptedData(encrypted);
      const deserialized = deserializeEncryptedData(serialized);

      expect(deserialized.iv).toEqual(encrypted.iv);
      expect(deserialized.ciphertext).toEqual(encrypted.ciphertext);
    });

    it('should serialize and deserialize with AAD', async () => {
      const plaintext = new TextEncoder().encode('Hello, World!');
      const key = generateKey();
      const aad = new TextEncoder().encode('additional-data');

      const encrypted = await encrypt(plaintext, key, undefined, aad);
      const serialized = serializeEncryptedData(encrypted);
      const deserialized = deserializeEncryptedData(serialized);

      expect(deserialized.iv).toEqual(encrypted.iv);
      expect(deserialized.ciphertext).toEqual(encrypted.ciphertext);
      expect(deserialized.aad).toEqual(encrypted.aad);
    });

    it('should produce base64 string', async () => {
      const plaintext = new TextEncoder().encode('Hello');
      const key = generateKey();

      const encrypted = await encrypt(plaintext, key);
      const serialized = serializeEncryptedData(encrypted);

      expect(typeof serialized).toBe('string');
      expect(/^[A-Za-z0-9+/]+=*$/.test(serialized)).toBe(true);
    });

    it('should round-trip correctly', async () => {
      const plaintext = new TextEncoder().encode('Test message for round-trip');
      const key = generateKey();

      const encrypted = await encrypt(plaintext, key);
      const serialized = serializeEncryptedData(encrypted);
      const deserialized = deserializeEncryptedData(serialized);

      const decrypted = await decrypt(deserialized, key);

      expect(decrypted).toEqual(plaintext);
    });
  });

  describe('Integration Tests', () => {
    it('should work with full encryption workflow', async () => {
      // Simulate a full encryption workflow

      // 1. Generate a key (in real use, this would come from HKDF)
      const key = generateKey();

      // 2. Encrypt a message
      const message = 'This is a secret message';
      const encrypted = await encryptString(message, key);

      // 3. Serialize for transmission
      const serialized = serializeEncryptedData(encrypted);

      // 4. Deserialize on receiving end
      const received = deserializeEncryptedData(serialized);

      // 5. Decrypt the message
      const decrypted = await decryptToString(received, key);

      expect(decrypted).toBe(message);
    });

    it('should work with multiple messages using same key', async () => {
      const key = generateKey();
      const messages = ['Message 1', 'Message 2', 'Message 3'];

      const encryptedMessages = await Promise.all(
        messages.map(msg => encryptString(msg, key))
      );

      // Each should have different IV
      const ivs = encryptedMessages.map(e => e.iv);
      for (let i = 0; i < ivs.length; i++) {
        for (let j = i + 1; j < ivs.length; j++) {
          expect(ivs[i]).not.toEqual(ivs[j]);
        }
      }

      // Decrypt all
      const decrypted = await Promise.all(
        encryptedMessages.map(e => decryptToString(e, key))
      );

      expect(decrypted).toEqual(messages);
    });

    it('should provide integrity protection', async () => {
      const plaintext = new TextEncoder().encode('Original message');
      const key = generateKey();

      const encrypted = await encrypt(plaintext, key);

      // Tamper with ciphertext
      const tamperedCiphertext = new Uint8Array(encrypted.ciphertext);
      tamperedCiphertext[0] ^= 1; // Flip a bit

      const tamperedEncrypted: EncryptedData = {
        ...encrypted,
        ciphertext: tamperedCiphertext
      };

      // Decryption should fail
      await expect(decrypt(tamperedEncrypted, key)).rejects.toThrow('Decryption failed');
    });

    it('should provide integrity protection for IV', async () => {
      const plaintext = new TextEncoder().encode('Original message');
      const key = generateKey();

      const encrypted = await encrypt(plaintext, key);

      // Tamper with IV
      const tamperedIV = new Uint8Array(encrypted.iv);
      tamperedIV[0] ^= 1; // Flip a bit

      const tamperedEncrypted: EncryptedData = {
        ...encrypted,
        iv: tamperedIV
      };

      // Decryption should fail
      await expect(decrypt(tamperedEncrypted, key)).rejects.toThrow('Decryption failed');
    });
  });
});
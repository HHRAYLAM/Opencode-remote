import 'dart:typed_data';
import 'package:flutter_test/flutter_test.dart';
import 'package:opencode_remote/opencode_remote.dart';

void main() {
  group('CryptoUtils', () {
    group('KeyPair Generation', () {
      test('should generate a valid X25519 key pair', () async {
        final keyPair = await CryptoUtils.generateKeyPair();

        expect(keyPair.privateKey.length, 32);
        expect(keyPair.publicKey.length, 32);
      });

      test('should generate different key pairs', () async {
        final keyPair1 = await CryptoUtils.generateKeyPair();
        final keyPair2 = await CryptoUtils.generateKeyPair();

        expect(keyPair1.privateKey, isNot(equals(keyPair2.privateKey)));
        expect(keyPair1.publicKey, isNot(equals(keyPair2.publicKey)));
      });

      test('should generate deterministic key pair from seed', () async {
        final seed = Uint8List.fromList(
          List.generate(32, (i) => i),
        );

        final keyPair1 = await CryptoUtils.generateKeyPairFromSeed(seed);
        final keyPair2 = await CryptoUtils.generateKeyPairFromSeed(seed);

        expect(keyPair1.privateKey, equals(keyPair2.privateKey));
        expect(keyPair1.publicKey, equals(keyPair2.publicKey));
      });

      test('should reject invalid seed length', () async {
        final invalidSeed = Uint8List(16);

        expect(
          () => CryptoUtils.generateKeyPairFromSeed(invalidSeed),
          throwsArgumentError,
        );
      });
    });

    group('Shared Secret', () {
      test('should compute shared secret', () async {
        final aliceKeyPair = await CryptoUtils.generateKeyPair();
        final bobKeyPair = await CryptoUtils.generateKeyPair();

        final aliceSecret = await CryptoUtils.computeSharedSecret(
          aliceKeyPair.privateKey,
          bobKeyPair.publicKey,
        );

        final bobSecret = await CryptoUtils.computeSharedSecret(
          bobKeyPair.privateKey,
          aliceKeyPair.publicKey,
        );

        // Both should derive the same shared secret
        expect(aliceSecret.length, 32);
        expect(bobSecret.length, 32);
        expect(aliceSecret, equals(bobSecret));
      });

      test('should reject invalid private key length', () async {
        final keyPair = await CryptoUtils.generateKeyPair();
        final invalidPrivateKey = Uint8List(16);

        expect(
          () => CryptoUtils.computeSharedSecret(
            invalidPrivateKey,
            keyPair.publicKey,
          ),
          throwsArgumentError,
        );
      });

      test('should reject invalid public key length', () async {
        final keyPair = await CryptoUtils.generateKeyPair();
        final invalidPublicKey = Uint8List(16);

        expect(
          () => CryptoUtils.computeSharedSecret(
            keyPair.privateKey,
            invalidPublicKey,
          ),
          throwsArgumentError,
        );
      });
    });

    group('AES-256-GCM Encryption', () {
      test('should encrypt and decrypt data', () async {
        final key = CryptoUtils.randomBytes(32);
        final plaintext = Uint8List.fromList([1, 2, 3, 4, 5]);

        final encrypted = await CryptoUtils.encrypt(plaintext, key);
        final decrypted = await CryptoUtils.decrypt(encrypted, key);

        expect(decrypted, equals(plaintext));
      });

      test('should encrypt and decrypt string', () async {
        final key = CryptoUtils.randomBytes(32);
        const text = 'Hello, World!';

        final encrypted = await CryptoUtils.encryptString(text, key);
        final decrypted = await CryptoUtils.decryptToString(encrypted, key);

        expect(decrypted, equals(text));
      });

      test('should use custom IV', () async {
        final key = CryptoUtils.randomBytes(32);
        final plaintext = Uint8List.fromList([1, 2, 3, 4, 5]);
        final customIV = CryptoUtils.generateIV(12);

        final encrypted = await CryptoUtils.encrypt(plaintext, key, customIV);
        expect(encrypted.iv, equals(customIV));
      });

      test('should include AAD in encryption', () async {
        final key = CryptoUtils.randomBytes(32);
        final plaintext = Uint8List.fromList([1, 2, 3, 4, 5]);
        final aad = Uint8List.fromList([10, 20, 30]);

        final encrypted = await CryptoUtils.encrypt(plaintext, key, null, aad);
        final decrypted = await CryptoUtils.decrypt(encrypted, key);

        expect(decrypted, equals(plaintext));
      });

      test('should reject invalid key length', () async {
        final invalidKey = Uint8List(16);
        final plaintext = Uint8List.fromList([1, 2, 3, 4, 5]);

        expect(
          () => CryptoUtils.encrypt(plaintext, invalidKey),
          throwsArgumentError,
        );
      });

      test('should reject invalid IV length', () async {
        final key = CryptoUtils.randomBytes(32);
        final plaintext = Uint8List.fromList([1, 2, 3, 4, 5]);
        final invalidIV = Uint8List(8);

        expect(
          () => CryptoUtils.encrypt(plaintext, key, invalidIV),
          throwsArgumentError,
        );
      });

      test('should fail decryption with wrong key', () async {
        final key = CryptoUtils.randomBytes(32);
        final wrongKey = CryptoUtils.randomBytes(32);
        final plaintext = Uint8List.fromList([1, 2, 3, 4, 5]);

        final encrypted = await CryptoUtils.encrypt(plaintext, key);

        expect(
          () => CryptoUtils.decrypt(encrypted, wrongKey),
          throwsArgumentError,
        );
      });

      test('should generate random IV', () {
        final iv1 = CryptoUtils.generateIV();
        final iv2 = CryptoUtils.generateIV();

        expect(iv1.length, 12);
        expect(iv2.length, 12);
        expect(iv1, isNot(equals(iv2)));
      });
    });

    group('HKDF', () {
      test('should derive AES key from shared secret', () async {
        final sharedSecret = CryptoUtils.randomBytes(32);

        final key1 = await CryptoUtils.deriveAESKey(sharedSecret, 'session');
        final key2 = await CryptoUtils.deriveAESKey(sharedSecret, 'session');

        expect(key1.length, 32);
        expect(key2.length, 32);
        expect(key1, equals(key2));
      });

      test('should derive different keys for different contexts', () async {
        final sharedSecret = CryptoUtils.randomBytes(32);

        final key1 = await CryptoUtils.deriveAESKey(sharedSecret, 'session');
        final key2 = await CryptoUtils.deriveAESKey(sharedSecret, 'other');

        expect(key1, isNot(equals(key2)));
      });

      test('should perform HKDF extract', () async {
        final ikm = CryptoUtils.randomBytes(32);
        final prk = await CryptoUtils.hkdfExtract(ikm);

        expect(prk.length, 32);
      });

      test('should perform HKDF expand', () async {
        final prk = CryptoUtils.randomBytes(32);
        final info = Uint8List.fromList([1, 2, 3]);

        final okm = await CryptoUtils.hkdfExpand(prk, info, 64);

        expect(okm.length, 64);
      });

      test('should reject empty PRK in expand', () async {
        final emptyPrk = Uint8List(0);
        final info = Uint8List.fromList([1, 2, 3]);

        expect(
          () => CryptoUtils.hkdfExpand(emptyPrk, info),
          throwsArgumentError,
        );
      });
    });

    group('Utility Functions', () {
      test('should convert bytes to hex and back', () {
        final bytes = Uint8List.fromList([0x01, 0x02, 0xAB, 0xCD]);
        final hex = CryptoUtils.bytesToHex(bytes);
        final back = CryptoUtils.hexToBytes(hex);

        expect(hex, equals('0102abcd'));
        expect(back, equals(bytes));
      });

      test('should convert bytes to base64 and back', () {
        final bytes = Uint8List.fromList([1, 2, 3, 4, 5]);
        final base64 = CryptoUtils.bytesToBase64(bytes);
        final back = CryptoUtils.base64ToBytes(base64);

        expect(back, equals(bytes));
      });

      test('should generate random bytes', () {
        final bytes1 = CryptoUtils.randomBytes(32);
        final bytes2 = CryptoUtils.randomBytes(32);

        expect(bytes1.length, 32);
        expect(bytes2.length, 32);
        expect(bytes1, isNot(equals(bytes2)));
      });
    });

    group('EncryptedData', () {
      test('should serialize to JSON', () async {
        final key = CryptoUtils.randomBytes(32);
        const text = 'Test message';

        final encrypted = await CryptoUtils.encryptString(text, key);
        final json = encrypted.toJson();

        expect(json['iv'], isNotNull);
        expect(json['ciphertext'], isNotNull);
      });

      test('should deserialize from JSON', () async {
        final key = CryptoUtils.randomBytes(32);
        const text = 'Test message';

        final encrypted = await CryptoUtils.encryptString(text, key);
        final json = encrypted.toJson();
        final restored = EncryptedData.fromJson(json);

        expect(restored.iv, equals(encrypted.iv));
        expect(restored.ciphertext, equals(encrypted.ciphertext));
      });
    });
  });

  group('KeyPair', () {
    test('should create key pair with private and public keys', () {
      final privateKey = Uint8List.fromList(List.generate(32, (i) => i));
      final publicKey = Uint8List.fromList(List.generate(32, (i) => i + 32));

      final keyPair = KeyPair(
        privateKey: privateKey,
        publicKey: publicKey,
      );

      expect(keyPair.privateKey, equals(privateKey));
      expect(keyPair.publicKey, equals(publicKey));
    });
  });
}
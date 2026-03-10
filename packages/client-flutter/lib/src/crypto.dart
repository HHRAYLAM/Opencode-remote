/// Cryptographic utilities for OpenCode Remote SDK
///
/// Implements X25519 key exchange and AES-256-GCM encryption
/// for secure communication with OpenCode Remote servers.
library opencode_remote.crypto;

import 'dart:typed_data';
import 'dart:convert';
import 'package:crypto/crypto.dart';
import 'package:cryptography/cryptography.dart' as crypto;

/// X25519 Key Pair for secure key exchange
class KeyPair {
  /// 32-byte private key
  final Uint8List privateKey;

  /// 32-byte public key
  final Uint8List publicKey;

  const KeyPair({
    required this.privateKey,
    required this.publicKey,
  });
}

/// Encrypted data structure
class EncryptedData {
  /// Initialization vector (12 bytes for GCM)
  final Uint8List iv;

  /// Ciphertext with authentication tag
  final Uint8List ciphertext;

  /// Optional additional authenticated data
  final Uint8List? aad;

  const EncryptedData({
    required this.iv,
    required this.ciphertext,
    this.aad,
  });

  /// Serialize to JSON-compatible format
  Map<String, dynamic> toJson() => {
        'iv': base64Encode(iv),
        'ciphertext': base64Encode(ciphertext),
        if (aad != null) 'aad': base64Encode(aad!),
      };

  /// Deserialize from JSON format
  factory EncryptedData.fromJson(Map<String, dynamic> json) => EncryptedData(
        iv: base64Decode(json['iv'] as String),
        ciphertext: base64Decode(json['ciphertext'] as String),
        aad: json['aad'] != null ? base64Decode(json['aad'] as String) : null,
      );
}

/// Cryptographic utilities class
class CryptoUtils {
  static final _x25519 = crypto.X25519();
  static final _aesGcm = crypto.AesGcm.with256bits();

  /// Generate a random X25519 key pair
  static Future<KeyPair> generateKeyPair() async {
    final keyPair = await _x25519.newKeyPair();
    final publicKey = await keyPair.extractPublicKey();
    final privateKey = await keyPair.extractPrivateKeyBytes();

    return KeyPair(
      privateKey: Uint8List.fromList(privateKey),
      publicKey: Uint8List.fromList(publicKey.bytes),
    );
  }

  /// Generate a key pair from a seed (deterministic)
  static Future<KeyPair> generateKeyPairFromSeed(Uint8List seed) async {
    if (seed.length != 32) {
      throw ArgumentError('Seed must be 32 bytes');
    }

    // Use the seed as private key material
    final keyPair = await _x25519.newKeyPairFromSeed(seed);
    final publicKey = await keyPair.extractPublicKey();
    final privateKey = await keyPair.extractPrivateKeyBytes();

    return KeyPair(
      privateKey: Uint8List.fromList(privateKey),
      publicKey: Uint8List.fromList(publicKey.bytes),
    );
  }

  /// Compute shared secret using X25519 Diffie-Hellman
  static Future<Uint8List> computeSharedSecret(
    Uint8List privateKey,
    Uint8List publicKey,
  ) async {
    if (privateKey.length != 32) {
      throw ArgumentError('Private key must be 32 bytes');
    }
    if (publicKey.length != 32) {
      throw ArgumentError('Public key must be 32 bytes');
    }

    final keyPair = crypto.SimpleKeyPairData(
      privateKey,
      publicKey: crypto.SimplePublicKey(publicKey, type: crypto.KeyPairType.x25519),
      type: crypto.KeyPairType.x25519,
    );

    final remotePublicKey = crypto.SimplePublicKey(
      publicKey,
      type: crypto.KeyPairType.x25519,
    );

    final sharedSecret = await _x25519.sharedSecretKey(
      keyPair: keyPair,
      remotePublicKey: remotePublicKey,
    );

    return Uint8List.fromList(await sharedSecret.extractBytes());
  }

  /// Generate a random initialization vector for AES-GCM
  static Uint8List generateIV([int length = 12]) {
    final random = crypto.Random.secure();
    return Uint8List.fromList(random.nextBytes(length));
  }

  /// Encrypt data using AES-256-GCM
  static Future<EncryptedData> encrypt(
    Uint8List plaintext,
    Uint8List key, [
    Uint8List? iv,
    Uint8List? aad,
  ]) async {
    if (key.length != 32) {
      throw ArgumentError('Key must be 32 bytes for AES-256');
    }

    final actualIV = iv ?? generateIV(12);
    if (actualIV.length != 12) {
      throw ArgumentError('IV must be 12 bytes for AES-GCM');
    }

    final secretKey = crypto.SecretKey(key);
    final nonce = crypto.Nonce(actualIV);

    final secretBox = await _aesGcm.encrypt(
      plaintext,
      secretKey: secretKey,
      nonce: nonce,
      aad: aad,
    );

    // Combine ciphertext and MAC tag
    final ciphertext = Uint8List.fromList(secretBox.cipherText);
    final mac = Uint8List.fromList(secretBox.mac.bytes);
    final combined = Uint8List(ciphertext.length + mac.length);
    combined.setAll(0, ciphertext);
    combined.setAll(ciphertext.length, mac);

    return EncryptedData(
      iv: actualIV,
      ciphertext: combined,
      aad: aad,
    );
  }

  /// Decrypt data using AES-256-GCM
  static Future<Uint8List> decrypt(
    EncryptedData encryptedData,
    Uint8List key,
  ) async {
    return decryptWithComponents(
      encryptedData.ciphertext,
      key,
      encryptedData.iv,
      encryptedData.aad,
    );
  }

  /// Decrypt with individual components
  static Future<Uint8List> decryptWithComponents(
    Uint8List ciphertext,
    Uint8List key,
    Uint8List iv, [
    Uint8List? aad,
  ]) async {
    if (key.length != 32) {
      throw ArgumentError('Key must be 32 bytes for AES-256');
    }
    if (iv.length != 12) {
      throw ArgumentError('IV must be 12 bytes for AES-GCM');
    }

    // Split ciphertext and MAC tag
    if (ciphertext.length < 16) {
      throw ArgumentError('Ciphertext too short');
    }

    final actualCiphertext = ciphertext.sublist(0, ciphertext.length - 16);
    final macBytes = ciphertext.sublist(ciphertext.length - 16);

    final secretKey = crypto.SecretKey(key);
    final nonce = crypto.Nonce(iv);
    final mac = crypto.Mac(macBytes);

    final secretBox = crypto.SecretBox(
      actualCiphertext,
      nonce: nonce,
      mac: mac,
    );

    try {
      return Uint8List.fromList(
        await _aesGcm.decrypt(
          secretBox,
          secretKey: secretKey,
          aad: aad,
        ),
      );
    } catch (e) {
      throw ArgumentError('Decryption failed: authentication tag verification failed');
    }
  }

  /// Encrypt a string using AES-256-GCM
  static Future<EncryptedData> encryptString(
    String text,
    Uint8List key, [
    Uint8List? iv,
  ]) async {
    final encoder = Utf8Encoder();
    return encrypt(encoder.convert(text), key, iv);
  }

  /// Decrypt to a string using AES-256-GCM
  static Future<String> decryptToString(
    EncryptedData encryptedData,
    Uint8List key,
  ) async {
    final plaintext = await decrypt(encryptedData, key);
    final decoder = Utf8Decoder();
    return decoder.convert(plaintext);
  }

  /// Derive an AES key from shared secret using HKDF-SHA256
  static Future<Uint8List> deriveAESKey(
    Uint8List sharedSecret,
    String context,
  ) async {
    final info = Uint8List.fromList(Utf8Encoder().convert(context));
    return hkdf(sharedSecret, Uint8List(32), info, 32);
  }

  /// HKDF extract phase
  static Future<Uint8List> hkdfExtract(
    Uint8List ikm, [
    Uint8List? salt,
  ]) async {
    final actualSalt = salt ?? Uint8List(32);
    final hmac = Hmac(sha256, actualSalt);
    final digest = hmac.convert(ikm);
    return Uint8List.fromList(digest.bytes);
  }

  /// HKDF expand phase
  static Future<Uint8List> hkdfExpand(
    Uint8List prk,
    Uint8List info, [
    int length = 32,
  ]) async {
    if (prk.isEmpty) {
      throw ArgumentError('PRK cannot be empty');
    }
    if (length > 255 * 32) {
      throw ArgumentError('Length too large for HKDF expand');
    }

    final hashLen = 32; // SHA-256 output length
    final n = (length + hashLen - 1) ~/ hashLen;

    final output = Uint8List(n * hashLen);
    var previousT = Uint8List(0);

    for (var i = 1; i <= n; i++) {
      // T(i) = HMAC(PRK, T(i-1) | info | i)
      final input = Uint8List(previousT.length + info.length + 1);
      input.setRange(0, previousT.length, previousT);
      input.setRange(previousT.length, previousT.length + info.length, info);
      input[input.length - 1] = i;

      final hmac = Hmac(sha256, prk);
      final digest = hmac.convert(input);
      previousT = Uint8List.fromList(digest.bytes);
      output.setRange((i - 1) * hashLen, i * hashLen, previousT);
    }

    return output.sublist(0, length);
  }

  /// Full HKDF function (extract + expand)
  static Future<Uint8List> hkdf(
    Uint8List ikm, [
    Uint8List? salt,
    Uint8List? info,
    int length = 32,
  ]) async {
    final prk = await hkdfExtract(ikm, salt);
    return hkdfExpand(prk, info ?? Uint8List(0), length);
  }

  /// Convert bytes to hex string
  static String bytesToHex(Uint8List bytes) {
    return bytes.map((b) => b.toRadixString(16).padLeft(2, '0')).join('');
  }

  /// Convert hex string to bytes
  static Uint8List hexToBytes(String hex) {
    if (hex.length % 2 != 0) {
      throw ArgumentError('Hex string must have even length');
    }
    final bytes = Uint8List(hex.length ~/ 2);
    for (var i = 0; i < bytes.length; i++) {
      bytes[i] = int.parse(hex.substring(i * 2, i * 2 + 2), radix: 16);
    }
    return bytes;
  }

  /// Convert bytes to base64 string
  static String bytesToBase64(Uint8List bytes) {
    return base64Encode(bytes);
  }

  /// Convert base64 string to bytes
  static Uint8List base64ToBytes(String base64) {
    return base64Decode(base64);
  }

  /// Generate random bytes
  static Uint8List randomBytes(int length) {
    final random = crypto.Random.secure();
    return Uint8List.fromList(random.nextBytes(length));
  }
}
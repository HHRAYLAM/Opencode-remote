import 'package:flutter_test/flutter_test.dart';
import 'package:opencode_remote/opencode_remote.dart';

void main() {
  group('OpenCodeConfig', () {
    test('should create config with default values', () {
      const config = OpenCodeConfig();
      expect(config.host, 'localhost');
      expect(config.port, 4097);
      expect(config.timeout, 30000);
      expect(config.secure, false);
    });

    test('should create config with custom values', () {
      const config = OpenCodeConfig(
        host: 'example.com',
        port: 5000,
        timeout: 60000,
        secure: true,
      );
      expect(config.host, 'example.com');
      expect(config.port, 5000);
      expect(config.timeout, 60000);
      expect(config.secure, true);
    });

    test('should generate correct WebSocket URL', () {
      const insecureConfig = OpenCodeConfig(host: 'localhost', port: 4097);
      expect(insecureConfig.wsUrl, 'ws://localhost:4097');

      const secureConfig = OpenCodeConfig(host: 'localhost', port: 4097, secure: true);
      expect(secureConfig.wsUrl, 'wss://localhost:4097');
    });
  });

  group('OpenCodeRemoteClient', () {
    test('should create client instance', () {
      const config = OpenCodeConfig();
      final client = OpenCodeRemoteClient(config);
      expect(client).isNotNull;
      expect(client.isConnected, false);
    });

    test('should store configuration', () {
      const config = OpenCodeConfig(host: 'test.com', port: 8080);
      final client = OpenCodeRemoteClient(config);
      expect(client.config.host, 'test.com');
      expect(client.config.port, 8080);
    });
  });

  group('Message Types', () {
    test('should create TextMessage', () {
      final message = TextMessage(
        id: 'test-1',
        content: 'Hello',
        role: MessageRole.user,
      );
      expect(message.id, 'test-1');
      expect(message.content, 'Hello');
      expect(message.role, MessageRole.user);
      expect(message.type, MessageType.text);
    });

    test('should serialize TextMessage to JSON', () {
      final message = TextMessage(
        id: 'test-1',
        content: 'Hello',
        role: MessageRole.user,
      );
      final json = message.toJson();
      expect(json['id'], 'test-1');
      expect(json['content'], 'Hello');
      expect(json['type'], 'text');
    });
  });

  group('Exceptions', () {
    test('should create ConnectionException', () {
      const exception = ConnectionException('Test error');
      expect(exception.toString(), contains('Test error'));
    });

    test('should create TimeoutException', () {
      const exception = TimeoutException();
      expect(exception.toString(), contains('timed out'));
    });
  });
}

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

    test('should implement equality', () {
      const config1 = OpenCodeConfig(host: 'test.com', port: 8080);
      const config2 = OpenCodeConfig(host: 'test.com', port: 8080);
      const config3 = OpenCodeConfig(host: 'other.com', port: 8080);

      expect(config1, equals(config2));
      expect(config1, isNot(equals(config3)));
    });

    test('should implement hashCode', () {
      const config1 = OpenCodeConfig(host: 'test.com', port: 8080);
      const config2 = OpenCodeConfig(host: 'test.com', port: 8080);

      expect(config1.hashCode, equals(config2.hashCode));
    });
  });

  group('OpenCodeRemoteClient', () {
    test('should create client instance', () {
      const config = OpenCodeConfig();
      final client = OpenCodeRemoteClient(config);
      expect(client, isNotNull);
      expect(client.isConnected, false);
      expect(client.state, ClientState.disconnected);
    });

    test('should store configuration', () {
      const config = OpenCodeConfig(host: 'test.com', port: 8080);
      final client = OpenCodeRemoteClient(config);
      expect(client.config.host, 'test.com');
      expect(client.config.port, 8080);
    });

    test('should start in disconnected state', () {
      const config = OpenCodeConfig();
      final client = OpenCodeRemoteClient(config);
      expect(client.state, ClientState.disconnected);
      expect(client.isConnected, false);
    });

    test('should have null client ID initially', () {
      const config = OpenCodeConfig();
      final client = OpenCodeRemoteClient(config);
      expect(client.clientId, isNull);
    });

    test('should have null active session initially', () {
      const config = OpenCodeConfig();
      final client = OpenCodeRemoteClient(config);
      expect(client.activeSession, isNull);
    });

    test('should throw when sending while disconnected', () async {
      const config = OpenCodeConfig();
      final client = OpenCodeRemoteClient(config);

      final message = TextMessage(
        id: 'test-1',
        content: 'Hello',
        role: MessageRole.user,
      );

      expect(
        () => client.send(message),
        throwsA(isA<ConnectionException>()),
      );
    });

    test('should throw when sending prompt while disconnected', () async {
      const config = OpenCodeConfig();
      final client = OpenCodeRemoteClient(config);

      expect(
        () => client.sendPrompt('Hello'),
        throwsA(isA<ConnectionException>()),
      );
    });

    test('should throw when starting session while disconnected', () async {
      const config = OpenCodeConfig();
      final client = OpenCodeRemoteClient(config);

      expect(
        () => client.startSession(),
        throwsA(isA<ConnectionException>()),
      );
    });

    test('should accept custom event handlers', () {
      const config = OpenCodeConfig();
      var connectCalled = false;

      final client = OpenCodeRemoteClient(
        config,
        handlers: ClientEventHandlers(
          onConnect: () {
            connectCalled = true;
          },
        ),
      );

      expect(client, isNotNull);
      expect(connectCalled, false); // Not connected yet
    });

    test('should accept encryption flag', () {
      const config = OpenCodeConfig();

      final clientWithEncryption = OpenCodeRemoteClient(config, enableEncryption: true);
      final clientWithoutEncryption = OpenCodeRemoteClient(config, enableEncryption: false);

      expect(clientWithEncryption, isNotNull);
      expect(clientWithoutEncryption, isNotNull);
    });

    test('should dispose cleanly', () {
      const config = OpenCodeConfig();
      final client = OpenCodeRemoteClient(config);

      client.dispose();
      expect(client.state, ClientState.disconnected);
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

    test('should create TextMessage with different roles', () {
      final userMessage = TextMessage(
        id: 'test-1',
        content: 'User message',
        role: MessageRole.user,
      );
      final assistantMessage = TextMessage(
        id: 'test-2',
        content: 'Assistant message',
        role: MessageRole.assistant,
      );
      final systemMessage = TextMessage(
        id: 'test-3',
        content: 'System message',
        role: MessageRole.system,
      );

      expect(userMessage.role, MessageRole.user);
      expect(assistantMessage.role, MessageRole.assistant);
      expect(systemMessage.role, MessageRole.system);
    });

    test('should create ToolCallMessage', () {
      final message = ToolCallMessage(
        id: 'tool-1',
        toolName: 'readFile',
        input: {'path': '/test.txt'},
      );

      expect(message.id, 'tool-1');
      expect(message.toolName, 'readFile');
      expect(message.input['path'], '/test.txt');
      expect(message.type, MessageType.toolCall);
    });

    test('should serialize ToolCallMessage to JSON', () {
      final message = ToolCallMessage(
        id: 'tool-1',
        toolName: 'readFile',
        input: {'path': '/test.txt'},
      );

      final json = message.toJson();
      expect(json['id'], 'tool-1');
      expect(json['type'], 'tool_call');
      expect(json['tool'], 'readFile');
      expect(json['input']['path'], '/test.txt');
    });

    test('should create ToolResultMessage', () {
      final message = ToolResultMessage(
        id: 'result-1',
        requestId: 'tool-1',
        success: true,
        output: 'File content',
      );

      expect(message.id, 'result-1');
      expect(message.requestId, 'tool-1');
      expect(message.success, true);
      expect(message.output, 'File content');
      expect(message.type, MessageType.toolResult);
    });

    test('should create ToolResultMessage with error', () {
      final message = ToolResultMessage(
        id: 'result-1',
        requestId: 'tool-1',
        success: false,
        error: 'File not found',
      );

      expect(message.success, false);
      expect(message.error, 'File not found');
    });

    test('should serialize ToolResultMessage to JSON', () {
      final message = ToolResultMessage(
        id: 'result-1',
        requestId: 'tool-1',
        success: true,
        output: 'File content',
      );

      final json = message.toJson();
      expect(json['id'], 'result-1');
      expect(json['type'], 'tool_result');
      expect(json['requestId'], 'tool-1');
      expect(json['success'], true);
    });

    test('should include timestamp in messages', () {
      final beforeCreate = DateTime.now();
      final message = TextMessage(
        id: 'test-1',
        content: 'Hello',
        role: MessageRole.user,
      );
      final afterCreate = DateTime.now();

      expect(message.timestamp.isAfter(beforeCreate.subtract(const Duration(seconds: 1))), true);
      expect(message.timestamp.isBefore(afterCreate.add(const Duration(seconds: 1))), true);
    });

    test('should accept custom timestamp', () {
      final customTimestamp = DateTime(2024, 1, 1, 12, 0, 0);
      final message = TextMessage(
        id: 'test-1',
        content: 'Hello',
        role: MessageRole.user,
        timestamp: customTimestamp,
      );

      expect(message.timestamp, customTimestamp);
    });
  });

  group('Exceptions', () {
    test('should create ConnectionException', () {
      const exception = ConnectionException('Test error');
      expect(exception.toString(), contains('Test error'));
      expect(exception.message, 'Test error');
    });

    test('should create ConnectionException with default message', () {
      const exception = ConnectionException();
      expect(exception.message, 'Failed to connect');
    });

    test('should create AuthenticationException', () {
      const exception = AuthenticationException('Auth failed');
      expect(exception.toString(), contains('Auth failed'));
    });

    test('should create MessageException', () {
      const exception = MessageException('Message error');
      expect(exception.toString(), contains('Message error'));
    });

    test('should create TimeoutException', () {
      const exception = TimeoutException();
      expect(exception.toString(), contains('timed out'));
    });

    test('should create ProtocolException', () {
      const exception = ProtocolException('Protocol error');
      expect(exception.toString(), contains('Protocol error'));
    });

    test('should store original error', () {
      final originalError = Exception('Original');
      final exception = ConnectionException('Test', originalError);
      expect(exception.originalError, originalError);
    });
  });

  group('Types', () {
    test('should have all MessageRole values', () {
      expect(MessageRole.values, contains(MessageRole.user));
      expect(MessageRole.values, contains(MessageRole.assistant));
      expect(MessageRole.values, contains(MessageRole.system));
    });

    test('should have all SessionStatus values', () {
      expect(SessionStatus.values, contains(SessionStatus.active));
      expect(SessionStatus.values, contains(SessionStatus.paused));
      expect(SessionStatus.values, contains(SessionStatus.completed));
      expect(SessionStatus.values, contains(SessionStatus.error));
    });

    test('should have all ToolStatus values', () {
      expect(ToolStatus.values, contains(ToolStatus.pending));
      expect(ToolStatus.values, contains(ToolStatus.running));
      expect(ToolStatus.values, contains(ToolStatus.completed));
      expect(ToolStatus.values, contains(ToolStatus.failed));
    });

    test('should have all ConnectionState values', () {
      expect(ConnectionState.values, contains(ConnectionState.disconnected));
      expect(ConnectionState.values, contains(ConnectionState.connecting));
      expect(ConnectionState.values, contains(ConnectionState.connected));
      expect(ConnectionState.values, contains(ConnectionState.reconnecting));
    });

    test('should have all MessageType values', () {
      expect(MessageType.values, contains(MessageType.text));
      expect(MessageType.values, contains(MessageType.toolCall));
      expect(MessageType.values, contains(MessageType.toolResult));
      expect(MessageType.values, contains(MessageType.sessionStart));
      expect(MessageType.values, contains(MessageType.sessionEnd));
      expect(MessageType.values, contains(MessageType.error));
    });
  });

  group('SessionInfo', () {
    test('should create SessionInfo', () {
      final session = SessionInfo(
        id: 'session-1',
        name: 'Test Session',
        createdAt: DateTime(2024, 1, 1),
        metadata: {'key': 'value'},
      );

      expect(session.id, 'session-1');
      expect(session.name, 'Test Session');
      expect(session.metadata?['key'], 'value');
    });

    test('should serialize to JSON', () {
      final session = SessionInfo(
        id: 'session-1',
        name: 'Test Session',
        createdAt: DateTime(2024, 1, 1),
      );

      final json = session.toJson();
      expect(json['id'], 'session-1');
      expect(json['name'], 'Test Session');
    });

    test('should deserialize from JSON', () {
      final json = {
        'id': 'session-1',
        'name': 'Test Session',
        'createdAt': '2024-01-01T00:00:00.000',
      };

      final session = SessionInfo.fromJson(json);
      expect(session.id, 'session-1');
      expect(session.name, 'Test Session');
    });
  });

  group('WsConnectionState', () {
    test('should have all states', () {
      expect(WsConnectionState.values, contains(WsConnectionState.disconnected));
      expect(WsConnectionState.values, contains(WsConnectionState.connecting));
      expect(WsConnectionState.values, contains(WsConnectionState.connected));
      expect(WsConnectionState.values, contains(WsConnectionState.reconnecting));
      expect(WsConnectionState.values, contains(WsConnectionState.error));
    });
  });

  group('ClientState', () {
    test('should have all states', () {
      expect(ClientState.values, contains(ClientState.disconnected));
      expect(ClientState.values, contains(ClientState.connecting));
      expect(ClientState.values, contains(ClientState.connected));
      expect(ClientState.values, contains(ClientState.authenticating));
      expect(ClientState.values, contains(ClientState.authenticated));
      expect(ClientState.values, contains(ClientState.disconnecting));
      expect(ClientState.values, contains(ClientState.error));
    });
  });
}
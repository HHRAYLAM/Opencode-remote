import 'dart:async';
import 'dart:convert';
import 'package:meta/meta.dart';
import 'config.dart';
import 'crypto.dart';
import 'exceptions.dart';
import 'protocol/message.dart';
import 'protocol/types.dart';
import 'websocket_client.dart';

/// Client connection state
enum ClientState {
  /// Not connected
  disconnected,

  /// Currently connecting
  connecting,

  /// Connected, waiting for authentication
  connected,

  /// Performing key exchange
  authenticating,

  /// Authenticated and ready
  authenticated,

  /// Disconnecting
  disconnecting,

  /// Error state
  error,
}

/// Client event handlers
class ClientEventHandlers {
  /// Called when connection is established
  void Function()? onConnect;

  /// Called when disconnected
  void Function(String? reason)? onDisconnect;

  /// Called when an error occurs
  void Function(Object error)? onError;

  /// Called when connection state changes
  void Function(ClientState state)? onStateChange;

  /// Called when a text message is received
  void Function(String sessionId, String text, MessageRole role)? onTextMessage;

  /// Called when a tool result is received
  void Function(String sessionId, Map<String, dynamic> result)? onToolResult;
}

/// Session information
class SessionInfo {
  final String id;
  final String? name;
  final DateTime createdAt;
  final Map<String, dynamic>? metadata;

  const SessionInfo({
    required this.id,
    this.name,
    required this.createdAt,
    this.metadata,
  });

  factory SessionInfo.fromJson(Map<String, dynamic> json) => SessionInfo(
        id: json['id'] as String,
        name: json['name'] as String?,
        createdAt: DateTime.parse(json['createdAt'] as String),
        metadata: json['metadata'] as Map<String, dynamic>?,
      );

  Map<String, dynamic> toJson() => {
        'id': id,
        if (name != null) 'name': name,
        'createdAt': createdAt.toIso8601String(),
        if (metadata != null) 'metadata': metadata,
      };
}

/// OpenCode Remote Client for Flutter/Dart
///
/// This client provides WebSocket connectivity to OpenCode Remote servers
/// with encryption support using X25519 key exchange and AES-256-GCM.
///
/// ## Usage
///
/// ```dart
/// final config = OpenCodeConfig(
///   host: 'localhost',
///   port: 4097,
/// );
///
/// final client = OpenCodeRemoteClient(config);
/// await client.connect();
///
/// // Send a prompt
/// final response = await client.sendPrompt('Hello, OpenCode!');
///
/// await client.disconnect();
/// ```
class OpenCodeRemoteClient {
  /// Client configuration
  final OpenCodeConfig config;

  /// Event handlers
  final ClientEventHandlers handlers;

  /// Connection state
  ClientState _state = ClientState.disconnected;

  /// WebSocket client
  WebSocketClient? _wsClient;

  /// Client ID assigned by server
  String? _clientId;

  /// Active session
  SessionInfo? _activeSession;

  /// Encryption key pair
  KeyPair? _keyPair;

  /// Session encryption key
  Uint8List? _sessionKey;

  /// Whether encryption is enabled
  final bool enableEncryption;

  /// Pending request completers
  final Map<String, Completer<dynamic>> _pendingRequests = {};

  /// Message ID counter
  int _messageIdCounter = 0;

  /// Create a new client instance
  OpenCodeRemoteClient(
    this.config, {
    this.handlers = const ClientEventHandlers(),
    this.enableEncryption = true,
  });

  /// Check if client is connected
  bool get isConnected => _state == ClientState.authenticated;

  /// Get current state
  ClientState get state => _state;

  /// Get client ID
  String? get clientId => _clientId;

  /// Get active session
  SessionInfo? get activeSession => _activeSession;

  /// Connect to the server
  @visibleForTesting
  Future<void> connect() async {
    if (_state != ClientState.disconnected) {
      throw const ConnectionException('Already connected or connecting');
    }

    _updateState(ClientState.connecting);

    // Generate key pair for encryption
    if (enableEncryption) {
      _keyPair = await CryptoUtils.generateKeyPair();
    }

    // Create WebSocket client
    _wsClient = WebSocketClient(
      config,
      handlers: WsEventHandlers(
        onConnect: _handleWsConnect,
        onDisconnect: _handleWsDisconnect,
        onMessage: _handleWsMessage,
        onError: _handleWsError,
        onStateChange: _handleWsStateChange,
      ),
    );

    try {
      await _wsClient!.connect();
    } catch (e) {
      _updateState(ClientState.error);
      rethrow;
    }
  }

  /// Disconnect from the server
  @visibleForTesting
  Future<void> disconnect() async {
    if (_state == ClientState.disconnected) {
      return;
    }

    _updateState(ClientState.disconnecting);

    // Send disconnect message
    if (_wsClient?.isConnected == true) {
      _sendMessage({
        'type': 'disconnect',
        'id': _generateMessageId(),
      });
    }

    await _wsClient?.disconnect();
    _cleanup();
    _updateState(ClientState.disconnected);
    handlers.onDisconnect?.call(null);
  }

  /// Start a new session
  Future<SessionInfo> startSession({String? name, Map<String, dynamic>? metadata}) async {
    _ensureConnected();

    final message = {
      'type': 'session_start',
      'id': _generateMessageId(),
      if (name != null) 'name': name,
      if (metadata != null) 'metadata': metadata,
    };

    final response = await _sendAndWait(message);
    if (response == null || response['session'] == null) {
      throw const ProtocolException('Failed to start session');
    }

    _activeSession = SessionInfo.fromJson(response['session'] as Map<String, dynamic>);
    return _activeSession!;
  }

  /// End the current session
  Future<void> endSession({String? reason}) async {
    _ensureConnected();

    if (_activeSession == null) {
      throw const ProtocolException('No active session');
    }

    final message = {
      'type': 'session_end',
      'id': _generateMessageId(),
      'sessionId': _activeSession!.id,
      if (reason != null) 'reason': reason,
    };

    await _sendAndWait(message);
    _activeSession = null;
  }

  /// Send a message to the server
  @visibleForTesting
  Future<void> send(Message message) async {
    if (!isConnected) {
      throw const ConnectionException('Not connected');
    }

    _sendMessage(message.toJson());
  }

  /// Send a text prompt
  @visibleForTesting
  Future<String> sendPrompt(String text, {bool encrypted = false}) async {
    _ensureConnected();

    if (_activeSession == null) {
      throw const ProtocolException('No active session');
    }

    String textToSend = text;

    // Encrypt if requested
    if (encrypted && _sessionKey != null) {
      final encryptedData = await CryptoUtils.encryptString(text, _sessionKey!);
      textToSend = jsonEncode({
        'iv': CryptoUtils.bytesToBase64(encryptedData.iv),
        'ciphertext': CryptoUtils.bytesToBase64(encryptedData.ciphertext),
      });
    }

    final message = {
      'type': 'text',
      'id': _generateMessageId(),
      'sessionId': _activeSession!.id,
      'text': textToSend,
      'role': 'user',
      if (encrypted) 'encrypted': true,
    };

    final response = await _sendAndWait(message);
    return response?['text'] as String? ?? '';
  }

  /// Call a tool
  Future<Map<String, dynamic>> callTool(
    String toolName,
    Map<String, dynamic> input, {
    Duration timeout = const Duration(seconds: 30),
  }) async {
    _ensureConnected();

    if (_activeSession == null) {
      throw const ProtocolException('No active session');
    }

    final requestId = 'tool_${DateTime.now().millisecondsSinceEpoch}';

    final message = {
      'type': 'tool_call',
      'id': _generateMessageId(),
      'sessionId': _activeSession!.id,
      'request': {
        'id': requestId,
        'tool': toolName,
        'input': input,
      },
    };

    final response = await _sendAndWait(message, timeout: timeout);
    return response?['result'] as Map<String, dynamic>? ?? {};
  }

  // Private methods

  void _updateState(ClientState newState) {
    _state = newState;
    handlers.onStateChange?.call(newState);
  }

  String _generateMessageId() {
    return 'msg_${++_messageIdCounter}_${DateTime.now().millisecondsSinceEpoch}';
  }

  void _sendMessage(Map<String, dynamic> message) {
    _wsClient?.send(message);
  }

  Future<dynamic> _sendAndWait(
    Map<String, dynamic> message, {
    Duration timeout = const Duration(seconds: 30),
  }) async {
    final completer = Completer<dynamic>();
    final messageId = message['id'] as String;

    _pendingRequests[messageId] = completer;

    // Set timeout
    Timer(timeout, () {
      if (!completer.isCompleted) {
        _pendingRequests.remove(messageId);
        completer.completeError(const TimeoutException('Request timed out'));
      }
    });

    _sendMessage(message);
    return completer.future;
  }

  void _handleWsConnect() {
    _updateState(ClientState.connected);

    // Send hello message
    final hello = {
      'type': 'hello',
      'id': _generateMessageId(),
      'client': {
        'name': 'OpenCode Remote Flutter SDK',
        'version': '0.0.1',
        'platform': 'flutter',
        'deviceType': 'mobile',
      },
      if (_keyPair != null) 'publicKey': CryptoUtils.bytesToBase64(_keyPair!.publicKey),
    };

    _sendMessage(hello);
  }

  void _handleWsDisconnect(String? reason, int? code) {
    _cleanup();
    _updateState(ClientState.disconnected);
    handlers.onDisconnect?.call(reason);
  }

  void _handleWsMessage(Map<String, dynamic> message) {
    final type = message['type'] as String?;

    switch (type) {
      case 'hello_ack':
        _handleHelloAck(message);
        break;
      case 'key_exchange_ack':
        _handleKeyExchangeAck(message);
        break;
      case 'text':
        _handleTextMessage(message);
        break;
      case 'tool_result':
        _handleToolResult(message);
        break;
      case 'session_start_ack':
        _handleSessionStartAck(message);
        break;
      case 'session_end_ack':
        _handleSessionEndAck(message);
        break;
      case 'error':
        _handleErrorMessage(message);
        break;
      case 'ping':
        _handlePing(message);
        break;
      case 'pong':
        // Pong received, latency can be calculated
        break;
    }
  }

  void _handleWsError(Object error) {
    _updateState(ClientState.error);
    handlers.onError?.call(error);
  }

  void _handleWsStateChange(WsConnectionState state) {
    // Map WebSocket state to client state if needed
  }

  void _handleHelloAck(Map<String, dynamic> message) {
    _clientId = message['clientId'] as String?;

    if (message['publicKey'] != null && _keyPair != null) {
      // Server supports encryption, proceed with key exchange
      _updateState(ClientState.authenticating);

      final keyExchange = {
        'type': 'key_exchange',
        'id': _generateMessageId(),
        'publicKey': CryptoUtils.bytesToBase64(_keyPair!.publicKey),
      };

      _sendMessage(keyExchange);
    } else {
      // No encryption, connected
      _updateState(ClientState.authenticated);
      handlers.onConnect?.call();
    }
  }

  Future<void> _handleKeyExchangeAck(Map<String, dynamic> message) async {
    if (message['success'] != true) {
      _updateState(ClientState.error);
      handlers.onError?.call(AuthenticationException(message['error'] as String?));
      return;
    }

    if (_keyPair != null && message['ephemeralPublicKey'] != null) {
      try {
        // Derive session key
        final serverPublicKey = CryptoUtils.base64ToBytes(message['ephemeralPublicKey'] as String);
        final sharedSecret = await CryptoUtils.computeSharedSecret(
          _keyPair!.privateKey,
          serverPublicKey,
        );
        _sessionKey = await CryptoUtils.deriveAESKey(sharedSecret, 'session');
      } catch (e) {
        _updateState(ClientState.error);
        handlers.onError?.call(AuthenticationException('Key exchange failed', e));
        return;
      }
    }

    _updateState(ClientState.authenticated);
    handlers.onConnect?.call();
  }

  Future<void> _handleTextMessage(Map<String, dynamic> message) async {
    var text = message['text'] as String;
    final sessionId = message['sessionId'] as String?;
    final role = _parseMessageRole(message['role'] as String?);
    final encrypted = message['encrypted'] as bool? ?? false;

    // Decrypt if needed
    if (encrypted && _sessionKey != null) {
      try {
        final encryptedData = jsonDecode(text) as Map<String, dynamic>;
        final data = EncryptedData(
          iv: CryptoUtils.base64ToBytes(encryptedData['iv'] as String),
          ciphertext: CryptoUtils.base64ToBytes(encryptedData['ciphertext'] as String),
        );
        text = await CryptoUtils.decryptToString(data, _sessionKey!);
      } catch (e) {
        // Ignore decryption errors
      }
    }

    if (sessionId != null) {
      handlers.onTextMessage?.call(sessionId, text, role);
    }

    // Complete pending request
    final relatedTo = message['relatedTo'] as String?;
    if (relatedTo != null) {
      final completer = _pendingRequests.remove(relatedTo);
      completer?.complete(message);
    }
  }

  void _handleToolResult(Map<String, dynamic> message) {
    final sessionId = message['sessionId'] as String?;
    final result = message['result'] as Map<String, dynamic>?;

    if (sessionId != null && result != null) {
      handlers.onToolResult?.call(sessionId, result);
    }

    // Complete pending request
    final requestId = result?['requestId'] as String?;
    if (requestId != null) {
      final completer = _pendingRequests.remove(requestId);
      completer?.complete(message);
    }
  }

  void _handleSessionStartAck(Map<String, dynamic> message) {
    final messageId = message['id'] as String;
    final completer = _pendingRequests.remove(messageId);

    if (message['success'] == true) {
      completer?.complete(message);
    } else {
      completer?.completeError(ProtocolException(message['error'] as String?));
    }
  }

  void _handleSessionEndAck(Map<String, dynamic> message) {
    final messageId = message['id'] as String;
    final completer = _pendingRequests.remove(messageId);
    completer?.complete(message);
  }

  void _handleErrorMessage(Map<String, dynamic> message) {
    final error = message['message'] as String? ?? 'Unknown error';
    handlers.onError?.call(ProtocolException(error));

    // Complete pending request if related
    final relatedTo = message['relatedTo'] as String?;
    if (relatedTo != null) {
      final completer = _pendingRequests.remove(relatedTo);
      completer?.completeError(ProtocolException(error));
    }
  }

  void _handlePing(Map<String, dynamic> message) {
    final pong = {
      'type': 'pong',
      'id': _generateMessageId(),
      'pingTimestamp': message['pingTimestamp'],
    };
    _sendMessage(pong);
  }

  MessageRole _parseMessageRole(String? role) {
    switch (role) {
      case 'user':
        return MessageRole.user;
      case 'assistant':
        return MessageRole.assistant;
      case 'system':
        return MessageRole.system;
      default:
        return MessageRole.user;
    }
  }

  void _ensureConnected() {
    if (_state != ClientState.authenticated) {
      throw const ConnectionException('Not connected');
    }
  }

  void _cleanup() {
    // Reject all pending requests
    for (final completer in _pendingRequests.values) {
      if (!completer.isCompleted) {
        completer.completeError(const ConnectionException('Connection closed'));
      }
    }
    _pendingRequests.clear();

    _wsClient?.dispose();
    _wsClient = null;
    _keyPair = null;
    _sessionKey = null;
    _activeSession = null;
  }

  /// Dispose of the client
  void dispose() {
    _cleanup();
    _updateState(ClientState.disconnected);
  }
}
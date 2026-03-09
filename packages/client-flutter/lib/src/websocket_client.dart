/// WebSocket client implementation for OpenCode Remote SDK
///
/// Provides WebSocket connectivity with automatic reconnection,
/// message handling, and connection state management.
library opencode_remote.websocket;

import 'dart:async';
import 'dart:convert';
import 'package:meta/meta.dart';
import 'package:web_socket_channel/web_socket_channel.dart';
import 'package:web_socket_channel/status.dart' as ws_status;
import 'config.dart';
import 'exceptions.dart';
import 'protocol/message.dart';

/// WebSocket connection state
enum WsConnectionState {
  /// Not connected
  disconnected,

  /// Currently connecting
  connecting,

  /// Connected and ready
  connected,

  /// Reconnecting after disconnect
  reconnecting,

  /// Connection error
  error,
}

/// WebSocket event handlers
class WsEventHandlers {
  /// Called when connection is established
  void Function()? onConnect;

  /// Called when connection is closed
  void Function(String? reason, int? code)? onDisconnect;

  /// Called when a message is received
  void Function(Map<String, dynamic> message)? onMessage;

  /// Called when an error occurs
  void Function(Object error)? onError;

  /// Called when connection state changes
  void Function(WsConnectionState state)? onStateChange;
}

/// WebSocket client for OpenCode Remote
class WebSocketClient {
  /// Client configuration
  final OpenCodeConfig config;

  /// Event handlers
  final WsEventHandlers handlers;

  /// Current connection state
  WsConnectionState _state = WsConnectionState.disconnected;

  /// WebSocket channel
  WebSocketChannel? _channel;

  /// Stream subscription for incoming messages
  StreamSubscription? _subscription;

  /// Reconnection timer
  Timer? _reconnectTimer;

  /// Connection timeout timer
  Timer? _connectionTimer;

  /// Reconnection attempts counter
  int _reconnectAttempts = 0;

  /// Maximum reconnection attempts
  final int maxReconnectAttempts;

  /// Reconnection interval in milliseconds
  final int reconnectInterval;

  /// Whether auto-reconnect is enabled
  final bool autoReconnect;

  /// Completer for connection promise
  Completer<void>? _connectionCompleter;

  /// Create a new WebSocket client
  WebSocketClient(
    this.config, {
    this.handlers = const WsEventHandlers(),
    this.maxReconnectAttempts = 5,
    this.reconnectInterval = 1000,
    this.autoReconnect = true,
  });

  /// Get current connection state
  WsConnectionState get state => _state;

  /// Check if connected
  bool get isConnected => _state == WsConnectionState.connected;

  /// Connect to the server
  Future<void> connect() async {
    if (_state != WsConnectionState.disconnected &&
        _state != WsConnectionState.error) {
      throw const ConnectionException('Already connected or connecting');
    }

    _reconnectAttempts = 0;
    return _doConnect();
  }

  /// Internal connection logic
  Future<void> _doConnect() async {
    _updateState(WsConnectionState.connecting);
    _connectionCompleter = Completer<void>();

    try {
      // Create WebSocket connection
      final uri = Uri.parse(config.wsUrl);
      _channel = WebSocketChannel.connect(uri);

      // Set connection timeout
      _connectionTimer = Timer(
        Duration(milliseconds: config.timeout),
        () {
          if (_state == WsConnectionState.connecting) {
            _cleanup();
            _handleError(const ConnectionException('Connection timeout'));
          }
        },
      );

      // Wait for connection
      await _channel!.ready;

      _clearConnectionTimer();
      _updateState(WsConnectionState.connected);
      _reconnectAttempts = 0;

      // Set up message listener
      _subscription = _channel!.stream.listen(
        _handleMessage,
        onError: _handleStreamError,
        onDone: _handleStreamDone,
      );

      // Resolve connection promise
      if (!_connectionCompleter!.isCompleted) {
        _connectionCompleter!.complete();
      }

      handlers.onConnect?.call();
    } catch (e) {
      _clearConnectionTimer();
      _handleError(e is Exception ? e : Exception(e.toString()));

      if (!_connectionCompleter!.isCompleted) {
        _connectionCompleter!.completeError(e);
      }
    }
  }

  /// Disconnect from the server
  Future<void> disconnect([String? reason]) async {
    if (_state == WsConnectionState.disconnected) {
      return;
    }

    _updateState(WsConnectionState.disconnected);
    _cleanup();

    handlers.onDisconnect?.call(reason, null);
  }

  /// Send a message
  void send(Map<String, dynamic> message) {
    if (!isConnected) {
      throw const ConnectionException('Not connected');
    }

    try {
      final json = jsonEncode(message);
      _channel?.sink.add(json);
    } catch (e) {
      throw MessageException('Failed to send message', e);
    }
  }

  /// Send a raw string message
  void sendRaw(String message) {
    if (!isConnected) {
      throw const ConnectionException('Not connected');
    }

    try {
      _channel?.sink.add(message);
    } catch (e) {
      throw MessageException('Failed to send message', e);
    }
  }

  /// Handle incoming message
  void _handleMessage(dynamic data) {
    try {
      final json = jsonDecode(data.toString()) as Map<String, dynamic>;
      handlers.onMessage?.call(json);
    } catch (e) {
      handlers.onError?.call(
        ProtocolException('Failed to parse message', e),
      );
    }
  }

  /// Handle stream error
  void _handleStreamError(Object error) {
    _handleError(error);
  }

  /// Handle stream done (connection closed)
  void _handleStreamDone() {
    if (_state == WsConnectionState.connected) {
      _handleDisconnect('Connection closed', ws_status.goingAway);
    }
  }

  /// Handle error
  void _handleError(Object error) {
    _updateState(WsConnectionState.error);
    handlers.onError?.call(error);
  }

  /// Handle disconnect
  void _handleDisconnect(String reason, int code) {
    _cleanup();

    if (autoReconnect && _reconnectAttempts < maxReconnectAttempts) {
      _reconnectAttempts++;
      _updateState(WsConnectionState.reconnecting);

      _reconnectTimer = Timer(
        Duration(milliseconds: reconnectInterval),
        () {
          _doConnect().catchError((_) {
            // Reconnect failed, will try again or give up
          });
        },
      );
    } else {
      _updateState(WsConnectionState.disconnected);
      handlers.onDisconnect?.call(reason, code);
    }
  }

  /// Update connection state
  void _updateState(WsConnectionState newState) {
    _state = newState;
    handlers.onStateChange?.call(newState);
  }

  /// Clean up resources
  void _cleanup() {
    _clearConnectionTimer();
    _clearReconnectTimer();

    _subscription?.cancel();
    _subscription = null;

    _channel?.sink.close();
    _channel = null;
  }

  /// Clear connection timer
  void _clearConnectionTimer() {
    _connectionTimer?.cancel();
    _connectionTimer = null;
  }

  /// Clear reconnect timer
  void _clearReconnectTimer() {
    _reconnectTimer?.cancel();
    _reconnectTimer = null;
  }

  /// Dispose of the client
  void dispose() {
    _cleanup();
    _updateState(WsConnectionState.disconnected);
  }
}
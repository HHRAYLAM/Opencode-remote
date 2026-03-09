import 'package:meta/meta.dart';
import 'config.dart';
import 'exceptions.dart';
import 'protocol/message.dart';
import 'protocol/types.dart';

/// OpenCode Remote Client for Flutter/Dart
///
/// This client provides WebSocket connectivity to OpenCode Remote servers.
class OpenCodeRemoteClient {
  /// Client configuration
  final OpenCodeConfig config;

  /// Connection state
  bool _isConnected = false;

  /// Create a new client instance
  OpenCodeRemoteClient(this.config);

  /// Check if client is connected
  bool get isConnected => _isConnected;

  /// Connect to the server
  @visibleForTesting
  Future<void> connect() async {
    // Implementation will be added in Task 19
    _isConnected = true;
  }

  /// Disconnect from the server
  @visibleForTesting
  Future<void> disconnect() async {
    _isConnected = false;
  }

  /// Send a message to the server
  @visibleForTesting
  Future<void> send(Message message) async {
    if (!_isConnected) {
      throw const ConnectionException('Not connected');
    }
    // Implementation will be added in Task 19
  }

  /// Send a text prompt
  @visibleForTesting
  Future<String> sendPrompt(String text) async {
    if (!_isConnected) {
      throw const ConnectionException('Not connected');
    }
    // Implementation will be added in Task 19
    return '';
  }
}

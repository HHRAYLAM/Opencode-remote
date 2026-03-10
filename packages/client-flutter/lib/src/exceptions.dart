/// Base exception for OpenCode Remote SDK
abstract class OpenCodeException implements Exception {
  final String message;
  final dynamic originalError;

  const OpenCodeException(this.message, [this.originalError]);

  @override
  String toString() => 'OpenCodeException: $message';
}

/// Connection failed exception
class ConnectionException extends OpenCodeException {
  const ConnectionException([String? message, dynamic error])
      : super(message ?? 'Failed to connect', error);
}

/// Authentication failed exception
class AuthenticationException extends OpenCodeException {
  const AuthenticationException([String? message, dynamic error])
      : super(message ?? 'Authentication failed', error);
}

/// Message send/receive exception
class MessageException extends OpenCodeException {
  const MessageException([String? message, dynamic error])
      : super(message ?? 'Message error', error);
}

/// Timeout exception
class TimeoutException extends OpenCodeException {
  const TimeoutException([String? message, dynamic error])
      : super(message ?? 'Operation timed out', error);
}

/// Protocol error exception
class ProtocolException extends OpenCodeException {
  const ProtocolException([String? message, dynamic error])
      : super(message ?? 'Protocol error', error);
}

/// Client configuration
class OpenCodeConfig {
  /// Server host
  final String host;

  /// Server port
  final int port;

  /// Connection timeout in milliseconds
  final int timeout;

  /// Whether to use secure connection
  final bool secure;

  const OpenCodeConfig({
    this.host = 'localhost',
    this.port = 4097,
    this.timeout = 30000,
    this.secure = false,
  });

  /// Get WebSocket URL
  String get wsUrl {
    final protocol = secure ? 'wss' : 'ws';
    return '$protocol://$host:$port';
  }

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is OpenCodeConfig &&
          runtimeType == other.runtimeType &&
          host == other.host &&
          port == other.port &&
          timeout == other.timeout &&
          secure == other.secure;

  @override
  int get hashCode => host.hashCode ^ port.hashCode ^ timeout.hashCode ^ secure.hashCode;
}

/// Message role enum
enum MessageRole {
  user,
  assistant,
  system,
}

/// Session status enum
enum SessionStatus {
  active,
  paused,
  completed,
  error,
}

/// Tool status enum
enum ToolStatus {
  pending,
  running,
  completed,
  failed,
}

/// Connection state enum
enum ConnectionState {
  disconnected,
  connecting,
  connected,
  reconnecting,
}

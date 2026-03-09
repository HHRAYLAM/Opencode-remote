/// Message types for OpenCode Remote protocol
enum MessageType {
  text,
  toolCall,
  toolResult,
  sessionStart,
  sessionEnd,
  error,
}

/// Base message class
abstract class Message {
  final String id;
  final MessageType type;
  final DateTime timestamp;

  Message({
    required this.id,
    required this.type,
    DateTime? timestamp,
  }) : timestamp = timestamp ?? DateTime.now();

  Map<String, dynamic> toJson();
}

/// Text message
class TextMessage extends Message {
  final String content;
  final MessageRole role;

  TextMessage({
    required String id,
    required this.content,
    required this.role,
    DateTime? timestamp,
  }) : super(id: id, type: MessageType.text, timestamp: timestamp);

  @override
  Map<String, dynamic> toJson() => {
        'id': id,
        'type': 'text',
        'content': content,
        'role': role.toString().split('.').last,
        'timestamp': timestamp.toIso8601String(),
      };
}

/// Tool call message
class ToolCallMessage extends Message {
  final String toolName;
  final Map<String, dynamic> input;

  ToolCallMessage({
    required String id,
    required this.toolName,
    required this.input,
    DateTime? timestamp,
  }) : super(id: id, type: MessageType.toolCall, timestamp: timestamp);

  @override
  Map<String, dynamic> toJson() => {
        'id': id,
        'type': 'tool_call',
        'tool': toolName,
        'input': input,
        'timestamp': timestamp.toIso8601String(),
      };
}

/// Tool result message
class ToolResultMessage extends Message {
  final String requestId;
  final bool success;
  final dynamic output;
  final String? error;

  ToolResultMessage({
    required String id,
    required this.requestId,
    required this.success,
    this.output,
    this.error,
    DateTime? timestamp,
  }) : super(id: id, type: MessageType.toolResult, timestamp: timestamp);

  @override
  Map<String, dynamic> toJson() => {
        'id': id,
        'type': 'tool_result',
        'requestId': requestId,
        'success': success,
        if (output != null) 'output': output,
        if (error != null) 'error': error,
        'timestamp': timestamp.toIso8601String(),
      };
}

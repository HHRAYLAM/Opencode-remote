/**
 * Protocol Module
 * WebSocket message format and protocol definitions
 * 
 * Components:
 * - Error codes and messages (types.ts)
 * - Message types and interfaces (messages.ts)
 * - Session and connection state types
 * - Content block types for rich messages
 * 
 * Message Flow:
 * 1. Client connects and sends Hello with public key
 * 2. Server responds with HelloAck and its public key
 * 3. Key exchange establishes encrypted session
 * 4. Session start/end for conversation management
 * 5. Text/Content messages for communication
 * 6. Tool calls for remote tool execution
 */

// Protocol version
export { PROTOCOL_VERSION } from './types';

// Error codes and messages
export {
  ErrorCode,
  ErrorMessages,
  getErrorMessage,
  isSuccessCode,
  isAuthError,
  isConnectionError,
  isSessionError,
  isToolError,
  isServerError
} from './types';

// State enums
export {
  MessageDirection,
  ConnectionState,
  SessionState,
  ToolStatus
} from './types';

// Client and Session types
export {
  type ClientInfo,
  type SessionInfo,
  type ToolDefinition,
  type ToolRequest,
  type ToolResult
} from './types';

// Content blocks
export {
  type ContentBlockType,
  type BaseContentBlock,
  type TextContentBlock,
  type ImageContentBlock,
  type CodeContentBlock,
  type ToolUseContentBlock,
  type ToolResultContentBlock,
  type ContentBlock,
  isTextBlock,
  isImageBlock,
  isCodeBlock,
  isToolUseBlock,
  isToolResultBlock
} from './types';

// Message types
export {
  MessageType
} from './messages';

// Base message interface
export {
  type BaseMessage
} from './messages';

// Connection messages
export {
  type HelloMessage,
  type HelloAckMessage,
  type PingMessage,
  type PongMessage,
  type DisconnectMessage,
  type KeyExchangeMessage,
  type KeyExchangeAckMessage
} from './messages';

// Session messages
export {
  type SessionStartMessage,
  type SessionStartAckMessage,
  type SessionEndMessage,
  type SessionEndAckMessage,
  type SessionListMessage,
  type SessionListAckMessage,
  type SessionStateMessage
} from './messages';

// Content messages
export {
  type TextMessage,
  type ContentMessage
} from './messages';

// Tool messages
export {
  type ToolListMessage,
  type ToolListAckMessage,
  type ToolCallMessage,
  type ToolResultMessage
} from './messages';

// Error message
export {
  type ErrorMessage
} from './messages';

// Streaming messages
export {
  type StreamStartMessage,
  type StreamChunkMessage,
  type StreamEndMessage
} from './messages';

// Union type for all messages
export {
  type Message
} from './messages';

// Type guards
export {
  isHelloMessage,
  isHelloAckMessage,
  isPingMessage,
  isPongMessage,
  isDisconnectMessage,
  isKeyExchangeMessage,
  isKeyExchangeAckMessage,
  isSessionStartMessage,
  isSessionStartAckMessage,
  isSessionEndMessage,
  isSessionEndAckMessage,
  isSessionListMessage,
  isSessionListAckMessage,
  isSessionStateMessage,
  isTextMessage,
  isContentMessage,
  isToolListMessage,
  isToolListAckMessage,
  isToolCallMessage,
  isToolResultMessage,
  isErrorMessage,
  isStreamStartMessage,
  isStreamChunkMessage,
  isStreamEndMessage
} from './messages';

// Message factory functions
export {
  generateMessageId,
  createBaseMessage,
  createHelloMessage,
  createHelloAckMessage,
  createPingMessage,
  createPongMessage,
  createDisconnectMessage,
  createTextMessage,
  createContentMessage,
  createToolCallMessage,
  createToolResultMessage,
  createErrorMessage,
  createSessionStartMessage,
  createSessionStartAckMessage,
  createSessionEndMessage,
  createSessionEndAckMessage,
  createKeyExchangeMessage,
  createKeyExchangeAckMessage
} from './messages';

// Serialization utilities
export {
  serializeMessage,
  deserializeMessage
} from './messages';

/**
 * Protocol Usage Example:
 * 
 * ```typescript
 * // Client-side
 * import {
 *   createHelloMessage,
 *   createTextMessage,
 *   createToolCallMessage,
 *   MessageType
 * } from '@opencode/remote-core';
 * 
 * // Send hello
 * const hello = createHelloMessage({
 *   id: 'client-123',
 *   name: 'My App',
 *   version: '1.0.0',
 *   platform: 'web'
 * }, { publicKey: myPublicKey });
 * 
 * // Send text message
 * const text = createTextMessage('session-456', 'Hello OpenCode!');
 * 
 * // Server-side
 * import {
 *   deserializeMessage,
 *   isTextMessage,
 *   createHelloAckMessage,
 *   ErrorCode
 * } from '@opencode/remote-core';
 * 
 * // Handle incoming message
 * const msg = deserializeMessage(rawMessage);
 * 
 * if (isTextMessage(msg)) {
 *   console.log('Text:', msg.text);
 * }
 * ```
 */
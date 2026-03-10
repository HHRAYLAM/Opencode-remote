/**
 * Protocol Messages
 * WebSocket message definitions for client-server communication
 */

import {
  ErrorCode,
  ClientInfo,
  SessionInfo,
  ToolDefinition,
  ToolRequest,
  ToolResult,
  ContentBlock
} from './types';

/**
 * All possible message types
 */
export enum MessageType {
  // Connection lifecycle
  HELLO = 'hello',
  HELLO_ACK = 'hello_ack',
  PING = 'ping',
  PONG = 'pong',
  DISCONNECT = 'disconnect',

  // Session management
  SESSION_START = 'session_start',
  SESSION_START_ACK = 'session_start_ack',
  SESSION_END = 'session_end',
  SESSION_END_ACK = 'session_end_ack',
  SESSION_LIST = 'session_list',
  SESSION_LIST_ACK = 'session_list_ack',
  SESSION_STATE = 'session_state',

  // Key exchange
  KEY_EXCHANGE = 'key_exchange',
  KEY_EXCHANGE_ACK = 'key_exchange_ack',

  // Message content
  TEXT = 'text',
  CONTENT = 'content',

  // Tool operations
  TOOL_LIST = 'tool_list',
  TOOL_LIST_ACK = 'tool_list_ack',
  TOOL_CALL = 'tool_call',
  TOOL_RESULT = 'tool_result',

  // Error handling
  ERROR = 'error',

  // Streaming
  STREAM_START = 'stream_start',
  STREAM_CHUNK = 'stream_chunk',
  STREAM_END = 'stream_end'
}

/**
 * Base message interface
 */
export interface BaseMessage {
  /** Message type identifier */
  type: MessageType;
  /** Unique message ID for request-response correlation */
  id: string;
  /** Timestamp in milliseconds since epoch */
  timestamp: number;
  /** Protocol version */
  version?: string;
}

/**
 * Hello message - Initial handshake from client
 */
export interface HelloMessage extends BaseMessage {
  type: MessageType.HELLO;
  /** Client information */
  client: ClientInfo;
  /** Supported protocol versions */
  supportedVersions?: string[];
  /** Client public key for encryption (base64) */
  publicKey?: string;
  /** Authentication token (if available) */
  token?: string;
}

/**
 * Hello acknowledgment - Server response to hello
 */
export interface HelloAckMessage extends BaseMessage {
  type: MessageType.HELLO_ACK;
  /** Server-assigned client ID */
  clientId: string;
  /** Server public key for encryption (base64) */
  publicKey?: string;
  /** Selected protocol version */
  version: string;
  /** Authentication token for future requests */
  token?: string;
  /** Server capabilities */
  capabilities?: string[];
}

/**
 * Ping message - Connection keepalive
 */
export interface PingMessage extends BaseMessage {
  type: MessageType.PING;
  /** Optional timestamp for latency measurement */
  pingTimestamp?: number;
}

/**
 * Pong message - Response to ping
 */
export interface PongMessage extends BaseMessage {
  type: MessageType.PONG;
  /** Echoed timestamp from ping */
  pingTimestamp?: number;
}

/**
 * Disconnect message - Graceful disconnection
 */
export interface DisconnectMessage extends BaseMessage {
  type: MessageType.DISCONNECT;
  /** Reason for disconnection */
  reason?: string;
  /** Error code if applicable */
  code?: ErrorCode;
}

/**
 * Key exchange message - For establishing encrypted session
 */
export interface KeyExchangeMessage extends BaseMessage {
  type: MessageType.KEY_EXCHANGE;
  /** Ephemeral public key (base64) */
  ephemeralPublicKey: string;
  /** Session ID this key exchange is for */
  sessionId?: string;
}

/**
 * Key exchange acknowledgment
 */
export interface KeyExchangeAckMessage extends BaseMessage {
  type: MessageType.KEY_EXCHANGE_ACK;
  /** Server's ephemeral public key (base64) */
  ephemeralPublicKey: string;
  /** Whether key exchange was successful */
  success: boolean;
  /** Error message if unsuccessful */
  error?: string;
}

/**
 * Session start message - Request to start a new session
 */
export interface SessionStartMessage extends BaseMessage {
  type: MessageType.SESSION_START;
  /** Optional session name */
  name?: string;
  /** Initial session metadata */
  metadata?: Record<string, unknown>;
}

/**
 * Session start acknowledgment
 */
export interface SessionStartAckMessage extends BaseMessage {
  type: MessageType.SESSION_START_ACK;
  /** Created session information */
  session: SessionInfo;
  /** Whether session creation was successful */
  success: boolean;
  /** Error message if unsuccessful */
  error?: string;
}

/**
 * Session end message - Request to end a session
 */
export interface SessionEndMessage extends BaseMessage {
  type: MessageType.SESSION_END;
  /** Session ID to end */
  sessionId: string;
  /** Reason for ending session */
  reason?: string;
}

/**
 * Session end acknowledgment
 */
export interface SessionEndAckMessage extends BaseMessage {
  type: MessageType.SESSION_END_ACK;
  /** Session ID that was ended */
  sessionId: string;
  /** Whether session end was successful */
  success: boolean;
}

/**
 * Session list message - Request list of active sessions
 */
export interface SessionListMessage extends BaseMessage {
  type: MessageType.SESSION_LIST;
  /** Filter by client ID */
  clientId?: string;
}

/**
 * Session list acknowledgment
 */
export interface SessionListAckMessage extends BaseMessage {
  type: MessageType.SESSION_LIST_ACK;
  /** List of sessions */
  sessions: SessionInfo[];
}

/**
 * Session state update - Notification about session state changes
 */
export interface SessionStateMessage extends BaseMessage {
  type: MessageType.SESSION_STATE;
  /** Session ID */
  sessionId: string;
  /** New state */
  state: SessionInfo['state'];
  /** State change reason */
  reason?: string;
}

/**
 * Text message - Simple text content
 */
export interface TextMessage extends BaseMessage {
  type: MessageType.TEXT;
  /** Session ID for this message */
  sessionId: string;
  /** Text content */
  text: string;
  /** Optional role (user, assistant, system) */
  role?: 'user' | 'assistant' | 'system';
  /** Whether this message should be encrypted */
  encrypted?: boolean;
}

/**
 * Content message - Rich content with multiple blocks
 */
export interface ContentMessage extends BaseMessage {
  type: MessageType.CONTENT;
  /** Session ID for this message */
  sessionId: string;
  /** Content blocks */
  content: ContentBlock[];
  /** Optional role (user, assistant, system) */
  role?: 'user' | 'assistant' | 'system';
  /** Whether this message should be encrypted */
  encrypted?: boolean;
}

/**
 * Tool list message - Request available tools
 */
export interface ToolListMessage extends BaseMessage {
  type: MessageType.TOOL_LIST;
  /** Session ID */
  sessionId: string;
}

/**
 * Tool list acknowledgment
 */
export interface ToolListAckMessage extends BaseMessage {
  type: MessageType.TOOL_LIST_ACK;
  /** List of available tools */
  tools: ToolDefinition[];
}

/**
 * Tool call message - Request to execute a tool
 */
export interface ToolCallMessage extends BaseMessage {
  type: MessageType.TOOL_CALL;
  /** Session ID */
  sessionId: string;
  /** Tool execution request */
  request: ToolRequest;
  /** Whether to stream results */
  stream?: boolean;
}

/**
 * Tool result message - Response from tool execution
 */
export interface ToolResultMessage extends BaseMessage {
  type: MessageType.TOOL_RESULT;
  /** Session ID */
  sessionId: string;
  /** Tool execution result */
  result: ToolResult;
}

/**
 * Error message - Error notification
 */
export interface ErrorMessage extends BaseMessage {
  type: MessageType.ERROR;
  /** Error code */
  code: ErrorCode;
  /** Human-readable error message */
  message: string;
  /** Related message ID (if error is in response to a specific message) */
  relatedTo?: string;
  /** Additional error details */
  details?: Record<string, unknown>;
}

/**
 * Stream start message - Beginning of a streaming response
 */
export interface StreamStartMessage extends BaseMessage {
  type: MessageType.STREAM_START;
  /** Session ID */
  sessionId: string;
  /** Stream ID for correlation */
  streamId: string;
  /** Type of content being streamed */
  contentType: 'text' | 'tool_result';
  /** Related request ID (e.g., tool call ID) */
  requestId?: string;
}

/**
 * Stream chunk message - A chunk of streaming data
 */
export interface StreamChunkMessage extends BaseMessage {
  type: MessageType.STREAM_CHUNK;
  /** Session ID */
  sessionId: string;
  /** Stream ID this chunk belongs to */
  streamId: string;
  /** Chunk sequence number */
  sequence: number;
  /** Chunk content */
  content: string | ContentBlock;
  /** Whether this is the final chunk */
  isFinal?: boolean;
}

/**
 * Stream end message - End of streaming response
 */
export interface StreamEndMessage extends BaseMessage {
  type: MessageType.STREAM_END;
  /** Session ID */
  sessionId: string;
  /** Stream ID that ended */
  streamId: string;
  /** Whether stream completed successfully */
  success: boolean;
  /** Error message if unsuccessful */
  error?: string;
}

/**
 * Union type for all possible messages
 */
export type Message =
  | HelloMessage
  | HelloAckMessage
  | PingMessage
  | PongMessage
  | DisconnectMessage
  | KeyExchangeMessage
  | KeyExchangeAckMessage
  | SessionStartMessage
  | SessionStartAckMessage
  | SessionEndMessage
  | SessionEndAckMessage
  | SessionListMessage
  | SessionListAckMessage
  | SessionStateMessage
  | TextMessage
  | ContentMessage
  | ToolListMessage
  | ToolListAckMessage
  | ToolCallMessage
  | ToolResultMessage
  | ErrorMessage
  | StreamStartMessage
  | StreamChunkMessage
  | StreamEndMessage;

/**
 * Generate a unique message ID
 */
export function generateMessageId(): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 11);
  return `msg_${timestamp}_${random}`;
}

/**
 * Create a base message with common fields
 */
export function createBaseMessage<T extends MessageType>(type: T): BaseMessage & { type: T } {
  return {
    type,
    id: generateMessageId(),
    timestamp: Date.now()
  };
}

/**
 * Type guard for HelloMessage
 */
export function isHelloMessage(msg: Message): msg is HelloMessage {
  return msg.type === MessageType.HELLO;
}

/**
 * Type guard for HelloAckMessage
 */
export function isHelloAckMessage(msg: Message): msg is HelloAckMessage {
  return msg.type === MessageType.HELLO_ACK;
}

/**
 * Type guard for PingMessage
 */
export function isPingMessage(msg: Message): msg is PingMessage {
  return msg.type === MessageType.PING;
}

/**
 * Type guard for PongMessage
 */
export function isPongMessage(msg: Message): msg is PongMessage {
  return msg.type === MessageType.PONG;
}

/**
 * Type guard for DisconnectMessage
 */
export function isDisconnectMessage(msg: Message): msg is DisconnectMessage {
  return msg.type === MessageType.DISCONNECT;
}

/**
 * Type guard for KeyExchangeMessage
 */
export function isKeyExchangeMessage(msg: Message): msg is KeyExchangeMessage {
  return msg.type === MessageType.KEY_EXCHANGE;
}

/**
 * Type guard for KeyExchangeAckMessage
 */
export function isKeyExchangeAckMessage(msg: Message): msg is KeyExchangeAckMessage {
  return msg.type === MessageType.KEY_EXCHANGE_ACK;
}

/**
 * Type guard for SessionStartMessage
 */
export function isSessionStartMessage(msg: Message): msg is SessionStartMessage {
  return msg.type === MessageType.SESSION_START;
}

/**
 * Type guard for SessionStartAckMessage
 */
export function isSessionStartAckMessage(msg: Message): msg is SessionStartAckMessage {
  return msg.type === MessageType.SESSION_START_ACK;
}

/**
 * Type guard for SessionEndMessage
 */
export function isSessionEndMessage(msg: Message): msg is SessionEndMessage {
  return msg.type === MessageType.SESSION_END;
}

/**
 * Type guard for SessionEndAckMessage
 */
export function isSessionEndAckMessage(msg: Message): msg is SessionEndAckMessage {
  return msg.type === MessageType.SESSION_END_ACK;
}

/**
 * Type guard for SessionListMessage
 */
export function isSessionListMessage(msg: Message): msg is SessionListMessage {
  return msg.type === MessageType.SESSION_LIST;
}

/**
 * Type guard for SessionListAckMessage
 */
export function isSessionListAckMessage(msg: Message): msg is SessionListAckMessage {
  return msg.type === MessageType.SESSION_LIST_ACK;
}

/**
 * Type guard for SessionStateMessage
 */
export function isSessionStateMessage(msg: Message): msg is SessionStateMessage {
  return msg.type === MessageType.SESSION_STATE;
}

/**
 * Type guard for TextMessage
 */
export function isTextMessage(msg: Message): msg is TextMessage {
  return msg.type === MessageType.TEXT;
}

/**
 * Type guard for ContentMessage
 */
export function isContentMessage(msg: Message): msg is ContentMessage {
  return msg.type === MessageType.CONTENT;
}

/**
 * Type guard for ToolListMessage
 */
export function isToolListMessage(msg: Message): msg is ToolListMessage {
  return msg.type === MessageType.TOOL_LIST;
}

/**
 * Type guard for ToolListAckMessage
 */
export function isToolListAckMessage(msg: Message): msg is ToolListAckMessage {
  return msg.type === MessageType.TOOL_LIST_ACK;
}

/**
 * Type guard for ToolCallMessage
 */
export function isToolCallMessage(msg: Message): msg is ToolCallMessage {
  return msg.type === MessageType.TOOL_CALL;
}

/**
 * Type guard for ToolResultMessage
 */
export function isToolResultMessage(msg: Message): msg is ToolResultMessage {
  return msg.type === MessageType.TOOL_RESULT;
}

/**
 * Type guard for ErrorMessage
 */
export function isErrorMessage(msg: Message): msg is ErrorMessage {
  return msg.type === MessageType.ERROR;
}

/**
 * Type guard for StreamStartMessage
 */
export function isStreamStartMessage(msg: Message): msg is StreamStartMessage {
  return msg.type === MessageType.STREAM_START;
}

/**
 * Type guard for StreamChunkMessage
 */
export function isStreamChunkMessage(msg: Message): msg is StreamChunkMessage {
  return msg.type === MessageType.STREAM_CHUNK;
}

/**
 * Type guard for StreamEndMessage
 */
export function isStreamEndMessage(msg: Message): msg is StreamEndMessage {
  return msg.type === MessageType.STREAM_END;
}

/**
 * Create a hello message
 */
export function createHelloMessage(
  client: ClientInfo,
  options?: {
    publicKey?: string;
    token?: string;
    supportedVersions?: string[];
  }
): HelloMessage {
  return {
    ...createBaseMessage(MessageType.HELLO),
    client,
    publicKey: options?.publicKey,
    token: options?.token,
    supportedVersions: options?.supportedVersions
  };
}

/**
 * Create a hello acknowledgment message
 */
export function createHelloAckMessage(
  clientId: string,
  version: string,
  options?: {
    publicKey?: string;
    token?: string;
    capabilities?: string[];
  }
): HelloAckMessage {
  return {
    ...createBaseMessage(MessageType.HELLO_ACK),
    clientId,
    version,
    publicKey: options?.publicKey,
    token: options?.token,
    capabilities: options?.capabilities
  };
}

/**
 * Create a ping message
 */
export function createPingMessage(): PingMessage {
  return {
    ...createBaseMessage(MessageType.PING),
    pingTimestamp: Date.now()
  };
}

/**
 * Create a pong message
 */
export function createPongMessage(pingTimestamp?: number): PongMessage {
  return {
    ...createBaseMessage(MessageType.PONG),
    pingTimestamp
  };
}

/**
 * Create a disconnect message
 */
export function createDisconnectMessage(reason?: string, code?: ErrorCode): DisconnectMessage {
  return {
    ...createBaseMessage(MessageType.DISCONNECT),
    reason,
    code
  };
}

/**
 * Create a text message
 */
export function createTextMessage(
  sessionId: string,
  text: string,
  options?: {
    role?: 'user' | 'assistant' | 'system';
    encrypted?: boolean;
  }
): TextMessage {
  return {
    ...createBaseMessage(MessageType.TEXT),
    sessionId,
    text,
    role: options?.role,
    encrypted: options?.encrypted
  };
}

/**
 * Create a content message
 */
export function createContentMessage(
  sessionId: string,
  content: ContentBlock[],
  options?: {
    role?: 'user' | 'assistant' | 'system';
    encrypted?: boolean;
  }
): ContentMessage {
  return {
    ...createBaseMessage(MessageType.CONTENT),
    sessionId,
    content,
    role: options?.role,
    encrypted: options?.encrypted
  };
}

/**
 * Create a tool call message
 */
export function createToolCallMessage(
  sessionId: string,
  request: ToolRequest,
  stream?: boolean
): ToolCallMessage {
  return {
    ...createBaseMessage(MessageType.TOOL_CALL),
    sessionId,
    request,
    stream
  };
}

/**
 * Create a tool result message
 */
export function createToolResultMessage(
  sessionId: string,
  result: ToolResult
): ToolResultMessage {
  return {
    ...createBaseMessage(MessageType.TOOL_RESULT),
    sessionId,
    result
  };
}

/**
 * Create an error message
 */
export function createErrorMessage(
  code: ErrorCode,
  message: string,
  options?: {
    relatedTo?: string;
    details?: Record<string, unknown>;
  }
): ErrorMessage {
  return {
    ...createBaseMessage(MessageType.ERROR),
    code,
    message,
    relatedTo: options?.relatedTo,
    details: options?.details
  };
}

/**
 * Create a session start message
 */
export function createSessionStartMessage(
  options?: {
    name?: string;
    metadata?: Record<string, unknown>;
  }
): SessionStartMessage {
  return {
    ...createBaseMessage(MessageType.SESSION_START),
    name: options?.name,
    metadata: options?.metadata
  };
}

/**
 * Create a session start acknowledgment message
 */
export function createSessionStartAckMessage(
  session: SessionInfo,
  success: boolean,
  error?: string
): SessionStartAckMessage {
  return {
    ...createBaseMessage(MessageType.SESSION_START_ACK),
    session,
    success,
    error
  };
}

/**
 * Create a session end message
 */
export function createSessionEndMessage(
  sessionId: string,
  reason?: string
): SessionEndMessage {
  return {
    ...createBaseMessage(MessageType.SESSION_END),
    sessionId,
    reason
  };
}

/**
 * Create a session end acknowledgment message
 */
export function createSessionEndAckMessage(
  sessionId: string,
  success: boolean
): SessionEndAckMessage {
  return {
    ...createBaseMessage(MessageType.SESSION_END_ACK),
    sessionId,
    success
  };
}

/**
 * Create a key exchange message
 */
export function createKeyExchangeMessage(
  ephemeralPublicKey: string,
  sessionId?: string
): KeyExchangeMessage {
  return {
    ...createBaseMessage(MessageType.KEY_EXCHANGE),
    ephemeralPublicKey,
    sessionId
  };
}

/**
 * Create a key exchange acknowledgment message
 */
export function createKeyExchangeAckMessage(
  ephemeralPublicKey: string,
  success: boolean,
  error?: string
): KeyExchangeAckMessage {
  return {
    ...createBaseMessage(MessageType.KEY_EXCHANGE_ACK),
    ephemeralPublicKey,
    success,
    error
  };
}

/**
 * Serialize a message to JSON string
 */
export function serializeMessage(message: Message): string {
  return JSON.stringify(message);
}

/**
 * Deserialize a JSON string to a message object
 */
export function deserializeMessage(json: string): Message {
  const parsed = JSON.parse(json) as Message;
  
  // Validate that it has required message fields
  if (!parsed.type || !parsed.id || !parsed.timestamp) {
    throw new Error('Invalid message format: missing required fields');
  }
  
  // Validate that type is a valid MessageType
  if (!Object.values(MessageType).includes(parsed.type)) {
    throw new Error(`Invalid message type: ${parsed.type}`);
  }
  
  return parsed;
}
/**
 * Protocol Types
 * Base types and error codes for WebSocket communication
 */

/**
 * Protocol version for compatibility checking
 */
export const PROTOCOL_VERSION = '1.0.0';

/**
 * Error codes for protocol communication
 * Following standard WebSocket close codes (1000-4999) and custom application codes
 */
export enum ErrorCode {
  // Success
  SUCCESS = 0,

  // General errors (1-99)
  UNKNOWN_ERROR = 1,
  INVALID_MESSAGE = 2,
  INVALID_MESSAGE_TYPE = 3,
  INVALID_PAYLOAD = 4,
  ENCRYPTION_ERROR = 5,
  DECRYPTION_ERROR = 6,

  // Authentication errors (100-199)
  UNAUTHORIZED = 100,
  INVALID_TOKEN = 101,
  TOKEN_EXPIRED = 102,
  INVALID_SESSION = 103,
  SESSION_EXPIRED = 104,
  KEY_EXCHANGE_FAILED = 105,

  // Connection errors (200-299)
  CONNECTION_REFUSED = 200,
  CONNECTION_TIMEOUT = 201,
  CONNECTION_DROPPED = 202,
  MAX_CONNECTIONS_REACHED = 203,
  RATE_LIMIT_EXCEEDED = 204,

  // Session errors (300-399)
  SESSION_NOT_FOUND = 300,
  SESSION_ALREADY_EXISTS = 301,
  SESSION_LIMIT_REACHED = 302,
  SESSION_CREATION_FAILED = 303,

  // Tool errors (400-499)
  TOOL_NOT_FOUND = 400,
  TOOL_EXECUTION_FAILED = 401,
  TOOL_TIMEOUT = 402,
  INVALID_TOOL_INPUT = 403,

  // Server errors (500-599)
  INTERNAL_ERROR = 500,
  SERVICE_UNAVAILABLE = 501,
  MAINTENANCE_MODE = 502
}

/**
 * Human-readable error messages for each error code
 */
export const ErrorMessages: Record<ErrorCode, string> = {
  [ErrorCode.SUCCESS]: 'Success',
  [ErrorCode.UNKNOWN_ERROR]: 'Unknown error occurred',
  [ErrorCode.INVALID_MESSAGE]: 'Invalid message format',
  [ErrorCode.INVALID_MESSAGE_TYPE]: 'Invalid or unknown message type',
  [ErrorCode.INVALID_PAYLOAD]: 'Invalid message payload',
  [ErrorCode.ENCRYPTION_ERROR]: 'Failed to encrypt message',
  [ErrorCode.DECRYPTION_ERROR]: 'Failed to decrypt message',

  [ErrorCode.UNAUTHORIZED]: 'Unauthorized access',
  [ErrorCode.INVALID_TOKEN]: 'Invalid authentication token',
  [ErrorCode.TOKEN_EXPIRED]: 'Authentication token has expired',
  [ErrorCode.INVALID_SESSION]: 'Invalid session ID',
  [ErrorCode.SESSION_EXPIRED]: 'Session has expired',
  [ErrorCode.KEY_EXCHANGE_FAILED]: 'Key exchange failed',

  [ErrorCode.CONNECTION_REFUSED]: 'Connection refused',
  [ErrorCode.CONNECTION_TIMEOUT]: 'Connection timed out',
  [ErrorCode.CONNECTION_DROPPED]: 'Connection dropped unexpectedly',
  [ErrorCode.MAX_CONNECTIONS_REACHED]: 'Maximum connections reached',
  [ErrorCode.RATE_LIMIT_EXCEEDED]: 'Rate limit exceeded',

  [ErrorCode.SESSION_NOT_FOUND]: 'Session not found',
  [ErrorCode.SESSION_ALREADY_EXISTS]: 'Session already exists',
  [ErrorCode.SESSION_LIMIT_REACHED]: 'Maximum sessions reached',
  [ErrorCode.SESSION_CREATION_FAILED]: 'Failed to create session',

  [ErrorCode.TOOL_NOT_FOUND]: 'Tool not found',
  [ErrorCode.TOOL_EXECUTION_FAILED]: 'Tool execution failed',
  [ErrorCode.TOOL_TIMEOUT]: 'Tool execution timed out',
  [ErrorCode.INVALID_TOOL_INPUT]: 'Invalid tool input',

  [ErrorCode.INTERNAL_ERROR]: 'Internal server error',
  [ErrorCode.SERVICE_UNAVAILABLE]: 'Service unavailable',
  [ErrorCode.MAINTENANCE_MODE]: 'Server is in maintenance mode'
};

/**
 * Get human-readable error message for an error code
 */
export function getErrorMessage(code: ErrorCode): string {
  return ErrorMessages[code] ?? ErrorMessages[ErrorCode.UNKNOWN_ERROR];
}

/**
 * Check if an error code represents a successful operation
 */
export function isSuccessCode(code: ErrorCode): boolean {
  return code === ErrorCode.SUCCESS;
}

/**
 * Check if an error code represents an authentication error
 */
export function isAuthError(code: ErrorCode): boolean {
  return code >= ErrorCode.UNAUTHORIZED && code <= ErrorCode.KEY_EXCHANGE_FAILED;
}

/**
 * Check if an error code represents a connection error
 */
export function isConnectionError(code: ErrorCode): boolean {
  return code >= ErrorCode.CONNECTION_REFUSED && code <= ErrorCode.RATE_LIMIT_EXCEEDED;
}

/**
 * Check if an error code represents a session error
 */
export function isSessionError(code: ErrorCode): boolean {
  return code >= ErrorCode.SESSION_NOT_FOUND && code <= ErrorCode.SESSION_CREATION_FAILED;
}

/**
 * Check if an error code represents a tool error
 */
export function isToolError(code: ErrorCode): boolean {
  return code >= ErrorCode.TOOL_NOT_FOUND && code <= ErrorCode.INVALID_TOOL_INPUT;
}

/**
 * Check if an error code represents a server error
 */
export function isServerError(code: ErrorCode): boolean {
  return code >= ErrorCode.INTERNAL_ERROR && code <= ErrorCode.MAINTENANCE_MODE;
}

/**
 * Message direction indicator
 */
export enum MessageDirection {
  CLIENT_TO_SERVER = 'c2s',
  SERVER_TO_CLIENT = 's2c',
  PEER_TO_PEER = 'p2p'
}

/**
 * Connection state
 */
export enum ConnectionState {
  DISCONNECTED = 'disconnected',
  CONNECTING = 'connecting',
  CONNECTED = 'connected',
  AUTHENTICATING = 'authenticating',
  AUTHENTICATED = 'authenticated',
  DISCONNECTING = 'disconnecting',
  ERROR = 'error'
}

/**
 * Session state
 */
export enum SessionState {
  IDLE = 'idle',
  ACTIVE = 'active',
  PAUSED = 'paused',
  ENDED = 'ended',
  ERROR = 'error'
}

/**
 * Tool execution status
 */
export enum ToolStatus {
  PENDING = 'pending',
  RUNNING = 'running',
  COMPLETED = 'completed',
  FAILED = 'failed',
  TIMEOUT = 'timeout',
  CANCELLED = 'cancelled'
}

/**
 * Client metadata
 */
export interface ClientInfo {
  /** Client identifier (unique per connection) */
  id: string;
  /** Client name (user-defined) */
  name?: string;
  /** Client version */
  version?: string;
  /** Platform/OS */
  platform?: string;
  /** Device type */
  deviceType?: 'mobile' | 'desktop' | 'web' | 'cli' | 'other';
  /** Timestamp when client connected */
  connectedAt?: number;
}

/**
 * Session metadata
 */
export interface SessionInfo {
  /** Session identifier */
  id: string;
  /** Client that owns this session */
  clientId: string;
  /** Session state */
  state: SessionState;
  /** Timestamp when session was created */
  createdAt: number;
  /** Timestamp when session was last active */
  lastActiveAt: number;
  /** Optional session name */
  name?: string;
  /** Optional session metadata */
  metadata?: Record<string, unknown>;
}

/**
 * Tool definition
 */
export interface ToolDefinition {
  /** Tool name/identifier */
  name: string;
  /** Human-readable description */
  description?: string;
  /** JSON Schema for input parameters */
  inputSchema?: Record<string, unknown>;
  /** Tool version */
  version?: string;
  /** Tool category */
  category?: string;
}

/**
 * Tool execution request
 */
export interface ToolRequest {
  /** Request identifier */
  id: string;
  /** Tool name to execute */
  tool: string;
  /** Input parameters */
  input: Record<string, unknown>;
  /** Optional timeout in milliseconds */
  timeout?: number;
}

/**
 * Tool execution result
 */
export interface ToolResult {
  /** Request identifier this result corresponds to */
  requestId: string;
  /** Tool name that was executed */
  tool: string;
  /** Execution status */
  status: ToolStatus;
  /** Output data (on success) */
  output?: unknown;
  /** Error message (on failure) */
  error?: string;
  /** Execution duration in milliseconds */
  duration?: number;
}

/**
 * Content block types for rich messages
 */
export type ContentBlockType = 'text' | 'image' | 'code' | 'tool_use' | 'tool_result';

/**
 * Base content block interface
 */
export interface BaseContentBlock {
  type: ContentBlockType;
}

/**
 * Text content block
 */
export interface TextContentBlock extends BaseContentBlock {
  type: 'text';
  text: string;
}

/**
 * Image content block
 */
export interface ImageContentBlock extends BaseContentBlock {
  type: 'image';
  source: {
    type: 'base64' | 'url';
    media_type?: string;
    data?: string;
    url?: string;
  };
}

/**
 * Code content block
 */
export interface CodeContentBlock extends BaseContentBlock {
  type: 'code';
  code: string;
  language?: string;
}

/**
 * Tool use content block
 */
export interface ToolUseContentBlock extends BaseContentBlock {
  type: 'tool_use';
  id: string;
  name: string;
  input: Record<string, unknown>;
}

/**
 * Tool result content block
 */
export interface ToolResultContentBlock extends BaseContentBlock {
  type: 'tool_result';
  tool_use_id: string;
  content: string | ContentBlock[];
  is_error?: boolean;
}

/**
 * Union type for all content blocks
 */
export type ContentBlock =
  | TextContentBlock
  | ImageContentBlock
  | CodeContentBlock
  | ToolUseContentBlock
  | ToolResultContentBlock;

/**
 * Helper function to check if content block is text
 */
export function isTextBlock(block: ContentBlock): block is TextContentBlock {
  return block.type === 'text';
}

/**
 * Helper function to check if content block is image
 */
export function isImageBlock(block: ContentBlock): block is ImageContentBlock {
  return block.type === 'image';
}

/**
 * Helper function to check if content block is code
 */
export function isCodeBlock(block: ContentBlock): block is CodeContentBlock {
  return block.type === 'code';
}

/**
 * Helper function to check if content block is tool use
 */
export function isToolUseBlock(block: ContentBlock): block is ToolUseContentBlock {
  return block.type === 'tool_use';
}

/**
 * Helper function to check if content block is tool result
 */
export function isToolResultBlock(block: ContentBlock): block is ToolResultContentBlock {
  return block.type === 'tool_result';
}
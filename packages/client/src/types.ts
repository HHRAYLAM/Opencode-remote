/**
 * Client-specific types for @opencode/remote-client
 */

import type {
  ConnectionState,
  SessionInfo,
  ToolDefinition,
  ToolResult,
  ContentBlock,
  ErrorCode
} from '@opencode/remote-core';

/**
 * Client configuration options
 */
export interface ClientConfig {
  /** WebSocket server URL (e.g., ws://localhost:3000 or wss://server.com) */
  url: string;
  /** Client name identifier */
  name?: string;
  /** Client version */
  version?: string;
  /** Platform identifier */
  platform?: string;
  /** Device type */
  deviceType?: 'mobile' | 'desktop' | 'web' | 'cli' | 'other';
  /** Auto-reconnect on disconnect */
  autoReconnect?: boolean;
  /** Reconnect interval in milliseconds */
  reconnectInterval?: number;
  /** Maximum reconnection attempts (0 = infinite) */
  maxReconnectAttempts?: number;
  /** Connection timeout in milliseconds */
  connectionTimeout?: number;
  /** Ping interval in milliseconds (0 = disabled) */
  pingInterval?: number;
  /** Enable encryption */
  enableEncryption?: boolean;
  /** Authentication token */
  token?: string;
}

/**
 * Internal client state
 */
export interface ClientState {
  /** Current connection state */
  connectionState: ConnectionState;
  /** Assigned client ID from server */
  clientId: string | null;
  /** Active session */
  activeSession: SessionInfo | null;
  /** Available tools */
  tools: ToolDefinition[];
  /** Server capabilities */
  capabilities: string[];
  /** Whether encryption is enabled */
  encrypted: boolean;
}

/**
 * Event handlers for the client
 */
export interface ClientEventHandlers {
  /** Called when connection state changes */
  onStateChange?: (state: ConnectionState) => void;
  /** Called when connected to server */
  onConnect?: () => void;
  /** Called when disconnected from server */
  onDisconnect?: (reason?: string, code?: ErrorCode) => void;
  /** Called when an error occurs */
  onError?: (error: Error, code?: ErrorCode) => void;
  /** Called when a session is started */
  onSessionStart?: (session: SessionInfo) => void;
  /** Called when a session ends */
  onSessionEnd?: (sessionId: string) => void;
  /** Called when a text message is received */
  onTextMessage?: (sessionId: string, text: string, role?: string) => void;
  /** Called when content is received */
  onContent?: (sessionId: string, content: ContentBlock[], role?: string) => void;
  /** Called when a tool result is received */
  onToolResult?: (sessionId: string, result: ToolResult) => void;
  /** Called when streaming starts */
  onStreamStart?: (sessionId: string, streamId: string) => void;
  /** Called when a stream chunk is received */
  onStreamChunk?: (sessionId: string, streamId: string, content: string) => void;
  /** Called when streaming ends */
  onStreamEnd?: (sessionId: string, streamId: string, success: boolean) => void;
}

/**
 * Options for sending a text message
 */
export interface SendTextOptions {
  /** Message role */
  role?: 'user' | 'assistant' | 'system';
  /** Whether to encrypt the message */
  encrypted?: boolean;
}

/**
 * Options for calling a tool
 */
export interface ToolCallOptions {
  /** Whether to stream the result */
  stream?: boolean;
  /** Timeout in milliseconds */
  timeout?: number;
}

/**
 * Result of a tool call
 */
export interface ToolCallResult {
  /** Whether the call was successful */
  success: boolean;
  /** Tool result (if successful) */
  result?: ToolResult;
  /** Error message (if failed) */
  error?: string;
}

/**
 * Stream handler for tool streaming
 */
export interface StreamHandler {
  /** Called for each chunk */
  onChunk: (content: string) => void;
  /** Called when stream ends */
  onComplete: (success: boolean, error?: string) => void;
}
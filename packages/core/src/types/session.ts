/**
 * Session related type definitions
 */

/**
 * Session status enumeration
 */
export type SessionStatus = 'idle' | 'busy' | 'error' | 'closed';

/**
 * Session state interface
 */
export interface SessionState {
  /** Current session status */
  status: SessionStatus;
  /** Current model being used */
  model?: string;
  /** List of available tools */
  tools?: string[];
  /** Error message if status is 'error' */
  error?: string;
}

/**
 * Session configuration options
 */
export interface SessionConfig {
  /** Model identifier to use */
  model?: string;
  /** System prompt for the session */
  systemPrompt?: string;
  /** Maximum conversation turns */
  maxTurns?: number;
  /** Enable/disable tool usage */
  enableTools?: boolean;
  /** Custom headers for API requests */
  headers?: Record<string, string>;
  /** Request timeout in milliseconds */
  timeout?: number;
}

/**
 * Session interface representing a conversation session
 */
export interface Session {
  /** Unique session identifier */
  id: string;
  /** Session configuration */
  config: SessionConfig;
  /** Current session state */
  state: SessionState;
  /** Session creation timestamp */
  createdAt: Date;
  /** Last activity timestamp */
  lastActivityAt: Date;
}

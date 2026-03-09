/**
 * Message related type definitions
 */

import type { ToolCall, ToolResult } from './tool';

/**
 * Message role enumeration
 */
export type MessageRole = 'system' | 'user' | 'assistant';

/**
 * Message type enumeration
 */
export type MessageType = 'text' | 'tool_call' | 'tool_result';

/**
 * Text message content
 */
export interface TextContent {
  type: 'text';
  text: string;
}

/**
 * Image content (for multimodal support)
 */
export interface ImageContent {
  type: 'image';
  data: string; // base64 encoded image or URL
  mimeType?: string;
}

/**
 * Message content union type
 */
export type MessageContent = TextContent | ImageContent;

/**
 * Base message interface
 */
export interface BaseMessage {
  /** Unique message identifier */
  id: string;
  /** Message role */
  role: MessageRole;
  /** Message content */
  content: MessageContent[];
  /** Message timestamp */
  timestamp: Date;
  /** Optional metadata */
  metadata?: Record<string, unknown>;
}

/**
 * System message interface
 */
export interface SystemMessage extends BaseMessage {
  role: 'system';
}

/**
 * Text message interface (user/assistant)
 */
export interface TextMessage extends BaseMessage {
  role: 'user' | 'assistant';
  type: 'text';
}

/**
 * Tool call message interface
 */
export interface ToolCallMessage extends BaseMessage {
  role: 'assistant';
  type: 'tool_call';
  toolCalls: ToolCall[];
}

/**
 * Tool result message interface
 */
export interface ToolResultMessage extends BaseMessage {
  role: 'user';
  type: 'tool_result';
  toolResults: ToolResult[];
}

/**
 * Message union type - represents any message in the conversation
 */
export type Message = 
  | SystemMessage
  | TextMessage
  | ToolCallMessage
  | ToolResultMessage;

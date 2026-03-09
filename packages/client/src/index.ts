/**
 * @opencode/remote-client
 * JavaScript/TypeScript client for OpenCode Remote SDK
 */

export const VERSION = '0.0.0';

// Main client
export { OpenCodeClient } from './client';

// Types
export type {
  ClientConfig,
  ClientState,
  ClientEventHandlers,
  SendTextOptions,
  ToolCallOptions,
  ToolCallResult,
  StreamHandler
} from './types';

// Re-export useful types from core
export {
  ConnectionState,
  SessionState,
  ToolStatus,
  ErrorCode,
  MessageType
} from '@opencode/remote-core';

export type {
  SessionInfo,
  ToolDefinition,
  ToolRequest,
  ToolResult,
  ContentBlock,
  TextContentBlock,
  ImageContentBlock,
  CodeContentBlock,
  ToolUseContentBlock,
  ToolResultContentBlock
} from '@opencode/remote-core';

export default {
  VERSION
};
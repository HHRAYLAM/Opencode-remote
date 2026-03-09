/**
 * Tests for Protocol Types
 */

import { describe, it, expect } from 'vitest';
import {
  ErrorCode,
  ErrorMessages,
  getErrorMessage,
  isSuccessCode,
  isAuthError,
  isConnectionError,
  isSessionError,
  isToolError,
  isServerError,
  PROTOCOL_VERSION,
  MessageDirection,
  ConnectionState,
  SessionState,
  ToolStatus,
  isTextBlock,
  isImageBlock,
  isCodeBlock,
  isToolUseBlock,
  isToolResultBlock,
  type ContentBlock,
  type TextContentBlock,
  type ImageContentBlock,
  type CodeContentBlock,
  type ToolUseContentBlock,
  type ToolResultContentBlock
} from '../../src/protocol';

describe('Protocol Types', () => {
  describe('PROTOCOL_VERSION', () => {
    it('should have a version string', () => {
      expect(PROTOCOL_VERSION).toBeDefined();
      expect(typeof PROTOCOL_VERSION).toBe('string');
      expect(PROTOCOL_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
    });
  });

  describe('ErrorCode', () => {
    it('should have SUCCESS code as 0', () => {
      expect(ErrorCode.SUCCESS).toBe(0);
    });

    it('should have general errors in range 1-99', () => {
      expect(ErrorCode.UNKNOWN_ERROR).toBe(1);
      expect(ErrorCode.INVALID_MESSAGE).toBe(2);
      expect(ErrorCode.ENCRYPTION_ERROR).toBeLessThan(100);
    });

    it('should have auth errors in range 100-199', () => {
      expect(ErrorCode.UNAUTHORIZED).toBe(100);
      expect(ErrorCode.KEY_EXCHANGE_FAILED).toBeLessThan(200);
      expect(ErrorCode.UNAUTHORIZED).toBeGreaterThanOrEqual(100);
    });

    it('should have connection errors in range 200-299', () => {
      expect(ErrorCode.CONNECTION_REFUSED).toBe(200);
      expect(ErrorCode.RATE_LIMIT_EXCEEDED).toBeLessThan(300);
      expect(ErrorCode.CONNECTION_REFUSED).toBeGreaterThanOrEqual(200);
    });

    it('should have session errors in range 300-399', () => {
      expect(ErrorCode.SESSION_NOT_FOUND).toBe(300);
      expect(ErrorCode.SESSION_CREATION_FAILED).toBeLessThan(400);
      expect(ErrorCode.SESSION_NOT_FOUND).toBeGreaterThanOrEqual(300);
    });

    it('should have tool errors in range 400-499', () => {
      expect(ErrorCode.TOOL_NOT_FOUND).toBe(400);
      expect(ErrorCode.INVALID_TOOL_INPUT).toBeLessThan(500);
      expect(ErrorCode.TOOL_NOT_FOUND).toBeGreaterThanOrEqual(400);
    });

    it('should have server errors in range 500-599', () => {
      expect(ErrorCode.INTERNAL_ERROR).toBe(500);
      expect(ErrorCode.MAINTENANCE_MODE).toBeLessThan(600);
      expect(ErrorCode.INTERNAL_ERROR).toBeGreaterThanOrEqual(500);
    });
  });

  describe('ErrorMessages', () => {
    it('should have messages for all error codes', () => {
      const codes = Object.values(ErrorCode).filter(v => typeof v === 'number') as ErrorCode[];
      for (const code of codes) {
        expect(ErrorMessages[code]).toBeDefined();
        expect(typeof ErrorMessages[code]).toBe('string');
      }
    });
  });

  describe('getErrorMessage', () => {
    it('should return correct message for valid code', () => {
      expect(getErrorMessage(ErrorCode.SUCCESS)).toBe('Success');
      expect(getErrorMessage(ErrorCode.UNAUTHORIZED)).toBe('Unauthorized access');
    });

    it('should return unknown error message for invalid code', () => {
      // @ts-expect-error Testing invalid code
      expect(getErrorMessage(999999)).toBe('Unknown error occurred');
    });
  });

  describe('Error type checks', () => {
    it('isSuccessCode should return true only for SUCCESS', () => {
      expect(isSuccessCode(ErrorCode.SUCCESS)).toBe(true);
      expect(isSuccessCode(ErrorCode.UNAUTHORIZED)).toBe(false);
      expect(isSuccessCode(ErrorCode.INTERNAL_ERROR)).toBe(false);
    });

    it('isAuthError should return true for auth errors', () => {
      expect(isAuthError(ErrorCode.UNAUTHORIZED)).toBe(true);
      expect(isAuthError(ErrorCode.INVALID_TOKEN)).toBe(true);
      expect(isAuthError(ErrorCode.KEY_EXCHANGE_FAILED)).toBe(true);
      expect(isAuthError(ErrorCode.SUCCESS)).toBe(false);
      expect(isAuthError(ErrorCode.INTERNAL_ERROR)).toBe(false);
    });

    it('isConnectionError should return true for connection errors', () => {
      expect(isConnectionError(ErrorCode.CONNECTION_REFUSED)).toBe(true);
      expect(isConnectionError(ErrorCode.CONNECTION_TIMEOUT)).toBe(true);
      expect(isConnectionError(ErrorCode.RATE_LIMIT_EXCEEDED)).toBe(true);
      expect(isConnectionError(ErrorCode.SUCCESS)).toBe(false);
      expect(isConnectionError(ErrorCode.UNAUTHORIZED)).toBe(false);
    });

    it('isSessionError should return true for session errors', () => {
      expect(isSessionError(ErrorCode.SESSION_NOT_FOUND)).toBe(true);
      expect(isSessionError(ErrorCode.SESSION_ALREADY_EXISTS)).toBe(true);
      expect(isSessionError(ErrorCode.SESSION_CREATION_FAILED)).toBe(true);
      expect(isSessionError(ErrorCode.SUCCESS)).toBe(false);
      expect(isSessionError(ErrorCode.UNAUTHORIZED)).toBe(false);
    });

    it('isToolError should return true for tool errors', () => {
      expect(isToolError(ErrorCode.TOOL_NOT_FOUND)).toBe(true);
      expect(isToolError(ErrorCode.TOOL_EXECUTION_FAILED)).toBe(true);
      expect(isToolError(ErrorCode.INVALID_TOOL_INPUT)).toBe(true);
      expect(isToolError(ErrorCode.SUCCESS)).toBe(false);
      expect(isToolError(ErrorCode.SESSION_NOT_FOUND)).toBe(false);
    });

    it('isServerError should return true for server errors', () => {
      expect(isServerError(ErrorCode.INTERNAL_ERROR)).toBe(true);
      expect(isServerError(ErrorCode.SERVICE_UNAVAILABLE)).toBe(true);
      expect(isServerError(ErrorCode.MAINTENANCE_MODE)).toBe(true);
      expect(isServerError(ErrorCode.SUCCESS)).toBe(false);
      expect(isServerError(ErrorCode.TOOL_NOT_FOUND)).toBe(false);
    });
  });

  describe('Enums', () => {
    it('MessageDirection should have expected values', () => {
      expect(MessageDirection.CLIENT_TO_SERVER).toBe('c2s');
      expect(MessageDirection.SERVER_TO_CLIENT).toBe('s2c');
      expect(MessageDirection.PEER_TO_PEER).toBe('p2p');
    });

    it('ConnectionState should have expected values', () => {
      expect(ConnectionState.DISCONNECTED).toBe('disconnected');
      expect(ConnectionState.CONNECTING).toBe('connecting');
      expect(ConnectionState.CONNECTED).toBe('connected');
      expect(ConnectionState.AUTHENTICATED).toBe('authenticated');
      expect(ConnectionState.ERROR).toBe('error');
    });

    it('SessionState should have expected values', () => {
      expect(SessionState.IDLE).toBe('idle');
      expect(SessionState.ACTIVE).toBe('active');
      expect(SessionState.PAUSED).toBe('paused');
      expect(SessionState.ENDED).toBe('ended');
      expect(SessionState.ERROR).toBe('error');
    });

    it('ToolStatus should have expected values', () => {
      expect(ToolStatus.PENDING).toBe('pending');
      expect(ToolStatus.RUNNING).toBe('running');
      expect(ToolStatus.COMPLETED).toBe('completed');
      expect(ToolStatus.FAILED).toBe('failed');
      expect(ToolStatus.TIMEOUT).toBe('timeout');
      expect(ToolStatus.CANCELLED).toBe('cancelled');
    });
  });

  describe('Content Block Type Guards', () => {
    const textBlock: TextContentBlock = { type: 'text', text: 'Hello' };
    const imageBlock: ImageContentBlock = {
      type: 'image',
      source: { type: 'base64', data: 'abc123' }
    };
    const codeBlock: CodeContentBlock = { type: 'code', code: 'console.log(1)', language: 'js' };
    const toolUseBlock: ToolUseContentBlock = {
      type: 'tool_use',
      id: 'tool-1',
      name: 'read_file',
      input: { path: '/test.txt' }
    };
    const toolResultBlock: ToolResultContentBlock = {
      type: 'tool_result',
      tool_use_id: 'tool-1',
      content: 'file contents'
    };

    it('isTextBlock should correctly identify text blocks', () => {
      expect(isTextBlock(textBlock)).toBe(true);
      expect(isTextBlock(imageBlock)).toBe(false);
    });

    it('isImageBlock should correctly identify image blocks', () => {
      expect(isImageBlock(imageBlock)).toBe(true);
      expect(isImageBlock(textBlock)).toBe(false);
    });

    it('isCodeBlock should correctly identify code blocks', () => {
      expect(isCodeBlock(codeBlock)).toBe(true);
      expect(isCodeBlock(textBlock)).toBe(false);
    });

    it('isToolUseBlock should correctly identify tool use blocks', () => {
      expect(isToolUseBlock(toolUseBlock)).toBe(true);
      expect(isToolUseBlock(textBlock)).toBe(false);
    });

    it('isToolResultBlock should correctly identify tool result blocks', () => {
      expect(isToolResultBlock(toolResultBlock)).toBe(true);
      expect(isToolResultBlock(textBlock)).toBe(false);
    });
  });
});
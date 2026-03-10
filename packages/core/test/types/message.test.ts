/**
 * Tests for Message Types
 */

import { describe, it, expect } from 'vitest';
import type {
  MessageRole,
  MessageType,
  TextContent,
  ImageContent,
  MessageContent,
  BaseMessage,
  SystemMessage,
  TextMessage,
  ToolCallMessage,
  ToolResultMessage,
  Message
} from '../../src/types/message';
import type { ToolCall, ToolResult } from '../../src/types/tool';

describe('Message Types', () => {
  describe('Type Definitions', () => {
    it('MessageRole should be one of system, user, assistant', () => {
      const roles: MessageRole[] = ['system', 'user', 'assistant'];
      expect(roles).toHaveLength(3);
    });

    it('MessageType should be one of text, tool_call, tool_result', () => {
      const types: MessageType[] = ['text', 'tool_call', 'tool_result'];
      expect(types).toHaveLength(3);
    });
  });

  describe('TextContent', () => {
    it('should create valid TextContent', () => {
      const textContent: TextContent = {
        type: 'text',
        text: 'Hello, World!'
      };

      expect(textContent.type).toBe('text');
      expect(textContent.text).toBe('Hello, World!');
    });

    it('should handle empty text', () => {
      const textContent: TextContent = {
        type: 'text',
        text: ''
      };

      expect(textContent.text).toBe('');
    });

    it('should handle long text', () => {
      const longText = 'A'.repeat(10000);
      const textContent: TextContent = {
        type: 'text',
        text: longText
      };

      expect(textContent.text).toBe(longText);
    });

    it('should handle unicode text', () => {
      const textContent: TextContent = {
        type: 'text',
        text: 'Hello 世界! 🌍'
      };

      expect(textContent.text).toBe('Hello 世界! 🌍');
    });
  });

  describe('ImageContent', () => {
    it('should create valid ImageContent with base64 data', () => {
      const imageContent: ImageContent = {
        type: 'image',
        data: 'base64encodedimagedata',
        mimeType: 'image/png'
      };

      expect(imageContent.type).toBe('image');
      expect(imageContent.data).toBe('base64encodedimagedata');
      expect(imageContent.mimeType).toBe('image/png');
    });

    it('should create valid ImageContent with URL', () => {
      const imageContent: ImageContent = {
        type: 'image',
        data: 'https://example.com/image.png',
        mimeType: 'image/png'
      };

      expect(imageContent.data).toBe('https://example.com/image.png');
    });

    it('should allow optional mimeType', () => {
      const imageContent: ImageContent = {
        type: 'image',
        data: 'base64data'
      };

      expect(imageContent.mimeType).toBeUndefined();
    });

    it('should support various mime types', () => {
      const mimeTypes = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];
      
      mimeTypes.forEach(mimeType => {
        const imageContent: ImageContent = {
          type: 'image',
          data: 'base64data',
          mimeType
        };
        expect(imageContent.mimeType).toBe(mimeType);
      });
    });
  });

  describe('MessageContent', () => {
    it('should accept TextContent', () => {
      const content: MessageContent = {
        type: 'text',
        text: 'Hello'
      };

      expect(content.type).toBe('text');
    });

    it('should accept ImageContent', () => {
      const content: MessageContent = {
        type: 'image',
        data: 'base64data',
        mimeType: 'image/png'
      };

      expect(content.type).toBe('image');
    });
  });

  describe('BaseMessage', () => {
    it('should create valid BaseMessage', () => {
      const message: BaseMessage = {
        id: 'msg-123',
        role: 'user',
        content: [{ type: 'text', text: 'Hello' }],
        timestamp: new Date()
      };

      expect(message.id).toBe('msg-123');
      expect(message.role).toBe('user');
      expect(message.content).toHaveLength(1);
      expect(message.timestamp).toBeInstanceOf(Date);
    });

    it('should allow optional metadata', () => {
      const message: BaseMessage = {
        id: 'msg-123',
        role: 'user',
        content: [{ type: 'text', text: 'Hello' }],
        timestamp: new Date(),
        metadata: {
          source: 'web',
          version: '1.0'
        }
      };

      expect(message.metadata).toEqual({
        source: 'web',
        version: '1.0'
      });
    });

    it('should support multiple content blocks', () => {
      const message: BaseMessage = {
        id: 'msg-123',
        role: 'user',
        content: [
          { type: 'text', text: 'Hello' },
          { type: 'image', data: 'base64data' }
        ],
        timestamp: new Date()
      };

      expect(message.content).toHaveLength(2);
    });

    it('should support empty content array', () => {
      const message: BaseMessage = {
        id: 'msg-123',
        role: 'user',
        content: [],
        timestamp: new Date()
      };

      expect(message.content).toHaveLength(0);
    });
  });

  describe('SystemMessage', () => {
    it('should create valid SystemMessage', () => {
      const message: SystemMessage = {
        id: 'msg-123',
        role: 'system',
        content: [{ type: 'text', text: 'You are a helpful assistant.' }],
        timestamp: new Date()
      };

      expect(message.role).toBe('system');
    });

    it('should only accept system role', () => {
      // TypeScript enforces this at compile time
      const message: SystemMessage = {
        id: 'msg-123',
        role: 'system',
        content: [{ type: 'text', text: 'System prompt' }],
        timestamp: new Date()
      };

      expect(message.role).toBe('system');
    });
  });

  describe('TextMessage', () => {
    it('should create valid TextMessage for user', () => {
      const message: TextMessage = {
        id: 'msg-123',
        role: 'user',
        type: 'text',
        content: [{ type: 'text', text: 'Hello' }],
        timestamp: new Date()
      };

      expect(message.role).toBe('user');
      expect(message.type).toBe('text');
    });

    it('should create valid TextMessage for assistant', () => {
      const message: TextMessage = {
        id: 'msg-123',
        role: 'assistant',
        type: 'text',
        content: [{ type: 'text', text: 'Hi there!' }],
        timestamp: new Date()
      };

      expect(message.role).toBe('assistant');
      expect(message.type).toBe('text');
    });
  });

  describe('ToolCallMessage', () => {
    it('should create valid ToolCallMessage', () => {
      const toolCall: ToolCall = {
        id: 'call-123',
        name: 'read_file',
        arguments: { path: '/test.txt' }
      };

      const message: ToolCallMessage = {
        id: 'msg-123',
        role: 'assistant',
        type: 'tool_call',
        content: [{ type: 'text', text: 'Reading file...' }],
        timestamp: new Date(),
        toolCalls: [toolCall]
      };

      expect(message.role).toBe('assistant');
      expect(message.type).toBe('tool_call');
      expect(message.toolCalls).toHaveLength(1);
      expect(message.toolCalls[0].name).toBe('read_file');
    });

    it('should support multiple tool calls', () => {
      const toolCalls: ToolCall[] = [
        { id: 'call-1', name: 'read_file', arguments: { path: '/a.txt' } },
        { id: 'call-2', name: 'read_file', arguments: { path: '/b.txt' } }
      ];

      const message: ToolCallMessage = {
        id: 'msg-123',
        role: 'assistant',
        type: 'tool_call',
        content: [{ type: 'text', text: 'Reading files...' }],
        timestamp: new Date(),
        toolCalls
      };

      expect(message.toolCalls).toHaveLength(2);
    });

    it('should only accept assistant role', () => {
      const message: ToolCallMessage = {
        id: 'msg-123',
        role: 'assistant',
        type: 'tool_call',
        content: [{ type: 'text', text: 'Calling tool' }],
        timestamp: new Date(),
        toolCalls: [{ id: 'c1', name: 'test', arguments: {} }]
      };

      expect(message.role).toBe('assistant');
    });
  });

  describe('ToolResultMessage', () => {
    it('should create valid ToolResultMessage', () => {
      const toolResult: ToolResult = {
        callId: 'call-123',
        name: 'read_file',
        status: 'success',
        output: 'file contents'
      };

      const message: ToolResultMessage = {
        id: 'msg-123',
        role: 'user',
        type: 'tool_result',
        content: [{ type: 'text', text: 'Result received' }],
        timestamp: new Date(),
        toolResults: [toolResult]
      };

      expect(message.role).toBe('user');
      expect(message.type).toBe('tool_result');
      expect(message.toolResults).toHaveLength(1);
    });

    it('should handle error results', () => {
      const toolResult: ToolResult = {
        callId: 'call-123',
        name: 'read_file',
        status: 'error',
        error: 'File not found'
      };

      const message: ToolResultMessage = {
        id: 'msg-123',
        role: 'user',
        type: 'tool_result',
        content: [{ type: 'text', text: 'Error occurred' }],
        timestamp: new Date(),
        toolResults: [toolResult]
      };

      expect(message.toolResults[0].status).toBe('error');
      expect(message.toolResults[0].error).toBe('File not found');
    });

    it('should only accept user role', () => {
      const message: ToolResultMessage = {
        id: 'msg-123',
        role: 'user',
        type: 'tool_result',
        content: [{ type: 'text', text: 'Result' }],
        timestamp: new Date(),
        toolResults: [{ callId: 'c1', name: 'test', status: 'success' }]
      };

      expect(message.role).toBe('user');
    });
  });

  describe('Message Union Type', () => {
    it('should accept SystemMessage', () => {
      const message: Message = {
        id: 'msg-1',
        role: 'system',
        content: [{ type: 'text', text: 'System message' }],
        timestamp: new Date()
      };

      expect(message.role).toBe('system');
    });

    it('should accept TextMessage', () => {
      const message: Message = {
        id: 'msg-1',
        role: 'user',
        type: 'text',
        content: [{ type: 'text', text: 'User message' }],
        timestamp: new Date()
      };

      expect(message.role).toBe('user');
      expect('type' in message && message.type).toBe('text');
    });

    it('should accept ToolCallMessage', () => {
      const message: Message = {
        id: 'msg-1',
        role: 'assistant',
        type: 'tool_call',
        content: [{ type: 'text', text: 'Tool call' }],
        timestamp: new Date(),
        toolCalls: [{ id: 'call-1', name: 'test', arguments: {} }]
      };

      expect(message.role).toBe('assistant');
      expect('type' in message && message.type).toBe('tool_call');
    });

    it('should accept ToolResultMessage', () => {
      const message: Message = {
        id: 'msg-1',
        role: 'user',
        type: 'tool_result',
        content: [{ type: 'text', text: 'Tool result' }],
        timestamp: new Date(),
        toolResults: [{
          callId: 'call-1',
          name: 'test',
          status: 'success'
        }]
      };

      expect(message.role).toBe('user');
      expect('type' in message && message.type).toBe('tool_result');
    });
  });

  describe('Type Narrowing', () => {
    it('should narrow SystemMessage by role', () => {
      const message: Message = {
        id: 'msg-1',
        role: 'system',
        content: [{ type: 'text', text: 'System' }],
        timestamp: new Date()
      };

      if (message.role === 'system') {
        expect(message.role).toBe('system');
      }
    });

    it('should narrow TextMessage by role and type', () => {
      const message: Message = {
        id: 'msg-1',
        role: 'user',
        type: 'text',
        content: [{ type: 'text', text: 'Text' }],
        timestamp: new Date()
      };

      if (message.role === 'user' && 'type' in message && message.type === 'text') {
        expect(message.type).toBe('text');
      }
    });

    it('should narrow ToolCallMessage by type', () => {
      const message: Message = {
        id: 'msg-1',
        role: 'assistant',
        type: 'tool_call',
        content: [{ type: 'text', text: 'Tool call' }],
        timestamp: new Date(),
        toolCalls: [{ id: 'c1', name: 'test', arguments: {} }]
      };

      if ('type' in message && message.type === 'tool_call') {
        expect(message.toolCalls).toBeDefined();
      }
    });

    it('should narrow ToolResultMessage by type', () => {
      const message: Message = {
        id: 'msg-1',
        role: 'user',
        type: 'tool_result',
        content: [{ type: 'text', text: 'Result' }],
        timestamp: new Date(),
        toolResults: [{ callId: 'c1', name: 'test', status: 'success' }]
      };

      if ('type' in message && message.type === 'tool_result') {
        expect(message.toolResults).toBeDefined();
      }
    });
  });
});
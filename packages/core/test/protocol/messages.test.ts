/**
 * Tests for Protocol Messages
 */

import { describe, it, expect } from 'vitest';
import {
  MessageType,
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
  createKeyExchangeAckMessage,
  serializeMessage,
  deserializeMessage,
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
  isStreamEndMessage,
  ErrorCode,
  ToolStatus,
  SessionState,
  type Message,
  type ClientInfo,
  type SessionInfo,
  type ToolRequest,
  type ToolResult,
  type ContentBlock,
  type ToolDefinition
} from '../../src/protocol';


describe('Protocol Messages', () => {
  describe('generateMessageId', () => {
    it('should generate unique message IDs', () => {
      const id1 = generateMessageId();
      const id2 = generateMessageId();
      
      expect(id1).not.toBe(id2);
      expect(id1).toMatch(/^msg_[a-z0-9]+_[a-z0-9]+$/);
    });

    it('should generate IDs with correct format', () => {
      const id = generateMessageId();
      expect(id.startsWith('msg_')).toBe(true);
    });
  });

  describe('createBaseMessage', () => {
    it('should create a base message with required fields', () => {
      const base = createBaseMessage(MessageType.PING);
      
      expect(base.type).toBe(MessageType.PING);
      expect(base.id).toBeDefined();
      expect(base.timestamp).toBeDefined();
      expect(typeof base.timestamp).toBe('number');
    });
  });

  describe('Hello Messages', () => {
    const clientInfo: ClientInfo = {
      id: 'client-123',
      name: 'Test Client',
      version: '1.0.0',
      platform: 'test'
    };

    it('should create a hello message', () => {
      const msg = createHelloMessage(clientInfo);
      
      expect(msg.type).toBe(MessageType.HELLO);
      expect(msg.client).toEqual(clientInfo);
      expect(msg.id).toBeDefined();
      expect(msg.timestamp).toBeDefined();
    });

    it('should create a hello message with options', () => {
      const msg = createHelloMessage(clientInfo, {
        publicKey: 'public-key-base64',
        token: 'auth-token',
        supportedVersions: ['1.0.0']
      });
      
      expect(msg.publicKey).toBe('public-key-base64');
      expect(msg.token).toBe('auth-token');
      expect(msg.supportedVersions).toEqual(['1.0.0']);
    });

    it('should create a hello ack message', () => {
      const msg = createHelloAckMessage('server-client-id', '1.0.0');
      
      expect(msg.type).toBe(MessageType.HELLO_ACK);
      expect(msg.clientId).toBe('server-client-id');
      expect(msg.version).toBe('1.0.0');
    });

    it('should create a hello ack message with options', () => {
      const msg = createHelloAckMessage('server-client-id', '1.0.0', {
        publicKey: 'server-public-key',
        token: 'session-token',
        capabilities: ['tools', 'streaming']
      });
      
      expect(msg.publicKey).toBe('server-public-key');
      expect(msg.token).toBe('session-token');
      expect(msg.capabilities).toEqual(['tools', 'streaming']);
    });
  });

  describe('Ping/Pong Messages', () => {
    it('should create a ping message', () => {
      const msg = createPingMessage();
      
      expect(msg.type).toBe(MessageType.PING);
      expect(msg.pingTimestamp).toBeDefined();
    });

    it('should create a pong message', () => {
      const pingTimestamp = Date.now();
      const msg = createPongMessage(pingTimestamp);
      
      expect(msg.type).toBe(MessageType.PONG);
      expect(msg.pingTimestamp).toBe(pingTimestamp);
    });

    it('should create a pong message without timestamp', () => {
      const msg = createPongMessage();
      
      expect(msg.type).toBe(MessageType.PONG);
      expect(msg.pingTimestamp).toBeUndefined();
    });
  });

  describe('Disconnect Message', () => {
    it('should create a disconnect message', () => {
      const msg = createDisconnectMessage();
      
      expect(msg.type).toBe(MessageType.DISCONNECT);
      expect(msg.reason).toBeUndefined();
      expect(msg.code).toBeUndefined();
    });

    it('should create a disconnect message with reason and code', () => {
      const msg = createDisconnectMessage('Session ended', ErrorCode.SUCCESS);
      
      expect(msg.reason).toBe('Session ended');
      expect(msg.code).toBe(ErrorCode.SUCCESS);
    });
  });

  describe('Key Exchange Messages', () => {
    it('should create a key exchange message', () => {
      const msg = createKeyExchangeMessage('ephemeral-key-base64');
      
      expect(msg.type).toBe(MessageType.KEY_EXCHANGE);
      expect(msg.ephemeralPublicKey).toBe('ephemeral-key-base64');
      expect(msg.sessionId).toBeUndefined();
    });

    it('should create a key exchange message with session ID', () => {
      const msg = createKeyExchangeMessage('ephemeral-key-base64', 'session-123');
      
      expect(msg.sessionId).toBe('session-123');
    });

    it('should create a key exchange ack message (success)', () => {
      const msg = createKeyExchangeAckMessage('server-ephemeral-key', true);
      
      expect(msg.type).toBe(MessageType.KEY_EXCHANGE_ACK);
      expect(msg.ephemeralPublicKey).toBe('server-ephemeral-key');
      expect(msg.success).toBe(true);
      expect(msg.error).toBeUndefined();
    });

    it('should create a key exchange ack message (failure)', () => {
      const msg = createKeyExchangeAckMessage('', false, 'Invalid key');
      
      expect(msg.success).toBe(false);
      expect(msg.error).toBe('Invalid key');
    });
  });

  describe('Session Messages', () => {
    const sessionInfo: SessionInfo = {
      id: 'session-123',
      clientId: 'client-456',
      state: SessionState.ACTIVE,
      createdAt: Date.now(),
      lastActiveAt: Date.now()
    };

    it('should create a session start message', () => {
      const msg = createSessionStartMessage();
      
      expect(msg.type).toBe(MessageType.SESSION_START);
    });

    it('should create a session start message with options', () => {
      const msg = createSessionStartMessage({
        name: 'My Session',
        metadata: { key: 'value' }
      });
      
      expect(msg.name).toBe('My Session');
      expect(msg.metadata).toEqual({ key: 'value' });
    });

    it('should create a session start ack message', () => {
      const msg = createSessionStartAckMessage(sessionInfo, true);
      
      expect(msg.type).toBe(MessageType.SESSION_START_ACK);
      expect(msg.session).toEqual(sessionInfo);
      expect(msg.success).toBe(true);
    });

    it('should create a session start ack message (failure)', () => {
      const msg = createSessionStartAckMessage(sessionInfo, false, 'Session limit reached');
      
      expect(msg.success).toBe(false);
      expect(msg.error).toBe('Session limit reached');
    });

    it('should create a session end message', () => {
      const msg = createSessionEndMessage('session-123');
      
      expect(msg.type).toBe(MessageType.SESSION_END);
      expect(msg.sessionId).toBe('session-123');
    });

    it('should create a session end message with reason', () => {
      const msg = createSessionEndMessage('session-123', 'User requested');
      
      expect(msg.reason).toBe('User requested');
    });

    it('should create a session end ack message', () => {
      const msg = createSessionEndAckMessage('session-123', true);
      
      expect(msg.type).toBe(MessageType.SESSION_END_ACK);
      expect(msg.sessionId).toBe('session-123');
      expect(msg.success).toBe(true);
    });
  });

  describe('Text and Content Messages', () => {
    it('should create a text message', () => {
      const msg = createTextMessage('session-123', 'Hello World');
      
      expect(msg.type).toBe(MessageType.TEXT);
      expect(msg.sessionId).toBe('session-123');
      expect(msg.text).toBe('Hello World');
    });

    it('should create a text message with options', () => {
      const msg = createTextMessage('session-123', 'Hello World', {
        role: 'user',
        encrypted: true
      });
      
      expect(msg.role).toBe('user');
      expect(msg.encrypted).toBe(true);
    });

    it('should create a content message', () => {
      const content: ContentBlock[] = [
        { type: 'text', text: 'Hello' },
        { type: 'code', code: 'console.log(1)', language: 'js' }
      ];
      const msg = createContentMessage('session-123', content);
      
      expect(msg.type).toBe(MessageType.CONTENT);
      expect(msg.sessionId).toBe('session-123');
      expect(msg.content).toEqual(content);
    });

    it('should create a content message with options', () => {
      const content: ContentBlock[] = [{ type: 'text', text: 'Test' }];
      const msg = createContentMessage('session-123', content, {
        role: 'assistant',
        encrypted: true
      });
      
      expect(msg.role).toBe('assistant');
      expect(msg.encrypted).toBe(true);
    });
  });

  describe('Tool Messages', () => {
    const toolRequest: ToolRequest = {
      id: 'tool-req-123',
      tool: 'read_file',
      input: { path: '/test.txt' }
    };

    const toolResult: ToolResult = {
      requestId: 'tool-req-123',
      tool: 'read_file',
      status: ToolStatus.COMPLETED,
      output: 'file contents',
      duration: 100
    };

    it('should create a tool call message', () => {
      const msg = createToolCallMessage('session-123', toolRequest);
      
      expect(msg.type).toBe(MessageType.TOOL_CALL);
      expect(msg.sessionId).toBe('session-123');
      expect(msg.request).toEqual(toolRequest);
      expect(msg.stream).toBeUndefined();
    });

    it('should create a tool call message with stream option', () => {
      const msg = createToolCallMessage('session-123', toolRequest, true);
      
      expect(msg.stream).toBe(true);
    });

    it('should create a tool result message', () => {
      const msg = createToolResultMessage('session-123', toolResult);
      
      expect(msg.type).toBe(MessageType.TOOL_RESULT);
      expect(msg.sessionId).toBe('session-123');
      expect(msg.result).toEqual(toolResult);
    });
  });

  describe('Error Message', () => {
    it('should create an error message', () => {
      const msg = createErrorMessage(ErrorCode.INTERNAL_ERROR, 'Something went wrong');
      
      expect(msg.type).toBe(MessageType.ERROR);
      expect(msg.code).toBe(ErrorCode.INTERNAL_ERROR);
      expect(msg.message).toBe('Something went wrong');
    });

    it('should create an error message with options', () => {
      const msg = createErrorMessage(ErrorCode.TOOL_EXECUTION_FAILED, 'Tool failed', {
        relatedTo: 'msg-123',
        details: { tool: 'read_file', error: 'Permission denied' }
      });
      
      expect(msg.relatedTo).toBe('msg-123');
      expect(msg.details).toEqual({ tool: 'read_file', error: 'Permission denied' });
    });
  });

  describe('Message Serialization', () => {
    it('should serialize and deserialize a text message', () => {
      const original = createTextMessage('session-123', 'Hello World');
      const serialized = serializeMessage(original);
      const deserialized = deserializeMessage(serialized);
      
      expect(deserialized.type).toBe(MessageType.TEXT);
      expect(isTextMessage(deserialized)).toBe(true);
      
      if (isTextMessage(deserialized)) {
        expect(deserialized.sessionId).toBe('session-123');
        expect(deserialized.text).toBe('Hello World');
      }
    });

    it('should serialize and deserialize a tool call message', () => {
      const toolRequest: ToolRequest = {
        id: 'tool-req-123',
        tool: 'read_file',
        input: { path: '/test.txt' }
      };
      const original = createToolCallMessage('session-123', toolRequest);
      const serialized = serializeMessage(original);
      const deserialized = deserializeMessage(serialized);
      
      expect(isToolCallMessage(deserialized)).toBe(true);
      
      if (isToolCallMessage(deserialized)) {
        expect(deserialized.request.tool).toBe('read_file');
        expect(deserialized.request.input).toEqual({ path: '/test.txt' });
      }
    });

    it('should throw on invalid JSON', () => {
      expect(() => deserializeMessage('not valid json')).toThrow();
    });

    it('should throw on missing required fields', () => {
      const invalidMsg = JSON.stringify({ type: MessageType.TEXT });
      expect(() => deserializeMessage(invalidMsg)).toThrow('missing required fields');
    });

    it('should throw on invalid message type', () => {
      const invalidMsg = JSON.stringify({
        type: 'invalid_type',
        id: 'msg-123',
        timestamp: Date.now()
      });
      expect(() => deserializeMessage(invalidMsg)).toThrow('Invalid message type');
    });
  });

  describe('Type Guards', () => {
    const messages = {
      hello: createHelloMessage({ id: 'client-1' }),
      helloAck: createHelloAckMessage('server-1', '1.0.0'),
      ping: createPingMessage(),
      pong: createPongMessage(),
      disconnect: createDisconnectMessage(),
      keyExchange: createKeyExchangeMessage('key'),
      keyExchangeAck: createKeyExchangeAckMessage('key', true),
      sessionStart: createSessionStartMessage(),
      sessionStartAck: createSessionStartAckMessage({
        id: 's1',
        clientId: 'c1',
        state: SessionState.ACTIVE,
        createdAt: Date.now(),
        lastActiveAt: Date.now()
      }, true),
      sessionEnd: createSessionEndMessage('s1'),
      sessionEndAck: createSessionEndAckMessage('s1', true),
      text: createTextMessage('s1', 'test'),
      content: createContentMessage('s1', [{ type: 'text', text: 'test' }]),
      toolCall: createToolCallMessage('s1', { id: 't1', tool: 'test', input: {} }),
      toolResult: createToolResultMessage('s1', {
        requestId: 't1',
        tool: 'test',
        status: ToolStatus.COMPLETED
      }),
      error: createErrorMessage(ErrorCode.INTERNAL_ERROR, 'error')
    };

    it('isHelloMessage should work correctly', () => {
      expect(isHelloMessage(messages.hello)).toBe(true);
      expect(isHelloMessage(messages.ping)).toBe(false);
    });

    it('isHelloAckMessage should work correctly', () => {
      expect(isHelloAckMessage(messages.helloAck)).toBe(true);
      expect(isHelloAckMessage(messages.hello)).toBe(false);
    });

    it('isPingMessage should work correctly', () => {
      expect(isPingMessage(messages.ping)).toBe(true);
      expect(isPingMessage(messages.pong)).toBe(false);
    });

    it('isPongMessage should work correctly', () => {
      expect(isPongMessage(messages.pong)).toBe(true);
      expect(isPongMessage(messages.ping)).toBe(false);
    });

    it('isDisconnectMessage should work correctly', () => {
      expect(isDisconnectMessage(messages.disconnect)).toBe(true);
      expect(isDisconnectMessage(messages.ping)).toBe(false);
    });

    it('isKeyExchangeMessage should work correctly', () => {
      expect(isKeyExchangeMessage(messages.keyExchange)).toBe(true);
      expect(isKeyExchangeMessage(messages.keyExchangeAck)).toBe(false);
    });

    it('isKeyExchangeAckMessage should work correctly', () => {
      expect(isKeyExchangeAckMessage(messages.keyExchangeAck)).toBe(true);
      expect(isKeyExchangeAckMessage(messages.keyExchange)).toBe(false);
    });

    it('isSessionStartMessage should work correctly', () => {
      expect(isSessionStartMessage(messages.sessionStart)).toBe(true);
      expect(isSessionStartMessage(messages.sessionEnd)).toBe(false);
    });

    it('isSessionStartAckMessage should work correctly', () => {
      expect(isSessionStartAckMessage(messages.sessionStartAck)).toBe(true);
      expect(isSessionStartAckMessage(messages.sessionEndAck)).toBe(false);
    });

    it('isSessionEndMessage should work correctly', () => {
      expect(isSessionEndMessage(messages.sessionEnd)).toBe(true);
      expect(isSessionEndMessage(messages.sessionStart)).toBe(false);
    });

    it('isSessionEndAckMessage should work correctly', () => {
      expect(isSessionEndAckMessage(messages.sessionEndAck)).toBe(true);
      expect(isSessionEndAckMessage(messages.sessionStartAck)).toBe(false);
    });

    it('isTextMessage should work correctly', () => {
      expect(isTextMessage(messages.text)).toBe(true);
      expect(isTextMessage(messages.content)).toBe(false);
    });

    it('isContentMessage should work correctly', () => {
      expect(isContentMessage(messages.content)).toBe(true);
      expect(isContentMessage(messages.text)).toBe(false);
    });

    it('isToolCallMessage should work correctly', () => {
      expect(isToolCallMessage(messages.toolCall)).toBe(true);
      expect(isToolCallMessage(messages.toolResult)).toBe(false);
    });

    it('isToolResultMessage should work correctly', () => {
      expect(isToolResultMessage(messages.toolResult)).toBe(true);
      expect(isToolResultMessage(messages.toolCall)).toBe(false);
    });

    it('isErrorMessage should work correctly', () => {
      expect(isErrorMessage(messages.error)).toBe(true);
      expect(isErrorMessage(messages.text)).toBe(false);
    });

    it('isSessionListMessage should work correctly', () => {
      const sessionListMsg: Message = {
        ...createBaseMessage(MessageType.SESSION_LIST),
        sessionId: 's1'
      } as Message;
      expect(isSessionListMessage(sessionListMsg)).toBe(true);
      expect(isSessionListMessage(messages.text)).toBe(false);
    });

    it('isSessionListAckMessage should work correctly', () => {
      const sessionListAckMsg: Message = {
        ...createBaseMessage(MessageType.SESSION_LIST_ACK),
        sessions: []
      } as Message;
      expect(isSessionListAckMessage(sessionListAckMsg)).toBe(true);
      expect(isSessionListAckMessage(messages.text)).toBe(false);
    });

    it('isSessionStateMessage should work correctly', () => {
      const sessionStateMsg: Message = {
        ...createBaseMessage(MessageType.SESSION_STATE),
        sessionId: 's1',
        state: SessionState.ACTIVE
      } as Message;
      expect(isSessionStateMessage(sessionStateMsg)).toBe(true);
      expect(isSessionStateMessage(messages.text)).toBe(false);
    });

    it('isToolListMessage should work correctly', () => {
      const toolListMsg: Message = {
        ...createBaseMessage(MessageType.TOOL_LIST),
        sessionId: 's1'
      } as Message;
      expect(isToolListMessage(toolListMsg)).toBe(true);
      expect(isToolListMessage(messages.text)).toBe(false);
    });

    it('isToolListAckMessage should work correctly', () => {
      const toolListAckMsg: Message = {
        ...createBaseMessage(MessageType.TOOL_LIST_ACK),
        tools: [] as ToolDefinition[]
      } as Message;
      expect(isToolListAckMessage(toolListAckMsg)).toBe(true);
      expect(isToolListAckMessage(messages.text)).toBe(false);
    });

    it('isStreamStartMessage should work correctly', () => {
      const streamStartMsg: Message = {
        ...createBaseMessage(MessageType.STREAM_START),
        sessionId: 's1',
        streamId: 'stream-1',
        contentType: 'text'
      } as Message;
      expect(isStreamStartMessage(streamStartMsg)).toBe(true);
      expect(isStreamStartMessage(messages.text)).toBe(false);
    });

    it('isStreamChunkMessage should work correctly', () => {
      const streamChunkMsg: Message = {
        ...createBaseMessage(MessageType.STREAM_CHUNK),
        sessionId: 's1',
        streamId: 'stream-1',
        sequence: 1,
        content: 'test'
      } as Message;
      expect(isStreamChunkMessage(streamChunkMsg)).toBe(true);
      expect(isStreamChunkMessage(messages.text)).toBe(false);
    });

    it('isStreamEndMessage should work correctly', () => {
      const streamEndMsg: Message = {
        ...createBaseMessage(MessageType.STREAM_END),
        sessionId: 's1',
        streamId: 'stream-1',
        success: true
      } as Message;
      expect(isStreamEndMessage(streamEndMsg)).toBe(true);
      expect(isStreamEndMessage(messages.text)).toBe(false);
    });
  });


  describe('Message Type Enum', () => {
    it('should have all expected message types', () => {
      expect(MessageType.HELLO).toBe('hello');
      expect(MessageType.HELLO_ACK).toBe('hello_ack');
      expect(MessageType.PING).toBe('ping');
      expect(MessageType.PONG).toBe('pong');
      expect(MessageType.DISCONNECT).toBe('disconnect');
      expect(MessageType.SESSION_START).toBe('session_start');
      expect(MessageType.SESSION_END).toBe('session_end');
      expect(MessageType.TEXT).toBe('text');
      expect(MessageType.CONTENT).toBe('content');
      expect(MessageType.TOOL_CALL).toBe('tool_call');
      expect(MessageType.TOOL_RESULT).toBe('tool_result');
      expect(MessageType.ERROR).toBe('error');
      expect(MessageType.STREAM_START).toBe('stream_start');
      expect(MessageType.STREAM_CHUNK).toBe('stream_chunk');
      expect(MessageType.STREAM_END).toBe('stream_end');
      expect(MessageType.KEY_EXCHANGE).toBe('key_exchange');
      expect(MessageType.KEY_EXCHANGE_ACK).toBe('key_exchange_ack');
    });
  });
});
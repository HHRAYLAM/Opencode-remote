/**
 * Unit tests for OpenCodeClient
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { WebSocket, WebSocketServer } from 'ws';
import { OpenCodeClient } from '../src/client';
import { ConnectionState, ErrorCode, MessageType } from '@opencode/remote-core';

// Test WebSocket server
let server: WebSocketServer;
const TEST_PORT = 9123;
const TEST_URL = `ws://localhost:${TEST_PORT}`;

describe('OpenCodeClient', () => {
  beforeEach(async () => {
    // Create test server
    server = new WebSocketServer({ port: TEST_PORT });
  });

  afterEach(async () => {
    // Cleanup server
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
  });

  describe('constructor', () => {
    it('should create client with default config', () => {
      const client = new OpenCodeClient({ url: TEST_URL });
      expect(client).toBeDefined();
      expect(client.getState().connectionState).toBe(ConnectionState.DISCONNECTED);
    });

    it('should create client with custom config', () => {
      const client = new OpenCodeClient({
        url: TEST_URL,
        name: 'test-client',
        version: '2.0.0',
        autoReconnect: false,
        pingInterval: 0
      });
      expect(client).toBeDefined();
    });
  });

  describe('connection', () => {
    it('should fail connect without server', async () => {
      const client = new OpenCodeClient({
        url: 'ws://localhost:9999',
        connectionTimeout: 1000,
        autoReconnect: false
      });

      await expect(client.connect()).rejects.toThrow();
      expect(client.getState().connectionState).toBe(ConnectionState.DISCONNECTED);
    });

    it('should connect to server', async () => {
      server.on('connection', (ws) => {
        ws.on('message', (data) => {
          const msg = JSON.parse(data.toString());
          if (msg.type === MessageType.HELLO) {
            ws.send(JSON.stringify({
              type: MessageType.HELLO_ACK,
              id: 'server-msg-1',
              timestamp: Date.now(),
              clientId: 'test-client-id',
              version: '1.0.0',
              capabilities: ['tools', 'streaming']
            }));
          }
        });
      });

      const client = new OpenCodeClient({
        url: TEST_URL,
        enableEncryption: false,
        pingInterval: 0,
        autoReconnect: false
      });

      await client.connect();
      expect(client.getState().connectionState).toBe(ConnectionState.AUTHENTICATED);
      expect(client.getState().clientId).toBe('test-client-id');

      await client.disconnect();
    });

    it('should handle disconnect', async () => {
      server.on('connection', (ws) => {
        ws.on('message', (data) => {
          const msg = JSON.parse(data.toString());
          if (msg.type === MessageType.HELLO) {
            ws.send(JSON.stringify({
              type: MessageType.HELLO_ACK,
              id: 'server-msg-1',
              timestamp: Date.now(),
              clientId: 'test-client-id',
              version: '1.0.0'
            }));
          }
        });
      });

      const client = new OpenCodeClient({
        url: TEST_URL,
        enableEncryption: false,
        pingInterval: 0,
        autoReconnect: false
      });

      const disconnectHandler = vi.fn();
      client.setHandlers({ onDisconnect: disconnectHandler });

      await client.connect();
      await client.disconnect('test disconnect');

      expect(client.getState().connectionState).toBe(ConnectionState.DISCONNECTED);
    });
  });

  describe('session management', () => {
    it('should throw error when starting session without connection', async () => {
      const client = new OpenCodeClient({ url: TEST_URL });
      await expect(client.startSession()).rejects.toThrow('not connected');
    });

    it('should start a session', async () => {
      server.on('connection', (ws) => {
        ws.on('message', (data) => {
          const msg = JSON.parse(data.toString());
          if (msg.type === MessageType.HELLO) {
            ws.send(JSON.stringify({
              type: MessageType.HELLO_ACK,
              id: 'server-msg-1',
              timestamp: Date.now(),
              clientId: 'test-client-id',
              version: '1.0.0'
            }));
          } else if (msg.type === MessageType.SESSION_START) {
            ws.send(JSON.stringify({
              type: MessageType.SESSION_START_ACK,
              id: msg.id,
              timestamp: Date.now(),
              session: {
                id: 'session-123',
                clientId: 'test-client-id',
                state: 'active',
                createdAt: Date.now(),
                lastActiveAt: Date.now()
              },
              success: true
            }));
          }
        });
      });

      const client = new OpenCodeClient({
        url: TEST_URL,
        enableEncryption: false,
        pingInterval: 0,
        autoReconnect: false
      });

      await client.connect();
      const session = await client.startSession('test-session');

      expect(session).toBeDefined();
      expect(session.id).toBe('session-123');
      expect(client.hasActiveSession()).toBe(true);

      await client.disconnect();
    });

    it('should end a session', async () => {
      server.on('connection', (ws) => {
        ws.on('message', (data) => {
          const msg = JSON.parse(data.toString());
          if (msg.type === MessageType.HELLO) {
            ws.send(JSON.stringify({
              type: MessageType.HELLO_ACK,
              id: 'server-msg-1',
              timestamp: Date.now(),
              clientId: 'test-client-id',
              version: '1.0.0'
            }));
          } else if (msg.type === MessageType.SESSION_START) {
            ws.send(JSON.stringify({
              type: MessageType.SESSION_START_ACK,
              id: msg.id,
              timestamp: Date.now(),
              session: {
                id: 'session-123',
                clientId: 'test-client-id',
                state: 'active',
                createdAt: Date.now(),
                lastActiveAt: Date.now()
              },
              success: true
            }));
          } else if (msg.type === MessageType.SESSION_END) {
            ws.send(JSON.stringify({
              type: MessageType.SESSION_END_ACK,
              id: msg.id,
              timestamp: Date.now(),
              sessionId: msg.sessionId,
              success: true
            }));
          }
        });
      });

      const client = new OpenCodeClient({
        url: TEST_URL,
        enableEncryption: false,
        pingInterval: 0,
        autoReconnect: false
      });

      await client.connect();
      await client.startSession('test-session');
      await client.endSession();

      expect(client.hasActiveSession()).toBe(false);

      await client.disconnect();
    });
  });

  describe('messaging', () => {
    it('should throw error when sending text without session', async () => {
      server.on('connection', (ws) => {
        ws.on('message', (data) => {
          const msg = JSON.parse(data.toString());
          if (msg.type === MessageType.HELLO) {
            ws.send(JSON.stringify({
              type: MessageType.HELLO_ACK,
              id: 'server-msg-1',
              timestamp: Date.now(),
              clientId: 'test-client-id',
              version: '1.0.0'
            }));
          }
        });
      });

      const client = new OpenCodeClient({
        url: TEST_URL,
        enableEncryption: false,
        pingInterval: 0,
        autoReconnect: false
      });

      await client.connect();
      await expect(client.sendText('hello')).rejects.toThrow('No active session');

      await client.disconnect();
    });

    it('should receive text messages', async () => {
      server.on('connection', (ws) => {
        ws.on('message', (data) => {
          const msg = JSON.parse(data.toString());
          if (msg.type === MessageType.HELLO) {
            ws.send(JSON.stringify({
              type: MessageType.HELLO_ACK,
              id: 'server-msg-1',
              timestamp: Date.now(),
              clientId: 'test-client-id',
              version: '1.0.0'
            }));
          } else if (msg.type === MessageType.SESSION_START) {
            ws.send(JSON.stringify({
              type: MessageType.SESSION_START_ACK,
              id: msg.id,
              timestamp: Date.now(),
              session: {
                id: 'session-123',
                clientId: 'test-client-id',
                state: 'active',
                createdAt: Date.now(),
                lastActiveAt: Date.now()
              },
              success: true
            }));

            // Send a text message after session starts
            setTimeout(() => {
              ws.send(JSON.stringify({
                type: MessageType.TEXT,
                id: 'text-msg-1',
                timestamp: Date.now(),
                sessionId: 'session-123',
                text: 'Hello from server',
                role: 'assistant'
              }));
            }, 50);
          }
        });
      });

      const client = new OpenCodeClient({
        url: TEST_URL,
        enableEncryption: false,
        pingInterval: 0,
        autoReconnect: false
      });

      const textHandler = vi.fn();
      client.setHandlers({ onTextMessage: textHandler });

      await client.connect();
      await client.startSession('test-session');

      // Wait for message
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(textHandler).toHaveBeenCalledWith('session-123', 'Hello from server', 'assistant');

      await client.disconnect();
    });
  });

  describe('state management', () => {
    it('should track connection state changes', async () => {
      server.on('connection', (ws) => {
        ws.on('message', (data) => {
          const msg = JSON.parse(data.toString());
          if (msg.type === MessageType.HELLO) {
            ws.send(JSON.stringify({
              type: MessageType.HELLO_ACK,
              id: 'server-msg-1',
              timestamp: Date.now(),
              clientId: 'test-client-id',
              version: '1.0.0'
            }));
          }
        });
      });

      const client = new OpenCodeClient({
        url: TEST_URL,
        enableEncryption: false,
        pingInterval: 0,
        autoReconnect: false
      });

      const stateChanges: ConnectionState[] = [];
      client.setHandlers({
        onStateChange: (state) => stateChanges.push(state)
      });

      await client.connect();
      await client.disconnect();

      expect(stateChanges).toContain(ConnectionState.CONNECTING);
      expect(stateChanges).toContain(ConnectionState.CONNECTED);
      expect(stateChanges).toContain(ConnectionState.AUTHENTICATED);
      expect(stateChanges).toContain(ConnectionState.DISCONNECTING);
      expect(stateChanges).toContain(ConnectionState.DISCONNECTED);
    });
  });

  describe('error handling', () => {
    it('should handle server errors', async () => {
      server.on('connection', (ws) => {
        ws.on('message', (data) => {
          const msg = JSON.parse(data.toString());
          if (msg.type === MessageType.HELLO) {
            ws.send(JSON.stringify({
              type: MessageType.ERROR,
              id: 'error-msg-1',
              timestamp: Date.now(),
              code: ErrorCode.UNAUTHORIZED,
              message: 'Invalid token'
            }));
          }
        });
      });

      const client = new OpenCodeClient({
        url: TEST_URL,
        enableEncryption: false,
        pingInterval: 0,
        autoReconnect: false,
        connectionTimeout: 1000,
        token: 'invalid-token'
      });

      const errorHandler = vi.fn();
      client.setHandlers({ onError: errorHandler });

      // The connection should fail because server sends error
      try {
        await client.connect();
      } catch (e) {
        // Expected to fail
      }

      // Error handler should have been called
      expect(errorHandler).toHaveBeenCalled();
    }, 10000);
  });

  describe('utility methods', () => {
    it('should return tools list', () => {
      const client = new OpenCodeClient({ url: TEST_URL });
      expect(client.getTools()).toEqual([]);
    });

    it('should check connection status', () => {
      const client = new OpenCodeClient({ url: TEST_URL });
      expect(client.isConnected()).toBe(false);
    });

    it('should check active session', () => {
      const client = new OpenCodeClient({ url: TEST_URL });
      expect(client.hasActiveSession()).toBe(false);
      expect(client.getActiveSession()).toBeNull();
    });
  });
});
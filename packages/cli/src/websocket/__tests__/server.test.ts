/**
 * WebSocket Server Tests
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { WebSocketServer, createWebSocketServer } from '../server.js';
import { MessageHandlerRegistry, createDefaultHandlers } from '../handlers.js';
import {
  MessageType,
  createHelloMessage,
  createPingMessage,
  createSessionStartMessage,
  createTextMessage,
  serializeMessage,
  deserializeMessage,
  PROTOCOL_VERSION
} from '@opencode/remote-core';
import WebSocket from 'ws';

describe('WebSocketServer', () => {
  let server: WebSocketServer;
  let port: number;

  beforeEach(async () => {
    // Use a random port for each test with IPv4
    server = new WebSocketServer({ port: 0, host: '127.0.0.1' });
    await server.start();
    const addr = server.address();
    port = addr?.port ?? 0;
  });

  afterEach(async () => {
    await server.stop();
  });

  describe('start/stop', () => {
    it('should start and stop the server', () => {
      expect(server.running).toBe(true);
      expect(server.getClientCount()).toBe(0);
    });

    it('should return address info when running', () => {
      const addr = server.address();
      expect(addr).not.toBeNull();
      expect(addr?.port).toBeGreaterThan(0);
      expect(addr?.host).toBeDefined();
    });

    it('should throw error when starting twice', async () => {
      await expect(server.start()).rejects.toThrow('already running');
    });

    it('should handle stop when not running', async () => {
      await server.stop();
      expect(server.running).toBe(false);
      await server.stop(); // Should not throw
    });
  });

  describe('connections', () => {
    it('should accept client connections', async () => {
      const ws = new WebSocket(`ws://127.0.0.1:${port}`);

      const client = await new Promise<any>((resolve) => {
        server.on('connection', (client) => resolve(client));
      });

      expect(client.clientId).toBeDefined();
      expect(client.state).toBe('connected');
      
      // Wait for connection to be fully established before closing
      await new Promise<void>((resolve) => {
        ws.on('open', () => {
          ws.close();
          resolve();
        });
      });
    });

    it('should track multiple clients', async () => {
      const ws1 = new WebSocket(`ws://127.0.0.1:${port}`);
      const ws2 = new WebSocket(`ws://127.0.0.1:${port}`);

      let connections = 0;
      await new Promise<void>((resolve) => {
        server.on('connection', () => {
          connections++;
          if (connections === 2) {
            resolve();
          }
        });
      });

      expect(server.getClientCount()).toBe(2);
      
      // Close connections properly
      await Promise.all([
        new Promise<void>((resolve) => { ws1.on('close', () => resolve()); ws1.close(); }),
        new Promise<void>((resolve) => { ws2.on('close', () => resolve()); ws2.close(); })
      ]);
    });

    it('should handle client disconnect', async () => {
      const ws = new WebSocket(`ws://127.0.0.1:${port}`);

      await new Promise<void>((resolve) => {
        ws.on('open', () => {
          ws.close();
        });
        server.on('disconnect', () => {
          resolve();
        });
      });

      expect(server.getClientCount()).toBe(0);
    });

    it('should enforce max connections', async () => {
      await server.stop();
      server = new WebSocketServer({ port: 0, host: '127.0.0.1', maxConnections: 1 });
      await server.start();
      const addr = server.address();
      port = addr?.port ?? 0;

      const ws1 = new WebSocket(`ws://127.0.0.1:${port}`);
      await new Promise<void>((resolve) => {
        ws1.on('open', () => resolve());
      });

      const ws2 = new WebSocket(`ws://127.0.0.1:${port}`);
      await new Promise<void>((resolve) => {
        ws2.on('close', () => resolve());
      });

      expect(server.getClientCount()).toBe(1);
      ws1.close();
    });
  });

  describe('messages', () => {
    it('should handle hello message', async () => {
      const ws = new WebSocket(`ws://127.0.0.1:${port}`);

      const msg = await new Promise<any>((resolve) => {
        ws.on('open', () => {
          const hello = createHelloMessage({
            id: 'test-client',
            name: 'Test Client',
            version: '1.0.0'
          });
          ws.send(serializeMessage(hello));
        });

        ws.on('message', (data) => {
          const msg = deserializeMessage(data.toString());
          if (msg.type === MessageType.HELLO_ACK) {
            resolve(msg);
          }
        });
      });

      expect(msg.clientId).toBeDefined();
      expect(msg.version).toBe(PROTOCOL_VERSION);
      ws.close();
    });

    it('should handle ping message', async () => {
      const ws = new WebSocket(`ws://127.0.0.1:${port}`);

      const msg = await new Promise<any>((resolve) => {
        ws.on('open', () => {
          const hello = createHelloMessage({ id: 'test' });
          ws.send(serializeMessage(hello));
        });

        ws.on('message', (data) => {
          const msg = deserializeMessage(data.toString());
          if (msg.type === MessageType.HELLO_ACK) {
            const ping = createPingMessage();
            ws.send(serializeMessage(ping));
          } else if (msg.type === MessageType.PONG) {
            resolve(msg);
          }
        });
      });

      expect(msg.pingTimestamp).toBeDefined();
      ws.close();
    });

    it('should handle session start message', async () => {
      const ws = new WebSocket(`ws://127.0.0.1:${port}`);

      const msg = await new Promise<any>((resolve) => {
        ws.on('open', () => {
          const hello = createHelloMessage({ id: 'test' });
          ws.send(serializeMessage(hello));
        });

        ws.on('message', (data) => {
          const msg = deserializeMessage(data.toString());
          if (msg.type === MessageType.HELLO_ACK) {
            const sessionStart = createSessionStartMessage({ name: 'Test Session' });
            ws.send(serializeMessage(sessionStart));
          } else if (msg.type === MessageType.SESSION_START_ACK) {
            resolve(msg);
          }
        });
      });

      expect(msg.success).toBe(true);
      expect(msg.session.id).toBeDefined();
      expect(msg.session.name).toBe('Test Session');
      ws.close();
    });

    it('should handle text message with valid session', async () => {
      const ws = new WebSocket(`ws://127.0.0.1:${port}`);
      let sessionId: string;

      await new Promise<void>((resolve, reject) => {
        ws.on('open', () => {
          const hello = createHelloMessage({ id: 'test' });
          ws.send(serializeMessage(hello));
        });

        ws.on('message', (data) => {
          const msg = deserializeMessage(data.toString());
          if (msg.type === MessageType.HELLO_ACK) {
            const sessionStart = createSessionStartMessage();
            ws.send(serializeMessage(sessionStart));
          } else if (msg.type === MessageType.SESSION_START_ACK) {
            sessionId = msg.session.id;
            const text = createTextMessage(sessionId, 'Hello!');
            ws.send(serializeMessage(text));
            // Wait a bit for processing then resolve
            setTimeout(resolve, 100);
          } else if (msg.type === MessageType.ERROR) {
            reject(new Error('Unexpected error'));
          }
        });
      });

      ws.close();
    });

    it('should reject text message without valid session', async () => {
      const ws = new WebSocket(`ws://127.0.0.1:${port}`);

      const msg = await new Promise<any>((resolve) => {
        ws.on('open', () => {
          const hello = createHelloMessage({ id: 'test' });
          ws.send(serializeMessage(hello));
        });

        ws.on('message', (data) => {
          const msg = deserializeMessage(data.toString());
          if (msg.type === MessageType.HELLO_ACK) {
            const text = createTextMessage('invalid-session', 'Hello!');
            ws.send(serializeMessage(text));
          } else if (msg.type === MessageType.ERROR) {
            resolve(msg);
          }
        });
      });

      expect(msg.code).toBeDefined();
      ws.close();
    });

    it('should handle invalid message format', async () => {
      const ws = new WebSocket(`ws://127.0.0.1:${port}`);

      const msg = await new Promise<any>((resolve) => {
        ws.on('open', () => {
          ws.send('invalid json');
        });

        ws.on('message', (data) => {
          const msg = deserializeMessage(data.toString());
          if (msg.type === MessageType.ERROR) {
            resolve(msg);
          }
        });
      });

      expect(msg.code).toBeDefined();
      ws.close();
    });
  });

  describe('broadcast', () => {
    it('should broadcast messages to all clients', async () => {
      const ws1 = new WebSocket(`ws://127.0.0.1:${port}`);
      const ws2 = new WebSocket(`ws://127.0.0.1:${port}`);
      let helloAcks = 0;
      let pongsReceived = 0;

      // Wait for both connections to be ready
      await Promise.all([
        new Promise<void>((resolve) => ws1.on('open', resolve)),
        new Promise<void>((resolve) => ws2.on('open', resolve))
      ]);

      // Set up message handlers
      const setupHandler = (ws: WebSocket) => {
        ws.on('message', (data) => {
          const msg = deserializeMessage(data.toString());
          if (msg.type === MessageType.HELLO_ACK) {
            helloAcks++;
            if (helloAcks === 2) {
              // Broadcast a ping to all clients
              server.broadcast(createPingMessage());
            }
          } else if (msg.type === MessageType.PONG) {
            pongsReceived++;
          }
        });
      };

      setupHandler(ws1);
      setupHandler(ws2);

      // Send hello messages
      ws1.send(serializeMessage(createHelloMessage({ id: 'client1' })));
      ws2.send(serializeMessage(createHelloMessage({ id: 'client2' })));

      // Wait for pongs (broadcast sends PING, clients respond with PONG through handler)
      // But since we're just testing broadcast, we check if messages are received
      await new Promise<void>((resolve) => {
        const checkInterval = setInterval(() => {
          if (pongsReceived >= 2) {
            clearInterval(checkInterval);
            resolve();
          }
        }, 100);
        
        // Timeout after 5 seconds
        setTimeout(() => {
          clearInterval(checkInterval);
          resolve();
        }, 5000);
      });

      // Both clients should have received the broadcast
      expect(pongsReceived).toBeGreaterThanOrEqual(2);
      ws1.close();
      ws2.close();
    });
  });

  describe('send', () => {
    it('should send message to specific client', async () => {
      const ws = new WebSocket(`ws://127.0.0.1:${port}`);

      // Wait for connection
      const client = await new Promise<any>((resolve) => {
        server.on('connection', (client) => resolve(client));
      });

      // Send a ping message to the client
      const sent = server.send(client.clientId, createPingMessage());
      expect(sent).toBe(true);

      // Receive the message
      const msg = await new Promise<any>((resolve) => {
        ws.on('message', (data) => {
          const msg = deserializeMessage(data.toString());
          resolve(msg);
        });
      });

      // The server sends a PING message
      expect(msg.type).toBe(MessageType.PING);
      ws.close();
    });

    it('should return false for invalid client', () => {
      const sent = server.send('invalid-id', createPingMessage());
      expect(sent).toBe(false);
    });
  });
});

describe('MessageHandlerRegistry', () => {
  let registry: MessageHandlerRegistry;

  beforeEach(() => {
    registry = new MessageHandlerRegistry();
  });

  it('should have default handlers', () => {
    const handlers = registry.getHandlers();
    expect(handlers.has(MessageType.HELLO)).toBe(true);
    expect(handlers.has(MessageType.PING)).toBe(true);
    expect(handlers.has(MessageType.SESSION_START)).toBe(true);
  });

  it('should register custom handlers', () => {
    const customHandler = vi.fn();
    registry.register(MessageType.HELLO, customHandler);

    const handler = registry.get(MessageType.HELLO);
    expect(handler).toBe(customHandler);
  });

  it('should remove handlers', () => {
    expect(registry.remove(MessageType.HELLO)).toBe(true);
    expect(registry.get(MessageType.HELLO)).toBeUndefined();
  });
});

describe('createDefaultHandlers', () => {
  it('should create handlers for all required message types', () => {
    const handlers = createDefaultHandlers();

    const requiredTypes = [
      MessageType.HELLO,
      MessageType.PING,
      MessageType.DISCONNECT,
      MessageType.KEY_EXCHANGE,
      MessageType.SESSION_START,
      MessageType.SESSION_END,
      MessageType.SESSION_LIST,
      MessageType.TEXT,
      MessageType.CONTENT,
      MessageType.TOOL_LIST,
      MessageType.TOOL_CALL
    ];

    for (const type of requiredTypes) {
      expect(handlers.has(type)).toBe(true);
    }
  });
});

describe('createWebSocketServer', () => {
  it('should create and start a WebSocket server', async () => {
    const server = await createWebSocketServer({ port: 0 });
    expect(server.running).toBe(true);
    expect(server.address()).not.toBeNull();
    await server.stop();
  });
});
/**
 * WebSocket Server
 * Manages WebSocket connections for remote CLI access
 */

import { EventEmitter } from 'events';
import { WebSocketServer as WsServer, WebSocket, RawData } from 'ws';
import { createServer, Server as HttpServer } from 'http';
import {
  Message,
  MessageType,
  deserializeMessage,
  serializeMessage,
  createPongMessage,
  createErrorMessage,
  createDisconnectMessage,
  ErrorCode,
  ConnectionState,
  ClientInfo,
  SessionInfo
} from '@opencode/remote-core';
import { MessageHandler, createDefaultHandlers, HandlerContext } from './handlers.js';

/**
 * Connected client state
 */
interface ConnectedClient {
  /** WebSocket connection */
  socket: WebSocket;
  /** Client info from hello message */
  info?: ClientInfo;
  /** Server-assigned client ID */
  clientId: string;
  /** Connection state */
  state: ConnectionState;
  /** Active sessions for this client */
  sessions: Map<string, SessionInfo>;
  /** Connection timestamp */
  connectedAt: number;
  /** Last activity timestamp */
  lastActivity: number;
}

/**
 * WebSocket server configuration
 */
export interface WebSocketServerConfig {
  /** Port to listen on (default: 4097) */
  port?: number;
  /** Host to bind to (default: 'localhost') */
  host?: string;
  /** Maximum connections allowed (default: 100) */
  maxConnections?: number;
  /** Connection timeout in milliseconds (default: 30000) */
  connectionTimeout?: number;
  /** Ping interval in milliseconds (default: 30000) */
  pingInterval?: number;
  /** Enable per-message deflate compression */
  perMessageDeflate?: boolean;
}

/**
 * WebSocket server events
 */
export interface WebSocketServerEvents {
  'listening': () => void;
  'connection': (client: ConnectedClient) => void;
  'message': (client: ConnectedClient, message: Message) => void;
  'disconnect': (client: ConnectedClient, reason?: string) => void;
  'error': (error: Error) => void;
  'close': () => void;
}

/**
 * WebSocket server for CLI remote access
 */
export class WebSocketServer extends EventEmitter {
  private server: WsServer | null = null;
  private httpServer: HttpServer | null = null;
  private config: Required<WebSocketServerConfig>;
  private clients: Map<string, ConnectedClient> = new Map();
  private messageHandlers: Map<MessageType, MessageHandler>;
  private clientIdCounter = 0;
  private pingTimer: NodeJS.Timeout | null = null;
  private isRunning = false;

  constructor(config: WebSocketServerConfig = {}) {
    super();
    this.config = {
      port: config.port ?? 4097,
      host: config.host ?? 'localhost',
      maxConnections: config.maxConnections ?? 100,
      connectionTimeout: config.connectionTimeout ?? 30000,
      pingInterval: config.pingInterval ?? 30000,
      perMessageDeflate: config.perMessageDeflate ?? false
    };
    this.messageHandlers = createDefaultHandlers();
  }

  /**
   * Start the WebSocket server
   */
  async start(): Promise<void> {
    if (this.isRunning) {
      throw new Error('Server is already running');
    }

    return new Promise((resolve, reject) => {
      // Create HTTP server
      this.httpServer = createServer();

      // Create WebSocket server
      this.server = new WsServer({
        server: this.httpServer,
        perMessageDeflate: this.config.perMessageDeflate
      });

      this.server.on('connection', (socket, request) => {
        this.handleConnection(socket, request);
      });

      this.server.on('error', (error) => {
        this.emit('error', error);
        if (!this.isRunning) {
          reject(error);
        }
      });

      this.httpServer.listen(this.config.port, this.config.host, () => {
        this.isRunning = true;
        this.startPingTimer();
        this.emit('listening');
        resolve();
      });
    });
  }

  /**
   * Stop the WebSocket server
   */
  async stop(): Promise<void> {
    if (!this.isRunning) {
      return;
    }

    this.stopPingTimer();

    // Close all client connections
    for (const client of this.clients.values()) {
      client.socket.close(1001, 'Server shutting down');
      this.emit('disconnect', client, 'Server shutting down');
    }
    this.clients.clear();

    return new Promise((resolve) => {
      if (this.server) {
        this.server.close(() => {
          if (this.httpServer) {
            this.httpServer.close(() => {
              this.isRunning = false;
              this.server = null;
              this.httpServer = null;
              this.emit('close');
              resolve();
            });
          } else {
            this.isRunning = false;
            this.server = null;
            this.emit('close');
            resolve();
          }
        });
      } else {
        resolve();
      }
    });
  }

  /**
   * Get server address info
   */
  address(): { port: number; host: string } | null {
    if (!this.isRunning || !this.httpServer) {
      return null;
    }
    const address = this.httpServer.address();
    if (address && typeof address === 'object') {
      return {
        port: address.port,
        host: address.address
      };
    }
    return null;
  }

  /**
   * Get connected clients count
   */
  getClientCount(): number {
    return this.clients.size;
  }

  /**
   * Get all connected clients
   */
  getClients(): ConnectedClient[] {
    return Array.from(this.clients.values());
  }

  /**
   * Get a specific client by ID
   */
  getClient(clientId: string): ConnectedClient | undefined {
    return this.clients.get(clientId);
  }

  /**
   * Send a message to a specific client
   */
  send(clientId: string, message: Message): boolean {
    const client = this.clients.get(clientId);
    if (!client || client.socket.readyState !== WebSocket.OPEN) {
      return false;
    }

    try {
      const serialized = serializeMessage(message);
      client.socket.send(serialized);
      client.lastActivity = Date.now();
      return true;
    } catch (error) {
      this.emit('error', error instanceof Error ? error : new Error(String(error)));
      return false;
    }
  }

  /**
   * Broadcast a message to all connected clients
   */
  broadcast(message: Message, filter?: (client: ConnectedClient) => boolean): number {
    let sent = 0;
    for (const [clientId, client] of this.clients) {
      if (client.socket.readyState === WebSocket.OPEN) {
        if (!filter || filter(client)) {
          if (this.send(clientId, message)) {
            sent++;
          }
        }
      }
    }
    return sent;
  }

  /**
   * Register a custom message handler
   */
  registerHandler(type: MessageType, handler: MessageHandler): void {
    this.messageHandlers.set(type, handler);
  }

  /**
   * Check if the server is running
   */
  get running(): boolean {
    return this.isRunning;
  }

  /**
   * Handle new WebSocket connection
   */
  private handleConnection(socket: WebSocket, _request: unknown): void {
    // Check max connections
    if (this.clients.size >= this.config.maxConnections) {
      socket.close(1013, 'Maximum connections reached');
      return;
    }

    // Generate client ID
    const clientId = this.generateClientId();
    const client: ConnectedClient = {
      socket,
      clientId,
      state: ConnectionState.CONNECTED,
      sessions: new Map(),
      connectedAt: Date.now(),
      lastActivity: Date.now()
    };

    this.clients.set(clientId, client);

    // Set up socket event handlers
    socket.on('message', (data: RawData) => {
      this.handleMessage(client, data);
    });

    socket.on('close', () => {
      this.handleDisconnect(client, 'Connection closed');
    });

    socket.on('error', (error) => {
      this.emit('error', error);
      this.handleDisconnect(client, error.message);
    });

    // Set connection timeout
    const timeout = setTimeout(() => {
      if (client.state === ConnectionState.CONNECTED && !client.info) {
        this.send(clientId, createDisconnectMessage(
          'Connection timeout - no hello received',
          ErrorCode.CONNECTION_TIMEOUT
        ));
        socket.close(1001, 'Connection timeout');
      }
    }, this.config.connectionTimeout);

    socket.on('close', () => clearTimeout(timeout));

    this.emit('connection', client);
  }

  /**
   * Handle incoming message from client
   */
  private handleMessage(client: ConnectedClient, data: RawData): void {
    client.lastActivity = Date.now();

    try {
      // Convert data to string
      const messageStr = Array.isArray(data)
        ? data.map(d => d.toString()).join('')
        : data.toString();

      // Deserialize and validate message
      const message = deserializeMessage(messageStr);

      // Emit message event
      this.emit('message', client, message);

      // Get handler for message type
      const handler = this.messageHandlers.get(message.type);
      if (handler) {
        const context: HandlerContext = {
          client,
          server: this,
          send: (msg: Message) => this.send(client.clientId, msg)
        };
        handler(message, context);
      } else {
        // Unknown message type
        this.send(client.clientId, createErrorMessage(
          ErrorCode.INVALID_MESSAGE_TYPE,
          `Unknown message type: ${message.type}`,
          { relatedTo: message.id }
        ));
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      this.send(client.clientId, createErrorMessage(
        ErrorCode.INVALID_MESSAGE,
        errorMessage
      ));
    }
  }

  /**
   * Handle client disconnect
   */
  private handleDisconnect(client: ConnectedClient, reason?: string): void {
    this.clients.delete(client.clientId);
    this.emit('disconnect', client, reason);
  }

  /**
   * Generate unique client ID
   */
  private generateClientId(): string {
    this.clientIdCounter++;
    return `client_${Date.now().toString(36)}_${this.clientIdCounter}`;
  }

  /**
   * Start ping timer for connection keepalive
   */
  private startPingTimer(): void {
    this.pingTimer = setInterval(() => {
      this.checkConnections();
    }, this.config.pingInterval);
  }

  /**
   * Stop ping timer
   */
  private stopPingTimer(): void {
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  /**
   * Check all connections and send pings
   */
  private checkConnections(): void {
    const now = Date.now();
    const timeout = this.config.connectionTimeout;

    for (const [clientId, client] of this.clients) {
      // Check for timeout
      if (now - client.lastActivity > timeout) {
        client.socket.close(1001, 'Connection timeout');
        this.handleDisconnect(client, 'Connection timeout');
        continue;
      }

      // Send ping if connection is open
      if (client.socket.readyState === WebSocket.OPEN) {
        this.send(clientId, createPongMessage());
      }
    }
  }
}

/**
 * Create and start a WebSocket server
 */
export async function createWebSocketServer(config?: WebSocketServerConfig): Promise<WebSocketServer> {
  const server = new WebSocketServer(config);
  await server.start();
  return server;
}

export type { ConnectedClient };
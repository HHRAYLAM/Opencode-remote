/**
 * OpenCode Remote Client
 * WebSocket client for connecting to remote OpenCode instances
 */

import WebSocket from 'ws';
import {
  ConnectionState,
  ErrorCode,
  SessionInfo,
  ToolDefinition,
  ToolRequest,
  ToolResult,
  ContentBlock,
  Message,
  ClientInfo,
  ToolStatus,
  generateKeyPair,
  computeSharedSecret,
  deriveAESKey,
  encryptString,
  decryptToString,
  publicKeyToHex,
  hexToPublicKey,
  createHelloMessage,
  createPingMessage,
  createPongMessage,
  createDisconnectMessage,
  createSessionStartMessage,
  createSessionEndMessage,
  createTextMessage,
  createContentMessage,
  createToolCallMessage,
  createKeyExchangeMessage,
  serializeMessage,
  deserializeMessage,
  isHelloAckMessage,
  isPingMessage,
  isPongMessage,
  isErrorMessage,
  isSessionStartAckMessage,
  isSessionEndAckMessage,
  isTextMessage,
  isContentMessage,
  isToolResultMessage,
  isStreamStartMessage,
  isStreamChunkMessage,
  isStreamEndMessage,
  isKeyExchangeAckMessage
} from '@opencode/remote-core';
import type {
  ClientConfig,
  ClientState,
  ClientEventHandlers,
  SendTextOptions,
  ToolCallOptions,
  ToolCallResult,
  StreamHandler
} from './types';

/**
 * Default client configuration
 */
const DEFAULT_CONFIG: Partial<ClientConfig> = {
  autoReconnect: true,
  reconnectInterval: 1000,
  maxReconnectAttempts: 5,
  connectionTimeout: 10000,
  pingInterval: 30000,
  enableEncryption: true,
  platform: 'node',
  deviceType: 'cli'
};

/**
 * OpenCode Remote Client
 * Manages WebSocket connection to remote OpenCode server
 */
export class OpenCodeClient {
  private config: ClientConfig;
  private ws: WebSocket | null = null;
  private state: ClientState;
  private handlers: ClientEventHandlers = {};
  private reconnectAttempts = 0;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private connectionTimer: ReturnType<typeof setTimeout> | null = null;
  private pendingRequests: Map<string, {
    resolve: (value: unknown) => void;
    reject: (error: Error) => void;
    timeout: ReturnType<typeof setTimeout>;
  }> = new Map();
  private streamHandlers: Map<string, StreamHandler> = new Map();
  private keyPair: ReturnType<typeof generateKeyPair> | null = null;
  private sessionKey: Uint8Array | null = null;

  constructor(config: ClientConfig) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.state = {
      connectionState: ConnectionState.DISCONNECTED,
      clientId: null,
      activeSession: null,
      tools: [],
      capabilities: [],
      encrypted: false
    };
  }

  /**
   * Get current client state
   */
  getState(): Readonly<ClientState> {
    return { ...this.state };
  }

  /**
   * Set event handlers
   */
  setHandlers(handlers: ClientEventHandlers): void {
    this.handlers = { ...handlers };
  }

  /**
   * Connect to the server
   */
  async connect(): Promise<void> {
    if (this.state.connectionState !== ConnectionState.DISCONNECTED) {
      throw new Error('Client is already connected or connecting');
    }

    this.updateState(ConnectionState.CONNECTING);
    this.reconnectAttempts = 0;

    return this.doConnect();
  }

  /**
   * Internal connection logic
   */
  private async doConnect(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        // Generate key pair for encryption
        if (this.config.enableEncryption) {
          this.keyPair = generateKeyPair();
        }

        this.ws = new WebSocket(this.config.url);

        // Set connection timeout
        this.connectionTimer = setTimeout(() => {
          if (this.state.connectionState === ConnectionState.CONNECTING) {
            this.cleanup();
            const error = new Error('Connection timeout');
            this.handleError(error, ErrorCode.CONNECTION_TIMEOUT);
            reject(error);
          }
        }, this.config.connectionTimeout);

        this.ws.on('open', () => {
          this.clearConnectionTimer();
          this.updateState(ConnectionState.CONNECTED);
          this.sendHello();
        });

        this.ws.on('message', (data: WebSocket.RawData) => {
          this.handleMessage(data);
        });

        this.ws.on('close', (code: number, reason: Buffer) => {
          this.handleDisconnect(reason.toString(), code as ErrorCode);
        });

        this.ws.on('error', (error: Error) => {
          this.clearConnectionTimer();
          this.handleError(error, ErrorCode.CONNECTION_REFUSED);
          reject(error);
        });

        // Resolve when authenticated
        const checkAuth = () => {
          if (this.state.connectionState === ConnectionState.AUTHENTICATED) {
            resolve();
          } else if (this.state.connectionState === ConnectionState.DISCONNECTED ||
                     this.state.connectionState === ConnectionState.ERROR) {
            reject(new Error('Connection failed'));
          } else {
            setTimeout(checkAuth, 50);
          }
        };
        checkAuth();
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Send hello message to server
   */
  private sendHello(): void {
    if (!this.ws) return;

    const clientInfo: ClientInfo = {
      id: this.state.clientId || '',
      name: this.config.name,
      version: this.config.version || '1.0.0',
      platform: this.config.platform,
      deviceType: this.config.deviceType
    };

    const hello = createHelloMessage(clientInfo, {
      publicKey: this.keyPair ? Buffer.from(this.keyPair.publicKey).toString('base64') : undefined,
      token: this.config.token
    });

    this.send(hello);
  }

  /**
   * Disconnect from server
   */
  async disconnect(reason?: string): Promise<void> {
    if (this.state.connectionState === ConnectionState.DISCONNECTED) {
      return;
    }

    this.updateState(ConnectionState.DISCONNECTING);

    // Send disconnect message
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      const msg = createDisconnectMessage(reason);
      this.send(msg);
    }

    this.cleanup();
    this.updateState(ConnectionState.DISCONNECTED);
    this.handlers.onDisconnect?.(reason);
  }

  /**
   * Start a new session
   */
  async startSession(name?: string, metadata?: Record<string, unknown>): Promise<SessionInfo> {
    this.ensureConnected();

    const msg = createSessionStartMessage({ name, metadata });
    const response = await this.sendAndWait<SessionInfo>(msg);

    if (!response) {
      throw new Error('Failed to start session');
    }

    this.state.activeSession = response;
    this.handlers.onSessionStart?.(response);
    return response;
  }

  /**
   * End the current session
   */
  async endSession(reason?: string): Promise<void> {
    this.ensureConnected();

    if (!this.state.activeSession) {
      throw new Error('No active session');
    }

    const msg = createSessionEndMessage(this.state.activeSession.id, reason);
    await this.sendAndWait(msg);

    const sessionId = this.state.activeSession.id;
    this.state.activeSession = null;
    this.handlers.onSessionEnd?.(sessionId);
  }

  /**
   * Send a text message
   */
  async sendText(text: string, options?: SendTextOptions): Promise<void> {
    this.ensureConnected();

    if (!this.state.activeSession) {
      throw new Error('No active session');
    }

    let textToSend = text;

    // Encrypt if needed
    if (options?.encrypted && this.sessionKey) {
      const encrypted = await encryptString(text, this.sessionKey);
      textToSend = Buffer.from(JSON.stringify({
        iv: Buffer.from(encrypted.iv).toString('base64'),
        ciphertext: Buffer.from(encrypted.ciphertext).toString('base64')
      })).toString('base64');
    }

    const msg = createTextMessage(this.state.activeSession.id, textToSend, {
      role: options?.role,
      encrypted: options?.encrypted
    });

    this.send(msg);
  }

  /**
   * Send content blocks
   */
  async sendContent(content: ContentBlock[], options?: SendTextOptions): Promise<void> {
    this.ensureConnected();

    if (!this.state.activeSession) {
      throw new Error('No active session');
    }

    const msg = createContentMessage(this.state.activeSession.id, content, {
      role: options?.role,
      encrypted: options?.encrypted
    });

    this.send(msg);
  }

  /**
   * Call a tool
   */
  async callTool(
    toolName: string,
    input: Record<string, unknown>,
    options?: ToolCallOptions
  ): Promise<ToolCallResult> {
    this.ensureConnected();

    if (!this.state.activeSession) {
      throw new Error('No active session');
    }

    const request: ToolRequest = {
      id: `tool_${Date.now()}_${Math.random().toString(36).slice(2)}`,
      tool: toolName,
      input,
      timeout: options?.timeout
    };

    const msg = createToolCallMessage(this.state.activeSession.id, request, options?.stream);

    if (options?.stream) {
      // Set up stream handler
      return new Promise((resolve, reject) => {
        const streamId = request.id;
        const chunks: string[] = [];

        this.streamHandlers.set(streamId, {
          onChunk: (content: string) => {
            chunks.push(content);
          },
          onComplete: (success: boolean, error?: string) => {
            this.streamHandlers.delete(streamId);
            if (success) {
              resolve({
                success: true,
                result: {
                  requestId: request.id,
                  tool: toolName,
                  status: ToolStatus.COMPLETED,
                  output: chunks.join('')
                }
              });
            } else {
              resolve({ success: false, error });
            }
          }
        });

        this.send(msg);

        // Set timeout
        setTimeout(() => {
          if (this.streamHandlers.has(streamId)) {
            this.streamHandlers.delete(streamId);
            reject(new Error('Tool call timeout'));
          }
        }, options?.timeout || 30000);
      });
    } else {
      const response = await this.sendAndWait<ToolResult>(msg, options?.timeout);
      return {
        success: !!response && response.status === ToolStatus.COMPLETED,
        result: response,
        error: response?.error
      };
    }
  }

  /**
   * Get available tools
   */
  getTools(): ToolDefinition[] {
    return [...this.state.tools];
  }

  /**
   * Check if connected
   */
  isConnected(): boolean {
    return this.state.connectionState === ConnectionState.AUTHENTICATED;
  }

  /**
   * Check if has active session
   */
  hasActiveSession(): boolean {
    return this.state.activeSession !== null;
  }

  /**
   * Get active session
   */
  getActiveSession(): SessionInfo | null {
    return this.state.activeSession;
  }

  // Private methods

  private send(message: Message): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      throw new Error('WebSocket is not connected');
    }

    const serialized = serializeMessage(message);
    this.ws.send(serialized);
  }

  private async sendAndWait<T>(
    message: Message,
    timeout?: number
  ): Promise<T> {
    return new Promise((resolve, reject) => {
      const messageId = message.id;
      const timeoutMs = timeout || 30000;

      const timeoutHandle = setTimeout(() => {
        this.pendingRequests.delete(messageId);
        reject(new Error('Request timeout'));
      }, timeoutMs);

      this.pendingRequests.set(messageId, {
        resolve: resolve as (value: unknown) => void,
        reject,
        timeout: timeoutHandle
      });

      try {
        this.send(message);
      } catch (error) {
        this.pendingRequests.delete(messageId);
        clearTimeout(timeoutHandle);
        reject(error);
      }
    });
  }

  private handleMessage(data: WebSocket.RawData): void {
    try {
      const raw = data.toString();
      const message = deserializeMessage(raw);

      // Handle different message types
      if (isHelloAckMessage(message)) {
        this.handleHelloAck(message);
      } else if (isPingMessage(message)) {
        this.handlePing(message);
      } else if (isPongMessage(message)) {
        // Pong received, latency can be calculated
      } else if (isErrorMessage(message)) {
        this.handleServerError(message);
      } else if (isSessionStartAckMessage(message)) {
        this.handleSessionStartAck(message);
      } else if (isSessionEndAckMessage(message)) {
        this.handleSessionEndAck(message);
      } else if (isTextMessage(message)) {
        this.handleTextMessage(message);
      } else if (isContentMessage(message)) {
        this.handleContentMessage(message);
      } else if (isToolResultMessage(message)) {
        this.handleToolResult(message);
      } else if (isStreamStartMessage(message)) {
        this.handleStreamStart(message);
      } else if (isStreamChunkMessage(message)) {
        this.handleStreamChunk(message);
      } else if (isStreamEndMessage(message)) {
        this.handleStreamEnd(message);
      } else if (isKeyExchangeAckMessage(message)) {
        this.handleKeyExchangeAck(message);
      }
    } catch (error) {
      this.handleError(error instanceof Error ? error : new Error(String(error)), ErrorCode.INVALID_MESSAGE);
    }
  }

  private handleHelloAck(message: Message): void {
    if (!isHelloAckMessage(message)) return;

    this.state.clientId = message.clientId;
    this.state.capabilities = message.capabilities || [];

    // Handle key exchange if encryption is enabled
    if (message.publicKey && this.keyPair) {
      this.updateState(ConnectionState.AUTHENTICATING);

      // Send key exchange
      const keyExchange = createKeyExchangeMessage(
        Buffer.from(this.keyPair.publicKey).toString('base64')
      );
      this.send(keyExchange);
    } else {
      this.updateState(ConnectionState.AUTHENTICATED);
      this.startPingInterval();
      this.handlers.onConnect?.();
    }
  }

  private async handleKeyExchangeAck(message: Message): Promise<void> {
    if (!isKeyExchangeAckMessage(message)) return;

    if (!message.success) {
      this.handleError(new Error(message.error || 'Key exchange failed'), ErrorCode.KEY_EXCHANGE_FAILED);
      return;
    }

    // Derive session key
    if (this.keyPair && message.ephemeralPublicKey) {
      const serverPublicKey = hexToPublicKey(
        publicKeyToHex(Buffer.from(message.ephemeralPublicKey, 'base64'))
      );
      const sharedSecret = computeSharedSecret(this.keyPair.privateKey, serverPublicKey);
      this.sessionKey = await deriveAESKey(sharedSecret, 'session');
      this.state.encrypted = true;
    }

    this.updateState(ConnectionState.AUTHENTICATED);
    this.startPingInterval();
    this.handlers.onConnect?.();
  }
  private handlePing(message: Message): void {
    if (!isPingMessage(message)) return;

    const pong = createPongMessage(message.pingTimestamp);
    this.send(pong);
  }

  private handleServerError(message: Message): void {
    if (!isErrorMessage(message)) return;

    const error = new Error(message.message);
    this.handleError(error, message.code);

    // If we're in the middle of connecting, disconnect and transition to ERROR
    if (this.state.connectionState === ConnectionState.CONNECTED ||
        this.state.connectionState === ConnectionState.AUTHENTICATING) {
      this.cleanup();
      this.updateState(ConnectionState.ERROR);
    }

    // Reject pending request if related
    if (message.relatedTo) {
      const pending = this.pendingRequests.get(message.relatedTo);
      if (pending) {
        clearTimeout(pending.timeout);
        this.pendingRequests.delete(message.relatedTo);
        pending.reject(error);
      }
    }
  }

  private handleSessionStartAck(message: Message): void {
    if (!isSessionStartAckMessage(message)) return;

    const pending = this.pendingRequests.get(message.id);
    if (pending) {
      clearTimeout(pending.timeout);
      this.pendingRequests.delete(message.id);

      if (message.success) {
        pending.resolve(message.session);
      } else {
        pending.reject(new Error(message.error || 'Session start failed'));
      }
    }
  }

  private handleSessionEndAck(message: Message): void {
    if (!isSessionEndAckMessage(message)) return;

    const pending = this.pendingRequests.get(message.id);
    if (pending) {
      clearTimeout(pending.timeout);
      this.pendingRequests.delete(message.id);
      pending.resolve(undefined);
    }
  }

  private async handleTextMessage(message: Message): Promise<void> {
    if (!isTextMessage(message)) return;

    let text = message.text;

    // Decrypt if needed
    if (message.encrypted && this.sessionKey) {
      try {
        const encryptedData = JSON.parse(Buffer.from(text, 'base64').toString());
        const decrypted = await decryptToString({
          iv: Buffer.from(encryptedData.iv, 'base64'),
          ciphertext: Buffer.from(encryptedData.ciphertext, 'base64')
        }, this.sessionKey);
        text = decrypted;
      } catch {
        // Ignore decryption errors
      }
    }

    this.handlers.onTextMessage?.(message.sessionId, text, message.role);
  }

  private handleContentMessage(message: Message): void {
    if (!isContentMessage(message)) return;
    this.handlers.onContent?.(message.sessionId, message.content, message.role);
  }

  private handleToolResult(message: Message): void {
    if (!isToolResultMessage(message)) return;

    this.handlers.onToolResult?.(message.sessionId, message.result);

    // Resolve pending request
    const pending = this.pendingRequests.get(message.result.requestId);
    if (pending) {
      clearTimeout(pending.timeout);
      this.pendingRequests.delete(message.result.requestId);
      pending.resolve(message.result);
    }
  }

  private handleStreamStart(message: Message): void {
    if (!isStreamStartMessage(message)) return;
    this.handlers.onStreamStart?.(message.sessionId, message.streamId);
  }

  private handleStreamChunk(message: Message): void {
    if (!isStreamChunkMessage(message)) return;

    const content = typeof message.content === 'string' ? message.content : '';

    // Check for stream handler
    const handler = this.streamHandlers.get(message.streamId);
    if (handler) {
      handler.onChunk(content);
    }

    this.handlers.onStreamChunk?.(message.sessionId, message.streamId, content);
  }

  private handleStreamEnd(message: Message): void {
    if (!isStreamEndMessage(message)) return;

    // Complete stream handler
    const handler = this.streamHandlers.get(message.streamId);
    if (handler) {
      handler.onComplete(message.success, message.error);
    }

    this.handlers.onStreamEnd?.(message.sessionId, message.streamId, message.success);
  }

  private handleDisconnect(reason: string, code: ErrorCode): void {
    this.cleanup();

    if (this.config.autoReconnect && this.reconnectAttempts < (this.config.maxReconnectAttempts || 0)) {
      this.reconnectAttempts++;
      setTimeout(() => {
        this.doConnect().catch(() => {
          // Reconnect failed
        });
      }, this.config.reconnectInterval);
    } else {
      this.updateState(ConnectionState.DISCONNECTED);
      this.handlers.onDisconnect?.(reason, code);
    }
  }

  private handleError(error: Error, code?: ErrorCode): void {
    this.handlers.onError?.(error, code);
  }

  private updateState(state: ConnectionState): void {
    this.state.connectionState = state;
    this.handlers.onStateChange?.(state);
  }

  private startPingInterval(): void {
    if (this.config.pingInterval && this.config.pingInterval > 0) {
      this.pingTimer = setInterval(() => {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
          const ping = createPingMessage();
          this.send(ping);
        }
      }, this.config.pingInterval);
    }
  }

  private stopPingInterval(): void {
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private clearConnectionTimer(): void {
    if (this.connectionTimer) {
      clearTimeout(this.connectionTimer);
      this.connectionTimer = null;
    }
  }

  private cleanup(): void {
    this.stopPingInterval();
    this.clearConnectionTimer();

    // Reject all pending requests
    for (const [id, pending] of this.pendingRequests) {
      clearTimeout(pending.timeout);
      pending.reject(new Error('Connection closed'));
      this.pendingRequests.delete(id);
    }

    // Clear stream handlers
    this.streamHandlers.clear();

    if (this.ws) {
      this.ws.removeAllListeners();
      if (this.ws.readyState === WebSocket.OPEN) {
        this.ws.close();
      }
      this.ws = null;
    }
  }

  private ensureConnected(): void {
    if (this.state.connectionState !== ConnectionState.AUTHENTICATED) {
      throw new Error('Client is not connected');
    }
  }
}

// Re-export types
export type {
  ClientConfig,
  ClientState,
  ClientEventHandlers,
  SendTextOptions,
  ToolCallOptions,
  ToolCallResult,
  StreamHandler
};
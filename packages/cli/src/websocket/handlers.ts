/**
 * Message Handlers
 * Handle incoming WebSocket messages from clients
 */

import {
  Message,
  MessageType,
  HelloMessage,
  PingMessage,
  DisconnectMessage,
  SessionStartMessage,
  SessionEndMessage,
  SessionListMessage,
  TextMessage,
  ContentMessage,
  ToolListMessage,
  ToolCallMessage,
  KeyExchangeMessage,
  SessionListAckMessage,
  ToolListAckMessage,
  isHelloMessage,
  isPingMessage,
  isDisconnectMessage,
  isSessionStartMessage,
  isSessionEndMessage,
  isSessionListMessage,
  isTextMessage,
  isContentMessage,
  isToolListMessage,
  isToolCallMessage,
  isKeyExchangeMessage,
  createHelloAckMessage,
  createPongMessage,
  createErrorMessage,
  createSessionStartAckMessage,
  createSessionEndAckMessage,
  createKeyExchangeAckMessage,
  createToolResultMessage,
  ErrorCode,
  SessionState,
  SessionInfo,
  ToolDefinition,
  ToolStatus,
  ToolResult,
  generateMessageId,
  PROTOCOL_VERSION
} from '@opencode/remote-core';
import { WebSocketServer, ConnectedClient } from './server.js';

/**
 * Handler context passed to each message handler
 */
export interface HandlerContext {
  /** The client that sent the message */
  client: ConnectedClient;
  /** The WebSocket server instance */
  server: WebSocketServer;
  /** Function to send a message back to the client */
  send: (message: Message) => void;
}

/**
 * Message handler function type
 */
export type MessageHandler = (message: Message, context: HandlerContext) => void | Promise<void>;

/**
 * Handle hello message - initial handshake
 */
function handleHello(message: Message, context: HandlerContext): void {
  if (!isHelloMessage(message)) return;

  const hello = message as HelloMessage;
  const { client, send } = context;

  // Update client info
  client.info = hello.client;
  client.state = 'authenticated' as any; // ConnectionState.AUTHENTICATED

  // Check protocol version compatibility
  const clientVersions = hello.supportedVersions || [PROTOCOL_VERSION];
  const compatibleVersion = clientVersions.includes(PROTOCOL_VERSION)
    ? PROTOCOL_VERSION
    : clientVersions[0];

  // Send hello acknowledgment
  send(createHelloAckMessage(client.clientId, compatibleVersion, {
    capabilities: ['sessions', 'tools', 'encryption']
  }));
}

/**
 * Handle ping message - connection keepalive
 */
function handlePing(message: Message, context: HandlerContext): void {
  if (!isPingMessage(message)) return;

  const ping = message as PingMessage;
  const { send } = context;

  // Send pong response
  send(createPongMessage(ping.pingTimestamp));
}

/**
 * Handle disconnect message - graceful disconnection
 */
function handleDisconnect(message: Message, context: HandlerContext): void {
  if (!isDisconnectMessage(message)) return;

  const disconnect = message as DisconnectMessage;
  const { client } = context;

  // Close the connection
  client.socket.close(1000, disconnect.reason || 'Client disconnected');
}

/**
 * Handle session start message
 */
function handleSessionStart(message: Message, context: HandlerContext): void {
  if (!isSessionStartMessage(message)) return;

  const sessionStart = message as SessionStartMessage;
  const { client, send } = context;

  // Generate session ID
  const sessionId = `session_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 8)}`;

  // Create session info
  const sessionInfo: SessionInfo = {
    id: sessionId,
    clientId: client.clientId,
    state: SessionState.ACTIVE,
    createdAt: Date.now(),
    lastActiveAt: Date.now(),
    name: sessionStart.name,
    metadata: sessionStart.metadata
  };

  // Store session
  client.sessions.set(sessionId, sessionInfo);

  // Send acknowledgment
  send(createSessionStartAckMessage(sessionInfo, true));
}

/**
 * Handle session end message
 */
function handleSessionEnd(message: Message, context: HandlerContext): void {
  if (!isSessionEndMessage(message)) return;

  const sessionEnd = message as SessionEndMessage;
  const { client, send } = context;

  const session = client.sessions.get(sessionEnd.sessionId);

  if (!session) {
    send(createErrorMessage(
      ErrorCode.SESSION_NOT_FOUND,
      `Session not found: ${sessionEnd.sessionId}`,
      { relatedTo: message.id }
    ));
    return;
  }

  // Update session state
  session.state = SessionState.ENDED;
  session.lastActiveAt = Date.now();

  // Remove session from active sessions
  client.sessions.delete(sessionEnd.sessionId);

  // Send acknowledgment
  send(createSessionEndAckMessage(sessionEnd.sessionId, true));
}

/**
 * Handle session list message
 */
function handleSessionList(message: Message, context: HandlerContext): void {
  if (!isSessionListMessage(message)) return;

  const { client, send } = context;

  // Get all sessions for this client
  const sessions = Array.from(client.sessions.values());

  // Create session list acknowledgment message manually
  const sessionListAck: SessionListAckMessage = {
    type: MessageType.SESSION_LIST_ACK,
    id: generateMessageId(),
    timestamp: Date.now(),
    sessions
  };

  send(sessionListAck);
}

/**
 * Handle text message
 */
function handleText(message: Message, context: HandlerContext): void {
  if (!isTextMessage(message)) return;

  const textMsg = message as TextMessage;
  const { client, send } = context;

  // Verify session exists
  const session = client.sessions.get(textMsg.sessionId);
  if (!session) {
    send(createErrorMessage(
      ErrorCode.SESSION_NOT_FOUND,
      `Session not found: ${textMsg.sessionId}`,
      { relatedTo: message.id }
    ));
    return;
  }

  // Update session activity
  session.lastActivity = Date.now();

  // Echo the message back (in a real implementation, this would be processed)
  // For now, we just acknowledge receipt by updating lastActivity
}

/**
 * Handle content message
 */
function handleContent(message: Message, context: HandlerContext): void {
  if (!isContentMessage(message)) return;

  const contentMsg = message as ContentMessage;
  const { client, send } = context;

  // Verify session exists
  const session = client.sessions.get(contentMsg.sessionId);
  if (!session) {
    send(createErrorMessage(
      ErrorCode.SESSION_NOT_FOUND,
      `Session not found: ${contentMsg.sessionId}`,
      { relatedTo: message.id }
    ));
    return;
  }

  // Update session activity
  session.lastActivity = Date.now();
}

/**
 * Handle tool list message
 */
function handleToolList(message: Message, context: HandlerContext): void {
  if (!isToolListMessage(message)) return;

  const { send } = context;

  // Default available tools (can be customized via configuration)
  const tools: ToolDefinition[] = [
    {
      name: 'echo',
      description: 'Echo back the input',
      inputSchema: {
        type: 'object',
        properties: {
          message: { type: 'string', description: 'Message to echo' }
        },
        required: ['message']
      }
    }
  ];

  // Create tool list acknowledgment message manually
  const toolListAck: ToolListAckMessage = {
    type: MessageType.TOOL_LIST_ACK,
    id: generateMessageId(),
    timestamp: Date.now(),
    tools
  };

  send(toolListAck);
}

/**
 * Handle tool call message
 */
function handleToolCall(message: Message, context: HandlerContext): void {
  if (!isToolCallMessage(message)) return;

  const toolCall = message as ToolCallMessage;
  const { client, send } = context;

  // Verify session exists
  const session = client.sessions.get(toolCall.sessionId);
  if (!session) {
    send(createErrorMessage(
      ErrorCode.SESSION_NOT_FOUND,
      `Session not found: ${toolCall.sessionId}`,
      { relatedTo: message.id }
    ));
    return;
  }

  // Execute tool (basic implementation)
  const request = toolCall.request;
  const startTime = Date.now();

  try {
    let output: unknown;

    // Handle built-in tools
    if (request.tool === 'echo') {
      output = request.input;
    } else {
      send(createToolResultMessage(toolCall.sessionId, {
        requestId: request.id,
        tool: request.tool,
        status: ToolStatus.FAILED,
        error: `Unknown tool: ${request.tool}`
      }));
      return;
    }

    const duration = Date.now() - startTime;

    // Send result
    send(createToolResultMessage(toolCall.sessionId, {
      requestId: request.id,
      tool: request.tool,
      status: ToolStatus.COMPLETED,
      output,
      duration
    }));
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    send(createToolResultMessage(toolCall.sessionId, {
      requestId: request.id,
      tool: request.tool,
      status: ToolStatus.FAILED,
      error: errorMessage
    }));
  }
}

/**
 * Handle key exchange message
 */
function handleKeyExchange(message: Message, context: HandlerContext): void {
  if (!isKeyExchangeMessage(message)) return;

  const { send } = context;

  // In a real implementation, this would:
  // 1. Generate an ephemeral key pair
  // 2. Compute the shared secret
  // 3. Store the session key for encryption

  // For now, we acknowledge the key exchange with a placeholder
  // The actual encryption is handled by the Core package
  send(createKeyExchangeAckMessage(
    'placeholder_public_key',
    true
  ));
}

/**
 * Handle unknown message type
 */
function handleUnknown(message: Message, context: HandlerContext): void {
  const { send } = context;

  send(createErrorMessage(
    ErrorCode.INVALID_MESSAGE_TYPE,
    `Unknown message type: ${message.type}`,
    { relatedTo: message.id }
  ));
}

/**
 * Create default message handlers map
 */
export function createDefaultHandlers(): Map<MessageType, MessageHandler> {
  const handlers = new Map<MessageType, MessageHandler>();

  // Connection lifecycle
  handlers.set(MessageType.HELLO, handleHello);
  handlers.set(MessageType.PING, handlePing);
  handlers.set(MessageType.DISCONNECT, handleDisconnect);

  // Key exchange
  handlers.set(MessageType.KEY_EXCHANGE, handleKeyExchange);

  // Session management
  handlers.set(MessageType.SESSION_START, handleSessionStart);
  handlers.set(MessageType.SESSION_END, handleSessionEnd);
  handlers.set(MessageType.SESSION_LIST, handleSessionList);

  // Messages
  handlers.set(MessageType.TEXT, handleText);
  handlers.set(MessageType.CONTENT, handleContent);

  // Tools
  handlers.set(MessageType.TOOL_LIST, handleToolList);
  handlers.set(MessageType.TOOL_CALL, handleToolCall);

  return handlers;
}

/**
 * Message handler registry
 */
export class MessageHandlerRegistry {
  private handlers: Map<MessageType, MessageHandler>;

  constructor() {
    this.handlers = createDefaultHandlers();
  }

  /**
   * Register a handler for a message type
   */
  register(type: MessageType, handler: MessageHandler): void {
    this.handlers.set(type, handler);
  }

  /**
   * Get handler for a message type
   */
  get(type: MessageType): MessageHandler | undefined {
    return this.handlers.get(type);
  }

  /**
   * Remove a handler
   */
  remove(type: MessageType): boolean {
    return this.handlers.delete(type);
  }

  /**
   * Handle a message
   */
  async handle(message: Message, context: HandlerContext): Promise<void> {
    const handler = this.handlers.get(message.type) || handleUnknown;
    await handler(message, context);
  }

  /**
   * Get all registered handlers
   */
  getHandlers(): Map<MessageType, MessageHandler> {
    return new Map(this.handlers);
  }
}
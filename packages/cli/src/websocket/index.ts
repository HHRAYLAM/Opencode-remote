/**
 * WebSocket Module
 * Server and handlers for WebSocket communication
 */

// Server
export {
  WebSocketServer,
  createWebSocketServer
} from './server.js';

export type {
  WebSocketServerConfig,
  WebSocketServerEvents,
  ConnectedClient
} from './server.js';

// Handlers
export {
  MessageHandlerRegistry,
  createDefaultHandlers
} from './handlers.js';

export type {
  MessageHandler,
  HandlerContext
} from './handlers.js';
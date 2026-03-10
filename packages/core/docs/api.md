# Core API Reference | Core API 参考

Complete API documentation for `@opencode/remote-core` package.

`@opencode/remote-core` 包的完整 API 文档。

---

## Table of Contents | 目录

1. [Crypto Module | 加密模块](#crypto-module--加密模块)
   - [Key Pair | 密钥对](#key-pair--密钥对)
   - [Encryption | 加密](#encryption--加密)
   - [Key Derivation | 密钥派生](#key-derivation--密钥派生)
2. [Protocol Module | 协议模块](#protocol-module--协议模块)
   - [Message Types | 消息类型](#message-types--消息类型)
   - [Type Guards | 类型守卫](#type-guards--类型守卫)
   - [Message Factories | 消息工厂](#message-factories--消息工厂)
3. [Types | 类型定义](#types--类型定义)

---

## Crypto Module | 加密模块

### Key Pair | 密钥对

#### `generateKeyPair()`

Generate a new X25519 key pair.

生成新的 X25519 密钥对。

```typescript
function generateKeyPair(): KeyPair
```

**Returns | 返回值:**
```typescript
interface KeyPair {
  privateKey: Uint8Array;  // 32-byte private key | 32 字节私钥
  publicKey: Uint8Array;   // 32-byte public key | 32 字节公钥
}
```

**Example | 示例:**
```typescript
const keyPair = generateKeyPair();
console.log(keyPair.publicKey); // Uint8Array(32)
```

---

#### `generateKeyPairFromSeed(seed)`

Generate a key pair deterministically from a 32-byte seed.

从 32 字节种子确定性生成密钥对。

```typescript
function generateKeyPairFromSeed(seed: Uint8Array): KeyPair
```

**Parameters | 参数:**
- `seed` - 32-byte seed for deterministic generation | 32 字节种子

**Throws | 抛出:**
- `Error` if seed is not 32 bytes | 如果种子不是 32 字节

---

#### `computeSharedSecret(privateKey, publicKey)`

Compute X25519 Diffie-Hellman shared secret.

计算 X25519 Diffie-Hellman 共享密钥。

```typescript
function computeSharedSecret(
  privateKey: Uint8Array,
  publicKey: Uint8Array
): Uint8Array
```

**Parameters | 参数:**
- `privateKey` - Our 32-byte private key | 我们的 32 字节私钥
- `publicKey` - Their 32-byte public key | 对方的 32 字节公钥

**Returns | 返回值:**
- `Uint8Array` - 32-byte shared secret (pass to HKDF before use) | 32 字节共享密钥（使用前需通过 HKDF）

**Example | 示例:**
```typescript
const myKeyPair = generateKeyPair();
const theirPublicKey = /* received from server */;

const sharedSecret = computeSharedSecret(
  myKeyPair.privateKey,
  theirPublicKey
);

// Always derive session key through HKDF | 始终通过 HKDF 派生会话密钥
const sessionKey = await deriveAESKey(sharedSecret, 'session-context');
```

---

#### `deriveAESKey(sharedSecret, context)`

Derive a 32-byte AES-256 key from shared secret using HKDF.

使用 HKDF 从共享密钥派生 32 字节 AES-256 密钥。

```typescript
async function deriveAESKey(
  sharedSecret: Uint8Array,
  context: string
): Promise<Uint8Array>
```

**Parameters | 参数:**
- `sharedSecret` - From `computeSharedSecret()` | 来自 `computeSharedSecret()`
- `context` - Application-specific context string | 应用特定的上下文字符串

**Returns | 返回值:**
- `Promise<Uint8Array>` - 32-byte AES key | 32 字节 AES 密钥

---

#### `exportKeyPair(keyPair)`

Export key pair to JSON-compatible base64 format.

将密钥对导出为 JSON 兼容的 base64 格式。

```typescript
function exportKeyPair(keyPair: KeyPair): {
  privateKey: string;  // base64 | base64 编码
  publicKey: string;   // base64 | base64 编码
}
```

---

#### `importKeyPair(exported)`

Import key pair from base64 format.

从 base64 格式导入密钥对。

```typescript
function importKeyPair(exported: {
  privateKey: string;
  publicKey: string;
}): KeyPair
```

---

### Encryption | 加密

#### `encrypt(plaintext, key, iv?, aad?)`

Encrypt data using AES-256-GCM.

使用 AES-256-GCM 加密数据。

```typescript
async function encrypt(
  plaintext: Uint8Array,
  key: Uint8Array,
  iv?: Uint8Array,
  aad?: Uint8Array
): Promise<EncryptedData>
```

**Parameters | 参数:**
- `plaintext` - Data to encrypt | 要加密的数据
- `key` - 32-byte AES key | 32 字节 AES 密钥
- `iv` - Optional 12-byte IV (auto-generated if not provided) | 可选 12 字节 IV（未提供则自动生成）
- `aad` - Optional additional authenticated data | 可选附加认证数据

**Returns | 返回值:**
```typescript
interface EncryptedData {
  iv: Uint8Array;        // 12-byte IV | 12 字节 IV
  ciphertext: Uint8Array; // Ciphertext + 16-byte tag | 密文 +16 字节标签
  aad?: Uint8Array;      // AAD if provided | 如果提供了 AAD
}
```

---

#### `decrypt(encryptedData, key)`

Decrypt AES-256-GCM encrypted data.

解密 AES-256-GCM 加密的数据。

```typescript
async function decrypt(
  encryptedData: EncryptedData,
  key: Uint8Array
): Promise<Uint8Array>
```

**Throws | 抛出:**
- `Error` if authentication tag verification fails | 如果认证标签验证失败

---

#### `encryptString(text, key)`

Encrypt a string to encrypted data.

将字符串加密为加密数据。

```typescript
async function encryptString(
  text: string,
  key: Uint8Array,
  iv?: Uint8Array
): Promise<EncryptedData>
```

---

#### `decryptToString(data, key)`

Decrypt encrypted data to string.

将加密数据解密为字符串。

```typescript
async function decryptToString(
  data: EncryptedData,
  key: Uint8Array
): Promise<string>
```

---

#### `serializeEncryptedData(data)`

Serialize encrypted data to base64 string for transmission.

将加密数据序列化为 base64 字符串以便传输。

```typescript
function serializeEncryptedData(data: EncryptedData): string
```

---

#### `deserializeEncryptedData(serialized)`

Deserialize base64 string back to encrypted data.

将 base64 字符串反序列化为加密数据。

```typescript
function deserializeEncryptedData(serialized: string): EncryptedData
```

---

### Key Derivation | 密钥派生

#### `hkdf(ikm, salt?, info?, length?)`

Full HKDF (extract + expand) key derivation.

完整的 HKDF（提取 + 扩展）密钥派生。

```typescript
async function hkdf(
  ikm: Uint8Array,
  salt?: Uint8Array,
  info?: Uint8Array,
  length?: number
): Promise<Uint8Array>
```

**Parameters | 参数:**
- `ikm` - Input Keying Material | 输入密钥材料
- `salt` - Optional salt (default: 32 zero bytes) | 可选盐（默认：32 零字节）
- `info` - Context info | 上下文信息
- `length` - Output length in bytes (default: 32) | 输出长度（默认：32）

---

#### `deriveMultipleKeys(masterSecret, keyIds, keyLength)`

Derive multiple keys from a master secret.

从主密钥派生多个密钥。

```typescript
async function deriveMultipleKeys(
  masterSecret: Uint8Array,
  keyIds: string[],
  keyLength?: number
): Promise<Uint8Array[]>
```

**Example | 示例:**
```typescript
const masterSecret = generateRandomSeed();
const [encryptionKey, macKey, ivKey] = await deriveMultipleKeys(
  masterSecret,
  ['encryption', 'mac', 'iv'],
  32
);
```

---

## Protocol Module | 协议模块

### Message Types | 消息类型

```typescript
enum MessageType {
  // Connection | 连接
  HELLO = 'hello',
  HELLO_ACK = 'hello_ack',
  PING = 'ping',
  PONG = 'pong',
  DISCONNECT = 'disconnect',
  KEY_EXCHANGE = 'key_exchange',
  KEY_EXCHANGE_ACK = 'key_exchange_ack',
  
  // Session | 会话
  SESSION_START = 'session_start',
  SESSION_START_ACK = 'session_start_ack',
  SESSION_END = 'session_end',
  SESSION_END_ACK = 'session_end_ack',
  SESSION_LIST = 'session_list',
  SESSION_LIST_ACK = 'session_list_ack',
  SESSION_STATE = 'session_state',
  
  // Content | 内容
  TEXT = 'text',
  CONTENT = 'content',
  
  // Tools | 工具
  TOOL_LIST = 'tool_list',
  TOOL_LIST_ACK = 'tool_list_ack',
  TOOL_CALL = 'tool_call',
  TOOL_RESULT = 'tool_result',
  
  // Streaming | 流式
  STREAM_START = 'stream_start',
  STREAM_CHUNK = 'stream_chunk',
  STREAM_END = 'stream_end',
  
  // Error | 错误
  ERROR = 'error'
}
```

---

### Error Codes | 错误代码

```typescript
enum ErrorCode {
  // Success | 成功
  SUCCESS = 0,
  
  // General | 通用
  UNKNOWN_ERROR = 1,
  INVALID_MESSAGE = 2,
  INVALID_MESSAGE_TYPE = 3,
  ENCRYPTION_ERROR = 5,
  DECRYPTION_ERROR = 6,
  
  // Authentication | 认证
  UNAUTHORIZED = 100,
  INVALID_TOKEN = 101,
  TOKEN_EXPIRED = 102,
  KEY_EXCHANGE_FAILED = 105,
  
  // Connection | 连接
  CONNECTION_REFUSED = 200,
  CONNECTION_TIMEOUT = 201,
  RATE_LIMIT_EXCEEDED = 204,
  
  // Session | 会话
  SESSION_NOT_FOUND = 300,
  SESSION_ALREADY_EXISTS = 301,
  
  // Tool | 工具
  TOOL_NOT_FOUND = 400,
  TOOL_EXECUTION_FAILED = 401,
  TOOL_TIMEOUT = 402,
  
  // Server | 服务器
  INTERNAL_ERROR = 500,
  SERVICE_UNAVAILABLE = 501
}
```

---

### Type Guards | 类型守卫

Check message type at runtime:

运行时检查消息类型：

```typescript
// Connection | 连接
isHelloMessage(msg): msg is HelloMessage
isHelloAckMessage(msg): msg is HelloAckMessage
isPingMessage(msg): msg is PingMessage
isPongMessage(msg): msg is PongMessage
isDisconnectMessage(msg): msg is DisconnectMessage
isKeyExchangeMessage(msg): msg is KeyExchangeMessage
isKeyExchangeAckMessage(msg): msg is KeyExchangeAckMessage

// Session | 会话
isSessionStartMessage(msg): msg is SessionStartMessage
isSessionStartAckMessage(msg): msg is SessionStartAckMessage
isSessionEndMessage(msg): msg is SessionEndMessage
isSessionEndAckMessage(msg): msg is SessionEndAckMessage
isSessionListMessage(msg): msg is SessionListMessage
isSessionListAckMessage(msg): msg is SessionListAckMessage
isSessionStateMessage(msg): msg is SessionStateMessage

// Content | 内容
isTextMessage(msg): msg is TextMessage
isContentMessage(msg): msg is ContentMessage

// Tools | 工具
isToolListMessage(msg): msg is ToolListMessage
isToolListAckMessage(msg): msg is ToolListAckMessage
isToolCallMessage(msg): msg is ToolCallMessage
isToolResultMessage(msg): msg is ToolResultMessage

// Streaming | 流式
isStreamStartMessage(msg): msg is StreamStartMessage
isStreamChunkMessage(msg): msg is StreamChunkMessage
isStreamEndMessage(msg): msg is StreamEndMessage

// Error | 错误
isErrorMessage(msg): msg is ErrorMessage
```

**Example | 示例:**
```typescript
function handleMessage(raw: string) {
  const msg = deserializeMessage(raw);
  
  if (isTextMessage(msg)) {
    console.log(`[${msg.sessionId}] ${msg.role}: ${msg.text}`);
  } else if (isErrorMessage(msg)) {
    console.error(`Error ${msg.code}: ${msg.message}`);
  } else if (isToolCallMessage(msg)) {
    console.log(`Tool request: ${msg.request.tool}`);
  }
}
```

---

### Message Factories | 消息工厂

#### Connection Messages | 连接消息

```typescript
createHelloMessage(
  client: ClientInfo,
  options?: {
    publicKey?: string;
    token?: string;
    supportedVersions?: string[];
  }
): HelloMessage

createHelloAckMessage(
  clientId: string,
  version: string,
  options?: {
    publicKey?: string;
    token?: string;
    capabilities?: string[];
  }
): HelloAckMessage

createPingMessage(): PingMessage
createPongMessage(pingTimestamp?: number): PongMessage
createDisconnectMessage(reason?: string, code?: ErrorCode): DisconnectMessage
```

---

#### Session Messages | 会话消息

```typescript
createSessionStartMessage(options?: {
  name?: string;
  metadata?: Record<string, unknown>;
}): SessionStartMessage

createSessionStartAckMessage(
  session: SessionInfo,
  success: boolean,
  error?: string
): SessionStartAckMessage

createSessionEndMessage(
  sessionId: string,
  reason?: string
): SessionEndMessage

createSessionEndAckMessage(
  sessionId: string,
  success: boolean
): SessionEndAckMessage
```

---

#### Content Messages | 内容消息

```typescript
createTextMessage(
  sessionId: string,
  text: string,
  options?: {
    role?: 'user' | 'assistant' | 'system';
    encrypted?: boolean;
  }
): TextMessage

createContentMessage(
  sessionId: string,
  content: ContentBlock[],
  options?: {
    role?: 'user' | 'assistant' | 'system';
    encrypted?: boolean;
  }
): ContentMessage
```

**Content Block Types | 内容块类型:**
```typescript
type ContentBlock =
  | { type: 'text'; text: string }
  | { type: 'image'; source: { type: 'base64' | 'url'; data?: string; url?: string } }
  | { type: 'code'; code: string; language?: string }
  | { type: 'tool_use'; id: string; name: string; input: Record<string, unknown> }
  | { type: 'tool_result'; tool_use_id: string; content: string | ContentBlock[] }
```

---

#### Tool Messages | 工具消息

```typescript
createToolCallMessage(
  sessionId: string,
  request: ToolRequest,
  stream?: boolean
): ToolCallMessage

createToolResultMessage(
  sessionId: string,
  result: ToolResult
): ToolResultMessage
```

**ToolRequest | 工具请求:**
```typescript
interface ToolRequest {
  id: string;                    // Request ID | 请求 ID
  tool: string;                  // Tool name | 工具名称
  input: Record<string, unknown>; // Parameters | 参数
  timeout?: number;              // Timeout in ms | 超时（毫秒）
}
```

**ToolResult | 工具结果:**
```typescript
interface ToolResult {
  requestId: string;      // Corresponding request ID | 对应的请求 ID
  tool: string;           // Tool name | 工具名称
  status: ToolStatus;     // 'pending' | 'running' | 'completed' | 'failed' | 'timeout'
  output?: unknown;       // Result data | 结果数据
  error?: string;         // Error message | 错误消息
  duration?: number;      // Execution time in ms | 执行时间（毫秒）
}
```

---

#### Error Message | 错误消息

```typescript
createErrorMessage(
  code: ErrorCode,
  message: string,
  options?: {
    relatedTo?: string;    // Related message ID | 关联的消息 ID
    details?: Record<string, unknown>;
  }
): ErrorMessage
```

---

### Serialization | 序列化

```typescript
generateMessageId(): string

createBaseMessage<T extends MessageType>(type: T): BaseMessage & { type: T }

serializeMessage(message: Message): string
deserializeMessage(json: string): Message
```

---

## Types | 类型定义

### ClientInfo | 客户端信息

```typescript
interface ClientInfo {
  id: string;                    // Unique client identifier | 唯一客户端标识
  name?: string;                 // Human-readable name | 可读名称
  version?: string;              // Client version | 客户端版本
  platform?: string;             // Platform/OS | 平台/操作系统
  deviceType?: 'mobile' | 'desktop' | 'web' | 'cli' | 'other';
  connectedAt?: number;          // Connection timestamp | 连接时间戳
}
```

---

### SessionInfo | 会话信息

```typescript
interface SessionInfo {
  id: string;                    // Session identifier | 会话标识
  clientId: string;              // Owning client ID | 所属客户端 ID
  state: SessionState;           // 'idle' | 'active' | 'paused' | 'ended' | 'error'
  createdAt: number;             // Creation timestamp | 创建时间戳
  lastActiveAt: number;          // Last activity timestamp | 最后活动时间戳
  name?: string;                 // Optional session name | 可选会话名称
  metadata?: Record<string, unknown>;
}
```

---

### ConnectionState | 连接状态

```typescript
enum ConnectionState {
  DISCONNECTED = 'disconnected',
  CONNECTING = 'connecting',
  CONNECTED = 'connected',
  AUTHENTICATING = 'authenticating',
  AUTHENTICATED = 'authenticated',
  DISCONNECTING = 'disconnecting',
  ERROR = 'error'
}
```

---

### SessionState | 会话状态

```typescript
enum SessionState {
  IDLE = 'idle',
  ACTIVE = 'active',
  PAUSED = 'paused',
  ENDED = 'ended',
  ERROR = 'error'
}
```

---

### ToolStatus | 工具状态

```typescript
enum ToolStatus {
  PENDING = 'pending',
  RUNNING = 'running',
  COMPLETED = 'completed',
  FAILED = 'failed',
  TIMEOUT = 'timeout',
  CANCELLED = 'cancelled'
}
```

---

## Utility Functions | 工具函数

### Error Handling | 错误处理

```typescript
getErrorMessage(code: ErrorCode): string
isSuccessCode(code: ErrorCode): boolean
isAuthError(code: ErrorCode): boolean
isConnectionError(code: ErrorCode): boolean
isSessionError(code: ErrorCode): boolean
isToolError(code: ErrorCode): boolean
isServerError(code: ErrorCode): boolean
```

**Example | 示例:**
```typescript
if (isSessionError(errorCode)) {
  console.log('Session error:', getErrorMessage(errorCode));
}

if (!isSuccessCode(result.code)) {
  throw new Error(getErrorMessage(result.code));
}
```

---

### Content Block Guards | 内容块守卫

```typescript
isTextBlock(block: ContentBlock): block is TextContentBlock
isImageBlock(block: ContentBlock): block is ImageContentBlock
isCodeBlock(block: ContentBlock): block is CodeContentBlock
isToolUseBlock(block: ContentBlock): block is ToolUseContentBlock
isToolResultBlock(block: ContentBlock): block is ToolResultContentBlock
```

---

## Complete Example | 完整示例

```typescript
import {
  // Crypto | 加密
  generateKeyPair,
  computeSharedSecret,
  deriveAESKey,
  encryptString,
  decryptToString,
  exportKeyPair,
  
  // Protocol | 协议
  createHelloMessage,
  createHelloAckMessage,
  createTextMessage,
  createSessionStartMessage,
  createSessionEndMessage,
  deserializeMessage,
  isTextMessage,
  isErrorMessage,
  isSessionStartAckMessage,
  
  // Types | 类型
  ErrorCode,
  getErrorMessage
} from '@opencode/remote-core';

async function runExample() {
  // 1. Generate key pairs | 生成密钥对
  const clientKeyPair = generateKeyPair();
  const serverKeyPair = generateKeyPair();
  
  // 2. Exchange public keys | 交换公钥
  const clientPublicKey = exportKeyPair(clientKeyPair).publicKey;
  const serverPublicKey = exportKeyPair(serverKeyPair).publicKey;
  
  // 3. Compute shared secret (both sides) | 计算共享密钥（双方）
  const clientShared = computeSharedSecret(
    clientKeyPair.privateKey,
    new Uint8Array(Buffer.from(serverPublicKey, 'base64'))
  );
  
  const serverShared = computeSharedSecret(
    serverKeyPair.privateKey,
    new Uint8Array(Buffer.from(clientPublicKey, 'base64'))
  );
  
  // 4. Derive session keys | 派生会话密钥
  const clientSessionKey = await deriveAESKey(clientShared, 'session-1');
  const serverSessionKey = await deriveAESKey(serverShared, 'session-1');
  
  // 5. Create hello message | 创建握手消息
  const hello = createHelloMessage({
    id: 'client-1',
    name: 'Example Client',
    version: '1.0.0',
    platform: 'node'
  }, { publicKey: clientPublicKey });
  
  // 6. Server responds with hello ack | 服务器响应握手确认
  const helloAck = createHelloAckMessage('client-1', '1.0.0', {
    publicKey: serverPublicKey,
    capabilities: ['text', 'tools']
  });
  
  // 7. Start session | 启动会话
  const sessionStart = createSessionStartMessage({
    name: 'Example Session',
    metadata: { purpose: 'demo' }
  });
  
  // 8. Send encrypted message | 发送加密消息
  const messageText = 'Hello, secure world!';
  const encrypted = await encryptString(messageText, clientSessionKey);
  
  const textMessage = createTextMessage('session-1', '[encrypted]', {
    role: 'user',
    encrypted: true
  });
  
  // 9. Server decrypts message | 服务器解密消息
  const decrypted = await decryptToString(encrypted, serverSessionKey);
  console.log('Decrypted:', decrypted); // "Hello, secure world!"
  
  // 10. Handle messages | 处理消息
  function handleIncoming(rawJson: string) {
    try {
      const msg = deserializeMessage(rawJson);
      
      if (isTextMessage(msg)) {
        console.log(`[${msg.sessionId}] ${msg.role}: ${msg.text}`);
      } else if (isErrorMessage(msg)) {
        console.error(`Error ${msg.code}: ${msg.message}`);
      } else if (isSessionStartAckMessage(msg)) {
        console.log('Session started:', msg.session.id);
      }
    } catch (error) {
      console.error('Invalid message:', error);
    }
  }
  
  // 11. End session | 结束会话
  const sessionEnd = createSessionEndMessage('session-1', 'Demo complete');
}

runExample().catch(console.error);
```

---

## License | 许可证

MIT License

MIT 许可证

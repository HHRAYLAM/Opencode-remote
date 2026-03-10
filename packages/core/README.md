# @opencode/remote-core

Core utilities for OpenCode Remote SDK | OpenCode Remote SDK 核心工具库

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node Version](https://img.shields.io/badge/node-%3E%3D18-blue.svg)](https://nodejs.org/)

---

## Description | 描述

**English:**
The Core package provides fundamental cryptographic and protocol utilities for secure client-server communication in the OpenCode Remote SDK. It implements end-to-end encryption using X25519 key exchange and AES-256-GCM encryption, along with a comprehensive WebSocket protocol for session management and tool invocation.

**中文:**
Core 包为 OpenCode Remote SDK 中的安全客户端 - 服务器通信提供基础加密和协议工具。它使用 X25519 密钥交换和 AES-256-GCM 加密实现端到端加密，并提供用于会话管理和工具调用的完整 WebSocket 协议。

---

## Features | 特性

- 🔐 **End-to-End Encryption** - X25519 key exchange + AES-256-GCM
- 🔑 **HKDF Key Derivation** - Secure key derivation from shared secrets
- 📡 **WebSocket Protocol** - Structured message types for all operations
- 🛠️ **Tool Invocation** - Remote tool execution with streaming support
- 📊 **Session Management** - Create, list, and manage conversation sessions
- ✅ **Type Safe** - Full TypeScript support with type guards

- 🔐 **端到端加密** - X25519 密钥交换 + AES-256-GCM
- 🔑 **HKDF 密钥派生** - 从共享密钥安全派生密钥
- 📡 **WebSocket 协议** - 所有操作的结构化消息类型
- 🛠️ **工具调用** - 支持流式传输的远程工具执行
- 📊 **会话管理** - 创建、列出和管理对话会话
- ✅ **类型安全** - 完整的 TypeScript 支持和类型守卫

---

## Installation | 安装

```bash
npm install @opencode/remote-core
# or
pnpm add @opencode/remote-core
# or
yarn add @opencode/remote-core
```

---

## Quick Start | 快速开始

### 1. Key Exchange | 密钥交换

```typescript
import {
  generateKeyPair,
  computeSharedSecret,
  deriveAESKey,
  exportKeyPair
} from '@opencode/remote-core';

// Generate key pair (client side) | 生成密钥对（客户端）
const myKeyPair = generateKeyPair();
const exported = exportKeyPair(myKeyPair);

// Send publicKey to server, receive server's publicKey
// 发送 publicKey 到服务器，接收服务器的 publicKey

// Compute shared secret | 计算共享密钥
const sharedSecret = computeSharedSecret(
  myKeyPair.privateKey,
  serverPublicKey
);

// Derive session AES key | 派生会话 AES 密钥
const sessionKey = deriveAESKey(sharedSecret, 'my-session-context');
```

### 2. Encrypt/Decrypt Messages | 加密/解密消息

```typescript
import { encryptString, decryptToString } from '@opencode/remote-core';

// Encrypt | 加密
const encrypted = await encryptString('Hello, secure world!', sessionKey);

// Decrypt | 解密
const decrypted = await decryptToString(encrypted, sessionKey);
console.log(decrypted); // "Hello, secure world!"
```

### 3. Protocol Messages | 协议消息

```typescript
import {
  createHelloMessage,
  createTextMessage,
  createSessionStartMessage,
  deserializeMessage,
  isTextMessage,
  MessageType
} from '@opencode/remote-core';

// Client: Send hello | 客户端：发送握手
const hello = createHelloMessage({
  id: 'client-123',
  name: 'My App',
  version: '1.0.0',
  platform: 'web'
}, { publicKey: myPublicKey });

// Server: Create response | 服务器：创建响应
const helloAck = createHelloAckMessage('client-123', '1.0.0', {
  publicKey: serverPublicKey,
  capabilities: ['tools', 'streaming']
});

// Client: Start session | 客户端：启动会话
const sessionStart = createSessionStartMessage({
  name: 'My Session',
  metadata: { purpose: 'chat' }
});

// Handle incoming messages | 处理接收的消息
function handleRawMessage(raw: string) {
  const msg = deserializeMessage(raw);
  
  if (isTextMessage(msg)) {
    console.log('Text:', msg.text);
  } else if (isErrorMessage(msg)) {
    console.error('Error:', msg.message);
  }
}
```

---

## Module Structure | 模块结构

```
@opencode/remote-core
├── Crypto Module (加密模块)
│   ├── keypair.ts      - X25519 key generation & exchange
│   ├── encryption.ts   - AES-256-GCM encrypt/decrypt
│   └── kdf.ts          - HKDF key derivation
│
├── Protocol Module (协议模块)
│   ├── types.ts        - Error codes, enums, base types
│   └── messages.ts     - Message types & factories
│
└── Types Module (类型模块)
    ├── session.ts      - Session types
    ├── message.ts      - Message types
    ├── model.ts        - Model types
    └── tool.ts         - Tool types
```

---

## API Overview | API 概览

### Crypto | 加密

| Function | Description | 描述 |
|----------|-------------|------|
| `generateKeyPair()` | Generate X25519 key pair | 生成 X25519 密钥对 |
| `computeSharedSecret(privateKey, publicKey)` | Compute DH shared secret | 计算 DH 共享密钥 |
| `deriveAESKey(sharedSecret, context)` | Derive 32-byte AES key | 派生 32 字节 AES 密钥 |
| `encrypt(plaintext, key, iv?)` | AES-256-GCM encrypt | AES-256-GCM 加密 |
| `decrypt(encryptedData, key)` | AES-256-GCM decrypt | AES-256-GCM 解密 |
| `encryptString(text, key)` | Encrypt string | 加密字符串 |
| `decryptToString(data, key)` | Decrypt to string | 解密为字符串 |

### Protocol | 协议

| Category | Message Types | 类别 | 消息类型 |
|----------|---------------|------|----------|
| Connection | hello, hello_ack, ping, pong, disconnect | 连接 | 握手、心跳、断开 |
| Session | session_start, session_end, session_list | 会话 | 启动、结束、列表 |
| Content | text, content | 内容 | 文本、富内容 |
| Tools | tool_list, tool_call, tool_result | 工具 | 列表、调用、结果 |
| Streaming | stream_start, stream_chunk, stream_end | 流式 | 开始、分块、结束 |

---

## Error Handling | 错误处理

```typescript
import { ErrorCode, getErrorMessage, isAuthError } from '@opencode/remote-core';

// Check error category | 检查错误类别
if (isAuthError(errorCode)) {
  console.log('Authentication failed');
}

// Get human-readable message | 获取可读错误消息
const message = getErrorMessage(ErrorCode.SESSION_NOT_FOUND);
// "Session not found"
```

---

## License | 许可证

MIT License - See [LICENSE](../../LICENSE) for details.

MIT 许可证 - 详见 [LICENSE](../../LICENSE)。

# OpenCode Remote Flutter SDK

[![pub package](https://img.shields.io/pub/v/opencode_remote.svg)](https://pub.dev/packages/opencode_remote)

A Flutter/Dart SDK for connecting to OpenCode Remote servers. Enables remote control of OpenCode from mobile devices with secure end-to-end encryption.

## Features

- 🔒 **End-to-end encryption** using X25519 key exchange and AES-256-GCM
- 🔌 **WebSocket connectivity** with automatic reconnection
- 📱 **Cross-platform** support (iOS, Android, Web, Desktop)
- 🎯 **Type-safe** API with full Dart null safety
- 📡 **Session management** for multi-session support

## Installation

Add this to your `pubspec.yaml`:

```yaml
dependencies:
  opencode_remote: ^0.0.1
```

Then run:

```bash
flutter pub get
```

## Quick Start

### Basic Usage

```dart
import 'package:opencode_remote/opencode_remote.dart';

void main() async {
  // Create client configuration
  final config = OpenCodeConfig(
    host: 'localhost',
    port: 4097,
  );

  // Create client instance
  final client = OpenCodeRemoteClient(config);

  try {
    // Connect to the server
    await client.connect();
    print('Connected!');

    // Start a new session
    final session = await client.startSession(name: 'My Session');
    print('Session started: ${session.id}');

    // Send a prompt
    final response = await client.sendPrompt('Hello, OpenCode!');
    print('Response: $response');

    // End the session
    await client.endSession();
  } finally {
    // Disconnect when done
    await client.disconnect();
  }
}
```

### With Event Handlers

```dart
final client = OpenCodeRemoteClient(
  config,
  handlers: ClientEventHandlers(
    onConnect: () => print('Connected to server'),
    onDisconnect: (reason) => print('Disconnected: $reason'),
    onError: (error) => print('Error: $error'),
    onStateChange: (state) => print('State: $state'),
    onTextMessage: (sessionId, text, role) {
      print('Message: $text');
    },
    onToolResult: (sessionId, result) {
      print('Tool result: $result');
    },
  ),
);
```

### Encrypted Communication

```dart
// Enable encryption (default: true)
final client = OpenCodeRemoteClient(
  config,
  enableEncryption: true,
);

// Send encrypted prompt
final response = await client.sendPrompt(
  'Secret message',
  encrypted: true,
);
```

### Tool Calls

```dart
// Call a tool
final result = await client.callTool(
  'readFile',
  {'path': '/example.txt'},
  timeout: Duration(seconds: 30),
);
print('Tool result: $result');
```

## Configuration

### OpenCodeConfig

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `host` | `String` | `'localhost'` | Server hostname |
| `port` | `int` | `4097` | Server port |
| `timeout` | `int` | `30000` | Connection timeout (ms) |
| `secure` | `bool` | `false` | Use WSS (secure WebSocket) |

### Secure Connection

```dart
final config = OpenCodeConfig(
  host: 'remote.example.com',
  port: 443,
  secure: true, // Uses wss://
);
```

## Cryptography

The SDK uses industry-standard cryptographic algorithms:

- **X25519** for key exchange (Curve25519 Diffie-Hellman)
- **AES-256-GCM** for symmetric encryption
- **HKDF-SHA256** for key derivation

### Manual Crypto Operations

```dart
// Generate a key pair
final keyPair = await CryptoUtils.generateKeyPair();

// Compute shared secret
final sharedSecret = await CryptoUtils.computeSharedSecret(
  privateKey,
  publicKey,
);

// Derive AES key
final aesKey = await CryptoUtils.deriveAESKey(sharedSecret, 'session');

// Encrypt data
final encrypted = await CryptoUtils.encryptString('Hello', aesKey);

// Decrypt data
final decrypted = await CryptoUtils.decryptToString(encrypted, aesKey);
```

## API Reference

### OpenCodeRemoteClient

#### Properties

- `isConnected` - Check if client is authenticated
- `state` - Current connection state
- `clientId` - Server-assigned client ID
- `activeSession` - Current active session

#### Methods

- `connect()` - Connect to the server
- `disconnect()` - Disconnect from the server
- `startSession({name, metadata})` - Start a new session
- `endSession({reason})` - End the current session
- `sendPrompt(text, {encrypted})` - Send a text prompt
- `callTool(toolName, input, {timeout})` - Call a tool
- `dispose()` - Clean up resources

### States

- `ClientState.disconnected` - Not connected
- `ClientState.connecting` - Connecting to server
- `ClientState.connected` - Connected, awaiting auth
- `ClientState.authenticating` - Key exchange in progress
- `ClientState.authenticated` - Ready to use
- `ClientState.disconnecting` - Closing connection
- `ClientState.error` - Error state

## Error Handling

```dart
try {
  await client.connect();
} on ConnectionException catch (e) {
  print('Connection failed: ${e.message}');
} on AuthenticationException catch (e) {
  print('Authentication failed: ${e.message}');
} on TimeoutException catch (e) {
  print('Operation timed out');
} on ProtocolException catch (e) {
  print('Protocol error: ${e.message}');
}
```

## Platform Support

| Platform | Support |
|----------|---------|
| Android | ✅ |
| iOS | ✅ |
| Web | ✅ |
| macOS | ✅ |
| Windows | ✅ |
| Linux | ✅ |

## Testing

Run tests with:

```bash
flutter test
```

Or with Dart:

```bash
dart test
```

## License

MIT License

---

# OpenCode Remote Flutter SDK (中文)

[![pub package](https://img.shields.io/pub/v/opencode_remote.svg)](https://pub.dev/packages/opencode_remote)

一个用于连接 OpenCode Remote 服务器的 Flutter/Dart SDK。支持从移动设备远程控制 OpenCode，提供端到端加密保护。

## 功能特性

- 🔒 **端到端加密** - 使用 X25519 密钥交换和 AES-256-GCM
- 🔌 **WebSocket 连接** - 支持自动重连
- 📱 **跨平台支持** - iOS、Android、Web、桌面端
- 🎯 **类型安全** - 完整的 Dart 空安全支持
- 📡 **会话管理** - 支持多会话

## 安装

在 `pubspec.yaml` 中添加：

```yaml
dependencies:
  opencode_remote: ^0.0.1
```

然后运行：

```bash
flutter pub get
```

## 快速开始

### 基本使用

```dart
import 'package:opencode_remote/opencode_remote.dart';

void main() async {
  // 创建客户端配置
  final config = OpenCodeConfig(
    host: 'localhost',
    port: 4097,
  );

  // 创建客户端实例
  final client = OpenCodeRemoteClient(config);

  try {
    // 连接到服务器
    await client.connect();
    print('已连接!');

    // 开始新会话
    final session = await client.startSession(name: '我的会话');
    print('会话已开始: ${session.id}');

    // 发送提示
    final response = await client.sendPrompt('你好, OpenCode!');
    print('响应: $response');

    // 结束会话
    await client.endSession();
  } finally {
    // 断开连接
    await client.disconnect();
  }
}
```

### 使用事件处理器

```dart
final client = OpenCodeRemoteClient(
  config,
  handlers: ClientEventHandlers(
    onConnect: () => print('已连接到服务器'),
    onDisconnect: (reason) => print('已断开: $reason'),
    onError: (error) => print('错误: $error'),
    onStateChange: (state) => print('状态: $state'),
    onTextMessage: (sessionId, text, role) {
      print('消息: $text');
    },
    onToolResult: (sessionId, result) {
      print('工具结果: $result');
    },
  ),
);
```

### 加密通信

```dart
// 启用加密（默认：true）
final client = OpenCodeRemoteClient(
  config,
  enableEncryption: true,
);

// 发送加密提示
final response = await client.sendPrompt(
  '秘密消息',
  encrypted: true,
);
```

### 调用工具

```dart
// 调用工具
final result = await client.callTool(
  'readFile',
  {'path': '/example.txt'},
  timeout: Duration(seconds: 30),
);
print('工具结果: $result');
```

## 配置

### OpenCodeConfig

| 参数 | 类型 | 默认值 | 描述 |
|-----|------|-------|------|
| `host` | `String` | `'localhost'` | 服务器主机名 |
| `port` | `int` | `4097` | 服务器端口 |
| `timeout` | `int` | `30000` | 连接超时（毫秒） |
| `secure` | `bool` | `false` | 使用 WSS（安全 WebSocket） |

## 加密技术

SDK 使用业界标准的加密算法：

- **X25519** - 密钥交换（Curve25519 Diffie-Hellman）
- **AES-256-GCM** - 对称加密
- **HKDF-SHA256** - 密钥派生

## 错误处理

```dart
try {
  await client.connect();
} on ConnectionException catch (e) {
  print('连接失败: ${e.message}');
} on AuthenticationException catch (e) {
  print('认证失败: ${e.message}');
} on TimeoutException catch (e) {
  print('操作超时');
} on ProtocolException catch (e) {
  print('协议错误: ${e.message}');
}
```

## 平台支持

| 平台 | 支持 |
|-----|------|
| Android | ✅ |
| iOS | ✅ |
| Web | ✅ |
| macOS | ✅ |
| Windows | ✅ |
| Linux | ✅ |

## 测试

运行测试：

```bash
flutter test
```

或使用 Dart：

```bash
dart test
```

## 许可证

MIT License
# OpenCode Remote SDK

[中文](#中文) | [English](#english)

---

<a name="english"></a>
## 🇬🇧 English

Open-source SDK for remote control of OpenCode.

[![npm version](https://img.shields.io/npm/v/@opencode/remote-core.svg)](https://www.npmjs.com/package/@opencode/remote-core)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

### 📦 Packages

| Package | Description | Version |
|---------|-------------|---------|
| [@opencode/remote-core](./packages/core) | Core encryption and protocol library | 0.0.1 |
| [@opencode/remote-cli](./packages/cli) | CLI wrapper | 0.0.1 |
| [@opencode/remote-client](./packages/client) | JavaScript/TypeScript client | 0.0.1 |
| [opencode_remote](./packages/client-flutter) | Flutter/Dart SDK | 0.0.1 |

### 🚀 Quick Start

#### Installation

```bash
# Clone repository
git clone https://github.com/HHRAYLAM/Opencode-remote.git
cd Opencode-remote

# Install dependencies
pnpm install
```

#### JavaScript/TypeScript Client

```typescript
import { OpenCodeClient } from '@opencode/remote-client';

const client = new OpenCodeClient({
  host: 'localhost',
  port: 4097,
});

await client.connect();
const response = await client.sendPrompt('Hello!');
await client.disconnect();
```

#### Flutter SDK

```dart
import 'package:opencode_remote/opencode_remote.dart';

final client = OpenCodeRemoteClient(OpenCodeConfig(
  host: 'localhost',
  port: 4097,
));
await client.connect();
```

### 📋 Features

- ✅ **End-to-End Encryption**: X25519 + AES-256-GCM
- ✅ **WebSocket Communication**: Real-time bidirectional
- ✅ **Cross-Platform**: TypeScript + Flutter
- ✅ **Type-Safe**: Complete type definitions
- ✅ **Test Coverage**: 315+ tests

### 🧪 Testing

```bash
pnpm test
```

### 📖 Documentation

- [Core API](./packages/core/README.md)
- [CLI Guide](./packages/cli/README.md)
- [Client API](./packages/client/README.md)
- [Flutter SDK](./packages/client-flutter/README.md)

### 📄 License

MIT License

---

<a name="中文"></a>
## 🇨🇳 中文

开源 SDK，用于远程控制 OpenCode。

### 📦 包列表

| 包名 | 描述 | 版本 |
|------|------|------|
| @opencode/remote-core | 核心加密和协议库 | 0.0.1 |
| @opencode/remote-cli | CLI 包装器 | 0.0.1 |
| @opencode/remote-client | JavaScript/TypeScript 客户端 | 0.0.1 |
| opencode_remote | Flutter/Dart SDK | 0.0.1 |

### 🚀 快速开始

#### 安装

```bash
git clone https://github.com/HHRAYLAM/Opencode-remote.git
cd Opencode-remote
pnpm install
```

#### 使用 TypeScript 客户端

```typescript
import { OpenCodeClient } from '@opencode/remote-client';

const client = new OpenCodeClient({ host: 'localhost', port: 4097 });
await client.connect();
const response = await client.sendPrompt('Hello!');
await client.disconnect();
```

#### 使用 Flutter SDK

```dart
import 'package:opencode_remote/opencode_remote.dart';

final client = OpenCodeRemoteClient(OpenCodeConfig(
  host: 'localhost',
  port: 4097,
));
await client.connect();
```

### 📋 功能特性

- ✅ **端到端加密**: X25519 + AES-256-GCM
- ✅ **WebSocket 通信**: 实时双向
- ✅ **跨平台**: TypeScript + Flutter
- ✅ **类型安全**: 完整类型定义
- ✅ **测试覆盖**: 315+ 测试

### 🧪 测试

```bash
pnpm test
```

### 📄 许可证

MIT License

---

**GitHub**: https://github.com/HHRAYLAM/Opencode-remote  
**Release**: https://github.com/HHRAYLAM/Opencode-remote/releases/tag/v0.0.1

# OpenCode Remote SDK

开源 SDK，让开发者能够实现远程控制 OpenCode。

[![npm version](https://img.shields.io/npm/v/@opencode/remote-core.svg)](https://www.npmjs.com/package/@opencode/remote-core)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## 📦 包列表

| 包名 | 描述 | 版本 |
|------|------|------|
| [@opencode/remote-core](./packages/core) | 核心加密和协议库 | 0.0.1 |
| [@opencode/remote-cli](./packages/cli) | CLI 包装器 | 0.0.1 |
| [@opencode/remote-client](./packages/client) | JavaScript/TypeScript 客户端 | 0.0.1 |
| [opencode_remote](./packages/client-flutter) | Flutter/Dart SDK | 0.0.1 |

## 🚀 快速开始

### 安装

```bash
# 克隆仓库
git clone https://github.com/opencode-remote/sdk.git
cd sdk

# 安装依赖
pnpm install
```

### 使用 JavaScript/TypeScript 客户端

```typescript
import { OpenCodeClient } from '@opencode/remote-client';

const client = new OpenCodeClient({
  host: 'localhost',
  port: 4097,
});

await client.connect();

// 发送消息
const response = await client.sendPrompt('Hello, OpenCode!');

await client.disconnect();
```

### 使用 Flutter SDK

```dart
import 'package:opencode_remote/opencode_remote.dart';

void main() async {
  final config = OpenCodeConfig(
    host: 'localhost',
    port: 4097,
  );
  
  final client = OpenCodeRemoteClient(config);
  await client.connect();
  
  // 使用客户端
  
  await client.disconnect();
}
```

## 📋 特性

- ✅ **端到端加密**: X25519 密钥交换 + AES-256-GCM 加密
- ✅ **WebSocket 通信**: 实时双向通信
- ✅ **跨平台**: 支持 Web、Node.js、Flutter
- ✅ **类型安全**: 完整的 TypeScript/Dart 类型定义
- ✅ **测试覆盖**: 278+ 单元测试

## 🧪 测试

```bash
# 运行所有测试
pnpm test

# 运行特定包测试
pnpm --filter @opencode/remote-core test
pnpm --filter @opencode/remote-client test
```

## 📖 文档

- [Core API 文档](./packages/core/README.md)
- [CLI 使用指南](./packages/cli/README.md)
- [Client API 文档](./packages/client/README.md)
- [Flutter SDK 文档](./packages/client-flutter/README.md)

## 🤝 贡献

详见 [CONTRIBUTING.md](./CONTRIBUTING.md)

## 📄 许可证

MIT License - 详见 [LICENSE](./LICENSE)

---

**OpenCode Remote SDK** - 让远程控制 OpenCode 变得简单！

# Getting Started | 快速开始

Welcome to OpenCode Remote SDK! This guide will help you get up and running quickly.

欢迎使用 OpenCode Remote SDK！本指南将帮助您快速上手。

---

## Installation | 安装

### Using npm | 使用 npm

```bash
npm install opencode-remote-sdk
```

### Using yarn | 使用 yarn

```bash
yarn add opencode-remote-sdk
```

### Using pnpm | 使用 pnpm

```bash
pnpm add opencode-remote-sdk
```

---

## Quick Start | 快速入门

### Basic Usage | 基本使用

```javascript
import { OpenCodeSDK } from 'opencode-remote-sdk';

// Initialize the SDK | 初始化 SDK
const sdk = new OpenCodeSDK({
  apiKey: 'your-api-key',
  endpoint: 'https://api.opencode.dev'
});

// Connect to remote session | 连接到远程会话
await sdk.connect();

// Execute code | 执行代码
const result = await sdk.execute('console.log("Hello, World!")');
console.log(result.output);

// Disconnect | 断开连接
await sdk.disconnect();
```

### TypeScript Usage | TypeScript 使用

```typescript
import { OpenCodeSDK, SDKConfig } from 'opencode-remote-sdk';

const config: SDKConfig = {
  apiKey: process.env.OPENCODE_API_KEY!,
  endpoint: 'https://api.opencode.dev'
};

const sdk = new OpenCodeSDK(config);
await sdk.connect();
```

---

## Configuration | 配置

| Option | 选项 | Type | 类型 | Description | 描述 |
|--------|------|------|------|-------------|------|
| `apiKey` | API 密钥 | `string` | 字符串 | Your API key for authentication | 用于身份验证的 API 密钥 |
| `endpoint` | 端点 | `string` | 字符串 | Remote server endpoint URL | 远程服务器端点 URL |
| `timeout` | 超时 | `number` | 数字 | Request timeout in milliseconds | 请求超时时间（毫秒） |

---

## Next Steps | 下一步

- Check out the [API Documentation](./api-reference.md) for detailed usage
- See [Examples](./examples.md) for more code samples
- Read [Troubleshooting](./troubleshooting.md) if you encounter issues

- 查看 [API 文档](./api-reference.md) 获取详细用法
- 查看 [示例](./examples.md) 获取更多代码示例
- 遇到问题请阅读 [故障排除](./troubleshooting.md)

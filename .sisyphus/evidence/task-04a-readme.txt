# OpenCode Remote SDK

OpenCode Remote SDK 是一个开源 SDK，让开发者能够实现远程控制 OpenCode。

OpenCode Remote SDK is an open-source SDK that enables developers to implement remote control of OpenCode.

## 项目描述 / Project Description

本 SDK 提供简单易用的 API，让开发者能够通过远程连接管理和控制 OpenCode 实例。

This SDK provides a simple and easy-to-use API that enables developers to manage and control OpenCode instances through remote connections.

## 安装指南 / Installation

```bash
# 克隆仓库 / Clone the repository
git clone https://github.com/your-org/opencode-remote-sdk.git

# 进入项目目录 / Enter project directory
cd opencode-remote-sdk

# 安装依赖 / Install dependencies
npm install
```

## 基本用法 / Basic Usage

```javascript
// 初始化 SDK / Initialize SDK
const { OpenCodeRemote } = require('opencode-remote-sdk');

const client = new OpenCodeRemote({
  host: 'localhost',
  port: 3000
});

// 连接远程 OpenCode / Connect to remote OpenCode
await client.connect();

// 执行远程操作 / Execute remote operations
await client.executeCommand('your-command');

// 断开连接 / Disconnect
await client.disconnect();
```

## 许可证 / License

MIT License

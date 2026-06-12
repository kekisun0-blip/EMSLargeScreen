# bms-figma · Cursor Agent Skill

将 [BMS Figma 设计文件](https://www.figma.com/design/PYpYS3Ojupjhksz2CkvU2i/BMS?node-id=0-1)（Business Module System · Vitamin Play 设计系统）落地为前端代码的 Cursor Skill 包。

## 安装

**项目级**（推荐，随仓库共享）：

```bash
mkdir -p .cursor/skills
cp -r skills/bms-figma .cursor/skills/bms-figma
```

**个人级**（所有项目可用）：

```bash
mkdir -p ~/.cursor/skills
cp -r skills/bms-figma ~/.cursor/skills/bms-figma
```

重启 Cursor 或新开 Agent 对话后生效。

## 文件结构

```
bms-figma/
├── SKILL.md           # 主入口（Agent 自动匹配）
├── README.md          # 本说明
├── design-tokens.md   # 颜色 / 字体 / 间距 token（已同步 Figma）
├── components.md      # 组件映射与 HTML 模板
├── figma-source.md    # Figma 文件结构、nodeId、MCP 命令
└── examples.md        # 实现示例与反模式
```

## 使用方式

在 Cursor Agent 中说：

- 「按 bms-figma skill 实现 xxx 页面」
- 「从 BMS Figma 同步 design tokens」
- 「用 BMS 规范做供应链后台表格」

## 设计源

| 字段 | 值 |
|------|-----|
| fileKey | `PYpYS3Ojupjhksz2CkvU2i` |
| Token 同步 nodeId | `5:84250`（Specifications） |
| 设计系统 | Vitamin Play (vp/) · Inter |

## 前置条件

- Figma MCP 已连接（`/add-plugin figma` 或手动配置 `https://mcp.figma.com/mcp`）
- Figma 文件已分享给 MCP 登录账号
- Full/Dev 席位可频繁调用 MCP；View 席位每月约 6 次读取

## 许可

与 EMSLargeScreen 仓库相同。

# Figma 源文件参考

## 基本信息

| 属性 | 值 |
|------|-----|
| 名称 | BMS（Business Module System） |
| 版本 | Draft V0.4 |
| fileKey | `PYpYS3Ojupjhksz2CkvU2i` |
| 链接 | https://www.figma.com/design/PYpYS3Ojupjhksz2CkvU2i/BMS |
| 默认 node | `0:1`（Page 1） |
| 设计系统 | Vitamin Play (vp/) · Decathlon Design System |
| 主字体 | Inter |

## 文件结构概览

```
Page 1 (0:1)
├── 0:8563 "0" — 主文档区
│   ├── 0:8564 "0. Cover" — 封面（Business Module System）
│   ├── 0:8584 "0. Content" — 目录 Table of content
│   │   ├── Chapter 01 - Data Entry（数据录入）
│   │   ├── Chapter 02 - Data visualization（数据可视化）
│   │   ├── Chapter 03 - Detail pages（详情类）
│   │   ├── Chapter 04 - Form（表单类）
│   │   ├── Chapter 05 - Guide（指引类）
│   │   └── Chapter 06 - Results（结果类）
│   └── … 各模块 UI 规范帧
├── 5:84250 "Specifications" — **设计 Token 规范**（nodeId 同步源）
│   ├── 5:84255 Screen — 组件属性规格
│   ├── 5:85425 "Layout and spacing"
│   │   └── 5:85427 "Spacing" — 间距规范
│   └── Font Doc Template 实例（5:88554+）— 字体规范
└── 组件库符号
    ├── Color left edging（Blue/Purple/Yellow/Green/…）
    └── Vitamin Play 组件（Product Card, Icon Button, Article Card…）
```

## 关键 nodeId 速查

| 用途 | nodeId | URL node-id |
|------|--------|-------------|
| 整页 Canvas | `0:1` | `0-1` |
| 主文档 | `0:8563` | `0-8563` |
| 目录 | `0:8584` | `0-8584` |
| **Token 规范（首选）** | `5:84250` | `5-84250` |
| 间距规范 | `5:85427` | `5-85427` |
| 字体规范 | `5:88554` | `5-88554` |

## MCP 工具速查

### 提取设计变量（推荐节点）

```
get_variable_defs({ fileKey: "PYpYS3Ojupjhksz2CkvU2i", nodeId: "5:84250" })
get_variable_defs({ fileKey: "PYpYS3Ojupjhksz2CkvU2i", nodeId: "5:88554" })
```

> 不要在 `0:1` 页面级调用 `get_variable_defs`（会报 "nothing selected"）。

### 获取页面结构

```
get_metadata({ fileKey: "PYpYS3Ojupjhksz2CkvU2i", nodeId: "0:1" })
```

### 获取帧设计上下文

```
get_design_context({
  fileKey: "PYpYS3Ojupjhksz2CkvU2i",
  nodeId: "<frame-id>",
  clientLanguages: "html,css,javascript",
  clientFrameworks: "unknown"
})
```

## 模块章节目录（Table of Content）

| 章节 | 英文名 | 中文 |
|------|--------|------|
| 01 | Data Entry | 数据录入 |
| 02 | Data visualization | 数据可视化 |
| 03 | Detail pages | 详情类 |
| 04 | Form | 表单类 |
| 05 | Guide | 指引类 |
| 06 | Results / Feedback | 结果类 |

## 同步记录

| 日期 | 操作 | 结果 |
|------|------|------|
| 2026-06-12 | 创建 skill 包 | 初版 |
| 2026-06-12 | Token 同步 | node `5:84250` / `5:88554` / `5:85427` |
| 2026-06-12 | 整理上传 GitHub | 迁至 `skills/bms-figma/` |

## 访问要求

1. Figma MCP 已连接（`whoami` 验证账号）
2. BMS 文件已分享给该账号
3. Full/Dev 席位：频繁同步；View 席位：每月约 6 次读取

## node-id URL 规则

Figma URL 中 `node-id=1-234` → MCP 参数 `nodeId: "1:234"`。

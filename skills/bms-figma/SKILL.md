---
name: bms-figma
description: >-
  Implements BMS UI from the official Figma design file (PYpYS3Ojupjhksz2CkvU2i).
  Use when building BMS pages, SaaS admin panels, dashboards, syncing design tokens,
  or when the user shares the BMS Figma link or mentions BMS design specs.
---

# BMS Figma 设计实现

将 [BMS Figma 文件](https://www.figma.com/design/PYpYS3Ojupjhksz2CkvU2i/BMS?node-id=0-1) 落地为 HTML/CSS/JS 前端代码。

## 设计源

| 字段 | 值 |
|------|-----|
| 文件名 | BMS（Business Module System · Draft V0.4） |
| fileKey | `PYpYS3Ojupjhksz2CkvU2i` |
| 设计系统 | Vitamin Play (vp/) · Decathlon |
| Token 同步 node | `5:84250`（不要用 `0:1` 调 `get_variable_defs`） |

node-id 转换：`1-234` → `1:234`

## 技术栈

- **HTML / CSS / JS** — 无框架，ES Module
- **ECharts 5** — 图表
- **GSAP** — 动画（可选）
- **Three.js** — 仅大屏/地图场景

不要引入 React/Vue/Tailwind。Figma MCP 输出的 React+Tailwind 仅作参考，必须改写。

## 主题选择

| 场景 | CSS 前缀 | 风格 |
|------|----------|------|
| BMS / SaaS 后台 | `--bms-*` | 浅色，品牌 `#3643ba`，Inter |
| EMS 能源大屏 | `--dv-*` / `--accent-*` | 深色 DataV，见项目 `styles.css` |

详见 [design-tokens.md](design-tokens.md) 映射表。

## 工作流程

1. `get_metadata` — 页面/帧结构
2. `get_variable_defs` — nodeId=`5:84250` 或 `5:88554`
3. `get_design_context` — 目标帧参考代码 + 截图
4. 提取 token → 写 CSS 变量 → HTML → JS
5. `get_screenshot` — 视觉验收

## 实现检查清单

- [ ] 间距、字号、圆角与 Figma 截图一致
- [ ] 使用 `--bms-*`（浅色 SaaS）或 `--dv-*`（深色大屏），不混用
- [ ] 状态色：Green / Yellow / Orange / Blue / Grey
- [ ] 图表用 `BMS_CHART_THEME`（design-tokens.md）
- [ ] HTTP 服务访问，非 file://

## 附加资源

- [design-tokens.md](design-tokens.md)
- [components.md](components.md)
- [figma-source.md](figma-source.md)
- [examples.md](examples.md)

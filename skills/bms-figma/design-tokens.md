# BMS 设计 Token

> 来源：Figma 文件 `PYpYS3Ojupjhksz2CkvU2i`（BMS · Business Module System · Draft V0.4）
> 设计系统：**Vitamin Play (vp/) · Decathlon Design System**
> 同步节点：`5:84250`（Specifications）、`5:88554`（Font Doc）、`5:85427`（Spacing）
> 最后同步：**2026-06-12**（Figma MCP `get_variable_defs`）

---

## 语义色 — Semantic Colors

| Figma 变量 | 值 | CSS 变量建议 | 用途 |
|------------|-----|--------------|------|
| `vp/semantic/color/container/brand` | `#3643ba` | `--bms-brand` | 品牌主色、Primary 按钮 |
| `vp/semantic/color/content/inverse` | `#ffffff` | `--bms-content-inverse` | 品牌色上的文字 |
| `Colors/Content/On-brand/On-brand Neutral` | `#ffffff` | `--bms-on-brand` | 品牌背景上的中性文字 |
| `Colors/Content/Neutral` | `#101010` | `--bms-content-neutral` | 主文字 |
| `Colors/Content/Quiet` | `#616161` | `--bms-content-quiet` | 次要文字、Footer |
| `vp/semantic/color/content/quiet` | `#616161` | `--bms-content-muted` | 辅助说明 |
| `vp/semantic/color/container/supershy` | `#f6f7f8` | `--bms-bg-subtle` | 浅灰背景 |
| `vp/semantic/color/container/neutral` | `#ffffff` | `--bms-bg-surface` | 卡片/面板白底 |
| `vp/semantic/color/border/quiet` | `#e1e0df` | `--bms-border-quiet` | 常规边框 |
| `vp/web/component/divider/color/regular/border` | `#e1e0df` | `--bms-divider` | 分割线 |
| `vp/web/component/divider/color/inverse/border` | `#ffffff40` | `--bms-divider-inverse` | 深色背景分割线 |
| `vp/web/component/product-card/color/media/container` | `#f5f4f5` | `--bms-media-bg` | 商品图占位背景 |
| `vp/web/component/article-card/color/footer/content` | `#616161` | `--bms-card-footer` | 卡片 Footer 文字 |
| `vp/web/component/icon-button/color/primary/regular/container/default` | `#3643ba` | `--bms-btn-primary` | Icon Button 主色 |
| `vp/web/component/icon-button/color/primary/regular/content` | `#ffffff` | `--bms-btn-primary-text` | Icon Button 图标色 |

### 组件语义色（Starterbox / 列表左边框）

| 名称 | 用途 |
|------|------|
| Blue | 信息 / 链接强调 |
| Purple | 品牌 / 高亮 |
| Yellow | 警告 |
| Green | 成功 |
| Orange | 注意 |
| Grey | 中性 |
| Dark grey | 禁用 / 弱强调 |
| White | 反色场景 |

---

## 字体 — Typography（Inter）

| Figma 样式 | 字体 | 字号 | 字重 | 行高 | 字距 |
|------------|------|------|------|------|------|
| `Screen L/Title XL` | Inter Semi Bold | 74px | 600 | 1.08 | -3px |
| `Screen L/Title M` | Inter Semi Bold | 32px | 600 | 1.19 | -3px |
| `Screen M/Title M` | Inter Semi Bold | 26px | 600 | 1.20 | -3px |
| `Screen S/Title M` | Inter Semi Bold | 26px | 600 | 1.23 | -3px |
| `Screen S/Subtitle M` | Inter Semi Bold | 18px | 600 | 1.20 | 0 |
| `All Screens/Subtitle M` | Inter Semi Bold | 16px | 600 | 1.50 | -1px |
| `All Screens/Body M` | Inter Medium | 16px | 500 | 1.50 | -1px |
| `All Screens/Body S` | Inter Medium | 14px | 500 | 1.43 | -1px |
| `All Screens/Caption` | Inter Regular | 12px | 400 | 1.33 | -1px |
| `Screen S/Overline` | Inter Medium | 12px | 500 | 1.20 | 0 |
| `Screen M/Overline` | Inter Medium | 12px | 500 | 1.20 | 0 |
| `Screen L/Overline` | Inter Medium | 14px | 500 | 1.20 | 0 |

### CSS 字体栈

```css
:root {
  --bms-font-family: 'Inter', -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif;
  --bms-font-mono: 'JetBrains Mono', 'DIN', 'Menlo', monospace; /* EMS 大屏数字沿用 */
}
```

---

## 间距 — Spacing

| Figma 变量 / 模式 | 值 | CSS 变量建议 |
|-------------------|-----|--------------|
| `spacing/spacing-2xs` | `4px` | `--bms-space-2xs` |
| Product Card body padding block-start | `16px` | `--bms-space-md` |
| Product Card body padding inline | `20px` | `--bms-space-lg` |
| Article Card legend padding inline (S/M/L) | `24px / 24px / 32px` | `--bms-space-xl` |
| Article Card footer padding block-start | `16px` | `--bms-space-md` |
| Article Card legend content gap | `8px` | `--bms-space-sm` |
| Score Rating gap | `4px` | `--bms-space-2xs` |
| Spacing exhibit section gap | `40px` | `--bms-space-section` |
| Element attribute gap | `4px` | `--bms-space-2xs` |
| Element name gap | `6px` | — |
| Element internal gap | `8px` | `--bms-space-sm` |

---

## 圆角 / 边框 / 尺寸

| Token | 值 |
|-------|-----|
| `vp/web/component/divider/border-width/line` | `1.5px` |
| Icon Button border-radius | `999px`（全圆） |
| Icon Button small | `32×32px`，icon `16×16` |
| Icon Button medium | `48×48px`，icon `20×20` |
| Article Card border-radius top-left | `0` |

---

## 完整 Figma 变量快照（node `5:84250`）

```json
{
  "vp/semantic/color/content/inverse": "#ffffff",
  "Colors/Content/On-brand/On-brand Neutral": "#ffffff",
  "vp/web/component/divider/border-width/line": "1.5",
  "vp/web/component/divider/color/inverse/border": "#ffffff40",
  "vp/semantic/color/container/brand": "#3643ba",
  "vp/web/component/divider/color/regular/border": "#e1e0df",
  "Colors/Content/Neutral": "#101010",
  "vp/semantic/color/container/supershy": "#f6f7f8",
  "vp/web/component/icon-button/color/primary/regular/container/default": "#3643ba",
  "vp/web/component/icon-button/color/primary/regular/content": "#ffffff",
  "vp/web/component/article-card/color/footer/content": "#616161",
  "vp/web/component/article-card/color/media-legend/content": "#ffffff"
}
```

字体类变量见上方 Typography 表（`All Screens/*`、`Screen S/M/L/*`）。

---

## EMSLargeScreen 项目映射

BMS 规范为 **浅色 Vitamin Play**；EMSLargeScreen 大屏为 **深色 DataV 风格**。实现时按语义映射，不要硬套 hex：

| BMS 语义 | BMS 值 | EMS 现有变量 | 说明 |
|----------|--------|--------------|------|
| brand | `#3643ba` | `--dv-primary` `#6366f1` | 大屏主强调保持 indigo 渐变体系 |
| content-neutral | `#101010` | `--dv-text` `#f0f4ff` | 深色主题反转为浅色字 |
| content-quiet | `#616161` | `--dv-text-muted` | 次要文字 |
| border-quiet | `#e1e0df` | `--dv-border` | 边框透明度适配深色 |
| container-supershy | `#f6f7f8` | `--dv-glass-bg` | 面板玻璃背景 |
| brand button | `#3643ba` | `--accent` / `--dv-violet` | 导航激活态 |

### 推荐 `:root` 扩展（可选写入 `css/datav-panels.css`）

```css
:root {
  /* BMS 语义 → EMS 映射 */
  --bms-brand: #3643ba;
  --bms-content-neutral: #101010;
  --bms-content-quiet: #616161;
  --bms-border-quiet: #e1e0df;
  --bms-space-sm: 8px;
  --bms-space-md: 16px;
  --bms-space-lg: 20px;
  --bms-space-xl: 24px;
  --bms-font-family: 'Inter', -apple-system, 'PingFang SC', sans-serif;
}
```

---

## ECharts 主题（BMS 品牌色）

```javascript
const BMS_CHART_THEME = {
  color: ['#3643ba', '#616161', '#101010', '#e1e0df', '#f6f7f8'],
  backgroundColor: 'transparent',
  textStyle: { color: '#616161', fontSize: 12, fontFamily: 'Inter, sans-serif' },
  axisLine: { lineStyle: { color: '#e1e0df' } },
  splitLine: { lineStyle: { color: '#f6f7f8' } }
};
```

---

## 重新同步

```
get_variable_defs({ fileKey: "PYpYS3Ojupjhksz2CkvU2i", nodeId: "5:84250" })
get_variable_defs({ fileKey: "PYpYS3Ojupjhksz2CkvU2i", nodeId: "5:88554" })
```

> View 席位每月约 6 次 MCP 读取。2026-06-12 同步已用尽当月配额。

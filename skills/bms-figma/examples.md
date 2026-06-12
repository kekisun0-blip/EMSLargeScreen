# BMS 实现示例

## 示例 1：SaaS 后台页面（浅色 · `--bms-*`）

```css
:root {
  --bms-brand: #3643ba;
  --bms-content-neutral: #101010;
  --bms-bg-page: #f6f7f8;
  --bms-bg-surface: #ffffff;
  --bms-border-quiet: #e1e0df;
}
```

```html
<button class="sc-btn sc-btn-primary">新建采购单</button>
<span class="sc-status sc-status-green">已完成</span>
```

## 示例 2：能源大屏面板（深色 · `--dv-*`）

在 `index.html` 的 `.bottom-panels` 中新增 `.dv-panel`，边框 SVG 渐变参考现有 `#stationPanel`。

## 示例 3：从 Figma 同步 token

```
get_variable_defs({ fileKey: "PYpYS3Ojupjhksz2CkvU2i", nodeId: "5:84250" })
```

将返回值写入 [design-tokens.md](design-tokens.md)，并更新项目 CSS。

## 示例 4：GSAP 入场

```javascript
import gsap from 'gsap';

gsap.fromTo('.sc-card',
  { opacity: 0, y: 16 },
  { opacity: 1, y: 0, duration: 0.45, stagger: 0.06, ease: 'power2.out' }
);
```

## 示例 5：视觉验收

1. `get_screenshot` 获取 Figma 帧
2. 浏览器截图对比间距、字号、颜色
3. 差异 > 2px 则调整 CSS

## 反模式（避免）

- ❌ 直接使用 Figma MCP 输出的 Tailwind class
- ❌ 浅色 SaaS 与深色大屏 token 混用（`--bms-*` + `--dv-*` 同页）
- ❌ 在 `0:1` 调用 `get_variable_defs`
- ❌ file:// 协议测试 ES Module

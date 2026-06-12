# BMS 组件映射

Figma 帧 → 项目 HTML/CSS 类名对照。实现新页面时复用这些模式，不要新建平行命名体系。

## 1. 顶栏 `.top-header`

```html
<header class="top-header">
  <div class="header-left">
    <div class="logo">
      <svg class="logo-icon">...</svg>
      <span class="logo-text">aimode</span>
      <span class="logo-sub">能源智能运营平台</span>
    </div>
  </div>
  <div class="header-center">
    <span class="header-time" id="headerTime">15:42:37</span>
    <span class="header-tz">(UTC+08:00)</span>
  </div>
  <div class="header-right">
    <div class="header-bell">...</div>
    <div class="header-lang">...</div>
    <div class="header-user">...</div>
  </div>
</header>
```

Figma 对应：顶部导航 Frame，高度 52px，半透明毛玻璃。

## 2. 侧边栏 `.sidebar`

```html
<aside class="sidebar">
  <nav class="sidebar-nav">
    <a class="nav-item active">
      <svg>...</svg>
      <span>概览</span>
    </a>
    <!-- 更多 nav-item -->
  </nav>
</aside>
```

激活态：`.nav-item.active` — 左边框 `--accent`、背景 `--accent-soft`、文字 `--accent-light`。

## 3. 数据面板 `.dv-panel`

标准面板结构（Figma 中每个数据卡片帧）：

```html
<div class="dv-panel" id="xxxPanel">
  <svg class="dv-panel-frame" viewBox="0 0 260 180" preserveAspectRatio="none">
    <!-- 渐变边框 path，复用 frameGrad* 定义 -->
  </svg>
  <div class="dv-panel-wrap">
    <div class="dv-panel-title">
      <span class="dv-title-dot"></span>
      面板标题
      <span class="dv-title-meta">副标题/编号</span>
    </div>
    <div class="dv-panel-body">
      <!-- 内容 -->
    </div>
  </div>
</div>
```

## 4. 指标卡 `.dv-metric-item`

```html
<div class="dv-metric-item">
  <div class="dv-metric-icon" data-icon="bolt"></div>
  <div class="dv-metric-label">当前功率</div>
  <div class="dv-metric-value">
    <span class="num">12.5</span>
    <span class="unit">MW</span>
  </div>
</div>
```

图标通过 `js/panel-icons.js` 的 `data-icon` 属性注入 SVG。

状态色：`.status-ok`（绿）、`.status-warn`（黄）、`.status-error`（红）。

## 5. 图表容器

```html
<div class="dv-chart" id="revenueChart"></div>
```

JS 初始化：

```javascript
const chart = echarts.init(document.getElementById('revenueChart'));
chart.setOption({ /* 使用 design-tokens.md 中的 BMS_CHART_THEME */ });
```

## 6. 地图区域

| Figma 帧 | 容器 ID | JS 模块 |
|----------|---------|---------|
| 全球视图 | `#globalMap` | `js/global-map-three.js` |
| 区域视图 | `#regionMap` | `js/europe-map-three.js` |
| 区域导航 | `#regionModules` | `js/region-nav.js` |

## 7. 面包屑 / 工具栏

```html
<div class="map-toolbar">
  <div class="breadcrumb">...</div>
  <button class="btn-fullscreen" id="btnFullscreen">...</button>
</div>
```

## 8. 底部面板组

```html
<div class="bottom-panels">
  <div class="dv-panel" id="stationPanel">...</div>
  <div class="dv-panel" id="revenuePanel">...</div>
  <!-- flex: 1 均分宽度，gap: 16px -->
</div>
```

## 9. 动画约定

| 场景 | 方式 | 文件 |
|------|------|------|
| 面板入场 | GSAP stagger fade + translateY | `js/panel-animations.js` |
| 数字滚动 | GSAP 或 requestAnimationFrame | 面板 JS |
| 地图交互 | Three.js + GSAP camera | `js/*-map-three.js` |
| 轮播 | GSAP timeline | `js/station-carousel.js` |

`prefers-reduced-motion: reduce` 时跳过动画。

## Figma 设计系统组件（Vitamin Play）

BMS 文件内建 Decathlon Vitamin Play 组件，实现时可参考语义，不必 1:1 引入 React 包：

| Figma 组件 | nodeId 示例 | 说明 |
|------------|-------------|------|
| Product Card | `5:85617` | 垂直 Auto-layout，Fixed 宽 |
| Icon Button | — | Primary `#3643ba`，small 32px / medium 48px |
| Article Card | — | S/M/L 三档 padding |
| Score Rating | `5:78235` | gap 4px |
| Link | `5:78057` | 独立可点击，不嵌入段落 |
| Color edging | `3:74364` | 列表左边框色：Blue/Purple/Yellow/Green… |

## Figma 帧 → EMS 项目组件映射

| Figma 帧名 | nodeId | 项目组件 | 状态 |
|------------|--------|----------|------|
| Specifications / Spacing | `5:85427` | 间距 token → `--bms-space-*` | 已同步 |
| Specifications / Screen | `5:84255` | 组件属性规范 | 已同步 |
| Font Doc Template | `5:88554` | Inter 字体 scale | 已同步 |
| Dashboard 相关帧 | 见 metadata | `.top-header` / `.dv-panel` | 语义映射 |

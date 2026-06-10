# 智慧能源物联平台 · 全球大屏

Three.js 卫星地球 + 粒子热图 + 飞线 + ECharts 数据看板，Demo2 风格 UI。

## 在线预览

本地启动后访问根路径即可：

```bash
python3 -m http.server 8765
```

浏览器打开 [http://localhost:8765/](http://localhost:8765/)

> 需通过 HTTP 服务访问（不能直接双击打开 HTML），否则 ES 模块与瓦片加载会失败。

## 项目结构

```
.
├── index.html              # 大屏入口
├── css/
│   ├── globe.css           # 基础样式
│   └── globe-datav.css     # Demo2 看板样式
├── js/
│   ├── globe.js            # 页面逻辑、图表、初始化
│   ├── globe-three.js      # Three.js 地球、粒子、飞线
│   ├── globe-satellite.js  # ESRI 卫星瓦片纹理
│   └── globe-charts-datav.js # ECharts 图表
├── assets/
│   └── demo2/              # 底座纹理等静态资源
├── third-party/
│   ├── three/              # Three.js
│   ├── gsap/               # 动画库
│   └── data/               # 国家边界 TopoJSON
├── favicon.svg
└── README.md
```

## 技术栈

- **Three.js** — 3D 地球（卫星贴图、粒子层、飞线、大气、底座）
- **GSAP** — 入场与循环动画
- **ECharts** — 两侧数据图表
- **ESRI 瓦片** — 在线卫星底图（需网络）

## 参考来源

- UI 风格参考 [sc-datav Demo2](https://github.com/knight-L/sc-datav)
- 卫星瓦片逻辑参考 [sat-hunter](https://github.com/knight-L/sat-hunter)
- 国家边界 [world-atlas@2](https://www.npmjs.com/package/world-atlas)

## 部署 GitHub Pages

1. 推送仓库到 GitHub
2. Settings → Pages → Source 选 `main` 分支，目录 `/ (root)`
3. 访问 `https://<username>.github.io/<repo>/`

瓦片与 CDN 资源需可访问外网。

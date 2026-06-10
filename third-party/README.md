# 第三方依赖（运行时）

本目录仅保留大屏运行所需的 vendored 文件，不包含完整上游仓库。

| 目录/文件 | 说明 |
|-----------|------|
| `three/` | Three.js ES Module |
| `gsap/` | GSAP 动画库 |
| `data/countries-110m.json` | [world-atlas@2](https://www.npmjs.com/package/world-atlas) 国家边界 TopoJSON |

## 设计参考（未包含在仓库中）

- [knight-L/sc-datav](https://github.com/knight-L/sc-datav) — Demo2 大屏 UI 参考
- [knight-L/sat-hunter](https://github.com/knight-L/sat-hunter) — 卫星瓦片下载思路（已实现在 `js/globe-satellite.js`）

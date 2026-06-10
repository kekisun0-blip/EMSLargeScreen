// 卫星底图纹理 — 逻辑源自 third-party/sat-hunter (Leaflet 瓦片下载器)
// https://github.com/knight-L/sat-hunter

export const SAT_TILE_SOURCES = {
    esri_firefly: {
        name: 'ESRI 萤火虫影像',
        url: 'https://fly.maptiles.arcgis.com/arcgis/rest/services/World_Imagery_Firefly/MapServer/tile/{z}/{y}/{x}',
    },
    esri_imagery: {
        name: 'ESRI 卫星影像',
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    },
    esri_dark_gray: {
        name: 'ESRI 暗色底图',
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    },
    gaode_satellite: {
        name: '高德卫星',
        url: 'https://webst0{s}.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}',
        subdomains: ['1', '2', '3', '4'],
    },
};

const TILE_SIZE = 256;

function buildTileUrl(template, z, x, y, subdomain) {
    let url = template
        .replace(/\{z\}/g, String(z))
        .replace(/\{x\}/g, String(x))
        .replace(/\{y\}/g, String(y));
    if (subdomain !== undefined) {
        url = url.replace(/\{s\}/g, String(subdomain));
    }
    return url;
}

function loadTileImage(url) {
    return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = url;
    });
}

async function loadTileWithFallback(cfg, z, x, y) {
    const subs = cfg.subdomains || [null];
    for (const s of subs) {
        const url = buildTileUrl(cfg.url, z, x, y, s);
        const img = await loadTileImage(url);
        if (img) return img;
    }
    return null;
}

/** 拼接 Web Mercator 瓦片（sat-hunter 同款逻辑） */
async function stitchMercatorCanvas(cfg, zoom, onProgress) {
    const n = Math.pow(2, zoom);
    const size = TILE_SIZE * n;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#020818';
    ctx.fillRect(0, 0, size, size);
    // 1:1 贴图拼接时不做平滑，避免边缘发糊
    ctx.imageSmoothingEnabled = false;

    const jobs = [];
    for (let x = 0; x < n; x++) {
        for (let y = 0; y < n; y++) {
            jobs.push({ x, y });
        }
    }

    const batchSize = zoom >= 5 ? 24 : zoom >= 4 ? 16 : 10;
    let loaded = 0;
    for (let i = 0; i < jobs.length; i += batchSize) {
        const batch = jobs.slice(i, i + batchSize);
        const imgs = await Promise.all(batch.map((j) => loadTileWithFallback(cfg, zoom, j.x, j.y)));
        batch.forEach((j, idx) => {
            const img = imgs[idx];
            if (img) ctx.drawImage(img, j.x * TILE_SIZE, j.y * TILE_SIZE);
            loaded++;
        });
        if (onProgress) onProgress(loaded / jobs.length);
    }

    return canvas;
}

function mercatorVFromLat(lat) {
    const siny = Math.sin((lat * Math.PI) / 180);
    const clamped = Math.min(Math.max(siny, -0.9999), 0.9999);
    return 0.5 - Math.log((1 + clamped) / (1 - clamped)) / (4 * Math.PI);
}

function sampleBilinear(data, w, h, u, v) {
    const x = Math.max(0, Math.min(w - 1, u * (w - 1)));
    const y = Math.max(0, Math.min(h - 1, v * (h - 1)));
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const x1 = Math.min(x0 + 1, w - 1);
    const y1 = Math.min(y0 + 1, h - 1);
    const fx = x - x0;
    const fy = y - y0;
    const idx = (xi, yi) => (yi * w + xi) * 4;
    const out = [0, 0, 0, 255];
    for (let c = 0; c < 4; c++) {
        out[c] =
            data[idx(x0, y0) + c] * (1 - fx) * (1 - fy) +
            data[idx(x1, y0) + c] * fx * (1 - fy) +
            data[idx(x0, y1) + c] * (1 - fx) * fy +
            data[idx(x1, y1) + c] * fx * fy;
    }
    return out;
}

/** Mercator 全景 → 等距圆柱（适配 Three.js Sphere UV） */
function mercatorToEquirectangular(mercCanvas, outW = 2048, outH = 1024) {
    const srcCtx = mercCanvas.getContext('2d', { willReadFrequently: true });
    const srcW = mercCanvas.width;
    const srcH = mercCanvas.height;
    const src = srcCtx.getImageData(0, 0, srcW, srcH).data;

    const outCanvas = document.createElement('canvas');
    outCanvas.width = outW;
    outCanvas.height = outH;
    const outCtx = outCanvas.getContext('2d');
    const outImg = outCtx.createImageData(outW, outH);
    const out = outImg.data;

    for (let j = 0; j < outH; j++) {
        const lat = 90 - (j / (outH - 1)) * 180;
        const vMerc = mercatorVFromLat(lat);
        for (let i = 0; i < outW; i++) {
            const lon = (i / (outW - 1)) * 360 - 180;
            const uMerc = (lon + 180) / 360;
            const px = Math.floor((j * outW + i) * 4);
            const s = sampleBilinear(src, srcW, srcH, uMerc, vMerc);
            out[px] = s[0];
            out[px + 1] = s[1];
            out[px + 2] = s[2];
            out[px + 3] = 255;
        }
    }
    outCtx.putImageData(outImg, 0, 0);
    return outCanvas;
}

/**
 * 加载全球卫星纹理
 * @param {object} options
 * @param {keyof SAT_TILE_SOURCES} options.source - 底图源
 * @param {number} options.zoom - 瓦片级别 1~5
 * @param {number} options.width - 输出宽（0 = 与瓦片原生宽一致，避免放大模糊）
 * @param {number} options.height - 输出高（0 = 宽的一半）
 * @param {(p: number) => void} options.onProgress - 0~1
 */
export async function loadWorldSatelliteTexture(options = {}) {
    const {
        source = 'esri_firefly',
        zoom = 2,
        width = 2048,
        height = 1024,
        onProgress,
    } = options;

    const cfg = SAT_TILE_SOURCES[source] || SAT_TILE_SOURCES.esri_firefly;
    const z = Math.max(1, Math.min(5, zoom));

    if (onProgress) onProgress(0.05);

    let mercCanvas = await stitchMercatorCanvas(cfg, z, (p) => {
        if (onProgress) onProgress(0.05 + p * 0.55);
    });

    if (onProgress) onProgress(0.65);

    const nativeW = mercCanvas.width;
    const nativeH = mercCanvas.width / 2;
    const outW = width > 0 ? width : nativeW;
    const outH = height > 0 ? height : nativeH;
    const eqCanvas = mercatorToEquirectangular(mercCanvas, outW, outH);
    mercCanvas = null;

    if (onProgress) onProgress(1);

    return {
        canvas: eqCanvas,
        source: cfg.name,
        zoom: z,
        width: outW,
        height: outH,
    };
}

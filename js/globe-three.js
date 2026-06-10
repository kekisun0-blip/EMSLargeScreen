// ========================
// Three.js 卫星地球 (sat-hunter 瓦片) + 粒子热图 + 飞线 + GSAP
// ========================
import * as THREE from 'three';
import { loadWorldSatelliteTexture } from './globe-satellite.js';

const DEG2RAD = Math.PI / 180;

function f32(arr, itemSize) {
    return new THREE.BufferAttribute(new Float32Array(arr), itemSize);
}

function getGsap() {
    return typeof window !== 'undefined' ? window.gsap : null;
}

function lngLatToVec3(lng, lat, radius) {
    const phi = (90 - lat) * DEG2RAD;
    const theta = (lng + 180) * DEG2RAD;
    return new THREE.Vector3(
        -radius * Math.sin(phi) * Math.cos(theta),
        radius * Math.cos(phi),
        radius * Math.sin(phi) * Math.sin(theta)
    );
}

function buildLandMaskCanvas(geojson, width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#fff';

    if (!geojson || !geojson.features) return canvas;

    geojson.features.forEach((f) => {
        const geom = f.geometry;
        if (!geom) return;
        const polys = geom.type === 'Polygon' ? [geom.coordinates]
            : geom.type === 'MultiPolygon' ? geom.coordinates : [];
        polys.forEach((poly) => {
            ctx.beginPath();
            poly[0].forEach((c, i) => {
                const x = (c[0] + 180) / 360 * width;
                const y = (90 - c[1]) / 180 * height;
                i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
            });
            ctx.closePath();
            ctx.fill();
        });
    });
    return canvas;
}

function sampleLandMask(imageData, width, height, lng, lat) {
    const x = Math.floor((lng + 180) / 360 * width);
    const y = Math.floor((90 - lat) / 180 * height);
    const idx = (Math.max(0, Math.min(height - 1, y)) * width + Math.max(0, Math.min(width - 1, x))) * 4;
    return imageData[idx] > 128;
}

function heatIntensityAt(lng, lat, heatSpots) {
    let intensity = 0;
    heatSpots.forEach((spot) => {
        const dLng = (lng - spot.lng) * Math.cos(lat * DEG2RAD);
        const dLat = lat - spot.lat;
        const dist = Math.sqrt(dLng * dLng + dLat * dLat);
        const t = Math.max(0, 1 - dist / spot.radius);
        intensity = Math.max(intensity, t * t * spot.strength);
    });
    return intensity;
}

function createParticleGlobe(geojson, heatSpots) {
    const hasLand = geojson && geojson.features && geojson.features.length > 0;
    const maskCanvas = hasLand ? buildLandMaskCanvas(geojson, 1024, 512) : null;
    const maskData = maskCanvas
        ? maskCanvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, maskCanvas.width, maskCanvas.height).data
        : null;
    const maskW = maskCanvas ? maskCanvas.width : 0;
    const maskH = maskCanvas ? maskCanvas.height : 0;
    const positions = [];
    const colors = [];
    const sizes = [];
    const heatValues = [];
    const targetCount = 10000;
    let attempts = 0;
    const maxAttempts = targetCount * 8;

    while (positions.length / 3 < targetCount && attempts < maxAttempts) {
        attempts++;
        const lng = Math.random() * 360 - 180;
        const lat = Math.random() * 140 - 70;
        const onLand = !hasLand || sampleLandMask(maskData, maskW, maskH, lng, lat);
        if (!onLand && Math.random() > 0.12) continue;

        const heat = heatIntensityAt(lng, lat, heatSpots);
        const densityBoost = heat > 0.05 ? 6 : onLand ? 1.35 : 0.45;
        if (Math.random() > densityBoost / 2.6) continue;

        const r = 100 + (Math.random() - 0.5) * 1.2;
        const v = lngLatToVec3(lng, lat, r);
        positions.push(v.x, v.y, v.z);

        const cyan = new THREE.Color(0x00d4ff);
        const lightBlue = new THREE.Color(0x66ccff);
        const deepBlue = new THREE.Color(0x2266dd);
        const hotOrange = new THREE.Color(0xffaa33);
        let c = deepBlue.clone().lerp(cyan, 0.35 + Math.random() * 0.45);
        c.lerp(lightBlue, Math.random() * 0.35);
        if (heat > 0.08) c.lerp(hotOrange, Math.min(0.65, heat * 0.85));
        colors.push(c.r, c.g, c.b);
        sizes.push(
            heat > 0.1 ? 2.4 + heat * 3.2
                : onLand ? 1.0 + Math.random() * 1.4
                    : 0.6 + Math.random() * 0.6,
        );
        heatValues.push(heat);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', f32(positions, 3));
    geo.setAttribute('color', f32(colors, 3));
    geo.setAttribute('size', f32(sizes, 1));
    geo.setAttribute('heat', f32(heatValues, 1));

    const mat = new THREE.ShaderMaterial({
        uniforms: {
            uTime: { value: 0 },
            uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
            uGlobalAlpha: { value: 1 },
        },
        vertexShader: `
            attribute float size;
            attribute float heat;
            varying vec3 vColor;
            varying float vHeat;
            varying float vTwinkle;
            uniform float uTime;
            uniform float uPixelRatio;
            void main() {
                vColor = color;
                vHeat = heat;
                vTwinkle = sin(uTime * 2.5 + position.x * 0.05 + position.y * 0.03) * 0.5 + 0.5;
                vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                float pulse = 1.0 + heat * 0.6 * sin(uTime * 3.0);
                gl_PointSize = size * pulse * uPixelRatio * (280.0 / -mvPosition.z);
                gl_Position = projectionMatrix * mvPosition;
            }
        `,
        fragmentShader: `
            uniform float uGlobalAlpha;
            varying vec3 vColor;
            varying float vHeat;
            varying float vTwinkle;
            void main() {
                vec2 uv = gl_PointCoord - vec2(0.5);
                float d = length(uv);
                if (d > 0.5) discard;
                float glow = smoothstep(0.5, 0.0, d);
                float core = smoothstep(0.12, 0.0, d);
                vec3 col = vColor * (0.65 + vTwinkle * 0.55);
                col += vec3(1.0, 0.65, 0.15) * vHeat * glow * 1.8;
                col += vec3(0.35, 0.92, 1.0) * glow * 0.45;
                float alpha = (glow * (0.42 + vHeat * 0.58) + core * 0.5) * uGlobalAlpha;
                gl_FragColor = vec4(col, alpha);
            }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexColors: true,
    });

    return new THREE.Points(geo, mat);
}

function createEquatorFlowBands(radius) {
    const group = new THREE.Group();
    group.userData.isEquatorFlow = true;
    const latBands = [0, 14, -14, 28, -28];

    latBands.forEach((lat, bi) => {
        const pts = [];
        for (let lng = 0; lng <= 360; lng += 2) {
            pts.push(lngLatToVec3(lng > 180 ? lng - 360 : lng, lat, radius + 0.35 + bi * 0.08));
        }
        const curve = new THREE.CatmullRomCurve3(pts, true);
        const isMain = bi === 0;
        const tubeGeo = new THREE.TubeGeometry(curve, 280, isMain ? 0.42 : 0.14, 8, true);
        const tubeMat = createFlyFlowMaterial({
            color: isMain ? 0x88eeff : 0x44aaff,
            glow: 0x1155cc,
            opacity: isMain ? 0.52 : 0.22,
            speed: 1.15 + bi * 0.08,
            phase: bi * 0.7,
        });
        const tube = new THREE.Mesh(tubeGeo, tubeMat);
        tube.userData.isFlyLineFlow = true;
        tube.userData.flowBaseOpacity = isMain ? 0.52 : 0.22;
        group.add(tube);
    });

    return group;
}

function createWireframeShell(radius) {
    const geo = new THREE.SphereGeometry(radius + 0.2, 48, 32);
    const mat = new THREE.MeshBasicMaterial({
        color: 0x2266aa,
        wireframe: true,
        transparent: true,
        opacity: 0.06,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData.isWireShell = true;
    return mesh;
}

const _labelEarthCenter = new THREE.Vector3();
const _labelNormal = new THREE.Vector3();
const _labelToCam = new THREE.Vector3();
const _labelProj = new THREE.Vector3();

/** 飞线辐射国家：与 createFlyLines 的 hubs 一一对应，null 表示跳过重复项 */
const RADIATE_COUNTRY_META = [
    { name: '德国', isCore: true },
    { name: '中国' },
    { name: '日本' },
    { name: '印度' },
    { name: '美国' },
    null,
    { name: '巴西' },
    { name: '俄罗斯' },
    { name: '阿联酋' },
    { name: '澳大利亚' },
    { name: '南非' },
    { name: '英国' },
    { name: '法国' },
    { name: '新加坡' },
    { name: '韩国' },
];

function buildRadiateLabels(hubs) {
    const labels = [];
    hubs.forEach(([lng, lat], i) => {
        const meta = RADIATE_COUNTRY_META[i];
        if (!meta) return;
        labels.push({ name: meta.name, lng, lat, isCore: !!meta.isCore });
    });
    return labels;
}

function createCountryLabelOverlay(container, radius, hubs) {
    const overlayRoot = container;
    const labels = buildRadiateLabels(hubs);
    const layer = document.createElement('div');
    layer.className = 'globe-country-labels';
    layer.setAttribute('aria-hidden', 'true');

    const markers = labels.map(({ name, lng, lat, isCore }) => {
        const card = document.createElement('div');
        card.className = 'globe-country-card' + (isCore ? ' is-core' : '');
        const text = document.createElement('span');
        text.className = 'globe-country-card__text';
        text.textContent = name;
        card.appendChild(text);
        layer.appendChild(card);
        return {
            el: card,
            lng,
            lat,
            radius: radius + 2.4,
            baseOpacity: isCore ? 1 : 0.94,
        };
    });

    overlayRoot.appendChild(layer);
    return { layerEl: layer, markers, labelFade: { v: 0 } };
}

function updateCountryLabelOverlay(overlay, globeGroup, camera, width, height) {
    if (!overlay?.markers?.length || width <= 0 || height <= 0) return;
    const fade = overlay.labelFade?.v ?? 1;
    globeGroup.getWorldPosition(_labelEarthCenter);

    overlay.markers.forEach((marker) => {
        _labelProj.copy(lngLatToVec3(marker.lng, marker.lat, marker.radius));
        _labelProj.applyMatrix4(globeGroup.matrixWorld);

        _labelNormal.copy(_labelProj).sub(_labelEarthCenter).normalize();
        _labelToCam.copy(camera.position).sub(_labelProj).normalize();
        const facing = _labelNormal.dot(_labelToCam);

        _labelProj.project(camera);
        const inFront = _labelProj.z < 1 && facing > 0.14;
        if (!inFront || fade <= 0.01) {
            marker.el.style.opacity = '0';
            marker.el.style.visibility = 'hidden';
            return;
        }

        const x = (_labelProj.x * 0.5 + 0.5) * width;
        const y = (-_labelProj.y * 0.5 + 0.5) * height;
        marker.el.style.left = `${x}px`;
        marker.el.style.top = `${y}px`;
        marker.el.style.visibility = 'visible';
        const target = marker.baseOpacity * fade * Math.min(1, (facing - 0.12) * 3.5);
        const cur = parseFloat(marker.el.style.opacity) || 0;
        marker.el.style.opacity = String(cur + (target - cur) * 0.2);
    });
}

function createArcCurve(start, end, radius, height) {
    const s = lngLatToVec3(start[0], start[1], radius);
    const e = lngLatToVec3(end[0], end[1], radius);
    const mid = s.clone().add(e).normalize().multiplyScalar(radius * height);
    return new THREE.QuadraticBezierCurve3(s, mid, e);
}

function createFlyFlowMaterial({ color = 0x99eeff, glow = 0x3388ff, opacity = 0.45, speed = 1.0, phase = 0 } = {}) {
    return new THREE.ShaderMaterial({
        uniforms: {
            uTime: { value: 0 },
            uColor: { value: new THREE.Color(color) },
            uGlow: { value: new THREE.Color(glow) },
            uOpacity: { value: opacity },
            uSpeed: { value: speed },
            uPhase: { value: phase },
        },
        vertexShader: `
            varying vec2 vUv;
            void main() {
                vUv = uv;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `,
        fragmentShader: `
            uniform float uTime;
            uniform vec3 uColor;
            uniform vec3 uGlow;
            uniform float uOpacity;
            uniform float uSpeed;
            uniform float uPhase;
            varying vec2 vUv;
            void main() {
                float along = vUv.x;
                float edge = smoothstep(0.6, 0.12, abs(vUv.y - 0.5) * 2.0);
                float ends = smoothstep(0.0, 0.06, along) * smoothstep(1.0, 0.94, along);
                float wave = sin(along * 14.0 - uTime * 2.8 + uPhase) * 0.5 + 0.5;
                float f1 = fract(along - uTime * uSpeed * 0.38 + uPhase);
                float pulse1 = pow(max(0.0, 1.0 - abs(f1 - 0.12) * 5.0), 2.0);
                float f2 = fract(along - uTime * uSpeed * 0.62 + uPhase * 1.3 + 0.4);
                float pulse2 = pow(max(0.0, 1.0 - abs(f2 - 0.08) * 6.0), 2.5);
                float base = 0.18 + wave * 0.14;
                float bright = base + pulse1 * 0.7 + pulse2 * 0.45;
                vec3 col = mix(uGlow, uColor, clamp(bright * 1.2, 0.0, 1.0)) * (0.6 + bright * 0.8);
                gl_FragColor = vec4(col, bright * uOpacity * edge * ends);
            }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
    });
}

function createFlyComet(curve, { color = 0xccffff, speed = 0.22, phase = 0, trailLen = 16 } = {}) {
    const count = trailLen;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const alphas = new Float32Array(count);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));

    const mat = new THREE.ShaderMaterial({
        uniforms: {
            uTime: { value: 0 },
            uColor: { value: new THREE.Color(color) },
        },
        vertexShader: `
            attribute float aSize;
            attribute float aAlpha;
            uniform float uTime;
            varying float vAlpha;
            void main() {
                vAlpha = aAlpha;
                float twinkle = 0.9 + sin(uTime * 10.0 + position.x * 0.2) * 0.1;
                gl_PointSize = aSize * twinkle;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `,
        fragmentShader: `
            uniform vec3 uColor;
            varying float vAlpha;
            void main() {
                vec2 p = gl_PointCoord - vec2(0.5);
                float d = length(p);
                if (d > 0.5) discard;
                float core = smoothstep(0.15, 0.0, d);
                float halo = smoothstep(0.5, 0.0, d);
                vec3 col = uColor * (core * 1.8 + halo * 0.5);
                gl_FragColor = vec4(col, (core * 0.95 + halo * 0.35) * vAlpha);
            }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
    });

    const mesh = new THREE.Points(geo, mat);
    mesh.userData.isFlyComet = true;
    mesh.userData.cometState = { curve, speed, phase, t: phase, count, trailStep: 0.022 };
    return mesh;
}

function updateFlyComets(flyLineGroup, t, delta) {
    flyLineGroup.traverse((obj) => {
        if (!obj.userData.isFlyComet) return;
        const st = obj.userData.cometState;
        st.t = (st.t + delta * st.speed) % 1;
        const head = st.t;
        const pos = obj.geometry.attributes.position.array;
        const sizes = obj.geometry.attributes.aSize.array;
        const alphas = obj.geometry.attributes.aAlpha.array;
        for (let i = 0; i < st.count; i++) {
            const u = head - i * st.trailStep;
            if (u < 0) {
                sizes[i] = 0;
                alphas[i] = 0;
                continue;
            }
            const pt = st.curve.getPoint(u);
            const idx = i * 3;
            pos[idx] = pt.x;
            pos[idx + 1] = pt.y;
            pos[idx + 2] = pt.z;
            const fade = 1 - i / st.count;
            sizes[i] = (i === 0 ? 11 : 4 + fade * 5) * fade;
            alphas[i] = fade * fade * (i === 0 ? 1 : 0.75);
        }
        obj.geometry.attributes.position.needsUpdate = true;
        obj.geometry.attributes.aSize.needsUpdate = true;
        obj.geometry.attributes.aAlpha.needsUpdate = true;
        if (obj.material.uniforms?.uTime) obj.material.uniforms.uTime.value = t;
    });
}

function createFlyLines(hubs, radius) {
    const group = new THREE.Group();
    group.userData.hasFlyComets = true;
    const center = hubs[0];

    for (let i = 1; i < hubs.length; i++) {
        const curve = createArcCurve(center, hubs[i], radius, 1.48);
        const phase = i * 0.41;

        const glowGeo = new THREE.TubeGeometry(curve, 128, 0.26, 8, false);
        const glowMat = createFlyFlowMaterial({
            color: 0x66ccff,
            glow: 0x2266dd,
            opacity: 0.32,
            speed: 0.85 + (i % 4) * 0.12,
            phase,
        });
        const glowLine = new THREE.Mesh(glowGeo, glowMat);
        glowLine.userData.isFlyLineFlow = true;
        glowLine.userData.flowBaseOpacity = 0.32;
        group.add(glowLine);

        const coreGeo = new THREE.TubeGeometry(curve, 128, 0.07, 6, false);
        const coreMat = createFlyFlowMaterial({
            color: 0xddffff,
            glow: 0x88eeff,
            opacity: 0.75,
            speed: 1.1 + (i % 3) * 0.15,
            phase: phase + 0.6,
        });
        const coreLine = new THREE.Mesh(coreGeo, coreMat);
        coreLine.userData.isFlyLineFlow = true;
        coreLine.userData.flowBaseOpacity = 0.75;
        group.add(coreLine);

        const cometCount = i % 3 === 0 ? 3 : 2;
        for (let c = 0; c < cometCount; c++) {
            group.add(createFlyComet(curve, {
                color: c === 0 ? 0xeeffff : 0x88ddff,
                speed: 0.18 + c * 0.06 + (i % 5) * 0.02,
                phase: c / cometCount + i * 0.17,
                trailLen: c === 0 ? 18 : 12,
            }));
        }
    }
    return group;
}

function createHeatRings(lng, lat, radius) {
    const group = new THREE.Group();
    const center = lngLatToVec3(lng, lat, radius);
    const normal = center.clone().normalize();

    for (let i = 0; i < 4; i++) {
        const ringR = 4 + i * 3.5;
        const geo = new THREE.RingGeometry(ringR - 0.15, ringR, 64);
        const mat = new THREE.MeshBasicMaterial({
            color: i === 0 ? 0xffcc44 : 0xff9933,
            transparent: true,
            opacity: 0.55 - i * 0.1,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
        });
        const ring = new THREE.Mesh(geo, mat);
        ring.userData = { isHeatRing: true, baseOpacity: 0.55 - i * 0.1, index: i };

        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
        ring.quaternion.copy(q);
        ring.position.copy(center);
        group.add(ring);
    }

    const coreGeo = new THREE.SphereGeometry(2.5, 16, 16);
    const coreMat = new THREE.MeshBasicMaterial({
        color: 0xffdd66,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
    });
    const core = new THREE.Mesh(coreGeo, coreMat);
    core.position.copy(center);
    core.userData.isHeatCore = true;
    group.add(core);

    return group;
}

function createAtmosphereLayer(radius, scale, opacityMul, power) {
    const geo = new THREE.SphereGeometry(radius * scale, 72, 72);
    const uniforms = { uTime: { value: 0 }, uOpacity: { value: 0 }, uPower: { value: power } };
    const mat = new THREE.ShaderMaterial({
        uniforms,
        vertexShader: `
            varying vec3 vNormal;
            void main() {
                vNormal = normalize(normalMatrix * normal);
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `,
        fragmentShader: `
            uniform float uOpacity;
            uniform float uTime;
            uniform float uPower;
            varying vec3 vNormal;
            void main() {
                float facing = dot(vNormal, vec3(0.0, 0.0, 1.0));
                float intensity = pow(clamp(0.82 - abs(facing), 0.0, 1.0), uPower);
                vec3 deep = vec3(0.04, 0.18, 0.75);
                vec3 glow = vec3(0.25, 0.62, 1.0);
                vec3 dream = vec3(0.45, 0.78, 1.0);
                vec3 col = mix(deep, glow, intensity);
                col = mix(col, dream, intensity * intensity);
                col += dream * sin(uTime * 0.7 + intensity * 6.0) * 0.06 * intensity;
                gl_FragColor = vec4(col, intensity * uOpacity * ${opacityMul.toFixed(2)});
            }
        `,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData.atmosphereUniforms = uniforms;
    return mesh;
}

function createAtmosphere(radius) {
    const group = new THREE.Group();
    group.add(createAtmosphereLayer(radius, 1.06, 0.72, 2.2));
    group.add(createAtmosphereLayer(radius, 1.12, 0.48, 1.5));
    group.add(createAtmosphereLayer(radius, 1.2, 0.28, 1.1));
    group.userData.atmosphereUniforms = group.children[0].userData.atmosphereUniforms;
    group.userData.atmosphereLayers = group.children.map((c) => c.userData.atmosphereUniforms);
    return group;
}

function createGlowRingTexture() {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const cx = size / 2;
    const cy = size / 2;

    for (let i = 0; i < 10; i++) {
        const r = (size * 0.12) + i * (size * 0.038);
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(143, 194, 255, ${0.22 - i * 0.016})`;
        ctx.lineWidth = 1.5 + (i % 2);
        ctx.stroke();
    }

    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.48);
    grad.addColorStop(0, 'rgba(48, 97, 219, 0.55)');
    grad.addColorStop(0.35, 'rgba(48, 97, 219, 0.18)');
    grad.addColorStop(0.7, 'rgba(48, 97, 219, 0.04)');
    grad.addColorStop(1, 'rgba(48, 97, 219, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
}

function createBeamLightMaterial(opacity = 0.6) {
    return new THREE.ShaderMaterial({
        uniforms: {
            uColor: { value: new THREE.Color(0x8fc2ff) },
            uOpacity: { value: opacity },
        },
        vertexShader: `
            varying vec2 vUv;
            void main() {
                vUv = uv;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `,
        fragmentShader: `
            uniform vec3 uColor;
            uniform float uOpacity;
            varying vec2 vUv;
            void main() {
                float strength = 1.0 - abs(vUv.x - 0.5) * 2.0;
                strength = pow(strength, 2.0);
                float verticalFade = sin(vUv.y * 3.14159);
                verticalFade = pow(verticalFade, 0.5);
                float brightness = strength * verticalFade * 0.9;
                vec3 finalColor = uColor * brightness * 2.0;
                gl_FragColor = vec4(finalColor, brightness * uOpacity);
            }
        `,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
    });
}

/** Demo2 BeamLight — 上升镭射光流 */
function createBeamLights() {
    const group = new THREE.Group();
    const range = 190;
    const count = 22;

    for (let k = 0; k < count; k++) {
        const speed = 18 + Math.random() * 22;
        const resetHeight = 60 + Math.random() * 90;
        const mat = createBeamLightMaterial(0.45 + Math.random() * 0.25);
        const mesh = new THREE.Mesh(
            new THREE.CylinderGeometry(0.18, 0.18, 1, 6, 1, true),
            mat,
        );
        mesh.position.set(
            (Math.random() - 0.5) * range,
            -98 + Math.random() * 35,
            (Math.random() - 0.5) * range,
        );
        mesh.scale.set(1, 2.5 + Math.random() * 5.5, 1);
        mesh.userData = {
            isBeamLight: true,
            speed,
            resetHeight,
            range,
            baseY: -98 - Math.random() * 25,
        };
        group.add(mesh);
    }
    return group;
}

/** Demo2 Mirror — 深色镜面反射地板 */
function createMirrorFloor() {
    const uniforms = {
        uTime: { value: 0 },
        uOpacity: { value: 1 },
        uBaseColor: { value: new THREE.Color(0x011024) },
        uHighlight: { value: new THREE.Color(0x3061db) },
    };
    const mat = new THREE.ShaderMaterial({
        uniforms,
        vertexShader: `
            varying vec2 vUv;
            void main() {
                vUv = uv;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `,
        fragmentShader: `
            uniform float uTime;
            uniform float uOpacity;
            uniform vec3 uBaseColor;
            uniform vec3 uHighlight;
            varying vec2 vUv;
            void main() {
                vec2 c = vUv - 0.5;
                float dist = length(c) * 2.0;
                float radial = 1.0 - smoothstep(0.25, 1.0, dist);
                float pulse = sin(uTime * 0.6) * 0.04 + 0.96;
                vec3 col = uBaseColor;
                col += uHighlight * radial * 0.18 * pulse;
                col += vec3(0.55, 0.78, 1.0) * pow(radial, 2.0) * 0.06;
                float alpha = mix(0.55, 0.88, radial) * uOpacity;
                gl_FragColor = vec4(col, alpha);
            }
        `,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: true,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(520, 520), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = -104;
    mesh.userData = { isMirrorFloor: true, mirrorUniforms: uniforms };
    mesh.renderOrder = -10;
    return mesh;
}

function applyQuan1Texture(material) {
    const fallback = createGlowRingTexture();
    material.map = fallback;
    const loader = new THREE.TextureLoader();
    loader.load(
        'assets/demo2/quan1.png',
        (tex) => {
            if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
            tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
            material.map = tex;
            material.needsUpdate = true;
        },
        undefined,
        () => {
            material.map = fallback;
            material.needsUpdate = true;
        },
    );
}

function createBasePlatform() {
    const group = new THREE.Group();
    group.position.y = -102;

    const innerMat = new THREE.MeshBasicMaterial({
        color: 0x8fc2ff,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
    });
    applyQuan1Texture(innerMat);

    const inner = new THREE.Mesh(new THREE.PlaneGeometry(250, 250), innerMat);
    inner.rotation.x = -Math.PI / 2;
    inner.userData = { isGlowDisk: true, rotSpeed: 0.2 };
    inner.scale.set(0.01, 0.01, 0.01);
    group.add(inner);

    const outerMat = new THREE.MeshBasicMaterial({
        map: createGlowRingTexture(),
        color: 0x8fc2ff,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
    });
    const outer = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), outerMat);
    outer.rotation.x = -Math.PI / 2;
    outer.userData = { isGlowDisk: true, rotSpeed: -0.12 };
    outer.scale.set(0.01, 0.01, 0.01);
    group.add(outer);

    for (let i = 0; i < 4; i++) {
        const r = 55 + i * 18;
        const geo = new THREE.RingGeometry(r - 0.6, r, 96);
        const ringMat = new THREE.MeshBasicMaterial({
            color: 0x8fc2ff,
            transparent: true,
            opacity: 0.28 - i * 0.05,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
        });
        const ring = new THREE.Mesh(geo, ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.userData = { isBaseRing: true, baseOpacity: 0.28 - i * 0.05, index: i };
        ring.scale.set(0.01, 0.01, 0.01);
        group.add(ring);
    }

    return group;
}

function sharpenCanvas(canvas, strength = 0.35) {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const w = canvas.width;
    const h = canvas.height;
    const src = ctx.getImageData(0, 0, w, h);
    const out = ctx.createImageData(w, h);
    const s = src.data;
    const d = out.data;
    const clamp = (v) => Math.max(0, Math.min(255, v));
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            const i = (y * w + x) * 4;
            const lum = s[i] * 0.299 + s[i + 1] * 0.587 + s[i + 2] * 0.114;
            d[i] = clamp(s[i] + (s[i] - lum) * strength);
            d[i + 1] = clamp(s[i + 1] + (s[i + 1] - lum) * strength);
            d[i + 2] = clamp(s[i + 2] + (s[i + 2] - lum) * strength);
            d[i + 3] = 255;
        }
    }
    ctx.putImageData(out, 0, 0);
    return canvas;
}

function createSatelliteGlobeShell(radius) {
    const geo = new THREE.SphereGeometry(radius * 0.996, 256, 256);
    const mat = new THREE.MeshPhongMaterial({
        color: 0x0a1420,
        emissive: 0x020408,
        emissiveIntensity: 0.25,
        shininess: 18,
        specular: new THREE.Color(0x224466),
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData.isSatelliteGlobe = true;
    mesh.renderOrder = -2;
    return mesh;
}

function applySatelliteTexture(mesh, canvas, renderer, { sharpenPasses = [0.22] } = {}) {
    for (const s of sharpenPasses) sharpenCanvas(canvas, s);
    if (mesh.material.map) mesh.material.map.dispose();

    const tex = new THREE.CanvasTexture(canvas);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = renderer?.capabilities?.getMaxAnisotropy?.() || 16;
    tex.needsUpdate = true;
    mesh.material.map = tex;
    mesh.material.transparent = false;
    mesh.material.opacity = 1;
    mesh.material.color.setHex(0xffffff);
    mesh.material.emissive.setHex(0x030610);
    mesh.material.emissiveIntensity = 0.03;
    mesh.material.shininess = 28;
    mesh.material.needsUpdate = true;

    const gsap = getGsap();
    if (gsap) {
        const mix = { v: 0 };
        gsap.to(mix, {
            v: 1,
            duration: 1.4,
            ease: 'power2.out',
            onUpdate: () => {
                mesh.material.emissiveIntensity = 0.04 + (1 - mix.v) * 0.12;
            },
        });
    }
}

function fadeParticleOverlay(particleGlobe, target = 0.58) {
    const mat = particleGlobe?.material;
    if (!mat?.uniforms?.uGlobalAlpha) return;
    const gsap = getGsap();
    if (gsap) {
        gsap.to(mat.uniforms.uGlobalAlpha, { value: target, duration: 2.2, ease: 'power2.out' });
    } else {
        mat.uniforms.uGlobalAlpha.value = target;
    }
}

async function loadAndApplySatelliteTexture(mesh, coordsEl, renderer, particleGlobe) {
    const maxTex = renderer?.capabilities?.maxTextureSize || 4096;
    const hdZoom = maxTex >= 8192 ? 5 : maxTex >= 4096 ? 4 : 3;

    try {
        if (coordsEl) coordsEl.textContent = 'SAT-LINK · 加载预览...';
        const preview = await loadWorldSatelliteTexture({
            source: 'esri_imagery',
            zoom: 2,
            width: 0,
            height: 0,
        });
        applySatelliteTexture(mesh, preview.canvas, renderer, { sharpenPasses: [] });

        if (coordsEl) coordsEl.textContent = `SAT-LINK · 加载超清 Z${hdZoom}...`;
        const hd = await loadWorldSatelliteTexture({
            source: 'esri_imagery',
            zoom: hdZoom,
            width: 0,
            height: 0,
            onProgress: (p) => {
                if (coordsEl) coordsEl.textContent = `SAT-LINK · 超清 Z${hdZoom} ${Math.round(p * 100)}%`;
            },
        });
        applySatelliteTexture(mesh, hd.canvas, renderer, { sharpenPasses: [0.28, 0.14] });
        fadeParticleOverlay(particleGlobe, 0.58);
        console.log(`超清卫星底图已加载 (${hd.source}, Z${hd.zoom}, ${hd.width}×${hd.height})`);
    } catch (e) {
        console.warn('卫星底图加载失败，保留暗色占位：', e);
        if (coordsEl) coordsEl.textContent = 'SAT-LINK · OFFLINE';
    }
}

function createScanRing(radius) {
    const geo = new THREE.RingGeometry(radius * 1.015, radius * 1.028, 128);
    const mat = new THREE.MeshBasicMaterial({
        color: 0x00d4ff,
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
    });
    const ring = new THREE.Mesh(geo, mat);
    ring.rotation.x = Math.PI / 2;
    ring.userData.isScanRing = true;
    return ring;
}

function createBinaryRain(count) {
    const positions = [];
    const alphas = [];
    const cols = 40;
    for (let c = 0; c < cols; c++) {
        const x = (c / cols - 0.5) * 500;
        const colH = 8 + Math.floor(Math.random() * 14);
        for (let i = 0; i < colH; i++) {
            positions.push(x + (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 380, -120 - Math.random() * 80);
            alphas.push(Math.random() > 0.5 ? 0.9 : 0.25);
        }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', f32(positions, 3));
    geo.setAttribute('alpha', f32(alphas, 1));
    const mat = new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(0x0088cc) } },
        vertexShader: `
            attribute float alpha;
            varying float vAlpha;
            uniform float uTime;
            void main() {
                vAlpha = alpha * (0.4 + 0.6 * sin(uTime * 3.0 + position.y * 0.02));
                vec4 mv = modelViewMatrix * vec4(position, 1.0);
                gl_PointSize = 2.0 * (200.0 / -mv.z);
                gl_Position = projectionMatrix * mv;
            }
        `,
        fragmentShader: `
            uniform vec3 uColor;
            varying float vAlpha;
            void main() {
                float d = length(gl_PointCoord - vec2(0.5));
                if (d > 0.5) discard;
                gl_FragColor = vec4(uColor, vAlpha * smoothstep(0.5, 0.0, d));
            }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
    });
    const pts = new THREE.Points(geo, mat);
    pts.userData.isBinaryRain = true;
    return pts;
}

function createCosmicField(count = 2400) {
    const positions = [];
    const colors = [];
    const sizes = [];
    const twinkle = [];

    for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const r = 280 + Math.random() * 420;
        positions.push(
            r * Math.sin(phi) * Math.cos(theta),
            r * Math.sin(phi) * Math.sin(theta),
            r * Math.cos(phi) - 120
        );
        const t = Math.random();
        const c = new THREE.Color();
        if (t < 0.55) c.setRGB(0.65, 0.78, 1.0);
        else if (t < 0.82) c.setRGB(0.85, 0.92, 1.0);
        else c.setRGB(0.45, 0.62, 0.95);
        colors.push(c.r, c.g, c.b);
        sizes.push(0.4 + Math.random() * 2.2);
        twinkle.push(Math.random() * Math.PI * 2);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', f32(positions, 3));
    geo.setAttribute('color', f32(colors, 3));
    geo.setAttribute('size', f32(sizes, 1));
    geo.setAttribute('twinkle', f32(twinkle, 1));

    const mat = new THREE.ShaderMaterial({
        uniforms: {
            uTime: { value: 0 },
            uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        },
        vertexShader: `
            attribute float size;
            attribute float twinkle;
            varying vec3 vColor;
            varying float vAlpha;
            uniform float uTime;
            uniform float uPixelRatio;
            void main() {
                vColor = color;
                float flicker = sin(uTime * 1.6 + twinkle) * 0.5 + 0.5;
                vAlpha = 0.35 + flicker * 0.65;
                vec4 mv = modelViewMatrix * vec4(position, 1.0);
                gl_PointSize = size * (0.75 + flicker * 0.45) * uPixelRatio * (320.0 / -mv.z);
                gl_Position = projectionMatrix * mv;
            }
        `,
        fragmentShader: `
            varying vec3 vColor;
            varying float vAlpha;
            void main() {
                vec2 uv = gl_PointCoord - vec2(0.5);
                float d = length(uv);
                if (d > 0.5) discard;
                float core = smoothstep(0.22, 0.0, d);
                float halo = smoothstep(0.5, 0.08, d) * 0.45;
                vec3 col = vColor * (core + halo);
                float alpha = (core * 0.95 + halo) * vAlpha;
                gl_FragColor = vec4(col, alpha);
            }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexColors: true,
    });

    const pts = new THREE.Points(geo, mat);
    pts.userData.isCosmicField = true;
    return pts;
}

function createNebulaDust() {
    const geo = new THREE.PlaneGeometry(900, 600);
    const mat = new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 } },
        vertexShader: `
            varying vec2 vUv;
            void main() {
                vUv = uv;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `,
        fragmentShader: `
            uniform float uTime;
            varying vec2 vUv;
            void main() {
                vec2 uv = vUv - 0.5;
                float d = length(uv);
                float neb = exp(-d * 2.8) * 0.35;
                neb += exp(-length(uv - vec2(0.15, 0.08)) * 4.0) * 0.18;
                neb += exp(-length(uv + vec2(0.2, 0.12)) * 3.5) * 0.12;
                neb *= 0.92 + sin(uTime * 0.25) * 0.08;
                vec3 col = mix(vec3(0.02, 0.06, 0.18), vec3(0.08, 0.22, 0.55), neb * 2.0);
                gl_FragColor = vec4(col, neb * 0.55);
            }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, 20, -380);
    mesh.userData.isNebula = true;
    return mesh;
}

function createBgParticles(count) {
    const positions = [];
    for (let i = 0; i < count; i++) {
        positions.push(
            (Math.random() - 0.5) * 600,
            (Math.random() - 0.5) * 400,
            (Math.random() - 0.5) * 300 - 50
        );
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', f32(positions, 3));
    const mat = new THREE.PointsMaterial({
        color: 0x2266aa,
        size: 1.2,
        transparent: true,
        opacity: 0.35,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
    });
    return new THREE.Points(geo, mat);
}

function setupGsapAnimations(opts) {
    const gsap = getGsap();
    if (!gsap) return null;

    const {
        container, globeGroup, camera, equatorFlow, flyLineGroup,
        countryLabelOverlay, heatRingGroup, atmosphere, basePlatform, beamLights, mirrorFloor, bgParticles, loadingEl,
    } = opts;

    const atmUniforms = atmosphere.userData.atmosphereUniforms;
    const atmLayers = atmosphere.userData.atmosphereLayers || [atmUniforms];
    const heatRings = [];
    const heatCore = [];
    heatRingGroup.traverse((obj) => {
        if (obj.userData.isHeatRing) heatRings.push(obj);
        if (obj.userData.isHeatCore) heatCore.push(obj);
    });

    const flyLineFlows = [];
    const collectFlows = (node) => {
        node.traverse((obj) => {
            if (obj.userData.isFlyLineFlow && obj.material?.uniforms) flyLineFlows.push(obj);
        });
    };
    collectFlows(flyLineGroup);
    if (equatorFlow) collectFlows(equatorFlow);

    const baseRings = [];
    const glowDisks = [];
    basePlatform.traverse((obj) => {
        if (obj.userData.isBaseRing) baseRings.push(obj);
        if (obj.userData.isGlowDisk) glowDisks.push(obj);
    });

    const ctx = gsap.context(() => {
        if (loadingEl && loadingEl.style.display !== 'none') {
            gsap.to(loadingEl, {
                opacity: 0, duration: 0.4, ease: 'power2.out',
                onComplete: () => { loadingEl.style.display = 'none'; },
            });
        }

        globeGroup.scale.set(0.001, 0.001, 0.001);
        basePlatform.position.y = -130;
        camera.position.set(0, 90, 420);

        const intro = gsap.timeline({ defaults: { ease: 'power3.out' } });
        intro.to(globeGroup.scale, { x: 1, y: 1, z: 1, duration: 2.2, ease: 'back.out(1.4)' }, 0);
        intro.to(camera.position, { x: -30, y: 40, z: 220, duration: 2.8, ease: 'power4.out' }, 0);
        intro.to(basePlatform.position, { y: -102, duration: 2, ease: 'power2.out' }, 0.4);
        globeGroup.traverse((obj) => {
            if (obj.userData.isWireShell && obj.material) {
                obj.material.opacity = 0;
                intro.to(obj.material, { opacity: 0.06, duration: 1.8 }, 1.0);
            }
        });
        if (countryLabelOverlay?.labelFade) {
            intro.to(countryLabelOverlay.labelFade, { v: 1, duration: 1.6, ease: 'power2.out' }, 1.5);
        }

        if (atmUniforms) {
            intro.to(atmUniforms.uOpacity, { value: 1, duration: 2, ease: 'sine.out' }, 0.6);
            atmLayers.slice(1).forEach((u, i) => {
                intro.to(u.uOpacity, { value: 0.85 - i * 0.15, duration: 2.2 + i * 0.2, ease: 'sine.out' }, 0.7 + i * 0.1);
            });
        }

        intro.to([...baseRings, ...glowDisks].map((r) => r.scale), {
            x: 1, y: 1, z: 1,
            duration: 1.4,
            stagger: 0.08,
            ease: 'elastic.out(1, 0.6)',
        }, 0.5);

        if (beamLights) {
            beamLights.children.forEach((beam, i) => {
                if (beam.material?.uniforms?.uOpacity) {
                    beam.material.uniforms.uOpacity.value = 0;
                    gsap.to(beam.material.uniforms.uOpacity, {
                        value: 0.45 + (i % 4) * 0.08,
                        duration: 1.6,
                        delay: 1.2 + i * 0.04,
                        ease: 'power2.out',
                    });
                }
            });
        }

        if (mirrorFloor?.userData?.mirrorUniforms) {
            mirrorFloor.userData.mirrorUniforms.uOpacity.value = 0;
            gsap.to(mirrorFloor.userData.mirrorUniforms.uOpacity, {
                value: 1,
                duration: 2,
                ease: 'power2.out',
                delay: 0.6,
            });
        }

        flyLineFlows.forEach((mesh) => {
            mesh.material.uniforms.uOpacity.value = 0;
        });

        intro.to(flyLineFlows.map((l) => l.material.uniforms.uOpacity), {
            value: (i) => flyLineFlows[i].userData.flowBaseOpacity ?? 0.5,
            duration: 0.9,
            stagger: { each: 0.035, from: 'center' },
            ease: 'power2.out',
        }, 1.35);

        gsap.to(heatRings.map((r) => r.scale), {
            x: 1.15, y: 1.15, z: 1.15,
            duration: 1.8,
            stagger: 0.22,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
            delay: 2,
        });
        heatRings.forEach((ring, i) => {
            gsap.to(ring.material, {
                opacity: ring.userData.baseOpacity * 1.6,
                duration: 1.8,
                repeat: -1,
                yoyo: true,
                ease: 'sine.inOut',
                delay: 2 + i * 0.22,
            });
        });

        heatCore.forEach((core) => {
            gsap.fromTo(core.scale, { x: 0.6, y: 0.6, z: 0.6 }, {
                x: 1.4, y: 1.4, z: 1.4,
                duration: 1.2,
                repeat: -1,
                yoyo: true,
                ease: 'elastic.inOut(1, 0.5)',
                delay: 2.2,
            });
            gsap.to(core.material, {
                opacity: 0.45,
                duration: 1.2,
                repeat: -1,
                yoyo: true,
                ease: 'sine.inOut',
                delay: 2.2,
            });
        });

        if (atmUniforms) {
            atmLayers.forEach((u, i) => {
                gsap.to(u.uOpacity, {
                    value: (i === 0 ? 0.88 : 0.72 - i * 0.12),
                    duration: 3.5 + i * 0.5,
                    repeat: -1,
                    yoyo: true,
                    ease: 'sine.inOut',
                    delay: 3,
                });
            });
        }

        baseRings.forEach((ring, i) => {
            gsap.to(ring.material, {
                opacity: ring.userData.baseOpacity * 1.7,
                duration: 2 + i * 0.3,
                repeat: -1,
                yoyo: true,
                ease: 'sine.inOut',
                delay: 2.5 + i * 0.15,
            });
        });
        glowDisks.forEach((disk, i) => {
            gsap.to(disk.material, {
                opacity: (i === 0 ? 0.9 : 0.45) * 1.15,
                duration: 2.5 + i * 0.4,
                repeat: -1,
                yoyo: true,
                ease: 'sine.inOut',
                delay: 2.8,
            });
        });

        if (bgParticles) {
            gsap.to(bgParticles.rotation, {
                y: Math.PI * 2,
                duration: 120,
                repeat: -1,
                ease: 'none',
            });
            gsap.to(bgParticles.material, {
                opacity: 0.55,
                duration: 4,
                repeat: -1,
                yoyo: true,
                ease: 'sine.inOut',
            });
        }

        const camBreath = gsap.to(camera.position, {
            z: 205,
            duration: 5,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
            delay: 3.5,
        });
        if (opts.animCtrl) {
            opts.animCtrl.pauseCamBreath = () => camBreath.pause();
            opts.animCtrl.resumeCamBreath = () => {
                if (opts.animCtrl.autoRotateRef()) camBreath.resume();
            };
        }

    }, container);

    return ctx;
}

export function initThreeGlobe(container, geojson) {
    if (!container) return null;

    const loadingEl = document.getElementById('globeLoading') || container.querySelector('.globe-loading');
    const hideLoading = () => {
        if (!loadingEl) return;
        loadingEl.classList.add('is-hidden');
        loadingEl.style.display = 'none';
        loadingEl.style.visibility = 'hidden';
        loadingEl.style.opacity = '0';
    };
    const showError = (msg) => {
        if (!loadingEl) return;
        loadingEl.classList.remove('is-hidden');
        loadingEl.className = 'globe-loading globe-error';
        loadingEl.textContent = msg;
        loadingEl.style.display = 'flex';
        loadingEl.style.visibility = 'visible';
        loadingEl.style.opacity = '1';
    };

    function checkWebGL() {
        try {
            const test = document.createElement('canvas');
            return !!(window.WebGLRenderingContext && (test.getContext('webgl2') || test.getContext('webgl') || test.getContext('experimental-webgl')));
        } catch (e) {
            return false;
        }
    }

    if (!checkWebGL()) {
        showError('当前浏览器不支持 WebGL，无法渲染 3D 地球。请更换 Chrome / Edge 浏览器，或检查显卡驱动。');
        return null;
    }

    hideLoading();

    try {
        return initThreeGlobeCore(container, geojson, { loadingEl, hideLoading, showError });
    } catch (e) {
        console.error('地球初始化异常：', e);
        showError('地球初始化失败：' + (e.message || e));
        return null;
    }
}

function initThreeGlobeCore(container, geojson, ui) {
    const { loadingEl, hideLoading, showError } = ui;

    function getSize() {
        const w = container.clientWidth;
        const h = container.clientHeight;
        return { w: w > 0 ? w : 800, h: h > 0 ? h : 600 };
    }

    let { w: width, h: height } = getSize();

    function getViewportSize() {
        const w = container.clientWidth;
        const h = container.clientHeight;
        return { w: w > 0 ? w : width, h: h > 0 ? h : height };
    }

    const scene = new THREE.Scene();
    scene.add(new THREE.AmbientLight(0x334466, 0.55));
    const sunLight = new THREE.DirectionalLight(0xb8d4ff, 0.85);
    sunLight.position.set(-120, 80, 160);
    scene.add(sunLight);
    const rimLight = new THREE.DirectionalLight(0x2266aa, 0.35);
    rimLight.position.set(80, -40, -100);
    scene.add(rimLight);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 2000);
    camera.position.set(-30, 40, 220);

    let renderer;
    try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch (e) {
        showError('WebGL 初始化失败：' + (e.message || e));
        return null;
    }
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2.5));
    renderer.setClearColor(0x000000, 0);
    if (renderer.outputColorSpace !== undefined) {
        renderer.outputColorSpace = THREE.SRGBColorSpace;
    }
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    const existingCanvas = container.querySelector('canvas');
    if (existingCanvas) existingCanvas.remove();
    container.appendChild(renderer.domElement);

    const globeGroup = new THREE.Group();
    scene.add(globeGroup);

    const heatSpots = [
        { lng: 10, lat: 52, radius: 18, strength: 1.0 },
        { lng: 15, lat: 48, radius: 12, strength: 0.7 },
        { lng: 2, lat: 49, radius: 10, strength: 0.5 },
    ];

    const hubs = [
        [15, 50], [116, 40], [139, 35], [77, 28], [-74, 40],
        [-118, 34], [-43, -22], [37, 55], [55, 25], [151, -33],
        [28, -26], [-3, 51], [2, 48], [103, 1], [127, 37],
    ];

    const radius = 100;
    const satelliteGlobe = createSatelliteGlobeShell(radius);
    globeGroup.add(satelliteGlobe);
    const coordsEl = document.getElementById('globeCoords');
    let satelliteReady = false;
    const particleGlobe = createParticleGlobe(geojson, heatSpots);
    loadAndApplySatelliteTexture(satelliteGlobe, coordsEl, renderer, particleGlobe).finally(() => {
        satelliteReady = true;
    });
    const equatorFlow = createEquatorFlowBands(radius + 0.35);
    const wireShell = createWireframeShell(radius);
    const flyLineGroup = createFlyLines(hubs, radius);
    const heatRingGroup = createHeatRings(10, 52, radius);
    const countryLabelOverlay = createCountryLabelOverlay(container, radius, hubs);
    const atmosphere = createAtmosphere(radius);
    const scanRing = createScanRing(radius);

    globeGroup.add(particleGlobe);
    globeGroup.add(wireShell);
    globeGroup.add(equatorFlow);
    globeGroup.add(flyLineGroup);
    globeGroup.add(heatRingGroup);
    globeGroup.add(atmosphere);
    globeGroup.add(scanRing);

    const basePlatform = createBasePlatform();
    const mirrorFloor = createMirrorFloor();
    const beamLights = createBeamLights();
    const cosmicField = createCosmicField(2600);
    const nebulaDust = createNebulaDust();
    scene.add(nebulaDust);
    scene.add(cosmicField);
    scene.add(mirrorFloor);
    scene.add(basePlatform);
    scene.add(beamLights);

    globeGroup.rotation.x = 0.15;
    globeGroup.rotation.y = -0.8;

    let isDragging = false;
    let prevX = 0, prevY = 0;
    let autoRotate = true;
    let rotY = globeGroup.rotation.y;
    let rotX = globeGroup.rotation.x;
    const autoRotateSpeed = 0.0012;

    const animCtrl = { autoRotateRef: () => autoRotate };
    let gsapCtx = null;
    try {
        gsapCtx = setupGsapAnimations({
            container,
            globeGroup,
            camera,
            equatorFlow,
            flyLineGroup,
            countryLabelOverlay,
            heatRingGroup,
            atmosphere,
            basePlatform,
            beamLights,
            mirrorFloor,
            bgParticles: cosmicField,
            loadingEl,
            animCtrl,
        });
    } catch (e) {
        console.warn('GSAP 动画初始化跳过：', e);
    }

    renderer.domElement.addEventListener('mousedown', (e) => {
        isDragging = true;
        autoRotate = false;
        if (animCtrl.pauseCamBreath) animCtrl.pauseCamBreath();
        prevX = e.clientX;
        prevY = e.clientY;
    });
    window.addEventListener('mouseup', () => { isDragging = false; });
    window.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        rotY += (e.clientX - prevX) * 0.005;
        rotX += (e.clientY - prevY) * 0.003;
        rotX = Math.max(-0.6, Math.min(0.6, rotX));
        prevX = e.clientX;
        prevY = e.clientY;
    });
    renderer.domElement.addEventListener('wheel', (e) => {
        e.preventDefault();
        camera.position.z = Math.max(140, Math.min(320, camera.position.z + e.deltaY * 0.15));
    }, { passive: false });

    let stillTimer = null;
    function onInteraction() {
        autoRotate = false;
        if (animCtrl.pauseCamBreath) animCtrl.pauseCamBreath();
        clearTimeout(stillTimer);
        stillTimer = setTimeout(() => {
            autoRotate = true;
            if (animCtrl.resumeCamBreath) animCtrl.resumeCamBreath();
        }, 3000);
    }
    renderer.domElement.addEventListener('mousedown', onInteraction);
    renderer.domElement.addEventListener('wheel', onInteraction);

    const clock = new THREE.Clock();
    let animId = null;

    function animate() {
        animId = requestAnimationFrame(animate);
        const delta = clock.getDelta();
        const t = clock.getElapsedTime();

        if (autoRotate) rotY += autoRotateSpeed;
        globeGroup.rotation.y = rotY;
        globeGroup.rotation.x = rotX;

        if (scanRing) scanRing.rotation.z = t * 0.35;

        basePlatform.traverse((obj) => {
            if (obj.userData.isGlowDisk) {
                obj.rotation.z += (obj.userData.rotSpeed || 0.15) * delta;
            }
        });

        beamLights.children.forEach((beam) => {
            if (!beam.userData.isBeamLight) return;
            beam.position.y += beam.userData.speed * delta;
            if (beam.position.y > beam.userData.resetHeight) {
                const spread = beam.userData.range;
                beam.position.x = (Math.random() - 0.5) * spread;
                beam.position.z = (Math.random() - 0.5) * spread;
                beam.position.y = beam.userData.baseY;
                beam.scale.y = 2.5 + Math.random() * 5;
            }
        });

        if (mirrorFloor.userData.mirrorUniforms) {
            mirrorFloor.userData.mirrorUniforms.uTime.value = t;
        }

        globeGroup.traverse((child) => {
            if (child.material?.uniforms?.uTime) {
                child.material.uniforms.uTime.value = t;
            }
            if (child.userData.isFlyLineFlow && child.userData.flowBaseOpacity != null) {
                const base = child.userData.flowBaseOpacity;
                const cur = child.material.uniforms.uOpacity.value;
                if (cur >= base * 0.85) {
                    const breathe = 1 + Math.sin(t * 1.8 + child.id * 0.1) * 0.08;
                    child.material.uniforms.uOpacity.value = base * breathe;
                }
            }
        });
        if (flyLineGroup?.userData?.hasFlyComets) {
            updateFlyComets(flyLineGroup, t, delta);
        }
        scene.traverse((obj) => {
            if (obj.userData?.isCosmicField && obj.material?.uniforms) {
                obj.material.uniforms.uTime.value = t;
                obj.rotation.y += delta * 0.012;
            }
            if (obj.userData?.isNebula && obj.material?.uniforms) {
                obj.material.uniforms.uTime.value = t;
            }
        });
        if (atmosphere.userData.atmosphereLayers) {
            atmosphere.userData.atmosphereLayers.forEach((u) => {
                u.uTime.value = t;
            });
        }

        const vp = getViewportSize();
        updateCountryLabelOverlay(countryLabelOverlay, globeGroup, camera, vp.w, vp.h);

        if (coordsEl && satelliteReady) {
            const lat = (52 + rotX * 28).toFixed(1);
            const lng = (((10 - rotY * 40) % 360 + 360) % 360 - 180).toFixed(1);
            coordsEl.textContent = `LAT ${lat}° · LNG ${lng}° · EU-CORE ACTIVE`;
        }

        renderer.render(scene, camera);
    }
    animate();

    function onResize() {
        const { w, h } = getSize();
        if (w === 0 || h === 0) return;
        width = w;
        height = h;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        const pr = Math.min(window.devicePixelRatio, 2.5);
        renderer.setPixelRatio(pr);
        globeGroup.traverse((obj) => {
            if (obj.material && obj.material.uniforms && obj.material.uniforms.uPixelRatio) {
                obj.material.uniforms.uPixelRatio.value = pr;
            }
        });
    }
    window.addEventListener('resize', onResize);

    const ro = typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => onResize())
        : null;
    if (ro) ro.observe(container);

    return {
        destroy() {
            cancelAnimationFrame(animId);
            window.removeEventListener('resize', onResize);
            if (ro) ro.disconnect();
            if (gsapCtx) gsapCtx.revert();
            if (countryLabelOverlay?.layerEl) countryLabelOverlay.layerEl.remove();
            renderer.dispose();
            const canvas = container.querySelector('canvas');
            if (canvas) canvas.remove();
        },
    };
}

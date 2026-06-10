// ========================
// 智慧能源物联平台 - 主脚本
// Three.js 3D 粒子地球 + ECharts 图表
// ========================
(function () {
    'use strict';

    const THEME = {
        cyan: '#bdcfff',
        blue: '#3061db',
        blueLight: '#789eff',
        green: '#91cfd4',
        gold: '#b693e2',
        grid: 'rgba(120, 158, 255, 0.08)',
        text: 'rgba(232, 239, 255, 0.45)',
        font: "'JetBrains Mono', 'DIN', monospace",
    };

    function animateNumber(el, endValue, options) {
        if (!el) return;
        if (!window.gsap) {
            el.textContent = endValue.toLocaleString('zh-CN', options);
            return;
        }
        const state = { v: 0 };
        window.gsap.to(state, {
            v: endValue,
            duration: 2.2,
            ease: 'power1.out',
            delay: 0.35,
            onUpdate() {
                el.textContent = Math.round(state.v).toLocaleString('zh-CN', options);
            },
        });
    }

    // ===== UI 入场动画（GSAP · sc-datav Demo2 风格） =====
    function initUiAnimations() {
        if (!window.gsap) {
            document.querySelectorAll('.ui-hidden').forEach(el => el.classList.remove('ui-hidden'));
            return;
        }
        const gsap = window.gsap;

        document.querySelectorAll('.ui-hidden').forEach(el => el.classList.remove('ui-hidden'));

        gsap.from('.header-datav', { y: -72, opacity: 0, duration: 0.8, ease: 'power3.out' });
        gsap.from('.header-title', { scale: 0.88, opacity: 0, duration: 0.9, delay: 0.15, ease: 'back.out(1.4)' });
        gsap.from('.stat-card', { y: 30, opacity: 0, duration: 0.65, stagger: 0.1, delay: 0.35, ease: 'power3.out' });
        gsap.from('.panel-side-left', { x: -48, opacity: 0, duration: 0.75, stagger: 0.12, delay: 0.55, ease: 'power3.out' });
        gsap.from('.panel-side-right', { x: 48, opacity: 0, duration: 0.75, stagger: 0.12, delay: 0.55, ease: 'power3.out' });
        gsap.from('.globe-stage', { scale: 0.92, opacity: 0, duration: 1.2, delay: 0.65, ease: 'power3.out' });
        gsap.from('.metric-item', { y: 20, opacity: 0, duration: 0.55, stagger: 0.08, delay: 1.0, ease: 'power2.out' });

        animateNumber(document.getElementById('iotCount'), 36524869);
        animateNumber(document.getElementById('stationCount'), 12846);
        if (window.DatavCharts) {
            window.DatavCharts.resizeAll();
        }
        scheduleChartResize();
    }
    function updateDateTime() {
        const now = new Date();
        const pad = n => String(n).padStart(2, '0');
        const dateStr = `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
        const weekdays = ['星期日','星期一','星期二','星期三','星期四','星期五','星期六'];
        const el = document.getElementById('currentDate');
        const wd = document.getElementById('currentWeekday');
        if (el) el.textContent = dateStr;
        if (wd) wd.textContent = weekdays[now.getDay()];
    }
    updateDateTime();
    setInterval(updateDateTime, 1000);

    const DONUT = {
        gap: 0.035,
        track: 'rgba(120, 158, 255, 0.14)',
    };

    const donutRegistry = [];

    function getDonutSize(container) {
        const rect = container.getBoundingClientRect();
        return Math.max(Math.round(Math.min(rect.width, rect.height)), 56);
    }

    function drawDonutSegment(ctx, cx, cy, innerR, outerR, start, end, color) {
        if (end <= start) return;
        ctx.beginPath();
        ctx.arc(cx, cy, outerR, start, end);
        ctx.arc(cx, cy, innerR, end, start, true);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
    }

    function renderDonut(ctx, size, data, total, progress) {
        const dpr = window.devicePixelRatio || 1;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, size, size);

        const cx = size / 2;
        const cy = size / 2;
        const outerR = size * 0.46;
        const innerR = size * 0.30;
        const midR = (outerR + innerR) / 2;
        const gap = DONUT.gap;

        ctx.beginPath();
        ctx.arc(cx, cy, midR, 0, Math.PI * 2);
        ctx.lineWidth = outerR - innerR;
        ctx.strokeStyle = DONUT.track;
        ctx.lineCap = 'butt';
        ctx.stroke();

        let angle = -Math.PI / 2;
        data.forEach((item) => {
            const slice = (item.value / total) * Math.PI * 2;
            const drawSlice = slice * progress;
            if (drawSlice <= gap) {
                angle += slice;
                return;
            }
            const segStart = angle + gap / 2;
            const segEnd = angle + drawSlice - gap / 2;
            drawDonutSegment(ctx, cx, cy, innerR, outerR, segStart, segEnd, item.color);
            angle += slice;
        });
    }

    function drawDonutChart(containerId, data, total, animate) {
        const container = document.getElementById(containerId);
        if (!container) return;

        let canvas = container.querySelector('canvas.donut-canvas');
        if (!canvas) {
            canvas = document.createElement('canvas');
            canvas.className = 'donut-canvas';
            container.insertBefore(canvas, container.firstChild);
        }
        canvas.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:1;pointer-events:none;';

        const ctx = canvas.getContext('2d');
        const entry = { containerId, data, total, animate: !!animate };
        const idx = donutRegistry.findIndex((e) => e.containerId === containerId);
        if (idx >= 0) donutRegistry[idx] = entry;
        else donutRegistry.push(entry);

        function paint(progress) {
            const currentSize = getDonutSize(container);
            const dpr = window.devicePixelRatio || 1;
            canvas.width = Math.round(currentSize * dpr);
            canvas.height = Math.round(currentSize * dpr);
            canvas.style.width = `${currentSize}px`;
            canvas.style.height = `${currentSize}px`;
            renderDonut(ctx, currentSize, data, total, progress);
        }

        if (!animate || !window.gsap) {
            paint(1);
            return;
        }
        const state = { p: 0 };
        window.gsap.to(state, {
            p: 1,
            duration: 1.2,
            ease: 'power2.out',
            onUpdate: () => paint(state.p),
        });
    }

    function redrawAllDonuts() {
        donutRegistry.forEach(({ containerId, data, total }) => {
            drawDonutChart(containerId, data, total, false);
        });
    }

    function addDonutCenterText(containerId, mainText, subText) {
        const container = document.getElementById(containerId);
        if (!container) return;
        let c = container.querySelector('.donut-center');
        if (!c) {
            c = document.createElement('div');
            c.className = 'donut-center';
            container.appendChild(c);
        }
        c.innerHTML = `<span class="donut-main">${mainText}</span><span class="donut-sub">${subText}</span>`;
    }

    // ===== 折线图（Canvas） =====
    function drawLineChart(canvasId, data, options = {}) {
        const container = document.getElementById(canvasId);
        if (!container) return;
        let canvas = container.querySelector('canvas');
        if (!canvas) { canvas = document.createElement('canvas'); container.appendChild(canvas); }
        canvas.width = container.offsetWidth || 300; canvas.height = container.offsetHeight || 80;
        canvas.style.cssText = 'width:100%;height:100%;';
        const ctx = canvas.getContext('2d');
        const w = canvas.width, h = canvas.height;
        const padL = 34, padR = 8, padT = 8, padB = 18;
        const chartW = w - padL - padR, chartH = h - padT - padB;
        const maxVal = Math.max(...data) * 1.15;
        const ySteps = options.ySteps || [];
        const xLabels = options.xLabels || [];
        ctx.clearRect(0, 0, w, h);
        ctx.strokeStyle = THEME.grid; ctx.lineWidth = 0.5;
        ySteps.forEach(v => {
            const y = padT + chartH - (v / maxVal) * chartH;
            ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + chartW, y); ctx.stroke();
            ctx.fillStyle = THEME.text; ctx.font = `9px ${THEME.font}`; ctx.textAlign = 'right';
            ctx.fillText(v >= 1000 ? v / 1000 + 'k' : v, padL - 3, y + 3);
        });
        const step = chartW / (data.length - 1);
        const grad = ctx.createLinearGradient(0, padT, 0, padT + chartH);
        grad.addColorStop(0, 'rgba(48,97,219,0.35)'); grad.addColorStop(1, 'rgba(48,97,219,0.02)');
        ctx.beginPath();
        data.forEach((val, i) => {
            const x = padL + i * step, y = padT + chartH - (val / maxVal) * chartH;
            i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        });
        ctx.lineTo(padL + chartW, padT + chartH);
        ctx.lineTo(padL, padT + chartH);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.beginPath();
        data.forEach((val, i) => {
            const x = padL + i * step, y = padT + chartH - (val / maxVal) * chartH;
            i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        });
        ctx.strokeStyle = THEME.cyan;
        ctx.lineWidth = 2;
        ctx.shadowColor = THEME.cyan;
        ctx.shadowBlur = 10;
        ctx.stroke();
        ctx.shadowBlur = 0;
        if (xLabels.length > 0) {
            ctx.fillStyle = THEME.text; ctx.font = `8px ${THEME.font}`; ctx.textAlign = 'center';
            const ls = Math.floor(data.length / (xLabels.length - 1));
            xLabels.forEach((lbl, i) => {
                ctx.fillText(lbl, padL + Math.min(i * ls, data.length - 1) * step, h - 3);
            });
        }
    }

    // ===== 柱状图（Canvas） =====
    function drawBarChart(canvasId, data, options = {}) {
        const container = document.getElementById(canvasId);
        if (!container) return;
        let canvas = container.querySelector('canvas');
        if (!canvas) { canvas = document.createElement('canvas'); container.appendChild(canvas); }
        canvas.width = container.offsetWidth || 300; canvas.height = container.offsetHeight || 100;
        canvas.style.cssText = 'width:100%;height:100%;';
        const ctx = canvas.getContext('2d');
        const w = canvas.width, h = canvas.height;
        const padL = 40, padR = 8, padT = 8, padB = 22;
        const chartW = w - padL - padR, chartH = h - padT - padB;
        const maxVal = Math.max(...data.map(d => d.value)) * 1.2;
        const ySteps = options.ySteps || [];
        const xLabels = options.xLabels || [];
        ctx.clearRect(0, 0, w, h);
        ctx.strokeStyle = THEME.grid; ctx.lineWidth = 0.5;
        ySteps.forEach(v => {
            const y = padT + chartH - (v / maxVal) * chartH;
            ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + chartW, y); ctx.stroke();
            ctx.fillStyle = THEME.text; ctx.font = `9px ${THEME.font}`; ctx.textAlign = 'right';
            ctx.fillText(v >= 1000 ? (v / 1000) + 'k' : v, padL - 3, y + 3);
        });
        const barW = (chartW / data.length) * 0.65, gap = (chartW / data.length) * 0.35;
        data.forEach((d, i) => {
            const x = padL + i * (chartW / data.length) + gap / 2;
            const barH = (d.value / maxVal) * chartH, y = padT + chartH - barH;
            const grad = ctx.createLinearGradient(x, y, x, padT + chartH);
            grad.addColorStop(0, 'rgba(48,97,219,0.9)'); grad.addColorStop(1, 'rgba(48,97,219,0.35)');
            ctx.fillStyle = grad; ctx.fillRect(x, y, barW, barH);
            ctx.fillStyle = 'rgba(189,207,255,0.55)'; ctx.fillRect(x, y, barW, 2);
        });
        if (xLabels.length > 0) {
            ctx.fillStyle = THEME.text; ctx.font = `8px ${THEME.font}`; ctx.textAlign = 'center';
            const ls = Math.floor(data.length / (xLabels.length - 1));
            xLabels.forEach((lbl, i) => {
                ctx.fillText(lbl, padL + Math.min(i * ls, data.length - 1) * (chartW / data.length) + barW / 2 + gap / 2, h - 5);
            });
        }
    }

    // ===== Three.js 粒子地球 + 热图 =====
    function showGlobeError(msg) {
        const el = document.getElementById('globeChart');
        const loading = document.getElementById('globeLoading');
        if (loading) {
            loading.className = 'globe-loading globe-error';
            loading.textContent = msg;
            loading.style.display = 'flex';
        } else if (el) {
            el.innerHTML = '<div class="globe-loading globe-error">' + msg + '</div>';
        }
    }

    function drawGlobe(geojson) {
        const el = document.getElementById('globeChart');
        if (!el) return;

        if (location.protocol === 'file:') {
            showGlobeError('请通过 HTTP 服务访问（不能直接双击打开 HTML）。终端运行：python3 -m http.server 8765，然后访问 http://localhost:8765/');
            return;
        }

        function boot() {
            if (window.__threeGlobeError) {
                showGlobeError('Three.js 加载失败：' + (window.__threeGlobeError.message || window.__threeGlobeError));
                return;
            }
            if (!window.initThreeGlobe) return;
            try {
                if (window._globeInstance && window._globeInstance.destroy) {
                    window._globeInstance.destroy();
                }
                window._globeInstance = window.initThreeGlobe(el, geojson);
                if (!window._globeInstance) {
                    console.warn('地球实例创建失败');
                } else {
                    console.log('Three.js 粒子地球初始化成功');
                }
            } catch (e) {
                console.error('Three.js 地球初始化失败：', e);
                showGlobeError('地球初始化失败：' + (e.message || e));
            }
        }

        if (window.initThreeGlobe) {
            boot();
        } else if (window.__threeGlobeError) {
            boot();
        } else {
            document.addEventListener('three-globe-ready', boot, { once: true });
            document.addEventListener('three-globe-error', function () { boot(); }, { once: true });
            let polls = 0;
            const timer = setInterval(function () {
                polls++;
                if (window.initThreeGlobe || window.__threeGlobeError) {
                    clearInterval(timer);
                    boot();
                } else if (polls > 150) {
                    clearInterval(timer);
                    showGlobeError('Three.js 加载超时，请强制刷新页面（Ctrl+Shift+R）后重试');
                }
            }, 100);
        }
    }

    // ===== ECharts 世界地图（数据来源分布） =====
    function drawWorldMap() {
        const el = document.getElementById('mapChart');
        if (!el) return;

        const mapInst = echarts.init(el);
        mapInst.setOption({
            backgroundColor: 'transparent',
            geo: {
                map: 'world',
                roam: false,
                top: 5, left: 5, right: 5, bottom: 5,
                boundingCoords: [[-180, 85], [180, -60]],
                silent: true,
                itemStyle: {
                    areaColor: 'rgba(20, 32, 70, 0.88)',
                    borderColor: 'rgba(120, 158, 255, 0.45)',
                    borderWidth: 0.5
                },
                emphasis: { disabled: true }
            },
            series: [{
                type: 'effectScatter',
                coordinateSystem: 'geo',
                rippleEffect: { brushType: 'fill', scale: 3.5, period: 4 },
                symbolSize: 7,
                itemStyle: {
                    color: THEME.cyan,
                    shadowColor: THEME.cyan,
                    shadowBlur: 12
                },
                data: [
                    { name: '欧洲',   value: [15, 52] },
                    { name: '亚洲',   value: [105, 35] },
                    { name: '北美洲', value: [-95, 42] },
                    { name: '非洲',   value: [22, 8] },
                    { name: '南美洲', value: [-55, -12] },
                    { name: '大洋洲', value: [135, -25] }
                ]
            }]
        });

        window.addEventListener('resize', () => mapInst.resize());
    }



    // ===== 数据生成 =====
    function generateTrendData() {
        const data = []; let base = 1500;
        for (let i = 0; i < 100; i++) {
            base += (Math.random() - 0.45) * 120;
            base = Math.max(800, Math.min(3600, base));
            data.push(Math.round(base));
        }
        return data;
    }
    function generateFlowData() {
        const d = [];
        for (let i = 0; i < 60; i++) d.push({ value: Math.round(18000 + Math.random() * 28000) });
        return d;
    }

    // ===== 初始化所有图表 =====
    function initCharts() {
        drawDonutChart('connectionChart', [
            { value: 98.7, color: '#91cfd4' },
            { value: 1.1, color: '#789eff' },
            { value: 0.2, color: '#ff5c6a' },
        ], 100, true);
        addDonutCenterText('connectionChart', '98.7%', '在线率');

        if (window.DatavCharts) {
            window.DatavCharts.initConnectionPictorialChart('connectionPictorial');
            window.DatavCharts.initTrendLineChart('trendChart');
            window.DatavCharts.initFlowBarChart('flowChart', generateFlowData());
        } else {
            drawLineChart('trendChart', generateTrendData(), {
                ySteps: [0, 1000, 2000, 3000, 4000],
                xLabels: ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00'],
            });
            drawBarChart('flowChart', generateFlowData(), {
                ySteps: [0, 10000, 20000, 30000, 40000, 50000],
                xLabels: ['10:35', '10:40', '10:45', '10:50', '10:55', '11:00'],
            });
        }

        drawDonutChart('typeChart', [
            { value: 28.5, color: '#bdcfff' },
            { value: 24.7, color: '#3061db' },
            { value: 18.9, color: '#91cfd4' },
            { value: 15.3, color: '#b693e2' },
            { value: 8.7, color: '#789eff' },
            { value: 3.9, color: '#607d8b' },
        ], 100, true);

        drawDonutChart('alarmChart', [
            { value: 10.0, color: '#ff5c6a' },
            { value: 29.6, color: '#b693e2' },
            { value: 52.6, color: '#3061db' },
            { value: 8.0, color: '#bdcfff' },
        ], 100, true);

        scheduleChartResize();
    }

    function scheduleChartResize() {
        requestAnimationFrame(() => {
            redrawAllDonuts();
            if (window.DatavCharts) {
                window.DatavCharts.resizeAll();
                requestAnimationFrame(() => {
                    redrawAllDonuts();
                    window.DatavCharts.resizeAll();
                });
            }
        });
    }

    // ===== 实时数据更新 =====
    function startRealtimeUpdate() {
        let totalData = 3672581260;
        let realtimeRate = 1245;
        setInterval(() => {
            realtimeRate += Math.floor((Math.random() - 0.5) * 20);
            realtimeRate = Math.max(1100, Math.min(1400, realtimeRate));
            const increase = document.querySelector('.increase-value');
            if (increase) increase.textContent = '+' + realtimeRate.toLocaleString();
            totalData += realtimeRate;
            const rollNums = document.querySelectorAll('.roll-num');
            const digits = String(Math.round(totalData)).split('');
            rollNums.forEach((el, i) => { if (digits[i]) el.textContent = digits[i]; });
        }, 1000);

        let iotNum = 36524869;
        setInterval(() => {
            iotNum += Math.floor(Math.random() * 10);
            const el = document.getElementById('iotCount');
            if (el) el.textContent = iotNum.toLocaleString();
        }, 3000);
    }

    // ===== 异步加载世界地图 + 初始化 =====
    async function init() {
        // ISO 数字编码 -> 国家名称映射
        const nameMap = {
            '004': 'Afghanistan', '008': 'Albania', '012': 'Algeria', '024': 'Angola',
            '032': 'Argentina', '036': 'Australia', '040': 'Austria', '050': 'Bangladesh',
            '056': 'Belgium', '064': 'Bhutan', '068': 'Bolivia', '070': 'Bosnia and Herzegovina',
            '072': 'Botswana', '076': 'Brazil', '100': 'Bulgaria', '104': 'Myanmar',
            '108': 'Burundi', '116': 'Cambodia', '120': 'Cameroon', '124': 'Canada',
            '140': 'Central African Republic', '144': 'Sri Lanka', '148': 'Chad',
            '152': 'Chile', '156': 'China', '170': 'Colombia', '178': 'Congo',
            '180': 'Dem. Rep. Congo', '188': 'Costa Rica', '191': 'Croatia', '192': 'Cuba',
            '196': 'Cyprus', '203': 'Czech Republic', '208': 'Denmark', '214': 'Dominican Republic',
            '218': 'Ecuador', '818': 'Egypt', '222': 'El Salvador', '226': 'Equatorial Guinea',
            '232': 'Eritrea', '233': 'Estonia', '231': 'Ethiopia', '246': 'Finland',
            '250': 'France', '266': 'Gabon', '270': 'Gambia', '268': 'Georgia',
            '276': 'Germany', '288': 'Ghana', '300': 'Greece', '320': 'Guatemala',
            '324': 'Guinea', '328': 'Guyana', '332': 'Haiti', '340': 'Honduras',
            '348': 'Hungary', '352': 'Iceland', '356': 'India', '360': 'Indonesia',
            '364': 'Iran', '368': 'Iraq', '372': 'Ireland', '376': 'Israel',
            '380': 'Italy', '384': 'Ivory Coast', '388': 'Jamaica', '392': 'Japan',
            '400': 'Jordan', '398': 'Kazakhstan', '404': 'Kenya', '408': 'North Korea',
            '410': 'South Korea', '414': 'Kuwait', '417': 'Kyrgyzstan', '418': 'Laos',
            '422': 'Lebanon', '426': 'Lesotho', '430': 'Liberia', '434': 'Libya',
            '440': 'Lithuania', '442': 'Luxembourg', '450': 'Madagascar', '454': 'Malawi',
            '458': 'Malaysia', '466': 'Mali', '478': 'Mauritania', '484': 'Mexico',
            '496': 'Mongolia', '504': 'Morocco', '508': 'Mozambique', '516': 'Namibia',
            '524': 'Nepal', '528': 'Netherlands', '540': 'New Caledonia', '554': 'New Zealand',
            '558': 'Nicaragua', '562': 'Niger', '566': 'Nigeria', '578': 'Norway',
            '512': 'Oman', '586': 'Pakistan', '591': 'Panama', '598': 'Papua New Guinea',
            '600': 'Paraguay', '604': 'Peru', '608': 'Philippines', '616': 'Poland',
            '620': 'Portugal', '630': 'Puerto Rico', '634': 'Qatar', '642': 'Romania',
            '643': 'Russia', '646': 'Rwanda', '682': 'Saudi Arabia', '686': 'Senegal',
            '688': 'Serbia', '694': 'Sierra Leone', '702': 'Singapore',
            '703': 'Slovakia', '704': 'Vietnam', '705': 'Slovenia', '706': 'Somalia',
            '710': 'South Africa', '716': 'Zimbabwe', '724': 'Spain', '728': 'South Sudan',
            '729': 'Sudan', '740': 'Suriname', '748': 'Swaziland', '752': 'Sweden',
            '756': 'Switzerland', '760': 'Syria', '762': 'Tajikistan', '764': 'Thailand',
            '768': 'Togo', '780': 'Trinidad and Tobago', '788': 'Tunisia', '792': 'Turkey',
            '795': 'Turkmenistan', '800': 'Uganda', '804': 'Ukraine', '784': 'UAE',
            '826': 'United Kingdom', '834': 'Tanzania', '840': 'United States',
            '854': 'Burkina Faso', '858': 'Uruguay', '860': 'Uzbekistan',
            '862': 'Venezuela', '887': 'Yemen', '894': 'Zambia'
        };

        let geojson = { type: 'FeatureCollection', features: [] };

        // 加载 world-atlas topojson 数据
        try {
            const res = await fetch('third-party/data/countries-110m.json');
            const world = await res.json();
            geojson = topojson.feature(world, world.objects.countries);
            // 为每个国家添加名称
            geojson.features.forEach(f => {
                f.properties = f.properties || {};
                f.properties.name = nameMap[f.id] || f.id;
            });
            echarts.registerMap('world', geojson);
            console.log('世界地图加载成功，共', geojson.features.length, '个国家/地区');
        } catch (e) {
            console.error('世界地图数据加载失败：', e);
            echarts.registerMap('world', geojson);
        }

        // 初始化图表（等待布局完成后再渲染地球）
        requestAnimationFrame(function () {
            requestAnimationFrame(function () {
                initCharts();
                initUiAnimations();
                drawGlobe(geojson);
                drawWorldMap();
                startRealtimeUpdate();
            });
        });
    }

    document.readyState === 'loading'
        ? document.addEventListener('DOMContentLoaded', init)
        : init();

    window.addEventListener('resize', () => {
        requestAnimationFrame(redrawAllDonuts);
    });
})();

// ECharts 图表 — 风格源自 sc-datav Demo2
(function (global) {
    'use strict';

    const COLORS = ['#3061DB', '#BDCFFF', '#789EFF', '#91cfd4'];

    const chartInstances = [];

    function initChart(el) {
        if (!el || !global.echarts) return null;
        const inst = global.echarts.init(el, null, { renderer: 'canvas' });
        chartInstances.push(inst);
        return inst;
    }

    function resizeAll() {
        chartInstances.forEach((c) => c.resize());
    }

    /** Demo2 Chart2 — 双折线面积图（设备接入趋势） */
    function initTrendLineChart(containerId) {
        const el = document.getElementById(containerId);
        const chart = initChart(el);
        if (!chart) return;

        const xData = [];
        const data1 = [];
        const data2 = [];
        let v1 = 1200;
        let v2 = 980;
        for (let i = 0; i < 24; i++) {
            xData.push(String(i).padStart(2, '0') + ':00');
            v1 += (Math.random() - 0.42) * 180;
            v2 += (Math.random() - 0.48) * 150;
            v1 = Math.max(600, Math.min(3800, v1));
            v2 = Math.max(500, Math.min(3200, v2));
            data1.push(Math.round(v1));
            data2.push(Math.round(v2));
        }

        chart.setOption({
            backgroundColor: 'transparent',
            tooltip: {
                trigger: 'axis',
                backgroundColor: 'rgba(0,0,0,0.8)',
                borderColor: COLORS[1],
                borderWidth: 1,
                textStyle: { color: 'rgba(255,255,255,0.85)', fontSize: 11 },
            },
            legend: {
                right: 0,
                top: 0,
                itemWidth: 10,
                itemHeight: 2,
                textStyle: { color: COLORS[1], fontSize: 10 },
                data: ['今年', '去年'],
            },
            grid: { top: 28, bottom: 14, left: 40, right: 10, containLabel: true },
            dataZoom: {
                type: 'slider',
                show: false,
                realtime: true,
                startValue: 0,
                endValue: 8,
            },
            xAxis: {
                type: 'category',
                boundaryGap: false,
                data: xData,
                axisLine: { lineStyle: { color: 'rgba(255,255,255,0.1)' } },
                axisLabel: { color: 'rgba(255,255,255,0.55)', fontSize: 9, interval: 3 },
                axisTick: { show: false },
            },
            yAxis: {
                type: 'value',
                splitLine: { show: false },
                axisLine: { show: true, lineStyle: { color: 'rgba(255,255,255,0.1)' } },
                axisLabel: { color: 'rgba(255,255,255,0.55)', fontSize: 9 },
            },
            series: [
                {
                    name: '今年',
                    type: 'line',
                    smooth: true,
                    symbol: 'none',
                    itemStyle: { color: COLORS[0] },
                    areaStyle: {
                        color: {
                            type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
                            colorStops: [
                                { offset: 0, color: COLORS[0] },
                                { offset: 1, color: 'rgba(0,0,0,0.05)' },
                            ],
                        },
                    },
                    data: data1,
                },
                {
                    name: '去年',
                    type: 'line',
                    smooth: true,
                    symbol: 'none',
                    itemStyle: { color: COLORS[1] },
                    areaStyle: {
                        color: {
                            type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
                            colorStops: [
                                { offset: 0, color: COLORS[1] },
                                { offset: 1, color: 'rgba(255,255,255,0.05)' },
                            ],
                        },
                    },
                    data: data2,
                },
            ],
        });

        let zoomStart = 0;
        setInterval(() => {
            if (!chart || chart.isDisposed()) return;
            chart.dispatchAction({
                type: 'dataZoom',
                startValue: zoomStart,
                endValue: zoomStart + 8,
            });
            zoomStart = (zoomStart + 1) % (xData.length - 8);
        }, 2500);
    }

    /** Demo2 Chart3 — 渐变柱状图 + 象形底纹（数据流量） */
    function initFlowBarChart(containerId, dataPoints) {
        const el = document.getElementById(containerId);
        const chart = initChart(el);
        if (!chart) return;

        const values = dataPoints.map((d) => d.value);
        const xLabels = [];
        const now = new Date();
        for (let i = values.length - 1; i >= 0; i--) {
            const t = new Date(now - i * 60000);
            xLabels.push(
                String(t.getHours()).padStart(2, '0') + ':' +
                String(t.getMinutes()).padStart(2, '0')
            );
        }
        const barWidth = 10;

        chart.setOption({
            backgroundColor: 'transparent',
            tooltip: {
                trigger: 'axis',
                backgroundColor: 'rgba(0,0,0,0.8)',
                borderColor: COLORS[1],
                borderWidth: 1,
                textStyle: { color: 'rgba(255,255,255,0.85)', fontSize: 11 },
                axisPointer: { type: 'line', lineStyle: { type: 'dotted', color: COLORS[0] } },
            },
            grid: { top: '12%', bottom: '8%', left: 36, right: 6 },
            xAxis: {
                type: 'category',
                data: xLabels.filter((_, i) => i % 10 === 0),
                axisLine: { lineStyle: { color: 'rgba(255,255,255,0.1)' } },
                axisLabel: { color: 'rgba(255,255,255,0.55)', fontSize: 8, interval: 0 },
                axisTick: { show: false },
            },
            yAxis: {
                type: 'value',
                splitLine: { show: false },
                axisLine: { show: false },
                axisLabel: {
                    color: 'rgba(255,255,255,0.55)',
                    fontSize: 9,
                    formatter: (v) => (v >= 1000 ? v / 1000 + 'k' : v),
                },
            },
            series: [
                {
                    type: 'bar',
                    barWidth,
                    itemStyle: {
                        color: {
                            type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
                            colorStops: [
                                { offset: 0, color: COLORS[1] },
                                { offset: 1, color: COLORS[0] },
                            ],
                        },
                    },
                    data: values.filter((_, i) => i % 10 === 0),
                    z: 1,
                },
                {
                    type: 'pictorialBar',
                    symbol: 'rect',
                    symbolRepeat: true,
                    symbolSize: [barWidth, 3],
                    symbolMargin: 2,
                    itemStyle: { color: 'rgba(131,132,141,0.35)' },
                    data: values.filter((_, i) => i % 10 === 0),
                    z: 0,
                },
            ],
        });

        let tipIdx = 0;
        const seriesData = values.filter((_, i) => i % 10 === 0);
        setInterval(() => {
            if (!chart || chart.isDisposed()) return;
            chart.dispatchAction({
                type: 'showTip',
                seriesIndex: 0,
                dataIndex: tipIdx % seriesData.length,
            });
            tipIdx++;
        }, 2800);
    }

    /** Demo2 Chart1 迷你象形条 — 连接状态增长率 */
    function initConnectionPictorialChart(containerId) {
        const el = document.getElementById(containerId);
        const chart = initChart(el);
        if (!chart) return;

        const list = [
            { name: '在线率', value: 98.7 },
            { name: '环比增', value: 36 },
            { name: '同比增', value: 25 },
        ];
        const barWidth = 6;

        chart.setOption({
            backgroundColor: 'transparent',
            grid: { containLabel: true, top: 6, left: 2, bottom: 6, right: 44 },
            xAxis: { show: false, max: 100 },
            yAxis: {
                type: 'category',
                inverse: true,
                data: list.map((d) => d.name),
                axisLine: { show: false },
                axisTick: { show: false },
                axisLabel: { color: 'rgba(255,255,255,0.65)', fontSize: 9, margin: 8 },
            },
            series: [
                {
                    type: 'bar',
                    barWidth,
                    silent: true,
                    itemStyle: {
                        color: {
                            type: 'linear', x: 0, y: 0, x2: 1, y2: 0,
                            colorStops: [
                                { offset: 0, color: '#000' },
                                { offset: 1, color: COLORS[0] },
                            ],
                        },
                    },
                    data: list,
                    z: 1,
                },
                {
                    type: 'pictorialBar',
                    symbolRepeat: 'fixed',
                    symbolMargin: '25%',
                    symbol: 'rect',
                    symbolSize: barWidth,
                    itemStyle: { color: '#83848d' },
                    label: {
                        show: true,
                        position: 'right',
                        distance: 4,
                        color: COLORS[0],
                        fontSize: 9,
                        formatter: (p) => (p.name === '在线率' ? p.value + '%' : p.value + '%'),
                    },
                    data: list.map((d) => d.value),
                    z: 0,
                },
            ],
        });
    }

    global.DatavCharts = {
        initTrendLineChart,
        initFlowBarChart,
        initConnectionPictorialChart,
        resizeAll,
    };

    global.addEventListener('resize', resizeAll);
})(typeof window !== 'undefined' ? window : globalThis);

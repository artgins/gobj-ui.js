/***********************************************************************
 *          chart_samples.js
 *
 *      A sample of every kind of chart of C_YUI_CHART: what the demo
 *      shows, and what the tests of the kinds lay out. Pure data, the
 *      same at every load (a seeded generator): no import.
 *
 *      An entry: {kind, title, unit, height, options, data}.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/

/*  mulberry32: the samples are the same at every load  */
function rng(seed)
{
    return () => {
        seed |= 0;
        seed = seed + 0x6D2B79F5 | 0;
        let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
}

const T0 = 1766188800;      /*  2025-12-20 00:00:00 UTC, in seconds  */

function cpu_rows(n, step)
{
    let r = rng(1);
    let v = 50;
    let rows = [];
    for(let i = 0; i < n; i++) {
        v = Math.min(94, Math.max(6, v + (r() - 0.5) * 7 + (50 - v) * 0.01));
        rows.push({tm: T0 + i * step, cpu: Math.round(v * 10) / 10});
    }
    return rows;
}

function latency_rows()
{
    let r = rng(7);
    let rows = [];
    for(let i = 0; i < 110; i++) {
        let p50 = 34 + 9 * Math.sin(i / 14) + r() * 4;
        let p95 = p50 + 16 + r() * 6 + (i > 60 && i < 72? 18 : 0);
        let p99 = p95 + 10 + r() * 12 + (i > 60 && i < 72? 14 : 0);
        rows.push({tm: T0 + i * 60, p50: Math.round(p50), p95: Math.round(p95), p99: Math.round(p99)});
    }
    return rows;
}

function http_rows()
{
    let r = rng(3);
    let rows = [];
    for(let i = 0; i < 18; i++) {
        let total = 620 + r() * 400;
        let e5 = (i === 11 || i === 12? 0.22 : 0.02 + r() * 0.03) * total;
        let e4 = (0.06 + r() * 0.06) * total;
        rows.push({tm: T0 + i * 300, ok: Math.round(total - e4 - e5), e4: Math.round(e4), e5: Math.round(e5)});
    }
    return rows;
}

function traffic_rows()
{
    let r = rng(13);
    let rows = [];
    for(let i = 0; i < 48; i++) {
        rows.push({
            tm: T0 + i * 1800,
            web: Math.round(40 + 25 * Math.sin(i / 7) + r() * 8),
            api: Math.round(28 + 12 * Math.cos(i / 9) + r() * 6),
            mqtt: Math.round(14 + r() * 5),
        });
    }
    return rows;
}

function latency_heatmap()
{
    let r = rng(21);
    let cols = 60;
    let buckets = ["10 ms", "20", "40", "80", "160", "320", "640", "1 s"];
    let values = buckets.map(() => new Array(cols).fill(0));
    for(let i = 0; i < cols; i++) {
        let center = 2 + 1.2 * Math.sin(i / 9) + (i > 38 && i < 47? 3 : 0);
        for(let j = 0; j < buckets.length; j++) {
            values[buckets.length - 1 - j][i] = Math.round(100 * Math.exp(-((j - center) ** 2) / 3) * (0.75 + r() * 0.25));
        }
    }
    let labels = [];
    for(let i = 0; i < cols; i++) {
        labels.push(i === 0? "−1 h" : (i === cols - 1? "now" : String(i - cols + 1)));
    }
    return {rows: buckets.slice().reverse(), cols: labels, values: values};
}

function scatter_items(n)
{
    let r = rng(9);
    let items = [];
    for(let i = 0; i < n; i++) {
        let u = Math.pow(r(), 1.6);
        items.push({
            x: Math.round(u * 900 + 20),
            y: Math.round(Math.max(2, 12 + u * 160 + (r() + r() + r() - 1.5) * 60)),
        });
    }
    [[120, 480], [210, 410], [380, 520], [90, 350]].forEach((p, i) => {
        items.push({x: p[0], y: p[1], state: "down", label: "outlier " + (i + 1)});
    });
    return items;
}

function grid_items(n)
{
    let r = rng(5);
    let items = [];
    for(let i = 0; i < n; i++) {
        let v = r();
        items.push({
            label: "node-" + String(i + 1).padStart(2, "0"),
            state: v > 0.96? "down" : (v > 0.88? "warn" : "ok"),
        });
    }
    return items;
}

function calendar_items()
{
    let r = rng(31);
    let items = [];
    for(let day = 0; day < 120; day++) {
        let date = new Date((T0 - (119 - day) * 86400) * 1000).toISOString().slice(0, 10);
        let weekday = new Date(date + "T00:00:00Z").getUTCDay();
        items.push({date: date, value: Math.round((weekday === 0 || weekday === 6? 4 : 22) + r() * 18)});
    }
    return items;
}

function response_times(n)
{
    let r = rng(17);
    let values = [];
    for(let i = 0; i < n; i++) {
        values.push(Math.round(40 + 260 * Math.pow(r(), 2.4) + r() * 30));
    }
    return values;
}

function spark(seed)
{
    let r = rng(seed);
    let y = 9;
    let points = [];
    for(let i = 0; i < 16; i++) {
        y = Math.min(15, Math.max(2, y + (r() - 0.5) * 7));
        points.push(Math.round(y * 10) / 10);
    }
    return points;
}

const CHART_SAMPLES = [
    {
        section: "snapshots",
        charts: [
            {kind: "kpi", title: "uptime", data: {label: "last 30 days", value: 99.94, unit: "%", delta: 0.02}},
            {kind: "sparkline", title: "requests", data: {value: 1420, unit: "/s", points: [92, 82, 72, 80, 56, 36, 58, 70].map((v) => 100 - v)}},
            {
                kind: "gauge", title: "memory in use", unit: "%",
                options: {zones: [{upto: 60, state: "ok"}, {upto: 85, state: "warn"}, {upto: 100, state: "down"}]},
                data: {value: 72, min: 0, max: 100, label: "RAM"},
            },
            {kind: "gauge", title: "disk in use", unit: "GB", data: {value: 750, min: 0, max: 1000, label: "of 1000 GB"}},
            {kind: "bullet", title: "revenue against target", data: {label: "Q4", value: 230, target: 252, ranges: [112, 196], max: 280, unit: "k€"}},
            {
                kind: "donut", title: "disk by volume", unit: "GB",
                data: [{label: "db", value: 480}, {label: "logs", value: 290}, {label: "backups", value: 130}, {label: "tmp", value: 80}],
            },
            {
                kind: "bars", title: "errors by service", options: {horizontal: true},
                data: [{label: "gateway", value: 190, state: "down"}, {label: "auth", value: 95, state: "warn"}, {label: "mqtt", value: 48}],
            },
            {
                kind: "bars", title: "answers by latency",
                data: [{label: "<50 ms", value: 44}, {label: "100 ms", value: 84}, {label: "200 ms", value: 56}, {label: ">300 ms", value: 24}],
            },
            {kind: "histogram", title: "response time", unit: "ms", options: {bins: 24}, data: response_times(4000)},
            {
                kind: "boxplot", title: "latency by service", unit: "ms",
                data: [
                    {label: "api", min: 30, q1: 92, median: 132, q3: 180, max: 215, outliers: [282]},
                    {label: "db", values: response_times(300)},
                ],
            },
            {
                kind: "heatmap", title: "load by node",
                options: {thresholds: [{upto: 0.4, state: "info"}, {upto: 0.75, state: "warn"}, {upto: 1, state: "down"}]},
                data: {
                    rows: ["node 1", "node 2", "node 3"],
                    cols: ["00 h", "06 h", "12 h", "18 h"],
                    values: [[0.2, 0.55, 0.9, 0.5], [0.1, 0.2, 0.5, 0.15], [0.45, 0.85, 1, 0.8]],
                },
            },
            {
                kind: "radar", title: "health of the service", options: {max: 100},
                data: {
                    axes: ["cpu", "memory", "disk", "network", "errors", "latency"],
                    series: [
                        {label: "today", values: [72, 64, 48, 81, 22, 55]},
                        {label: "last week", values: [58, 60, 45, 62, 35, 70]},
                    ],
                },
            },
        ],
    },
    {
        section: "state in time",
        charts: [
            {kind: "line", title: "processor in use", unit: "%", options: {area: true, last_label: true, y_min: 0, y_max: 100}, data: cpu_rows(400, 3)},
            {
                kind: "line", title: "load after a deploy", height: 190,
                options: {
                    series: [{id: "cpu", label: "cpu"}],
                    events: [{x: T0 + 150 * 3, label: "deploy 7.0", color: "#8b5cf6"}, {x: T0 + 300 * 3, label: "restart", color: "#b8620a"}],
                },
                data: cpu_rows(400, 3),
            },
            {
                kind: "band", title: "latency by percentile", unit: "ms",
                options: {line: "p50", bands: [{lo: "p50", hi: "p95"}, {lo: "p95", hi: "p99"}]},
                data: latency_rows(),
            },
            {
                kind: "area", title: "traffic by service",
                options: {series: [{id: "web", label: "web"}, {id: "api", label: "api"}, {id: "mqtt", label: "mqtt"}]},
                data: traffic_rows(),
            },
            {
                kind: "stacked_bars", title: "http answers",
                options: {series: [{id: "ok", label: "2xx", state: "ok"}, {id: "e4", label: "4xx", state: "warn"}, {id: "e5", label: "5xx", state: "down"}]},
                data: http_rows(),
            },
            {
                kind: "state_timeline", title: "state of the services", options: {from: T0, to: T0 + 86400},
                data: [
                    {label: "api", spans: [
                        {from: T0, to: T0 + 49000, state: "ok"}, {from: T0 + 49000, to: T0 + 56200, state: "warn", text: "degraded"},
                        {from: T0 + 56200, to: T0 + 86400, state: "ok"}]},
                    {label: "db", spans: [
                        {from: T0, to: T0 + 31000, state: "ok"}, {from: T0 + 31000, to: T0 + 37000, state: "down", text: "down"},
                        {from: T0 + 37000, to: T0 + 44500, state: "warn", text: "recovering"}, {from: T0 + 44500, to: T0 + 86400, state: "ok"}]},
                    {label: "mqtt", spans: [{from: T0, to: T0 + 86400, state: "ok"}]},
                ],
            },
            {kind: "heatmap", title: "latency in the last hour", data: latency_heatmap()},
            {kind: "calendar", title: "deploys by day", data: calendar_items()},
            {
                kind: "waterfall", title: "memory since the start", unit: "MB", options: {total: "now"},
                data: [{label: "start", value: 420}, {label: "cache", value: 180}, {label: "sessions", value: 95},
                       {label: "gc", value: -140}, {label: "queues", value: 60}],
            },
        ],
    },
    {
        section: "relations and shares",
        charts: [
            {kind: "status_grid", title: "state of the nodes", data: grid_items(75)},
            {kind: "scatter", title: "latency by size of the answer", options: {x_label: "size (kB)", y_label: "latency (ms)"}, data: scatter_items(420)},
            {
                kind: "topology", title: "path of the data",
                data: {
                    nodes: [
                        {id: "gateway", state: "ok"}, {id: "auth", state: "ok"}, {id: "api", state: "warn"},
                        {id: "mqtt", state: "down"}, {id: "db", state: "ok"},
                    ],
                    edges: [
                        {from: "gateway", to: "auth", state: "ok"}, {from: "gateway", to: "api", state: "ok"},
                        {from: "auth", to: "mqtt", state: "ok"}, {from: "api", to: "db", state: "warn"},
                        {from: "api", to: "mqtt", state: "down"},
                    ],
                },
            },
            {
                kind: "treemap", title: "disk by directory", unit: "GB",
                data: [{label: "db", value: 480}, {label: "logs", value: 290}, {label: "backups", value: 130}, {label: "tmp", value: 80}],
            },
            {
                kind: "topn", title: "processor by yuno", unit: "%", options: {max: 100},
                data: [
                    {label: "yuno_gate", value: 82, points: spark(17)}, {label: "yuno_db", value: 61, points: spark(18)},
                    {label: "yuno_mqtt", value: 37, points: spark(19)}, {label: "yuno_logs", value: 18, points: spark(20)},
                ],
            },
            {
                kind: "funnel", title: "frames from the field to the store",
                data: [{label: "received", value: 12400}, {label: "decoded", value: 11900}, {label: "valid", value: 9800}, {label: "stored", value: 9650}],
            },
            {
                kind: "sankey", title: "energy from source to use", unit: "kWh", height: 200,
                data: {
                    nodes: [
                        {id: "grid", label: "grid"}, {id: "solar", label: "solar"}, {id: "site", label: "site"},
                        {id: "hvac", label: "hvac"}, {id: "light", label: "lighting"}, {id: "it", label: "servers"},
                    ],
                    links: [
                        {from: "grid", to: "site", value: 620}, {from: "solar", to: "site", value: 280},
                        {from: "site", to: "hvac", value: 410}, {from: "site", to: "light", value: 170},
                        {from: "site", to: "it", value: 320},
                    ],
                },
            },
        ],
    },
];

export {
    CHART_SAMPLES,
    T0,
    rng,
    cpu_rows,
    scatter_items,
    grid_items,
};

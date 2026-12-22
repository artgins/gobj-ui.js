/***********************************************************************
 *          yui_chart_kinds.js
 *
 *      The kinds of chart of C_YUI_CHART.
 *
 *      A kind is a PURE function: its data, its options, the box in
 *      pixels and the environment in, a scene out (yui_chart_scene.js).
 *      No DOM, no gobj: a kind is tested by reading its marks, and an
 *      app adds its own with yui_chart_register_kind(). The few words a
 *      kind writes itself (the names of the five numbers of a box, the
 *      target of a bullet) go through t(), so an app that mounts the
 *      chart has their keys in its locales.
 *
 *          layout(data, options, box, env) -> marks
 *
 *              box     {w, h}
 *              env     {ink, fmt(v), fmt_time(seconds, span), memo}
 *                      (yui_chart_env()); `memo` is an object the chart
 *                      empties when the data changes: a kind keeps there
 *                      what it works out of the data alone
 *
 *      The kinds, each with the data it takes:
 *
 *        Rows (an array of records, as a topic gives them; `x` names
 *        the field of the X, "tm" when omitted, in seconds; `series`
 *        is [{id, label, color}], every other field when omitted):
 *
 *          line            lines; `area: true` fills under them
 *          area            the series stacked
 *          band            `bands: [{lo, hi}]` between fields, `line`
 *          stacked_bars    one bar per row, the series stacked
 *
 *        Items ([{label, value, state, color}]):
 *
 *          bars            `horizontal: true` lays them down
 *          donut           `inner: 0` makes a pie
 *          treemap, funnel, waterfall
 *          topn            + `points: [...]`, a sparkline per row
 *          status_grid     [{label, state}], one cell each
 *          boxplot         [{label, min, q1, median, q3, max, outliers}]
 *                          or [{label, values: [...]}]
 *          scatter         [{x, y, state, label}]
 *          state_timeline  [{label, spans: [{from, to, state}]}]
 *          calendar        [{date: "2026-12-20", value}]
 *          histogram       [number, ...], binned here (`bins`)
 *
 *        One object:
 *
 *          kpi             {label, value, unit, delta, state}
 *          sparkline       {value, unit, points: [...]}
 *          gauge           {value, min, max, label}; `zones`
 *          bullet          {value, target, max, ranges: [...], label}
 *          heatmap         {rows: [...], cols: [...], values: [[...]]}
 *          radar           {axes: [...], series: [{label, values}]}
 *          topology        {nodes: [{id, label, state}], edges: [{from, to}]}
 *          sankey          {nodes: [{id, label}], links: [{from, to, value}]}
 *
 *      The README ("Charts") has an example of each.
 *
 *      A kind that cannot draw its data throws an Error that says why:
 *      the chart logs it once and shows "no data".
 *
 *      Speed is part of the contract of a kind: nothing per item where
 *      a mark of many will do ("rects", "dots", "xhit"), and a series
 *      of more points than pixels is cut to the lowest and the highest
 *      of each pixel, so its cost is the width of the chart.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {t} from "i18next";
import {yui_chart_color, RAMP_STEPS} from "./yui_chart_ink.js";

const FONT_SMALL = 10;
const FONT_NORMAL = 11;
const CHAR_W = 0.56;        /*  the mean width of a character, in its size  */

/*  The most a chart whose size comes from its data or its options takes: the
 *  days of a calendar (ten years), the cells of a heatmap and the classes of
 *  a histogram. Over it the kind throws, and the chart says it: one date of
 *  the year 20226 asked for 6.6 million days.  */
const CALENDAR_DAYS_MAX = 3700;
const HEATMAP_CELLS_MAX = 4000000;
const HISTOGRAM_BINS_MAX = 10000;

/*  The kinds, by name  */
const KINDS = {};




                    /***************************
                     *      Helpers
                     ***************************/




function is_number(v)
{
    return typeof v === "number" && isFinite(v);
}

function text_w(s, size)
{
    return String(s).length * size * CHAR_W;
}

function clip_text(s, size, max_w)
{
    s = String(s);
    if(text_w(s, size) <= max_w) {
        return s;
    }
    let n = Math.floor(max_w / (size * CHAR_W));
    return (n < 2)? "" : s.slice(0, n - 1) + "…";
}

function longest(labels)
{
    let best = "";
    for(let i = 0; i < labels.length; i++) {
        let s = String(labels[i]);
        if(s.length > best.length) {
            best = s;
        }
    }
    return best;
}

function text(x, y, s, fill, size, anchor, weight)
{
    return {t: "text", x: x, y: y, s: String(s), fill: fill, size: size || FONT_NORMAL,
            anchor: anchor || "start", weight: weight};
}

/************************************************************
 *  The ticks of an axis: round numbers that hold lo and hi.
 ************************************************************/
function nice_ticks(lo, hi, count)
{
    if(!is_number(lo) || !is_number(hi)) {
        lo = 0;
        hi = 1;
    }
    if(!(hi > lo)) {
        hi = lo + (lo === 0? 1 : Math.abs(lo));
    }
    let raw = (hi - lo) / Math.max(1, count);
    let mag = Math.pow(10, Math.floor(Math.log10(raw)));
    let norm = raw / mag;
    let step = (norm < 1.5? 1 : (norm < 3? 2 : (norm < 7? 5 : 10))) * mag;
    let t0 = Math.floor(lo / step + 1e-9) * step;
    let t1 = Math.ceil(hi / step - 1e-9) * step;
    let ticks = [];
    for(let i = 0; i < 100; i++) {
        let v = t0 + i * step;
        if(v > t1 + step / 2) {
            break;
        }
        ticks.push(Math.abs(v) < step * 1e-9? 0 : v);
    }
    return {min: t0, max: t1, step: step, ticks: ticks};
}

/************************************************************
 *  The frame of a chart with a vertical axis of values: its
 *  plot, its grid and its labels.
 *
 *      o: {top, right, bottom}     room asked around the plot
 ************************************************************/
function cartesian(box, lo, hi, env, o)
{
    o = o || {};
    let nt = nice_ticks(lo, hi, box.h < 110? 2 : 4);
    let labels = nt.ticks.map((v) => env.fmt(v));
    let left = Math.min(box.w * 0.35, text_w(longest(labels), FONT_SMALL) + 10);
    let x0 = left;
    let x1 = box.w - (o.right !== undefined? o.right : 8);
    let y0 = (o.top !== undefined? o.top : 8);
    let y1 = box.h - (o.bottom !== undefined? o.bottom : 18);
    let span = nt.max - nt.min;
    let marks = [];
    for(let i = 0; i < nt.ticks.length; i++) {
        let y = Math.round(y1 - (nt.ticks[i] - nt.min) / span * (y1 - y0)) + 0.5;
        marks.push({t: "line", x1: x0, y1: y, x2: x1, y2: y, stroke: env.ink.grid, sw: 1});
        marks.push(text(x0 - 5, y + 3, labels[i], env.ink.muted, FONT_SMALL, "end"));
    }
    return {
        x0: x0, x1: x1, y0: y0, y1: y1,
        min: nt.min, max: nt.max,
        Y: (v) => y1 - (v - nt.min) / span * (y1 - y0),
        marks: marks,
    };
}

/************************************************************
 *  The series of a chart of rows: the ones the host named,
 *  or every numeric field of the first row but the X.
 ************************************************************/
function series_of(rows, o, xf, ink)
{
    let list = Array.isArray(o.series)? o.series : null;
    if(!list) {
        list = [];
        let first = rows[0] || {};
        for(let k in first) {
            if(k !== xf && is_number(first[k])) {
                list.push({id: k});
            }
        }
    }
    return list.map((s, i) => ({
        id: s.id,
        label: (s.label !== undefined)? String(s.label) : String(s.id),
        color: yui_chart_color(s, i, ink),
    }));
}

/************************************************************
 *  The rows as columns of numbers: one pass over the records,
 *  kept in env.memo until the data changes. A value that is
 *  no number is NaN.
 ************************************************************/
function columns(rows, xf, ids, env)
{
    let key = xf + "|" + ids.join("|");
    let memo = env.memo;
    if(memo && memo.cols && memo.cols_key === key && memo.cols.n === rows.length) {
        return memo.cols;
    }
    let n = rows.length;
    let x = new Float64Array(n);
    let ys = ids.map(() => new Float64Array(n));
    let has_x = n > 0 && is_number(rows[0][xf]);
    for(let i = 0; i < n; i++) {
        let row = rows[i];
        x[i] = has_x? row[xf] : i;
        for(let k = 0; k < ids.length; k++) {
            let v = row[ids[k]];
            ys[k][i] = is_number(v)? v : NaN;
        }
    }
    let cols = {n: n, x: x, ys: ys, has_x: has_x};
    if(memo) {
        memo.cols = cols;
        memo.cols_key = key;
    }
    return cols;
}

function column_extent(col, n, acc)
{
    let lo = acc? acc[0] : Infinity;
    let hi = acc? acc[1] : -Infinity;
    for(let i = 0; i < n; i++) {
        let v = col[i];
        if(v < lo) {
            lo = v;
        }
        if(v > hi) {
            hi = v;
        }
    }
    return [lo, hi];
}

/************************************************************
 *  The points of a line. With more points than twice the
 *  pixels of the plot, each pixel column gives its lowest
 *  and its highest value, in the order they come: the line
 *  on the screen is the same, and its cost is the width.
 *  A row with no X or no Y is left out. Rows not sorted by X
 *  are drawn in their order, as with no cut.
 ************************************************************/
function line_points(x, y, n, X, Y, x0, plot_w)
{
    if(n <= plot_w * 2) {
        let pts = new Float32Array(2 * n);
        let len = 0;
        for(let i = 0; i < n; i++) {
            if(y[i] === y[i] && x[i] === x[i]) {
                pts[2 * len] = X(x[i]);
                pts[2 * len + 1] = Y(y[i]);
                len++;
            }
        }
        return {pts: pts, n: len};
    }

    let pts = new Float32Array(4 * (Math.ceil(plot_w) + 2));
    let len = 0;
    let bucket = null;
    let lo = 0;
    let hi = 0;
    let lo_i = -1;
    let hi_i = -1;
    let px = 0;
    let put = function(py) {
        if(2 * len + 2 > pts.length) {
            /*  Rows not sorted by X come back to a pixel already passed  */
            let more = new Float32Array(2 * pts.length);
            more.set(pts);
            pts = more;
        }
        pts[2 * len] = px;
        pts[2 * len + 1] = py;
        len++;
    };
    let flush = function() {
        if(lo_i < 0) {
            return;
        }
        let first = (lo_i <= hi_i)? lo : hi;
        let second = (lo_i <= hi_i)? hi : lo;
        put(Y(first));
        if(second !== first) {
            put(Y(second));
        }
    };
    for(let i = 0; i < n; i++) {
        let v = y[i];
        if(v !== v || x[i] !== x[i]) {
            continue;
        }
        let xp = X(x[i]);
        let b = Math.floor(xp - x0);
        if(b !== bucket) {
            flush();
            bucket = b;
            px = xp;
            lo = v;
            hi = v;
            lo_i = i;
            hi_i = i;
        } else {
            if(v < lo) {
                lo = v;
                lo_i = i;
            }
            if(v > hi) {
                hi = v;
                hi_i = i;
            }
        }
    }
    flush();
    return {pts: pts, n: len};
}

/************************************************************
 *  The labels of the X of a chart of rows, and the marks of
 *  its events ({x, label, color}): a dashed line and a pill.
 ************************************************************/
function x_axis_marks(c, cart, X, o, box, env)
{
    let marks = [];
    let n = c.n;
    if(n < 1) {
        return marks;
    }
    let xmin = c.x[0];
    let xmax = c.x[n - 1];
    let as_time = c.has_x && o.x_time !== false;
    let fmt_x = (v) => as_time? env.fmt_time(v, xmax - xmin) : env.fmt(v);
    if(c.has_x) {
        let y = box.h - 4;
        marks.push(text(cart.x0, y, fmt_x(xmin), env.ink.muted, FONT_SMALL, "start"));
        if(xmax > xmin) {
            marks.push(text(cart.x1, y, fmt_x(xmax), env.ink.muted, FONT_SMALL, "end"));
            if(cart.x1 - cart.x0 > 260) {
                let mid = (xmin + xmax) / 2;
                marks.push(text((cart.x0 + cart.x1) / 2, y, fmt_x(mid), env.ink.muted, FONT_SMALL, "middle"));
            }
        }
    }
    let events = Array.isArray(o.events)? o.events : [];
    for(let i = 0; i < events.length; i++) {
        let ev = events[i];
        if(!is_number(ev.x) || ev.x < xmin || ev.x > xmax) {
            continue;
        }
        let x = Math.round(X(ev.x)) + 0.5;
        let color = yui_chart_color(ev, i + 3, env.ink);
        let label = String(ev.label || "");
        marks.push({t: "line", x1: x, y1: cart.y0 - 2, x2: x, y2: cart.y1, stroke: color, sw: 1.5, dash: [3, 3]});
        if(label) {
            let w = text_w(label, FONT_SMALL) + 12;
            let px = Math.min(Math.max(x - w / 2, 0), box.w - w);
            marks.push({t: "rect", x: px, y: cart.y0 - 17, w: w, h: 15, rx: 7.5, fill: color,
                        d: {label: label, text: fmt_x(ev.x)}});
            marks.push(text(px + w / 2, cart.y0 - 6, label, "#ffffff", FONT_SMALL, "middle", 600));
        }
    }
    return marks;
}

/************************************************************
 *  The mark that finds the row under the pointer of a chart
 *  of rows, and its datum: the X and the value of each series.
 ************************************************************/
function rows_hit(c, cart, series, o, env, dots)
{
    let n = c.n;
    let xmin = c.x[0];
    let xmax = c.x[n - 1];
    let as_time = c.has_x && o.x_time !== false;
    return {
        t: "xhit",
        x0: cart.x0, y0: cart.y0, x1: cart.x1, y1: cart.y1,
        n: n, xv: c.x, xmin: xmin, xmax: xmax,
        dots: dots,
        d: (i) => ({
            index: i,
            x: c.x[i],
            label: as_time? env.fmt_time(c.x[i], 0) : env.fmt(c.x[i]),
            rows: series.map((s, k) => [s.label, env.fmt(c.ys[k][i]), s.color]),
        }),
    };
}




                    /***************************
                     *      Kinds of rows
                     ***************************/




/************************************************************
 *  line: one line per series. `area` fills under each one.
 *  `last_label` writes the last value of the first series
 *  at the right of the plot.
 ************************************************************/
function layout_line(rows, o, box, env)
{
    let ink = env.ink;
    let xf = o.x || "tm";
    let series = series_of(rows, o, xf, ink);
    let c = columns(rows, xf, series.map((s) => s.id), env);
    let n = c.n;
    if(!series.length || n < 1) {
        return [];
    }

    let ext = null;
    for(let k = 0; k < series.length; k++) {
        ext = column_extent(c.ys[k], n, ext);
    }
    let lo = is_number(o.y_min)? o.y_min : (o.area? Math.min(0, ext[0]) : ext[0]);
    let hi = is_number(o.y_max)? o.y_max : ext[1];
    let last_text = "";
    if(o.last_label) {
        let last = c.ys[0][n - 1];
        last_text = (last === last)? env.fmt(last) + (o.unit? " " + o.unit : "") : "";
    }
    let cart = cartesian(box, lo, hi, env, {
        top: Array.isArray(o.events) && o.events.length? 22 : 8,
        right: last_text? text_w(last_text, 12) + 14 : 8,
    });
    let xmin = c.x[0];
    let xspan = c.x[n - 1] - xmin;
    let plot_w = cart.x1 - cart.x0;
    let X = (xspan > 0)? ((v) => cart.x0 + (v - xmin) / xspan * plot_w) : (() => cart.x0 + plot_w / 2);

    let marks = cart.marks;
    for(let k = 0; k < series.length; k++) {
        let line = line_points(c.x, c.ys[k], n, X, cart.Y, cart.x0, plot_w);
        if(line.n < 1) {
            continue;
        }
        if(o.area && line.n > 1) {
            let base = cart.Y(Math.max(cart.min, Math.min(0, cart.max)));
            let pts = new Float32Array(2 * (line.n + 2));
            pts.set(line.pts.subarray(0, 2 * line.n));
            pts[2 * line.n] = line.pts[2 * (line.n - 1)];
            pts[2 * line.n + 1] = base;
            pts[2 * line.n + 2] = line.pts[0];
            pts[2 * line.n + 3] = base;
            marks.push({t: "path", pts: pts, closed: true, fill: series[k].color, o: 0.16});
        }
        if(line.n === 1) {
            marks.push({t: "circle", cx: line.pts[0], cy: line.pts[1], r: 2.5, fill: series[k].color});
        } else {
            marks.push({t: "path", pts: line.pts, n: line.n, stroke: series[k].color, sw: (o.width || 2)});
        }
    }
    if(last_text) {
        let y = cart.Y(c.ys[0][n - 1]);
        marks.push({t: "circle", cx: X(c.x[n - 1]), cy: y, r: 3.5, fill: series[0].color, stroke: ink.surface, sw: 1.5});
        marks.push(text(box.w - 2, Math.min(Math.max(y + 4, 12), box.h - 6), last_text, ink.text, 12, "end", 700));
    }
    marks.push(...x_axis_marks(c, cart, X, o, box, env));
    marks.push(rows_hit(c, cart, series, o, env, (i) => {
        let dots = [];
        for(let k = 0; k < series.length; k++) {
            let v = c.ys[k][i];
            if(v === v) {
                dots.push([cart.Y(v), series[k].color]);
            }
        }
        return dots;
    }));
    return marks;
}

/************************************************************
 *  The indexes of at most `max` rows, evenly spread: the
 *  rows of a stacked chart, where the lowest and the highest
 *  of a pixel are of no use.
 ************************************************************/
function sample_indexes(n, max)
{
    let stride = Math.max(1, Math.ceil(n / Math.max(1, max)));
    let idx = [];
    for(let i = 0; i < n; i += stride) {
        idx.push(i);
    }
    if(idx[idx.length - 1] !== n - 1) {
        idx.push(n - 1);
    }
    return idx;
}

/************************************************************
 *  area: the series stacked, the first at the bottom.
 ************************************************************/
function layout_area(rows, o, box, env)
{
    let ink = env.ink;
    let xf = o.x || "tm";
    let series = series_of(rows, o, xf, ink);
    let c = columns(rows, xf, series.map((s) => s.id), env);
    let n = c.n;
    if(!series.length || n < 2) {
        return [];
    }
    let idx = sample_indexes(n, box.w);
    let m = idx.length;
    let cum = [new Float64Array(m)];
    let top = 0;
    for(let k = 0; k < series.length; k++) {
        let level = new Float64Array(m);
        for(let j = 0; j < m; j++) {
            let v = c.ys[k][idx[j]];
            level[j] = cum[k][j] + ((v === v && v > 0)? v : 0);
            if(level[j] > top) {
                top = level[j];
            }
        }
        cum.push(level);
    }
    let cart = cartesian(box, 0, is_number(o.y_max)? o.y_max : top, env, {
        top: Array.isArray(o.events) && o.events.length? 22 : 8,
    });
    let xmin = c.x[0];
    let xspan = c.x[n - 1] - xmin;
    let plot_w = cart.x1 - cart.x0;
    let X = (xspan > 0)? ((v) => cart.x0 + (v - xmin) / xspan * plot_w) : (() => cart.x0 + plot_w / 2);

    let marks = cart.marks;
    for(let k = 0; k < series.length; k++) {
        let pts = new Float32Array(4 * m);
        for(let j = 0; j < m; j++) {
            let x = X(c.x[idx[j]]);
            pts[2 * j] = x;
            pts[2 * j + 1] = cart.Y(cum[k + 1][j]);
            pts[2 * (2 * m - 1 - j)] = x;
            pts[2 * (2 * m - 1 - j) + 1] = cart.Y(cum[k][j]);
        }
        marks.push({t: "path", pts: pts, closed: true, fill: series[k].color, o: 0.8});
    }
    marks.push(...x_axis_marks(c, cart, X, o, box, env));
    marks.push(rows_hit(c, cart, series, o, env, null));
    return marks;
}

/************************************************************
 *  band: the room between two fields, as many times as
 *  `bands` says ([{lo, hi}], the widest last), and a line
 *  (`line`, the field).
 ************************************************************/
function layout_band(rows, o, box, env)
{
    let ink = env.ink;
    let xf = o.x || "tm";
    let bands = Array.isArray(o.bands)? o.bands : [];
    let ids = [];
    let add = function(id) {
        if(id !== undefined && ids.indexOf(id) < 0) {
            ids.push(id);
        }
    };
    add(o.line);
    bands.forEach((b) => {
        add(b.lo);
        add(b.hi);
    });
    if(!ids.length) {
        return [];
    }
    let labels = o.labels || {};
    let color = yui_chart_color(o, 0, ink);
    let series = ids.map((id) => ({id: id, label: String(labels[id] || id), color: color}));
    let c = columns(rows, xf, ids, env);
    let n = c.n;
    if(n < 2) {
        return [];
    }
    let ext = null;
    for(let k = 0; k < ids.length; k++) {
        ext = column_extent(c.ys[k], n, ext);
    }
    let last = ids.map((id, k) => env.fmt(c.ys[k][n - 1]));
    let right = o.last_label === false? 8 : text_w(longest(series.map((s, k) => s.label + " " + last[k])), FONT_SMALL) + 10;
    let cart = cartesian(box, is_number(o.y_min)? o.y_min : Math.min(0, ext[0]),
                         is_number(o.y_max)? o.y_max : ext[1], env, {
        top: Array.isArray(o.events) && o.events.length? 22 : 8,
        right: right,
    });
    let xmin = c.x[0];
    let xspan = c.x[n - 1] - xmin;
    let plot_w = cart.x1 - cart.x0;
    let X = (xspan > 0)? ((v) => cart.x0 + (v - xmin) / xspan * plot_w) : (() => cart.x0 + plot_w / 2);
    let idx = sample_indexes(n, plot_w);
    let m = idx.length;

    let marks = cart.marks;
    for(let b = bands.length - 1; b >= 0; b--) {
        let lo = c.ys[ids.indexOf(bands[b].lo)];
        let hi = c.ys[ids.indexOf(bands[b].hi)];
        let pts = new Float32Array(4 * m);
        for(let j = 0; j < m; j++) {
            let x = X(c.x[idx[j]]);
            pts[2 * j] = x;
            pts[2 * j + 1] = cart.Y(hi[idx[j]]);
            pts[2 * (2 * m - 1 - j)] = x;
            pts[2 * (2 * m - 1 - j) + 1] = cart.Y(lo[idx[j]]);
        }
        marks.push({t: "path", pts: pts, closed: true, fill: color, o: 0.34 / (b + 1)});
    }
    if(o.line !== undefined) {
        let line = line_points(c.x, c.ys[0], n, X, cart.Y, cart.x0, plot_w);
        marks.push({t: "path", pts: line.pts, n: line.n, stroke: color, sw: 2});
    }
    if(o.last_label !== false) {
        for(let k = 0; k < ids.length; k++) {
            let v = c.ys[k][n - 1];
            if(v === v) {
                marks.push(text(cart.x1 + 4, cart.Y(v) + 3, series[k].label + " " + last[k], ink.muted, FONT_SMALL));
            }
        }
    }
    marks.push(...x_axis_marks(c, cart, X, o, box, env));
    marks.push(rows_hit(c, cart, series, o, env, null));
    return marks;
}

/************************************************************
 *  stacked_bars: a bar per row, its series one over another.
 ************************************************************/
function layout_stacked_bars(rows, o, box, env)
{
    let ink = env.ink;
    let xf = o.x || "tm";
    let series = series_of(rows, o, xf, ink);
    let c = columns(rows, xf, series.map((s) => s.id), env);
    let n = c.n;
    let ns = series.length;
    if(!ns || n < 1) {
        return [];
    }
    let top = 0;
    for(let i = 0; i < n; i++) {
        let sum = 0;
        for(let k = 0; k < ns; k++) {
            let v = c.ys[k][i];
            sum += (v === v && v > 0)? v : 0;
        }
        if(sum > top) {
            top = sum;
        }
    }
    let legend = (o.legend !== false && ns > 1);
    let cart = cartesian(box, 0, is_number(o.y_max)? o.y_max : top, env, {top: legend? 20 : 8});
    let plot_w = cart.x1 - cart.x0;
    let slot = plot_w / n;
    let bar_w = Math.max(1, slot >= 4? slot * 0.75 : slot);
    let gap = (slot >= 6)? 1 : 0;

    let g = new Float32Array(4 * n * ns);
    let fi = new Uint8Array(n * ns);
    let len = 0;
    for(let i = 0; i < n; i++) {
        let x = cart.x0 + i * slot + (slot - bar_w) / 2;
        let acc = 0;
        for(let k = 0; k < ns; k++) {
            let v = c.ys[k][i];
            if(!(v > 0)) {
                continue;
            }
            let y_top = cart.Y(acc + v);
            let y_bot = cart.Y(acc);
            g[4 * len] = x;
            g[4 * len + 1] = y_top + gap;
            g[4 * len + 2] = bar_w;
            g[4 * len + 3] = Math.max(0.5, y_bot - y_top - gap);
            fi[len] = k;
            len++;
            acc += v;
        }
    }
    let marks = cart.marks;
    marks.push({t: "rects", n: len, g: g, fi: fi, fills: series.map((s) => s.color)});
    if(legend) {
        let x = cart.x0;
        for(let k = 0; k < ns; k++) {
            marks.push({t: "rect", x: x, y: 4, w: 8, h: 8, rx: 2, fill: series[k].color});
            marks.push(text(x + 12, 12, series[k].label, ink.muted, FONT_SMALL));
            x += 12 + text_w(series[k].label, FONT_SMALL) + 12;
        }
    }
    let as_time = c.has_x && o.x_time !== false;
    if(c.has_x) {
        let fmt_x = (v) => as_time? env.fmt_time(v, c.x[n - 1] - c.x[0]) : env.fmt(v);
        marks.push(text(cart.x0, box.h - 4, fmt_x(c.x[0]), ink.muted, FONT_SMALL, "start"));
        if(n > 1) {
            marks.push(text(cart.x1, box.h - 4, fmt_x(c.x[n - 1]), ink.muted, FONT_SMALL, "end"));
        }
    }
    /*  The row under the pointer, by its slot and not by its X: the
     *  bars are evenly spread whatever their times  */
    let slots = new Float64Array(n);
    for(let i = 0; i < n; i++) {
        slots[i] = i;
    }
    marks.push({
        t: "xhit",
        x0: cart.x0 + slot / 2, y0: cart.y0, x1: cart.x1 - slot / 2, y1: cart.y1,
        n: n, xv: slots, xmin: 0, xmax: n - 1,
        d: (i) => ({
            index: i,
            x: c.x[i],
            label: as_time? env.fmt_time(c.x[i], 0) : env.fmt(c.x[i]),
            rows: series.map((s, k) => [s.label, env.fmt(c.ys[k][i]), s.color]),
        }),
    });
    return marks;
}




                    /***************************
                     *      Kinds of items
                     ***************************/




function item_text(item, o, env)
{
    if(typeof item.text === "string") {
        return item.text;
    }
    return env.fmt(item.value) + (o.unit? " " + o.unit : "");
}

function item_datum(item, o, env)
{
    let d = {label: String(item.label !== undefined? item.label : ""), value: item.value, text: item_text(item, o, env)};
    if(item.id !== undefined) {
        d.id = item.id;
    }
    if(item.state !== undefined) {
        d.state = item.state;
    }
    return d;
}

/************************************************************
 *  bars: a bar per item, standing; `horizontal` lays them
 *  down, with the label of each at its left.
 ************************************************************/
function layout_bars(items, o, box, env)
{
    let ink = env.ink;
    let n = items.length;
    if(n < 1) {
        return [];
    }
    let lo = 0;
    let hi = 0;
    for(let i = 0; i < n; i++) {
        let v = items[i].value;
        if(v < lo) {
            lo = v;
        }
        if(v > hi) {
            hi = v;
        }
    }
    if(is_number(o.max)) {
        hi = o.max;
    }
    let one = (o.color || o.state)? yui_chart_color(o, 0, ink) : ink.palette[0];
    let color_of = (item) => (item.color || item.state)? yui_chart_color(item, 0, ink) : one;
    let marks = [];

    if(o.horizontal) {
        let labels = items.map((it) => String(it.label !== undefined? it.label : ""));
        let texts = items.map((it) => item_text(it, o, env));
        let label_w = Math.min(box.w * 0.4, text_w(longest(labels), FONT_NORMAL) + 8);
        let value_w = text_w(longest(texts), FONT_NORMAL) + 8;
        let x0 = label_w;
        let x1 = Math.max(x0 + 10, box.w - value_w);
        let slot = (box.h - 4) / n;
        let bar_h = Math.max(2, Math.min(22, slot * 0.7));
        let span = (hi - lo) || 1;
        for(let i = 0; i < n; i++) {
            let y = 2 + i * slot + (slot - bar_h) / 2;
            let v = is_number(items[i].value)? items[i].value : 0;
            let xa = x0 + (Math.min(v, 0) - lo) / span * (x1 - x0);
            let xb = x0 + (Math.max(v, 0) - lo) / span * (x1 - x0);
            if(slot >= 9) {
                marks.push(text(x0 - 6, y + bar_h / 2 + 4, clip_text(labels[i], FONT_NORMAL, label_w - 8), ink.muted, FONT_NORMAL, "end"));
                marks.push(text(xb + 5, y + bar_h / 2 + 4, texts[i], ink.text, FONT_NORMAL));
            }
            marks.push({t: "rect", x: xa, y: y, w: Math.max(1, xb - xa), h: bar_h, rx: Math.min(3, bar_h / 2),
                        fill: color_of(items[i]), d: item_datum(items[i], o, env)});
        }
        return marks;
    }

    let cart = cartesian(box, lo, hi, env, {bottom: 20});
    marks = cart.marks;
    let slot = (cart.x1 - cart.x0) / n;
    let bar_w = Math.max(1, slot * (o.gap === 0? 1 : 0.68) - (o.gap === 0? 1 : 0));
    let label_every = Math.max(1, Math.ceil(n / Math.max(1, Math.floor((cart.x1 - cart.x0) / 46))));
    let y_zero = cart.Y(Math.max(cart.min, Math.min(0, cart.max)));
    for(let i = 0; i < n; i++) {
        let v = is_number(items[i].value)? items[i].value : 0;
        let x = cart.x0 + i * slot + (slot - bar_w) / 2;
        let y = cart.Y(v);
        marks.push({t: "rect", x: x, y: Math.min(y, y_zero), w: bar_w, h: Math.max(1, Math.abs(y_zero - y)),
                    rx: Math.min(3, bar_w / 2), fill: color_of(items[i]), d: item_datum(items[i], o, env)});
        if(i % label_every === 0 && items[i].label !== undefined) {
            marks.push(text(x + bar_w / 2, box.h - 5, clip_text(items[i].label, FONT_SMALL, slot * label_every - 4),
                            ink.muted, FONT_SMALL, "middle"));
        }
    }
    return marks;
}

/************************************************************
 *  histogram: numbers, counted here in `bins` classes,
 *  HISTOGRAM_BINS_MAX at most.
 ************************************************************/
function layout_histogram(values, o, box, env)
{
    if(o.bins > HISTOGRAM_BINS_MAX) {
        throw new Error(`${o.bins} classes: a histogram takes ${HISTOGRAM_BINS_MAX}`);
    }
    let memo = env.memo || {};
    let key = `${o.bins}|${o.min}|${o.max}|${values.length}`;
    if(!memo.hist || memo.hist_key !== key) {
        let lo = Infinity;
        let hi = -Infinity;
        let n = 0;
        for(let i = 0; i < values.length; i++) {
            let v = values[i];
            if(is_number(v)) {
                n++;
                if(v < lo) {
                    lo = v;
                }
                if(v > hi) {
                    hi = v;
                }
            }
        }
        if(n < 1) {
            return [];
        }
        if(is_number(o.min)) {
            lo = o.min;
        }
        if(is_number(o.max)) {
            hi = o.max;
        }
        if(!(hi > lo)) {
            hi = lo + 1;
        }
        let bins = (o.bins > 0)? Math.floor(o.bins) : Math.max(4, Math.min(60, Math.ceil(Math.log2(n)) + 1));
        let counts = new Array(bins).fill(0);
        for(let i = 0; i < values.length; i++) {
            let v = values[i];
            if(is_number(v) && v >= lo && v <= hi) {
                counts[Math.min(bins - 1, Math.floor((v - lo) / (hi - lo) * bins))]++;
            }
        }
        memo.hist = {lo: lo, hi: hi, bins: bins, counts: counts};
        memo.hist_key = key;
    }
    let h = memo.hist;
    let width = (h.hi - h.lo) / h.bins;
    let items = h.counts.map((count, i) => ({
        label: env.fmt(h.lo + i * width),
        value: count,
        text: `${env.fmt(h.lo + i * width)} – ${env.fmt(h.lo + (i + 1) * width)}: ${env.fmt(count)}`,
    }));
    return layout_bars(items, Object.assign({}, o, {horizontal: false, gap: 0, max: undefined}), box, env);
}

/************************************************************
 *  donut: a ring of the shares; `inner` is the hole, from 0
 *  (a pie) to 1. The total, or `center`, in the hole.
 ************************************************************/
function layout_donut(items, o, box, env)
{
    let ink = env.ink;
    let total = 0;
    for(let i = 0; i < items.length; i++) {
        if(items[i].value > 0) {
            total += items[i].value;
        }
    }
    if(!(total > 0)) {
        return [];
    }
    let inner = is_number(o.inner)? Math.max(0, Math.min(0.95, o.inner)) : 0.6;
    let legend = o.legend !== false && box.w >= box.h * 1.5;
    let radius = Math.max(8, Math.min(box.h / 2 - 6, (legend? box.w * 0.42 : box.w) / 2 - 6));
    let cx = legend? radius + 8 : box.w / 2;
    let cy = box.h / 2;
    let sw = radius * (1 - inner);
    let mid = radius - sw / 2;
    let marks = [];
    let a = -Math.PI / 2;
    let gap = items.length > 1? 0.012 : 0;
    for(let i = 0; i < items.length; i++) {
        let v = items[i].value;
        if(!(v > 0)) {
            continue;
        }
        let span = v / total * Math.PI * 2;
        let d = item_datum(items[i], o, env);
        d.share = v / total;
        d.text = d.text + " · " + env.fmt(Math.round(v / total * 1000) / 10) + " %";
        marks.push({t: "arc", cx: cx, cy: cy, r: mid, a0: a + gap, a1: Math.max(a + gap + 0.001, a + span - gap),
                    stroke: yui_chart_color(items[i], i, ink), sw: sw, d: d});
        a += span;
    }
    if(inner >= 0.4) {
        let center = (typeof o.center === "string")? o.center : env.fmt(total) + (o.unit? " " + o.unit : "");
        let size = Math.max(10, Math.min(18, radius * inner * 2 / Math.max(3, center.length) / CHAR_W));
        marks.push(text(cx, cy + size * 0.35, center, ink.text, size, "middle", 700));
    }
    if(legend) {
        let x = cx + radius + 16;
        let line_h = Math.min(18, (box.h - 8) / items.length);
        let y = cy - line_h * items.length / 2 + line_h * 0.7;
        if(line_h >= 11) {
            for(let i = 0; i < items.length; i++) {
                marks.push({t: "rect", x: x, y: y - 8, w: 8, h: 8, rx: 2, fill: yui_chart_color(items[i], i, ink)});
                marks.push(text(x + 13, y, clip_text(`${items[i].label}: ${item_text(items[i], o, env)}`, FONT_NORMAL, box.w - x - 15),
                                ink.muted, FONT_NORMAL));
                y += line_h;
            }
        }
    }
    return marks;
}

/************************************************************
 *  The squarified treemap of Bruls, Huizing and van Wijk:
 *  rows of rectangles as close to a square as they come.
 ************************************************************/
function squarify(values, x, y, w, h)
{
    let out = new Array(values.length);
    let total = 0;
    for(let i = 0; i < values.length; i++) {
        total += values[i];
    }
    if(!(total > 0) || w <= 0 || h <= 0) {
        return out;
    }
    let scale = w * h / total;
    let start = 0;
    while(start < values.length) {
        let side = Math.min(w, h);
        let sum = 0;
        let best = Infinity;
        let end = start;
        while(end < values.length) {
            let next = sum + values[end] * scale;
            let big = 0;
            let small = Infinity;
            for(let i = start; i <= end; i++) {
                let a = values[i] * scale;
                if(a > big) {
                    big = a;
                }
                if(a < small) {
                    small = a;
                }
            }
            let worst = Math.max(side * side * big / (next * next), next * next / (side * side * small));
            if(worst > best) {
                break;
            }
            best = worst;
            sum = next;
            end++;
        }
        let thick = sum / side;
        let pos = 0;
        for(let i = start; i < end; i++) {
            let len = values[i] * scale / thick;
            out[i] = (w >= h)? {x: x, y: y + pos, w: thick, h: len} : {x: x + pos, y: y, w: len, h: thick};
            pos += len;
        }
        if(w >= h) {
            x += thick;
            w -= thick;
        } else {
            y += thick;
            h -= thick;
        }
        start = end;
    }
    return out;
}

/************************************************************
 *  treemap: the share of each item as the area of a
 *  rectangle, the largest first.
 ************************************************************/
function layout_treemap(items, o, box, env)
{
    let ink = env.ink;
    let list = items.filter((it) => it.value > 0).sort((a, b) => b.value - a.value);
    let rects = squarify(list.map((it) => it.value), 2, 2, box.w - 4, box.h - 4);
    let marks = [];
    let one = yui_chart_color(o, 0, ink);
    for(let i = 0; i < list.length; i++) {
        let r = rects[i];
        if(!r) {
            continue;
        }
        let own = (list[i].color || list[i].state);
        marks.push({t: "rect", x: r.x + 1, y: r.y + 1, w: Math.max(0, r.w - 2), h: Math.max(0, r.h - 2), rx: 3,
                    fill: own? yui_chart_color(list[i], 0, ink) : one,
                    o: own? 1 : Math.max(0.35, 1 - 0.7 * i / Math.max(1, list.length - 1)),
                    d: item_datum(list[i], o, env)});
        if(r.w > 34 && r.h > 18) {
            marks.push(text(r.x + 7, r.y + 16, clip_text(list[i].label, FONT_NORMAL, r.w - 12), "#ffffff", FONT_NORMAL, "start", 600));
            if(r.h > 32) {
                marks.push(text(r.x + 7, r.y + 29, clip_text(item_text(list[i], o, env), FONT_SMALL, r.w - 12), "#ffffff", FONT_SMALL));
            }
        }
    }
    return marks;
}

/************************************************************
 *  funnel: each stage as wide as its value, and what is left
 *  of the first one.
 ************************************************************/
function layout_funnel(items, o, box, env)
{
    let ink = env.ink;
    let n = items.length;
    let top = 0;
    for(let i = 0; i < n; i++) {
        if(items[i].value > top) {
            top = items[i].value;
        }
    }
    if(n < 1 || !(top > 0)) {
        return [];
    }
    let labels = items.map((it) => String(it.label !== undefined? it.label : ""));
    let label_w = Math.min(box.w * 0.35, text_w(longest(labels), FONT_NORMAL) + 10);
    let x0 = label_w;
    let x1 = box.w - 4;
    let cx = (x0 + x1) / 2;
    let slot = (box.h - 4) / n;
    let bar_h = slot * 0.72;
    let color = yui_chart_color(o, 0, ink);
    let first = items[0].value;
    let marks = [];
    let half = (i) => Math.max(1, (items[i].value > 0? items[i].value : 0) / top * (x1 - x0) / 2);
    for(let i = 0; i < n; i++) {
        let y = 2 + i * slot + (slot - bar_h) / 2;
        let hw = half(i);
        if(i + 1 < n) {
            let next = half(i + 1);
            let y2 = 2 + (i + 1) * slot + (slot - bar_h) / 2;
            marks.push({t: "path", closed: true, fill: color, o: 0.18,
                        pts: [cx - hw, y + bar_h, cx + hw, y + bar_h, cx + next, y2, cx - next, y2]});
        }
        let d = item_datum(items[i], o, env);
        let share = (first > 0)? env.fmt(Math.round(items[i].value / first * 1000) / 10) + " %" : "";
        d.text = d.text + (share? " · " + share : "");
        marks.push({t: "rect", x: cx - hw, y: y, w: hw * 2, h: bar_h, rx: 3,
                    fill: (items[i].color || items[i].state)? yui_chart_color(items[i], 0, ink) : color, d: d});
        if(slot >= 12) {
            marks.push(text(x0 - 6, y + bar_h / 2 + 4, clip_text(labels[i], FONT_NORMAL, label_w - 8), ink.muted, FONT_NORMAL, "end"));
            let inside = d.text;
            if(text_w(inside, FONT_NORMAL) + 8 < hw * 2) {
                marks.push(text(cx, y + bar_h / 2 + 4, inside, "#ffffff", FONT_NORMAL, "middle", 600));
            }
        }
    }
    return marks;
}

/************************************************************
 *  waterfall: each item moves the running total up or down;
 *  `total` names a last bar with what it comes to.
 ************************************************************/
function layout_waterfall(items, o, box, env)
{
    let ink = env.ink;
    let n = items.length;
    if(n < 1) {
        return [];
    }
    let steps = [];
    let acc = 0;
    let lo = 0;
    let hi = 0;
    for(let i = 0; i < n; i++) {
        let v = is_number(items[i].value)? items[i].value : 0;
        steps.push({from: acc, to: acc + v, item: items[i], total: false});
        acc += v;
        lo = Math.min(lo, acc);
        hi = Math.max(hi, acc);
    }
    if(typeof o.total === "string" && o.total) {
        steps.push({from: 0, to: acc, item: {label: o.total, value: acc}, total: true});
    }
    let cart = cartesian(box, lo, hi, env, {bottom: 20});
    let marks = cart.marks;
    let slot = (cart.x1 - cart.x0) / steps.length;
    let bar_w = Math.max(2, slot * 0.64);
    for(let i = 0; i < steps.length; i++) {
        let s = steps[i];
        let x = cart.x0 + i * slot + (slot - bar_w) / 2;
        let ya = cart.Y(Math.max(s.from, s.to));
        let yb = cart.Y(Math.min(s.from, s.to));
        let fill = s.total? ink.palette[0] : (s.to >= s.from? ink.states.ok : ink.states.down);
        let d = item_datum(s.item, o, env);
        d.total = s.to;
        if(!s.total) {
            d.text = (s.item.value > 0? "+" : "") + d.text + " → " + env.fmt(s.to);
        }
        marks.push({t: "rect", x: x, y: ya, w: bar_w, h: Math.max(1, yb - ya), rx: 2, fill: fill, d: d});
        if(i + 1 < steps.length && !steps[i + 1].total) {
            let y = Math.round(cart.Y(s.to)) + 0.5;
            marks.push({t: "line", x1: x + bar_w, y1: y, x2: x + slot, y2: y, stroke: ink.muted, sw: 1, dash: [2, 2]});
        }
        marks.push(text(x + bar_w / 2, box.h - 5, clip_text(s.item.label || "", FONT_SMALL, slot - 2), ink.muted, FONT_SMALL, "middle"));
    }
    return marks;
}

/************************************************************
 *  topn: a row per item: its name, a bar, its value and,
 *  with `points`, a sparkline.
 ************************************************************/
function layout_topn(items, o, box, env)
{
    let ink = env.ink;
    let n = items.length;
    if(n < 1) {
        return [];
    }
    let top = is_number(o.max)? o.max : 0;
    if(!is_number(o.max)) {
        for(let i = 0; i < n; i++) {
            if(items[i].value > top) {
                top = items[i].value;
            }
        }
    }
    let labels = items.map((it) => String(it.label !== undefined? it.label : ""));
    let texts = items.map((it) => item_text(it, o, env));
    let label_w = Math.min(box.w * 0.34, text_w(longest(labels), FONT_NORMAL) + 8);
    let value_w = text_w(longest(texts), FONT_NORMAL) + 8;
    let has_spark = items.some((it) => Array.isArray(it.points) && it.points.length > 1);
    let spark_w = has_spark? Math.min(70, box.w * 0.2) : 0;
    let bx0 = label_w + 4;
    let bx1 = Math.max(bx0 + 10, box.w - value_w - spark_w - 8);
    let slot = (box.h - 4) / n;
    let one = yui_chart_color(o, 0, ink);
    let marks = [];
    for(let i = 0; i < n; i++) {
        let mid = 2 + i * slot + slot / 2;
        let v = is_number(items[i].value)? Math.max(0, items[i].value) : 0;
        let fill = (items[i].color || items[i].state)? yui_chart_color(items[i], 0, ink) : one;
        marks.push(text(2, mid + 4, clip_text(labels[i], FONT_NORMAL, label_w), ink.text, FONT_NORMAL));
        marks.push({t: "rect", x: bx0, y: mid - 3, w: bx1 - bx0, h: 6, rx: 3, fill: ink.track,
                    d: item_datum(items[i], o, env)});
        marks.push({t: "rect", x: bx0, y: mid - 3, w: Math.max(0, (top > 0? Math.min(1, v / top) : 0) * (bx1 - bx0)), h: 6, rx: 3, fill: fill});
        marks.push(text(bx1 + value_w, mid + 4, texts[i], ink.text, FONT_NORMAL, "end"));
        let points = items[i].points;
        if(spark_w && Array.isArray(points) && points.length > 1) {
            marks.push(spark_path(points, box.w - spark_w, mid - Math.min(8, slot / 2 - 2), spark_w - 2, Math.min(16, slot - 4), ink.muted, 1.5));
        }
    }
    return marks;
}

function spark_path(points, x, y, w, h, stroke, sw)
{
    let lo = Infinity;
    let hi = -Infinity;
    for(let i = 0; i < points.length; i++) {
        if(points[i] < lo) {
            lo = points[i];
        }
        if(points[i] > hi) {
            hi = points[i];
        }
    }
    let span = (hi - lo) || 1;
    let n = points.length;
    let pts = new Float32Array(2 * n);
    for(let i = 0; i < n; i++) {
        pts[2 * i] = x + (n > 1? i / (n - 1) : 0.5) * w;
        pts[2 * i + 1] = y + h - (points[i] - lo) / span * h;
    }
    return {t: "path", pts: pts, stroke: stroke, sw: sw};
}

/************************************************************
 *  status_grid: one cell per item, in the colour of its
 *  state. Thousands of them are one mark.
 ************************************************************/
function layout_status_grid(items, o, box, env)
{
    let ink = env.ink;
    let n = items.length;
    if(n < 1) {
        return [];
    }
    let w = box.w - 4;
    let h = box.h - 4;
    let cols = Math.max(1, Math.ceil(Math.sqrt(n * w / Math.max(1, h))));
    let rows = Math.ceil(n / cols);
    while(cols > 1 && (cols - 1) * rows >= n && w / (cols - 1) <= h / rows) {
        cols--;
    }
    let size = Math.max(1, Math.min(w / cols, h / rows, is_number(o.max_cell)? o.max_cell : 28));
    let gap = size >= 8? Math.max(1, Math.round(size * 0.14)) : (size >= 3? 1 : 0);
    let names = ["ok", "warn", "down", "info", "none"];
    let fills = names.map((name) => ink.states[name]);
    let ox = 2 + (w - cols * size) / 2;
    let oy = 2 + (h - rows * size) / 2;
    let g = new Float32Array(4 * n);
    let fi = new Uint8Array(n);
    for(let i = 0; i < n; i++) {
        g[4 * i] = ox + (i % cols) * size;
        g[4 * i + 1] = oy + Math.floor(i / cols) * size;
        g[4 * i + 2] = size - gap;
        g[4 * i + 3] = size - gap;
        let idx = names.indexOf(items[i].state);
        fi[i] = idx < 0? 4 : idx;
    }
    return [{
        t: "rects", n: n, g: g, fi: fi, fills: fills, rx: size >= 10? 3 : 0,
        d: (i) => {
            let it = items[i];
            let d = {label: String(it.label !== undefined? it.label : i), state: it.state,
                     text: (typeof it.text === "string")? it.text : String(it.state || "")};
            if(it.id !== undefined) {
                d.id = it.id;
            }
            return d;
        },
    }];
}

/************************************************************
 *  The five numbers of a list of values.
 ************************************************************/
function five_numbers(values)
{
    let v = values.filter(is_number).sort((a, b) => a - b);
    if(!v.length) {
        return null;
    }
    let q = (p) => {
        let pos = p * (v.length - 1);
        let lo = Math.floor(pos);
        let hi = Math.ceil(pos);
        return v[lo] + (v[hi] - v[lo]) * (pos - lo);
    };
    let q1 = q(0.25);
    let q3 = q(0.75);
    let fence_lo = q1 - 1.5 * (q3 - q1);
    let fence_hi = q3 + 1.5 * (q3 - q1);
    let inside = v.filter((x) => x >= fence_lo && x <= fence_hi);
    return {
        min: inside[0], q1: q1, median: q(0.5), q3: q3, max: inside[inside.length - 1],
        outliers: v.filter((x) => x < fence_lo || x > fence_hi),
    };
}

/************************************************************
 *  boxplot: a box and its whiskers per item, on one scale.
 *  An item gives its five numbers, or `values` to work them
 *  out of (outliers past 1.5 times the box).
 ************************************************************/
function layout_boxplot(items, o, box, env)
{
    let ink = env.ink;
    let memo = env.memo || {};
    if(!memo.boxes || memo.boxes_n !== items.length) {
        memo.boxes = items.map((it) => {
            let b = Array.isArray(it.values)? five_numbers(it.values) : it;
            return b? Object.assign({label: it.label, color: it.color, state: it.state}, b) : null;
        }).filter((b) => b && is_number(b.q1) && is_number(b.q3));
        memo.boxes_n = items.length;
    }
    let boxes = memo.boxes;
    let n = boxes.length;
    if(n < 1) {
        return [];
    }
    let lo = Infinity;
    let hi = -Infinity;
    boxes.forEach((b) => {
        let all = [b.min, b.max, b.q1, b.q3].concat(Array.isArray(b.outliers)? b.outliers : []);
        all.forEach((v) => {
            if(is_number(v)) {
                lo = Math.min(lo, v);
                hi = Math.max(hi, v);
            }
        });
    });
    let nt = nice_ticks(lo, hi, box.w < 260? 3 : 5);
    let labels = boxes.map((b) => String(b.label !== undefined? b.label : ""));
    let label_w = longest(labels)? Math.min(box.w * 0.3, text_w(longest(labels), FONT_NORMAL) + 10) : 8;
    let x0 = label_w;
    let x1 = box.w - 10;
    let y1 = box.h - 18;
    let X = (v) => x0 + (v - nt.min) / (nt.max - nt.min) * (x1 - x0);
    let marks = [];
    nt.ticks.forEach((v) => {
        let x = Math.round(X(v)) + 0.5;
        marks.push({t: "line", x1: x, y1: 4, x2: x, y2: y1, stroke: ink.grid, sw: 1});
        marks.push(text(x, box.h - 5, env.fmt(v), ink.muted, FONT_SMALL, "middle"));
    });
    let slot = (y1 - 4) / n;
    let bh = Math.max(4, Math.min(34, slot * 0.6));
    for(let i = 0; i < n; i++) {
        let b = boxes[i];
        let color = yui_chart_color(b, 0, ink);
        let cy = 4 + i * slot + slot / 2;
        let w_lo = is_number(b.min)? b.min : b.q1;
        let w_hi = is_number(b.max)? b.max : b.q3;
        marks.push(text(x0 - 6, cy + 4, clip_text(labels[i], FONT_NORMAL, label_w - 8), ink.muted, FONT_NORMAL, "end"));
        marks.push({t: "line", x1: X(w_lo), y1: cy, x2: X(w_hi), y2: cy, stroke: ink.muted, sw: 1.5});
        marks.push({t: "line", x1: X(w_lo), y1: cy - bh / 4, x2: X(w_lo), y2: cy + bh / 4, stroke: ink.muted, sw: 1.5});
        marks.push({t: "line", x1: X(w_hi), y1: cy - bh / 4, x2: X(w_hi), y2: cy + bh / 4, stroke: ink.muted, sw: 1.5});
        marks.push({t: "rect", x: X(b.q1), y: cy - bh / 2, w: Math.max(1, X(b.q3) - X(b.q1)), h: bh, fill: color, o: 0.3});
        marks.push({t: "rect", x: X(b.q1), y: cy - bh / 2, w: Math.max(1, X(b.q3) - X(b.q1)), h: bh, stroke: color, sw: 1.5,
                    d: {label: labels[i], rows: [
                        [t("maximum"), env.fmt(w_hi)], [t("third quartile"), env.fmt(b.q3)],
                        [t("median"), env.fmt(b.median)],
                        [t("first quartile"), env.fmt(b.q1)], [t("minimum"), env.fmt(w_lo)],
                    ]}});
        if(is_number(b.median)) {
            marks.push({t: "line", x1: X(b.median), y1: cy - bh / 2, x2: X(b.median), y2: cy + bh / 2, stroke: ink.text, sw: 2});
        }
        let outliers = Array.isArray(b.outliers)? b.outliers : [];
        for(let j = 0; j < Math.min(outliers.length, 200); j++) {
            marks.push({t: "circle", cx: X(outliers[j]), cy: cy, r: 3, fill: ink.states.down, stroke: ink.surface, sw: 1,
                        d: {label: labels[i], text: env.fmt(outliers[j])}});
        }
    }
    return marks;
}

/************************************************************
 *  scatter: a dot per item. All of them are one mark per
 *  chart: a hundred thousand dots are a few paths.
 ************************************************************/
function layout_scatter(items, o, box, env)
{
    let ink = env.ink;
    let n = items.length;
    if(n < 1) {
        return [];
    }
    let memo = env.memo || {};
    if(!memo.scatter || memo.scatter.n !== n) {
        let xs = new Float64Array(n);
        let ys = new Float64Array(n);
        let xe = [Infinity, -Infinity];
        let ye = [Infinity, -Infinity];
        for(let i = 0; i < n; i++) {
            xs[i] = is_number(items[i].x)? items[i].x : NaN;
            ys[i] = is_number(items[i].y)? items[i].y : NaN;
        }
        xe = column_extent(xs, n, xe);
        ye = column_extent(ys, n, ye);
        memo.scatter = {n: n, xs: xs, ys: ys, xe: xe, ye: ye};
    }
    let s = memo.scatter;
    let cart = cartesian(box, is_number(o.y_min)? o.y_min : s.ye[0], is_number(o.y_max)? o.y_max : s.ye[1], env,
                         {bottom: o.x_label? 30 : 18, top: o.y_label? 18 : 8, right: 18});
    let nx = nice_ticks(is_number(o.x_min)? o.x_min : s.xe[0], is_number(o.x_max)? o.x_max : s.xe[1], box.w < 260? 3 : 5);
    let X = (v) => cart.x0 + (v - nx.min) / (nx.max - nx.min) * (cart.x1 - cart.x0);
    let marks = cart.marks;
    nx.ticks.forEach((v) => {
        marks.push(text(X(v), cart.y1 + 12, env.fmt(v), ink.muted, FONT_SMALL, "middle"));
    });
    marks.push({t: "line", x1: cart.x0, y1: cart.y1 + 0.5, x2: cart.x1, y2: cart.y1 + 0.5, stroke: ink.muted, sw: 1, o: 0.5});
    if(o.x_label) {
        marks.push(text((cart.x0 + cart.x1) / 2, box.h - 4, o.x_label, ink.muted, FONT_SMALL, "middle"));
    }
    if(o.y_label) {
        marks.push(text(2, 11, o.y_label, ink.muted, FONT_SMALL));
    }

    let names = ["ok", "warn", "down", "info", "none"];
    let fills = [yui_chart_color(o, 0, ink)].concat(names.map((name) => ink.states[name]));
    let r = is_number(o.r)? o.r : (n > 20000? 1 : (n > 2000? 1.5 : 2.5));
    let g = new Float32Array(2 * n);
    let fi = new Uint8Array(n);
    let len = 0;
    let index = new Int32Array(n);
    /*  The dots with a state last, so they are painted over the rest  */
    for(let pass = 0; pass < 2; pass++) {
        for(let i = 0; i < n; i++) {
            let state = names.indexOf(items[i].state) + 1;
            if((pass === 0) !== (state === 0)) {
                continue;
            }
            let x = s.xs[i];
            let y = s.ys[i];
            if(x !== x || y !== y) {
                continue;
            }
            g[2 * len] = X(x);
            g[2 * len + 1] = cart.Y(y);
            fi[len] = state;
            index[len] = i;
            len++;
        }
    }
    marks.push({
        t: "dots", n: len, g: g, fi: fi, fills: fills, r: r,
        o: is_number(o.opacity)? o.opacity : (n > 500? 0.55 : 0.85),
        d: (k) => {
            let it = items[index[k]];
            let d = {
                index: index[k],
                label: String(it.label !== undefined? it.label : ""),
                rows: [[o.x_label || "x", env.fmt(it.x)], [o.y_label || "y", env.fmt(it.y)]],
            };
            if(it.id !== undefined) {
                d.id = it.id;
            }
            if(it.state !== undefined) {
                d.state = it.state;
            }
            return d;
        },
    });
    return marks;
}

/************************************************************
 *  state_timeline: a row per item, a span of colour for each
 *  time it was in a state.
 ************************************************************/
function layout_state_timeline(items, o, box, env)
{
    let ink = env.ink;
    let n = items.length;
    if(n < 1) {
        return [];
    }
    let from = is_number(o.from)? o.from : Infinity;
    let to = is_number(o.to)? o.to : -Infinity;
    if(!is_number(o.from) || !is_number(o.to)) {
        items.forEach((it) => {
            (it.spans || []).forEach((sp) => {
                if(!is_number(o.from) && sp.from < from) {
                    from = sp.from;
                }
                if(!is_number(o.to) && sp.to > to) {
                    to = sp.to;
                }
            });
        });
    }
    if(!(to > from)) {
        return [];
    }
    let labels = items.map((it) => String(it.label !== undefined? it.label : ""));
    let label_w = Math.min(box.w * 0.3, text_w(longest(labels), FONT_NORMAL) + 10);
    let x0 = label_w;
    let x1 = box.w - 6;
    let y1 = box.h - 18;
    let slot = (y1 - 4) / n;
    let bar_h = Math.max(3, Math.min(22, slot * 0.62));
    let X = (v) => x0 + (Math.min(Math.max(v, from), to) - from) / (to - from) * (x1 - x0);
    let names = ["ok", "warn", "down", "info", "none"];
    let fills = names.map((name) => ink.states[name]);
    let custom = Object.create(null);   /*  the colours are data: no prototype  */
    let spans = [];
    for(let i = 0; i < n; i++) {
        let list = items[i].spans || [];
        for(let j = 0; j < list.length; j++) {
            spans.push([i, list[j]]);
        }
    }
    let g = new Float32Array(4 * spans.length);
    let fi = new Uint8Array(spans.length);
    for(let k = 0; k < spans.length; k++) {
        let sp = spans[k][1];
        let xa = X(sp.from);
        let xb = X(sp.to);
        g[4 * k] = xa;
        g[4 * k + 1] = 4 + spans[k][0] * slot + (slot - bar_h) / 2;
        g[4 * k + 2] = Math.max(1, xb - xa - (xb - xa > 3? 1 : 0));
        g[4 * k + 3] = bar_h;
        if(typeof sp.color === "string" && sp.color) {
            if(custom[sp.color] === undefined && fills.length < 255) {
                custom[sp.color] = fills.length;
                fills.push(sp.color);
            }
            fi[k] = custom[sp.color] !== undefined? custom[sp.color] : 4;
        } else {
            let idx = names.indexOf(sp.state);
            fi[k] = idx < 0? 4 : idx;
        }
    }
    let as_time = o.x_time !== false;
    let fmt_x = (v) => as_time? env.fmt_time(v, to - from) : env.fmt(v);
    let marks = [];
    if(slot >= 9) {
        for(let i = 0; i < n; i++) {
            marks.push(text(x0 - 6, 4 + i * slot + slot / 2 + 4, clip_text(labels[i], FONT_NORMAL, label_w - 8), ink.muted, FONT_NORMAL, "end"));
        }
    }
    marks.push({
        t: "rects", n: spans.length, g: g, fi: fi, fills: fills, rx: 2,
        d: (k) => {
            let sp = spans[k][1];
            return {
                label: labels[spans[k][0]],
                state: sp.state,
                from: sp.from,
                to: sp.to,
                text: ((typeof sp.text === "string")? sp.text : String(sp.state || "")) +
                      " · " + (as_time? env.fmt_time(sp.from, 0) + " – " + env.fmt_time(sp.to, 0) : env.fmt(sp.from) + " – " + env.fmt(sp.to)),
            };
        },
    });
    marks.push(text(x0, box.h - 4, fmt_x(from), ink.muted, FONT_SMALL));
    marks.push(text(x1, box.h - 4, fmt_x(to), ink.muted, FONT_SMALL, "end"));
    return marks;
}

/************************************************************
 *  calendar: a cell per day, a column per week, from the
 *  first date to the last (CALENDAR_DAYS_MAX days at most).
 ************************************************************/
function layout_calendar(items, o, box, env)
{
    let ink = env.ink;
    let memo = env.memo || {};
    if(!memo.cal || memo.cal.n !== items.length) {
        let days = {};
        let first = Infinity;
        let last = -Infinity;
        let lo = Infinity;
        let hi = -Infinity;
        for(let i = 0; i < items.length; i++) {
            let it = items[i];
            let parts = String(it.date || "").split("-");
            let day = Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])) / 86400000;
            if(!is_number(day) || !is_number(it.value)) {
                continue;
            }
            days[day] = it;
            first = Math.min(first, day);
            last = Math.max(last, day);
            lo = Math.min(lo, it.value);
            hi = Math.max(hi, it.value);
        }
        memo.cal = {n: items.length, days: days, first: first, last: last, lo: lo, hi: hi};
    }
    let cal = memo.cal;
    if(!(cal.last >= cal.first)) {
        return [];
    }
    if(cal.last - cal.first + 1 > CALENDAR_DAYS_MAX) {
        let date_of = (day) => String(cal.days[day].date).slice(0, 20);
        throw new Error(`the dates go from ${date_of(cal.first)} to ${date_of(cal.last)}, ` +
            `${cal.last - cal.first + 1} days: a calendar takes ${CALENDAR_DAYS_MAX}`);
    }
    /*  Weeks from Monday: day 0 (1970-01-01) was a Thursday  */
    let weekday = (day) => ((day + 3) % 7 + 7) % 7;
    let start = cal.first - weekday(cal.first);
    let count = cal.last - start + 1;
    let weeks = Math.floor((cal.last - start) / 7) + 1;
    let size = Math.max(2, Math.min((box.w - 4) / weeks, (box.h - 18) / 7, 18));
    let gap = size >= 6? 1.5 : (size >= 3? 1 : 0);
    let ox = 2 + (box.w - 4 - weeks * size) / 2;
    let oy = 14;
    let g = new Float32Array(4 * count);
    let fi = new Uint8Array(count);
    let day_of = new Int32Array(count);
    let len = 0;
    let lo = is_number(o.min)? o.min : Math.min(0, cal.lo);
    let hi = is_number(o.max)? o.max : cal.hi;
    let span = (hi - lo) || 1;
    for(let day = cal.first; day <= cal.last; day++) {
        let it = cal.days[day];
        g[4 * len] = ox + Math.floor((day - start) / 7) * size;
        g[4 * len + 1] = oy + weekday(day) * size;
        g[4 * len + 2] = size - gap;
        g[4 * len + 3] = size - gap;
        fi[len] = it? 1 + Math.max(0, Math.min(RAMP_STEPS - 1, Math.round((it.value - lo) / span * (RAMP_STEPS - 1)))) : 0;
        day_of[len] = day;
        len++;
    }
    let marks = [{
        t: "rects", n: len, g: g, fi: fi, fills: [ink.track].concat(ink.ramp), rx: size >= 8? 2 : 0,
        d: (k) => {
            let it = cal.days[day_of[k]];
            let date = new Date(day_of[k] * 86400000).toISOString().slice(0, 10);
            return {label: date, date: date, value: it? it.value : null, text: it? item_text(it, o, env) : "–"};
        },
    }];
    marks.push(text(ox, 10, new Date(cal.first * 86400000).toISOString().slice(0, 10), ink.muted, FONT_SMALL));
    marks.push(text(ox + weeks * size, 10, new Date(cal.last * 86400000).toISOString().slice(0, 10), ink.muted, FONT_SMALL, "end"));
    return marks;
}




                    /***************************
                     *      Kinds of one object
                     ***************************/




/************************************************************
 *  The datum of a chart of one object with its unit: its
 *  own, or the one of the chart.
 ************************************************************/
function with_unit(data, o)
{
    if(data.unit === undefined && o.unit) {
        return Object.assign({}, data, {unit: o.unit});
    }
    return data;
}

/************************************************************
 *  kpi: one number, large, its name over it and how it
 *  moved under it.
 ************************************************************/
function layout_kpi(data, o, box, env)
{
    let ink = env.ink;
    data = with_unit(data, o);
    if(data.value === undefined || data.value === null) {
        return [];
    }
    let value = (typeof data.value === "string")? data.value : env.fmt(data.value) + (data.unit? " " + data.unit : "");
    let size = Math.max(14, Math.min(box.h * 0.3, (box.w - 16) / Math.max(3, value.length) / CHAR_W, 44));
    let cy = box.h / 2;
    let marks = [];
    if(data.label) {
        marks.push(text(box.w / 2, cy - size * 0.75, clip_text(data.label, FONT_NORMAL, box.w - 8), ink.muted, FONT_NORMAL, "middle"));
    }
    marks.push(text(box.w / 2, cy + size * 0.36, value, yui_chart_color({color: data.color}, 0, {palette: [ink.text], states: ink.states}),
                    size, "middle", 700));
    if(data.delta !== undefined && data.delta !== null) {
        let delta = (typeof data.delta === "string")? data.delta
            : (data.delta > 0? "▲ +" : (data.delta < 0? "▼ " : "")) + env.fmt(data.delta) + (data.unit? " " + data.unit : "");
        let state = data.state || (is_number(data.delta)? (data.delta >= 0? "ok" : "down") : "none");
        marks.push(text(box.w / 2, cy + size * 0.36 + 20, delta, ink.states[state] || ink.muted, FONT_NORMAL, "middle"));
    }
    return marks;
}

/************************************************************
 *  sparkline: a number and the line of where it comes from.
 ************************************************************/
function layout_sparkline(data, o, box, env)
{
    let ink = env.ink;
    data = with_unit(data, o);
    let points = Array.isArray(data.points)? data.points.filter(is_number) : [];
    let last = points.length? points[points.length - 1] : undefined;
    let raw = (data.value !== undefined)? data.value : last;
    let value = (typeof raw === "string")? raw : (is_number(raw)? env.fmt(raw) + (data.unit? " " + data.unit : "") : "");
    if(!value && points.length < 2) {
        return [];
    }
    let size = Math.max(13, Math.min(box.h * 0.34, 30, (box.w * 0.5) / Math.max(3, value.length) / CHAR_W));
    let text_width = text_w(value, size) + 14;
    let color = yui_chart_color(data.color || data.state? data : o, 0, ink);
    let marks = [text(8, box.h / 2 + size * 0.36, value, ink.text, size, "start", 700)];
    if(data.label) {
        marks.push(text(8, box.h / 2 - size * 0.7, clip_text(data.label, FONT_NORMAL, text_width), ink.muted, FONT_NORMAL));
    }
    if(points.length > 1 && box.w - text_width > 30) {
        let x = text_width + 6;
        let w = box.w - x - 10;
        let h = Math.min(box.h - 24, box.h * 0.6);
        let y = (box.h - h) / 2;
        let line = spark_path(points, x, y, w, h, color, 2);
        if(points.length > w * 2) {
            let idx = sample_indexes(points.length, w);
            line = spark_path(idx.map((i) => points[i]), x, y, w, h, color, 2);
        }
        marks.push(line);
        let n = line.pts.length >> 1;
        marks.push({t: "circle", cx: line.pts[2 * (n - 1)], cy: line.pts[2 * (n - 1) + 1], r: 3, fill: color, stroke: ink.surface, sw: 1.5});
    }
    return marks;
}

/************************************************************
 *  gauge: where a value is between two ends, on half a ring.
 *  `zones` ([{upto, state}]) colours the ring; with none the
 *  ring fills up to the value.
 ************************************************************/
function layout_gauge(data, o, box, env)
{
    let ink = env.ink;
    data = with_unit(data, o);
    let min = is_number(data.min)? data.min : 0;
    let max = is_number(data.max)? data.max : 100;
    if(!(max > min) || !is_number(data.value)) {
        return [];
    }
    let frac = Math.max(0, Math.min(1, (data.value - min) / (max - min)));
    let radius = Math.max(10, Math.min(box.w / 2 - 14, box.h - 38));
    let sw = Math.max(5, radius * 0.22);
    let cx = box.w / 2;
    let cy = Math.min(box.h - 26, (box.h + radius) / 2 - 4);
    let angle = (f) => Math.PI + f * Math.PI;
    let marks = [];
    let value_text = (typeof data.text === "string")? data.text : env.fmt(data.value) + (data.unit? " " + data.unit : "");
    let d = {label: String(data.label || ""), value: data.value, text: value_text};
    let zones = Array.isArray(o.zones)? o.zones : null;
    if(zones) {
        let from = 0;
        for(let i = 0; i < zones.length; i++) {
            let to = Math.max(from, Math.min(1, (zones[i].upto - min) / (max - min)));
            if(to > from) {
                marks.push({t: "arc", cx: cx, cy: cy, r: radius, a0: angle(from) + (i? 0.012 : 0), a1: angle(to),
                            stroke: yui_chart_color(zones[i], i, ink), sw: sw, d: d});
            }
            from = to;
        }
        let a = angle(frac);
        marks.push({t: "line", x1: cx, y1: cy, x2: cx + Math.cos(a) * (radius - sw / 2 - 3), y2: cy + Math.sin(a) * (radius - sw / 2 - 3),
                    stroke: ink.text, sw: 3, cap: "round"});
        marks.push({t: "circle", cx: cx, cy: cy, r: 5, fill: ink.text});
    } else {
        marks.push({t: "arc", cx: cx, cy: cy, r: radius, a0: angle(0), a1: angle(1), stroke: ink.track, sw: sw, d: d});
        if(frac > 0) {
            marks.push({t: "arc", cx: cx, cy: cy, r: radius, a0: angle(0), a1: angle(frac),
                        stroke: yui_chart_color(data.color || data.state? data : o, 0, ink), sw: sw});
        }
    }
    let size = zones? 14 : Math.max(13, Math.min(26, radius * 0.42));
    marks.push(text(cx, zones? cy + 21 : cy - 2, value_text + (zones && data.label? " " + data.label : ""), ink.text, size, "middle", 700));
    if(!zones && data.label) {
        marks.push(text(cx, cy + 15, clip_text(data.label, FONT_NORMAL, box.w - 8), ink.muted, FONT_NORMAL, "middle"));
    }
    marks.push(text(cx - radius, cy + 13, env.fmt(min), ink.muted, FONT_SMALL, "middle"));
    marks.push(text(cx + radius, cy + 13, env.fmt(max), ink.muted, FONT_SMALL, "middle"));
    return marks;
}

/************************************************************
 *  bullet: a value against its target, over the ranges that
 *  say whether it is poor, fair or good.
 ************************************************************/
function layout_bullet(data, o, box, env)
{
    let ink = env.ink;
    data = with_unit(data, o);
    if(!is_number(data.value)) {
        return [];
    }
    let ranges = Array.isArray(data.ranges)? data.ranges.filter(is_number).sort((a, b) => a - b) : [];
    let max = is_number(data.max)? data.max : Math.max(data.value, is_number(data.target)? data.target : 0,
                                                       ranges.length? ranges[ranges.length - 1] : 0) || 1;
    let x0 = 10;
    let x1 = box.w - 10;
    let bar_h = Math.max(12, Math.min(34, box.h * 0.26));
    let y = (box.h - bar_h) / 2 + 4;
    let X = (v) => x0 + Math.max(0, Math.min(1, v / max)) * (x1 - x0);
    let value_text = env.fmt(data.value) + (data.unit? " " + data.unit : "");
    let marks = [];
    let d = {label: String(data.label || ""), value: data.value, text: value_text};
    if(is_number(data.target)) {
        d.rows = [[d.label || t("value"), value_text], [t("target"), env.fmt(data.target) + (data.unit? " " + data.unit : "")]];
    }
    let from = 0;
    let stops = ranges.concat(ranges.length && ranges[ranges.length - 1] >= max? [] : [max]);
    for(let i = 0; i < stops.length; i++) {
        marks.push({t: "rect", x: X(from), y: y, w: Math.max(0, X(stops[i]) - X(from)), h: bar_h,
                    fill: ink.muted, o: 0.14 + 0.5 * (i / Math.max(1, stops.length)) * 0.6, d: d});
        from = stops[i];
    }
    marks.push({t: "rect", x: x0, y: y + bar_h * 0.3, w: Math.max(1, X(data.value) - x0), h: bar_h * 0.4,
                fill: yui_chart_color(data.color || data.state? data : o, 0, ink)});
    if(is_number(data.target)) {
        let x = X(data.target);
        marks.push({t: "line", x1: x, y1: y - 5, x2: x, y2: y + bar_h + 5, stroke: ink.text, sw: 3});
    }
    if(data.label) {
        marks.push(text(x0, y - 10, clip_text(data.label, FONT_NORMAL, box.w * 0.6), ink.muted, FONT_NORMAL));
    }
    marks.push(text(x1, y - 10, value_text, ink.text, 13, "end", 700));
    marks.push(text(x0, y + bar_h + 16, env.fmt(0), ink.muted, FONT_SMALL));
    marks.push(text(x1, y + bar_h + 16, env.fmt(max), ink.muted, FONT_SMALL, "end"));
    return marks;
}

/************************************************************
 *  heatmap: a cell per row and column, its value as a step
 *  of the ramp, or as the state of `thresholds`
 *  ([{upto, state}]). A million cells are one mark, and
 *  HEATMAP_CELLS_MAX are the most it takes.
 ************************************************************/
function layout_heatmap(data, o, box, env)
{
    let ink = env.ink;
    /*  A row that is no list is a row with no value  */
    let values = (Array.isArray(data.values)? data.values : []).map((row) => Array.isArray(row)? row : []);
    let nr = values.length;
    let nc = 0;
    for(let i = 0; i < nr; i++) {
        nc = Math.max(nc, values[i].length);
    }
    if(nr < 1 || nc < 1) {
        return [];
    }
    if(nr * nc > HEATMAP_CELLS_MAX) {
        throw new Error(`${nr} rows of ${nc} cells: a heatmap takes ${HEATMAP_CELLS_MAX} cells`);
    }
    let memo = env.memo || {};
    if(!memo.heat || memo.heat.nr !== nr || memo.heat.nc !== nc) {
        let lo = Infinity;
        let hi = -Infinity;
        for(let i = 0; i < nr; i++) {
            let row = values[i];
            for(let j = 0; j < row.length; j++) {
                let v = row[j];
                if(is_number(v)) {
                    if(v < lo) {
                        lo = v;
                    }
                    if(v > hi) {
                        hi = v;
                    }
                }
            }
        }
        memo.heat = {nr: nr, nc: nc, lo: lo, hi: hi};
    }
    let lo = is_number(o.min)? o.min : memo.heat.lo;
    let hi = is_number(o.max)? o.max : memo.heat.hi;
    let span = (hi - lo) || 1;
    let row_labels = Array.isArray(data.rows)? data.rows.map(String) : [];
    let col_labels = Array.isArray(data.cols)? data.cols.map(String) : [];
    let label_w = row_labels.length? Math.min(box.w * 0.3, text_w(longest(row_labels), FONT_SMALL) + 8) : 2;
    let bottom = col_labels.length? 16 : 2;
    let x0 = label_w;
    let y0 = 2;
    let cw = (box.w - 2 - x0) / nc;
    let ch = (box.h - bottom - y0) / nr;
    let gap_x = cw >= 6? (is_number(o.gap)? o.gap : 1) : 0;
    let gap_y = ch >= 6? (is_number(o.gap)? o.gap : 1) : 0;

    let thresholds = Array.isArray(o.thresholds)? o.thresholds : null;
    let fills = thresholds? thresholds.map((th, i) => yui_chart_color(th, i, ink)) : ink.ramp.slice();
    fills.push(ink.track);
    let blank = fills.length - 1;
    let g = new Float32Array(4 * nr * nc);
    let fi = new Uint8Array(nr * nc);
    let k = 0;
    for(let i = 0; i < nr; i++) {
        let row = values[i];
        let y = y0 + i * ch;
        for(let j = 0; j < nc; j++) {
            let v = row[j];
            g[4 * k] = x0 + j * cw;
            g[4 * k + 1] = y;
            g[4 * k + 2] = cw - gap_x;
            g[4 * k + 3] = ch - gap_y;
            if(!is_number(v)) {
                fi[k] = blank;
            } else if(thresholds) {
                let idx = thresholds.length - 1;
                for(let t = 0; t < thresholds.length; t++) {
                    if(v <= thresholds[t].upto) {
                        idx = t;
                        break;
                    }
                }
                fi[k] = idx;
            } else {
                fi[k] = Math.max(0, Math.min(RAMP_STEPS - 1, Math.round((v - lo) / span * (RAMP_STEPS - 1))));
            }
            k++;
        }
    }
    let marks = [{
        t: "rects", n: k, g: g, fi: fi, fills: fills,
        d: (idx) => {
            let i = Math.floor(idx / nc);
            let j = idx % nc;
            let v = values[i][j];
            return {
                row: i, col: j, value: is_number(v)? v : null,
                label: [row_labels[i], col_labels[j]].filter((s) => s !== undefined).join(" · "),
                text: is_number(v)? env.fmt(v) + (o.unit? " " + o.unit : "") : "–",
            };
        },
    }];
    if(row_labels.length) {
        let every = Math.max(1, Math.ceil(11 / ch));
        for(let i = 0; i < Math.min(nr, row_labels.length); i += every) {
            marks.push(text(x0 - 5, y0 + i * ch + ch / 2 + 3.5, clip_text(row_labels[i], FONT_SMALL, label_w - 6), ink.muted, FONT_SMALL, "end"));
        }
    }
    if(col_labels.length) {
        let room = text_w(longest(col_labels), FONT_SMALL) + 8;
        let every = Math.max(1, Math.ceil(room / cw));
        if(every * 3 > nc) {
            marks.push(text(x0, box.h - 4, col_labels[0], ink.muted, FONT_SMALL));
            if(nc > 1 && col_labels[nc - 1] !== undefined) {
                marks.push(text(x0 + nc * cw, box.h - 4, col_labels[nc - 1], ink.muted, FONT_SMALL, "end"));
            }
        } else {
            for(let j = 0; j < Math.min(nc, col_labels.length); j += every) {
                marks.push(text(x0 + j * cw + cw / 2, box.h - 4, col_labels[j], ink.muted, FONT_SMALL, "middle"));
            }
        }
    }
    return marks;
}

/************************************************************
 *  radar: several measures of one thing on spokes, a shape
 *  per series.
 ************************************************************/
function layout_radar(data, o, box, env)
{
    let ink = env.ink;
    let axes = Array.isArray(data.axes)? data.axes.map(String) : [];
    let series = Array.isArray(data.series)? data.series : [];
    let n = axes.length;
    if(n < 3 || !series.length) {
        return [];
    }
    let max = is_number(o.max)? o.max : 0;
    if(!is_number(o.max)) {
        series.forEach((s) => {
            (s.values || []).forEach((v) => {
                if(v > max) {
                    max = v;
                }
            });
        });
    }
    if(!(max > 0)) {
        return [];
    }
    let label_room = Math.min(box.w * 0.22, text_w(longest(axes), FONT_SMALL) + 6);
    let radius = Math.max(10, Math.min(box.w / 2 - label_room, box.h / 2 - 16));
    let cx = box.w / 2;
    let cy = box.h / 2;
    let point = (i, f) => {
        let a = -Math.PI / 2 + i / n * Math.PI * 2;
        return [cx + Math.cos(a) * radius * f, cy + Math.sin(a) * radius * f];
    };
    let marks = [];
    for(let ring = 1; ring <= 4; ring++) {
        let pts = [];
        for(let i = 0; i < n; i++) {
            pts.push(...point(i, ring / 4));
        }
        marks.push({t: "path", pts: pts, closed: true, stroke: ink.grid, sw: 1});
    }
    for(let i = 0; i < n; i++) {
        let p = point(i, 1);
        let lp = point(i, 1 + 9 / radius);
        marks.push({t: "line", x1: cx, y1: cy, x2: p[0], y2: p[1], stroke: ink.grid, sw: 1});
        let anchor = Math.abs(lp[0] - cx) < 4? "middle" : (lp[0] > cx? "start" : "end");
        marks.push(text(lp[0], lp[1] + 3.5, axes[i], ink.muted, FONT_SMALL, anchor));
    }
    for(let k = 0; k < series.length; k++) {
        let color = yui_chart_color(series[k], k, ink);
        let vals = series[k].values || [];
        let pts = [];
        for(let i = 0; i < n; i++) {
            pts.push(...point(i, Math.max(0, Math.min(1, (is_number(vals[i])? vals[i] : 0) / max))));
        }
        marks.push({t: "path", pts: pts, closed: true, fill: color, o: 0.16,
                    d: {label: String(series[k].label || ""), rows: axes.map((a, i) => [a, env.fmt(vals[i]), color])}});
        marks.push({t: "path", pts: pts, closed: true, stroke: color, sw: 2});
    }
    return marks;
}

/************************************************************
 *  The column of each node of a graph that flows one way:
 *  one more than the deepest node that leads to it. A cycle
 *  stops at the number of nodes.
 ************************************************************/
function flow_depths(ids, pairs)
{
    let depth = Object.create(null);    /*  the ids are data: no prototype  */
    ids.forEach((id) => {
        depth[id] = 0;
    });
    for(let round = 0; round < ids.length; round++) {
        let moved = false;
        for(let i = 0; i < pairs.length; i++) {
            let from = pairs[i][0];
            let to = pairs[i][1];
            if(depth[from] === undefined || depth[to] === undefined || from === to) {
                continue;
            }
            if(depth[to] < depth[from] + 1 && depth[from] + 1 < ids.length) {
                depth[to] = depth[from] + 1;
                moved = true;
            }
        }
        if(!moved) {
            break;
        }
    }
    return depth;
}

/************************************************************
 *  topology: a few nodes and what joins them, from left to
 *  right as the data flows, each in the colour of its state.
 *  A node may say where it is (`x`, `y`, from 0 to 1). The
 *  graphs a person edits or explores are G6's.
 ************************************************************/
function layout_topology(data, o, box, env)
{
    let ink = env.ink;
    let nodes = Array.isArray(data.nodes)? data.nodes : [];
    let edges = Array.isArray(data.edges)? data.edges : [];
    if(!nodes.length) {
        return [];
    }
    let ids = nodes.map((nd) => nd.id);
    let depth = flow_depths(ids, edges.map((e) => [e.from, e.to]));
    let layers = [];
    nodes.forEach((nd) => {
        let col = depth[nd.id];
        layers[col] = layers[col] || [];
        layers[col].push(nd);
    });
    let pad_x = 34;
    let pad_y = 20;
    let pos = Object.create(null);      /*  the ids are data: no prototype  */
    for(let col = 0; col < layers.length; col++) {
        let layer = layers[col] || [];
        for(let i = 0; i < layer.length; i++) {
            let nd = layer[i];
            let fx = is_number(nd.x)? nd.x : (layers.length > 1? col / (layers.length - 1) : 0.5);
            let fy = is_number(nd.y)? nd.y : (i + 0.5) / layer.length;
            pos[nd.id] = [pad_x + fx * (box.w - 2 * pad_x), pad_y + fy * (box.h - 2 * pad_y - 10)];
        }
    }
    let radius = Math.max(5, Math.min(11, box.h / (nodes.length + 2)));
    let marks = [];
    edges.forEach((e) => {
        let a = pos[e.from];
        let b = pos[e.to];
        if(a && b) {
            marks.push({t: "line", x1: a[0], y1: a[1], x2: b[0], y2: b[1], sw: 2,
                        stroke: ink.states[e.state] || (e.color || ink.muted), dash: e.state === "down"? [4, 4] : undefined});
        }
    });
    nodes.forEach((nd) => {
        let p = pos[nd.id];
        let label = String(nd.label !== undefined? nd.label : nd.id);
        marks.push({t: "circle", cx: p[0], cy: p[1], r: radius, fill: ink.surface,
                    stroke: ink.states[nd.state] || (nd.color || ink.palette[0]), sw: 2.5,
                    d: {id: nd.id, label: label, state: nd.state, text: (typeof nd.text === "string")? nd.text : String(nd.state || "")}});
        marks.push(text(p[0], p[1] + radius + 12, clip_text(label, FONT_SMALL, 90), ink.muted, FONT_SMALL, "middle"));
    });
    return marks;
}

/************************************************************
 *  sankey: how much goes from where to where. A node is as
 *  tall as what crosses it, a link as wide as what it takes.
 ************************************************************/
function layout_sankey(data, o, box, env)
{
    let ink = env.ink;
    let nodes = Array.isArray(data.nodes)? data.nodes : [];
    let links = (Array.isArray(data.links)? data.links : []).filter((l) => l.value > 0);
    if(!nodes.length || !links.length) {
        return [];
    }
    let ids = nodes.map((nd) => nd.id);
    let depth = flow_depths(ids, links.map((l) => [l.from, l.to]));
    let flow_in = Object.create(null);  /*  the ids are data: no prototype  */
    let flow_out = Object.create(null);
    ids.forEach((id) => {
        flow_in[id] = 0;
        flow_out[id] = 0;
    });
    links.forEach((l) => {
        if(flow_out[l.from] !== undefined && flow_in[l.to] !== undefined) {
            flow_out[l.from] += l.value;
            flow_in[l.to] += l.value;
        }
    });
    let layers = [];
    nodes.forEach((nd, i) => {
        let col = depth[nd.id];
        layers[col] = layers[col] || [];
        layers[col].push({node: nd, idx: i, size: Math.max(flow_in[nd.id], flow_out[nd.id])});
    });
    let node_gap = 8;
    let scale = Infinity;
    layers.forEach((layer) => {
        let sum = 0;
        layer.forEach((it) => {
            sum += it.size;
        });
        if(sum > 0) {
            scale = Math.min(scale, (box.h - 8 - node_gap * (layer.length - 1)) / sum);
        }
    });
    if(!is_number(scale) || scale <= 0) {
        return [];
    }
    let node_w = 10;
    let last_w = Math.min(box.w * 0.25, text_w(longest((layers[layers.length - 1] || []).map((it) => String(it.node.label || it.node.id))), FONT_SMALL) + 8);
    let x0 = 2;
    let x1 = box.w - 2 - node_w - last_w;
    let place = Object.create(null);    /*  the ids are data: no prototype  */
    let marks = [];
    layers.forEach((layer, col) => {
        let total = node_gap * (layer.length - 1);
        layer.forEach((it) => {
            total += it.size * scale;
        });
        let y = 4 + (box.h - 8 - total) / 2;
        let x = x0 + (layers.length > 1? col / (layers.length - 1) : 0) * (x1 - x0);
        layer.forEach((it) => {
            let h = Math.max(1, it.size * scale);
            place[it.node.id] = {x: x, y: y, h: h, out: y, into: y, color: yui_chart_color(it.node, it.idx, ink)};
            y += h + node_gap;
        });
    });
    links.forEach((l) => {
        let a = place[l.from];
        let b = place[l.to];
        if(!a || !b) {
            return;
        }
        let thick = l.value * scale;
        let xa = a.x + node_w;
        let xb = b.x;
        let ya = a.out;
        let yb = b.into;
        a.out += thick;
        b.into += thick;
        let steps = 14;
        let pts = new Float32Array(4 * (steps + 1));
        for(let s = 0; s <= steps; s++) {
            let t = s / steps;
            let ease = t * t * (3 - 2 * t);
            let x = xa + (xb - xa) * t;
            let y = ya + (yb - ya) * ease;
            pts[2 * s] = x;
            pts[2 * s + 1] = y;
            pts[2 * (2 * steps + 1 - s)] = x;
            pts[2 * (2 * steps + 1 - s) + 1] = y + thick;
        }
        let from_label = String((nodes[ids.indexOf(l.from)] || {}).label || l.from);
        let to_label = String((nodes[ids.indexOf(l.to)] || {}).label || l.to);
        marks.push({t: "path", pts: pts, closed: true, fill: a.color, o: 0.32,
                    d: {from: l.from, to: l.to, value: l.value, label: `${from_label} → ${to_label}`,
                        text: env.fmt(l.value) + (o.unit? " " + o.unit : "")}});
    });
    nodes.forEach((nd) => {
        let p = place[nd.id];
        if(!p) {
            return;
        }
        let label = String(nd.label !== undefined? nd.label : nd.id);
        let size = Math.max(flow_in[nd.id], flow_out[nd.id]);
        marks.push({t: "rect", x: p.x, y: p.y, w: node_w, h: p.h, rx: 2, fill: p.color,
                    d: {id: nd.id, label: label, value: size, text: env.fmt(size) + (o.unit? " " + o.unit : "")}});
        if(p.h >= 9) {
            let at_end = depth[nd.id] === layers.length - 1 && layers.length > 1;
            marks.push(text(at_end? p.x + node_w + 5 : p.x + node_w + 5, p.y + p.h / 2 + 3.5,
                            clip_text(label, FONT_SMALL, at_end? last_w - 6 : 90), ink.text, FONT_SMALL));
        }
    });
    return marks;
}




                    /***************************
                     *      Registry
                     ***************************/




/************************************************************
 *  Register a kind of chart, the library's or an app's.
 *
 *      def: {
 *          layout(data, options, box, env) -> marks
 *          data    "rows"      an array of records: takes
 *                              EV_APPEND_DATA
 *                  "items"     an array
 *                  "object"    one object
 *      }
 *
 *      yui_chart_register_kind("thermometer", {
 *          data: "object",
 *          layout: (data, o, box, env) => [
 *              {t: "rect", x: box.w / 2 - 6, y: 4, w: 12, h: box.h - 8, rx: 6, fill: env.ink.track},
 *              {t: "rect", x: box.w / 2 - 6, y: box.h - 4 - (box.h - 8) * data.value / 100,
 *               w: 12, h: (box.h - 8) * data.value / 100, rx: 6, fill: env.ink.states.down,
 *               d: {label: "temperature", text: env.fmt(data.value) + " °C"}},
 *          ],
 *      });
 *
 *  Answers 0, or -1 when the definition is no kind (the
 *  caller logs it: this module has no log).
 ************************************************************/
function yui_chart_register_kind(name, def)
{
    if(typeof name !== "string" || !name || !def || typeof def.layout !== "function") {
        return -1;
    }
    KINDS[name] = {
        layout: def.layout,
        data: (def.data === "rows" || def.data === "items")? def.data : "object",
    };
    return 0;
}

function yui_chart_kind(name)
{
    return Object.prototype.hasOwnProperty.call(KINDS, name)? KINDS[name] : null;
}

function yui_chart_kind_names()
{
    return Object.keys(KINDS);
}

/************************************************************
 *  How a number and a moment are written in a language: four
 *  Intl formatters, made once per language and decimals. They
 *  cost some 0.15 ms to make, and a chart that is fed asks
 *  for its environment at each frame. The offset of the time
 *  zone is in the key: a formatter keeps the zone it was made
 *  in, and the machine can move to another.
 ************************************************************/
const FORMATS = new Map();

function formats_of(lang, decimals)
{
    let key = `${lang}|${decimals}|${new Date().getTimezoneOffset()}`;
    let formats = FORMATS.get(key);
    if(formats) {
        return formats;
    }
    try {
        formats = {
            number: new Intl.NumberFormat(lang, {maximumFractionDigits: decimals}),
            clock: new Intl.DateTimeFormat(lang, {hour: "2-digit", minute: "2-digit", hourCycle: "h23"}),
            day: new Intl.DateTimeFormat(lang, {day: "numeric", month: "short"}),
            moment: new Intl.DateTimeFormat(lang, {day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
                                                   second: "2-digit", hourCycle: "h23"}),
        };
    } catch(e) {
        let clock = new Intl.DateTimeFormat(undefined, {hour: "2-digit", minute: "2-digit", hourCycle: "h23"});
        formats = {
            number: new Intl.NumberFormat(undefined, {maximumFractionDigits: decimals}),
            clock: clock,
            day: new Intl.DateTimeFormat(undefined, {day: "numeric", month: "short"}),
            moment: clock,
        };
    }
    FORMATS.set(key, formats);
    return formats;
}

/************************************************************
 *  The environment of a layout: the ink, and how a number
 *  and a moment are written in a language.
 *
 *      o: {decimals}   the most decimals of a number (2 when
 *                      omitted)
 ************************************************************/
function yui_chart_env(ink, language, o)
{
    let decimals = (o && is_number(o.decimals))? o.decimals : 2;
    let {number, clock, day, moment} = formats_of(language || undefined, decimals);
    return {
        ink: ink,
        memo: {},
        fmt: (v) => is_number(v)? number.format(v) : "–",
        /*  A moment, in seconds: the hour inside a day, the day from
         *  there on, and all of it when no span is given (a datum)  */
        fmt_time: (seconds, span) => {
            if(!is_number(seconds)) {
                return "–";
            }
            let date = new Date(seconds * 1000);
            if(!span) {
                return moment.format(date);
            }
            return (span >= 86400)? day.format(date) : clock.format(date);
        },
    };
}

yui_chart_register_kind("line",             {data: "rows",   layout: layout_line});
yui_chart_register_kind("area",             {data: "rows",   layout: layout_area});
yui_chart_register_kind("band",             {data: "rows",   layout: layout_band});
yui_chart_register_kind("stacked_bars",     {data: "rows",   layout: layout_stacked_bars});
yui_chart_register_kind("bars",             {data: "items",  layout: layout_bars});
yui_chart_register_kind("histogram",        {data: "items",  layout: layout_histogram});
yui_chart_register_kind("donut",            {data: "items",  layout: layout_donut});
yui_chart_register_kind("treemap",          {data: "items",  layout: layout_treemap});
yui_chart_register_kind("funnel",           {data: "items",  layout: layout_funnel});
yui_chart_register_kind("waterfall",        {data: "items",  layout: layout_waterfall});
yui_chart_register_kind("topn",             {data: "items",  layout: layout_topn});
yui_chart_register_kind("status_grid",      {data: "items",  layout: layout_status_grid});
yui_chart_register_kind("boxplot",          {data: "items",  layout: layout_boxplot});
yui_chart_register_kind("scatter",          {data: "items",  layout: layout_scatter});
yui_chart_register_kind("state_timeline",   {data: "items",  layout: layout_state_timeline});
yui_chart_register_kind("calendar",         {data: "items",  layout: layout_calendar});
yui_chart_register_kind("kpi",              {data: "object", layout: layout_kpi});
yui_chart_register_kind("sparkline",        {data: "object", layout: layout_sparkline});
yui_chart_register_kind("gauge",            {data: "object", layout: layout_gauge});
yui_chart_register_kind("bullet",           {data: "object", layout: layout_bullet});
yui_chart_register_kind("heatmap",          {data: "object", layout: layout_heatmap});
yui_chart_register_kind("radar",            {data: "object", layout: layout_radar});
yui_chart_register_kind("topology",         {data: "object", layout: layout_topology});
yui_chart_register_kind("sankey",           {data: "object", layout: layout_sankey});

export {
    yui_chart_register_kind,
    yui_chart_kind,
    yui_chart_kind_names,
    yui_chart_env,
    nice_ticks,
    squarify,
    line_points,
    five_numbers,
};

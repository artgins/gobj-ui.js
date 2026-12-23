/***********************************************************************
 *          yui_chart_kinds.test.js
 *
 *      The kinds of chart of C_YUI_CHART, read as scenes: every kind
 *      lays out the sample the demo shows, inside its box and with no
 *      number that is not one, in a wide box and in a narrow one; and
 *      the two things the speed rests on -- a line of more points than
 *      pixels costs the width of the chart, and many items are one
 *      mark.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect} from "vitest";

import {
    yui_chart_kind,
    yui_chart_kind_names,
    yui_chart_register_kind,
    yui_chart_env,
    nice_ticks,
    squarify,
    five_numbers,
    line_points,
} from "./yui_chart_kinds.js";
import {yui_scene_count, yui_scene_hit} from "./yui_chart_scene.js";
import {yui_chart_ink, yui_chart_color} from "./yui_chart_ink.js";
import {CHART_SAMPLES, cpu_rows, scatter_items, grid_items} from "../test-app/src/chart_samples.js";

const SAMPLES = CHART_SAMPLES.flatMap((section) => section.charts);

function env_of(options)
{
    return yui_chart_env(yui_chart_ink(), "en", options || {});
}

function lay_out(sample, box)
{
    let options = Object.assign({}, sample.options || {});
    if(sample.unit && options.unit === undefined) {
        options.unit = sample.unit;
    }
    return yui_chart_kind(sample.kind).layout(sample.data, options, box, env_of(options));
}

/*  Every number of a mark, with the name of where it is  */
function numbers_of(mark)
{
    let out = [];
    for(let key in mark) {
        let v = mark[key];
        if(typeof v === "number") {
            out.push([key, v]);
        } else if(key === "pts" || key === "g") {
            let n = (key === "pts")? 2 * (mark.n !== undefined? mark.n : v.length >> 1)
                : (mark.t === "rects"? 4 : 2) * mark.n;
            for(let i = 0; i < n; i++) {
                out.push([`${key}[${i}]`, v[i]]);
            }
        }
    }
    return out;
}

describe("every kind lays out its sample", () => {
    test("the samples cover every kind the library registers", () => {
        let sampled = new Set(SAMPLES.map((s) => s.kind));
        expect(yui_chart_kind_names().filter((name) => !sampled.has(name))).toEqual([]);
    });

    for(const box of [{w: 640, h: 200}, {w: 320, h: 140}, {w: 150, h: 90}]) {
        for(const sample of SAMPLES) {
            test(`${sample.kind} "${sample.title}" in ${box.w}x${box.h}`, () => {
                let marks = lay_out(sample, box);
                expect(Array.isArray(marks)).toBe(true);
                expect(marks.length).toBeGreaterThan(0);
                for(const mark of marks) {
                    for(const [name, v] of numbers_of(mark)) {
                        if(!Number.isFinite(v)) {
                            throw new Error(`${sample.kind}: ${mark.t}.${name} is ${v}`);
                        }
                    }
                    if(mark.t === "text") {
                        expect(typeof mark.s).toBe("string");
                        expect(mark.fill).toBeTruthy();
                    }
                }
            });
        }
    }

    test("no data is no scene, never a throw", () => {
        for(const name of yui_chart_kind_names()) {
            let kind = yui_chart_kind(name);
            let nothing = (kind.data === "object")? {} : [];
            expect(kind.layout(nothing, {}, {w: 320, h: 140}, env_of())).toEqual([]);
        }
    });
});

describe("the cost of a chart is its size on the screen", () => {
    test("a line of a million rows is cut to the pixels of its plot", () => {
        let rows = cpu_rows(1000000, 1);
        let marks = yui_chart_kind("line").layout(rows, {}, {w: 600, h: 200}, env_of());
        let line = marks.find((m) => m.t === "path" && m.stroke && !m.closed);
        let points = (line.n !== undefined)? line.n : line.pts.length >> 1;
        expect(points).toBeGreaterThan(600);
        expect(points).toBeLessThanOrEqual(2 * 600 + 4);
        expect(yui_scene_count(marks)).toBeLessThan(100);
    });

    test("the cut keeps the lowest and the highest of the series", () => {
        let rows = cpu_rows(50000, 1);
        rows[31000].cpu = 99.9;
        rows[12000].cpu = 0.1;
        let marks = yui_chart_kind("line").layout(rows, {y_min: 0, y_max: 100}, {w: 400, h: 200}, env_of());
        let line = marks.find((m) => m.t === "path" && m.stroke && !m.closed);
        let top = Infinity;
        let bottom = -Infinity;
        for(let i = 0; i < line.n; i++) {
            top = Math.min(top, line.pts[2 * i + 1]);
            bottom = Math.max(bottom, line.pts[2 * i + 1]);
        }
        /*  y = 8 is 100 and y = 182 is 0 in a plot of 200px  */
        expect(top).toBeLessThan(8.5);
        expect(bottom).toBeGreaterThan(181.5);
    });

    test("a row with no X is left out of a line, cut or not", () => {
        for(let n of [100, 5000]) {
            let x = new Float64Array(n);
            let y = new Float64Array(n);
            for(let i = 0; i < n; i++) {
                x[i] = (i % 10 === 3)? NaN : i;
                y[i] = i % 7;
            }
            let line = line_points(x, y, n, (v) => v / n * 100, (v) => v, 0, 100);
            expect(line.n).toBeGreaterThan(0);
            for(let i = 0; i < 2 * line.n; i++) {
                expect(Number.isFinite(line.pts[i])).toBe(true);
            }
        }
    });

    test("rows not sorted by X never read past the points of the cut", () => {
        let n = 5000;
        let x = new Float64Array(n);
        let y = new Float64Array(n);
        for(let i = 0; i < n; i++) {
            x[i] = (i % 2)? i : n - i;
            y[i] = i % 7;
        }
        let line = line_points(x, y, n, (v) => v / n * 100, (v) => v, 0, 100);
        expect(line.n).toBeGreaterThan(204);
        expect(2 * line.n).toBeLessThanOrEqual(line.pts.length);
        for(let i = 0; i < 2 * line.n; i++) {
            expect(Number.isFinite(line.pts[i])).toBe(true);
        }
    });

    test("the columns of the rows are worked out once per data", () => {
        let rows = cpu_rows(1000, 1);
        let env = env_of();
        yui_chart_kind("line").layout(rows, {}, {w: 300, h: 150}, env);
        let cols = env.memo.cols;
        yui_chart_kind("line").layout(rows, {}, {w: 500, h: 150}, env);
        expect(env.memo.cols).toBe(cols);
    });

    test("the formatters of a language are made once, and each language has its own", () => {
        let moment = 1766188800;
        env_of({decimals: 1});
        yui_chart_env(yui_chart_ink(), "es", {decimals: 1});
        let made = 0;
        let NumberFormat = Intl.NumberFormat;
        Intl.NumberFormat = function(...args) {
            made++;
            return new NumberFormat(...args);
        };
        try {
            let en = env_of({decimals: 1});
            let es = yui_chart_env(yui_chart_ink(), "es", {decimals: 1});
            expect(made).toBe(0);
            expect([en.fmt(1234.56), es.fmt(12345.67)]).toEqual(["1,234.6", "12.345,7"]);
            expect(env_of({decimals: 0}).fmt(2.6)).toBe("3");
            expect(made).toBe(1);
            expect(en.fmt_time(moment, 86400 * 9)).not.toBe(es.fmt_time(moment, 86400 * 9));
            expect(yui_chart_env(yui_chart_ink(), "not a language", {}).fmt(1)).toBe("1");
        } finally {
            Intl.NumberFormat = NumberFormat;
        }
    });

    test("a hundred thousand dots are one mark", () => {
        let marks = yui_chart_kind("scatter").layout(scatter_items(100000), {}, {w: 600, h: 300}, env_of());
        let dots = marks.filter((m) => m.t === "dots");
        expect(dots.length).toBe(1);
        expect(dots[0].n).toBe(100004);
        expect(marks.length).toBeLessThan(40);
    });

    test("ten thousand cells of a grid are one mark, and each is found", () => {
        let items = grid_items(10000);
        let marks = yui_chart_kind("status_grid").layout(items, {}, {w: 600, h: 300}, env_of());
        expect(marks.length).toBe(1);
        let g = marks[0].g;
        let hit = yui_scene_hit(marks, g[4 * 4321] + 0.5, g[4 * 4321 + 1] + 0.5, yui_chart_ink());
        expect(hit.index).toBe(4321);
        expect(hit.d.label).toBe(items[4321].label);
        expect(hit.d.state).toBe(items[4321].state);
    });

    test("a heatmap fills its cells with the steps of the ramp, not a colour each", () => {
        let values = [];
        for(let i = 0; i < 100; i++) {
            let row = [];
            for(let j = 0; j < 400; j++) {
                row.push(Math.sin(i / 9) * Math.cos(j / 31));
            }
            values.push(row);
        }
        let marks = yui_chart_kind("heatmap").layout({values: values}, {}, {w: 800, h: 300}, env_of());
        expect(marks.length).toBe(1);
        expect(marks[0].n).toBe(40000);
        expect(marks[0].fills.length).toBeLessThanOrEqual(17);
    });
});

describe("a bad datum costs nothing", () => {
    test("a calendar of too many days is refused before it is built, with its two dates", () => {
        let items = [{date: "2026-12-20", value: 1}, {date: "20226-12-20", value: 1}];
        let before = Date.now();
        expect(() => yui_chart_kind("calendar").layout(items, {}, {w: 600, h: 140}, env_of()))
            .toThrow(/2026-12-20.*20226-12-20.*3700/);
        expect(Date.now() - before).toBeLessThan(50);
    });

    test("a histogram of too many classes is refused before they are made", () => {
        let kind = yui_chart_kind("histogram");
        let box = {w: 600, h: 140};
        expect(kind.layout([1, 2, 3], {bins: 10000}, box, env_of()).length).toBeGreaterThan(0);
        expect(() => kind.layout([1, 2, 3], {bins: 10001}, box, env_of())).toThrow(/10001.*10000/);
        expect(() => kind.layout([1, 2, 3], {bins: 1e9}, box, env_of())).toThrow(/1000000000.*10000/);
    });

    test("a calendar of ten years is drawn", () => {
        let marks = yui_chart_kind("calendar").layout(
            [{date: "2017-01-01", value: 1}, {date: "2026-12-31", value: 3}], {}, {w: 600, h: 140}, env_of()
        );
        expect(marks[0].n).toBe(3652);
    });

    test("a heatmap of too many cells is refused before it is built", () => {
        /*  One long row makes every row as long  */
        let values = [];
        for(let i = 0; i < 5000; i++) {
            values.push([1]);
        }
        values.push(new Array(1000).fill(1));
        expect(() => yui_chart_kind("heatmap").layout({values: values}, {}, {w: 600, h: 140}, env_of()))
            .toThrow(/5001 rows of 1000/);
    });

    test("a row of a heatmap that is no list is a row with no value", () => {
        let marks = yui_chart_kind("heatmap").layout({values: [[1, 2], null, [3, 4]]}, {}, {w: 600, h: 140}, env_of());
        expect(marks[0].n).toBe(6);
        expect(marks[0].d(2).value).toBe(null);
        expect(marks[0].d(4).value).toBe(3);
    });

    test("a state named like a property of every object has no colour of its own", () => {
        let ink = yui_chart_ink();
        for(let state of ["constructor", "toString", "__proto__"]) {
            expect(yui_chart_color({state: state}, 0, ink)).toBe(ink.palette[0]);
            let kpi = yui_chart_kind("kpi").layout({value: 1, delta: 2, state: state}, {}, {w: 300, h: 140}, env_of());
            let topology = yui_chart_kind("topology").layout(
                {nodes: [{id: "a", state: state}, {id: "b"}], edges: [{from: "a", to: "b", state: state},
                    {from: "constructor", to: "b"}]},
                {}, {w: 300, h: 140}, env_of()
            );
            for(let mark of kpi.concat(topology)) {
                for(let key of ["fill", "stroke"]) {
                    if(mark[key] !== undefined) {
                        expect(typeof mark[key]).toBe("string");
                    }
                }
                for(let [name, v] of numbers_of(mark)) {
                    expect([mark.t, name, Number.isFinite(v)]).toEqual([mark.t, name, true]);
                }
            }
            /*  An edge to a node that is not there is no line  */
            expect(topology.filter((m) => m.t === "line").length).toBe(1);
            expect(topology.every((m) => m.t !== "line" || typeof m.x1 === "number")).toBe(true);
        }
    });

    test("a colour of a span named like a property of every object is a colour like any other", () => {
        let marks = yui_chart_kind("state_timeline").layout(
            [{label: "a", spans: [{from: 0, to: 5, color: "constructor"}]}], {x_time: false}, {w: 300, h: 140}, env_of()
        );
        let rects = marks.find((m) => m.t === "rects");
        expect(rects.fills[rects.fi[0]]).toBe("constructor");
    });
});

describe("the datum under the pointer", () => {
    test("a line answers the row nearest to the pointer, with its series", () => {
        let rows = [{tm: 100, a: 1, b: 10}, {tm: 200, a: 2, b: 20}, {tm: 300, a: 3, b: 30}];
        let o = {series: [{id: "a", label: "A"}, {id: "b", label: "B"}], x_time: false};
        let marks = yui_chart_kind("line").layout(rows, o, {w: 400, h: 200}, env_of());
        let xhit = marks.find((m) => m.t === "xhit");
        let hit = yui_scene_hit(marks, xhit.x0 + (xhit.x1 - xhit.x0) * 0.55, 100, yui_chart_ink());
        expect(hit.index).toBe(1);
        expect(hit.d.rows.map((r) => [r[0], r[1]])).toEqual([["A", "2"], ["B", "20"]]);
        /*  The cursor and a dot per series  */
        expect(hit.focus.length).toBe(3);
    });

    test("a share of a donut is found by its angle and carries its share", () => {
        let marks = yui_chart_kind("donut").layout(
            [{label: "a", value: 3}, {label: "b", value: 1}], {legend: false}, {w: 200, h: 200}, env_of()
        );
        let arc = marks.find((m) => m.t === "arc" && m.d.label === "b");
        let mid = (arc.a0 + arc.a1) / 2;
        let hit = yui_scene_hit(marks, arc.cx + Math.cos(mid) * arc.r, arc.cy + Math.sin(mid) * arc.r, yui_chart_ink());
        expect(hit.d.label).toBe("b");
        expect(hit.d.share).toBeCloseTo(0.25);
    });

    test("a datum is plain json: it travels in an event", () => {
        for(const sample of SAMPLES) {
            let marks = lay_out(sample, {w: 400, h: 180});
            for(const mark of marks) {
                if(mark.d === undefined) {
                    continue;
                }
                let d = (typeof mark.d === "function")? mark.d(0) : mark.d;
                expect(JSON.parse(JSON.stringify(d))).toEqual(d);
            }
        }
    });
});

describe("the helpers", () => {
    test("nice_ticks holds the range in round numbers", () => {
        expect(nice_ticks(0, 100, 4).ticks).toEqual([0, 20, 40, 60, 80, 100]);
        expect(nice_ticks(3, 97, 4).ticks).toEqual([0, 20, 40, 60, 80, 100]);
        let one = nice_ticks(5, 5, 4);
        expect(one.max).toBeGreaterThan(one.min);
        expect(nice_ticks(NaN, NaN, 4).ticks.length).toBeGreaterThan(1);
    });

    test("squarify fills the box with areas in the proportion of the values", () => {
        let rects = squarify([6, 6, 4, 3, 2, 2, 1], 0, 0, 600, 400);
        let total = rects.reduce((sum, r) => sum + r.w * r.h, 0);
        expect(total).toBeCloseTo(240000, 3);
        expect(rects[0].w * rects[0].h).toBeCloseTo(60000, 3);
        for(const r of rects) {
            expect(r.x + r.w).toBeLessThanOrEqual(600.001);
            expect(r.y + r.h).toBeLessThanOrEqual(400.001);
        }
    });

    test("five_numbers puts what is far from the box among the outliers", () => {
        let five = five_numbers([1, 2, 3, 4, 5, 6, 7, 8, 9, 100]);
        expect(five.median).toBeCloseTo(5.5);
        expect(five.max).toBe(9);
        expect(five.outliers).toEqual([100]);
    });

    test("an app registers a kind of its own, and a wrong one is refused", () => {
        expect(yui_chart_register_kind("test_bar", {
            data: "object",
            layout: (data, o, box, env) => [{t: "rect", x: 0, y: 0, w: box.w * data.value, h: 4, fill: env.ink.palette[0]}],
        })).toBe(0);
        expect(yui_chart_kind("test_bar").layout({value: 0.5}, {}, {w: 100, h: 10}, env_of())[0].w).toBe(50);
        expect(yui_chart_register_kind("nothing", {})).toBe(-1);
        expect(yui_chart_kind("constructor")).toBe(null);
    });
});

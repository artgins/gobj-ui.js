// @vitest-environment jsdom
/***********************************************************************
 *          uplot_zoom.test.js
 *
 *      yui_uplot_zoom.js against the real uPlot, and C_YUI_UPLOT with it.
 *
 *      A chart of the scenarios of a deploy center never zoomed: its X
 *      had `range: () => window`, and uPlot passes the span of a drag
 *      through that range. And every chart lost its zoom at the next
 *      data: setData() puts the X back on the data. A touch screen had
 *      no zoom at all.
 *
 *      Pinned here, with uPlot itself (jsdom has no canvas: the chart
 *      is given a double of one, the rest is uPlot's own code):
 *        - a `range` of the X wrapped by yui_uplot_zoomable_range()
 *          gives the window of the chart at the start, and lets a zoom
 *          through;
 *        - a zoom of the person stays when yui_uplot_set_data() loads
 *          new data, and a double click ends it;
 *        - two fingers zoom and pan, and the values under them stay
 *          under them; a pinch past all the data, and a double tap, go
 *          back;
 *        - C_YUI_UPLOT: EV_LOAD_DATA and EV_APPEND_DATA keep the zoom,
 *          its `range` of the X is wrapped, and `zoom: false` is the
 *          drag of uPlot alone, undone by the data.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect, beforeAll} from "vitest";

/*  What uPlot asks of the page that jsdom does not have  */
const NOOP = new Proxy(function() {}, {
    get: (target, key) => (key === "measureText"? () => ({width: 10}) : NOOP),
    apply: () => NOOP
});
HTMLCanvasElement.prototype.getContext = () => NOOP;
globalThis.Path2D = class {
    moveTo() {
    }
    lineTo() {
    }
    rect() {
    }
    arc() {
    }
    closePath() {
    }
    bezierCurveTo() {
    }
    quadraticCurveTo() {
    }
    addPath() {
    }
};
window.matchMedia = () => ({matches: false, addEventListener() {}, removeEventListener() {}});
globalThis.matchMedia = window.matchMedia;
globalThis.ResizeObserver = class {
    observe() {
    }
    disconnect() {
    }
};

const uPlot = (await import("uplot")).default;
const {yui_uplot_zoom, yui_uplot_zoomable_range, yui_uplot_set_data, yui_uplot_zoomed} =
    await import("./yui_uplot_zoom.js");

const {
    gobj_start_up, gobj_create_yuno, gobj_create_pure_child, gclass_create,
    gobj_send_event, gobj_read_attr, set_log_callback, SDATA_END,
} = await import("@yuneta/gobj-js");
const {register_c_yui_uplot} = await import("./c_yui_uplot.js");

/*  uPlot draws in a microtask  */
function drawn()
{
    return new Promise((resolve) => setTimeout(resolve, 0));
}

const WINDOW = [1000, 1400];

function columns(n)
{
    let xs = [];
    let ys = [];
    for(let i = 0; i < n; i++) {
        xs.push(1000 + i);
        ys.push(i);
    }
    return [xs, ys];
}

function span(u)
{
    return [Math.round(u.scales.x.min), Math.round(u.scales.x.max)];
}

/*  A drag of the mouse from x0 to x1, as uPlot's mouseUp ends it: the
 *  selection, then the X, then the selection hidden  */
function drag(u, x0, x1)
{
    const left = u.valToPos(x0, "x");
    const right = u.valToPos(x1, "x");
    u.setSelect({left, width: right - left, top: 0, height: 10});
    u.setScale("x", {min: u.posToVal(left, "x"), max: u.posToVal(right, "x")});
    u.setSelect({left: 0, width: 0, top: 0, height: 0}, false);
}

/*  Touches at x, in the pixels of the plot  */
function touch_event(u, type, now, changed, time_stamp)
{
    const rect = u.over.getBoundingClientRect();
    const at = (list) => list.map((x) => ({clientX: rect.left + x, clientY: rect.top + 50}));
    const ev = new Event(type);
    Object.defineProperty(ev, "touches", {value: at(now)});
    Object.defineProperty(ev, "changedTouches", {value: at(changed || [])});
    if(time_stamp !== undefined) {
        Object.defineProperty(ev, "timeStamp", {value: time_stamp});
    }
    u.over.dispatchEvent(ev);
}

function plot_width(u)
{
    return u.valToPos(u.scales.x.max, "x") - u.valToPos(u.scales.x.min, "x");
}

function chart_with_window()
{
    const $el = document.createElement("div");
    document.body.appendChild($el);
    return new uPlot({
        width: 400,
        height: 200,
        scales: {x: {time: true, range: yui_uplot_zoomable_range(() => WINDOW)}},
        series: [{}, {label: "a"}],
        plugins: [yui_uplot_zoom()],
    }, columns(360), $el);
}

describe("yui_uplot_zoomable_range()", () => {

    test("the span of the data goes to the range of the chart, a zoom is answered as it is", () => {
        const range = yui_uplot_zoomable_range(() => WINDOW);
        const u = {data: [[10, 20, 30]]};
        expect(range(u, 10, 30)).toEqual(WINDOW);
        expect(range(u, null, null)).toEqual(WINDOW);
        expect(range(u, 15, 25)).toEqual([15, 25]);
        /*  One point: uPlot spans a day after it  */
        expect(range({data: [[10]]}, 10, 10 + 86400)).toEqual(WINDOW);
        /*  No data  */
        expect(range({data: [[]]}, 5, 6)).toEqual(WINDOW);
        /*  A fixed range  */
        expect(yui_uplot_zoomable_range([0, 99])(u, 10, 30)).toEqual([0, 99]);
    });

    test("uPlot without it never zooms a chart whose range is its window", async () => {
        const $el = document.createElement("div");
        document.body.appendChild($el);
        const u = new uPlot({
            width: 400, height: 200,
            scales: {x: {time: true, range: () => WINDOW}},
            series: [{}, {label: "a"}],
        }, columns(360), $el);
        await drawn();
        drag(u, 1100, 1200);
        await drawn();
        expect(span(u)).toEqual(WINDOW);
        u.destroy();
    });
});

describe("yui_uplot_zoom(): the mouse and the data", () => {

    test("the window at the start, a drag zooms, a load keeps it, a double click ends it", async () => {
        const u = chart_with_window();
        await drawn();
        expect(span(u)).toEqual(WINDOW);
        expect(yui_uplot_zoomed(u)).toBe(false);

        drag(u, 1100, 1200);
        await drawn();
        expect(span(u)).toEqual([1100, 1200]);
        expect(yui_uplot_zoomed(u)).toBe(true);

        const more = columns(361);
        yui_uplot_set_data(u, more);
        await drawn();
        expect(span(u)).toEqual([1100, 1200]);
        expect(yui_uplot_zoomed(u)).toBe(true);
        expect(u.data[0].length).toBe(361);

        /*  uPlot's double click: setData() of what it holds  */
        u.setData(u.data);
        await drawn();
        expect(span(u)).toEqual(WINDOW);
        expect(yui_uplot_zoomed(u)).toBe(false);

        /*  No zoom: a load follows the data  */
        yui_uplot_set_data(u, columns(362));
        await drawn();
        expect(span(u)).toEqual(WINDOW);
        expect(yui_uplot_zoomed(u)).toBe(false);
        u.destroy();
    });

    test("a setScale() of the app ends the zoom of the person", async () => {
        const u = chart_with_window();
        await drawn();
        drag(u, 1100, 1200);
        await drawn();
        u.setScale("x", {min: 1050, max: 1150});
        await drawn();
        expect(span(u)).toEqual([1050, 1150]);
        expect(yui_uplot_zoomed(u)).toBe(false);
        u.destroy();
    });
});

describe("yui_uplot_zoom(): the fingers", () => {

    test("over the plot the page scrolls with one finger, and leaves the pinch to the chart", async () => {
        const u = chart_with_window();
        await drawn();
        expect(u.over.style.touchAction).toBe("pan-x pan-y");
        u.destroy();
    });

    test("two fingers apart zoom, the values under them stay under them, moved together they pan", async () => {
        const u = chart_with_window();
        await drawn();
        const w = plot_width(u);
        const va = u.posToVal(w * 0.4, "x");
        const vb = u.posToVal(w * 0.6, "x");

        touch_event(u, "touchstart", [w * 0.4, w * 0.6]);
        touch_event(u, "touchmove", [w * 0.2, w * 0.8]);
        await drawn();
        expect(Math.abs(u.valToPos(va, "x") - w * 0.2)).toBeLessThan(1);
        expect(Math.abs(u.valToPos(vb, "x") - w * 0.8)).toBeLessThan(1);
        expect(yui_uplot_zoomed(u)).toBe(true);

        touch_event(u, "touchmove", [w * 0.3, w * 0.9]);
        await drawn();
        expect(Math.abs(u.valToPos(va, "x") - w * 0.3)).toBeLessThan(1);
        touch_event(u, "touchend", [], [w * 0.3, w * 0.9]);

        /*  A load keeps the zoom of the fingers too  */
        const zoom = span(u);
        yui_uplot_set_data(u, columns(361));
        await drawn();
        expect(span(u)).toEqual(zoom);
        u.destroy();
    });

    test("fingers together zoom out, and past all the data go back to it", async () => {
        const u = chart_with_window();
        await drawn();
        const w = plot_width(u);
        touch_event(u, "touchstart", [w * 0.4, w * 0.6]);
        touch_event(u, "touchmove", [w * 0.1, w * 0.9]);
        touch_event(u, "touchend", [], [w * 0.1, w * 0.9]);
        await drawn();
        const zoomed = span(u);

        touch_event(u, "touchstart", [w * 0.01, w * 0.99]);
        touch_event(u, "touchmove", [w * 0.30, w * 0.70]);
        await drawn();
        const out = span(u);
        expect(out[1] - out[0]).toBeGreaterThan(zoomed[1] - zoomed[0]);
        expect(yui_uplot_zoomed(u)).toBe(true);

        touch_event(u, "touchmove", [w * 0.45, w * 0.55]);
        await drawn();
        touch_event(u, "touchend", [], [w * 0.45, w * 0.55]);
        expect(span(u)).toEqual(WINDOW);
        expect(yui_uplot_zoomed(u)).toBe(false);
        u.destroy();
    });

    test("a double tap goes back to all the data; two taps far in time or place do not", async () => {
        const u = chart_with_window();
        await drawn();
        const w = plot_width(u);
        drag(u, 1100, 1200);
        await drawn();

        const tap = (x, at) => {
            touch_event(u, "touchstart", [x], [x], at);
            touch_event(u, "touchend", [], [x], at + 80);
        };
        tap(w * 0.5, 1000);
        tap(w * 0.5, 2000);         // a second later: two taps
        await drawn();
        expect(yui_uplot_zoomed(u)).toBe(true);
        tap(w * 0.1, 2200);
        tap(w * 0.9, 2400);         // far apart
        await drawn();
        expect(yui_uplot_zoomed(u)).toBe(true);

        tap(w * 0.5, 3000);
        tap(w * 0.5, 3200);
        await drawn();
        expect(span(u)).toEqual(WINDOW);
        expect(yui_uplot_zoomed(u)).toBe(false);
        u.destroy();
    });
});

describe("yui_uplot_zoom(): a tap shows the values of the point", () => {

    /*  What a browser sends after a tap: the touch, then a mouse to the
     *  point, then the mouse away  */
    function tap_and_mouse(u, x, at, leave_at)
    {
        touch_event(u, "touchstart", [x], [x], at);
        touch_event(u, "touchend", [], [x], at + 60);
        const rect = u.over.getBoundingClientRect();
        for(const type of ["mouseenter", "mousemove"]) {
            const ev = new MouseEvent(type, {clientX: rect.left + x, clientY: rect.top + 50});
            Object.defineProperty(ev, "timeStamp", {value: at + 70});
            u.over.dispatchEvent(ev);
        }
        const leave = new MouseEvent("mouseleave", {clientX: rect.left + x, clientY: rect.top + 50});
        Object.defineProperty(leave, "timeStamp", {value: leave_at});
        u.over.dispatchEvent(leave);
    }

    test("without the plugin uPlot hides them with the mouseleave that follows the tap", async () => {
        const $el = document.createElement("div");
        document.body.appendChild($el);
        const u = new uPlot({width: 400, height: 200, series: [{}, {label: "a"}]}, columns(360), $el);
        await drawn();
        tap_and_mouse(u, plot_width(u) * 0.5, 1000, 1080);
        await drawn();
        expect(u.cursor.left).toBeLessThan(0);
        u.destroy();
    });

    test("with the plugin they stay, move with the next tap, and go with a mouseleave later", async () => {
        const u = chart_with_window();
        await drawn();
        const w = plot_width(u);
        tap_and_mouse(u, w * 0.5, 1000, 1080);
        await drawn();
        expect(Math.round(u.cursor.left)).toBe(Math.round(w * 0.5));
        expect(u.cursor.idx).not.toBe(null);

        tap_and_mouse(u, w * 0.25, 3000, 3080);
        await drawn();
        expect(Math.round(u.cursor.left)).toBe(Math.round(w * 0.25));

        /*  A tap off the chart, seconds later: the mouse leaves it  */
        const leave = new MouseEvent("mouseleave", {clientX: 0, clientY: 0});
        Object.defineProperty(leave, "timeStamp", {value: 9000});
        u.over.dispatchEvent(leave);
        await drawn();
        expect(u.cursor.left).toBeLessThan(0);

        /*  A mouse that leaves with no tap before is uPlot's, as always  */
        const rect = u.over.getBoundingClientRect();
        const move = new MouseEvent("mousemove", {clientX: rect.left + w * 0.5, clientY: rect.top + 50});
        Object.defineProperty(move, "timeStamp", {value: 20000});
        u.over.dispatchEvent(move);
        const away = new MouseEvent("mouseleave", {clientX: 0, clientY: 0});
        Object.defineProperty(away, "timeStamp", {value: 20010});
        u.over.dispatchEvent(away);
        await drawn();
        expect(u.cursor.left).toBeLessThan(0);
        u.destroy();
    });

    test("a touch off the chart takes them away: the browser sends no mouseleave then", async () => {
        const u = chart_with_window();
        await drawn();
        tap_and_mouse(u, plot_width(u) * 0.5, 1000, 1080);
        await drawn();
        expect(u.cursor.left).toBeGreaterThanOrEqual(0);

        /*  A touch on the chart keeps them  */
        touch_event(u, "touchstart", [plot_width(u) * 0.5, plot_width(u) * 0.6]);
        touch_event(u, "touchend", [], [plot_width(u) * 0.5, plot_width(u) * 0.6]);
        await drawn();
        expect(u.cursor.left).toBeGreaterThanOrEqual(0);

        const $elsewhere = document.createElement("p");
        document.body.appendChild($elsewhere);
        const ev = new Event("touchstart", {bubbles: true});
        Object.defineProperty(ev, "touches", {value: [{clientX: 1, clientY: 1}]});
        $elsewhere.dispatchEvent(ev);
        await drawn();
        expect(u.cursor.left).toBeLessThan(0);
        u.destroy();
    });

    test("a mouseleave the app binds is kept, and skipped after a tap the same way", async () => {
        const $el = document.createElement("div");
        document.body.appendChild($el);
        let calls = 0;
        const u = new uPlot({
            width: 400, height: 200, series: [{}, {label: "a"}],
            cursor: {bind: {mouseleave: (self, targ, handler) => (e) => {
                calls++;
                handler(e);
            }}},
            plugins: [yui_uplot_zoom()],
        }, columns(360), $el);
        await drawn();
        tap_and_mouse(u, plot_width(u) * 0.5, 1000, 1080);
        await drawn();
        expect(calls).toBe(0);
        expect(u.cursor.left).toBeGreaterThanOrEqual(0);
        const away = new MouseEvent("mouseleave", {clientX: 0, clientY: 0});
        Object.defineProperty(away, "timeStamp", {value: 9000});
        u.over.dispatchEvent(away);
        await drawn();
        expect(calls).toBe(1);
        expect(u.cursor.left).toBeLessThan(0);
        u.destroy();
    });
});

describe("C_YUI_UPLOT", () => {

    let yuno = null;
    let seq = 0;
    const logged = [];

    beforeAll(() => {
        gobj_start_up(null, null, null, null, null, null, null);
        set_log_callback((level, msg) => {
            logged.push({level: String(level), msg: String(msg)});
        });
        gclass_create("C_TEST_UPLOT_ZOOM_HOST", [], [["ST_IDLE", []]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
        register_c_yui_uplot();
        yuno = gobj_create_yuno("uplot_zoom_yuno", "C_TEST_UPLOT_ZOOM_HOST", {});
    });

    const ROWS = columns(360)[0].map((tm, i) => ({tm, a: i}));

    function chart(kw)
    {
        const $el = document.createElement("div");
        document.body.appendChild($el);
        const g = gobj_create_pure_child(`zoom_chart_${++seq}`, "C_YUI_UPLOT", Object.assign({
            $container: $el, width: 400, height: 200,
            scales: {x: {time: true, range: () => WINDOW}},
        }, kw || {}), yuno);
        gobj_send_event(g, "EV_ADD_SERIE", {id: "a", label: "a"}, yuno);
        gobj_send_event(g, "EV_LOAD_DATA", ROWS, yuno);
        return g;
    }

    test("its range of the X lets a zoom through, and the data keeps it", async () => {
        const g = chart();
        const u = gobj_read_attr(g, "uplot");
        await drawn();
        expect(span(u)).toEqual(WINDOW);

        drag(u, 1100, 1200);
        await drawn();
        expect(span(u)).toEqual([1100, 1200]);

        gobj_send_event(g, "EV_APPEND_DATA", {rows: [{tm: 1360, a: 360}], drop: 1}, yuno);
        await drawn();
        expect(span(u)).toEqual([1100, 1200]);
        expect(u.data[0][u.data[0].length - 1]).toBe(1360);

        gobj_send_event(g, "EV_LOAD_DATA", ROWS, yuno);
        await drawn();
        expect(span(u)).toEqual([1100, 1200]);
        expect(logged.filter((l) => l.level === "error")).toEqual([]);
    });

    test("with zoom: false the drag of uPlot works, and the data undoes it", async () => {
        const g = chart({zoom: false});
        const u = gobj_read_attr(g, "uplot");
        await drawn();
        expect(u.over.style.touchAction).toBe("");

        drag(u, 1100, 1200);
        await drawn();
        expect(span(u)).toEqual([1100, 1200]);

        gobj_send_event(g, "EV_LOAD_DATA", ROWS, yuno);
        await drawn();
        expect(span(u)).toEqual(WINDOW);
    });
});

/***********************************************************************
 *          uplot_frame.test.js
 *
 *      The frame of a chart (yui_uplot_frame.js, 7.34.5): its head over
 *      its plot, the legend folded until it is asked for, the choice
 *      remembered by the browser, and the box beside the pointer only
 *      while the legend is folded. And the box out of the way of a drag.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect, beforeAll, beforeEach, vi} from "vitest";
import {install_dom_double} from "../test/dom_double.js";

install_dom_double();

/*  What C_YUI_UPLOT hands to uPlot, kept by the stand-in.  */
let given = null;
let given_target = null;
vi.mock("uplot", () => ({
    default: class {
        constructor(opts, data, target) {
            given = opts;
            given_target = target;
            this.series = [{}];
        }
        setSize() {
        }
        addSeries() {
        }
        redraw() {
        }
        destroy() {
        }
    }
}));

const {
    gobj_start_up, gobj_create_yuno, gobj_create_pure_child, gobj_destroy, gobj_send_event,
    gobj_read_attr, gclass_create, set_log_callback, SDATA_END,
} = await import("@yuneta/gobj-js");
const {register_c_yui_uplot} = await import("./c_yui_uplot.js");
const {yui_uplot_frame} = await import("./yui_uplot_frame.js");
const {yui_uplot_tooltip_rows} = await import("./yui_uplot_tooltip.js");

const logged = [];
const toggles = [];
let yuno = null;

beforeAll(async () => {
    /*  The app's i18next, as the frame translates through it  */
    const i18next = (await import("i18next")).default;
    await i18next.init({
        lng: "en",
        resources: {
            en: {translation: {
                "series": "Series",
                "records by second": "Records by second",
                "show or hide the series under the chart": "Show or hide the series under the chart",
            }},
        },
    });
    gobj_start_up(null, null, null, null, null, null, null);
    set_log_callback((level, msg) => {
        logged.push({level: String(level), msg: String(msg)});
    });
    gclass_create(
        "C_TEST_FRAME_HOST",
        [["EV_TOGGLE_SERIES", 0]],
        [["ST_IDLE", [["EV_TOGGLE_SERIES", (gobj, event, kw) => {
            toggles.push(kw);
            return 0;
        }, null]]]],
        {}, 0, [SDATA_END()], {}, 0, 0, 0, 0
    );
    register_c_yui_uplot();
    yuno = gobj_create_yuno("frame_yuno", "C_TEST_FRAME_HOST", {});
});

beforeEach(() => {
    window.localStorage.clear();
    logged.length = 0;
    toggles.length = 0;
});

function errors()
{
    return logged.filter((l) => /error/i.test(l.level));
}

/*  A uPlot as the box reads it: one series, the cursor on a point.  */
function fake_uplot(cursor)
{
    return {
        over: document.createElement("div"),
        cursor: Object.assign({idx: 0, left: 20, top: 20, event: {type: "mousemove", buttons: 0}},
            cursor || {}),
        data: [[1000], [5]],
        series: [{}, {label: "records", width: 1, stroke: "#2f6fd0"}],
        valToPos: () => 20,
    };
}

describe("the frame", () => {
    test("a head over a plot: the title as a key, the unit as it is, the button of the series", () => {
        let frame = yui_uplot_frame({title: "records by second", unit: "kWh"});
        let $chart = frame.$chart;
        expect($chart.classList.contains("UPLOT_CHART")).toBe(true);
        let $head = $chart.querySelector(".UPLOT_CHART_HEAD");
        expect($head).toBeTruthy();
        expect($chart.querySelector(".UPLOT_CHART_PLOT")).toBe(frame.$plot);

        let $title = $head.querySelector(".UPLOT_CHART_TITLE");
        expect($title.getAttribute("title")).toBe("Records by second");
        expect($title.getAttribute("data-i18n-title")).toBe("records by second");
        expect($title.querySelector(".UPLOT_CHART_NAME").textContent).toBe("Records by second");
        expect($title.querySelector(".UPLOT_CHART_NAME").getAttribute("data-i18n")).toBe("records by second");
        expect($title.querySelector(".UPLOT_CHART_UNIT").textContent).toBe("(kWh)");

        let $toggle = $head.querySelector(".UPLOT_SERIES_TOGGLE");
        expect($toggle.getAttribute("type")).toBe("button");
        expect($toggle.getAttribute("title")).toBe("Show or hide the series under the chart");
        expect($toggle.getAttribute("aria-label")).toBe("Show or hide the series under the chart");
        expect($toggle.getAttribute("data-i18n-title")).toBe("show or hide the series under the chart");
        expect($toggle.getAttribute("data-i18n-aria-label")).toBe("show or hide the series under the chart");
        expect($toggle.querySelector(".UPLOT_SERIES_WORD").getAttribute("data-i18n")).toBe("series");
        expect($toggle.querySelector(".UPLOT_SERIES_WORD").textContent).toBe("Series");
        expect(errors()).toEqual([]);
    });

    test("no title and no unit: no title element, the button alone", () => {
        let frame = yui_uplot_frame({});
        expect(frame.$chart.querySelector(".UPLOT_CHART_TITLE")).toBe(null);
        expect(frame.$chart.querySelector(".UPLOT_SERIES_TOGGLE")).toBeTruthy();
    });

    test("the legend is folded at first", () => {
        let frame = yui_uplot_frame({persist_id: "never-touched"});
        expect(frame.is_open()).toBe(false);
        expect(frame.$chart.classList.contains("is-series-open")).toBe(false);
        expect(frame.$toggle.getAttribute("aria-expanded")).toBe("false");
        expect(frame.$chevron.className).toBe("yi-chevron-down");
    });

    test("toggle() opens it, and the browser remembers the choice per chart", () => {
        let frame = yui_uplot_frame({persist_id: "rate"});
        frame.toggle();
        expect(frame.is_open()).toBe(true);
        expect(frame.$chart.classList.contains("is-series-open")).toBe(true);
        expect(frame.$toggle.getAttribute("aria-expanded")).toBe("true");
        expect(frame.$chevron.className).toBe("yi-chevron-up");

        expect(yui_uplot_frame({persist_id: "rate"}).is_open()).toBe(true);
        expect(yui_uplot_frame({persist_id: "queue"}).is_open()).toBe(false);

        frame.toggle();
        expect(yui_uplot_frame({persist_id: "rate"}).is_open()).toBe(false);
    });

    test("only a choice is written; with no persist_id nothing is", () => {
        let frame = yui_uplot_frame({persist_id: "cpu"});
        frame.set_open(true, false);
        expect(window.localStorage.getItem("yui_uplot_series_open:cpu")).toBe(null);

        let loose = yui_uplot_frame({});
        loose.toggle();
        expect(window.localStorage.length).toBe(0);
    });

    test("a stored value that is no boolean is warned about and ignored", () => {
        window.localStorage.setItem("yui_uplot_series_open:mem", JSON.stringify("yes"));
        let frame = yui_uplot_frame({persist_id: "mem"});
        expect(frame.is_open()).toBe(false);
        expect(logged.some((l) => /holds no boolean/.test(l.msg))).toBe(true);
    });

    test("a click is EV_TOGGLE_SERIES to the gobj of the frame, naming the chart", () => {
        let frame = yui_uplot_frame({gobj: yuno, name: "day"});
        frame.$toggle.click();
        expect(toggles).toEqual([{chart: "day"}]);
        /*  The action decides: the click changes nothing by itself  */
        expect(frame.is_open()).toBe(false);
    });

    test("a click on a frame with no gobj is an error, never silent", () => {
        let frame = yui_uplot_frame({name: "lost"});
        frame.$toggle.click();
        expect(errors().some((l) => /has no gobj/.test(l.msg))).toBe(true);
    });
});

describe("what uPlot is given", () => {
    test("the button counts the series as uPlot adds and deletes them", () => {
        let frame = yui_uplot_frame({});
        let plugin = frame.plugin();
        let u = {series: [{}, {}, {}]};
        plugin.hooks.init[0](u);
        expect(frame.$count.textContent).toBe("2");
        u.series.push({});
        plugin.hooks.addSeries[0](u);
        expect(frame.$count.textContent).toBe("3");
        u.series.pop();
        u.series.pop();
        plugin.hooks.delSeries[0](u);
        expect(frame.$count.textContent).toBe("1");
    });

    test("the box beside the pointer only while the legend is folded", () => {
        let frame = yui_uplot_frame({});
        let plugin = frame.plugin();
        let u = fake_uplot();
        plugin.hooks.setCursor[0](u);
        let box = u.over.querySelector(".UPLOT_TOOLTIP");
        expect(box.style.display).toBe("block");

        frame.set_open(true, false);
        plugin.hooks.setCursor[0](u);
        expect(box.style.display).toBe("none");

        frame.set_open(false, false);
        plugin.hooks.setCursor[0](u);
        expect(box.style.display).toBe("block");
    });

    test("no box at all with {tooltip: false}, and still the count", () => {
        let frame = yui_uplot_frame({});
        let plugin = frame.plugin({tooltip: false});
        expect(plugin.hooks.setCursor).toBe(undefined);
        expect(typeof plugin.hooks.init[0]).toBe("function");
    });
});

describe("the box and a drag", () => {
    test("no box while a button of the mouse is pressed: the drag selects a span to zoom", () => {
        expect(yui_uplot_tooltip_rows(fake_uplot({event: {type: "mousemove", buttons: 1}}))).toBe(null);
        expect(yui_uplot_tooltip_rows(fake_uplot({event: {type: "mousemove", buttons: 0}}))).not.toBe(null);
    });
});

describe("C_YUI_UPLOT with a frame", () => {
    test("puts the frame in its container and draws uPlot in the plot of the frame", () => {
        let $box = document.createElement("div");
        let frame = yui_uplot_frame({title: "records by second", persist_id: "c-rate"});
        given = null;
        let chart = gobj_create_pure_child("framed", "C_YUI_UPLOT",
            {$container: $box, frame: frame, title: "ignored"}, yuno);
        expect(frame.$chart.parentNode).toBe($box);
        expect(given_target).toBe(frame.$plot);
        expect(given.title).toBe("");
        /*  The frame's, and the zoom (yui_uplot_zoom.js, 7.34.6)  */
        expect(given.plugins.length).toBe(2);
        expect(typeof given.plugins[0].hooks.setCursor[0]).toBe("function");
        expect(typeof given.plugins[0].hooks.addSeries[0]).toBe("function");
        expect(typeof given.plugins[1].hooks.setSelect[0]).toBe("function");

        gobj_send_event(chart, "EV_TOGGLE_SERIES", {chart: "whatever"}, yuno);
        expect(frame.is_open()).toBe(true);
        expect(window.localStorage.getItem("yui_uplot_series_open:c-rate")).toBe("true");

        gobj_destroy(chart);
        expect(frame.$chart.parentNode).toBe(null);
        expect(errors()).toEqual([]);
    });

    test("its own button reaches its own FSM", () => {
        let frame = yui_uplot_frame({});
        let chart = gobj_create_pure_child("framed_click", "C_YUI_UPLOT",
            {$container: document.createElement("div"), frame: frame}, yuno);
        frame.$toggle.click();
        expect(frame.is_open()).toBe(true);
        expect(toggles).toEqual([]);
        expect(gobj_read_attr(chart, "frame")).toBe(frame);
        gobj_destroy(chart);
    });

    test("the frame takes no box with tooltip false", () => {
        let frame = yui_uplot_frame({});
        given = null;
        let chart = gobj_create_pure_child("framed_quiet", "C_YUI_UPLOT",
            {$container: document.createElement("div"), frame: frame, tooltip: false}, yuno);
        expect(given.plugins.length).toBe(2);
        expect(given.plugins[0].hooks.setCursor).toBe(undefined);
        expect(given.plugins[1].hooks.setCursor).toBe(undefined);
        gobj_destroy(chart);
    });

    test("EV_TOGGLE_SERIES to a chart with no frame is an error", () => {
        let chart = gobj_create_pure_child("frameless", "C_YUI_UPLOT",
            {$container: document.createElement("div")}, yuno);
        gobj_send_event(chart, "EV_TOGGLE_SERIES", {}, yuno);
        expect(errors().some((l) => /with no frame/.test(l.msg))).toBe(true);
        gobj_destroy(chart);
    });
});

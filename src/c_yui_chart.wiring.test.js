/***********************************************************************
 *          c_yui_chart.wiring.test.js
 *
 *      C_YUI_CHART driven through its FSM on a document double: a
 *      chart with no data says so and takes no rows, the data makes
 *      its scene, a burst of rows is ONE layout, `max_rows` drops the
 *      oldest, a click on a mark is published only to the host that
 *      asked for it, and what cannot be drawn is said in the log.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect, beforeAll, beforeEach, afterEach} from "vitest";
import {install_dom_double, fake_event} from "../test/dom_double.js";

install_dom_double();

const {
    gclass_create, SDATA_END,
    gobj_start_up, gobj_create_yuno, gobj_create_service, gobj_create_pure_child,
    gobj_start, gobj_stop, gobj_destroy, gobj_send_event, gobj_current_state,
    gobj_read_attr, set_log_callback,
} = await import("@yuneta/gobj-js");
const {register_c_yui_chart} = await import("./c_yui_chart.js");
const {yui_chart_register_kind} = await import("./yui_chart_kinds.js");

const logged = [];
const heard = [];
let yuno = null;
let host = null;
let chart = null;
let $box = null;
let seq = 0;
let layouts = 0;

async function settle()
{
    for(let i = 0; i < 4; i++) {
        await new Promise((resolve) => setTimeout(resolve, 0));
    }
}

function make_chart(kw)
{
    $box = document.createElement("div");
    document.body.appendChild($box);
    chart = gobj_create_pure_child(`chart_${++seq}`, "C_YUI_CHART", {$container: $box, ...kw}, host);
    gobj_start(chart);
    return chart;
}

function shapes(tag)
{
    return $box.querySelector(".CHART_BASE").getElementsByTagName(tag);
}

function errors()
{
    return logged.filter((l) => /error/i.test(l.level)).map((l) => l.msg);
}

beforeAll(async () => {
    const i18next = (await import("i18next")).default;
    await i18next.init({lng: "en", resources: {en: {translation: {"memory in use": "Memory in use"}}}});

    gobj_start_up(null, null, null, null, null, null, null);
    set_log_callback((level, msg) => {
        logged.push({level: String(level), msg: String(msg)});
    });
    register_c_yui_chart();
    /*  A kind that counts its layouts, and marks what it is given  */
    yui_chart_register_kind("test_rows", {
        data: "rows",
        layout: (rows, o, box, env) => {
            layouts++;
            return rows.map((row, i) => ({
                t: "rect", x: i * 10, y: 0, w: 8, h: 20, fill: env.ink.palette[0],
                d: {label: String(row.id), value: row.v},
            }));
        },
    });
    yui_chart_register_kind("test_throws", {
        data: "object",
        layout: (data, o) => {
            throw new Error(o.why || "boom");
        },
    });
    /*  A kind that cannot draw a row with no value, and names the row  */
    yui_chart_register_kind("test_live", {
        data: "rows",
        layout: (rows, o, box, env) => rows.map((row, i) => {
            if(row.v === null) {
                throw new Error(`row ${i} is bad`);
            }
            return {t: "rect", x: i * 10, y: 0, w: 8, h: 20, fill: env.ink.palette[0]};
        }),
    });
    gclass_create("C_TEST_CHART_YUNO", [], [["ST_IDLE", []]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    gclass_create(
        "C_TEST_CHART_HOST",
        [["EV_MARK_CLICKED", 0]],
        [["ST_IDLE", [
            ["EV_MARK_CLICKED", (gobj, event, kw) => {
                heard.push(kw);
                return 0;
            }, null]
        ]]],
        {}, 0, [SDATA_END()], {}, 0, 0, 0, 0
    );
    yuno = gobj_create_yuno("chart_yuno", "C_TEST_CHART_YUNO", {});
    gobj_start(yuno);
    host = gobj_create_service("chart_host", "C_TEST_CHART_HOST", {}, yuno);
    gobj_start(host);
});

beforeEach(() => {
    logged.length = 0;
    heard.length = 0;
    layouts = 0;
});

afterEach(async () => {
    if(chart) {
        gobj_stop(chart);
        gobj_destroy(chart);
        chart = null;
    }
    await settle();
    if($box) {
        $box.remove();
        $box = null;
    }
});

describe("C_YUI_CHART", () => {
    test("a chart with no data says so, in ST_EMPTY, with its title as its name", async () => {
        make_chart({kind: "bars", title: "memory in use", unit: "%"});
        await settle();
        expect(gobj_current_state(chart)).toBe("ST_EMPTY");
        expect($box.querySelector(".C_YUI_CHART")).toBeTruthy();
        expect($box.querySelector(".CHART_EMPTY").classList.contains("is-hidden")).toBe(false);
        expect($box.querySelector(".CHART_EMPTY").getAttribute("data-i18n")).toBe("no data");
        expect($box.querySelector(".CHART_NAME").textContent).toBe("Memory in use");
        expect($box.querySelector(".CHART_NAME").getAttribute("data-i18n")).toBe("memory in use");
        expect($box.querySelector(".CHART_UNIT").textContent).toBe("(%)");
        let $plot = $box.querySelector(".CHART_PLOT");
        expect($plot.getAttribute("role")).toBe("img");
        expect($plot.getAttribute("aria-label")).toBe("Memory in use");
        expect($plot.getAttribute("data-i18n-aria-label")).toBe("memory in use");
        expect(errors()).toEqual([]);
    });

    test("a chart with no title is no image with no name", async () => {
        make_chart({kind: "bars"});
        await settle();
        let $plot = $box.querySelector(".CHART_PLOT");
        expect($plot.hasAttribute("role")).toBe(false);
        expect($plot.hasAttribute("aria-label")).toBe(false);
        expect($box.querySelector(".CHART_HEAD")).toBe(null);
        expect(errors()).toEqual([]);
    });

    test("EV_LOAD_DATA makes the scene, EV_CLEAR takes it away", async () => {
        make_chart({kind: "bars"});
        gobj_send_event(chart, "EV_LOAD_DATA", {data: [{label: "a", value: 3}, {label: "b", value: 5}]}, host);
        await settle();
        expect(gobj_current_state(chart)).toBe("ST_LOADED");
        expect($box.querySelector(".CHART_BASE").tagName.toLowerCase()).toBe("svg");
        expect($box.querySelector(".CHART_EMPTY").classList.contains("is-hidden")).toBe(true);
        expect(shapes("rect").length).toBe(2);

        gobj_send_event(chart, "EV_CLEAR", {}, host);
        await settle();
        expect(gobj_current_state(chart)).toBe("ST_EMPTY");
        expect(shapes("rect").length).toBe(0);
        expect($box.querySelector(".CHART_EMPTY").classList.contains("is-hidden")).toBe(false);
        expect(errors()).toEqual([]);
    });

    test("the data given at the creation is shown", async () => {
        make_chart({kind: "donut", data: [{label: "a", value: 1}, {label: "b", value: 3}], options: {legend: false}});
        await settle();
        expect(gobj_current_state(chart)).toBe("ST_LOADED");
        expect(shapes("path").length).toBe(2);
    });

    test("a burst of rows is one layout, and max_rows drops the oldest", async () => {
        make_chart({kind: "test_rows", options: {max_rows: 5}});
        gobj_send_event(chart, "EV_LOAD_DATA", {data: [{id: 0, v: 0}]}, host);
        await settle();
        layouts = 0;
        for(let i = 1; i <= 20; i++) {
            gobj_send_event(chart, "EV_APPEND_DATA", {rows: [{id: i, v: i}]}, host);
        }
        await settle();
        expect(layouts).toBe(1);
        expect(shapes("rect").length).toBe(5);
        expect(errors()).toEqual([]);
    });

    test("EV_APPEND_DATA is refused, loudly, where there are no rows", async () => {
        make_chart({kind: "test_rows"});
        /*  With no data the machine itself refuses the event  */
        gobj_send_event(chart, "EV_APPEND_DATA", {rows: [{id: 1, v: 1}]}, host);
        expect(logged.some((l) => /EV_APPEND_DATA/.test(l.msg))).toBe(true);

        logged.length = 0;
        gobj_send_event(chart, "EV_LOAD_DATA", {data: [{id: 0, v: 0}]}, host);
        expect(gobj_send_event(chart, "EV_APPEND_DATA", {rows: [], drop: 3}, host)).toBe(-1);
        expect(errors().some((m) => /drops 3 rows/.test(m))).toBe(true);

        gobj_send_event(chart, "EV_SET_OPTIONS", {kind: "donut"}, host);
        logged.length = 0;
        expect(gobj_send_event(chart, "EV_APPEND_DATA", {rows: [{id: 2, v: 2}]}, host)).toBe(-1);
        expect(errors().some((m) => /holds no rows/.test(m))).toBe(true);
    });

    test("EV_SET_OPTIONS changes the kind, and refuses one that is none", async () => {
        make_chart({kind: "bars", data: [{label: "a", value: 3}, {label: "b", value: 1}]});
        await settle();
        expect(shapes("rect").length).toBe(2);
        expect(gobj_send_event(chart, "EV_SET_OPTIONS", {kind: "donut", options: {legend: false}}, host)).toBe(0);
        await settle();
        expect(gobj_read_attr(chart, "kind")).toBe("donut");
        expect(shapes("rect").length).toBe(0);
        expect(shapes("path").length).toBe(2);

        expect(gobj_send_event(chart, "EV_SET_OPTIONS", {kind: "pie3d"}, host)).toBe(-1);
        expect(errors().some((m) => /no kind of chart 'pie3d'/.test(m))).toBe(true);
        expect(gobj_read_attr(chart, "kind")).toBe("donut");
    });

    test("a click on a mark is published with its datum, to the host that asked", async () => {
        make_chart({kind: "test_rows", with_click: true});
        gobj_send_event(chart, "EV_LOAD_DATA", {data: [{id: "a", v: 1}, {id: "b", v: 2}]}, host);
        await settle();
        gobj_send_event(chart, "EV_CLICK", {x: 14, y: 10}, chart);
        expect(heard).toEqual([{kind: "test_rows", datum: {label: "b", value: 2}}]);
        /*  Between two marks: nothing  */
        gobj_send_event(chart, "EV_CLICK", {x: 9, y: 10}, chart);
        expect(heard.length).toBe(1);
        expect(errors()).toEqual([]);
    });

    test("without with_click the plot has no click to hear", async () => {
        make_chart({kind: "test_rows", data: [{id: "a", v: 1}]});
        await settle();
        $box.querySelector(".CHART_PLOT").dispatchEvent(fake_event("click", {clientX: 4, clientY: 10}));
        expect(heard).toEqual([]);
    });

    test("what cannot be drawn is said in the log, and the chart shows no data", async () => {
        make_chart({kind: "test_throws", data: {value: 1}});
        await settle();
        expect(errors().some((m) => /cannot lay out the 'test_throws'.*boom/.test(m))).toBe(true);
        expect($box.querySelector(".CHART_EMPTY").classList.contains("is-hidden")).toBe(false);

        logged.length = 0;
        gobj_send_event(chart, "EV_SET_OPTIONS", {kind: "bars"}, host);
        await settle();
        expect(errors().some((m) => /the data of a 'bars' is an array/.test(m))).toBe(true);
    });

    test("a bad row in a live window is ONE error, not one a frame, until the chart is drawn again", async () => {
        make_chart({kind: "test_live", options: {max_rows: 4}});
        gobj_send_event(chart, "EV_LOAD_DATA", {data: [{v: 1}]}, host);
        await settle();
        expect(errors()).toEqual([]);

        /*  The bad row comes in, and stays for three frames  */
        for(let v of [null, 2, 3, 4]) {
            gobj_send_event(chart, "EV_APPEND_DATA", {rows: [{v: v}]}, host);
            await settle();
        }
        expect(errors().length).toBe(1);
        expect(errors()[0]).toMatch(/cannot lay out the 'test_live'.*row 1 is bad/);
        expect($box.querySelector(".CHART_EMPTY").classList.contains("is-hidden")).toBe(false);

        /*  It leaves the window: drawn again, and nothing more to say  */
        gobj_send_event(chart, "EV_APPEND_DATA", {rows: [{v: 5}]}, host);
        await settle();
        expect($box.querySelector(".CHART_EMPTY").classList.contains("is-hidden")).toBe(true);
        expect(errors().length).toBe(1);

        /*  Another bad row after a good scene is said  */
        gobj_send_event(chart, "EV_APPEND_DATA", {rows: [{v: null}]}, host);
        await settle();
        expect(errors().length).toBe(2);
    });

    test("another cause is said, though the chart was not drawn in between", async () => {
        make_chart({kind: "test_throws", data: {value: 1}});
        await settle();
        gobj_send_event(chart, "EV_SET_OPTIONS", {options: {why: "bang"}}, host);
        await settle();
        gobj_send_event(chart, "EV_LOAD_DATA", {data: {value: 2}}, host);
        await settle();
        expect(errors().map((m) => m.replace(/.*Error: /, ""))).toEqual(["boom", "bang"]);
    });

    test("a calendar with a date of the year 20226 says so, and shows no data", async () => {
        make_chart({kind: "calendar", data: [{date: "2026-12-20", value: 1}, {date: "20226-12-20", value: 1}]});
        await settle();
        gobj_send_event(chart, "EV_THEME", {}, chart);
        await settle();
        expect(errors().length).toBe(1);
        expect(errors()[0]).toMatch(/cannot lay out the 'calendar'.*20226-12-20/);
        expect($box.querySelector(".CHART_EMPTY").classList.contains("is-hidden")).toBe(false);
    });

    test("its DOM goes with it", async () => {
        make_chart({kind: "bars", data: [{label: "a", value: 3}]});
        await settle();
        expect($box.querySelector(".C_YUI_CHART")).toBeTruthy();
        gobj_stop(chart);
        gobj_destroy(chart);
        chart = null;
        await settle();
        expect($box.querySelector(".C_YUI_CHART")).toBe(null);
        expect(errors()).toEqual([]);
    });
});

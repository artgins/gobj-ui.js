/***********************************************************************
 *          uplot_append_data.test.js
 *
 *      C_YUI_UPLOT: EV_APPEND_DATA adds rows to the chart that
 *      EV_LOAD_DATA filled, and takes the oldest points off.
 *
 *      A chart that follows a window of time (a monitor: one row per
 *      second, the last fifteen minutes) had one event, EV_LOAD_DATA,
 *      and each new row was the whole history turned into columns
 *      again, row by row and series by series.
 *
 *      Pinned here:
 *        - the chart ends with the columns EV_LOAD_DATA would build
 *          from the same rows, values put through the same rule
 *          ("on"/"off", null);
 *        - uPlot is given new columns, not its own changed in place;
 *        - an append the chart cannot take is refused, loudly, and the
 *          chart is as it was: not loaded, a series added since, more
 *          points to drop than it holds, a kw of another shape;
 *        - a series whose values are texts is ONE error, with how many,
 *          and not one per value: a load of nine hundred rows sent nine
 *          hundred, each one to the backend where the log goes there.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect, beforeAll, beforeEach, vi} from "vitest";
import {install_dom_double} from "../test/dom_double.js";

install_dom_double();

/*  uPlot draws on a canvas the document double does not have: the
 *  chart is given a double of it (build).  */
vi.mock("uplot", () => ({
    default: class {
        constructor() {
            this.series = [{}];
        }
        setSize() {
        }
        addSeries() {
        }
        destroy() {
        }
    }
}));

const {
    gobj_start_up, gobj_create_yuno, gobj_create_pure_child, gclass_create,
    gobj_send_event, gobj_write_attr, set_log_callback, SDATA_END,
} = await import("@yuneta/gobj-js");
const {register_c_yui_uplot} = await import("./c_yui_uplot.js");

const logged = [];
let yuno = null;

beforeAll(() => {
    gobj_start_up(null, null, null, null, null, null, null);
    set_log_callback((level, msg) => {
        logged.push({level: String(level), msg: String(msg)});
    });
    gclass_create("C_TEST_UPLOT_HOST", [], [["ST_IDLE", []]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    register_c_yui_uplot();
    yuno = gobj_create_yuno("uplot_append_yuno", "C_TEST_UPLOT_HOST", {});
});

beforeEach(() => {
    logged.length = 0;
});

function errors()
{
    return logged.filter((l) => l.level === "error").map((l) => l.msg);
}

let seq = 0;

/*  The chart, with uPlot replaced by what the data events ask of it:
 *  two series ("a", "b"), and the data it was last given.  */
function build()
{
    const chart = gobj_create_pure_child(`append_chart_${++seq}`, "C_YUI_UPLOT", {}, yuno);
    const uplot = {
        series: [{}, {id: "a"}, {id: "b"}],
        data: [[]],
        sets: 0,
        root: {querySelectorAll: () => []},
        setData(data) {
            this.data = data;
            this.sets++;
        }
    };
    gobj_write_attr(chart, "uplot", uplot);
    logged.length = 0;
    return {chart, uplot};
}

const ROWS = [
    {tm: 10, a: 1, b: "on"},
    {tm: 11, a: 2, b: "off"},
    {tm: 12, a: null, b: 5},
    {tm: 13, a: 4, b: 6},
    {tm: 14, a: 5, b: "on"}
];

describe("EV_APPEND_DATA", () => {

    test("the chart ends as EV_LOAD_DATA would leave it with the same rows", () => {
        const loaded = build();
        gobj_send_event(loaded.chart, "EV_LOAD_DATA", ROWS.slice(1), loaded.chart);

        const g = build();
        gobj_send_event(g.chart, "EV_LOAD_DATA", ROWS.slice(0, 3), g.chart);
        const before = g.uplot.data;
        const copy = JSON.parse(JSON.stringify(before));
        expect(gobj_send_event(g.chart, "EV_APPEND_DATA", {rows: ROWS.slice(3), drop: 1}, g.chart)).toBe(0);

        expect(g.uplot.data).toEqual([[11, 12, 13, 14], [2, null, 4, 5], [0, 5, 6, 1]]);
        expect(g.uplot.data).toEqual(loaded.uplot.data);
        expect(g.uplot.sets).toBe(2);
        /*  New columns: the ones uPlot held are as they were  */
        expect(g.uplot.data).not.toBe(before);
        expect(before).toEqual(copy);
        expect(errors()).toEqual([]);
    });

    test("with no `drop` nothing is taken off; with no rows only the drop is done", () => {
        const g = build();
        gobj_send_event(g.chart, "EV_LOAD_DATA", ROWS.slice(0, 2), g.chart);
        expect(gobj_send_event(g.chart, "EV_APPEND_DATA", {rows: [ROWS[2]]}, g.chart)).toBe(0);
        expect(g.uplot.data).toEqual([[10, 11, 12], [1, 2, null], [1, 0, 5]]);
        expect(gobj_send_event(g.chart, "EV_APPEND_DATA", {rows: [], drop: 2}, g.chart)).toBe(0);
        expect(g.uplot.data).toEqual([[12], [null], [5]]);
        expect(errors()).toEqual([]);
    });

    test("a series of texts is one error with its count, and a feed does not repeat it", () => {
        const g = build();
        const rows = [];
        for(let i = 0; i < 900; i++) {
            rows.push({tm: i, a: "running", b: (i % 2)? "on" : "off"});
        }
        gobj_send_event(g.chart, "EV_LOAD_DATA", rows, g.chart);
        expect(g.uplot.data[1].every((v) => v === 0)).toBe(true);
        expect(errors().length).toBe(1);
        expect(errors()[0]).toMatch(/series 'a': 900 values are text.*'running'/);

        gobj_send_event(g.chart, "EV_APPEND_DATA", {rows: [{tm: 900, a: "stopped", b: 1}], drop: 1}, g.chart);
        gobj_send_event(g.chart, "EV_LOAD_DATA", rows, g.chart);
        expect(errors().length).toBe(1);

        /*  Another series is said; and "a" again, once it was numbers  */
        gobj_send_event(g.chart, "EV_APPEND_DATA", {rows: [{tm: 901, a: 1, b: "open"}]}, g.chart);
        expect(errors().length).toBe(2);
        expect(errors()[1]).toMatch(/series 'b': 1 value is text.*'open'/);
        gobj_send_event(g.chart, "EV_LOAD_DATA", ROWS, g.chart);
        gobj_send_event(g.chart, "EV_LOAD_DATA", rows.slice(0, 2), g.chart);
        expect(errors().length).toBe(3);
        expect(errors()[2]).toMatch(/series 'a': 2 values are text/);
    });

    test("a chart that was not loaded refuses it", () => {
        const g = build();
        expect(gobj_send_event(g.chart, "EV_APPEND_DATA", {rows: [ROWS[0]], drop: 0}, g.chart)).toBe(-1);
        expect(g.uplot.sets).toBe(0);
        expect(errors().length).toBe(1);
        expect(errors()[0]).toContain("load it first");
    });

    test("a series added since the load: refused, the chart as it was", () => {
        const g = build();
        gobj_send_event(g.chart, "EV_LOAD_DATA", ROWS.slice(0, 2), g.chart);
        const before = g.uplot.data;
        g.uplot.series.push({id: "c"});
        expect(gobj_send_event(g.chart, "EV_APPEND_DATA", {rows: [ROWS[2]], drop: 0}, g.chart)).toBe(-1);
        expect(g.uplot.data).toBe(before);
        expect(g.uplot.sets).toBe(1);
        expect(errors()[0]).toContain("a chart of 3 series that holds 2 columns");
    });

    test("more points to drop than the chart holds: refused", () => {
        const g = build();
        gobj_send_event(g.chart, "EV_LOAD_DATA", ROWS.slice(0, 2), g.chart);
        expect(gobj_send_event(g.chart, "EV_APPEND_DATA", {rows: [ROWS[2]], drop: 3}, g.chart)).toBe(-1);
        expect(g.uplot.data).toEqual([[10, 11], [1, 2], [1, 0]]);
        expect(errors()[0]).toContain("drops 3 points of a chart that holds 2");
    });

    test("a kw of another shape: refused", () => {
        const g = build();
        gobj_send_event(g.chart, "EV_LOAD_DATA", ROWS.slice(0, 2), g.chart);
        expect(gobj_send_event(g.chart, "EV_APPEND_DATA", [ROWS[2]], g.chart)).toBe(-1);
        expect(gobj_send_event(g.chart, "EV_APPEND_DATA", {rows: [ROWS[2]], drop: -1}, g.chart)).toBe(-1);
        expect(gobj_send_event(g.chart, "EV_APPEND_DATA", {rows: [ROWS[2]], drop: 1.5}, g.chart)).toBe(-1);
        expect(g.uplot.sets).toBe(1);
        expect(errors().length).toBe(3);
    });
});

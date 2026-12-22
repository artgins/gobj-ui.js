/***********************************************************************
 *          uplot_tooltip.test.js
 *
 *      The values of the point under the cursor, in a box beside the
 *      pointer (yui_uplot_tooltip.js). Up to 7.34.0 they were only in
 *      the legend, under the chart.
 *
 *      The suite runs in node with the DOM double: no layout, so the
 *      place of the box and the lines that fit are tested on the pure
 *      functions, and the box itself on what it holds.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect, beforeAll, beforeEach, vi} from "vitest";
import {install_dom_double} from "../test/dom_double.js";

install_dom_double();

/*  What C_YUI_UPLOT hands to uPlot, kept by the stand-in.  */
let given = null;
vi.mock("uplot", () => ({
    default: class {
        constructor(opts) {
            given = opts;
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
    gobj_start_up, gobj_create_yuno, gobj_create_pure_child, gclass_create,
    set_log_callback, SDATA_END,
} = await import("@yuneta/gobj-js");
const {register_c_yui_uplot} = await import("./c_yui_uplot.js");
const {
    yui_uplot_tooltip, yui_uplot_tooltip_rows, yui_uplot_tooltip_place, yui_uplot_tooltip_keep,
} = await import("./yui_uplot_tooltip.js");
const {yui_uplot_tooltip_ink} = await import("./yui_uplot_ink.js");

/*  A uPlot as the plugin reads it: three series, one hidden.  */
function fake_uplot(cursor)
{
    return {
        over: document.createElement("div"),
        cursor: Object.assign({idx: 1, left: 50, top: 40}, cursor || {}),
        data: [
            [1000, 1060, 1120],
            [15000, 20000, null],
            [1, 2, 3],
            [12.5, 45, 80],
        ],
        series: [
            {value: (u, v) => `t=${v}`},
            {label: "records", width: 1, scale: "y",
                stroke: () => "#2f6fd0",
                value: (u, v) => (v === null? "" : v.toLocaleString("en"))},
            {label: "hidden", width: 1, scale: "y", show: false, stroke: () => "#b8620a",
                value: (u, v) => String(v)},
            {label: "cpu", width: 1, scale: "pct", stroke: "#2f8f4e",
                value: (u, v) => `${v} %`},
        ],
        /*  The records are far from the pointer, the cpu is at it.  */
        valToPos: (v, scale) => (scale === "pct"? 40 : 300),
    };
}

describe("what the box shows", () => {
    test("the X value and each shown series, written as the legend writes them", () => {
        let what = yui_uplot_tooltip_rows(fake_uplot());
        expect(what.head).toBe("t=1060");
        expect(what.rows.map((r) => r.label)).toEqual(["records", "cpu"]);
        expect(what.rows.map((r) => r.value)).toEqual(["20,000", "45 %"]);
        expect(what.rows.map((r) => r.color)).toEqual(["#2f6fd0", "#2f8f4e"]);
    });

    test("the series nearest to the pointer is marked", () => {
        let what = yui_uplot_tooltip_rows(fake_uplot());
        expect(what.rows.map((r) => r.nearest)).toEqual([false, true]);
    });

    test("no value is a dash", () => {
        let what = yui_uplot_tooltip_rows(fake_uplot({idx: 2}));
        expect(what.rows[0].value).toBe("–");
        expect(what.rows[1].value).toBe("80 %");
    });

    test("nothing when the cursor is off the plot or on no point", () => {
        expect(yui_uplot_tooltip_rows(fake_uplot({left: -10, top: -10}))).toBe(null);
        expect(yui_uplot_tooltip_rows(fake_uplot({idx: null}))).toBe(null);
        expect(yui_uplot_tooltip_rows(fake_uplot({idx: 9}))).toBe(null);
    });

    test("nothing in a chart whose cursor another chart moved (cursor.sync)", () => {
        expect(yui_uplot_tooltip_rows(fake_uplot({event: null}))).toBe(null);
        expect(yui_uplot_tooltip_rows(fake_uplot({event: {type: "mousemove"}}))).not.toBe(null);
    });

    test("the colour of a line with no width is its points', and a gradient gives currentColor", () => {
        let u = fake_uplot();
        u.series[1].width = 0;
        u.series[1].points = {width: 1, stroke: () => "#8b5cf6"};
        u.series[3].stroke = () => ({gradient: true});
        let what = yui_uplot_tooltip_rows(u);
        expect(what.rows.map((r) => r.color)).toEqual(["#8b5cf6", "currentColor"]);
    });
});

describe("where the box goes", () => {
    test("below and to the right of the pointer", () => {
        expect(yui_uplot_tooltip_place(100, 50, 80, 40, 600, 300)).toEqual({left: 112, top: 62});
    });

    test("to the left when it does not fit on the right, above when not below", () => {
        expect(yui_uplot_tooltip_place(560, 280, 80, 40, 600, 300)).toEqual({left: 468, top: 228});
    });

    test("never out of the plot: at its left and top edges when it fits on no side", () => {
        expect(yui_uplot_tooltip_place(30, 20, 80, 40, 100, 50)).toEqual({left: 0, top: 0});
        expect(yui_uplot_tooltip_place(30, 20, 150, 90, 100, 50)).toEqual({left: 0, top: 0});
    });
});

describe("the lines that fit", () => {
    const rows = [0, 1, 2, 3, 4, 5].map((n) => ({label: `s${n}`, nearest: n === 4}));

    test("all of them when they fit", () => {
        let cut = yui_uplot_tooltip_keep(rows, 6);
        expect(cut.rows.length).toBe(6);
        expect(cut.more).toBe(0);
    });

    test("the first ones, the nearest one among them, and the count of the rest", () => {
        let cut = yui_uplot_tooltip_keep(rows, 4);
        expect(cut.rows.map((r) => r.label)).toEqual(["s0", "s1", "s4"]);
        expect(cut.more).toBe(3);
    });

    test("at least one line", () => {
        let cut = yui_uplot_tooltip_keep(rows, 1);
        expect(cut.rows.map((r) => r.label)).toEqual(["s4"]);
        expect(cut.more).toBe(5);
    });
});

describe("the box", () => {
    beforeEach(() => {
        document.documentElement.removeAttribute("data-theme");
    });

    test("is drawn over the plot, out of the way of the mouse, and hidden off the plot", () => {
        let plugin = yui_uplot_tooltip();
        let u = fake_uplot();
        plugin.hooks.setCursor[0](u);

        let box = u.over.querySelector(".UPLOT_TOOLTIP");
        expect(box).toBeTruthy();
        expect(box.getAttribute("aria-hidden")).toBe("true");
        expect(box.style.pointerEvents).toBe("none");
        expect(box.style.display).toBe("block");
        expect(box.querySelector(".UPLOT_TOOLTIP_HEAD").textContent).toBe("t=1060");
        let labels = box.querySelectorAll(".UPLOT_TOOLTIP_LABEL").map((e) => e.textContent);
        let values = box.querySelectorAll(".UPLOT_TOOLTIP_VALUE").map((e) => e.textContent);
        expect(labels).toEqual(["records", "cpu"]);
        expect(values).toEqual(["20,000", "45 %"]);
        expect(box.querySelectorAll(".UPLOT_TOOLTIP_NEAREST").length).toBe(1);

        u.cursor.left = -10;
        u.cursor.top = -10;
        plugin.hooks.setCursor[0](u);
        expect(box.style.display).toBe("none");
        expect(u.over.querySelectorAll(".UPLOT_TOOLTIP").length).toBe(1);

        plugin.hooks.destroy[0](u);
        expect(u.over.querySelector(".UPLOT_TOOLTIP")).toBe(null);
    });

    test("a label is text, never markup", () => {
        let plugin = yui_uplot_tooltip();
        let u = fake_uplot();
        u.series[1].label = "<b>records</b>";
        plugin.hooks.setCursor[0](u);
        let label = u.over.querySelector(".UPLOT_TOOLTIP_LABEL");
        expect(label.textContent).toBe("<b>records</b>");
        expect(label.querySelector("b")).toBe(null);
    });

    test("takes the ink of the theme each time it is drawn", () => {
        let plugin = yui_uplot_tooltip();
        let u = fake_uplot();
        document.documentElement.setAttribute("data-theme", "light");
        plugin.hooks.setCursor[0](u);
        let box = u.over.querySelector(".UPLOT_TOOLTIP");
        expect(box.style.background).toBe(yui_uplot_tooltip_ink().background);
        let light = box.style.background;

        document.documentElement.setAttribute("data-theme", "dark");
        plugin.hooks.setCursor[0](u);
        expect(box.style.background).toBe(yui_uplot_tooltip_ink().background);
        expect(box.style.background).not.toBe(light);
    });

    test("a move over one point writes and measures nothing: only the place changes", () => {
        let plugin = yui_uplot_tooltip();
        let u = fake_uplot();
        u.over.style.width = "600px";
        u.over.style.height = "300px";
        plugin.hooks.setCursor[0](u);
        let box = u.over.querySelector(".UPLOT_TOOLTIP");
        let nodes = Array.from(box.childNodes);
        let measured = 0;
        Object.defineProperty(box, "offsetWidth", {configurable: true, get: () => {
            measured++;
            return 80;
        }});
        expect(box.style.left).toBe("62px");
        u.cursor.left += 7;
        plugin.hooks.setCursor[0](u);
        expect(box.childNodes.length).toBe(3);
        expect(Array.from(box.childNodes).every((node, i) => node === nodes[i])).toBe(true);
        expect(box.style.left).toBe("69px");
        expect(measured).toBe(0);
    });

    test("another point is written over the lines the box has", () => {
        let plugin = yui_uplot_tooltip();
        let u = fake_uplot();
        plugin.hooks.setCursor[0](u);
        let box = u.over.querySelector(".UPLOT_TOOLTIP");
        let lines = box.querySelectorAll(".UPLOT_TOOLTIP_ROW");
        let made = 0;
        let create = document.createElement;
        document.createElement = function(...args) {
            made++;
            return create.apply(this, args);
        };
        try {
            u.cursor.idx = 0;
            plugin.hooks.setCursor[0](u);
        } finally {
            document.createElement = create;
        }
        expect(made).toBe(0);
        let now = box.querySelectorAll(".UPLOT_TOOLTIP_ROW");
        expect(now.length).toBe(2);
        expect(now[0] === lines[0] && now[1] === lines[1]).toBe(true);
        expect(box.querySelector(".UPLOT_TOOLTIP_HEAD").textContent).toBe("t=1000");
        expect(box.querySelectorAll(".UPLOT_TOOLTIP_VALUE").map((e) => e.textContent)).toEqual(["15,000", "12.5 %"]);

        /*  A series shown from the legend has its line, one hidden loses it  */
        u.series[2].show = true;
        plugin.hooks.setCursor[0](u);
        expect(box.querySelectorAll(".UPLOT_TOOLTIP_LABEL").map((e) => e.textContent)).toEqual(["records", "hidden", "cpu"]);
        u.series[1].show = false;
        u.series[2].show = false;
        plugin.hooks.setCursor[0](u);
        expect(box.querySelectorAll(".UPLOT_TOOLTIP_LABEL").map((e) => e.textContent)).toEqual(["cpu"]);
        expect(box.querySelectorAll(".UPLOT_TOOLTIP_NEAREST").length).toBe(0);
    });

    test("one plugin given to two charts draws one box in each", () => {
        let plugin = yui_uplot_tooltip();
        let a = fake_uplot();
        let b = fake_uplot();
        plugin.hooks.setCursor[0](a);
        plugin.hooks.setCursor[0](b);
        plugin.hooks.destroy[0](a);
        expect(a.over.querySelector(".UPLOT_TOOLTIP")).toBe(null);
        expect(b.over.querySelector(".UPLOT_TOOLTIP")).toBeTruthy();
    });
});

describe("C_YUI_UPLOT", () => {
    const logged = [];
    let yuno = null;

    beforeAll(() => {
        gobj_start_up(null, null, null, null, null, null, null);
        set_log_callback((level, msg) => {
            logged.push({level: String(level), msg: String(msg)});
        });
        gclass_create("C_TEST_TOOLTIP_HOST", [], [["ST_IDLE", []]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
        register_c_yui_uplot();
        yuno = gobj_create_yuno("tooltip_yuno", "C_TEST_TOOLTIP_HOST", {});
    });

    test("gives uPlot the box by default", () => {
        given = null;
        gobj_create_pure_child("chart_with", "C_YUI_UPLOT", {}, yuno);
        /*  The box, and the zoom (yui_uplot_zoom.js, 7.34.6)  */
        expect(given.plugins.length).toBe(2);
        expect(typeof given.plugins[0].hooks.setCursor[0]).toBe("function");
        expect(typeof given.plugins[1].hooks.setSelect[0]).toBe("function");
        expect(logged.filter((l) => /error/i.test(l.level))).toEqual([]);
    });

    test("and none with tooltip false", () => {
        given = null;
        gobj_create_pure_child("chart_without", "C_YUI_UPLOT", {tooltip: false}, yuno);
        expect(given.plugins.length).toBe(1);
        expect(given.plugins[0].hooks.setCursor).toBe(undefined);
        given = null;
        gobj_create_pure_child("chart_bare", "C_YUI_UPLOT", {tooltip: false, zoom: false}, yuno);
        expect(given.plugins).toEqual([]);
    });
});

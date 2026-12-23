/***********************************************************************
 *          yui_window_open.wiring.test.js
 *
 *      yui_window_open(), and what it asks of C_YUI_WINDOW: the height
 *      of the content (`natural_height`), and whether the reader left it
 *      maximized (`remember_maximized`).
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect, beforeAll, beforeEach, afterEach} from "vitest";
import {install_dom_double} from "../test/dom_double.js";

install_dom_double();

if(typeof globalThis.matchMedia === "undefined") {
    globalThis.matchMedia = () => ({matches: false, addEventListener() {}, removeEventListener() {}});
}

const {
    SDATA_END, gclass_create, createElement2,
    gobj_start_up, gobj_create_yuno, gobj_create_service, gobj_find_service,
    gobj_start, gobj_read_attr, gobj_read_bool_attr, gobj_send_event, gobj_is_destroying,
    gobj_subscribe_event,
    set_log_callback,
} = await import("@yuneta/gobj-js");
const {register_c_yui_window} = await import("./c_yui_window.js");
const {yui_window_open, yui_window_rows_height} = await import("./yui_window_open.js");

const logged = [];
let yuno = null;
let keep_open = false;

/*  The double has no layout: the height an `auto` window measures  */
let content_height = 0;
let element_proto = null;
let plain_rect = null;

beforeAll(async () => {
    const i18next = (await import("i18next")).default;
    await i18next.init({lng: "en", resources: {}});
    gobj_start_up(null, null, null, null, null, null, null);
    set_log_callback((level, msg) => {
        logged.push({level: String(level), msg: String(msg)});
    });
    gclass_create("C_TEST_OPEN_HOST", [["EV_WINDOW_TO_CLOSE", 0]], [["ST_IDLE", [
        ["EV_WINDOW_TO_CLOSE", (gobj, event, kw) => {
            kw.abort_close = keep_open;
            return 0;
        }, null]
    ]]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    register_c_yui_window();
    yuno = gobj_create_yuno("open_yuno", "C_TEST_OPEN_HOST", {});
    gobj_start(yuno);

    element_proto = Object.getPrototypeOf(document.createElement("div"));
    while(!Object.prototype.hasOwnProperty.call(element_proto, "getBoundingClientRect")) {
        element_proto = Object.getPrototypeOf(element_proto);
    }
    plain_rect = element_proto.getBoundingClientRect;
    element_proto.getBoundingClientRect = function() {
        const px = (v) => parseFloat(v) || 0;
        const s = this.style;
        const height = s.height === "auto" ? content_height : px(s.height);
        return {x: px(s.left), y: px(s.top), left: px(s.left), top: px(s.top),
                width: px(s.width), height: height};
    };
    return () => {
        element_proto.getBoundingClientRect = plain_rect;
    };
});

beforeEach(() => {
    logged.length = 0;
    keep_open = false;
    content_height = 0;
    window.localStorage.clear();
    window.innerWidth = 1280;
    window.innerHeight = 800;
});

afterEach(() => {
    expect(logged.filter((l) => l.level === "error").map((l) => l.msg)).toEqual([]);
});

const box = () => createElement2(["div", {}, "x"]);
const root = (win) => gobj_read_attr(win, "$container");
const close = (win) => gobj_send_event(win, "EV_CLOSE_WINDOW", {}, yuno);

function press_max(win)
{
    const $max = root(win).querySelector(".WINDOW_MAX");
    $max.dispatchEvent({type: "click", target: $max, stopPropagation() {}, preventDefault() {}});
}

describe("the height it opens with", () => {
    test("that of the content, and it stays a number the handle can change", () => {
        content_height = 312.4;
        const win = yui_window_open(yuno, box(), {logical_class: "FIT_WINDOW", width: 500});
        expect(root(win).style.height).toBe("313px");
        expect(gobj_read_attr(win, "height")).toBe(313);
        expect(root(win).style.width).toBe("500px");
        close(win);
    });

    test("at most 85% of the screen", () => {
        content_height = 5000;
        const win = yui_window_open(yuno, box(), {logical_class: "TALL_WINDOW"});
        expect(root(win).style.height).toBe("680px");
        close(win);
    });

    test("a saved size wins over the content", () => {
        content_height = 300;
        window.localStorage.setItem("SAVED_WINDOW-rect", JSON.stringify({x: 7, y: 9, width: 444, height: 555}));
        const win = yui_window_open(yuno, box(), {logical_class: "SAVED_WINDOW"});
        expect(["x", "y", "width", "height"].map((k) => gobj_read_attr(win, k))).toEqual([7, 9, 444, 555]);
        close(win);
    });

    test("from its rows: 3 to 12; or the one it is given", () => {
        expect(yui_window_rows_height(0)).toBe(yui_window_rows_height(3));
        expect(yui_window_rows_height("x")).toBe(yui_window_rows_height(3));
        expect(yui_window_rows_height(6)).toBeGreaterThan(yui_window_rows_height(3));
        expect(yui_window_rows_height(500)).toBe(yui_window_rows_height(12));
        content_height = 300;
        const a = yui_window_open(yuno, box(), {logical_class: "ROWS_WINDOW", rows: 5});
        expect(gobj_read_attr(a, "height")).toBe(yui_window_rows_height(5));
        const b = yui_window_open(yuno, box(), {logical_class: "GIVEN_WINDOW", height: 410});
        expect(gobj_read_attr(b, "height")).toBe(410);
        close(a);
        close(b);
    });

    test("on a phone a sheet; measured when the screen grows", () => {
        window.innerWidth = 390;
        content_height = 300;
        const win = yui_window_open(yuno, box(), {logical_class: "PHONE_WINDOW", width: 500});
        expect(root(win).style.width).toBe("390px");
        window.innerWidth = 1280;
        gobj_read_attr(win, "win_resize_handler")();
        expect(root(win).style.width).toBe("500px");
        expect(root(win).style.height).toBe("300px");
        close(win);
    });
});

describe("maximized or not, as the reader left it", () => {
    test("the next one of the name opens the same way, and goes back to its size", () => {
        content_height = 300;
        let win = yui_window_open(yuno, box(), {logical_class: "MAX_WINDOW", width: 500});
        press_max(win);
        close(win);

        win = yui_window_open(yuno, box(), {logical_class: "MAX_WINDOW", width: 500});
        expect(gobj_read_bool_attr(win, "maximized")).toBe(true);
        expect(root(win).style.width).toBe("1280px");
        press_max(win);
        expect(root(win).style.width).toBe("500px");
        expect(root(win).style.height).toBe("300px");
        close(win);

        win = yui_window_open(yuno, box(), {logical_class: "MAX_WINDOW", width: 500});
        expect(gobj_read_bool_attr(win, "maximized")).toBe(false);
        close(win);
    });

    test("a window that does not ask for it keeps nothing", () => {
        const win = gobj_create_service("plain_max", "C_YUI_WINDOW", {body: box()}, yuno);
        gobj_start(win);
        press_max(win);
        expect(window.localStorage.getItem("plain_max-maximized")).toBe(null);
        close(win);
    });

    test("a drag of a maximized window saves no size", () => {
        const win = yui_window_open(yuno, box(), {logical_class: "DRAG_WINDOW", width: 500});
        press_max(win);
        for(const selector of [".WINDOW_HEADER", ".WINDOW_RESIZE"]) {
            const $el = root(win).querySelector(selector);
            $el.dispatchEvent({type: "pointerdown", target: $el, offsetX: 0, offsetY: 0,
                screenX: 0, screenY: 0, pageX: 0, pageY: 0, stopPropagation() {}, preventDefault() {}});
            document.dispatchEvent({type: "pointerup", screenX: 50, screenY: 50, pageX: 50, pageY: 50,
                stopPropagation() {}, preventDefault() {}});
        }
        expect(window.localStorage.getItem("DRAG_WINDOW-rect")).toBe(null);
        expect(gobj_read_attr(win, "width")).toBe(500);
        close(win);
    });
});

describe("one window of a name", () => {
    test("the new one takes the place of the old, whose on_close runs first", () => {
        const calls = [];
        const a = yui_window_open(yuno, box(), {logical_class: "ONE_WINDOW", on_close: () => calls.push("a")});
        const b = yui_window_open(yuno, box(), {logical_class: "ONE_WINDOW", on_close: () => calls.push("b")});
        expect(calls).toEqual(["a"]);
        expect(gobj_is_destroying(a)).toBe(true);
        expect(gobj_find_service("ONE_WINDOW", false)).toBe(b);
        close(b);
        expect(calls).toEqual(["a", "b"]);
    });

    test("one that does not close stays, and it is said", () => {
        const a = yui_window_open(yuno, box(), {logical_class: "VETO_WINDOW"});
        gobj_subscribe_event(a, "EV_WINDOW_TO_CLOSE", {}, yuno);
        keep_open = true;
        expect(yui_window_open(yuno, box(), {logical_class: "VETO_WINDOW"})).toBe(null);
        expect(gobj_find_service("VETO_WINDOW", false)).toBe(a);
        expect(logged.some((l) => l.level === "warning" && l.msg.includes("VETO_WINDOW"))).toBe(true);
        keep_open = false;
        close(a);
    });

    test("many: each one a step from the one before, and no place is kept", () => {
        const wins = ["many_1", "many_2"].map((name) => yui_window_open(yuno, box(),
            {name, logical_class: "MANY_WINDOW", width: 300, height: 220, many: {x: 100, y: 80}}));
        const [x1, x2] = wins.map((w) => gobj_read_attr(w, "x"));
        expect(Math.abs(x2 - x1) % 32).toBe(0);
        expect(x1).not.toBe(x2);
        expect(gobj_read_bool_attr(wins[0], "auto_save_size_and_position")).toBe(false);
        press_max(wins[0]);
        expect(window.localStorage.getItem("many_1-maximized")).toBe(null);
        wins.forEach(close);
    });
});

test("without a name it opens nothing, and says so", () => {
    expect(yui_window_open(yuno, box(), {title: "x"})).toBe(null);
    expect(logged.filter((l) => l.level === "error").length).toBe(1);
    logged.length = 0;
});

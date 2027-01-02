/***********************************************************************
 *          yui_dev_stop.test.js
 *
 *          stop_dev() and close_dev_window(): the developer window as a
 *          choice of the reader. A trace outlives the window, and the
 *          yuno keeps it in the browser: with the window out of the
 *          menu nobody could turn it off.
 *
 *          Copyright (c) 2027, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, it, expect, beforeAll, beforeEach, vi} from "vitest";
import {install_dom_double} from "../test/dom_double.js";

install_dom_double();

const gobj_js = await import("@yuneta/gobj-js");
const dev = await import("./yui_dev.js");
const {register_c_yui_window} = await import("./c_yui_window.js");

const GCLASS = "C_TEST_TRACED";
const saved = {};
let yuno;

const the_window = () => gobj_js.gobj_find_service("Developer-Window", false);
const stored = (key) => gobj_js.kw_get_local_storage_value(key, undefined, false);

beforeAll(async () => {
    vi.spyOn(window.console, "log").mockImplementation(() => {});
    gobj_js.gobj_start_up(null, null, (gobj, attr) => {
        saved[attr] = JSON.parse(JSON.stringify(gobj_js.gobj_read_attr(gobj, attr)));
        return 0;
    }, null, null, null, null);
    gobj_js.register_c_yuno();
    gobj_js.register_c_timer();
    gobj_js.register_c_ievent_cli();
    register_c_yui_window();
    gobj_js.gclass_create(GCLASS, [], [["ST_IDLE", []]], {}, 0, [gobj_js.SDATA_END()], {}, 0, 0,
        [["reads", "What it reads"]], 0);
    yuno = gobj_js.gobj_create_yuno("stop_yuno", "C_YUNO", {});
    const i18next = (await import("i18next")).default;
    await i18next.init({lng: "en", resources: {en: {translation: {}}}});
});

beforeEach(() => {
    dev.close_dev_window();
});

/*  Every chip of a window that is open, as a reader presses them  */
function press_every_trace()
{
    for(const $chip of document.querySelectorAll(".YDEV_CHIP")) {
        if($chip.getAttribute("data-trace") || $chip.getAttribute("data-level")) {
            $chip.click();
        }
    }
}

const active_chips = () => [...document.querySelectorAll(".YDEV_CHIP")]
    .filter(($chip) => $chip.classList.contains("is-active") &&
        ($chip.getAttribute("data-trace") || $chip.getAttribute("data-level")))
    .map(($chip) => $chip.getAttribute("data-trace") || $chip.getAttribute("data-level"));

describe("close_dev_window", () => {
    it("closes it, and a reload does not open it again", () => {
        dev.setup_dev(yuno, true);
        expect(dev.dev_window_was_open()).toBe(true);
        expect(dev.close_dev_window()).toBe(true);
        expect(the_window()).toBe(null);
        expect(dev.dev_window_was_open()).toBe(false);
        expect(dev.close_dev_window()).toBe(false);
    });
});

describe("stop_dev", () => {
    it("turns off every trace that the window turned on, also in what the yuno keeps", () => {
        dev.setup_dev(yuno, true);
        press_every_trace();
        expect(active_chips().length).toBe(8);
        expect(saved.trace_levels[GCLASS]).toEqual(["reads"]);

        dev.stop_dev();
        expect(the_window()).toBe(null);
        expect(gobj_js.gobj_get_global_trace_level()).toEqual([]);
        expect(gobj_js.gobj_get_global_trace_no_level()).toEqual(["timer_periodic"]);
        expect(gobj_js.gobj_get_gclass_trace_level2("C_IEVENT_CLI")).toEqual([]);
        expect(gobj_js.gobj_get_gclass_trace_level2(GCLASS)).toEqual([]);
        expect(saved.trace_levels).toEqual({__global_trace__: [], C_IEVENT_CLI: [], [GCLASS]: []});
        expect(stored("trace_i18n")).toBe(0);
    });

    it("gives the console back, and keeps nothing of what was read", () => {
        gobj_js.kw_set_local_storage_value("dev_output_route", "window");
        dev.setup_dev(yuno, true);
        dev.info_traffic("x <== y", {event: "EV_ANSWER", kw: {text: "the private text"}}, 2, 100);
        expect(document.body.textContent).toContain("the private text");

        dev.stop_dev();
        const say = vi.spyOn(window.console, "warn").mockImplementation(() => {});
        gobj_js.log_warning("a warning with the developer window off");
        expect(say).toHaveBeenCalled();
        say.mockRestore();
        expect(gobj_js.gobj_read_attr(yuno, "trace_ievent_callback")).toBe(null);

        dev.setup_dev(yuno, true);
        expect(document.body.textContent).not.toContain("the private text");
    });

    it("with nothing to stop it does nothing", () => {
        dev.stop_dev();
        const before = JSON.stringify(saved);
        dev.stop_dev();
        expect(JSON.stringify(saved)).toBe(before);
    });
});

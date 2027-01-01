/***********************************************************************
 *          yui_dev_clear_log.test.js
 *
 *          clear_developer_log(): what an app whose data is private calls
 *          when its session ends. With a trace on, the answers of the
 *          backend are in the log of the developer window and in the
 *          console of the browser, and both outlive the session.
 *
 *          The console is cleared only when data went to it: the lines
 *          that say why a session ended are needed otherwise.
 *
 *          Copyright (c) 2027, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, it, expect, beforeAll, beforeEach, afterEach, vi} from "vitest";
import {install_dom_double} from "../test/dom_double.js";

const ANSWER = {event: "EV_MT_COMMAND_ANSWER", kw: {result: 0, data: {content: "the private text"}}};

let dev;
let gobj_js;
let cleared = 0;

const route_is = (route) => gobj_js.kw_set_local_storage_value("dev_output_route", route);

/*  What a developer window opened now would show  */
function log_shown()
{
    document.body.replaceChildren(dev.build_dev_panel().$el);
    vi.runAllTimers();
    return document.getElementById("developer-traffic-logger").textContent;
}

beforeAll(async () => {
    install_dom_double();
    gobj_js = await import("@yuneta/gobj-js");
    dev = await import("./yui_dev.js");
    gobj_js.gobj_start_up(null, null, null, null, null, null, null);
    gobj_js.register_c_yuno();
    gobj_js.register_c_timer();
    gobj_js.register_c_ievent_cli();
    gobj_js.gobj_create_yuno("clear_yuno", "C_YUNO", {});
    const i18next = (await import("i18next")).default;
    await i18next.init({lng: "en", resources: {en: {translation: {}}}});
});

beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(window.console, "log").mockImplementation(() => {});
    vi.spyOn(window.console, "clear").mockImplementation(() => {
        cleared++;
    });
    dev.clear_developer_log();
    cleared = 0;
});

afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
});

describe("clear_developer_log", () => {

    it("forgets the messages, also the ones that arrived with the window closed", () => {
        route_is("window");
        document.body.replaceChildren();
        dev.info_traffic("x <== y", ANSWER, 2, 100);
        expect(log_shown()).toContain("the private text");
        dev.clear_developer_log();
        expect(document.getElementById("developer-traffic-logger").textContent)
            .not.toContain("the private text");
        expect(log_shown()).not.toContain("the private text");
    });

    it("clears the console of the browser when a message went to it, and once", () => {
        route_is("both");
        dev.info_traffic("x <== y", ANSWER, 2, 100);
        dev.clear_developer_log();
        expect(cleared).toBe(1);
        dev.clear_developer_log();
        expect(cleared).toBe(1);
    });

    it("leaves the console alone when nothing but text went to it", () => {
        route_is("window");
        dev.info_traffic("x <== y", ANSWER, 2, 100);
        route_is("both");
        gobj_js.log_warning("the login failed");
        dev.clear_developer_log();
        expect(cleared).toBe(0);
    });

    it("forgets the kw that a trace of the events dumps, also before any window was made", () => {
        route_is("both");
        gobj_js.set_console_log_enabled(true);
        gobj_js.set_log_callback(null);         /*  an app that arms it only when it opens the window  */
        gobj_js.trace_json({content: "the private text"});
        dev.clear_developer_log();
        expect(cleared).toBe(1);
        expect(log_shown()).not.toContain("the private text");
    });
});

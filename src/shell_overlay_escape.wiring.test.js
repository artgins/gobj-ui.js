/***********************************************************************
 *          shell_overlay_escape.wiring.test.js
 *
 *      yui_shell_register_overlay() buys Back AND Escape. Up to 7.44.0
 *      it took only Back: Escape was another stack, and an overlay that
 *      did not push a handler there stayed open at every Escape, with
 *      nothing said (the four dialogs of an app shipped so).
 *
 *      Driven through the real C_YUI_SHELL on a document double, with
 *      a model of the session history: one entry per marker.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect, beforeAll, beforeEach} from "vitest";
import {install_dom_double} from "../test/dom_double.js";

install_dom_double();

const {
    SDATA_END, gclass_create,
    gobj_start_up, gobj_create_yuno, gobj_create, gobj_start,
    set_log_callback,
} = await import("@yuneta/gobj-js");
const {
    register_c_yui_shell, yui_shell_register_overlay, yui_shell_overlay_dismissed,
    yui_shell_push_escape, yui_shell_pop_escape, yui_shell_escape_order,
} = await import("./c_yui_shell.js");

const logged = [];
const session = {entries: [null], index: 0};
let shell = null;           // with history
let plain_shell = null;     // use_hash off
let yuno = null;

function install_history()
{
    window.history = {
        get state() {
            return session.entries[session.index];
        },
        get length() {
            return session.entries.length;
        },
        pushState(state) {
            session.entries.splice(session.index + 1);
            session.entries.push(state);
            session.index++;
        },
        replaceState(state) {
            session.entries[session.index] = state;
        },
        back() {
            setTimeout(user_back, 0);
        }
    };
}

/*  The Back button: the traversal, and its popstate  */
function user_back()
{
    session.index--;
    const ev = new Event("popstate");
    ev.state = session.entries[session.index];
    window.dispatchEvent(ev);
}

function press_escape()
{
    const $button = document.createElement("button");
    document.body.appendChild($button);
    window.dispatchEvent({
        type: "keydown", key: "Escape", target: $button,
        defaultPrevented: false, isComposing: false,
        preventDefault() {
            this.defaultPrevented = true;
        },
        stopPropagation() {
        }
    });
    $button.remove();
}

const next_task = () => new Promise((resolve) => setTimeout(resolve, 0));

/*  An overlay as an app writes one: its close says it is gone  */
function open_overlay(sh, opts)
{
    const o = {closed: 0, handle: null};
    o.close = () => {
        o.closed++;
        yui_shell_overlay_dismissed(sh, o.handle);
    };
    o.handle = yui_shell_register_overlay(sh, o.close, opts);
    return o;
}

beforeAll(async () => {
    const i18next = (await import("i18next")).default;
    await i18next.init({lng: "en", resources: {}});
    install_history();
    gobj_start_up(null, null, null, null, null, null, null);
    set_log_callback((level, msg) => {
        logged.push({level: String(level), msg: String(msg)});
    });
    gclass_create("C_TEST_OVERLAY_HOST", [], [["ST_IDLE", []]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    register_c_yui_shell();
    yuno = gobj_create_yuno("overlay_yuno", "C_TEST_OVERLAY_HOST", {});
    gobj_start(yuno);
    shell = gobj_create("oshell", "C_YUI_SHELL", {config: {shell: {}}, use_hash: true}, yuno);
    gobj_start(shell);
    plain_shell = gobj_create("pshell", "C_YUI_SHELL", {config: {shell: {}}, use_hash: false}, yuno);
    gobj_start(plain_shell);
    await next_task();
});

beforeEach(() => {
    logged.length = 0;
});

describe("a registered overlay and Escape", () => {
    test("Escape closes it one time, and takes its history entry back", async () => {
        const at = session.index;
        const o = open_overlay(shell);
        expect(session.index).toBe(at + 1);
        press_escape();
        expect(o.closed).toBe(1);
        await next_task();
        expect(session.index).toBe(at);
        press_escape();
        expect(o.closed).toBe(1);
        expect(yui_shell_escape_order(shell)).toBe(0);
    });

    test("one that Back closed leaves no handler of Escape", () => {
        const o = open_overlay(shell);
        user_back();
        expect(o.closed).toBe(1);
        expect(yui_shell_escape_order(shell)).toBe(0);
        press_escape();
        expect(o.closed).toBe(1);
    });

    test("one that its own button closed leaves none either", async () => {
        const o = open_overlay(shell);
        o.close();
        await next_task();
        expect(yui_shell_escape_order(shell)).toBe(0);
        press_escape();
        expect(o.closed).toBe(1);
    });

    test("only the one on top is closed", async () => {
        const below = open_overlay(shell);
        const above = open_overlay(shell);
        press_escape();
        expect([below.closed, above.closed]).toEqual([0, 1]);
        await next_task();
        press_escape();
        expect([below.closed, above.closed]).toEqual([1, 1]);
        await next_task();
    });

    test("with `escape: false` it is Back's alone", () => {
        const o = open_overlay(shell, {escape: false});
        expect(yui_shell_escape_order(shell)).toBe(0);
        press_escape();
        expect(o.closed).toBe(0);
        user_back();
        expect(o.closed).toBe(1);
    });

    test("an owner that pushes a handler of its own after it is asked first, and only it", async () => {
        const o = open_overlay(shell);
        let asked = 0;
        const own = () => {
            asked++;
            yui_shell_pop_escape(shell, own);
            o.close();
        };
        yui_shell_push_escape(shell, "modal", own);
        press_escape();
        expect([asked, o.closed]).toEqual([1, 1]);
        await next_task();
        expect(yui_shell_escape_order(shell)).toBe(0);
    });

    test("a shell with no history closes it by Escape too", () => {
        const at = session.index;
        const o = open_overlay(plain_shell);
        expect(o.handle).toBeTruthy();
        expect(session.index).toBe(at);
        press_escape();
        expect(o.closed).toBe(1);
        expect(yui_shell_escape_order(plain_shell)).toBe(0);

        expect(open_overlay(plain_shell, {escape: false}).handle).toBe(null);
        expect(yui_shell_escape_order(plain_shell)).toBe(0);
    });

    test("nothing of this is said as an error", () => {
        expect(logged.filter((l) => l.level === "error" || l.level === "warning")).toEqual([]);
    });
});

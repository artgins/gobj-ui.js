/***********************************************************************
 *          treedb_delete_question.wiring.test.js
 *
 *      C_YUI_TREEDB_TOPIC_WITH_FORM asks before a delete with the RED
 *      question (yui_shell_confirm_danger): [cancel] [delete], the
 *      delete button red, and the focus on cancel, so Enter deletes
 *      nothing. Up to gobj-ui 7.32.14 it asked with yes / no / cancel,
 *      and its blue "yes" had the focus: Enter deleted the records.
 *
 *      Only the red button publishes EV_DELETE_RECORD. Cancel, Escape
 *      and the X publish nothing.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect, beforeAll, beforeEach, afterEach, vi} from "vitest";
import {install_dom_double, FakeElement} from "../test/dom_double.js";

install_dom_double();

/*  focus() moves document.activeElement, as in a browser.  */
FakeElement.prototype.focus = function() {
    document.activeElement = this;
};

if(typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class {
        observe() {
        }
        unobserve() {
        }
        disconnect() {
        }
    };
}

/*  The table: a row of each id the test names, with its data.  */
vi.mock("tabulator-tables", () => {
    class FakeTabulator {
        constructor($el, settings) {
            this.element = $el;
            this.options = settings;
            this.modules = {edit: {currentCell: false, cancelEdit() {}}};
            return new Proxy(this, {
                get(target, prop) {
                    if(prop in target) {
                        return target[prop];
                    }
                    return () => [];
                }
            });
        }
        on() {
        }
        off() {
        }
        getRow(id) {
            return {getData: () => ({id: id, name: `${id}0`})};
        }
        getDataCount() {
            return 1;
        }
        destroy() {
        }
    }
    return {TabulatorFull: FakeTabulator, Tabulator: FakeTabulator};
});

const {
    SDATA_END, gclass_create, set_log_callback, gobj_send_event,
    gobj_start_up, gobj_create_yuno, gobj_create, gobj_create_service, gobj_start,
} = await import("@yuneta/gobj-js");
const {register_c_yui_shell} = await import("./c_yui_shell.js");
const {register_c_yui_treedb_topic_with_form} = await import("./c_yui_treedb_topic_with_form.js");

const logged = [];
const deleted = [];
let yuno = null;
let sink = null;
let view = null;
let n = 0;

beforeAll(async () => {
    const i18next = (await import("i18next")).default;
    await i18next.init({lng: "en", resources: {}});
    gobj_start_up(null, null, null, null, null, null, null);
    set_log_callback((level, msg) => {
        logged.push({level: String(level), msg: String(msg)});
    });
    gclass_create("C_TEST_DELETE_HOST", [], [["ST_IDLE", []]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    gclass_create(
        "C_TEST_DELETE_SINK",
        [["EV_DELETE_RECORD", 0]],
        [["ST_IDLE", [["EV_DELETE_RECORD", (gobj, ev, kw) => {
            deleted.push(kw.record);
            return 0;
        }, null]]]],
        {}, 0, [SDATA_END()], {}, 0, 0, 0, 0
    );
    register_c_yui_shell();
    register_c_yui_treedb_topic_with_form();
    yuno = gobj_create_yuno("delete_question_yuno", "C_TEST_DELETE_HOST", {});
    gobj_start(yuno);
    /*  The shell the dialog is drawn in: the view has none above it, so
     *  yui_shell_of() gives the last live shell.  */
    const shell = gobj_create("dshell", "C_YUI_SHELL",
        {config: {shell: {}}, default_route: "/home"}, yuno);
    gobj_start(shell);
    sink = gobj_create("delete_sink", "C_TEST_DELETE_SINK", {}, yuno);
});

beforeEach(() => {
    logged.length = 0;
    deleted.length = 0;
    document.activeElement = document.body;
    /*  Its subscriber is the sink: what it publishes goes there, not to
     *  the yuno.  */
    view = gobj_create_service(`delete_question_view_${++n}`, "C_YUI_TREEDB_TOPIC_WITH_FORM", {
        subscriber: sink,
        treedb_name: "treedb_test",
        topic_name: "people",
        desc: {id: "people", pkey: "id", cols: [
            {id: "id", header: "Id", type: "string", flag: ["persistent", "required"]},
            {id: "name", header: "name", type: "string", flag: ["persistent", "writable"]},
        ]}
    }, yuno);
    gobj_start(view);
});

/*  A question a failed test left open: Escape closes it.  */
afterEach(() => {
    if(question()) {
        press_escape();
    }
});

function settle()
{
    return new Promise(resolve => setTimeout(resolve, 0));
}

function question()
{
    return document.querySelector(".CONFIRM");
}

function press_escape()
{
    window.dispatchEvent({
        type: "keydown", key: "Escape", target: document.activeElement,
        defaultPrevented: false, isComposing: false,
        preventDefault() {
            this.defaultPrevented = true;
        },
        stopPropagation() {
        }
    });
}

function ask_delete_of_row()
{
    gobj_send_event(view, "EV_DELETE_ROWS", {row: {id: "a", name: "a0"}}, view);
    expect(question()).not.toBe(null);
}

describe("the delete question of a treedb topic is the red one", () => {
    test("[cancel] [delete], the delete button red, the error icon", () => {
        ask_delete_of_row();
        const $buttons = [...question().querySelectorAll(".CONFIRM_BTN")];
        expect($buttons.map(($b) => $b.getAttribute("data-modal-button-value")))
            .toEqual(["cancel", "confirm"]);
        expect($buttons[1].className).toContain("is-danger");
        expect(question().className).toContain("is-error");
        expect($buttons.map(($b) => $b.getAttribute("data-i18n"))).toEqual(["cancel", "delete"]);
    });

    test("the focus is on cancel: Enter, which presses it, deletes nothing", async () => {
        ask_delete_of_row();
        expect(document.activeElement.getAttribute("data-modal-button-value")).toBe("cancel");
        document.activeElement.click();
        await settle();
        expect(question()).toBe(null);
        expect(deleted).toEqual([]);
    });

    test("Escape and the X delete nothing", async () => {
        ask_delete_of_row();
        press_escape();
        await settle();
        ask_delete_of_row();
        question().querySelector(".CONFIRM_CLOSE").click();
        await settle();
        expect(question()).toBe(null);
        expect(deleted).toEqual([]);
    });

    test("only the red button deletes, the row named by its id", async () => {
        ask_delete_of_row();
        question().querySelector('.CONFIRM_BTN[data-modal-button-value="confirm"]').click();
        await settle();
        expect(question()).toBe(null);
        expect(deleted).toEqual([{id: "a", name: "a0"}]);
        expect(logged.filter((l) => l.level === "error")).toEqual([]);
    });
});

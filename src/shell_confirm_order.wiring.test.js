/***********************************************************************
 *          shell_confirm_order.wiring.test.js
 *
 *      The answers of a confirmation, in the order of Android, iOS,
 *      macOS and GNOME: the answer that changes nothing on the left,
 *      the action on the right. Up to 7.32.13 the action was the
 *      FIRST button, on the left, and an operator on a phone asked
 *      why "accept" was not on the right.
 *
 *      The order was also the contract of two other things, and both
 *      are now named by what they are:
 *        - Escape, the X, the backdrop and Back gave the LAST button.
 *          They give the button flagged `dismiss`, wherever it is.
 *        - The focus went to the FIRST button, whatever it did: in the
 *          red question that was the red button, and Enter deleted.
 *          It goes to the primary answer, and in the red question,
 *          which has none, to cancel.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect, beforeAll, beforeEach, afterEach} from "vitest";
import {install_dom_double, FakeElement} from "../test/dom_double.js";

install_dom_double();

/*  focus() moves document.activeElement, as in a browser.  */
FakeElement.prototype.focus = function() {
    document.activeElement = this;
};

const {
    SDATA_END, gclass_create,
    gobj_start_up, gobj_create_yuno, gobj_create, gobj_start,
    set_log_callback,
} = await import("@yuneta/gobj-js");
const {register_c_yui_shell} = await import("./c_yui_shell.js");
const {
    yui_shell_confirm_ok,
    yui_shell_confirm_yesno,
    yui_shell_confirm_danger,
    yui_shell_confirm_yesnocancel,
} = await import("./shell_modals.js");

const logged = [];
let yuno = null;
let shell = null;
let seq = 0;

/*  Each question, and the answer its promise gives for the safe button.  */
const QUESTIONS = {
    "ok":          {ask: yui_shell_confirm_ok,          order: ["ok"],                  safe: undefined},
    "yes / no":    {ask: yui_shell_confirm_yesno,       order: ["no", "yes"],           safe: false},
    "danger":      {ask: yui_shell_confirm_danger,      order: ["cancel", "confirm"],   safe: false},
    "yes/no/cancel": {ask: yui_shell_confirm_yesnocancel, order: ["no", "cancel", "yes"], safe: "cancel"},
};

/*  Where the focus is when the question opens.  */
const FOCUSED = {
    "ok":            "ok",
    "yes / no":      "yes",
    "danger":        "cancel",
    "yes/no/cancel": "yes",
};

beforeAll(async () => {
    const i18next = (await import("i18next")).default;
    await i18next.init({lng: "en", resources: {}});
    gobj_start_up(null, null, null, null, null, null, null);
    set_log_callback((level, msg) => {
        logged.push({level: String(level), msg: String(msg)});
    });
    gclass_create("C_TEST_ORDER_HOST", [], [["ST_IDLE", []]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    register_c_yui_shell();
    yuno = gobj_create_yuno("order_yuno", "C_TEST_ORDER_HOST", {});
    gobj_start(yuno);
});

/*  A shell of its own for each test: the double's history.back() never
 *  lands, so a shell that closed a question by any other path waits for
 *  that landing, and takes the next Back for it.  */
beforeEach(() => {
    seq++;
    shell = gobj_create(`oshell${seq}`, "C_YUI_SHELL",
        {config: {shell: {}}, default_route: "/home"}, yuno);
    gobj_start(shell);
    logged.length = 0;
    document.activeElement = document.body;
});

/*  A question that a failed test left open is closed: left open, its
 *  shell would hear the Escape of the next test first and mark it as
 *  used, and the next shell would ignore it.  */
afterEach(() => {
    if(questions() > 0) {
        press_escape();
    }
});

function settle()
{
    return new Promise(resolve => setTimeout(resolve, 0));
}

function answers()
{
    return [...document.querySelectorAll(".CONFIRM_BTN")].map(
        ($b) => $b.getAttribute("data-modal-button-value"));
}

function questions()
{
    return document.querySelectorAll(".CONFIRM").length;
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

/*  A Back off the question's marker lands on the entry under it, which
 *  the shell stamped with the id of the overlay on top.  */
function press_back()
{
    const stack = shell.priv.overlay_stack;
    const ev = new Event("popstate");
    ev.state = {__yui_below__: stack.length ? stack[stack.length - 1].id : 0};
    window.dispatchEvent(ev);
}

/*  Opens the question, closes it the way `how` says, and gives what its
 *  promise settled with.  */
async function answer_of(name, how)
{
    let settled = "not settled";
    QUESTIONS[name].ask(shell, "go on?").then((v) => {
        settled = v;
    });
    expect(questions()).toBe(1);
    how();
    await settle();
    expect(questions()).toBe(0);
    return settled;
}

describe("the action is on the right, also in the DOM", () => {
    for(const name of Object.keys(QUESTIONS)) {
        test(name, () => {
            QUESTIONS[name].ask(shell, "go on?");
            expect(answers()).toEqual(QUESTIONS[name].order);
            press_escape();
        });
    }
});

describe("what closes the question without an answer gives the safe one", () => {
    const WAYS = {
        "Escape":       press_escape,
        "the X":        () => document.querySelector(".CONFIRM_CLOSE").click(),
        "the backdrop": () => document.querySelector(".CONFIRM_BACKDROP").click(),
        "Back":         press_back,
    };
    for(const name of Object.keys(QUESTIONS)) {
        for(const way of Object.keys(WAYS)) {
            test(`${name}: ${way}`, async () => {
                expect(await answer_of(name, WAYS[way])).toBe(QUESTIONS[name].safe);
            });
        }
    }

    test("a shell with no modal layer", async () => {
        const bare = {priv: {layers: {}}};
        expect(await yui_shell_confirm_yesnocancel(bare, "go on?")).toBe("cancel");
        expect(await yui_shell_confirm_danger(bare, "go on?")).toBe(false);
        expect(await yui_shell_confirm_yesno(bare, "go on?")).toBe(false);
    });
});

describe("each button still gives its own answer", () => {
    test("the action, on the right", async () => {
        const click = (value) => () => {
            document.querySelector(`.CONFIRM_BTN[data-modal-button-value="${value}"]`).click();
        };
        expect(await answer_of("yes / no", click("yes"))).toBe(true);
        expect(await answer_of("danger", click("confirm"))).toBe(true);
        expect(await answer_of("yes/no/cancel", click("yes"))).toBe("yes");
        expect(await answer_of("yes/no/cancel", click("no"))).toBe("no");
    });
});

describe("the focus: the primary answer, never the red one", () => {
    for(const name of Object.keys(QUESTIONS)) {
        test(name, () => {
            QUESTIONS[name].ask(shell, "go on?");
            const $focused = document.activeElement;
            expect($focused.getAttribute("data-modal-button-value")).toBe(FOCUSED[name]);
            press_escape();
        });
    }

    test("the red button is not where the focus is", () => {
        yui_shell_confirm_danger(shell, "delete this account?");
        expect(document.activeElement.className).not.toContain("is-danger");
        press_escape();
    });
});

describe("no error on the way", () => {
    test("open and close each question", async () => {
        for(const name of Object.keys(QUESTIONS)) {
            await answer_of(name, press_escape);
        }
        expect(logged.filter((l) => l.level === "error")).toEqual([]);
    });
});

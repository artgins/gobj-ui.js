/***********************************************************************
 *          yui_help.test.js
 *
 *      The help of a view: where its popover goes, what the spec
 *      builds, and that an Escape that closes it does not close the
 *      window around it too.
 *
 *      What the browser does (opening it, its size, its place on the
 *      screen) is checked in a real one: the demo on a phone.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
// @vitest-environment jsdom
import {describe, test, expect, vi, afterEach} from "vitest";
import {createElement2} from "@yuneta/gobj-js";

import {yui_help_spec, yui_help_position, yui_popover_events} from "./yui_help.js";
import {escape_is_taken} from "./escape_taken.js";

if(typeof globalThis.CSS === "undefined" || !globalThis.CSS.escape) {
    globalThis.CSS = {escape: (s) => s};    // jsdom has none
}

const SCREEN = {width: 400, height: 800};

describe("where the popover goes", () => {
    test("under its button when it fits", () => {
        expect(yui_help_position({left: 20, top: 100, bottom: 130}, {width: 200, height: 300}, SCREEN))
            .toEqual({top: 136, left: 20});
    });
    test("above it when it fits only there", () => {
        expect(yui_help_position({left: 20, top: 700, bottom: 730}, {width: 200, height: 300}, SCREEN))
            .toEqual({top: 394, left: 20});
    });
    test("inside the screen when it fits on neither side", () => {
        expect(yui_help_position({left: 20, top: 400, bottom: 430}, {width: 200, height: 600}, SCREEN))
            .toEqual({top: 192, left: 20});
        expect(yui_help_position({left: 20, top: 400, bottom: 430}, {width: 200, height: 784}, SCREEN).top)
            .toBe(8);
    });
    test("never past the right edge, nor the left one", () => {
        expect(yui_help_position({left: 380, top: 100, bottom: 130}, {width: 200, height: 50}, SCREEN).left)
            .toBe(192);
        expect(yui_help_position({left: 380, top: 100, bottom: 130}, {width: 396, height: 50}, SCREEN).left)
            .toBe(8);
    });
});

describe("the spec", () => {
    test("the button opens its popover, and is named with its key", () => {
        let $el = createElement2(yui_help_spec("PLAN_HELP", "plan-help", "the plan text"));
        let $button = $el.querySelector(".PLAN_HELP_BUTTON");
        let $pop = $el.querySelector(".PLAN_HELP_TEXT");
        expect($button.getAttribute("popovertarget")).toBe("plan-help");
        expect($pop.id).toBe("plan-help");
        expect($pop.getAttribute("popover")).toBe("auto");
        expect($button.getAttribute("data-i18n-title")).toBe("how this view works");
        expect($button.getAttribute("data-i18n-aria-label")).toBe("how this view works");
        expect($el.querySelector(".is-small, .is-size-7")).toBe(null);  // a gadget is of normal size
        expect($pop.querySelectorAll("p").length).toBe(1);
        expect($pop.querySelector("p").getAttribute("data-i18n")).toBe("the plan text");
    });
    test("several paragraphs, a named one and a line of a legend", () => {
        let $el = createElement2(yui_help_spec("H", "h", [
            "first",
            {key: "second", cls: "SECOND"},
            {key: "it runs", tag: "is-success", tag_key: "running"}
        ], "what the colors say"));
        let $p = $el.querySelectorAll("p");
        expect($p.length).toBe(3);
        expect($p[1].classList.contains("SECOND")).toBe(true);
        expect($p[1].classList.contains("yui-help-legend")).toBe(false);
        expect($p[2].classList.contains("yui-help-legend")).toBe(true);
        expect($p[2].querySelector(".tag.is-success").getAttribute("data-i18n")).toBe("running");
        expect($el.querySelector("button").getAttribute("data-i18n-title")).toBe("what the colors say");
    });
});

describe("the listeners of a popover of the app", () => {
    test("it is placed by the button that opens it, wherever that button is", () => {
        document.body.innerHTML = '<div><button popovertarget="realms"></button></div><p></p>';
        document.querySelector("button").getBoundingClientRect =
            () => ({left: 50, top: 100, bottom: 130});
        let $pop = createElement2(["div", {id: "realms"}, "chips", yui_popover_events()]);
        document.body.appendChild($pop);
        const fire = (type) => $pop.dispatchEvent(
            Object.assign(new Event(type), {newState: "open"}));
        fire("beforetoggle");
        expect($pop.style.visibility).toBe("hidden");
        fire("toggle");
        expect($pop.style.visibility).toBe("");
        expect($pop.style.top).toBe("136px");
        expect($pop.style.left).toBe("50px");
        document.body.innerHTML = "";
    });
});

describe("Escape", () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });
    test("an open popover takes it; none open, it is the window's", () => {
        let asked = [];
        let open = true;
        vi.spyOn(document, "querySelector").mockImplementation((sel) => {
            asked.push(sel);
            return open ? {} : null;
        });
        let evt = {key: "Escape", target: document.body};
        expect(escape_is_taken(evt)).toBe(true);
        expect(asked[0]).toContain(":popover-open");
        open = false;
        expect(escape_is_taken(evt)).toBe(false);
    });
    test("a browser that does not know :popover-open has none open", () => {
        vi.spyOn(document, "querySelector").mockImplementation(() => {
            throw new SyntaxError("unknown pseudo-class");
        });
        expect(escape_is_taken({key: "Escape", target: document.body})).toBe(false);
    });
});

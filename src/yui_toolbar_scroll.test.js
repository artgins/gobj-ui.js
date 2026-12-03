// @vitest-environment jsdom
/***********************************************************************
 *          yui_toolbar_scroll.test.js
 *
 *      The arrows of a `yui_toolbar()` scroll the row AT ONCE. No
 *      transitions or animations (yunetas CLAUDE.md, "JS GUI
 *      conventions"; README "The GUI rules a consumer inherits"): up to
 *      7.32.17 they asked the browser for a smooth scroll, a slide of
 *      the row. `instant` and not `auto`: `auto` takes the
 *      `scroll-behavior` of the CSS, and an app stylesheet can make
 *      that smooth.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect} from "vitest";

globalThis.ResizeObserver = class {
    observe() {
    }
    unobserve() {
    }
    disconnect() {
    }
};

const {yui_toolbar} = await import("./yui_toolbar.js");

function toolbar_with_spy()
{
    let $toolbar = yui_toolbar({class: "TEST_TOOLBAR"}, [
        ["div", {class: "yui-horizontal-toolbar-section"}, [
            ["button", {type: "button", title: "a", "aria-label": "a"}, "a"],
            ["button", {type: "button", title: "b", "aria-label": "b"}, "b"],
        ]],
    ]);
    document.body.appendChild($toolbar);
    let scrolls = [];
    let $container = $toolbar.querySelector(".yui-horizontal-toolbar-container");
    $container.scrollBy = (opts) => {
        scrolls.push(opts);
    };
    return {$toolbar, scrolls};
}

describe("the scroll arrows of a toolbar", () => {
    test("scroll the row at once, both ways", () => {
        let {$toolbar, scrolls} = toolbar_with_spy();
        $toolbar.querySelector(".yui-horizontal-toolbar-scroll-btn.right").click();
        $toolbar.querySelector(".yui-horizontal-toolbar-scroll-btn.left").click();
        expect(scrolls.length).toBe(2);
        expect(scrolls[0].left).toBeGreaterThan(0);
        expect(scrolls[1].left).toBeLessThan(0);
        for(let s of scrolls) {
            expect(s.behavior).toBe("instant");
        }
    });
});

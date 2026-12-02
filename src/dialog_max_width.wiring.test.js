/***********************************************************************
 *          dialog_max_width.wiring.test.js
 *
 *      `opts.max_width` of yui_shell_show_modal: the desktop cap of a
 *      dialog as a CSS length, for a document that the 1000px of `wide`
 *      does not hold (a table whose columns need 1130px). Up to gobj-ui
 *      7.32.16 an app that needed more widened the dialog with a rule of
 *      its own over gobj-ui's CSS.
 *
 *      The option is the custom property --yui-dialog-max-width of the
 *      modal. The CSS reads it on desktop, `wide` sets it to 1000px, and
 *      the mobile sheet keeps max-width: 100%. A value that is not a CSS
 *      length, or a modal that is not a dialog, is refused with a
 *      warning: a bad value would leave the dialog with no cap.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect, beforeEach, afterEach} from "vitest";
import {readFileSync} from "node:fs";
import {dirname, join} from "node:path";
import {fileURLToPath} from "node:url";
import {install_dom_double} from "../test/dom_double.js";

install_dom_double();

const {set_log_callback} = await import("@yuneta/gobj-js");
const {yui_shell_show_modal} = await import("./shell_modals.js");

const logged = [];
set_log_callback((level, msg) => {
    logged.push({level: String(level), msg: String(msg)});
});

let shell = null;

beforeEach(() => {
    logged.length = 0;
    shell = {priv: {layers: {modal: document.createElement("div")}}};
});

afterEach(() => {
    delete globalThis.CSS;
});

/*  The modal just opened: the last one of the layer.  */
function open(opts)
{
    yui_shell_show_modal(shell, document.createElement("div"), opts);
    const $modals = shell.priv.layers.modal.querySelectorAll(".MODAL");
    return $modals[$modals.length - 1];
}

function cap_of($modal)
{
    return $modal.style.getPropertyValue("--yui-dialog-max-width");
}

/*  The warnings of the option. The stand-in shell of this file also
 *  draws one of its own (its Escape chain is a real shell's).  */
function warnings()
{
    return logged.filter((l) => l.level === "warning" && l.msg.includes("max_width"))
        .map((l) => l.msg);
}

describe("opts.max_width of a dialog", () => {
    test("sets the desktop cap of the dialog", () => {
        const $modal = open({dialog: true, title: "history", max_width: "1200px"});
        expect(cap_of($modal)).toBe("1200px");
        expect(warnings()).toEqual([]);
    });

    test("with wide too: the class stays, and the cap is the one given", () => {
        const $modal = open({dialog: true, wide: true, title: "history", max_width: "1200px"});
        expect($modal.className).toContain("yui-dialog-wide");
        expect(cap_of($modal)).toBe("1200px");
    });

    test("without it, nothing is set: the CSS gives 640px, or 1000px with wide", () => {
        expect(cap_of(open({dialog: true, title: "history"}))).toBe("");
        expect(cap_of(open({dialog: true, wide: true, title: "history"}))).toBe("");
        expect(warnings()).toEqual([]);
    });

    test("a modal that is not a dialog: ignored, with a warning", () => {
        const $modal = open({title: "history", max_width: "1200px", logical_class: "TEST_SHEET"});
        expect(cap_of($modal)).toBe("");
        expect(warnings()).toEqual([
            "yui_shell_show_modal: opts.max_width is for a dialog (opts.dialog), ignored (TEST_SHEET)"
        ]);
    });

    test("a number is not a CSS length: ignored, with a warning", () => {
        const $modal = open({dialog: true, title: "history", max_width: 1200});
        expect(cap_of($modal)).toBe("");
        expect(warnings()).toEqual([
            "yui_shell_show_modal: opts.max_width '1200' is not a CSS length, ignored"
        ]);
    });

    test("a value the browser does not take as a max-width: ignored, with a warning", () => {
        globalThis.CSS = {supports: (property, value) => property === "max-width" && /^\d+(px|rem)$/.test(value)};
        expect(cap_of(open({dialog: true, title: "history", max_width: "80rem"}))).toBe("80rem");
        expect(cap_of(open({dialog: true, title: "history", max_width: "wide"}))).toBe("");
        expect(warnings()).toEqual([
            "yui_shell_show_modal: opts.max_width 'wide' is not a CSS length, ignored"
        ]);
    });
});

/*
 *  The CSS, read as text: jsdom applies no stylesheet.
 */
const CSS_TEXT = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "c_yui_shell.css"), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "");

/*  The body of the first rule whose selector is exactly `selector`, in `text`.  */
function rule_of(text, selector)
{
    const re = /([^{}]+)\{([^{}]*)\}/g;
    let m;
    while((m = re.exec(text)) !== null) {
        if(m[1].trim() === selector) {
            return m[2];
        }
    }
    return null;
}

function value_of(body, property)
{
    const m = new RegExp(`(?:^|;)\\s*${property}\\s*:\\s*([^;]+)`).exec(body || "");
    return m ? m[1].trim() : null;
}

describe("the CSS of the dialog's cap", () => {
    test("the dialog reads the cap, 640px by default", () => {
        const body = rule_of(CSS_TEXT, ".yui-dialog .yui-dialog-content");
        expect(value_of(body, "max-width")).toBe("var(--yui-dialog-max-width, 640px)");
    });

    test("wide sets the cap to 1000px, on the modal", () => {
        const body = rule_of(CSS_TEXT, ".yui-dialog.yui-dialog-wide");
        expect(value_of(body, "--yui-dialog-max-width")).toBe("1000px");
    });

    test("the mobile sheet does not read the cap", () => {
        /*  The phone block that holds the sheet: the stylesheet has more than one.  */
        const blocks = [...CSS_TEXT.matchAll(/@media \(max-width: 768px\) \{([\s\S]*?)\n\}/g)]
            .map((m) => rule_of(m[1], ".yui-dialog .yui-dialog-content"))
            .filter((body) => body !== null);
        expect(blocks.length).toBe(1);
        expect(value_of(blocks[0], "max-width")).toBe("100%");
    });
});

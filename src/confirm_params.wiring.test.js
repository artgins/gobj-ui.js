/***********************************************************************
 *          confirm_params.wiring.test.js
 *
 *      A confirmation with a number in its title and in its buttons:
 *      "Update 273". Up to 7.42.2 a title and a label were read as an
 *      i18n key with no parameters, so the number had no place there.
 *      Each key takes its parameters in an option beside it:
 *      `title_params`, `message_params`, `<name>_label_params`.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect, beforeAll, beforeEach, afterEach} from "vitest";
import {install_dom_double, FakeElement} from "../test/dom_double.js";

install_dom_double();

FakeElement.prototype.focus = function() {
    document.activeElement = this;
};

const {
    SDATA_END, gclass_create, refresh_language,
    gobj_start_up, gobj_create_yuno, gobj_create, gobj_start,
} = await import("@yuneta/gobj-js");
const i18next = (await import("i18next")).default;
const {t} = await import("i18next");
const {register_c_yui_shell} = await import("./c_yui_shell.js");
const {
    yui_shell_confirm_ok,
    yui_shell_confirm_yesno,
    yui_shell_confirm_danger,
    yui_shell_confirm_yesnocancel,
} = await import("./shell_modals.js");

let yuno = null;
let shell = null;
let seq = 0;

beforeAll(async () => {
    await i18next.init({
        lng: "es",
        resources: {
            en: {translation: {
                "update nodes": "Update {{count}} nodes",
                "update nodes_one": "Update {{count}} node",
                "update n": "Update {{count}}",
                "delete it": "Delete {{name}}",
                "cancel": "Cancel"
            }},
            es: {translation: {
                "update nodes": "Actualizar {{count}} nodos",
                "update nodes_one": "Actualizar {{count}} nodo",
                "update n": "Actualizar {{count}}",
                "delete it": "Borrar {{name}}",
                "cancel": "Cancelar"
            }}
        }
    });
    gobj_start_up(null, null, null, null, null, null, null);
    gclass_create("C_TEST_PARAMS_HOST", [], [["ST_IDLE", []]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    register_c_yui_shell();
    yuno = gobj_create_yuno("params_yuno", "C_TEST_PARAMS_HOST", {});
    gobj_start(yuno);
});

beforeEach(() => {
    seq++;
    shell = gobj_create(`pshell${seq}`, "C_YUI_SHELL",
        {config: {shell: {}}, default_route: "/home"}, yuno);
    gobj_start(shell);
    document.activeElement = document.body;
});

afterEach(() => {
    const $x = document.querySelector(".CONFIRM_CLOSE");
    if($x) {
        $x.click();
    }
});

function button(value)
{
    return [...document.querySelectorAll(".CONFIRM_BTN")].find(
        ($b) => $b.getAttribute("data-modal-button-value") === value);
}

/*  What the button says to the eye, to the pointer and to a reader.  */
function names(value)
{
    const $b = button(value);
    return [$b.textContent, $b.getAttribute("title"), $b.getAttribute("aria-label")];
}

function text(selector)
{
    return document.querySelector(selector).textContent;
}

describe("the keys of a confirmation take parameters", () => {
    test("the title, the message and the button carry the number", () => {
        yui_shell_confirm_yesno(shell, "update nodes", {
            t: t,
            message_params: {count: 273},
            title: "update nodes",      title_params: {count: 273},
            yes_label: "update n",      yes_label_params: {count: 273},
            no_label: "cancel"
        });
        expect(text(".CONFIRM_TITLE")).toBe("Actualizar 273 nodos");
        expect(text(".CONFIRM_MSG")).toBe("Actualizar 273 nodos");
        expect(names("yes")).toEqual(["Actualizar 273", "Actualizar 273", "Actualizar 273"]);
        expect(names("no")).toEqual(["Cancelar", "Cancelar", "Cancelar"]);
    });

    test("one takes its singular", () => {
        yui_shell_confirm_yesno(shell, "update nodes",
            {t: t, message_params: {count: 1}, title: "update nodes", title_params: {count: 1}});
        expect(text(".CONFIRM_TITLE")).toBe("Actualizar 1 nodo");
        expect(text(".CONFIRM_MSG")).toBe("Actualizar 1 nodo");
    });

    test("zero is a number too", () => {
        yui_shell_confirm_yesno(shell, "go", {t: t, title: "update nodes", title_params: {count: 0}});
        expect(text(".CONFIRM_TITLE")).toBe("Actualizar 0 nodos");
    });

    test("with no opts.t, the i18next of the app translates them", () => {
        yui_shell_confirm_yesno(shell, "go", {title: "update nodes", title_params: {count: 2}});
        expect(text(".CONFIRM_TITLE")).toBe("Actualizar 2 nodos");
    });

    test("a value is text: not escaped, and never markup", () => {
        const name = "R&D <b>x</b>";
        yui_shell_confirm_danger(shell, "go", {
            t: t,
            title: "delete it",         title_params: {name: name},
            confirm_label: "delete it", confirm_label_params: {name: name}
        });
        expect(text(".CONFIRM_TITLE")).toBe(`Borrar ${name}`);
        expect(names("confirm")).toEqual([`Borrar ${name}`, `Borrar ${name}`, `Borrar ${name}`]);
        expect(document.querySelectorAll(".CONFIRM_TITLE b").length).toBe(0);
    });

    test("a later refresh_language() keeps the number", () => {
        yui_shell_confirm_yesno(shell, "update nodes", {
            t: t,
            message_params: {count: 273},
            title: "update nodes",      title_params: {count: 273},
            yes_label: "update n",      yes_label_params: {count: 273}
        });
        refresh_language(document.querySelector(".CONFIRM"), t);
        expect(text(".CONFIRM_TITLE")).toBe("Actualizar 273 nodos");
        expect(text(".CONFIRM_MSG")).toBe("Actualizar 273 nodos");
        expect(names("yes")).toEqual(["Actualizar 273", "Actualizar 273", "Actualizar 273"]);
    });
});

describe("each button of each question takes its own", () => {
    const QUESTIONS = [
        [yui_shell_confirm_ok,          {ok: "ok_label"}],
        [yui_shell_confirm_yesno,       {no: "no_label", yes: "yes_label"}],
        [yui_shell_confirm_danger,      {cancel: "cancel_label", confirm: "confirm_label"}],
        [yui_shell_confirm_yesnocancel, {no: "no_label", cancel: "cancel_label", yes: "yes_label"}],
    ];
    for(const [ask, labels] of QUESTIONS) {
        test(ask.name, () => {
            const opts = {t: t};
            let n = 10;
            const expected = {};
            for(const value of Object.keys(labels)) {
                n++;
                opts[labels[value]] = "update n";
                opts[`${labels[value]}_params`] = {count: n};
                expected[value] = `Actualizar ${n}`;
            }
            ask(shell, "go", opts);
            for(const value of Object.keys(labels)) {
                expect(names(value)).toEqual([expected[value], expected[value], expected[value]]);
            }
        });
    }
});

describe("with no parameters nothing changes", () => {
    test("the key stays in the element, and the language can change", async () => {
        yui_shell_confirm_yesno(shell, "go", {t: t, title: "cancel", no_label: "cancel"});
        expect(document.querySelector(".CONFIRM_TITLE").getAttribute("data-i18n")).toBe("cancel");
        expect(names("no")).toEqual(["Cancelar", "Cancelar", "Cancelar"]);
        await i18next.changeLanguage("en");
        refresh_language(document.querySelector(".CONFIRM"), t);
        expect(text(".CONFIRM_TITLE")).toBe("Cancel");
        expect(names("no")).toEqual(["Cancel", "Cancel", "Cancel"]);
        await i18next.changeLanguage("es");
    });
});

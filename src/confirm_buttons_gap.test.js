/***********************************************************************
 *          confirm_buttons_gap.test.js
 *
 *      The answers of a confirm dialog have a space between them.
 *      Bulma 1.0 puts no space between the buttons of a
 *      .modal-card-foot (its own markup wraps them in .buttons, which
 *      has the gap), so up to gobj-ui 7.32.15 the answers of
 *      yui_shell_confirm_* touched. The foot of the confirm dialog has
 *      the gap and the wrap of Bulma's .buttons.
 *
 *      Read as text: jsdom applies no stylesheet.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect} from "vitest";
import {readFileSync} from "node:fs";
import {dirname, join} from "node:path";
import {fileURLToPath} from "node:url";

const CSS = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "c_yui_shell.css"), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "");

/*  The body of the rule whose selector is exactly `selector`.  */
function rule_of(selector)
{
    const re = /([^{}]+)\{([^{}]*)\}/g;
    let m;
    while((m = re.exec(CSS)) !== null) {
        if(m[1].trim() === selector) {
            return m[2];
        }
    }
    return null;
}

function value_of(body, property)
{
    const m = new RegExp(`(?:^|;)\\s*${property}\\s*:\\s*([^;]+)`).exec(body);
    return m ? m[1].trim() : null;
}

describe("the answers of a confirm dialog are apart", () => {
    const foot = rule_of(".modal.yui-confirm .modal-card-foot");

    test("the foot of the confirm dialog has a rule", () => {
        expect(foot).not.toBe(null);
    });

    test("the gap of Bulma's .buttons", () => {
        expect(value_of(foot, "gap")).toBe("0.75rem");
    });

    test("the answers wrap when they do not fit in one line", () => {
        expect(value_of(foot, "flex-wrap")).toBe("wrap");
    });
});

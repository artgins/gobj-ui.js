/***********************************************************************
 *          soft_colours_dark.test.js
 *
 *      The soft colours of the dark theme (c_yui_shell.css) are written
 *      twice, because CSS cannot share a rule between a selector and a
 *      media query: once for <html data-theme="dark">, once for an app
 *      with no data-theme on a dark system. The two are the same rules.
 *
 *      And each colour yui_tint() softens to a pale fill has its own.
 *      (The contrast is measured in a browser: jsdom loads no Bulma.)
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect} from "vitest";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";

const CSS = readFileSync(fileURLToPath(new URL("./c_yui_shell.css", import.meta.url)), "utf8");
const DARK = ':where(:root[data-theme="dark"])';
const SYSTEM = ':where(:root:not([data-theme="light"]))';

function rules_of(scope)
{
    let found = [];
    let from = 0;
    for(;;) {
        const i = CSS.indexOf(scope, from);
        if(i < 0) {
            return found;
        }
        from = CSS.indexOf("}", i);
        found.push(CSS.slice(i + scope.length, from).replace(/\s+/g, " ").trim());
    }
}

describe("the soft colours in the dark theme", () => {
    test("the system theme has the rules of the dark one", () => {
        expect(rules_of(DARK).length).toBe(4);
        expect(rules_of(SYSTEM)).toEqual(rules_of(DARK));
    });
    test("each colour has its tint and its ink", () => {
        for(const colour of ["primary", "link", "info", "success", "warning", "danger"]) {
            expect(CSS).toContain(`.is-${colour}.is-light {\n    --yui-tint: var(--bulma-${colour});\n` +
                `    --yui-tint-ink: var(--bulma-${colour}-on-scheme);`);
        }
    });
});

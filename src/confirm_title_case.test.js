/***********************************************************************
 *          confirm_title_case.test.js
 *
 *      The title of a confirm dialog keeps the case of its translation.
 *      Up to 7.32.12 `.yui-confirm-title` had `text-transform:
 *      capitalize`, so "¿Ejecutar el paso del SDK en este nodo?" showed
 *      as "¿Ejecutar El Paso Del SDK En Este Nodo?". Spanish writes a
 *      title as a sentence, and so do the English texts of the apps
 *      ("Run the SDK step on this node?"). The text is the translator's
 *      to case, not the stylesheet's.
 *
 *      Read as text: jsdom applies no stylesheet, and the textContent
 *      was right all along.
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

/*  Every rule of the confirm dialog: its selectors, and its body.  */
function confirm_rules()
{
    const out = [];
    const re = /([^{}]+)\{([^{}]*)\}/g;
    let m;
    while((m = re.exec(CSS)) !== null) {
        const selectors = m[1].trim();
        if(selectors.includes("yui-confirm")) {
            out.push({selectors, body: m[2]});
        }
    }
    return out;
}

describe("the confirm dialog keeps the case of its texts", () => {
    test("the stylesheet has the rules of the confirm dialog", () => {
        const titles = confirm_rules().filter(r => r.selectors.includes(".yui-confirm-title"));
        expect(titles.length).toBeGreaterThan(0);
    });

    test("no rule of the confirm dialog changes the case of a text", () => {
        const changes = confirm_rules().filter(r => {
            const m = /text-transform\s*:\s*([^;]+)/.exec(r.body);
            return m && m[1].trim() !== "none";
        });
        expect(changes.map(r => r.selectors)).toEqual([]);
    });
});

/***********************************************************************
 *          progress_marks_move.test.js
 *
 *      A mark of work in progress always moves (the user, 2026-12-02):
 *      a spinner (.loader), a button with is-loading and a progress with
 *      no value. They are not decoration, and a still mark says nothing,
 *      so they move also under prefers-reduced-motion: an Android phone
 *      with "Remove animations" stopped them in an app that honoured it.
 *
 *      So no stylesheet of this library may stop them: no
 *      prefers-reduced-motion rule, and no `animation: none` that
 *      reaches a progress or a .loader. A blanket rule on `*` excludes
 *      them (`*:not(progress):not(.loader)`), as the schema editor's
 *      does. Up to 7.32.17 its `animation: none` on `*` stopped them in
 *      that view. `*` does not reach the ::after where is-loading spins.
 *
 *      Read as text: jsdom applies no stylesheet.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect} from "vitest";
import {readFileSync, readdirSync} from "node:fs";
import {dirname, join} from "node:path";
import {fileURLToPath} from "node:url";

const SRC = dirname(fileURLToPath(import.meta.url));

/*  Every stylesheet of the library, without its comments.  */
const SHEETS = readdirSync(SRC)
    .filter((f) => f.endsWith(".css"))
    .map((f) => ({file: f, text: readFileSync(join(SRC, f), "utf8").replace(/\/\*[\s\S]*?\*\//g, "")}));

/*  The rules that stop an animation: [{file, selector}], one per selector.  */
function animation_stoppers()
{
    const out = [];
    for(const {file, text} of SHEETS) {
        const re = /([^{}]+)\{([^{}]*)\}/g;
        let m;
        while((m = re.exec(text)) !== null) {
            if(!/(^|;)\s*animation(-name)?\s*:\s*none\b/.test(m[2])) {
                continue;
            }
            for(const selector of m[1].split(",")) {
                out.push({file, selector: selector.trim()});
            }
        }
    }
    return out;
}

describe("a mark of work in progress always moves", () => {
    test("the library has stylesheets to read", () => {
        expect(SHEETS.length).toBeGreaterThan(10);
    });

    test("no stylesheet has a prefers-reduced-motion rule", () => {
        expect(SHEETS.filter((s) => /prefers-reduced-motion/.test(s.text)).map((s) => s.file))
            .toEqual([]);
    });

    test("an animation: none on `*` excludes a progress and a .loader", () => {
        const blanket = animation_stoppers().filter((r) => /\*/.test(r.selector));
        const open = blanket.filter((r) => !/\*:not\(progress\):not\(\.loader\)$/.test(r.selector));
        expect(open).toEqual([]);
    });

    test("no animation: none names a mark of work in progress", () => {
        const named = animation_stoppers().filter((r) =>
            /(^|[\s>+~])progress\b|\.loader\b|\.is-loading\b/.test(r.selector.replace(/:not\([^)]*\)/g, "")));
        expect(named).toEqual([]);
    });

    test("the schema editor still stops every other animation in its view", () => {
        const editor = animation_stoppers().filter((r) => r.file === "c_yui_schema_editor.css");
        expect(editor.map((r) => r.selector)).toContain(".C_YUI_SCHEMA_EDITOR *:not(progress):not(.loader)");
        expect(editor.length).toBe(6);
    });
});

/***********************************************************************
 *          qa-page-checks.mjs
 *
 *      The checks of src/yui_page_checks.js, on a page made here, in
 *      REAL Chromium and Firefox (jsdom computes no color):
 *
 *          npm run qa-page-checks
 *
 *      Each case has an element with a known fault, or with none, and
 *      what the check must say. Playwright is that of test-app/.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {createRequire} from "node:module";
import {isDeepStrictEqual} from "node:util";

import {yui_low_contrast, yui_low_border, yui_loud_buttons, yui_loud_tints, yui_window_misfits}
    from "../src/yui_page_checks.js";

const {chromium, firefox} = createRequire(new URL("../test-app/package.json", import.meta.url))("playwright");

const GRAY = "color-mix(in srgb, #888 50%, #888)";
const PAGE = `
<style>
    :root { --page: #fff; --ink: #000; }
    [data-theme=dark] { --page: #111; --ink: #fff; }
    body { background: var(--page); transition: background-color 2s; }
    .SLOW { color: var(--ink); transition: color 3s; }
    .C_YUI_WINDOW { position: fixed; left: 0; top: 300px; width: 600px; height: 300px; overflow: hidden; }
    .WINDOW_BODY { height: 200px; overflow: auto; }
</style>
<p class="SAME" style="color: ${GRAY}; background: ${GRAY}">same</p>
<p class="SLOW">fine in both themes</p>
<p class="OKLCH" style="color: oklch(0.2 0 0); background: oklch(0.9 0 0)">fine</p>
<p class="FAINT" style="opacity: .3; color: #000; background: #fff">faint</p>
<p class="LARGE" style="font-size: 24px; color: #888; background: #fff">large</p>
<button class="OFF" disabled style="color: #eee; background: #fff">off</button>
<button class="LOUD" style="background: #00f; border: 1px solid #eee">
    <span class="icon"><i style="color: #00c">i</i></span></button>
<div class="C_YUI_WINDOW WIDE">
    <div class="WINDOW_HEADER">title<b class="WINDOW_CLOSE">x</b><b class="WINDOW_MAX">m</b></div>
    <div class="WINDOW_BODY"><div style="width: 580px">wide</div></div>
</div>`;

const CASES = [
    ["a mixed color", (page) => yui_low_contrast(page, ".SAME"), [
        'light: p.SAME "same": 1 < 4.5 (rgb(136,136,136) on rgb(136,136,136))',
        'dark: p.SAME "same": 1 < 4.5 (rgb(136,136,136) on rgb(136,136,136))']],
    ["a color in a transition", (page) => yui_low_contrast(page, ".SLOW"), []],
    ["a color the canvas reads", (page) => yui_low_contrast(page, ".OKLCH"), []],
    ["the opacity counts", (page) => yui_low_contrast(page, ".FAINT"), [
        'light: p.FAINT "faint": 2.1 < 4.5 (rgb(179,179,179) on rgb(255,255,255))',
        'dark: p.FAINT "faint": 2.1 < 4.5 (rgb(179,179,179) on rgb(255,255,255))']],
    ["a large text needs 3", (page) => yui_low_contrast(page, ".LARGE"), []],
    ["a disabled control is exempt", (page) => yui_low_contrast(page, ".OFF"), []],
    ["nothing found is a fault", (page) => yui_low_contrast(page, ".NONE"), [
        "light: 0 of .NONE on the page, not 1", "dark: 0 of .NONE on the page, not 1"]],
    ["a border", (page) => yui_low_border(page, ".LOUD"), [
        "light: button.LOUD: 1.16 < 3 (rgb(238,238,238) on rgb(255,255,255))"]],
    ["no border", (page) => yui_low_border(page, ".SAME", "Left"), [
        "light: p.SAME: 1 < 3 (no border)", "dark: p.SAME: 1 < 3 (no border)"]],
    ["a loud button", (page) => yui_loud_buttons(page, ".LOUD"), [
        "light: button.LOUD: stands out 8.59 > 1.5, icon 1.3 < 3",
        "dark: button.LOUD: stands out 2.19 > 1.5, icon 1.3 < 3"]],
    ["fewer tints than expected", (page) => yui_loud_tints(page, ".SAME", 2).then((f) => f.slice(0, 1)), [
        "light: 1 of .SAME on the page, not 2"]],
    ["a window", (page) => yui_window_misfits(page, ".WIDE"), [
        ".WIDE: no .WINDOW_RESIZE",
        ".WIDE at 520 x 400: no .WINDOW_RESIZE",
        ".WIDE at 520 x 400: the content is wider, 580 > 520 px"]],
    ["the theme of before", (page) => page.evaluate(() => document.documentElement.dataset.theme), "dark"],
];

async function run(name, type)
{
    const browser = await type.launch();
    let failed = 0;
    try {
        const page = await browser.newPage({viewport: {width: 1280, height: 800}});
        await page.setContent(PAGE);
        await page.evaluate(() => {
            document.documentElement.dataset.theme = "dark";
        });
        for(const [title, check, expected] of CASES) {
            const answer = await check(page);
            const ok = isDeepStrictEqual(answer, expected);
            failed += ok ? 0 : 1;
            console.log(`${ok ? "OK  " : "FAIL"} ${name}: ${title}${ok ? "" : `\n     ${JSON.stringify(answer)}`}`);
        }
    } finally {
        await browser.close();
    }
    return failed;
}

const failed = await Promise.all([run("chromium", chromium), run("firefox", firefox)]);
const total = failed[0] + failed[1];
console.log(total ? `qa-page-checks: ${total} FAILED` : "qa-page-checks: OK");
process.exit(total ? 1 : 0);

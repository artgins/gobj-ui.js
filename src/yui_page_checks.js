/***********************************************************************
 *          yui_page_checks.js
 *
 *      What the eye sees and a unit test does not: checks for the tests
 *      of an app that drive its page in a real browser. `page` is a page
 *      of Playwright (or of Puppeteer). No app code imports this module.
 *
 *        yui_low_contrast()     the texts that do not read
 *        yui_low_border()       a frame that does not show
 *        yui_loud_buttons()     the buttons that shine, or whose icon
 *                               does not read
 *        yui_loud_tints()       the soft colors that shine
 *        yui_window_misfits()   what does not fit in a C_YUI_WINDOW
 *
 *      Each one returns a list of lines, one per fault, and [] when all
 *      is well. A selector that finds nothing is a fault: a check of
 *      nothing always passes. The checks of color measure the light and
 *      the dark theme, and put back the theme of before.
 *
 *      The ratio is the one of WCAG 2. The background of an element is
 *      that of its ancestors, one over the other, with their opacity; an
 *      image or a gradient behind it is not read.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/

/***************************************************************
 *  IN THE PAGE: measure `sel` in one theme. One function with no
 *  closure, because page.evaluate() sends its text.
 *  Returns {found, items: [{...}]}
 ***************************************************************/
function measure_in_page({what, sel, side, theme})
{
    const $html = document.documentElement;
    const before = $html.getAttribute("data-theme");
    /*  A color of Bulma changes with a transition: go to its end  */
    const settle = () => {
        void $html.offsetHeight;
        for(const animation of document.getAnimations()) {
            if(animation instanceof CSSTransition) {
                animation.finish();
            }
        }
    };

    const canvas = document.createElement("canvas").getContext("2d", {willReadFrequently: true});
    /*  A computed color, or null when it is not read. color-mix() gives
     *  `color(srgb r g b / a)`, from 0 to 1; the canvas reads the rest  */
    const parse = (text) => {
        const m = String(text).match(/^(rgba?|color)\((srgb )?([^)]+)\)$/);
        if(m && (m[1] !== "color" || m[2])) {
            const k = m[1] === "color" ? 255 : 1;
            const n = m[3].split(/[ ,/]+/).filter(Boolean).map((x) => x === "none" ? 0 : Number(x));
            if(n.length >= 3 && n.every(Number.isFinite)) {
                return {r: n[0] * k, g: n[1] * k, b: n[2] * k, a: n.length > 3 ? n[3] : 1};
            }
        }
        canvas.fillStyle = "#000";
        canvas.fillStyle = text;
        const one = canvas.fillStyle;
        canvas.fillStyle = "#fff";
        canvas.fillStyle = text;
        if(canvas.fillStyle !== one) {
            return null;                // it kept the color of before
        }
        canvas.clearRect(0, 0, 1, 1);
        canvas.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = canvas.getImageData(0, 0, 1, 1).data;
        return {r, g, b, a: a / 255};
    };
    const over = (top, under) => ({
        r: top.r * top.a + under.r * (1 - top.a),
        g: top.g * top.a + under.g * (1 - top.a),
        b: top.b * top.a + under.b * (1 - top.a),
        a: 1
    });
    const luminance = (c) => {
        const [r, g, b] = [c.r, c.g, c.b].map((v) => {
            v /= 255;
            return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const ratio_of = (a, b) => {
        const [x, y] = [luminance(a), luminance(b)];
        return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
    };
    /*  Throws the color that it does not read  */
    const read = (text) => {
        const c = parse(text);
        if(!c) {
            throw new Error(text);
        }
        return c;
    };
    const background_of = ($el) => {
        let layers = [];
        for(let $e = $el; $e; $e = $e.parentElement) {
            const c = read(getComputedStyle($e).backgroundColor);
            layers.push(c);
            if(c.a >= 1) {
                break;
            }
        }
        return layers.reduceRight((under, c) => over(c, under), {r: 255, g: 255, b: 255, a: 1});
    };
    const opacity_of = ($el) => {
        let opacity = 1;
        for(let $e = $el; $e; $e = $e.parentElement) {
            opacity *= Number(getComputedStyle($e).opacity);
        }
        return opacity;
    };
    const visible = ($el) => {
        const r = $el.getBoundingClientRect();
        return r.width >= 1 && r.height >= 1 && getComputedStyle($el).visibility !== "hidden" &&
            opacity_of($el) > 0;
    };
    const rgb = (c) => `rgb(${Math.round(c.r)},${Math.round(c.g)},${Math.round(c.b)})`;
    const name_of = ($el) => [$el.tagName.toLowerCase(), ...$el.classList].join(".").slice(0, 80);
    const round = (x) => Math.floor(x * 100) / 100;     // 4.499 is not 4.5

    const measure = {
        text: ($root) => [$root, ...$root.querySelectorAll("*")].map(($el) => {
            const text = Array.from($el.childNodes).filter((n) => n.nodeType === Node.TEXT_NODE)
                .map((n) => n.textContent.trim()).filter(Boolean).join(" ");
            /*  WCAG asks nothing of a disabled control  */
            if(!text || !visible($el) || $el.closest(":disabled, [disabled], [aria-disabled='true']")) {
                return null;
            }
            const style = getComputedStyle($el);
            const size = parseFloat(style.fontSize);
            const large = size >= 24 || (Number(style.fontWeight) >= 700 && size >= 18.66);
            const item = {name: name_of($el), text: text.slice(0, 40), limit: large ? 3 : 4.5};
            try {
                const bg = background_of($el);
                const ink = read(style.color);
                const fg = over({...ink, a: ink.a * opacity_of($el)}, bg);
                return {...item, ratio: round(ratio_of(fg, bg)), fg: rgb(fg), bg: rgb(bg)};
            } catch(e) {
                return {...item, unread: e.message};
            }
        }).filter(Boolean),

        border: ($el) => {
            const style = getComputedStyle($el);
            const item = {name: name_of($el)};
            if(style[`border${side}Style`] === "none" || !(parseFloat(style[`border${side}Width`]) > 0)) {
                return [{...item, ratio: 1, fg: "no border", bg: ""}];
            }
            try {
                const bg = background_of($el.parentElement);
                const fg = over(read(style[`border${side}Color`]), bg);
                return [{...item, ratio: round(ratio_of(fg, bg)), fg: rgb(fg), bg: rgb(bg)}];
            } catch(e) {
                return [{...item, unread: e.message}];
            }
        },

        button: ($el) => {
            const item = {name: name_of($el)};
            const $icon = $el.querySelector(".icon > i, i[class*='yi-']");
            try {
                const bg = background_of($el);
                return [{...item,
                    stands: round(ratio_of(bg, background_of($el.parentElement))),
                    icon:   $icon ? round(ratio_of(over(read(getComputedStyle($icon).color), bg), bg)) : null
                }];
            } catch(e) {
                return [{...item, unread: e.message}];
            }
        }
    }[what];

    try {
        $html.setAttribute("data-theme", theme);
        settle();
        const $found = Array.from(document.querySelectorAll(sel)).filter(visible);
        return {found: $found.length, items: $found.flatMap(measure)};
    } finally {
        if(before === null) {
            $html.removeAttribute("data-theme");
        } else {
            $html.setAttribute("data-theme", before);
        }
        settle();
    }
}

/***************************************************************
 *  Measure `sel` in the light and in the dark theme. fault_of(item)
 *  gives the text of the fault of an element, or "".
 ***************************************************************/
async function check_themes(page, args, fault_of, least = 1)
{
    let faults = [];
    for(const theme of ["light", "dark"]) {
        const {found, items} = await page.evaluate(measure_in_page, {...args, theme});
        if(found < least) {
            faults.push(`${theme}: ${found} of ${args.sel} on the page, not ${least}`);
        }
        for(const item of items) {
            const fault = item.unread ? `a color that is not read, ${item.unread}` : fault_of(item);
            if(fault) {
                faults.push(`${theme}: ${item.name}${item.text ? ` "${item.text}"` : ""}: ${fault}`);
            }
        }
    }
    return faults;
}

/***************************************************************
 *  The texts of `sel` under the contrast of WCAG 2: 4.5, or 3 for a
 *  large text (24px, or 18.66px in bold)
 ***************************************************************/
function yui_low_contrast(page, sel)
{
    return check_themes(page, {what: "text", sel}, (item) => item.ratio < item.limit ?
        `${item.ratio} < ${item.limit} (${item.fg} on ${item.bg})` : "");
}

/***************************************************************
 *  The frame of `sel` under 3 (WCAG 2, 1.4.11, a part of the
 *  interface). `side`: "Top", "Right", "Bottom" or "Left".
 ***************************************************************/
function yui_low_border(page, sel, side = "Top")
{
    return check_themes(page, {what: "border", sel, side}, (item) => item.ratio < 3 ?
        `${item.ratio} < 3 (${item.fg}${item.bg ? ` on ${item.bg}` : ""})` : "");
}

/***************************************************************
 *  The buttons of `sel` that stand out from what they sit on more than
 *  `most`, or whose icon is under 3
 ***************************************************************/
function yui_loud_buttons(page, sel, most = 1.5)
{
    return check_themes(page, {what: "button", sel}, (item) => [
        item.stands > most ? `stands out ${item.stands} > ${most}` : "",
        item.icon !== null && item.icon < 3 ? `icon ${item.icon} < 3` : ""
    ].filter(Boolean).join(", "));
}

/***************************************************************
 *  The soft colors (`is-light`) of `sel` that stand out from what they
 *  sit on more than 2. There must be `least` of them.
 ***************************************************************/
function yui_loud_tints(page, sel, least = 1)
{
    return check_themes(page, {what: "button", sel}, (item) => item.stands > 2 ?
        `stands out ${item.stands} > 2` : "", least);
}

/***************************************************************
 *  IN THE PAGE: what does not fit in the window `sel`, at its size or
 *  at 520 x 400 (`small`). One function with no closure.
 ***************************************************************/
async function misfits_in_page({sel, small})
{
    const $window = document.querySelector(sel);
    if(!$window || !$window.classList.contains("C_YUI_WINDOW")) {
        return ["it is not a C_YUI_WINDOW of the page"];
    }
    const before = {width: $window.style.width, height: $window.style.height};
    /*  The observers of a size (a table's) answer in the next frames  */
    const frames = async () => {
        for(let i = 0; i < 4; i++) {
            await new Promise((done) => requestAnimationFrame(done));
        }
    };
    if(small) {
        $window.style.width = "520px";
        $window.style.height = "400px";
    }
    await frames();

    const faults = [];
    const $body = $window.querySelector(".WINDOW_BODY");
    const frame = $window.getBoundingClientRect();
    const bottom = $body.getBoundingClientRect().bottom;
    const scrolls = $body.scrollHeight > $body.clientHeight + 1;
    const parts = [".WINDOW_HEADER", ".WINDOW_CLOSE"];
    if(!$window.classList.contains("is-mobile-sheet")) {
        parts.push(".WINDOW_RESIZE", ".WINDOW_MAX");    // a sheet has one size
    }
    for(const part of parts) {
        const $part = $window.querySelector(part);
        if(!$part || $part.getClientRects().length === 0) {
            faults.push(`no ${part}`);
        }
    }
    if(!small && (frame.left < -0.5 || frame.top < -0.5 ||
            frame.right > window.innerWidth + 0.5 || frame.bottom > window.innerHeight + 0.5)) {
        faults.push("out of the screen");
    }
    if($body.scrollWidth > $body.clientWidth + 1) {
        faults.push(`the content is wider, ${$body.scrollWidth} > ${$body.clientWidth} px`);
    }
    for(const $fill of $body.querySelectorAll(".yui-window-fill")) {
        const $end = $fill.querySelector(".tabulator-footer") || $fill;
        const under = Math.round($end.getBoundingClientRect().bottom - bottom);
        if(scrolls && !small) {
            faults.push("the window scrolls, and not the element that fills it");
        } else if(!scrolls && under > 0) {
            faults.push(`the element that fills it ends ${under} px under the window`);
        }
    }

    $window.style.width = before.width;
    $window.style.height = before.height;
    await frames();
    return faults;
}

/***************************************************************
 *  What does not fit in the window `sel` (a C_YUI_WINDOW), as it is and
 *  at 520 x 400 px
 ***************************************************************/
async function yui_window_misfits(page, sel)
{
    let faults = [];
    for(const small of [false, true]) {
        faults = faults.concat((await page.evaluate(misfits_in_page, {sel, small}))
            .map((fault) => `${sel}${small ? " at 520 x 400" : ""}: ${fault}`));
    }
    return faults;
}

export {
    yui_low_contrast,
    yui_low_border,
    yui_loud_buttons,
    yui_loud_tints,
    yui_window_misfits,
};

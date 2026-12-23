/***********************************************************************
 *          yui_help.js
 *
 *      The help of a view: an (i) button next to its title, and the
 *      text in a popover. The text is not on the page at all times.
 *
 *      The popover is the browser's own (the `popover` attribute, and
 *      `popovertarget` on the button). The browser opens it, closes it
 *      with Escape and with a press outside, and draws it over
 *      everything. This module only places it when it opens. That is
 *      drawing, with no state of the view, so no event goes to the FSM.
 *
 *      The listeners travel in the spec, so there is nothing to wire
 *      after createElement2(), nor after the box is built again.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {log_error} from "@yuneta/gobj-js";
import {t} from "i18next";
import {yui_toolbar_icon} from "./yui_toolbar_icon.js";
import "./yui_help.css";


const HELP_GAP = 6;     // px between the button and the popover
const HELP_EDGE = 8;    // px between the popover and the edge of the screen


/***************************************************************
 *  Where the popover goes: under its button when it fits there,
 *  else above it, else as low as it fits. Across, from the left
 *  edge of its button, always inside the screen.
 *
 *      button  {left, top, bottom}  size  {width, height}
 *      screen  {width, height}
 ***************************************************************/
function yui_help_position(button, size, screen)
{
    const below = screen.height - button.bottom - HELP_GAP - HELP_EDGE;
    const above = button.top - HELP_GAP - HELP_EDGE;
    let top;
    if(size.height <= below) {
        top = button.bottom + HELP_GAP;
    } else if(size.height <= above) {
        top = button.top - HELP_GAP - size.height;
    } else {
        top = Math.max(HELP_EDGE, screen.height - size.height - HELP_EDGE);
    }
    const left = Math.max(
        HELP_EDGE,
        Math.min(button.left, screen.width - size.width - HELP_EDGE)
    );
    return {top: Math.round(top), left: Math.round(left)};
}

function place_popover($pop)
{
    const $button = document.querySelector(`[popovertarget="${CSS.escape($pop.id)}"]`);
    if(!$button) {
        log_error(`yui_help: no button opens the popover '${$pop.id}'`);
        return;
    }
    const pos = yui_help_position(
        $button.getBoundingClientRect(),
        {width: $pop.offsetWidth, height: $pop.offsetHeight},
        {width: window.innerWidth, height: window.innerHeight}
    );
    $pop.style.top = `${pos.top}px`;
    $pop.style.left = `${pos.left}px`;
}

/***************************************************************
 *  `beforetoggle` comes before the popover has a size, and `toggle`
 *  can come after a frame is painted: it is kept out of sight in
 *  between, or it would be seen in a corner first.
 ***************************************************************/
function on_before_toggle(ev)
{
    if(ev.newState === "open") {
        ev.currentTarget.style.visibility = "hidden";
    }
}

function on_toggle(ev)
{
    const $pop = ev.currentTarget;
    if(ev.newState !== "open") {
        return;
    }
    place_popover($pop);
    $pop.style.visibility = "";

    /*  A phone that turns, a window that changes its size  */
    const on_resize = function() {
        if(!$pop.isConnected || !$pop.matches(":popover-open")) {
            window.removeEventListener("resize", on_resize);
            return;
        }
        place_popover($pop);
    };
    window.addEventListener("resize", on_resize);
    $pop.addEventListener("toggle", function() {
        window.removeEventListener("resize", on_resize);
    }, {once: true});
}

/***************************************************************
 *  The listeners that place a popover by the button that opens it
 *  (its `popovertarget`), for a popover that is not a help: the 4th
 *  slot of its createElement2 spec. It wears `yui-help-popover`.
 *
 *      ["div", {id: "realms", popover: "auto",
 *               class: "NODE_REALMS yui-help-popover"}, chips,
 *          yui_popover_events()]
 ***************************************************************/
function yui_popover_events()
{
    return {beforetoggle: on_before_toggle, toggle: on_toggle};
}

/***************************************************************
 *  The createElement2 spec of the help: the (i) and its popover.
 *
 *      cls         the logical name: `${cls}_BUTTON`, `${cls}_TEXT`
 *      id          the id of the popover, unique in the page
 *      texts       the i18n key of the text, or a list, a paragraph
 *                  each: a key, or {key, cls, tag, tag_key}. `cls` is
 *                  the logical name of the paragraph. `tag` (classes
 *                  of a Bulma tag) makes it a line of a legend: a
 *                  sample tag that says `tag_key`, then the text
 *      title_key   the i18n key of the name of the button, by default
 *                  "how this view works"
 ***************************************************************/
function yui_help_spec(cls, id, texts, title_key)
{
    const title = title_key || "how this view works";
    const paragraphs = Array.isArray(texts)
        ? texts.map((it) => (typeof it === "string")
            ? ["p", {i18n: it}, t(it)]
            : ["p", {class: `${it.cls || ""}${it.tag !== undefined ? " yui-help-legend" : ""}`.trim()}, [
                it.tag !== undefined
                    ? ["span", {class: `tag ${it.tag}`.trim(), i18n: it.tag_key}, t(it.tag_key)]
                    : null,
                ["span", {i18n: it.key}, t(it.key)]
            ]])
        : [["p", {i18n: texts}, t(texts)]];

    return ["span", {class: `${cls} yui-help`}, [
        ["button", {
            class: `${cls}_BUTTON yui-help-button button is-ghost`,
            type: "button",
            popovertarget: id,
            title: t(title),
            "data-i18n-title": title,
            "aria-label": t(title),
            "data-i18n-aria-label": title
        }, [
            ["span", {class: "icon"}, [yui_toolbar_icon("yi-circle-info")]]
        ]],
        ["div", {
            id: id,
            popover: "auto",
            role: "note",
            class: `${cls}_TEXT yui-help-popover`
        }, paragraphs, yui_popover_events()]
    ]];
}

export {yui_help_spec, yui_help_position, yui_popover_events};

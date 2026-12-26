/***********************************************************************
 *          c_yui_nav.js
 *
 *      C_YUI_NAV — Renders a menu (list of items) in one zone, using one
 *      of the supported layouts.  Driven by C_YUI_SHELL; one instance per
 *      (menu, zone) pair.
 *
 *      Layouts:
 *          "vertical"   — Bulma .menu (left/right side nav)
 *          "icon-bar"   — horizontal bar of icon+label (bottom/top on mobile)
 *          "tabs"       — Bulma .tabs (secondary nav)
 *          "drawer"     — off-canvas vertical (toggled by hamburger)
 *          "submenu"    — Bulma .menu nested under a heading
 *          "accordion"  — Bulma .menu list with collapsible group
 *          "cards"      — grid of tappable cards (section-index landing;
 *                         mounted as a stage view by C_YUI_SHELL when a
 *                         primary item declares submenu.index)
 *          "breadcrumb" — the PATH as one line ("Cards › Energy › South
 *                         building › Meter 3"), each crumb a link to that
 *                         level.  Unlike every other layout its items
 *                         are not a node's children but the trail down
 *                         to where the user is: the second way to show
 *                         depth, for when stacking one strip per level
 *                         costs more vertical room than it is worth.
 *          "backbar"    — single "← <section>" link back to the section
 *                         index; the mobile replacement of the tab strip
 *                         for submenu.index sections (the shell collapses
 *                         the secondary zone while the index is on stage)
 *
 *      The `show_on` attr (same expressions as the shell's zone
 *      `show_on`) applies breakpoint visibility classes to the nav
 *      container; build_ui re-applies them on every rebuild.
 *
 *      Each item supports:
 *          id, name, icon (CSS class or svg id), route, disabled
 *          badge      — a count, or a short text, carried by the item:
 *                       the toolbar badge's rules, helper and live
 *                       region (yui_badge.js) -- 0 / "" / null show
 *                       none, over 99 reads "99+".  It sits on the
 *                       corner of the icon where the item is an icon
 *                       over its label (icon-bar, cards, a stacked
 *                       item) or an icon alone, and after the label
 *                       where the item reads as a line (vertical,
 *                       drawer, submenu, tabs, an accordion head).
 *                       The field only seeds the paint: a count is a
 *                       RUNTIME fact, set by
 *                       yui_shell_set_nav_item_badge(shell, id, value,
 *                       tone), which reaches every nav drawing the id.
 *                       Not drawn by "breadcrumb", deliberately: a
 *                       crumb names a step of the way in, and the
 *                       count belongs to the menu entry that leads
 *                       there -- a trail with counts on it reads as a
 *                       list of destinations, which is what a
 *                       breadcrumb is not.  ("backbar" has no items.)
 *          badge_tone — "danger" (the default look), "warning",
 *                       "info", "success", "primary" or "link":
 *                       Bulma's is-<tone> on the badge.  An unknown
 *                       one is logged and drawn with the default look.
 *          class    — extra CSS class(es) on the item (tabs layout), e.g.
 *                     a per-item state colour like "yui-nav-disconnected"
 *          closable — render a trailing ✕ that emits EV_NAV_ITEM_CLOSE
 *                     instead of navigating (tabs layout)
 *
 *      Items can be replaced at runtime by sending EV_SET_ITEMS
 *      {items:[...]} to the nav; the DOM is rebuilt in place and the
 *      active highlight restored.  The app_config path is simply the
 *      first, startup caller of the same mechanism.
 *
 *      One item's badge is set at runtime by sending EV_SET_ITEM_BADGE
 *      {item_id, badge, badge_tone}: painted in place, no rebuild, and
 *      KEPT in the `badges` attr, which wins over the item's own fields
 *      in every later rebuild.  The shell sends it to all its navs
 *      (yui_shell_set_nav_item_badge) and hands `badges` to every nav
 *      it creates.
 *
 *      In addition to navigable items, secondary navs accept two
 *      decorative item kinds for in-place visual grouping:
 *
 *          { "type": "header",  "name": "<group label>" }
 *          { "type": "divider" }
 *
 *      Headers render as a small-caps section label; dividers as a thin
 *      separator line.  Both are non-clickable and skipped by routing
 *      and click handling.  Layouts that have no room for them
 *      (`tabs`, `icon-bar`) silently drop these entries.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
/* global document */

import {
    SDATA, SDATA_END, data_type_t, event_flag_t,
    gclass_create, log_error, log_warning,
    gobj_subscribe_event,
    gobj_parent,
    gobj_read_attr, gobj_read_pointer_attr, gobj_write_attr,
    gobj_publish_event,
    gobj_short_name,
    createElement2, empty_string, is_array, is_object, is_string,
} from "@yuneta/gobj-js";

import {t} from "i18next";

import { cards_grid_descriptor } from "./nav_cards_helpers.js";
import {
    BULMA_BP_ORDER,
    breakpoints_from_expr,
    bulma_hidden_class,
} from "./shell_show_on.js";
import {text_node} from "./yui_text.js";
import {css_string} from "./yui_selector.js";
import {badge_node, badge_tone, paint_badge, name_control_with_badge} from "./yui_badge.js";
import {yui_toolbar_icon} from "./yui_toolbar_icon.js";
import {same_nav_back} from "./nav_back.js";

/***************************************************************
 *              Constants
 ***************************************************************/
const GCLASS_NAME = "C_YUI_NAV";

const SUPPORTED_LAYOUTS = [
    "vertical", "icon-bar", "tabs", "drawer", "submenu", "accordion", "cards",
    "backbar", "breadcrumb"
];

/*  Decorative items have no `route` and never participate in
 *  navigation; the shell's route indexer already skips items
 *  without a route, so this only affects the rendering side. */
function is_decorative(it)
{
    return !!(it && (it.type === "header" || it.type === "divider"));
}

/***************************************************************
 *              Attrs
 ***************************************************************/
const attrs_table = [
SDATA(data_type_t.DTP_POINTER,  "subscriber",    0,  null,         "Subscriber of output events"),

SDATA(data_type_t.DTP_STRING,   "menu_id",       0,  "",           "Id of the menu this nav renders"),
SDATA(data_type_t.DTP_STRING,   "nav_label",     0,  "",           "i18n key of the label for aria/heading; falls back to 'navigation'"),
SDATA(data_type_t.DTP_JSON,     "menu_items",    0,  null,         "Array of menu items to render"),
SDATA(data_type_t.DTP_STRING,   "zone",          0,  "",           "Zone id where this nav lives"),
SDATA(data_type_t.DTP_STRING,   "layout",        0,  "vertical",   "vertical|icon-bar|tabs|drawer|submenu|accordion"),
SDATA(data_type_t.DTP_STRING,   "icon_pos",      0,  "left",       "left|right|top|bottom"),
SDATA(data_type_t.DTP_BOOLEAN,  "show_label",    0,  true,         "Show item label next to/under the icon"),
SDATA(data_type_t.DTP_STRING,   "level",         0,  "primary",    "primary|secondary"),
SDATA(data_type_t.DTP_STRING,   "show_on",       0,  "",           "Breakpoint visibility expr (shell show_on syntax); empty = always"),
SDATA(data_type_t.DTP_STRING,   "back_route",    0,  "",           "backbar layout: route of the section index the ← returns to"),
SDATA(data_type_t.DTP_JSON,     "back",          0,  null,         "backbar layout: the way back a navigation declared, {route, label, text}: while it is set, the ← goes there and not to back_route"),
SDATA(data_type_t.DTP_DICT,     "badges",        0,  "{}",         "Item id -> {badge, badge_tone} set at runtime (EV_SET_ITEM_BADGE); wins over the item's own fields"),

SDATA(data_type_t.DTP_POINTER,  "shell",         0,  null,         "C_YUI_SHELL gobj (for navigation calls)"),
SDATA(data_type_t.DTP_POINTER,  "$container",    0,  null,         "Root HTMLElement of this nav"),
SDATA(data_type_t.DTP_STRING,   "active_route",  0,  "",           "Currently active route"),
SDATA_END()
];

/*  Monotonic id generator for ARIA pairs (aria-controls etc.). */
let __nav_aria_seq__ = 0;

let PRIVATE_DATA = {
    click_handler: null,
    key_handler:   null
};
let __gclass__ = null;




                    /******************************
                     *      Framework Methods
                     ******************************/




/***************************************************************
 *          Framework Method: Create
 ***************************************************************/
function mt_create(gobj)
{
    /*
     *  CHILD subscription model
     */
    let subscriber = gobj_read_pointer_attr(gobj, "subscriber");
    if(!subscriber) {
        subscriber = gobj_parent(gobj);
    }
    gobj_subscribe_event(gobj, null, {}, subscriber);

    build_ui(gobj);
}

/***************************************************************
 *          Framework Method: Start
 ***************************************************************/
function mt_start(gobj)
{
    let shell = gobj_read_attr(gobj, "shell");
    if(shell) {
        /*  Listen to route changes from the shell so we can highlight
         *  the active item. */
        try {
            gobj_subscribe_event(shell, "EV_ROUTE_CHANGED", {}, gobj);
        } catch(e) {
            log_warning(`C_YUI_NAV: subscribe to EV_ROUTE_CHANGED failed: ${e}`);
        }
    }
}

/***************************************************************
 *          Framework Method: Stop
 ***************************************************************/
function mt_stop(gobj)
{
}

/***************************************************************
 *          Framework Method: Destroy
 ***************************************************************/
function mt_destroy(gobj)
{
    let $c = gobj_read_attr(gobj, "$container");
    let priv = gobj.priv;
    if($c && priv && priv.click_handler) {
        $c.removeEventListener("click", priv.click_handler);
    }
    if($c && priv && priv.key_handler) {
        $c.removeEventListener("keydown", priv.key_handler);
    }
    if($c && $c.parentNode) {
        $c.parentNode.removeChild($c);
    }
    gobj_write_attr(gobj, "$container", null);
}




                    /***************************
                     *      Local Methods
                     ***************************/




/************************************************************
 *  Build the UI: dispatch to one of the six layout renderers
 ************************************************************/
function build_ui(gobj)
{
    let layout = gobj_read_attr(gobj, "layout") || "vertical";
    if(SUPPORTED_LAYOUTS.indexOf(layout) < 0) {
        log_error(`C_YUI_NAV: unsupported layout '${layout}', falling back to vertical`);
        layout = "vertical";
    }

    let items = gobj_read_attr(gobj, "menu_items") || [];
    let zone = gobj_read_attr(gobj, "zone") || "";
    let menu_id = gobj_read_attr(gobj, "menu_id") || "nav";
    let $container;

    /*  The items are the app's nav declaration: the keys of their names
     *  are read there (app_config.json), not here.  */
    switch(layout) {
        case "vertical":   $container = render_vertical(gobj, /* i18n: data */ items); break;
        case "icon-bar":   $container = render_icon_bar(gobj, /* i18n: data */ items); break;
        case "tabs":       $container = render_tabs(gobj, /* i18n: data */ items);     break;
        case "drawer":     $container = render_drawer(gobj, /* i18n: data */ items);   break;
        case "submenu":    $container = render_submenu(gobj, /* i18n: data */ items);  break;
        case "accordion":  $container = render_accordion(gobj, /* i18n: data */ items); break;
        case "cards":      $container = render_cards(gobj, /* i18n: data */ items);    break;
        case "backbar":    $container = render_backbar(gobj);                          break;
        case "breadcrumb": $container = render_breadcrumb(gobj, /* i18n: data */ items); break;
        default:           $container = render_vertical(gobj, /* i18n: data */ items);
    }
    $container.setAttribute("data-nav-zone", zone);
    $container.setAttribute("data-nav-layout", layout);
    $container.classList.add("C_YUI_NAV", "yui-nav", `yui-nav-${layout}`);

    /*  Breakpoint visibility (same expressions as the shell's zone
     *  show_on).  Applied here, attr-driven, so a rebuild via
     *  EV_SET_ITEMS re-applies it — the shell sets it only once at
     *  creation time. */
    let show_on = gobj_read_attr(gobj, "show_on") || "";
    if(!empty_string(show_on) && show_on !== "*") {
        let visible = breakpoints_from_expr(show_on);
        for(let bp of BULMA_BP_ORDER) {
            if(!visible[bp]) {
                $container.classList.add(bulma_hidden_class(bp));
            }
        }
        $container.setAttribute("data-show-on", show_on);
    }

    /*  Accessibility: every nav root is a landmark.  For the drawer we
     *  tag the wrapper as role=dialog and the panel as role=navigation. */
    if(layout !== "drawer") {
        $container.setAttribute("role", "navigation");
        if(!$container.hasAttribute("aria-label")) {
            /*  A key, translated by the shell's translator: the bare
             *  menu_id read out "secondary.main.system".  */
            const label = gobj_read_attr(gobj, "nav_label") || "navigation";
            $container.setAttribute("aria-label", t(label));
            $container.setAttribute("data-i18n-aria-label", label);
        }
    }

    wire_clicks(gobj, $container);

    gobj_write_attr(gobj, "$container", $container);

    /*  A nav can be CREATED already knowing which item is active (a
     *  C_YUI_NODE builds its chrome for the child it is about to show).
     *  Applying the highlight only on rebuild lost it for every such
     *  nav — the shell never noticed because it always follows creation
     *  with an EV_ROUTE_CHANGED. */
    apply_active_route(gobj);
}

/************************************************************
 *  Rebuild the nav DOM in place from the current menu_items.
 *  Used by EV_SET_ITEMS so a nav's tabs can be changed at runtime
 *  (the app_config path is just the first, startup caller).
 ************************************************************/
function rebuild(gobj)
{
    let $old = gobj_read_attr(gobj, "$container");
    let priv = gobj.priv;
    let parent = $old ? $old.parentNode : null;
    let next = $old ? $old.nextSibling : null;
    let was_hidden = !!($old && $old.classList.contains("is-hidden"));

    /*  Drop the old delegated click listener before discarding the node. */
    if($old && priv.click_handler) {
        $old.removeEventListener("click", priv.click_handler);
    }
    if($old && priv.key_handler) {
        $old.removeEventListener("keydown", priv.key_handler);
    }

    build_ui(gobj);   /*  writes a fresh $container + wires new clicks  */

    let $new = gobj_read_attr(gobj, "$container");
    if($new && was_hidden) {
        $new.classList.add("is-hidden");
    }
    if(parent && $new) {
        parent.insertBefore($new, next);
    }
    if($old && $old.parentNode) {
        $old.parentNode.removeChild($old);
    }
}

/************************************************************
 *  Re-apply the active-route highlight after a rebuild (the
 *  shell only pushes EV_ROUTE_CHANGED on navigation, not on a
 *  self-triggered items change).
 ************************************************************/
function apply_active_route(gobj)
{
    let $c = gobj_read_attr(gobj, "$container");
    let route = gobj_read_attr(gobj, "active_route") || "";
    if(!$c || empty_string(route)) {
        return;
    }
    let $a = $c.querySelector(`a[data-route="${css_string(route)}"]`);
    if($a) {
        let $li = $a.closest("li");
        if($li) {
            $li.classList.add("is-active");
        }
        $a.classList.add("is-active");
    }
}

/************************************************************
 *  Layouts
 *
 *  IMPORTANT 1: createElement2 destructures node descriptors as
 *  [tag, attrs, content, events] positionally, so multiple
 *  children MUST be wrapped in a single array (otherwise the
 *  third sibling would be interpreted as an event-listener map
 *  and addEventListener would crash).  In short:
 *
 *      OK:    ["ul", {}, [li1, li2, li3]]
 *      WRONG: ["ul", {}, li1, li2, li3]
 *
 *  IMPORTANT 2: every translatable text node carries an `i18n`
 *  attribute with its canonical (English) key.  createElement2
 *  maps it to `data-i18n` on the rendered element.  The host app
 *  changes language by calling `refresh_language(element, t)`
 *  from `@yuneta/gobj-js`, which walks all `[data-i18n]` and
 *  re-translates the first text node with `t(key)`.  See the
 *  legacy `change_language()` in `c_yui_main.js` for the
 *  canonical pattern.
 ************************************************************/
function render_vertical(gobj, items)
{
    let show_label = gobj_read_attr(gobj, "show_label");
    let icon_pos = gobj_read_attr(gobj, "icon_pos");

    let lis = [];
    for(let it of items) {
        lis.push(item_li(gobj, it, { icon_pos, show_label, stacked: false }));
    }
    return createElement2(
        ["aside", {class: "menu p-3"},
            ["ul", {class: "menu-list"}, lis]
        ]
    );
}

function render_icon_bar(gobj, items)
{
    let show_label = gobj_read_attr(gobj, "show_label");
    let icon_pos = gobj_read_attr(gobj, "icon_pos");   /* typically "top" */

    let bar_items = [];
    for(let it of items) {
        if(is_decorative(it)) {
            continue;   /*  headers/dividers don't fit a horizontal icon bar  */
        }
        bar_items.push(item_iconbar(gobj, it, { icon_pos, show_label }));
    }
    return createElement2(
        ["div", {class: "yui-nav-iconbar level is-mobile"}, bar_items]
    );
}

function render_tabs(gobj, items)
{
    let show_label = gobj_read_attr(gobj, "show_label");

    let lis = [];
    for(let it of items) {
        if(is_decorative(it)) {
            continue;   /*  tab strips have no room for section labels  */
        }
        let children = [];
        let has_label = show_label && !empty_string(it.name);
        /*  An icon-only tab carries its badge on the icon; a labelled
         *  one after the label, before the ✕.  */
        let pinned = !empty_string(it.icon) && !has_label;
        let badge_el = item_badge_node(gobj, it, pinned);
        if(!empty_string(it.icon)) {
            children.push(icon_span(it.icon, "icon", pinned ? badge_el : null, true));
        }
        if(has_label) {
            children.push(["span", {i18n: it.name}, text_node(it.name)]);
        }
        if(!pinned) {
            children.push(badge_el);
        }
        /*  Optional close affordance: a trailing ✕ that emits
         *  EV_NAV_ITEM_CLOSE instead of navigating (caught first in
         *  wire_clicks by its data-close-item marker). */
        if(it.closable) {
            children.push(["span", {class: "icon is-small yui-nav-close ml-2",
                    "data-close-item": it.id, role: "button", tabindex: "0",
                    "aria-label": t("close"), "data-i18n-aria-label": "close",
                    title: t("close"), "data-i18n-title": "close"},
                ["i", {class: "yi-xmark", "aria-hidden":"true"}]]);
        }
        /*  A tab with show_label:false is a bare icon: the label is
         *  its only name (same contract as item_li).  */
        let name_key = it.name || it.aria_label || it.id || "";
        let a_attrs = {
            href: it.route ? "#" + it.route : "#",
            "data-item-id": it.id,
            "data-route":   it.route || "",
            "aria-label":   name_key
        };
        if(name_key) {
            a_attrs["data-i18n-aria-label"] = name_key;
        }
        let tip = it.tooltip || it.aria_label || name_key;
        if(tip) {
            a_attrs.title = tip;
            a_attrs["data-i18n-title"] = tip;
        }
        /*  The count is part of its name (yui_badge.js)  */
        name_control_with_badge(a_attrs, badge_el);
        /*  Per-item state class (e.g. a "disconnected" colour) rides on
         *  the <li>, alongside Bulma's own is-active. */
        let li_class = empty_string(it.class) ? "" : String(it.class);
        lis.push(
            ["li", {class: li_class, "data-item-id": it.id, "data-route": it.route || ""},
                ["a", a_attrs, children]
            ]
        );
    }
    return createElement2(
        ["div", {class: "tabs is-boxed"},
            ["ul", {}, lis]
        ]
    );
}

function render_cards(gobj, items)
{
    let show_label = gobj_read_attr(gobj, "show_label");
    return createElement2(cards_grid_descriptor(items, show_label,
        (it, pinned) => item_badge_node(gobj, it, pinned)));
}

/************************************************************
 *  "backbar": a single "← <section>" link back to the section
 *  index route.  Static DOM — the active child view names itself
 *  in its own content, so the bar only carries the way back plus
 *  section context.  While the index itself is on stage the shell
 *  collapses the whole secondary zone (tabs and cards never
 *  coexist), so the bar needs no self-hiding logic.
 ************************************************************/
/************************************************************
 *  breadcrumb: the trail to here, one line.
 *
 *  Bulma's own markup (nav.breadcrumb > ul > li, separators drawn by
 *  CSS), with the SAME data-route/data-item-id contract as every
 *  other layout — so the delegated click handler and the active
 *  highlight work unchanged, and the last crumb marks itself through
 *  `active_route` like a tab does.
 *
 *  No badge, deliberately: a crumb names a step of the way in, and a
 *  count belongs to the menu entry that leads there.
 ************************************************************/
function render_breadcrumb(gobj, items)
{
    let show_label = gobj_read_attr(gobj, "show_label");
    let lis = [];

    for(let it of (items || [])) {
        if(is_decorative(it)) {
            continue;
        }
        let children = [];
        if(it.icon) {
            children.push(["span", {class: "icon is-small"},
                ["i", {class: it.icon, "aria-hidden": "true"}]]);
        }
        if(show_label !== false) {
            let label = it.name || it.id || "";
            children.push(["span", {class: "yui-nav-label", i18n: label}, text_node(label)]);
        }
        /*  Named and titled like every other item of the nav: up to
         *  7.26.34 a crumb had no title, and no name when it had no
         *  `name` (an icon crumb read as nothing), and from 7.26.35 to
         *  7.26.41 it was named by its raw id, with no key: the id is
         *  its key, as in item_li.  */
        let name_key = it.name || it.aria_label || it.id || "";
        let a_attrs = {
            class: "yui-nav-item yui-nav-crumb",
            href: it.route ? "#" + it.route : "#",
            "data-item-id": it.id,
            "data-route": it.route || "",
            "data-disabled": it.disabled ? "1" : "0",
            "aria-label": name_key
        };
        if(name_key) {
            a_attrs["data-i18n-aria-label"] = name_key;
        }
        let tip = it.tooltip || it.aria_label || name_key;
        if(tip) {
            a_attrs.title = tip;
            a_attrs["data-i18n-title"] = tip;
        }
        lis.push(["li", {}, [["a", a_attrs, children]]]);
    }

    return createElement2(
        ["nav", {class: "breadcrumb is-small", "aria-label": t("breadcrumbs"), "data-i18n-aria-label": "breadcrumbs"},
            [["ul", {}, lis]]]
    );
}

/************************************************************
 *  The "←": up to `back_route`, named by `nav_label`; or the way
 *  back that a navigation declared (`back`), named by its label (a
 *  key) or its text (data, drawn as it is).
 ************************************************************/
function render_backbar(gobj)
{
    let back = gobj_read_attr(gobj, "back");
    let back_route = (back ? back.route : gobj_read_attr(gobj, "back_route")) || "";
    let label = (back ? back.label : gobj_read_attr(gobj, "nav_label")) || "";
    let text = (back && back.text) || "";

    if(back && !label && !text) {
        label = "back";
    }

    let a_attrs = {
        class: "yui-nav-item yui-nav-back",
        href: back_route ? "#" + back_route : "#",
        "data-item-id": "__index__",
        "data-route": back_route
    };
    let label_attrs = {class: "yui-nav-label"};
    if(text) {
        a_attrs.title = text;
        a_attrs["aria-label"] = text;
    } else {
        /*  Named by the label when the nav has one, else by "back" -- through
         *  t() and with its key, or it reads the raw key in every language.  */
        const name_key = label || "back";
        a_attrs.title = t(name_key);
        a_attrs["data-i18n-title"] = name_key;
        a_attrs["aria-label"] = t(name_key);
        a_attrs["data-i18n-aria-label"] = name_key;
        if(label) {
            label_attrs.i18n = label;
        }
    }
    return createElement2(
        ["div", {},
            ["a", a_attrs, [
                icon_span("yi-arrow-left", "icon", null, true),
                /*  Translated here too: a backbar of the shell is drawn
                 *  again by a route (set_back), with nobody after it to
                 *  translate what it drew.  */
                ["span", label_attrs, text_node(text || (label ? t(label) : ""))]
            ]]
        ]
    );
}

/************************************************************
 *  The route the shell shows declares another way back, or none:
 *  the backbar is drawn again when it changes.
 ************************************************************/
function set_back(gobj, back)
{
    if(same_nav_back(gobj_read_attr(gobj, "back"), back)) {
        return;
    }
    gobj_write_attr(gobj, "back", back);
    rebuild(gobj);
}

function render_drawer(gobj, items)
{
    /*  Off-canvas drawer: initially hidden; toggled via .is-active on the
     *  outer wrapper.  Open/close is driven from the toolbar or from the
     *  public yui_shell_{open,close,toggle}_drawer() helpers.
     */
    let wrap = document.createElement("div");
    wrap.className = "yui-drawer";
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    const nav_label = gobj_read_attr(gobj, "nav_label") || "navigation";
    wrap.setAttribute("aria-label", t(nav_label));
    wrap.setAttribute("data-i18n-aria-label", nav_label);

    let back = document.createElement("div");
    back.className = "yui-drawer-backdrop";
    back.setAttribute("data-close-drawer", "1");
    back.setAttribute("aria-hidden", "true");

    let panel = document.createElement("div");
    panel.className = "yui-drawer-panel";
    panel.setAttribute("role", "navigation");
    panel.setAttribute("aria-label", t(nav_label));
    panel.setAttribute("data-i18n-aria-label", nav_label);
    panel.appendChild(render_vertical(gobj, items));

    wrap.appendChild(back);
    wrap.appendChild(panel);
    return wrap;
}

function render_submenu(gobj, items)
{
    let show_label = gobj_read_attr(gobj, "show_label");
    let icon_pos = gobj_read_attr(gobj, "icon_pos");
    let menu_id = gobj_read_attr(gobj, "menu_id") || "";
    let nav_label = gobj_read_attr(gobj, "nav_label") || menu_id;

    let lis = [];
    for(let it of items) {
        lis.push(item_li(gobj, it, { icon_pos, show_label, stacked: false, compact: true }));
    }
    let heading_text = nav_label || "—";
    let heading_attrs = nav_label
        ? { class: "menu-label", i18n: nav_label }
        : { class: "menu-label" };
    return createElement2(
        ["aside", {class: "menu p-2"},
            [
                ["p", heading_attrs, text_node(heading_text)],
                ["ul", {class: "menu-list"}, lis]
            ]
        ]
    );
}

function render_accordion(gobj, items)
{
    /*  A flat accordion: each top item becomes a heading with a
     *  collapsible child list.  Useful when reusing this renderer for
     *  deeply nested menus — first-level items here are accordion sections.
     */
    let show_label = gobj_read_attr(gobj, "show_label");
    let icon_pos = gobj_read_attr(gobj, "icon_pos");

    let $container = createElement2(["aside", {class: "menu yui-nav-accordion p-2"}]);
    for(let it of items) {
        if(is_decorative(it)) {
            continue;   /*  primary-level decorations don't apply to accordion sections  */
        }
        let acc_id = ++__nav_aria_seq__;
        let head_id = `yui-acc-head-${acc_id}`;
        let body_id = `yui-acc-body-${acc_id}`;

        let head_text = it.name || "";
        let head_attrs = {
            type: "button",
            id: head_id,
            class: "menu-label yui-accordion-head",
            "data-item-id": it.id,
            "data-route":   it.route || "",
            "aria-expanded": "false",
            "aria-controls": body_id
        };
        /*  A section head reads as a line: its badge follows the label  */
        let head_badge = item_badge_node(gobj, it, false);
        if(!empty_string(head_text)) {
            head_attrs.i18n = head_text;
        }
        /*  Named as every item (item_li): its `name`, else its
         *  `aria_label`, else its id, a KEY in every case. Up to 7.26.41
         *  a head without a `name` was a button with no name at all.  */
        let name_key = it.name || it.aria_label || it.id || "";
        if(!empty_string(name_key)) {
            let tip = it.tooltip || it.aria_label || name_key;
            head_attrs.title = tip;
            head_attrs["data-i18n-title"] = tip;
            head_attrs["aria-label"] = name_key;
            head_attrs["data-i18n-aria-label"] = name_key;
            /*  The count is part of its name: inside a <button> the
             *  badge is no node of its own for a reader (yui_badge.js)  */
            name_control_with_badge(head_attrs, head_badge);
        }
        let $hdr = createElement2(["button", head_attrs,
            [text_node(head_text), head_badge]]);
        $container.appendChild($hdr);

        let $ul = createElement2(
            ["ul", {id: body_id,
                    class: "menu-list yui-accordion-body is-hidden",
                    role: "region",
                    "aria-labelledby": head_id}]
        );
        if(is_array(it.submenu && it.submenu.items)) {
            for(let sub of it.submenu.items) {
                $ul.appendChild(createElement2(
                    item_li(gobj, sub, { icon_pos, show_label, stacked: false })
                ));
            }
        }
        $container.appendChild($ul);
    }
    return $container;
}

/************************************************************
 *  Shared helpers
 ************************************************************/
function item_li(gobj, it, opts)
{
    /*  Decorative entries: a non-interactive section header or a
     *  thin divider rule.  Used inside vertical/submenu/accordion
     *  navs to chunk the list visually without introducing a third
     *  navigation level.  Both render as <li> with no <a>, so the
     *  click handler's `closest("[data-route]")` skips them. */
    if(it && it.type === "divider") {
        return ["li", {
            class: "yui-nav-section-divider",
            role: "separator",
            "aria-hidden": "true"
        }];
    }
    if(it && it.type === "header") {
        let label = it.name || "";
        let span_attrs = {class: "yui-nav-section-header-label"};
        if(label) {
            span_attrs.i18n = label;
        }
        return ["li", {class: "yui-nav-section-header", role: "presentation"},
            ["span", span_attrs, text_node(label)]
        ];
    }

    let { icon_pos, show_label, stacked } = opts;
    let children = [];
    let label = it.name || "";
    let is_stacked = !!(stacked || icon_pos === "top" || icon_pos === "bottom");

    let label_el = (show_label && !empty_string(label))
        ? ["span", {class: "yui-nav-label", i18n: label}, text_node(label)]
        : null;
    /*  On the corner of the icon where the item is an icon over its
     *  label or an icon alone; after the label where it reads as a line. */
    let pinned = !empty_string(it.icon) && (is_stacked || !label_el);
    let badge_el = item_badge_node(gobj, it, pinned);
    let icon_el = !empty_string(it.icon)
        ? icon_span(it.icon, "icon", pinned ? badge_el : null, true)
        : null;

    let a_class = "yui-nav-item";
    if(is_stacked) {
        a_class += " yui-nav-stacked";
    }

    if(icon_pos === "right" || icon_pos === "bottom") {
        if(label_el) {
            children.push(label_el);
        }
        if(!pinned) {
            children.push(badge_el);
        }
        if(icon_el) {
            children.push(icon_el);
        }
    } else {
        if(icon_el) {
            children.push(icon_el);
        }
        if(label_el) {
            children.push(label_el);
        }
        if(!pinned) {
            children.push(badge_el);
        }
    }

    /*  The name of an item: its `name`, else its `aria_label`, else its
     *  id -- a KEY in every case, translated by the pass that translates
     *  the labels and reached by a language switch. Up to 7.26.41 an
     *  item without a `name` was named by its raw id, with no key and no
     *  title, and the `aria_label` it declared went only to the tooltip.  */
    let name_key = it.name || it.aria_label || it.id || "";
    let a_attrs = {
        class: a_class,
        href: it.route ? "#" + it.route : "#",
        "data-item-id": it.id,
        "data-route":   it.route || "",
        "data-disabled": it.disabled ? "1" : "0",
        "aria-label":   name_key
    };
    /*  Mirror the aria-label key in `data-i18n-aria-label` so
     *  refresh_language() can re-translate it on language switch.  */
    if(name_key) {
        a_attrs["data-i18n-aria-label"] = name_key;
    }
    /*  Hover tooltip: prefer explicit `tooltip`, fall back to
     *  `aria_label` (typically equivalent, e.g. "Search (Ctrl+F)"),
     *  then the name. Skip when all are empty so we don't emit
     *  `title=""` noise.
     *  Mirror the value in `data-i18n-title` so refresh_language()
     *  can re-translate the tooltip on language switch. */
    let tip = it.tooltip || it.aria_label || name_key;
    if(tip) {
        a_attrs.title = tip;
        a_attrs["data-i18n-title"] = tip;
    }
    if(it.disabled) {
        a_attrs["aria-disabled"] = "true";
        a_attrs["tabindex"] = "-1";
    }
    /*  The count is part of its name (yui_badge.js)  */
    name_control_with_badge(a_attrs, badge_el);

    return ["li", {},
        ["a", a_attrs, children]
    ];
}

function item_iconbar(gobj, it, opts)
{
    let { icon_pos, show_label } = opts;
    let label = it.name || "";
    /*  An icon bar item is an icon over its label: the badge goes on
     *  the corner of the icon, or after the label of one that has none. */
    let pinned = !empty_string(it.icon);
    let badge_el = item_badge_node(gobj, it, pinned);
    let icon_el = pinned
        ? icon_span(it.icon, "icon is-medium", badge_el)
        : null;
    let label_el = (show_label && !empty_string(label))
        ? ["span", {class: "yui-nav-label is-size-7", i18n: label}, text_node(label)]
        : null;

    let children = [];
    if(icon_pos === "bottom") {
        if(label_el) {
            children.push(label_el);
        }
        if(icon_el) {
            children.push(icon_el);
        }
    } else {
        if(icon_el) {
            children.push(icon_el);
        }
        if(label_el) {
            children.push(label_el);
        }
    }
    if(!pinned) {
        children.push(badge_el);
    }

    let name_key = it.name || it.aria_label || it.id || "";
    let a_attrs = {
        class: "yui-nav-item yui-nav-stacked",
        href: it.route ? "#" + it.route : "#",
        "data-item-id": it.id,
        "data-route":   it.route || "",
        "aria-label":   name_key
    };
    if(name_key) {
        a_attrs["data-i18n-aria-label"] = name_key;
    }
    let tip = it.tooltip || it.aria_label || name_key;
    if(tip) {
        a_attrs.title = tip;
        a_attrs["data-i18n-title"] = tip;
    }
    /*  The count is part of its name (yui_badge.js)  */
    name_control_with_badge(a_attrs, badge_el);
    return ["div", {class: "level-item"},
        ["a", a_attrs, children]
    ];
}

/************************************************************
 *  The badge of an item (yui_badge.js), always drawn -- hidden
 *  when empty -- so EV_SET_ITEM_BADGE has a node to write into.
 *  What was set at runtime for its id (`badges`) wins over the
 *  item's own `badge` / `badge_tone`.  `pinned`: on the corner of
 *  the icon instead of after the label.
 ************************************************************/
function item_badge_node(gobj, it, pinned)
{
    let badges = gobj_read_attr(gobj, "badges");
    let state = it;
    if(is_object(badges) && is_string(it.id) &&
            Object.prototype.hasOwnProperty.call(badges, it.id)) {
        state = badges[it.id] || {};
    }
    let classes = "NAV_ITEM_BADGE yui-badge yui-nav-badge";
    if(pinned) {
        classes += " yui-nav-badge-pinned";
    }
    return badge_node(state.badge, state.badge_tone, classes,
        `C_YUI_NAV '${gobj_read_attr(gobj, "menu_id") || ""}': item '${it.id}'`);
}

/************************************************************
 *  An item's icon, with its badge on the corner when given one.
 *  `row_glyph`: the glyph of a tab or a menu entry, at the one
 *  size of the toolbars (yui_toolbar_icon). Without it the
 *  glyph takes the size the layout gives it (the icon bar, the
 *  cards).
 ************************************************************/
function icon_span(icon, classes, badge_el, row_glyph)
{
    let glyph = row_glyph ?
        yui_toolbar_icon(icon) :
        ["i", {class: icon, "aria-hidden": "true"}];
    if(!badge_el) {
        return ["span", {class: classes}, glyph];
    }
    return ["span", {class: `${classes} yui-nav-icon`}, [glyph, badge_el]];
}

function wire_clicks(gobj, $container)
{
    let priv = gobj.priv;

    let handler = ev => {
        let target = ev.target;
        if(!target || !target.closest) {
            return;
        }

        /*  Close affordance (✕ on a closable tab): emit the intent and
         *  let the shell/app remove the item; never navigate. */
        let $close = target.closest("[data-close-item]");
        if($close) {
            let $routed = $close.closest("[data-route]");
            gobj_publish_event(gobj, "EV_NAV_ITEM_CLOSE", {
                item_id: $close.getAttribute("data-close-item") || "",
                route:   ($routed && $routed.getAttribute("data-route")) || "",
                menu_id: gobj_read_attr(gobj, "menu_id") || "",
                zone:    gobj_read_attr(gobj, "zone") || ""
            });
            ev.preventDefault();
            ev.stopPropagation();
            return;
        }

        /*  Drawer backdrop close.  Don't mutate the DOM directly —
         *  the shell owns the drawer state (focus-trap, escape
         *  stack) and must run its full close path.  Publish the
         *  intent and let the shell handle it through
         *  ac_drawer_close_requested. */
        let $bk = target.closest("[data-close-drawer]");
        if($bk) {
            gobj_publish_event(gobj, "EV_DRAWER_CLOSE_REQUESTED", {
                menu_id: gobj_read_attr(gobj, "menu_id") || ""
            });
            ev.preventDefault();
            return;
        }

        /*  Accordion head toggle takes precedence over navigation: the
         *  head is a container for its sub-items, not a destination. */
        let $head = target.closest(".yui-accordion-head");
        if($head && $container.contains($head)) {
            let $next = $head.nextElementSibling;
            if($next && $next.classList.contains("yui-accordion-body")) {
                let open = $next.classList.contains("is-hidden");
                $next.classList.toggle("is-hidden", !open);
                $head.classList.toggle("is-open", open);
                $head.setAttribute("aria-expanded", open ? "true" : "false");
            }
            ev.preventDefault();
            return;
        }

        /*  Normal navigation intent.
         *  The nav never navigates on its own: it emits EV_NAV_CLICKED
         *  and lets the shell decide how to route (via hash or direct
         *  call).  This breaks the circular import on yui_shell_navigate
         *  and keeps ownership of routing in one place. */
        let $a = target.closest("[data-route]");
        if(!$a) {
            return;
        }
        let route = $a.getAttribute("data-route");
        if(empty_string(route)) {
            return;
        }
        if($a.getAttribute("data-disabled") === "1") {
            ev.preventDefault();
            return;
        }
        ev.preventDefault();
        gobj_publish_event(gobj, "EV_NAV_CLICKED", {
            route:    route,
            item_id:  $a.getAttribute("data-item-id") || "",
            zone:     gobj_read_attr(gobj, "zone")  || "",
            level:    gobj_read_attr(gobj, "level") || "primary"
        });
    };

    $container.addEventListener("click", handler);
    priv.click_handler = handler;

    /*  The ✕ of a closable tab is a span (a button inside the tab's
     *  <a> is invalid): Enter/Space on it does what a click does.  */
    let key_handler = ev => {
        if(ev.key !== "Enter" && ev.key !== " ") {
            return;
        }
        let target = ev.target;
        if(!target || !target.closest || !target.closest("[data-close-item]")) {
            return;
        }
        handler(ev);
    };
    $container.addEventListener("keydown", key_handler);
    priv.key_handler = key_handler;
}




                    /***************************
                     *      Actions
                     ***************************/




/************************************************************
 *  EV_SET_ITEMS — replace this nav's items and re-render in place.
 *  This is the runtime counterpart of the startup config path:
 *  the shell (or app, via the shell) drives dynamic navs through it.
 ************************************************************/
function ac_set_items(gobj, event, kw, src)
{
    gobj_write_attr(gobj, "menu_items", is_array(kw.items) ? kw.items : []);
    rebuild(gobj);
    return 0;
}

/************************************************************
 *  EV_SET_ITEM_BADGE {item_id, badge, badge_tone} — the badge of
 *  one item, set at runtime (yui_shell_set_nav_item_badge).
 *
 *  Kept in `badges`, so every later rebuild draws it, and painted
 *  in place: no rebuild for a count that moves on every tick.  An
 *  id this nav does not draw is kept all the same — a later
 *  EV_SET_ITEMS may bring the item.
 ************************************************************/
function ac_set_item_badge(gobj, event, kw, src)
{
    let item_id = kw.item_id;
    if(empty_string(item_id)) {
        log_error(`C_YUI_NAV: ${event} without item_id, from ${gobj_short_name(src)}`);
        return -1;
    }
    let menu_id = gobj_read_attr(gobj, "menu_id") || "";
    let tone = badge_tone(kw.badge_tone, `C_YUI_NAV '${menu_id}': item '${item_id}'`);
    let badge = (kw.badge === undefined) ? null : kw.badge;

    /*  A new dict: the one in the attr may be the creator's.  */
    let badges = Object.assign({}, gobj_read_attr(gobj, "badges"));
    badges[item_id] = {badge: badge, badge_tone: tone};
    gobj_write_attr(gobj, "badges", badges);

    let $c = gobj_read_attr(gobj, "$container");
    if(!$c) {
        return 0;
    }
    let $badges = $c.querySelectorAll(
        `[data-item-id="${css_string(item_id)}"] .NAV_ITEM_BADGE`
    );
    for(let $badge of $badges) {
        paint_badge($badge, badge, tone);
    }
    return 0;
}

/************************************************************
 *  EV_ROUTE_CHANGED from the shell — refresh active highlight
 ************************************************************/
function ac_route_changed(gobj, event, kw, src)
{
    let route = kw.route || "";
    let parent_item = kw.parent_item;
    let item = kw.item;
    let level = gobj_read_attr(gobj, "level");

    gobj_write_attr(gobj, "active_route", route);
    let $c = gobj_read_attr(gobj, "$container");
    if(!$c) {
        return 0;
    }

    /*  backbar: no per-item highlight.  Its visibility while the index
     *  itself is on stage is the shell's job (the whole secondary zone
     *  collapses at the index route — tabs and cards never coexist).
     *  Where it goes is its own business: up, or the way back that the
     *  navigation declared.  */
    if(gobj_read_attr(gobj, "layout") === "backbar") {
        set_back(gobj, kw.back || null);
        return 0;
    }

    /*  Remove prior active class on any children */
    let previouslyActive = $c.querySelectorAll(".is-active");
    previouslyActive.forEach(n => n.classList.remove("is-active"));

    /*  Decide which id we highlight:
     *      primary nav highlights parent_item (or item if top-level)
     *      secondary nav highlights the leaf item
     *
     *  Multi-menu scoping: primary navs short-circuit when the
     *  route's owning menu differs from this nav's menu — two
     *  primary-style menus that share an item id (legitimate per
     *  TODO #5) must NOT cross-highlight.  Treat empty kw.menu_id
     *  as a permissive match for backwards compatibility with
     *  pre-TODO #5 callers. */
    let id_to_mark = null;
    if(level === "primary") {
        let nav_menu_id = gobj_read_attr(gobj, "menu_id") || "";
        if(kw.menu_id && nav_menu_id && nav_menu_id !== kw.menu_id) {
            return 0;
        }
        id_to_mark = parent_item ? parent_item.id : (item && item.id);
    } else {
        id_to_mark = item && item.id;
    }
    if(!id_to_mark) {
        return 0;
    }

    let $a = $c.querySelector(`[data-item-id="${css_string(id_to_mark)}"]`);
    if($a) {
        /*  For Bulma .tabs and .menu, 'is-active' goes on the <li> parent. */
        let $li = $a.closest("li");
        if($li) {
            $li.classList.add("is-active");
        }
        $a.classList.add("is-active");
    }

    /*  Accordion: ensure only the section containing the active leaf
     *  is expanded.  Any other open section collapses. */
    if(gobj_read_attr(gobj, "layout") === "accordion") {
        let active_leaf_id = (item && item.id) || id_to_mark;
        let heads = $c.querySelectorAll(".yui-accordion-head");
        heads.forEach($hd => {
            let $body = $hd.nextElementSibling;
            if(!$body || !$body.classList.contains("yui-accordion-body")) {
                return;
            }
            let contains_active = !!$body.querySelector(
                `[data-item-id="${css_string(active_leaf_id)}"]`
            );
            $body.classList.toggle("is-hidden", !contains_active);
            $hd.classList.toggle("is-open", contains_active);
            $hd.setAttribute("aria-expanded", contains_active ? "true" : "false");
        });
    }
    return 0;
}

/***************************************************************
 *              FSM
 ***************************************************************/
/*---------------------------------------------*
 *          Global methods table
 *---------------------------------------------*/
const gmt = {
    mt_create:  mt_create,
    mt_start:   mt_start,
    mt_stop:    mt_stop,
    mt_destroy: mt_destroy
};

function create_gclass(gclass_name)
{
    if(__gclass__) {
        log_error(`GClass ALREADY created: ${gclass_name}`);
        return -1;
    }

    const states = [
        ["ST_IDLE", [
            ["EV_ROUTE_CHANGED",  ac_route_changed,  null],
            ["EV_SET_ITEMS",      ac_set_items,      null],
            ["EV_SET_ITEM_BADGE", ac_set_item_badge, null]
        ]]
    ];

    const event_types = [
        ["EV_ROUTE_CHANGED",          0],
        ["EV_SET_ITEMS",              0],
        ["EV_SET_ITEM_BADGE",         0],
        ["EV_NAV_CLICKED",            event_flag_t.EVF_OUTPUT_EVENT|event_flag_t.EVF_PUBLIC_EVENT],
        ["EV_NAV_ITEM_CLOSE",         event_flag_t.EVF_OUTPUT_EVENT|event_flag_t.EVF_PUBLIC_EVENT],
        ["EV_DRAWER_CLOSE_REQUESTED", event_flag_t.EVF_OUTPUT_EVENT|event_flag_t.EVF_PUBLIC_EVENT]
    ];

    __gclass__ = gclass_create(
        gclass_name,
        event_types,
        states,
        gmt,
        0,
        attrs_table,
        PRIVATE_DATA,
        0, 0, 0, 0
    );
    if(!__gclass__) {
        return -1;
    }
    return 0;
}

function register_c_yui_nav()
{
    return create_gclass(GCLASS_NAME);
}

export { register_c_yui_nav };

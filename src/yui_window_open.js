/***********************************************************************
 *          yui_window_open.js
 *
 *      Open a box of the app in a C_YUI_WINDOW, with the norms of a
 *      window of a view:
 *
 *        - It moves by its title bar, takes a new size by its handle and
 *          can be maximized. It is not modal, unless it says so.
 *        - One window of a name at a time: the new one takes the place
 *          of the old, and opens where the reader left it, with its size,
 *          maximized or not. With `many`, several of a kind are open at
 *          once, each one a step from the one before.
 *        - It opens as tall as its content, or as its table asks.
 *        - With `fills`, the element of the box with the class
 *          `yui-window-fill` takes the height the rest leaves, also when
 *          the reader resizes the window.
 *
 *      Copyright (c) 2026, ArtGins.
 *      All Rights Reserved.
 ***********************************************************************/
import {
    log_error,
    log_warning,
    gobj_create_service,
    gobj_find_service,
    gobj_is_destroying,
    gobj_send_event,
    gobj_short_name,
    gobj_start,
    empty_string,
} from "@yuneta/gobj-js";

import "./yui_window_open.css";

/*  A window with a table: what is not a row (the title bar, the header with
 *  its filters, the footer, the paddings), and a row (px)  */
const TABLE_CHROME = 230;
const TABLE_ROW = 40;
const TABLE_ROWS_MIN = 3;
const TABLE_ROWS_MAX = 12;

/*  The windows of `many`: px from one to the next, and how many before the
 *  first place again  */
const CASCADE_STEP = 32;
const CASCADE_LENGTH = 6;
let cascaded = 0;

/************************************************************
 *  The height of a window with a table of `rows` rows: a short
 *  table opens a short window, a long one scrolls inside
 ************************************************************/
function yui_window_rows_height(rows)
{
    const n = Math.max(TABLE_ROWS_MIN, Math.min(TABLE_ROWS_MAX, Number(rows) || 0));
    return TABLE_CHROME + n * TABLE_ROW;
}

/************************************************************
 *  Open `$box` (a DOM element, complete) in a window of `gobj`,
 *  which goes with it. opts:
 *
 *      name            its service, which keeps its place; by default
 *                      the first class of `logical_class`
 *      logical_class   its UPPER_SNAKE class(es)
 *      title           an i18n KEY
 *      title_prefix    the data before the title, never translated
 *      icon            a yi-* class
 *      width           px (1000)
 *      height          px; else from `rows`; else that of the content
 *      rows            how many rows its table has
 *      fills           a `yui-window-fill` inside takes the height
 *      many            {x, y}: several of its kind can be open, each with
 *                      its own `name`; their place is not kept
 *      modal           a form with a text to lose
 *      focus           as in C_YUI_WINDOW: a form says 0, its first field
 *      on_close        called when it closes, whoever closes it
 *
 *  Returns the window, or null: it is on screen, and it takes
 *  EV_SHOW (in front of the others) and EV_CLOSE_WINDOW. Null too when
 *  the open one of that name does not close (a subscriber of its
 *  EV_WINDOW_TO_CLOSE keeps it, or asks): that one is shown.
 ************************************************************/
function yui_window_open(gobj, $box, opts = {})
{
    const name = opts.name || String(opts.logical_class || "").split(" ")[0];
    if(empty_string(name)) {
        log_error(`${gobj_short_name(gobj)}: yui_window_open() without a name or a logical_class`);
        return null;
    }

    /*  Closed before the new one is made: its on_close forgets the old
     *  one, never the new.  */
    const old = gobj_find_service(name, false);
    if(old && !gobj_is_destroying(old)) {
        gobj_send_event(old, "EV_CLOSE_WINDOW", {}, gobj);
        if(!gobj_is_destroying(old)) {
            log_warning(`${gobj_short_name(gobj)}: the window '${name}' is open and does not close: it is shown`);
            gobj_send_event(old, "EV_SHOW", {}, gobj);
            return null;
        }
    }

    const many = opts.many || null;
    const step = many ? (cascaded++ % CASCADE_LENGTH) * CASCADE_STEP : 0;
    const with_rows = opts.rows !== undefined && opts.rows !== null;

    $box.classList.add("yui-window-box");
    $box.classList.toggle("is-filled", !!opts.fills);

    const win = gobj_create_service(
        name,
        "C_YUI_WINDOW",
        {
            subscriber:     null,
            manager:        null,
            modal:          !!opts.modal,
            center:         !many,
            x:              many ? many.x + step : 0,
            y:              many ? many.y + step : 0,
            width:          opts.width || 1000,
            height:         opts.height || yui_window_rows_height(opts.rows),
            natural_height: !opts.height && !with_rows,
            resizable:      true,
            showMax:        true,
            showMin:        false,
            showFooter:     false,
            auto_save_size_and_position: !many,
            remember_maximized: !many,
            logical_class:  `${opts.logical_class || ""} yui-window-boxed`.trim(),
            title_prefix:   opts.title_prefix || "",
            title:          opts.title || "",
            icon:           opts.icon || "yi-circle-info",
            body:           $box,
            focus:          opts.focus === undefined ? null : opts.focus,
            on_close:       opts.on_close || null,
        },
        gobj
    );
    if(!win) {
        return null;    // Error already logged
    }
    gobj_start(win);
    return win;
}

export {
    yui_window_open,
    yui_window_rows_height,
};

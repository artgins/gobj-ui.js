/***********************************************************************
 *          c_demo_windows.js
 *
 *      C_DEMO_WINDOWS — floating windows + dock for the demo. Each
 *      press of "new window" spawns a C_YUI_WINDOW child (draggable
 *      titlebar, resizable edges, maximize, minimize) opted into the
 *      app's C_YUI_WINDOW_MANAGER service ("__window_manager__",
 *      created in main.js) via its `manager` attr: minimize rolls the
 *      window to a dock chip, a pointer press raises/focuses it, ✕
 *      closes it (the window destroys itself and unregisters).
 *
 *      The manager mounts its dock INLINE into this card's
 *      DEMO_WINDOWS_DOCK strip (main.js passes it as inline_selector),
 *      so the demo shows the dock without covering the shell's mobile
 *      icon-bar; while the strip is not in the DOM the manager falls
 *      back to a floating dock (bottom-left) by contract.
 *
 *      "text window" and "list window" open a box of the app with
 *      yui_window_open(): one window of a name, as tall as its content
 *      or as its rows, kept where the reader leaves it.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {
    SDATA, SDATA_END, data_type_t,
    gclass_create, log_error,
    gobj_parent,
    gobj_read_attr, gobj_read_pointer_attr, gobj_write_attr,
    gobj_subscribe_event,
    gobj_create, gobj_start, gobj_send_event,
    gobj_find_service,
    createElement2,
    refresh_language,
    gobj_stop_children,
} from "@yuneta/gobj-js";

import {yui_window_open} from "@yuneta/gobj-ui/src/yui_window_open.js";
import {lead_block} from "./demo_lead.js";

import {t} from "i18next";


/***************************************************************
 *              Constants
 ***************************************************************/
const GCLASS_NAME = "C_DEMO_WINDOWS";

const LIST_ROWS = 60;
const WINDOW_ICONS = ["yi-terminal", "yi-gear", "yi-eye", "yi-envelope"];


/***************************************************************
 *              Attrs
 ***************************************************************/
const attrs_table = [
SDATA(data_type_t.DTP_POINTER,  "subscriber",   0,  null,   "Subscriber of output events"),

SDATA(data_type_t.DTP_STRING,   "title",        0,  "Windows", "Card title"),
SDATA(data_type_t.DTP_STRING,   "lead",         0,  "",     "Explanatory paragraph"),
SDATA(data_type_t.DTP_POINTER,  "$container",   0,  null,   "Root HTMLElement (shell contract)"),
SDATA_END()
];

let PRIVATE_DATA = {
    counter: 0,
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
}

/***************************************************************
 *          Framework Method: Stop
 ***************************************************************/
function mt_stop(gobj)
{
    /*  What this wrapper started, it stops.  gobj_destroy() destroys the
     *  children BEFORE mt_destroy, and destroying a RUNNING gobj is an
     *  error — invisible while a chapter is keep_alive, loud the moment
     *  it becomes lazy_destroy. */
    gobj_stop_children(gobj);
}

/***************************************************************
 *          Framework Method: Destroy
 ***************************************************************/
function mt_destroy(gobj)
{
    let $c = gobj_read_attr(gobj, "$container");
    if($c && $c.parentNode) {
        $c.parentNode.removeChild($c);
    }
    gobj_write_attr(gobj, "$container", null);
}




                    /***************************
                     *      Local Methods
                     ***************************/




/***************************************************************
 *  Spawn one numbered window as a child of this view (the view
 *  is keep_alive, so open windows survive navigating away —
 *  normal window behaviour). The window subscribes nothing back
 *  (subscriber: null) and opts into the dock via `manager`.
 ***************************************************************/
function spawn_window(gobj)
{
    let priv = gobj.priv;
    priv.counter++;
    let n = priv.counter;
    let k = (n - 1) % 6;
    let icon = WINDOW_ICONS[(n - 1) % WINDOW_ICONS.length];

    /*  Cascade away from the card (its "new window" button must stay
     *  clickable under the spawned windows); on narrow viewports drop
     *  to the lower half and clamp the width to the screen. */
    let vw = window.innerWidth;
    let vh = window.innerHeight;
    let wide = vw >= 1024;
    let win_w = Math.min(380, vw - 24);
    let x = wide ? 400 + k * 36 : 12 + k * 20;
    let y = wide ? 90 + k * 32 : Math.round(vh * 0.40) + k * 24;

    let win = gobj_create(
        `demo_window_${n}`,
        "C_YUI_WINDOW",
        {
            subscriber: null,
            /*  The two halves of the title, as a window takes them: the
             *  KIND is a key, the number is DATA. Composed into `title`
             *  (`${t("demo window")} ${n}`) the bar and the dock chip
             *  stayed in the language the window was opened in. With no
             *  `header`, the bar draws the same two halves.  */
            title: "demo window",
            title_prefix: `#${n}`,
            icon: icon,
            body: ['div', {class: 'p-3'}, [
                ['p', {class: 'mb-2'},
                    t("A plain C_YUI_WINDOW. Drag the titlebar, resize the edges.")],
                ['p', {class: 'is-size-7 yui-text-quiet'},
                    t("Minimize docks it as a chip; a press raises it; the x closes it.")]
            ]],
            x: x,
            y: y,
            width: win_w,
            height: 240,
            center: false,
            showFooter: false,
            modal: false,
            manager: gobj_find_service("__window_manager__", false) || null,
        },
        gobj
    );
    gobj_start(win);
    set_result(gobj, `${t("demo window")} ${n} ${t("opened")}`);
}

/***************************************************************
 *  A button of the card that opens a box: it sends `event`
 ***************************************************************/
function open_button(gobj, cls, icon, key, event)
{
    return ["button", {
        class: `${cls} button`,
        title: t(key), "data-i18n-title": key,
        "aria-label": t(key), "data-i18n-aria-label": key
    }, [
        ["i", {class: icon, "aria-hidden": "true"}],
        ["span", {class: "is-hidden-mobile", i18n: key, style: "padding-left:5px;"}, key]
    ], {
        click: function(evt) {
            evt.stopPropagation();
            gobj_send_event(gobj, event, {}, gobj);
        }
    }];
}

/***************************************************************
 *  Build the card: header + "new window" button + inline dock
 *  strip (the window manager mounts its chips here) + echo line.
 ***************************************************************/
function build_ui(gobj)
{
    let title = gobj_read_attr(gobj, "title") || "Windows";
    let lead  = gobj_read_attr(gobj, "lead")  || "";

    let head = [
        ["h1", {class: "DEMO_TITLE title is-3 mb-2", i18n: title}, title]
    ];
    if(lead) {
        head.push(...lead_block(lead));
    }

    let $c = createElement2(
        ["div", {class: "C_DEMO_WINDOWS DEMO_CARD view-card"}, [
            ["div", {class: "DEMO_HEAD"}, head],
            ["div", {class: "DEMO_WINDOWS_ACTIONS buttons"}, [
                ["button", {
                    class: "DEMO_WINDOWS_NEW button",
                    title: t("new window"),
                    "data-i18n-title": "new window",
                    "aria-label": t("new window"),
                    "data-i18n-aria-label": "new window"
                }, [
                    ["i", {class: "yi-plus", "aria-hidden": "true"}],
                    ["span", {class: "is-hidden-mobile", i18n: "new window",
                              style: "padding-left:5px;"}, "new window"]
                ], {
                    click: function(evt) {
                        evt.stopPropagation();
                        spawn_window(gobj);
                    }
                }],
                open_button(gobj, "DEMO_WINDOWS_TEXT", "yi-circle-info", "text window", "EV_OPEN_TEXT_WINDOW"),
                open_button(gobj, "DEMO_WINDOWS_LIST", "yi-list", "list window", "EV_OPEN_LIST_WINDOW")
            ]],
            ["p", {class: "DEMO_WINDOWS_DOCK_LABEL is-size-7 yui-text-quiet mb-1",
                   i18n: "Dock (minimized windows land here):"},
                "Dock (minimized windows land here):"],
            ["div", {class: "DEMO_WINDOWS_DOCK box p-2 mb-2",
                     style: "min-height:3rem;"}, []],
            ["p", {class: "DEMO_WINDOWS_RESULT is-size-7 yui-text-quiet"}, "—"]
        ]]
    );

    gobj_write_attr(gobj, "$container", $c);
    refresh_language($c, t);
}

/***************************************************************
 *  Show a short outcome line under the dock.
 ***************************************************************/
function set_result(gobj, text)
{
    let $c = gobj_read_attr(gobj, "$container");
    if($c) {
        let $r = $c.querySelector(".DEMO_WINDOWS_RESULT");
        if($r) {
            $r.textContent = text;
        }
    }
}




                    /***************************
                     *      Actions
                     ***************************/




/***************************************************************
 *  A box as tall as its text
 ***************************************************************/
function ac_open_text_window(gobj, event, kw, src)
{
    let $box = createElement2(["div", {class: "DEMO_TEXT_BOX"}, [
        ["p", {class: "mb-2", i18n: "This window opens as tall as its text."},
            t("This window opens as tall as its text.")],
        ["p", {i18n: "Move it, resize it or maximize it, then close it: it opens again as you left it."},
            t("Move it, resize it or maximize it, then close it: it opens again as you left it.")]
    ]]);
    yui_window_open(gobj, $box, {
        logical_class: "DEMO_TEXT_WINDOW",
        title:         "text window",
        width:         300,
    });
    return 0;
}

/***************************************************************
 *  A list that fills the window
 ***************************************************************/
function ac_open_list_window(gobj, event, kw, src)
{
    let rows = [];
    for(let i = 1; i <= LIST_ROWS; i++) {
        rows.push(["li", {class: "py-1"}, `#${i}`]);
    }
    let $box = createElement2(["div", {class: "DEMO_LIST_BOX"}, [
        ["p", {class: "mb-2", i18n: "The list takes the height of the window and scrolls inside."},
            t("The list takes the height of the window and scrolls inside.")],
        ["ul", {class: "DEMO_LIST yui-window-fill", tabindex: "0"}, rows]
    ]]);
    yui_window_open(gobj, $box, {
        logical_class: "DEMO_LIST_WINDOW",
        title_prefix:  String(LIST_ROWS),
        title:         "list window",
        icon:          "yi-list",
        width:         520,
        rows:          LIST_ROWS,
        fills:         true,
    });
    return 0;
}

/***************************************************************
 *              FSM
 ***************************************************************/
const gmt = {
    mt_create:  mt_create,
    mt_start:   mt_start,
    mt_stop:    mt_stop,
    mt_destroy: mt_destroy
};

/***************************************************************
 *          Create the GClass
 ***************************************************************/
function create_gclass(gclass_name)
{
    if(__gclass__) {
        log_error(`GClass ALREADY created: ${gclass_name}`);
        return -1;
    }

    const states = [
        ["ST_IDLE", [
            ["EV_OPEN_TEXT_WINDOW", ac_open_text_window, null],
            ["EV_OPEN_LIST_WINDOW", ac_open_list_window, null]
        ]]
    ];

    const event_types = [
        ["EV_OPEN_TEXT_WINDOW", 0],
        ["EV_OPEN_LIST_WINDOW", 0]
    ];

    __gclass__ = gclass_create(
        gclass_name,
        event_types,
        states,
        gmt,
        0,  // lmt
        attrs_table,
        PRIVATE_DATA,
        0,  // authz_table
        0,  // command_table
        0,  // s_user_trace_level
        0   // gclass_flag
    );

    if(!__gclass__) {
        return -1;
    }

    return 0;
}

/***************************************************************
 *          Register GClass
 ***************************************************************/
function register_c_demo_windows()
{
    return create_gclass(GCLASS_NAME);
}

export {register_c_demo_windows};

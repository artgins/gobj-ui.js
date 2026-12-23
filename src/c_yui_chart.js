/***********************************************************************
 *          c_yui_chart.js
 *
 *          C_YUI_CHART: one gclass for the charts that are not a time
 *          series a person zooms (C_YUI_UPLOT) nor a graph a person
 *          explores (G6): the tiles of a dashboard.
 *
 *          The attribute `kind` says which chart; the data comes by
 *          event. The kinds (yui_chart_kinds.js, with the data of each):
 *
 *              rows        line, area, band, stacked_bars
 *              items       bars, histogram, donut, treemap, funnel,
 *                          waterfall, topn, status_grid, boxplot,
 *                          scatter, state_timeline, calendar
 *              one object  kpi, sparkline, gauge, bullet, heatmap,
 *                          radar, topology, sankey
 *
 *          and the ones an app registers (yui_chart_register_kind()).
 *
 *              let chart = gobj_create_pure_child("ram", "C_YUI_CHART", {
 *                  $container: $box,
 *                  kind: "gauge",
 *                  title: "memory in use",             // a key
 *                  unit: "%",
 *                  height: 160,
 *                  options: {zones: [
 *                      {upto: 60, state: "ok"},
 *                      {upto: 85, state: "warn"},
 *                      {upto: 100, state: "down"},
 *                  ]},
 *              }, gobj);
 *              gobj_start(chart);
 *              gobj_send_event(chart, "EV_LOAD_DATA", {data: {value: 72}}, gobj);
 *
 *          A chart of rows that follows a window of time gets its next
 *          rows without its history (the oldest go with `drop`, or by
 *          themselves with the option `max_rows`):
 *
 *              gobj_send_event(chart, "EV_APPEND_DATA", {rows: [{tm: 1766220000, cpu: 41}]}, gobj);
 *
 *          The events:
 *
 *              EV_LOAD_DATA    {data}              all the data
 *              EV_APPEND_DATA  {rows, drop}        more rows (kinds of rows)
 *              EV_SET_OPTIONS  {kind, options}     another kind, other options
 *              EV_CLEAR        {}                  no data
 *
 *          With `with_click` a click on a mark publishes
 *          EV_MARK_CLICKED {kind, datum}. It is off when omitted: a host
 *          that does not ask for it has nothing to declare.
 *
 *          How it is made, and why it is fast:
 *
 *          - A kind draws nothing: it answers a scene, a flat list of
 *            marks (yui_chart_scene.js). The chart paints a small scene
 *            as SVG and a large one on a canvas, where every rectangle
 *            of one colour is one path. `engine` forces one.
 *          - A line of more points than pixels is cut to the lowest and
 *            the highest of each pixel: its cost is the width of the
 *            chart, not the count of its rows.
 *          - Every change asks for a paint, and the paint is done once,
 *            in the next frame of the browser: twenty EV_APPEND_DATA in
 *            a frame are one layout. A chart out of the screen is not
 *            painted until it comes in.
 *          - The mark under the pointer is in a layer of its own, over
 *            the data: moving the pointer paints no data again.
 *
 *          The theme and the language are followed: the ink is read at
 *          each layout (yui_chart_ink.js), and the numbers and the
 *          moments are written in the app's language.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {
    SDATA,
    SDATA_END,
    data_type_t,
    event_flag_t,
    gclass_create,
    createElement2,
    refresh_language,
    log_error,
    gobj_read_pointer_attr,
    gobj_parent,
    gobj_subscribe_event,
    gobj_unsubscribe_event,
    gobj_publish_event,
    gobj_send_event,
    gobj_change_state,
    gobj_is_destroying,
    gobj_read_attr,
    gobj_read_str_attr,
    gobj_read_bool_attr,
    gobj_write_attr,
    gobj_write_bool_attr,
    gobj_short_name,
    is_string,
} from "@yuneta/gobj-js";

import i18next from "i18next";
import {t} from "i18next";

import {yui_watch_theme} from "./yui_theme.js";
import {yui_shell_of} from "./c_yui_shell.js";
import {text_node} from "./yui_text.js";
import {yui_chart_ink} from "./yui_chart_ink.js";
import {yui_chart_kind, yui_chart_kind_names, yui_chart_env} from "./yui_chart_kinds.js";
import {
    yui_scene_count,
    yui_scene_paint_svg,
    yui_scene_paint_canvas,
    yui_scene_hit,
} from "./yui_chart_scene.js";
import "./c_yui_chart.css";


/***************************************************************
 *              Constants
 ***************************************************************/
const GCLASS_NAME = "C_YUI_CHART";

const SVG_NS = "http://www.w3.org/2000/svg";

/*  A scene of more things than this is painted on a canvas  */
const CANVAS_OVER = 400;

/*  What the next frame has to do  */
const PENDING_LAYOUT = 1;
const PENDING_HOVER = 2;

/***************************************************************
 *              Data
 ***************************************************************/
const attrs_table = [
SDATA(data_type_t.DTP_POINTER,  "subscriber",       0,  null,   "Subscriber of output events"),
SDATA(data_type_t.DTP_STRING,   "kind",             0,  "line", "The kind of chart (yui_chart_kinds.js)"),
SDATA(data_type_t.DTP_STRING,   "title",            0,  "",     "The title of the chart, an i18n key. Empty: no head (the card says what it is)"),
SDATA(data_type_t.DTP_STRING,   "unit",             0,  "",     "The unit of the values, as it is written: no key"),
SDATA(data_type_t.DTP_JSON,     "options",          0,  {},     "The options of the kind"),
SDATA(data_type_t.DTP_JSON,     "data",             0,  null,   "The data the chart is created with. After that it comes by EV_LOAD_DATA"),
SDATA(data_type_t.DTP_INTEGER,  "height",           0,  180,    "The height of the plot, in pixels"),
SDATA(data_type_t.DTP_INTEGER,  "width",            0,  320,    "The width of the plot while its container has none. The chart follows the width of its container"),
SDATA(data_type_t.DTP_STRING,   "engine",           0,  "auto", "auto: SVG for a small scene, canvas for a large one. svg, canvas: always that one"),
SDATA(data_type_t.DTP_BOOLEAN,  "tooltip",          0,  true,   "The datum of the mark under the pointer in a box beside it"),
SDATA(data_type_t.DTP_BOOLEAN,  "with_click",       0,  false,  "A click on a mark publishes EV_MARK_CLICKED {kind, datum}"),
SDATA(data_type_t.DTP_POINTER,  "$container",       0,  null,   "HTML container for the chart"),
SDATA(data_type_t.DTP_BOOLEAN,  "own_container",    0,  false,  "If true, container is gobj-managed"),
SDATA_END()
];

let PRIVATE_DATA = {
    theme_observer: null,   /*  the DOM's data-theme, as an EV_THEME  */
    lang_shell: null,       /*  the shell whose EV_LANGUAGE_CHANGED we hear  */
    resize_observer: null,
    visible_observer: null,
    visible: true,          /*  the plot is in the screen  */
    data: null,             /*  what the chart shows  */
    memo: null,             /*  what the kind worked out of the data  */
    marks: null,            /*  the scene  */
    not_drawn: "",          /*  why the last scene was not drawn, as it was said  */
    ink: null,              /*  the ink of the scene  */
    w: 0,                   /*  the size of the scene  */
    h: 0,
    live: false,            /*  it is fed row by row: a canvas, whatever its size  */
    pending: 0,             /*  what the next frame has to do  */
    raf: 0,
    pointer: null,          /*  {x, y} in the plot, or null  */
    hover: null,            /*  the hit under the pointer  */
    $root: null,
    $plot: null,
    $base: null,            /*  the <svg> or the <canvas> of the data  */
    $overlay: null,
    $empty: null,
    $tip: null,
    listeners: null,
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
    let priv = gobj.priv;

    priv.memo = {};
    priv.marks = [];
    build_ui(gobj);

    /*  The ink is read when the chart is laid out: a change of the
     *  theme only has to reach the machine and ask for it again  */
    priv.theme_observer = yui_watch_theme(gobj);

    let data = gobj_read_attr(gobj, "data");
    if(!is_empty(data)) {
        priv.data = data;
        gobj_change_state(gobj, "ST_LOADED");
    }
    schedule(gobj, PENDING_LAYOUT);

    /*
     *  CHILD subscription model
     */
    let subscriber = gobj_read_pointer_attr(gobj, "subscriber");
    if(!subscriber) {
        subscriber = gobj_parent(gobj);
    }
    gobj_subscribe_event(gobj, null, {}, subscriber);
}

/***************************************************************
 *          Framework Method: Start
 ***************************************************************/
function mt_start(gobj)
{
    let priv = gobj.priv;

    let shell = yui_shell_of(gobj);
    if(shell) {
        gobj_subscribe_event(shell, "EV_LANGUAGE_CHANGED", {}, gobj);
        priv.lang_shell = shell;
    }
}

/***************************************************************
 *          Framework Method: Stop
 ***************************************************************/
function mt_stop(gobj)
{
    let priv = gobj.priv;

    /*  The shell it subscribed to, if it is still there: a logout may
     *  have destroyed it, and its subscriptions with it.  */
    if(priv.lang_shell && !gobj_is_destroying(priv.lang_shell)) {
        gobj_unsubscribe_event(priv.lang_shell, "EV_LANGUAGE_CHANGED", {}, gobj);
    }
    priv.lang_shell = null;
}

/***************************************************************
 *          Framework Method: Destroy
 ***************************************************************/
function mt_destroy(gobj)
{
    let priv = gobj.priv;

    if(priv.theme_observer) {
        priv.theme_observer.disconnect();
        priv.theme_observer = null;
    }
    if(priv.raf && typeof cancelAnimationFrame === "function") {
        cancelAnimationFrame(priv.raf);
    }
    priv.raf = 0;
    destroy_ui(gobj);
    priv.data = null;
    priv.memo = null;
    priv.marks = null;
}




                    /***************************
                     *      Local Methods
                     ***************************/




/************************************************************
 *  No data: nothing, or a list of nothing.
 ************************************************************/
function is_empty(data)
{
    return data === null || data === undefined || (Array.isArray(data) && data.length === 0);
}

/************************************************************
 *   Build UI
 ************************************************************/
function build_ui(gobj)
{
    let priv = gobj.priv;
    let title = gobj_read_str_attr(gobj, "title");
    let unit = gobj_read_str_attr(gobj, "unit");
    let height = gobj_read_attr(gobj, "height");

    priv.$overlay = document.createElementNS(SVG_NS, "svg");
    priv.$overlay.setAttribute("class", "CHART_OVERLAY");
    priv.$overlay.setAttribute("aria-hidden", "true");

    priv.$empty = createElement2(['div', {class: 'CHART_EMPTY', i18n: 'no data'}, t("no data")]);
    priv.$tip = createElement2(['div', {class: 'CHART_TOOLTIP is-hidden'}, []]);

    priv.$plot = createElement2(
        ['div', {class: 'CHART_PLOT', style: `height:${height}px;`},
            [priv.$overlay, priv.$empty, priv.$tip]
        ]
    );
    if(title) {
        /*  An image with no name is worse than none: only a titled plot is one  */
        priv.$plot.setAttribute("role", "img");
        priv.$plot.setAttribute("aria-label", t(/* i18n: data */ title));
        priv.$plot.setAttribute("data-i18n-aria-label", title);
    }

    priv.$root = createElement2(['div', {class: 'C_YUI_CHART CHART_FRAME'}, []]);
    if(title || unit) {
        let $title = createElement2(['h4', {class: 'CHART_TITLE'}, []]);
        if(title) {
            $title.setAttribute("title", t(/* i18n: data */ title));
            $title.setAttribute("data-i18n-title", title);
            $title.appendChild(createElement2(
                ['span', {class: 'CHART_NAME', i18n: title}, text_node(t(/* i18n: data */ title))]
            ));
        }
        if(unit) {
            $title.appendChild(createElement2(['span', {class: 'CHART_UNIT'}, text_node(`(${unit})`)]));
        }
        priv.$root.appendChild(createElement2(['div', {class: 'CHART_HEAD'}, [$title]]));
    }
    priv.$root.appendChild(priv.$plot);

    let $container = gobj_read_attr(gobj, "$container");
    if($container) {
        $container.appendChild(priv.$root);
    } else {
        gobj_write_attr(gobj, "$container", priv.$root);
        gobj_write_bool_attr(gobj, "own_container", true);
    }

    /*----------------------------------------------*
     *  The width of the container: a notification
     *  of the browser, an event of the machine
     *----------------------------------------------*/
    if(typeof ResizeObserver !== "undefined") {
        priv.resize_observer = new ResizeObserver(function() {
            if(gobj_is_destroying(gobj)) {
                return;
            }
            let width = Math.floor(priv.$plot.clientWidth);
            if(width > 0 && width !== priv.w) {
                gobj_send_event(gobj, "EV_RESIZE", {width: width}, gobj);
            }
        });
        priv.resize_observer.observe(priv.$plot);
    }

    /*----------------------------------------------*
     *  In the screen or out of it. Not an action:
     *  it changes nothing a person or a trace can
     *  see, only WHEN the pending paint is done
     *----------------------------------------------*/
    if(typeof IntersectionObserver !== "undefined") {
        priv.visible_observer = new IntersectionObserver(function(entries) {
            if(gobj_is_destroying(gobj) || !entries.length) {
                return;
            }
            priv.visible = entries[entries.length - 1].isIntersecting;
            if(priv.visible && priv.pending) {
                schedule(gobj, 0);
            }
        });
        priv.visible_observer.observe(priv.$plot);
    }

    /*----------------------------------------------*
     *  The pointer. Where it is asks for the focus
     *  and the box of the datum, as the cursor of
     *  uPlot does: the plumbing of a widget. A
     *  click is an action, and goes to the machine
     *----------------------------------------------*/
    let on_move = function(ev) {
        let rect = priv.$plot.getBoundingClientRect();
        priv.pointer = {x: ev.clientX - rect.left, y: ev.clientY - rect.top};
        schedule(gobj, PENDING_HOVER);
    };
    let on_leave = function(ev) {
        /*  After a tap the browser says the pointer left at once: the
         *  datum of a tap stays until the next one  */
        if(ev.pointerType === "touch") {
            return;
        }
        priv.pointer = null;
        schedule(gobj, PENDING_HOVER);
    };
    let on_click = function(ev) {
        if(gobj_is_destroying(gobj)) {
            return;
        }
        let rect = priv.$plot.getBoundingClientRect();
        gobj_send_event(gobj, "EV_CLICK", {x: ev.clientX - rect.left, y: ev.clientY - rect.top}, gobj);
    };
    priv.listeners = [];
    if(gobj_read_bool_attr(gobj, "tooltip") || gobj_read_bool_attr(gobj, "with_click")) {
        priv.listeners.push(["pointermove", on_move], ["pointerdown", on_move], ["pointerleave", on_leave]);
    }
    if(gobj_read_bool_attr(gobj, "with_click")) {
        priv.listeners.push(["click", on_click]);
    }
    priv.listeners.forEach((pair) => {
        priv.$plot.addEventListener(pair[0], pair[1]);
    });
}

/************************************************************
 *   Destroy UI
 ************************************************************/
function destroy_ui(gobj)
{
    let priv = gobj.priv;

    if(priv.resize_observer) {
        priv.resize_observer.disconnect();
        priv.resize_observer = null;
    }
    if(priv.visible_observer) {
        priv.visible_observer.disconnect();
        priv.visible_observer = null;
    }
    if(priv.$plot && priv.listeners) {
        priv.listeners.forEach((pair) => {
            priv.$plot.removeEventListener(pair[0], pair[1]);
        });
    }
    priv.listeners = null;
    if(priv.$root && priv.$root.parentNode) {
        priv.$root.parentNode.removeChild(priv.$root);
    }
    if(gobj_read_bool_attr(gobj, "own_container")) {
        gobj_write_attr(gobj, "$container", null);
    }
    priv.$root = null;
    priv.$plot = null;
    priv.$base = null;
    priv.$overlay = null;
    priv.$empty = null;
    priv.$tip = null;
}

/************************************************************
 *  Ask for work in the next frame of the browser. However
 *  many times it is asked in a frame, the work is done once:
 *  the layout, the paint and the hit test are the cost of a
 *  chart, and a burst of rows must pay them once.
 *
 *  The frame is not an action: what was asked came through
 *  the machine, and this only says when it reaches the
 *  screen. With no frames (a test) it is done at once.
 ************************************************************/
function schedule(gobj, what)
{
    let priv = gobj.priv;

    priv.pending |= what;
    if(priv.raf) {
        return;
    }
    if(typeof requestAnimationFrame !== "function") {
        flush(gobj);
        return;
    }
    priv.raf = requestAnimationFrame(function() {
        priv.raf = 0;
        if(!gobj_is_destroying(gobj) && priv.$plot) {
            flush(gobj);
        }
    });
}

function flush(gobj)
{
    let priv = gobj.priv;

    if(priv.pending & PENDING_LAYOUT) {
        /*  Out of the screen: it stays pending until it comes in  */
        if(!priv.visible) {
            return;
        }
        priv.pending &= ~PENDING_LAYOUT;
        render(gobj);
        priv.pending |= PENDING_HOVER;
    }
    if(priv.pending & PENDING_HOVER) {
        priv.pending &= ~PENDING_HOVER;
        hover(gobj);
    }
}

/************************************************************
 *  What cannot be drawn is an ERROR, said ONCE: a chart fed
 *  row by row is laid out at each frame, and the bad row
 *  stays in its window. The same cause (its numbers aside: a
 *  window that slides moves the index of the row) is said
 *  again only after a scene that was drawn.
 ************************************************************/
function say_not_drawn(gobj, msg)
{
    let priv = gobj.priv;
    let cause = msg.replace(/\d+/g, "#");

    if(priv.not_drawn !== cause) {
        priv.not_drawn = cause;
        log_error(`${gobj_short_name(gobj)}: ${msg}`);
    }
}

/************************************************************
 *  The scene of the data in the box of this moment, with the
 *  ink of this moment, and its paint.
 ************************************************************/
function render(gobj)
{
    let priv = gobj.priv;
    let kind_name = gobj_read_str_attr(gobj, "kind");
    let kind = yui_chart_kind(kind_name);
    let options = gobj_read_attr(gobj, "options") || {};
    let unit = gobj_read_str_attr(gobj, "unit");

    priv.w = Math.floor(priv.$plot.clientWidth) || gobj_read_attr(gobj, "width");
    priv.h = gobj_read_attr(gobj, "height");
    priv.ink = yui_chart_ink();

    let marks = [];
    let data = priv.data;
    let not_drawn = "";
    if(!kind) {
        not_drawn = `no kind of chart '${kind_name}': ${yui_chart_kind_names().join(", ")}`;
    } else if(!is_empty(data)) {
        let fits = (kind.data === "object")? (typeof data === "object" && !Array.isArray(data)) : Array.isArray(data);
        if(!fits) {
            not_drawn = `the data of a '${kind_name}' is ${kind.data === "object"? "an object" : "an array"}`;
        } else {
            let env = yui_chart_env(priv.ink, i18next.language, options);
            env.memo = priv.memo;
            if(unit && options.unit === undefined) {
                options = Object.assign({}, options, {unit: unit});
            }
            try {
                marks = kind.layout(data, options, {w: priv.w, h: priv.h}, env) || [];
            } catch(e) {
                not_drawn = `cannot lay out the '${kind_name}': ${e}`;
                marks = [];
            }
        }
    }
    priv.marks = marks;
    if(not_drawn) {
        say_not_drawn(gobj, not_drawn);
    } else {
        priv.not_drawn = "";
    }

    let engine = gobj_read_str_attr(gobj, "engine");
    if(engine !== "svg" && engine !== "canvas") {
        /*  A chart fed row by row is painted many times a second: a
         *  canvas, with no DOM to make again at each one  */
        engine = (priv.live || yui_scene_count(marks) > CANVAS_OVER)? "canvas" : "svg";
    }
    let $base = base_layer(gobj, engine);
    if(engine === "canvas") {
        let dpr = (typeof devicePixelRatio === "number")? devicePixelRatio : 1;
        if(!yui_scene_paint_canvas($base, marks, priv.w, priv.h, dpr)) {
            /*  No 2d context (a document with no canvas): SVG then  */
            yui_scene_paint_svg(base_layer(gobj, "svg"), marks, priv.w, priv.h);
        }
    } else {
        yui_scene_paint_svg($base, marks, priv.w, priv.h);
    }
    priv.$empty.classList.toggle("is-hidden", marks.length > 0);
}

/************************************************************
 *  The layer of the data, of the engine asked for: the one
 *  there is, or a new one in its place.
 ************************************************************/
function base_layer(gobj, engine)
{
    let priv = gobj.priv;
    let tag = (engine === "canvas")? "canvas" : "svg";

    if(priv.$base && priv.$base.tagName.toLowerCase() === tag) {
        return priv.$base;
    }
    let $base = (tag === "canvas")? document.createElement("canvas") : document.createElementNS(SVG_NS, "svg");
    $base.setAttribute("class", "CHART_BASE");
    $base.setAttribute("aria-hidden", "true");
    if(priv.$base && priv.$base.parentNode) {
        priv.$base.parentNode.removeChild(priv.$base);
    }
    priv.$plot.insertBefore($base, priv.$overlay);
    priv.$base = $base;
    return $base;
}

/************************************************************
 *  The mark under the pointer: its focus in the layer over
 *  the data, and its datum in the box beside the pointer.
 ************************************************************/
function hover(gobj)
{
    let priv = gobj.priv;
    let hit = null;

    if(priv.pointer && priv.marks && priv.marks.length) {
        hit = yui_scene_hit(priv.marks, priv.pointer.x, priv.pointer.y, priv.ink);
    }
    let same = (hit && priv.hover && hit.mark === priv.hover.mark && hit.index === priv.hover.index);
    priv.hover = hit;
    if(!same) {
        yui_scene_paint_svg(priv.$overlay, hit? hit.focus : [], priv.w, priv.h);
        if(gobj_read_bool_attr(gobj, "with_click")) {
            priv.$plot.style.cursor = hit? "pointer" : "";
        }
    }
    if(!gobj_read_bool_attr(gobj, "tooltip")) {
        return;
    }
    if(!hit) {
        priv.$tip.classList.add("is-hidden");
        return;
    }
    if(!same) {
        fill_tooltip(priv.$tip, hit.d, priv.ink);
    }
    priv.$tip.classList.remove("is-hidden");
    place_tooltip(priv.$tip, priv.pointer.x, priv.pointer.y, priv.w, priv.h);
}

/************************************************************
 *  The box of a datum: its label, and its text or its rows
 *  ([name, value, colour]). All of it is data: text nodes.
 ************************************************************/
function fill_tooltip($tip, d, ink)
{
    $tip.textContent = "";
    $tip.style.background = ink.tooltip.background;
    $tip.style.color = ink.tooltip.text;
    $tip.style.borderColor = ink.tooltip.border;
    $tip.style.boxShadow = ink.tooltip.shadow;

    if(d.label) {
        $tip.appendChild(createElement2(['div', {class: 'CHART_TOOLTIP_HEAD'}, text_node(d.label)]));
    }
    let rows = Array.isArray(d.rows)? d.rows : (d.text? [["", d.text]] : []);
    for(let i = 0; i < rows.length; i++) {
        let $row = createElement2(['div', {class: 'CHART_TOOLTIP_ROW'}, []]);
        if(rows[i][2]) {
            let $swatch = createElement2(['span', {class: 'CHART_TOOLTIP_SWATCH'}, []]);
            $swatch.style.background = rows[i][2];
            $row.appendChild($swatch);
        }
        if(rows[i][0]) {
            $row.appendChild(createElement2(['span', {class: 'CHART_TOOLTIP_NAME'}, text_node(rows[i][0])]));
        }
        let $value = createElement2(['span', {class: 'CHART_TOOLTIP_VALUE'}, text_node(rows[i][1])]);
        if(!rows[i][0]) {
            $value.style.marginLeft = "0";
            $value.style.paddingLeft = "0";
        }
        $row.appendChild($value);
        $tip.appendChild($row);
    }
}

/************************************************************
 *  Beside the pointer, at the side where it fits.
 ************************************************************/
function place_tooltip($tip, x, y, w, h)
{
    let tw = $tip.offsetWidth || 0;
    let th = $tip.offsetHeight || 0;
    let left = x + 12;
    if(left + tw > w) {
        left = Math.max(0, x - 12 - tw);
    }
    let top = Math.max(0, Math.min(h - th, y - th - 8));
    $tip.style.left = left + "px";
    $tip.style.top = top + "px";
}

/************************************************************
 *  The data is another: what the kind worked out of the old
 *  one goes, and so does the datum under the pointer.
 ************************************************************/
function data_changed(gobj)
{
    let priv = gobj.priv;

    priv.memo = {};
    priv.hover = null;
    schedule(gobj, PENDING_LAYOUT);
}




                    /***************************
                     *      Actions
                     ***************************/




/******************************************************
 *  All the data of the chart, as its kind takes it:
 *
 *      kw: {data: [...] or {...}}
 *
 *  An array alone is taken as the data too, as
 *  C_YUI_UPLOT takes its rows.
 ******************************************************/
function ac_load_data(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let data = Array.isArray(kw)? kw : (kw? kw.data : null);

    priv.data = is_empty(data)? null : data;
    priv.live = false;
    gobj_change_state(gobj, priv.data? "ST_LOADED" : "ST_EMPTY");
    data_changed(gobj);
    return 0;
}

/******************************************************
 *  More rows for a chart of rows, and the oldest out:
 *
 *      kw: {
 *          rows: [row, ...]    after the ones it holds
 *          drop: N             rows to take off the front
 *                              first (0 when omitted)
 *      }
 *
 *  With the option `max_rows` the chart keeps that many
 *  and drops the oldest by itself. The rows are added to
 *  the array the chart was loaded with: it is the
 *  chart's from the load on.
 ******************************************************/
function ac_append_data(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let rows = kw? kw.rows : null;
    let drop = (kw && kw.drop !== undefined)? kw.drop : 0;
    let kind = yui_chart_kind(gobj_read_str_attr(gobj, "kind"));

    if(!Array.isArray(rows) || !Number.isInteger(drop) || drop < 0) {
        log_error(`${gobj_short_name(gobj)}: ${event} needs {rows: [...], drop: N}`);
        return -1;
    }
    if(!kind || kind.data !== "rows" || !Array.isArray(priv.data)) {
        log_error(`${gobj_short_name(gobj)}: ${event} to a chart that holds no rows ` +
            `(kind '${gobj_read_str_attr(gobj, "kind")}'): load it`);
        return -1;
    }
    if(drop > priv.data.length) {
        log_error(`${gobj_short_name(gobj)}: ${event} drops ${drop} rows of a chart ` +
            `that holds ${priv.data.length}: load it`);
        return -1;
    }

    let data = priv.data;
    for(let i = 0; i < rows.length; i++) {
        data.push(rows[i]);
    }
    let options = gobj_read_attr(gobj, "options") || {};
    if(Number.isInteger(options.max_rows) && options.max_rows > 0 && data.length - drop > options.max_rows) {
        drop = data.length - options.max_rows;
    }
    if(drop > 0) {
        data.splice(0, drop);
    }
    priv.live = true;
    data_changed(gobj);
    return 0;
}

/******************************************************
 *  Another kind, other options, or both:
 *
 *      kw: {kind: "donut", options: {inner: 0}}
 *
 *  The data stays: a kind that takes another data shows
 *  nothing, and says it in the log, until it is loaded.
 ******************************************************/
function ac_set_options(gobj, event, kw, src)
{
    let priv = gobj.priv;

    if(kw && kw.kind !== undefined) {
        if(!is_string(kw.kind) || !yui_chart_kind(kw.kind)) {
            log_error(`${gobj_short_name(gobj)}: no kind of chart '${kw.kind}': ${yui_chart_kind_names().join(", ")}`);
            return -1;
        }
        gobj_write_attr(gobj, "kind", kw.kind);
    }
    if(kw && kw.options !== undefined) {
        if(!kw.options || typeof kw.options !== "object" || Array.isArray(kw.options)) {
            log_error(`${gobj_short_name(gobj)}: ${event}: the options are an object`);
            return -1;
        }
        gobj_write_attr(gobj, "options", kw.options);
    }
    priv.memo = {};
    priv.hover = null;
    schedule(gobj, PENDING_LAYOUT);
    return 0;
}

/******************************************************
 *
 ******************************************************/
function ac_clear(gobj, event, kw, src)
{
    let priv = gobj.priv;

    priv.data = null;
    gobj_change_state(gobj, "ST_EMPTY");
    data_changed(gobj);
    return 0;
}

/******************************************************
 *  The container has another width.
 ******************************************************/
function ac_resize(gobj, event, kw, src)
{
    schedule(gobj, PENDING_LAYOUT);
    return 0;
}

/******************************************************
 *  The scheme changed: the ink is read at the layout.
 ******************************************************/
function ac_theme(gobj, event, kw, src)
{
    let priv = gobj.priv;

    priv.hover = null;
    schedule(gobj, PENDING_LAYOUT);
    return 0;
}

/******************************************************
 *  The language changed: the title, and the numbers and
 *  the moments of the scene.
 ******************************************************/
function ac_language_changed(gobj, event, kw, src)
{
    let priv = gobj.priv;

    refresh_language(priv.$root, t);
    priv.hover = null;
    schedule(gobj, PENDING_LAYOUT);
    return 0;
}

/******************************************************
 *  A click in the plot (`with_click`), at {x, y}: the
 *  mark there, if any, is published.
 ******************************************************/
function ac_click(gobj, event, kw, src)
{
    let priv = gobj.priv;

    if(!priv.marks || !priv.marks.length) {
        return 0;
    }
    let hit = yui_scene_hit(priv.marks, kw.x, kw.y, priv.ink);
    if(hit) {
        gobj_publish_event(gobj, "EV_MARK_CLICKED", {
            kind: gobj_read_str_attr(gobj, "kind"),
            datum: hit.d,
        });
    }
    return 0;
}




                    /***************************
                     *          FSM
                     ***************************/




/*---------------------------------------------*
 *          Global methods table
 *---------------------------------------------*/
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

    /*---------------------------------------------*
     *          States
     *---------------------------------------------*/
    const states = [
        ["ST_EMPTY", [
            ["EV_LOAD_DATA",            ac_load_data,           null],
            ["EV_SET_OPTIONS",          ac_set_options,         null],
            ["EV_CLEAR",                ac_clear,               null],
            ["EV_RESIZE",               ac_resize,              null],
            ["EV_THEME",                ac_theme,               null],
            ["EV_LANGUAGE_CHANGED",     ac_language_changed,    null],
            ["EV_CLICK",                ac_click,               null]
        ]],
        ["ST_LOADED", [
            ["EV_LOAD_DATA",            ac_load_data,           null],
            ["EV_APPEND_DATA",          ac_append_data,         null],
            ["EV_SET_OPTIONS",          ac_set_options,         null],
            ["EV_CLEAR",                ac_clear,               null],
            ["EV_RESIZE",               ac_resize,              null],
            ["EV_THEME",                ac_theme,               null],
            ["EV_LANGUAGE_CHANGED",     ac_language_changed,    null],
            ["EV_CLICK",                ac_click,               null]
        ]]
    ];

    /*---------------------------------------------*
     *          Events
     *---------------------------------------------*/
    const event_types = [
        ["EV_LOAD_DATA",            0],
        ["EV_APPEND_DATA",          0],
        ["EV_SET_OPTIONS",          0],
        ["EV_CLEAR",                0],
        ["EV_RESIZE",               0],
        ["EV_THEME",                0],
        ["EV_LANGUAGE_CHANGED",     0],
        ["EV_CLICK",                0],
        ["EV_MARK_CLICKED",         event_flag_t.EVF_OUTPUT_EVENT]
    ];

    __gclass__ = gclass_create(
        gclass_name,
        event_types,
        states,
        gmt,
        0,  // lmt,
        attrs_table,
        PRIVATE_DATA,
        0,  // authz_table,
        0,  // command_table,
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
function register_c_yui_chart()
{
    return create_gclass(GCLASS_NAME);
}

export { register_c_yui_chart };

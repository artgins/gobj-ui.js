/***********************************************************************
 *          c_yui_uplot.js
 *
 *          Graphics, Charts with uPlot
 *
 *          A moment uPlot writes -- a tick of a time axis, the reading of
 *          the legend -- is in the app's language with a clock of 24 hours
 *          (yui_uplot_time.js), and is written again on the shell's
 *          EV_LANGUAGE_CHANGED.
 *
 *          The values of the point under the cursor are also in a box
 *          beside the pointer, over the chart (yui_uplot_tooltip.js,
 *          7.34.1). The attribute `tooltip` turns it off; the legend
 *          stays as it is.
 *
 *          With the attribute `frame` (7.34.5) the chart wears the frame
 *          of every chart (yui_uplot_frame.js): its head -- the title,
 *          the unit, the button of its series -- over the plot, the
 *          legend folded until it is asked for, and the box beside the
 *          pointer only while the legend is folded. The frame goes into
 *          `$container`, and the button's EV_TOGGLE_SERIES comes to this
 *          gobj:
 *
 *              gobj_create_pure_child("rate", "C_YUI_UPLOT", {
 *                  $container: $box,
 *                  frame: yui_uplot_frame({
 *                      title: "records by second",     // a key
 *                      persist_id: "scenario-rate",
 *                  }),
 *              }, gobj);
 *
 *          The zoom on the time axis (yui_uplot_zoom.js, 7.34.6): a drag
 *          of the mouse, or a pinch of two fingers on a touch screen,
 *          and the zoom stays when new data comes (EV_LOAD_DATA,
 *          EV_APPEND_DATA), until a double click or a double tap. The
 *          attribute `zoom` turns that off: the drag of uPlot alone, and
 *          the data undoes it. A `range` of `scales.x` never stops a
 *          zoom: the chart wraps it (yui_uplot_zoomable_range()). On a
 *          touch screen a tap shows the values of the point, until the
 *          next tap (7.34.7).
 *
 *          Copyright (c) 2025-2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/

import {
    SDATA,
    SDATA_END,
    data_type_t,
    event_flag_t,
    gclass_create,
    createElement2,
    log_error,
    gobj_read_pointer_attr,
    gobj_parent,
    gobj_subscribe_event,
    gobj_unsubscribe_event,
    gobj_is_destroying,
    gobj_read_attr,
    gobj_read_str_attr,
    gobj_write_attr,
    gobj_write_bool_attr,
    gobj_read_bool_attr,
    is_string, gobj_short_name,
} from "@yuneta/gobj-js";

// Import uPlot
import uPlot from "uplot";
import "uplot/dist/uPlot.min.css";

import {yui_watch_theme} from "./yui_theme.js";
/*  The ink of the axes -- the X and the Y -- and the palette of the
 *  series, on both schemes: see yui_uplot_ink.js.  */
import {yui_uplot_axes, YUI_UPLOT_PALETTE} from "./yui_uplot_ink.js";
import {yui_uplot_fmt_date} from "./yui_uplot_time.js";
import {yui_uplot_tooltip} from "./yui_uplot_tooltip.js";
import {yui_uplot_zoom, yui_uplot_zoomable_range, yui_uplot_set_data} from "./yui_uplot_zoom.js";
import {yui_shell_of} from "./c_yui_shell.js";
import i18next from "i18next";


/***************************************************************
 *              Constants
 ***************************************************************/
const GCLASS_NAME = "C_YUI_UPLOT";

/***************************************************************
 *              Data
 ***************************************************************/
const attrs_table = [
SDATA(data_type_t.DTP_POINTER,  "subscriber",       0,  null,   "Subscriber of output events"),
SDATA(data_type_t.DTP_STRING,   "title",            0,  "",     "Chart title"),
SDATA(data_type_t.DTP_INTEGER,  "width",            0,  800,    "Chart width"),
SDATA(data_type_t.DTP_INTEGER,  "height",           0,  600,    "Chart height"),
SDATA(data_type_t.DTP_STRING,   "tm",               0,  "tm",   "Field time of record"),
SDATA(data_type_t.DTP_JSON,     "series",           0,  [{}],   "Data series"),
SDATA(data_type_t.DTP_JSON,     "axes",             0,  [{}],   "Chart axes"),
SDATA(data_type_t.DTP_JSON,     "scales",           0,  {},     "Chart scales"),
SDATA(data_type_t.DTP_JSON,     "data",             0,  [[]],   "Chart data"),
SDATA(data_type_t.DTP_JSON,     "colors",           0,  YUI_UPLOT_PALETTE,
    "Series colours, in order. The default palette clears 3:1 on both schemes and opens with the colour-blind-safe pair (blue, orange)"),
SDATA(data_type_t.DTP_BOOLEAN,  "tooltip",          0,  true,
    "The values of the point under the cursor in a box beside the pointer, over the chart. The legend stays as it is"),
SDATA(data_type_t.DTP_POINTER,  "frame",            0,  null,
    "The frame of the chart (yui_uplot_frame()): its head over the plot, the legend folded until asked for"),
SDATA(data_type_t.DTP_BOOLEAN,  "zoom",             0,  true,
    "The zoom of yui_uplot_zoom.js: a pinch of two fingers zooms on a touch screen, and a zoom of the person stays when new data comes, until a double click or a double tap. false: the drag of uPlot alone, undone by new data"),
SDATA(data_type_t.DTP_POINTER,  "$container",       0,  null,   "HTML container for the chart"),
SDATA(data_type_t.DTP_BOOLEAN,  "own_container",    0,  false,  "If true, container is gobj-managed"),
SDATA(data_type_t.DTP_POINTER,  "uplot",            0,  null,   "uPlot instance"),
SDATA(data_type_t.DTP_INTEGER,  "timeout_retry",    0,  5,      "Retry timeout (seconds)"),
SDATA(data_type_t.DTP_INTEGER,  "timeout_idle",     0,  5,      "Idle timeout (seconds)"),
SDATA_END()
];

let PRIVATE_DATA = {
    theme_observer: null,   /*  the DOM's data-theme, as an EV_THEME  */
    lang_shell: null,       /*  the shell whose EV_LANGUAGE_CHANGED we hear  */
    text_series: null,      /*  the ids of the series said to hold texts (say_texts)  */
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
    gobj.priv.text_series = new Set();
    build_ui(gobj);

    /*  A canvas does not restyle itself: the ink is read when uPlot
     *  DRAWS (yui_uplot_ink.js), so a theme change only has to reach the
     *  machine and ask for a redraw. Same wiring as the graphs.  */
    gobj.priv.theme_observer = yui_watch_theme(gobj);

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
    if(gobj.priv.theme_observer) {
        gobj.priv.theme_observer.disconnect();
        gobj.priv.theme_observer = null;
    }
    let uplot = gobj_read_attr(gobj, "uplot");
    if(uplot) {
        uplot.destroy();
        gobj_write_attr(gobj, "uplot", null);
    }
    destroy_ui(gobj);
}




                    /***************************
                     *      Local Methods
                     ***************************/




/************************************************************
 *   Build UI
 ************************************************************/
function build_ui(gobj)
{
    /*----------------------------------------------*
     *  Layout Schema
     *----------------------------------------------*/
    let frame = gobj_read_attr(gobj, "frame");
    let $container = gobj_read_attr(gobj, "$container");
    if(!$container) {
        $container = createElement2(
            ['div',
                {
                    class: 'C_YUI_UPLOT',
                    style: 'overflow:auto;'
                }
            ]
        );
        gobj_write_attr(gobj, "$container", $container);
        gobj_write_bool_attr(gobj, "own_container", true);
    }

    /*  The chart in its frame: the head over the plot  */
    let $plot = $container;
    let plugins = gobj_read_bool_attr(gobj, "tooltip")? [yui_uplot_tooltip()] : [];
    if(frame) {
        frame.bind(gobj, gobj_short_name(gobj));
        $container.appendChild(frame.$chart);
        $plot = frame.$plot;
        plugins = [frame.plugin({tooltip: gobj_read_bool_attr(gobj, "tooltip")})];
    }

    if(gobj_read_bool_attr(gobj, "zoom")) {
        plugins.push(yui_uplot_zoom());
    }

    /*  A `range` of the X that returns the chart's own window answered
     *  it to the span of a drag too, and the chart never zoomed  */
    let scales = gobj_read_attr(gobj, "scales");
    if(scales && scales.x && (typeof scales.x.range === "function" || Array.isArray(scales.x.range))) {
        scales = Object.assign({}, scales, {
            x: Object.assign({}, scales.x, {range: yui_uplot_zoomable_range(scales.x.range)})
        });
    }

    let uPlot_options = {
        /*  A frame has its own title, in its head  */
        title: frame? "" : gobj_read_attr(gobj, "title"),
        width: gobj_read_attr(gobj, "width"),
        height: gobj_read_attr(gobj, "height"),
        series: gobj_read_attr(gobj, "series"),
        axes: yui_uplot_axes(gobj_read_attr(gobj, "axes")),
        scales: scales,
        fmtDate: yui_uplot_fmt_date(() => i18next.language),
        plugins: plugins,
    };
    let uplot = new uPlot(
        uPlot_options,
        gobj_read_attr(gobj, "data"),
        $plot
    );
    gobj_write_attr(gobj, "uplot", uplot);

    /*  Responsive width: the `width` attr is only the initial /
     *  fallback value.  Track the container and resize uPlot to its
     *  real width so the chart never overflows a fluid card.  Height
     *  stays the configured value. */
    let fixed_height = gobj_read_attr(gobj, "height");
    function fit_to_container() {
        let w = $plot.clientWidth;
        if(w > 0) {
            uplot.setSize({width: w, height: fixed_height});
        }
    }
    fit_to_container();
    if(typeof ResizeObserver !== "undefined") {
        let ro = new ResizeObserver(function() {
            fit_to_container();
        });
        ro.observe($container);
        gobj.priv.resize_observer = ro;
    }
}

/************************************************************
 *   Destroy UI
 ************************************************************/
function destroy_ui(gobj)
{
    if(gobj.priv.resize_observer) {
        gobj.priv.resize_observer.disconnect();
        gobj.priv.resize_observer = null;
    }
    /*  The frame it put in the container goes with it  */
    let frame = gobj_read_attr(gobj, "frame");
    if(frame && frame.$chart && frame.$chart.parentNode) {
        frame.$chart.parentNode.removeChild(frame.$chart);
    }
    if(gobj_read_bool_attr(gobj, "own_container")) {
        let $container = gobj_read_attr(gobj, "$container");
        if($container) {
            if($container.parentNode) {
                $container.parentNode.removeChild($container);
            }
        }
    }
}

/************************************************************
 *  Function to draw rectangle mode
 ************************************************************/
function rectangle_path(u, sidx, i0, i1)
{
    let s      = u.series[sidx];
    let xdata  = u.data[0];
    let ydata  = u.data[sidx];
    let scaleX = 'x';
    let scaleY = s.scale;

    let stroke = new Path2D();
    stroke.moveTo(Math.round(xdata[0]), Math.round(ydata[0]));

    for (let i = i0; i <= i1 - 1; i++) {
        let x0 = Math.round(u.valToPos(xdata[i], scaleX, true));
        let y0 = Math.round(u.valToPos(ydata[i], scaleY, true));
        let x1 = Math.round(u.valToPos(xdata[i+1], scaleX, true));
        let y1 = Math.round(u.valToPos(ydata[i+1], scaleY, true));

        stroke.lineTo(x0, y0);
        stroke.lineTo(x1, y0);
    }

    let fill = new Path2D(stroke);

    let minY = Math.round(u.valToPos(u.scales[scaleY].min, scaleY, true));
    let minX = Math.round(u.valToPos(u.scales[scaleX].min, scaleX, true));
    let maxX = Math.round(u.valToPos(u.scales[scaleX].max, scaleX, true));

    fill.lineTo(maxX, minY);
    fill.lineTo(minX, minY);

    return {
        stroke,
        fill
    };
}

/************************************************************
 *  Function to draw bezierCurve mode
 ************************************************************/
function beziercurve_path(u, sidx, i0, i1)
{
    let s      = u.series[sidx];
    let xdata  = u.data[0];
    let ydata  = u.data[sidx];
    let scaleX = 'x';
    let scaleY = s.scale;

    let stroke = new Path2D();
    stroke.moveTo(xdata[0], ydata[0]);

    for (let i = i0; i <= i1 - 1; i++) {
        let x0 = u.valToPos(xdata[i], scaleX, true);
        let y0 = u.valToPos(ydata[i], scaleY, true);
        let x1 = u.valToPos(xdata[i+1], scaleX, true);
        let y1 = u.valToPos(ydata[i+1], scaleY, true);

        let midX = (x0 + x1) / 2;
        let midY = (y0 + y1) / 2;

        stroke.bezierCurveTo(midX, y0, midX, y1, x1, y1);
    }

    let fill = new Path2D(stroke);

    let minY = u.valToPos(u.scales[scaleY].min, scaleY, true);
    let minX = u.valToPos(u.scales[scaleX].min, scaleX, true);
    let maxX = u.valToPos(u.scales[scaleX].max, scaleX, true);

    fill.lineTo(maxX, minY);
    fill.lineTo(minX, minY);

    return {
        stroke,
        fill,
    };
}




                    /***************************
                     *      Actions
                     ***************************/




/******************************************************
 *  The value of a series in a row, as uPlot takes it: a
 *  number or null as they come, "on" and "off" as 1 and 0.
 *  Any other text is 0, and is counted in `texts` ({id:
 *  {count, first}}) for say_texts().
 ******************************************************/
function series_value(value, id, texts)
{
    if(is_string(value)) {
        let word = value.toLowerCase();
        if(word === "on") {
            value = 1;
        } else if(word === "off") {
            value = 0;
        } else {
            let text = texts.get(id);
            if(text) {
                text.count++;
            } else {
                texts.set(id, {count: 1, first: value});
            }
            value = 0;
        }
    }
    return value;
}

/******************************************************
 *  A series with texts where numbers go is an ERROR, one
 *  for all its values, said once: the rows of a feed bring
 *  one each. It is said again after a load that brought
 *  the series with no text.
 ******************************************************/
function say_texts(gobj, uplot, texts, is_load)
{
    let said = gobj.priv.text_series;

    for(let idx=1; idx<uplot.series.length; idx++) {
        let id = uplot.series[idx].id;
        let text = texts.get(id);
        if(!text) {
            if(is_load) {
                said.delete(id);
            }
            continue;
        }
        if(!said.has(id)) {
            said.add(id);
            log_error(`${gobj_short_name(gobj)}: series '${id}': ` +
                `${text.count} ${text.count === 1? "value is" : "values are"} text and no number, ` +
                `drawn as 0, the first '${text.first.slice(0, 40)}'`);
        }
    }
}

/******************************************************
 *
 ******************************************************/
function ac_load_data(gobj, event, kw, src)
{
    let uplot = gobj_read_attr(gobj, "uplot");

    if(!kw.length) {
        uplot.setData([]);
        return -1;
    }

    let tm = gobj_read_str_attr(gobj, "tm");

    let data = [];
    let texts = new Map();
    let max_series = uplot.series.length;

    for (let idx=0; idx < max_series; idx++) {
        data[idx]=[];
    }
    for (let i=0; i<kw.length; i++) {
        data[0].push(kw[i][tm]);

        for(let idx=1 ; idx<uplot.series.length; idx++) {
            let serie = uplot.series[idx];
            data[idx].push(series_value(kw[i][serie.id], serie.id, texts));
        }
    }
    say_texts(gobj, uplot, texts, true);

    /*  A zoom of the person stays (yui_uplot_zoom.js)  */
    yui_uplot_set_data(uplot, data);

    // create click handlers for cursor points
    let pts = Array.from(uplot.root.querySelectorAll(".cursor-pt"));

    pts.forEach(function(pt, i) {
        pt.onclick = function(e) {
            let seriesIdx = i+1;
            let dataIdx = uplot.cursor.idx;
            let xVal = uplot.data[        0][dataIdx];
            let yVal = uplot.data[seriesIdx][dataIdx];

            let xPos = uplot.valToPos(xVal, 'x');
            let yPos = uplot.valToPos(yVal, 'y');

            let heart = document.createElement("div");
            heart.classList.add("heart");
            heart.style.left = xPos + "px";
            heart.style.top = yPos + "px";
            uplot.root.querySelector(".over").appendChild(heart);
        };
    });

    return 0;
}

/******************************************************
 *  More rows for the chart that EV_LOAD_DATA filled, and
 *  the oldest ones out: a chart that follows a window of
 *  time gets its next row without its whole history being
 *  turned into columns again.
 *
 *      kw: {
 *          rows: [row, ...]    as the rows of EV_LOAD_DATA,
 *                              after the ones the chart holds
 *          drop: N             points to take off the front
 *                              first (0 when omitted)
 *      }
 *
 *  The values go through what EV_LOAD_DATA puts them
 *  through. It is for the host that knows what the chart
 *  holds: the chart must hold one column per series (it
 *  was loaded, and no series was added or deleted since)
 *  and at least `drop` points, or the event is refused,
 *  loudly, and nothing changes: load it again.
 ******************************************************/
function ac_append_data(gobj, event, kw, src)
{
    let uplot = gobj_read_attr(gobj, "uplot");
    let rows = kw? kw.rows : null;
    let drop = (kw && kw.drop !== undefined)? kw.drop : 0;

    if(!Array.isArray(rows) || !Number.isInteger(drop) || drop < 0) {
        log_error(`${gobj_short_name(gobj)}: ${event} needs {rows: [...], drop: N}`);
        return -1;
    }

    let data = uplot.data;
    let max_series = uplot.series.length;
    if(!Array.isArray(data) || data.length !== max_series) {
        log_error(`${gobj_short_name(gobj)}: ${event} on a chart of ${max_series - 1} series ` +
            `that holds ${Array.isArray(data)? data.length - 1 : 0} columns of data: load it first`);
        return -1;
    }
    for(let idx=0; idx<max_series; idx++) {
        if(!Array.isArray(data[idx]) || data[idx].length !== data[0].length) {
            log_error(`${gobj_short_name(gobj)}: ${event} on a chart whose columns ` +
                `are not of one length: load it first`);
            return -1;
        }
    }
    if(drop > data[0].length) {
        log_error(`${gobj_short_name(gobj)}: ${event} drops ${drop} points of a chart ` +
            `that holds ${data[0].length}: load it first`);
        return -1;
    }

    let tm = gobj_read_str_attr(gobj, "tm");
    /*  New columns, not the chart's own changed in place: uPlot keeps
     *  the ones it was given.  */
    let next = [];
    let texts = new Map();
    for(let idx=0; idx<max_series; idx++) {
        next[idx] = drop? data[idx].slice(drop) : data[idx].slice();
    }
    for(let i=0; i<rows.length; i++) {
        next[0].push(rows[i][tm]);
        for(let idx=1; idx<max_series; idx++) {
            let serie = uplot.series[idx];
            next[idx].push(series_value(rows[i][serie.id], serie.id, texts));
        }
    }
    say_texts(gobj, uplot, texts, false);
    yui_uplot_set_data(uplot, next);

    return 0;
}

/******************************************************
 *
 ******************************************************/
function ac_add_serie(gobj, event, kw, src)
{
    let uplot = gobj_read_attr(gobj, "uplot");

    let idx;
    for(idx=0 ; idx<uplot.series.length; idx++) {
        let serie = uplot.series[idx];
        if(serie.id && serie.id === kw.id) {
            log_error("Serie '" + kw.id + "' already exists");
            return -1;
        }
    }
    let colors = gobj_read_attr(gobj, "colors");
    if(!Array.isArray(colors) || !colors.length) {
        colors = YUI_UPLOT_PALETTE;
    }
    /*  `idx` counts uPlot's series, and series[0] is the X AXIS -- so
     *  the first line drawn was taking colours[1] and the palette's
     *  opener, the blue of the colour-blind-safe pair, was never used
     *  by anybody. The data series are counted from zero here.
     *
     *  And it wraps around instead of falling back to one fixed
     *  colour: the old fallback was `Orange`, 1.97:1 on a white page,
     *  and it was what every series past the fourth got.  */
    let color = colors[Math.max(0, idx - 1) % colors.length];
    /*  Only when the host gave none: uPlot takes a stroke or a fill
     *  that is a FUNCTION (or a gradient) too, and kw_get_str() logs
     *  a value that is not a string (gobj-js 7.25.5, as C does).  */
    if(kw.stroke === undefined) {
        kw.stroke = color.stroke;
    }
    if(kw.fill === undefined) {
        kw.fill = color.fill;
    }
    //kw["paths"] = beziercurve_path; //rectangle_path;
    uplot.addSeries(kw);
    return 0;
}

/******************************************************
 *   The scheme changed: the ink functions answer the new
 *   one already, the canvas is what has to be painted again.
 ******************************************************/
function ac_theme(gobj, event, kw, src)
{
    let uplot = gobj_read_attr(gobj, "uplot");
    if(!uplot) {
        return 0;
    }
    try {
        uplot.redraw();
    } catch(e) {
        log_error(`${gobj_short_name(gobj)}: cannot redraw the chart: ${e}`);
    }
    return 0;
}

/******************************************************
 *   The language changed: the ticks of a time axis and the
 *   reading of the legend ask for it when they are written,
 *   so they are written again.
 ******************************************************/
function ac_language_changed(gobj, event, kw, src)
{
    let uplot = gobj_read_attr(gobj, "uplot");
    if(!uplot) {
        return 0;
    }
    try {
        uplot.redraw(true, true);
        uplot.setLegend(null, false);
    } catch(e) {
        log_error(`${gobj_short_name(gobj)}: cannot redraw the chart: ${e}`);
    }
    return 0;
}

/******************************************************
 *   The button of the series of the frame: the legend
 *   open, or folded (and the box beside the pointer with
 *   it, folded).
 ******************************************************/
function ac_toggle_series(gobj, event, kw, src)
{
    let frame = gobj_read_attr(gobj, "frame");
    if(!frame) {
        log_error(`${gobj_short_name(gobj)}: ${event} to a chart with no frame`);
        return -1;
    }
    frame.toggle();
    return 0;
}

/******************************************************
 *
 ******************************************************/
function ac_del_serie(gobj, event, kw, src)
{
    let uplot = gobj_read_attr(gobj, "uplot");

    for(let idx=1; idx<uplot.series.length; idx++) {
        let serie = uplot.series[idx];
        if(serie.id && serie.id === kw.id) {
            uplot.delSeries(idx);
            let data = uplot.data.splice(idx, 1);
            if(data.length===1) {
                data = [[]];
            }
            uplot.setData(data);
            return 0;
        }
    }
    //log_error("Serie '" + kw.id + "' not found");
    return -1;
}

/******************************************************
 *
 ******************************************************/
function ac_clear(gobj, event, kw, src)
{
    let uplot = gobj_read_attr(gobj, "uplot");
    uplot.setData([[]]);
    for(let idx=uplot.series.length-1; idx>0; idx--) {
        uplot.delSeries(idx);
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
        ["ST_IDLE", [
            ["EV_LOAD_DATA",            ac_load_data,           null],
            ["EV_APPEND_DATA",          ac_append_data,         null],
            ["EV_ADD_SERIE",            ac_add_serie,           null],
            ["EV_DEL_SERIE",            ac_del_serie,           null],
            ["EV_CLEAR",                ac_clear,               null],
            ["EV_TOGGLE_SERIES",        ac_toggle_series,       null],
            ["EV_THEME",                ac_theme,               null],
            ["EV_LANGUAGE_CHANGED",     ac_language_changed,    null]
        ]]
    ];

    /*---------------------------------------------*
     *          Events
     *---------------------------------------------*/
    const event_types = [
        ["EV_LOAD_DATA",            0],
        ["EV_APPEND_DATA",          0],
        ["EV_ADD_SERIE",            0],
        ["EV_DEL_SERIE",            0],
        ["EV_CLEAR",                0],
        ["EV_TOGGLE_SERIES",        0],
        ["EV_THEME",                0],
        ["EV_LANGUAGE_CHANGED",     0]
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
function register_c_yui_uplot()
{
    return create_gclass(GCLASS_NAME);
}

export { register_c_yui_uplot };

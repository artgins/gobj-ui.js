/***********************************************************************
 *          yui_uplot_zoom.js
 *
 *      The zoom of a chart of uPlot on its time axis (the X): with the
 *      mouse, with the fingers, and while new data comes.
 *
 *      uPlot zooms with a drag of the mouse, and with nothing else. Three
 *      things undid that zoom or left it out:
 *
 *          - A chart that gives its X scale a `range` that returns its own
 *            window (`range: () => [first, last]`) never zoomed: uPlot
 *            passes the span of a drag through that `range`, and the
 *            function answered the window. yui_uplot_zoomable_range()
 *            wraps such a `range`: the window when uPlot asks for the span
 *            of the data, the span of the person when it is a zoom.
 *          - New data undid the zoom: setData() puts the X back on the
 *            data, so a live chart lost the zoom at its next reading.
 *            yui_uplot_set_data() loads the data and keeps the zoom.
 *          - A touch screen had no zoom: a drag of a finger scrolls the
 *            page, and uPlot reads no touch. The plugin yui_uplot_zoom()
 *            adds two gestures over the plot:
 *              * two fingers: pinch to zoom, move them to pan. The values
 *                under the fingers stay under them;
 *              * a double tap: back to all the data, as a double click.
 *            One finger does what it did: the page scrolls, and a tap
 *            puts the cursor there.
 *
 *      A zoom of the person (a drag, a pinch) stays until a double click,
 *      a double tap, or a pinch that opens wider than all the data.
 *      Anything else that sets the X (uPlot's double click, a load of the
 *      data with setData(), a setScale() of the app) ends it.
 *
 *      C_YUI_UPLOT does all of it by itself (attribute `zoom`, default
 *      true; its `scales.x.range` is wrapped always). A uPlot built by the
 *      app takes the three:
 *
 *          import {yui_uplot_zoom, yui_uplot_zoomable_range, yui_uplot_set_data}
 *              from "@yuneta/gobj-ui/src/yui_uplot_zoom.js";
 *
 *          let u = new uPlot({...,
 *              scales: {x: {time: true, range: yui_uplot_zoomable_range(() => [first, last])}},
 *              plugins: [yui_uplot_zoom()],
 *          }, data, $el);
 *          yui_uplot_set_data(u, next_data);       // not u.setData(next_data)
 *
 *      The zoom is a VIEW of uPlot's scale, as uPlot's own drag is: the
 *      gestures change no state of any gobj, so they do not go through an
 *      FSM. Over the plot `touch-action` is `pan-x pan-y`: the browser
 *      scrolls with one finger, and leaves the pinch and the double tap to
 *      the chart. No key of i18n, no CSS.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/

/*  Two fingers nearer than this: their span is too small to read  */
const MIN_FINGERS_PX = 16;

/*  A tap: shorter than this, and moved less than TAP_SLOP_PX  */
const TAP_MS = 300;
const TAP_SLOP_PX = 10;

/*  A double tap: the second tap this soon after the first, this near  */
const DOUBLE_TAP_MS = 300;
const DOUBLE_TAP_PX = 30;

/*  The state of the zoom of each chart  */
const __zooms__ = new WeakMap();

/************************************************************
 *  The same span: what uPlot set is what was asked, give
 *  or take the rounding of a number of float.
 ************************************************************/
function same_span(a_min, a_max, b_min, b_max)
{
    const tolerance = Math.abs(b_max - b_min) * 1e-9;
    return Math.abs(a_min - b_min) <= tolerance && Math.abs(a_max - b_max) <= tolerance;
}

/************************************************************
 *  A `range` of the X scale that a zoom can narrow.
 *
 *  `range` is the one of the chart: a function (u, min, max)
 *  -> [min, max], or a fixed [min, max]. uPlot calls the
 *  range of the X with the span it wants: the span of the
 *  data when it fits the X to the data (at the start, at a
 *  setData(), at a double click), and the span of the
 *  person when it is a zoom. The first goes to `range`, the
 *  second is answered as it is.
 ************************************************************/
function yui_uplot_zoomable_range(range)
{
    const of_chart = (typeof range === "function")? range : () => range;
    return function(u, min, max, key) {
        const xs = (u && Array.isArray(u.data))? u.data[0] : null;
        const n = xs? xs.length : 0;
        if(min == null || max == null || n === 0) {
            return of_chart(u, min, max, key);
        }
        /*  The span of the data. With one point uPlot spans a day after
         *  it: only its start is the data's  */
        if(min === xs[0] && (max === xs[n - 1] || n === 1)) {
            return of_chart(u, min, max, key);
        }
        return [min, max];
    };
}

/************************************************************
 *  The person zoomed this chart, and the zoom stands.
 ************************************************************/
function yui_uplot_zoomed(u)
{
    const st = __zooms__.get(u);
    return !!(st && st.zoomed);
}

/************************************************************
 *  New data for the chart, with the zoom of the person kept.
 *  A chart with no zoom (or with no plugin) is loaded as
 *  setData() does: its X fits the data.
 ************************************************************/
function yui_uplot_set_data(u, data)
{
    const st = __zooms__.get(u);
    if(!st || !st.zoomed) {
        u.setData(data);
        return;
    }
    const zoom = {min: u.scales.x.min, max: u.scales.x.max};
    st.expect = zoom;
    u.batch(function() {
        u.setData(data);
        u.setScale("x", zoom);
    });
}

/************************************************************
 *  Zoom to [min, max], as the person asked. The X before
 *  the first zoom is kept as its home: a pinch that opens
 *  wider than it goes back to all the data.
 ************************************************************/
function zoom_to(u, st, min, max)
{
    if(!st.zoomed && !st.expect) {
        st.home = {min: u.scales.x.min, max: u.scales.x.max};
    }
    st.expect = {min, max};
    u.setScale("x", {min, max});
}

/************************************************************
 *  Back to all the data: what a double click of uPlot does.
 ************************************************************/
function zoom_back(u, st)
{
    st.expect = null;
    st.pinch = null;
    u.setData(u.data);
}

/************************************************************
 *  Where a touch is, in the pixels of the plot.
 ************************************************************/
function touch_x(u, touch)
{
    return touch.clientX - u.over.getBoundingClientRect().left;
}

/************************************************************
 *  The touches over the plot.
 ************************************************************/
function on_touch_start(u, st, ev)
{
    if(ev.touches.length === 2) {
        const p1 = touch_x(u, ev.touches[0]);
        const p2 = touch_x(u, ev.touches[1]);
        st.pinch = {
            v1: u.posToVal(p1, "x"),
            v2: u.posToVal(p2, "x"),
            home: st.zoomed? st.home : {min: u.scales.x.min, max: u.scales.x.max},
        };
        st.tap = null;
        st.last_tap = null;
        return;
    }
    if(ev.touches.length === 1) {
        const t = ev.touches[0];
        st.tap = {x: t.clientX, y: t.clientY, at: ev.timeStamp};
        return;
    }
    st.tap = null;
}

function on_touch_move(u, st, ev)
{
    if(st.tap && ev.touches.length === 1) {
        const t = ev.touches[0];
        if(Math.abs(t.clientX - st.tap.x) > TAP_SLOP_PX || Math.abs(t.clientY - st.tap.y) > TAP_SLOP_PX) {
            st.tap = null;      // a scroll, not a tap
        }
    }
    if(!st.pinch || ev.touches.length !== 2) {
        return;
    }
    const p1 = touch_x(u, ev.touches[0]);
    const p2 = touch_x(u, ev.touches[1]);
    if(Math.abs(p2 - p1) < MIN_FINGERS_PX) {
        return;
    }
    /*  The values that were under the fingers stay under them  */
    const per_px = (st.pinch.v2 - st.pinch.v1) / (p2 - p1);
    if(!(per_px > 0)) {
        return;     // the fingers crossed
    }
    /*  The width of the plot, as uPlot maps it  */
    const width = u.valToPos(u.scales.x.max, "x") - u.valToPos(u.scales.x.min, "x");
    const min = st.pinch.v1 - p1 * per_px;
    const max = min + width * per_px;
    const home = st.pinch.home;
    if(max - min >= home.max - home.min) {
        if(st.zoomed) {
            zoom_back(u, st);
        }
        return;
    }
    zoom_to(u, st, min, max);
}

function on_touch_end(u, st, ev)
{
    if(ev.touches.length < 2) {
        st.pinch = null;
    }
    if(ev.touches.length !== 0 || !st.tap || ev.changedTouches.length !== 1) {
        st.tap = null;
        return;
    }
    const t = ev.changedTouches[0];
    const tap = st.tap;
    st.tap = null;
    if(ev.timeStamp - tap.at > TAP_MS) {
        st.last_tap = null;
        return;
    }
    const last = st.last_tap;
    if(last && ev.timeStamp - last.at <= DOUBLE_TAP_MS &&
            Math.abs(t.clientX - last.x) <= DOUBLE_TAP_PX && Math.abs(t.clientY - last.y) <= DOUBLE_TAP_PX) {
        st.last_tap = null;
        if(st.zoomed) {
            zoom_back(u, st);
        }
        return;
    }
    st.last_tap = {x: t.clientX, y: t.clientY, at: ev.timeStamp};
}

/************************************************************
 *  The plugin.
 ************************************************************/
function yui_uplot_zoom()
{
    return {
        hooks: {
            init: [
                function(u) {
                    let st = {
                        zoomed: false,      // the person zoomed, and it stands
                        expect: null,       // the span of a zoom of the person, set and not yet seen
                        home: null,         // the X before the zoom
                        pinch: null,
                        tap: null,
                        last_tap: null,
                        listeners: [],
                    };
                    __zooms__.set(u, st);
                    u.over.style.touchAction = "pan-x pan-y";
                    for(const [type, fn] of [
                        ["touchstart", on_touch_start],
                        ["touchmove", on_touch_move],
                        ["touchend", on_touch_end],
                        ["touchcancel", on_touch_end],
                    ]) {
                        const listener = function(ev) {
                            fn(u, st, ev);
                        };
                        u.over.addEventListener(type, listener, {passive: true});
                        st.listeners.push([type, listener]);
                    }
                }
            ],
            /*  The end of a drag: uPlot sets the selection, then the X  */
            setSelect: [
                function(u) {
                    const st = __zooms__.get(u);
                    const drag = u.cursor && u.cursor.drag;
                    if(!st || !(u.select.width > 0) || !drag || drag.setScale === false || drag.x === false) {
                        return;
                    }
                    if(!st.zoomed && !st.expect) {
                        st.home = {min: u.scales.x.min, max: u.scales.x.max};
                    }
                    st.expect = {
                        min: u.posToVal(u.select.left, "x"),
                        max: u.posToVal(u.select.left + u.select.width, "x"),
                    };
                }
            ],
            setScale: [
                function(u, key) {
                    const st = __zooms__.get(u);
                    if(!st || key !== "x") {
                        return;
                    }
                    const sc = u.scales.x;
                    st.zoomed = !!(st.expect && same_span(sc.min, sc.max, st.expect.min, st.expect.max));
                    st.expect = null;
                    if(!st.zoomed) {
                        st.home = null;
                    }
                }
            ],
            destroy: [
                function(u) {
                    const st = __zooms__.get(u);
                    if(!st) {
                        return;
                    }
                    for(const [type, listener] of st.listeners) {
                        u.over.removeEventListener(type, listener);
                    }
                    __zooms__.delete(u);
                }
            ],
        }
    };
}

export {
    yui_uplot_zoom,
    yui_uplot_zoomable_range,
    yui_uplot_set_data,
    yui_uplot_zoomed,
};

/***********************************************************************
 *          yui_chart_ink.js
 *
 *      The ink of a chart of C_YUI_CHART, on both schemes.
 *
 *      The text, the grid and the palette are the ones of the uPlot
 *      charts (yui_uplot_ink.js), so a chart of either gclass on one
 *      page looks like the other. What is added here:
 *
 *          states      the colour of a STATE, by name: "ok", "warn",
 *                      "down", "info", "none". A datum says its state
 *                      and never its colour, so a state has one colour
 *                      in every chart of every app
 *          ramp        a sequential ramp of RAMP_STEPS colours, from
 *                      "nothing" to "the most", for a heatmap. It is
 *                      QUANTIZED on purpose: a canvas fills every cell
 *                      of one colour in one path
 *          track       the ground of a bar, a ring or a gauge
 *          surface     the page under the chart: the ring that parts
 *                      a mark from the ones under it
 *
 *      Read when a chart is laid out, never kept: a change of the theme
 *      lays the chart out again.
 *
 *          import {yui_chart_ink} from "@yuneta/gobj-ui/src/yui_chart_ink.js";
 *
 *          let ink = yui_chart_ink();
 *          ink.states.down     // "#d1344b"
 *          ink.ramp[15]        // the most
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {yui_is_dark} from "./yui_theme.js";
import {
    yui_uplot_grid_ink,
    yui_uplot_tooltip_ink,
    YUI_UPLOT_PALETTE,
} from "./yui_uplot_ink.js";

const RAMP_STEPS = 16;

/*  The two ends of the ramp, as [r, g, b]: the low end is close to the
 *  page of its scheme, the high end is the blue of the palette pushed
 *  away from it.  */
const RAMP_LIGHT = [[226, 234, 248], [22, 66, 140]];
const RAMP_DARK = [[26, 38, 60], [150, 196, 255]];

/************************************************************
 *  The ramp between two colours, RAMP_STEPS of them.
 ************************************************************/
function build_ramp(ends)
{
    let ramp = [];
    for(let i = 0; i < RAMP_STEPS; i++) {
        let k = i / (RAMP_STEPS - 1);
        let r = Math.round(ends[0][0] + (ends[1][0] - ends[0][0]) * k);
        let g = Math.round(ends[0][1] + (ends[1][1] - ends[0][1]) * k);
        let b = Math.round(ends[0][2] + (ends[1][2] - ends[0][2]) * k);
        ramp.push(`rgb(${r},${g},${b})`);
    }
    return ramp;
}

const RAMPS = {
    light: build_ramp(RAMP_LIGHT),
    dark: build_ramp(RAMP_DARK),
};

/*  With no prototype: a state is data, and one named "constructor" has no
 *  colour, like any name that is not here.  */
function build_states(none)
{
    return Object.assign(Object.create(null), {
        ok:     "#2f8f4e",
        warn:   "#b8620a",
        down:   "#d1344b",
        info:   "#2f6fd0",
        none:   none,
    });
}

const STATES = {
    light: build_states("#9aa1ad"),
    dark: build_states("#6b7482"),
};

const PALETTE = YUI_UPLOT_PALETTE.map((c) => c.stroke);

/************************************************************
 *  The ink of a chart, for the scheme of this moment.
 ************************************************************/
function yui_chart_ink()
{
    let dark = yui_is_dark();
    return {
        dark:       dark,
        text:       dark? "#e8eaed" : "#2e333d",
        muted:      dark? "#aab2bf" : "#555b66",
        grid:       yui_uplot_grid_ink(),
        track:      dark? "rgba(199,205,216,0.16)" : "rgba(46,51,61,0.10)",
        surface:    dark? "#14161a" : "#ffffff",
        palette:    PALETTE,
        states:     dark? STATES.dark : STATES.light,
        ramp:       dark? RAMPS.dark : RAMPS.light,
        tooltip:    yui_uplot_tooltip_ink(),
    };
}

/************************************************************
 *  The colour of an item: the one it names, the one of its
 *  state, or the one of its place in the palette.
 ************************************************************/
function yui_chart_color(item, idx, ink)
{
    if(item && typeof item.color === "string" && item.color) {
        return item.color;
    }
    if(item && typeof item.state === "string" && ink.states[item.state]) {
        return ink.states[item.state];
    }
    return ink.palette[idx % ink.palette.length];
}

export {
    yui_chart_ink,
    yui_chart_color,
    RAMP_STEPS,
};

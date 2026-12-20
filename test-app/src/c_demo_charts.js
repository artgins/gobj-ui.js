/***********************************************************************
 *          c_demo_charts.js
 *
 *      C_DEMO_CHARTS — every kind of chart of C_YUI_CHART, one tile
 *      each, from the samples of chart_samples.js; then the charts that
 *      show what it costs: one fed twenty times a second, a line of
 *      200,000 rows, 100,000 dots, a heatmap of 40,000 cells and a grid
 *      of 10,000 nodes.
 *
 *      A chart takes its kind and its options as attributes and its
 *      data by event (EV_LOAD_DATA {data}; EV_APPEND_DATA {rows} for
 *      the live one). Every tile has `with_click`, so a click on a mark
 *      comes here as EV_MARK_CLICKED and its datum is written under the
 *      lead. Fully offline.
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
    gobj_create_pure_child, gobj_start, gobj_send_event,
    createElement2,
    refresh_language,
    gobj_stop_children,
    set_timeout_periodic,
    clear_timeout,
} from "@yuneta/gobj-js";

import {text_node} from "@yuneta/gobj-ui/src/yui_text.js";

import {lead_block} from "./demo_lead.js";
import {CHART_SAMPLES, T0, rng, cpu_rows, scatter_items, grid_items} from "./chart_samples.js";

import {t} from "i18next";


/***************************************************************
 *              Constants
 ***************************************************************/
const GCLASS_NAME = "C_DEMO_CHARTS";

const LIVE_ROWS = 400;
const LIVE_PERIOD = 50;     /*  msec: twenty rows a second  */


/***************************************************************
 *              Attrs
 ***************************************************************/
const attrs_table = [
SDATA(data_type_t.DTP_POINTER,  "subscriber",   0,  null,    "Subscriber of output events"),

SDATA(data_type_t.DTP_STRING,   "title",        0,  "Charts", "Card title"),
SDATA(data_type_t.DTP_STRING,   "lead",         0,  "",      "Explanatory paragraph"),
SDATA(data_type_t.DTP_POINTER,  "$container",   0,  null,    "Root HTMLElement (shell contract)"),
SDATA_END()
];

let PRIVATE_DATA = {
    gobj_timer: null,
    live: null,         /*  the chart fed by the timer  */
    live_tm: 0,
    live_value: 50,
    live_random: null,
    seq: 0,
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

    priv.gobj_timer = gobj_create_pure_child("live", "C_TIMER", {}, gobj);
    priv.live_random = rng(99);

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
    let priv = gobj.priv;
    let $c = gobj_read_attr(gobj, "$container");
    let $body = $c? $c.querySelector(".DEMO_CHARTS_BODY") : null;
    if(!$body) {
        log_error(`${GCLASS_NAME}: no body for the charts`);
        return;
    }

    CHART_SAMPLES.forEach((section) => {
        let $grid = add_section($body, section.section);
        section.charts.forEach((sample) => {
            add_chart(gobj, $grid, sample);
        });
    });

    /*----------------------------------------------*
     *  What it costs
     *----------------------------------------------*/
    let $grid = add_section($body, "live and large");

    let rows = cpu_rows(LIVE_ROWS, 1);
    priv.live_tm = rows[rows.length - 1].tm;
    priv.live_value = rows[rows.length - 1].cpu;
    priv.live = add_chart(gobj, $grid, {
        kind: "line", title: "twenty rows a second", unit: "%",
        options: {area: true, last_label: true, y_min: 0, y_max: 100, max_rows: LIVE_ROWS},
        data: rows,
    });
    add_chart(gobj, $grid, {
        kind: "line", title: "a line of 200,000 rows", unit: "%",
        options: {y_min: 0, y_max: 100, width: 1},
        data: cpu_rows(200000, 1),
    });
    add_chart(gobj, $grid, {
        kind: "scatter", title: "100,000 dots",
        options: {x_label: "size (kB)", y_label: "latency (ms)"},
        data: scatter_items(100000),
    });
    add_chart(gobj, $grid, {kind: "heatmap", title: "a heatmap of 40,000 cells", data: large_heatmap()});
    add_chart(gobj, $grid, {kind: "status_grid", title: "10,000 nodes", data: grid_items(10000)});

    refresh_language($c, t);

    gobj_start(priv.gobj_timer);
    set_timeout_periodic(priv.gobj_timer, LIVE_PERIOD);
}

/***************************************************************
 *          Framework Method: Stop
 ***************************************************************/
function mt_stop(gobj)
{
    let priv = gobj.priv;

    clear_timeout(priv.gobj_timer);
    /*  What this wrapper started, it stops  */
    gobj_stop_children(gobj);
    priv.live = null;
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
 *  Build the card: header + the body the sections go into.
 ***************************************************************/
function build_ui(gobj)
{
    let title = gobj_read_attr(gobj, "title") || "Charts";
    let lead  = gobj_read_attr(gobj, "lead")  || "";

    let head = [
        ["h1", {class: "DEMO_TITLE title is-3 mb-2", i18n: title}, title]
    ];
    if(lead) {
        head.push(...lead_block(lead));
    }

    let $c = createElement2(
        ["div", {class: "C_DEMO_CHARTS DEMO_CARD view-card"}, [
            ["div", {class: "DEMO_HEAD"}, head],
            ["pre", {class: "DEMO_CHARTS_CLICKED DEMO_META is-size-7", i18n: "click a mark of a chart"}, "click a mark of a chart"],
            ["div", {class: "DEMO_CHARTS_BODY"}, []]
        ]]
    );
    gobj_write_attr(gobj, "$container", $c);
    refresh_language($c, t);
}

/***************************************************************
 *  A section: its name over the grid of its charts.
 ***************************************************************/
function add_section($body, name)
{
    let $grid = createElement2(["div", {class: "DEMO_CHARTS_GRID"}, []]);
    $body.appendChild(createElement2(["h2", {class: "DEMO_CHARTS_SECTION", i18n: name}, name]));
    $body.appendChild($grid);
    return $grid;
}

/***************************************************************
 *  A tile: the chart of a sample, loaded.
 ***************************************************************/
function add_chart(gobj, $grid, sample)
{
    let priv = gobj.priv;

    let $tile = createElement2(["div", {class: "DEMO_CHARTS_TILE box"}, [
        ["span", {class: "DEMO_CHARTS_KIND tag is-light is-family-monospace"}, text_node(sample.kind)]
    ]]);
    $grid.appendChild($tile);

    let chart = gobj_create_pure_child(
        `chart_${++priv.seq}_${sample.kind}`,
        "C_YUI_CHART",
        {
            $container: $tile,
            kind: sample.kind,
            title: sample.title,
            unit: sample.unit || "",
            options: sample.options || {},
            height: sample.height || 170,
            with_click: true,
        },
        gobj
    );
    gobj_start(chart);
    gobj_send_event(chart, "EV_LOAD_DATA", {data: sample.data}, gobj);
    return chart;
}

/***************************************************************
 *  100 rows of 400 cells.
 ***************************************************************/
function large_heatmap()
{
    let values = [];
    for(let i = 0; i < 100; i++) {
        let row = [];
        for(let j = 0; j < 400; j++) {
            row.push(Math.round(50 + 50 * Math.sin(i / 9 + j / 60) * Math.cos(j / 31)));
        }
        values.push(row);
    }
    return {values: values};
}




                    /***************************
                     *      Actions
                     ***************************/




/***************************************************************
 *  The next row of the live chart. It keeps LIVE_ROWS of them
 *  (its option `max_rows`): the oldest goes by itself.
 ***************************************************************/
function ac_timeout_periodic(gobj, event, kw, src)
{
    let priv = gobj.priv;

    if(!priv.live) {
        return 0;
    }
    priv.live_tm += 1;
    priv.live_value = Math.min(94, Math.max(6,
        priv.live_value + (priv.live_random() - 0.5) * 7 + (50 - priv.live_value) * 0.01));
    gobj_send_event(priv.live, "EV_APPEND_DATA", {
        rows: [{tm: priv.live_tm, cpu: Math.round(priv.live_value * 10) / 10}],
    }, gobj);
    return 0;
}

/***************************************************************
 *  A mark of a chart was clicked: its datum, as it came.
 ***************************************************************/
function ac_mark_clicked(gobj, event, kw, src)
{
    let $c = gobj_read_attr(gobj, "$container");
    let $out = $c? $c.querySelector(".DEMO_CHARTS_CLICKED") : null;
    if($out) {
        /*  Data now, not a key: the next change of language leaves it  */
        $out.removeAttribute("data-i18n");
        $out.textContent = JSON.stringify(kw, null, 4);
    }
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
            ["EV_TIMEOUT_PERIODIC",     ac_timeout_periodic,    null],
            ["EV_MARK_CLICKED",         ac_mark_clicked,        null]
        ]]
    ];

    const event_types = [
        ["EV_TIMEOUT_PERIODIC",     0],
        ["EV_MARK_CLICKED",         0]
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
function register_c_demo_charts()
{
    return create_gclass(GCLASS_NAME);
}

export {register_c_demo_charts};

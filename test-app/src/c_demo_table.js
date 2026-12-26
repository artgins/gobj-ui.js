/***********************************************************************
 *          c_demo_table.js
 *
 *      C_DEMO_TABLE — a table of a view, made with yui_table_create():
 *      a filter on every column, the paginator, tags that filter their
 *      column, a summary whose chips filter the table, and the record
 *      of a row in a window. "refresh" gives it new rows, and its place
 *      stays. No backend: the rows are made here.
 *
 *      Tabulator must be created in mt_start (not mt_create): the shell
 *      appends the view's $container to the stage and only then calls
 *      gobj_start, so the mount node is in the document by mt_start.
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
    gobj_unsubscribe_event,
    gobj_send_event,
    createElement2,
    refresh_language,
} from "@yuneta/gobj-js";

import {lead_block} from "./demo_lead.js";

import {t} from "i18next";

import {yui_shell_of} from "@yuneta/gobj-ui/src/c_yui_shell.js";
import {yui_table_create, yui_table_set_data, yui_table_language_changed, yui_table_destroy,
    yui_summary_chip, yui_summary_refresh} from "@yuneta/gobj-ui/src/yui_table.js";
import {yui_text_filter} from "@yuneta/gobj-ui/src/yui_table_standard.js";
import {text_node} from "@yuneta/gobj-ui/src/yui_text.js";

import "tabulator-tables/dist/css/tabulator.min.css";
import "tabulator-tables/dist/css/tabulator_bulma.css";
import "@yuneta/gobj-ui/src/tabulator.css";   // shared theme fixes (dark, active row)


/***************************************************************
 *              Constants
 ***************************************************************/
const GCLASS_NAME = "C_DEMO_TABLE";

/*  Inline sample data — pretend these are managed yunos on a node. */
const SAMPLE_YUNOS = [
    {role: "mqtt_broker",   name: "broker^main",    version: "7.7.2",  status: "running"},
    {role: "yuno_agent",    name: "agent^local",    version: "7.7.2",  status: "running"},
    {role: "emailsender",   name: "email^out",      version: "7.6.7",  status: "stopped"},
    {role: "treedb",        name: "treedb^graph",   version: "7.7.2",  status: "running"},
    {role: "prot_http_sr",  name: "http^public",    version: "7.7.1",  status: "running"},
    {role: "logcenter",     name: "logs^central",   version: "7.5.13", status: "paused"},
];
const SAMPLE_COUNT = 90;
const SAMPLE_CAUSE = "The yuno does not connect to its control center: the name of the host has no address";

/*  The states: their name (an i18n key) and their color  */
const STATUS_COLORS = {running: "is-success", stopped: "is-danger", paused: "is-warning"};


/***************************************************************
 *              Attrs
 ***************************************************************/
const attrs_table = [
SDATA(data_type_t.DTP_POINTER,  "subscriber",   0,  null,   "Subscriber of output events"),

SDATA(data_type_t.DTP_STRING,   "title",        0,  "Table", "Card title"),
SDATA(data_type_t.DTP_STRING,   "lead",         0,  "",      "Explanatory paragraph"),
SDATA(data_type_t.DTP_POINTER,  "$container",   0,  null,    "Root HTMLElement (shell contract)"),
SDATA_END()
];

let PRIVATE_DATA = {
    tabulator: null,
    rows:      [],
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
    let priv = gobj.priv;

    let $c = gobj_read_attr(gobj, "$container");
    priv.rows = sample_rows();
    priv.tabulator = yui_table_create($c.querySelector(".DEMO_TABLE_EL"), {
        columns:    make_columns,
        data:       priv.rows,
        persist_id: "demo_yunos",
        row_class:  "DEMO_TABLE_ROW",
        $summary:   $c.querySelector(".DEMO_TABLE_SUMMARY"),
        record:     {gobj: gobj, logical_class: "DEMO_YUNO_RECORD", title_of: (row) => row.name},
        settings:   {initialSort: [{column: "id", dir: "asc"}]},
    });
    draw_summary(gobj);

    /*  A widget's own chrome carries no key an attribute could reach, so
     *  it does not follow refresh_language(): the view re-renders it on
     *  the shell's EV_LANGUAGE_CHANGED, which means subscribing to it.  */
    let shell = yui_shell_of(gobj);
    if(shell) {
        gobj_subscribe_event(shell, "EV_LANGUAGE_CHANGED", {}, gobj);
    }
}

/***************************************************************
 *          Framework Method: Stop
 ***************************************************************/
function mt_stop(gobj)
{
    let priv = gobj.priv;

    let shell = yui_shell_of(gobj);
    if(shell) {
        gobj_unsubscribe_event(shell, "EV_LANGUAGE_CHANGED", {}, gobj);
    }
    priv.tabulator = yui_table_destroy(priv.tabulator);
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
 *  The rows of now: the cpu of each yuno changes
 ***************************************************************/
function sample_rows()
{
    let rows = [];
    for(let i = 0; i < SAMPLE_COUNT; i++) {
        let yuno = SAMPLE_YUNOS[i % SAMPLE_YUNOS.length];
        rows.push({
            ...yuno,
            id:   i + 1,
            name: `${yuno.name}-${i + 1}`,
            cpu:  yuno.status === "running" ? Math.floor(Math.random() * 100) : 0,
            cause: i < SAMPLE_COUNT - 6 ? "" : SAMPLE_CAUSE
        });
    }
    return rows;
}

/***************************************************************
 *  The columns, given again in each language
 ***************************************************************/
function make_columns()
{
    return [
        {field: "id",      width: 90,   hozAlign: "right", sorter: "number", title: t("#")},
        {field: "role",    minWidth: 150, title: t("role")},
        {field: "name",    minWidth: 170, title: t("name")},
        {field: "version", minWidth: 150, title: t("version"),
            formatter: (cell) => createElement2(["span", {class: "tag"}, text_node(cell.getValue())])},
        {field: "cpu",     minWidth: 150, hozAlign: "right", sorter: "number", title: t("cpu"),
            formatter: (cell) => createElement2(["span", {}, `${cell.getValue()} %`])},
        {field: "status",  minWidth: 150, title: t("status"), formatter: status_formatter,
            headerFilterFunc: yui_text_filter((row) => t(/* i18n: data */ row.status))},
        {field: "cause",   minWidth: 170, title: t("cause"),    // all its text, in as many lines as it needs
            cssClass: "yui-cell-wrap", variableHeight: true},
    ];
}

/***************************************************************
 *  A colored tag for each status
 ***************************************************************/
function status_formatter(cell)
{
    let status = cell.getValue();
    return createElement2(
        ["span", {class: `tag ${STATUS_COLORS[status]} is-light`}, t(/* i18n: data */ status)]);
}

/***************************************************************
 *  How many yunos in each status: each chip shows its rows
 ***************************************************************/
function draw_summary(gobj)
{
    let priv = gobj.priv;
    let $summary = gobj_read_attr(gobj, "$container").querySelector(".DEMO_TABLE_SUMMARY");

    $summary.replaceChildren(...Object.keys(STATUS_COLORS).map((status) => {
        let count = priv.rows.filter((row) => row.status === status).length;
        let text = `${count} ${t(/* i18n: data */ status)}`;
        return createElement2(yui_summary_chip(`tag ${STATUS_COLORS[status]} is-light`,
            {status: t(/* i18n: data */ status)}, text, text));
    }));
    yui_summary_refresh(priv.tabulator);
}

/***************************************************************
 *  The language changed: the table, and the summary
 ***************************************************************/
function ac_language_changed(gobj, event, kw, src)
{
    yui_table_language_changed(gobj.priv.tabulator);
    draw_summary(gobj);
    return 0;
}

/***************************************************************
 *  New rows: the page, the filters and the scroll stay
 ***************************************************************/
function ac_refresh(gobj, event, kw, src)
{
    let priv = gobj.priv;

    priv.rows = sample_rows();
    yui_table_set_data(priv.tabulator, priv.rows);
    draw_summary(gobj);
    return 0;
}

/***************************************************************
 *  Build the card: header + a full-height Tabulator holder.
 ***************************************************************/
function build_ui(gobj)
{
    let title = gobj_read_attr(gobj, "title") || "Table";
    let lead  = gobj_read_attr(gobj, "lead")  || "";

    let head = [
        ["h1", {class: "DEMO_TITLE title is-3 mb-2", i18n: title}, title]
    ];
    if(lead) {
        head.push(...lead_block(lead));
    }

    let $c = createElement2(
        ["div", {class: "C_DEMO_TABLE DEMO_CARD view-card"}, [
            ["div", {class: "DEMO_HEAD"}, head],
            ["div", {class: "DEMO_TABLE_TOOLS buttons mb-2"}, [
                ["button", {
                    class: "DEMO_TABLE_REFRESH button",
                    title: t("refresh"), "data-i18n-title": "refresh",
                    "aria-label": t("refresh"), "data-i18n-aria-label": "refresh"
                }, [["i", {class: "yi-arrows-rotate", "aria-hidden": "true"}]], {
                    click: function(evt) {
                        evt.stopPropagation();
                        gobj_send_event(gobj, "EV_REFRESH", {}, gobj);
                    }
                }],
                ["div", {class: "DEMO_TABLE_SUMMARY tags mb-0"}, []]
            ]],
            ["div", {class: "DEMO_TABLE_HOLDER", style: "flex:1; min-height:0;"},
                [["div", {class: "DEMO_TABLE_EL"}]]
            ]
        ]]
    );
    gobj_write_attr(gobj, "$container", $c);

    refresh_language($c, t);
}




                    /***************************
                     *      Actions
                     ***************************/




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
            ["EV_LANGUAGE_CHANGED", ac_language_changed, null],
            ["EV_REFRESH",          ac_refresh,          null]
        ]]
    ];

    const event_types = [
        ["EV_LANGUAGE_CHANGED", 0],
        ["EV_REFRESH",          0]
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
function register_c_demo_table()
{
    return create_gclass(GCLASS_NAME);
}

export {register_c_demo_table};

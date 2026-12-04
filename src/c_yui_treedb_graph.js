/***********************************************************************
 *          c_yui_treedb_graph.js
 *
 *          Manage treedb topics with graphs
 *
 *          This gclass manages the communication between backend and graph gobj.
 *
 *          Copyright (c) 2021 Niyamaka.
 *          Copyright (c) 2025-2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {
    SDATA,
    SDATA_END,
    data_type_t,
    kw_flag_t,
    event_flag_t,
    sdata_flag_t,
    gclass_create,
    log_error,
    gobj_read_pointer_attr,
    gobj_parent,
    gobj_subscribe_event,
    gobj_name,
    clean_name,
    gobj_read_attr,
    gobj_write_attr,
    gobj_send_event,
    gobj_publish_event,
    gobj_find_service,
    createElement2,
    sprintf,
    kw_get_int,
    is_string,
    is_array,
    kw_get_str,
    kw_get_dict_value,
    gobj_short_name,
    gobj_read_str_attr,
    gobj_read_integer_attr,
    gobj_destroy,
    json_object_update,
    is_object,
    gobj_create_service,
    kwid_find_one_record,
    json_object_size,
    kw_set_dict_value,
    kw_clone_by_keys,
    treedb_get_field_desc,
    treedb_decoder_fkey,
    gobj_write_str_attr,
    gobj_write_bool_attr,
    gobj_command,
    msg_iev_get_stack,
    kw_get_dict,
    gobj_hsdata,
    msg_iev_write_key,
    log_warning,
    trace_json,
    json_object_update_missing,
    gobj_start,
    gobj_stop,
    gobj_is_running,
    gobj_current_state,
    is_gobj,
    gobj_is_destroying,
    log_info,
    trace_msg,
    refresh_language,
    gobj_unsubscribe_event,
    str_in_list,
    delete_from_list,
    gobj_save_persistent_attrs,
    gobj_read_bool_attr,
    json_size,
    escapeHtml,
    safeSrc,
    gclass_find_by_name,
    gobj_stop_children,
} from "@yuneta/gobj-js";


import {attach_clear, refresh_clear} from "./yui_inputs.js";
import {text_node} from "./yui_text.js";
import {register_c_g6_nodes_tree} from "./c_g6_nodes_tree.js";
import {yui_toolbar, yui_toolbar_icon, YUI_TOOLBAR_ICON_SIZE} from "./yui_toolbar.js";
import {
    removeChildElements,
    disableElements,
    enableElements,
    set_submit_state,
    set_active_state,
    set_pressed_state,
} from "./lib_graph.js";
import {find_by_id} from "./yui_selector.js";
import {sent_by_transport} from "./sent_by_transport.js";
import {yui_shell_show_error, yui_shell_show_modal} from "./shell_modals.js";
import {yui_shell_of, yui_shell_set_sub_routes, yui_shell_navigate, yui_shell_previous_route}
    from "./c_yui_shell.js";

import {t} from "i18next";

/***************************************************************
 *              Constants
 ***************************************************************/
const GCLASS_NAME = "C_YUI_TREEDB_GRAPH";

/***************************************************************
 *              Data
 ***************************************************************/
const attrs_table = [
/*---------------- Public Attributes ----------------*/
SDATA(data_type_t.DTP_POINTER,  "subscriber",       0,  null,   "Subscriber of output events"),
SDATA(data_type_t.DTP_LIST,     "operation_modes",  0,
'["reading", "operation", "writing", "edition"]',
"Available **permission** or behaviour modes. These operation modes are required to be accomplish by the graph handler (G6 child). TODO permissions must match treedb permissions."),
SDATA(data_type_t.DTP_BOOLEAN,  "with_treedb_tables",0, false,  "Include treedb tables"),
SDATA(data_type_t.DTP_INTEGER,  "expand_depth",     0,  1,      "Levels of the treedb open when it loads, until the reader steps (`fold_level`): 1 = the roots alone (the default), 2 = the roots and their children. Forwarded to the G6 child"),
SDATA(data_type_t.DTP_INTEGER,  "fold_page_size",   0,  24,     "Children of one hook shown per page in the graph; a `+N` chip opens the next page. Forwarded to the G6 child"),

/*---------------- Forwarded to the G6 child (its own defaults) ----------------*/
/*  Options the ENGINE has always had and no host could reach: this view
 *  creates the child, so an option it does not forward is an option that
 *  does not exist. The defaults repeat the child's -- a host that says
 *  nothing gets exactly what it got before.  */
SDATA(data_type_t.DTP_INTEGER,  "minimap_min_nodes", 0, 10,    "Show the minimap from this many nodes on (0 = never). Forwarded to the G6 child"),
SDATA(data_type_t.DTP_BOOLEAN,  "with_gridline",    0,  true,  "Draw the grid under the graph. Forwarded to the G6 child"),
SDATA(data_type_t.DTP_BOOLEAN,  "with_fullscreen",  0,  true,  "Offer the full-screen button. Forwarded to the G6 child"),
SDATA(data_type_t.DTP_BOOLEAN,  "with_toolbar",     0,  true,  "Float the camera toolbar over the canvas. Forwarded to the G6 child"),
SDATA(data_type_t.DTP_STRING,   "toolbar_position", 0,  "right-top", "Where that toolbar floats: top-left, top-right, bottom-left, bottom-right, left-top, right-top. Forwarded to the G6 child"),
SDATA(data_type_t.DTP_BOOLEAN,  "confirm_delete_node", 0, true, "Ask before deleting a node. Forwarded to the G6 child"),
SDATA(data_type_t.DTP_BOOLEAN,  "confirm_unlink_edge", 0, true, "Ask before unlinking an edge. Forwarded to the G6 child"),

/*---------------- User last selections  ----------------*/
SDATA(data_type_t.DTP_STRING,   "operation_mode",   sdata_flag_t.SDF_PERSIST, "reading", "Current operation mode (internal behaviour or role). Changed by the user trough the gui."),
SDATA(data_type_t.DTP_STRING,   "layout",           sdata_flag_t.SDF_PERSIST, "", "Current graph layout. User preference. Changed by the user through the gui."),
SDATA(data_type_t.DTP_LIST,     "hidden_topics",    sdata_flag_t.SDF_PERSIST, "[]", "Topics hidden from the graph (legend). User preference, per treedb"),
SDATA(data_type_t.DTP_STRING,   "main_topic",       sdata_flag_t.SDF_PERSIST, "", "The topic the tree hangs from; empty = deduced by the graph. User preference, per treedb"),
SDATA(data_type_t.DTP_LIST,     "loose_topics",     sdata_flag_t.SDF_PERSIST, "[]", "Topics whose LOOSE records (no parent) are shown. User preference, per treedb"),
SDATA(data_type_t.DTP_STRING,   "node_mode",        sdata_flag_t.SDF_PERSIST, "expanded", "How the records are drawn: `expanded` = the cards with their pills and ports, `compact` = one-line pills with the name, `shape` = coloured figures, the topology alone. User preference"),
SDATA(data_type_t.DTP_STRING,   "edge_shape",       sdata_flag_t.SDF_PERSIST, "curved", "How the edges are drawn: `curved` or `elbow` (the bus of an org chart). User preference"),
SDATA(data_type_t.DTP_BOOLEAN,  "node_labels",      sdata_flag_t.SDF_PERSIST, true, "A `shape` node says its name under its figure. User preference"),
SDATA(data_type_t.DTP_DICT,     "camera",           sdata_flag_t.SDF_PERSIST, "{}", "Where the reader left the viewport: {zoom, x, y}. Handed to the engine on creation and written back when a move settles, so the graph opens where it was left. User preference, per treedb"),
SDATA(data_type_t.DTP_INTEGER,  "fold_level",       sdata_flag_t.SDF_PERSIST, 0, "The level of the MAIN tree the toolbar's stepper stands on: 1 = the main topic's roots, N = N-1 levels under them; 0 = never stepped, `expand_depth`. Handed to the engine on creation, so the graph opens at the level it was left. User preference, per treedb"),

/*---------------- Remote Connection ----------------*/
SDATA(data_type_t.DTP_POINTER,  "gobj_remote_yuno", 0,  null,   "Remote Yuno to request data"),
SDATA(data_type_t.DTP_STRING,   "treedb_name",      0,  null,   "Remote service treedb name"),
SDATA(data_type_t.DTP_DICT,     "descs",            0,  null,   "Descriptions of topics obtained"),
SDATA(data_type_t.DTP_BOOLEAN,  "system",           0,  false,  "Manage system topics (true) or user topics (false)"),
SDATA(data_type_t.DTP_BOOLEAN,  "readonly",         0,  false,  "The whole treedb is read-only: the graph drops its `edition` mode (the only one that draws write affordances) and refuses every write event. Set it when this yuno is not the MASTER of the treedb's tranger -- only the master can write, and the yuno answers 'READ-ONLY' to a write since SDK 7.13.0 (ask `treedb-info`)"),
SDATA(data_type_t.DTP_STRING,   "back_route",       0,  "",     "Optional hash route for a '← topics' button back to the topics grid (host-supplied; empty = no button)"),
SDATA(data_type_t.DTP_STRING,   "base_route",       0,  "",     "This view's base route (host-supplied); used to declare its per-topic focus sub-routes to the site map (ROUTING.md contributor)."),
SDATA(data_type_t.DTP_DICT,     "records",          0,  "{}",   "Data of topics"),
SDATA(data_type_t.DTP_LIST,     "topics",           0,  "[]",   "List of topic objects"),

/*---------------- Sub-container ----------------*/
SDATA(data_type_t.DTP_POINTER,  "$container",       0,  null,   "Container element"),
SDATA(data_type_t.DTP_STRING,   "href",             0,  "",     "Tab href"),
SDATA(data_type_t.DTP_STRING,   "label",            0,  "",     "Tab label"),
SDATA(data_type_t.DTP_STRING,   "image",            0,  "",     "Tab image"),
SDATA(data_type_t.DTP_STRING,   "icon",             0,  "yi-hexagon-nodes", "Tab icon"),

/*---------------- Particular Attributes ----------------*/
SDATA(data_type_t.DTP_POINTER,  "hook_data_viewer",     0,  null,   "GClass Manager/Viewer of hook data"),
SDATA(data_type_t.DTP_BOOLEAN,  "is_pinhold_window",    0,  false,  "Select default: window or container panel"),

SDATA(data_type_t.DTP_STRING,   "wide",                 0,  "40px", "Height of header"),
SDATA(data_type_t.DTP_STRING,   "padding",              0,  "m-1",  "Padding or margin value"),
SDATA(data_type_t.DTP_STRING,   "canvas_id",            0,  "",     "Canvas ID"),

SDATA_END()
];

let PRIVATE_DATA = {
    $container:         null,
    treedb_name:        "",
    gobj_remote_yuno:   null,
    descs:              null,
    topics:             [],
    records:            {},
    gobj_nodes_tree:    null,
    find_timer:         null,       // rate-limits the find box (see make_toolbar)
    focus_topic:        "",         // topic the graph is focused on (marks the legend)
    gobj_treedb_tables: null,
    hook_data_viewer:   null,
    json_gobj:          null,   /*  C_YUI_JSON viewer of the raw tranger (or null)  */
    json_win:           null,   /*  C_YUI_WINDOW hosting it, desktop (or null)  */
    json_modal:         null,   /*  shell modal hosting it, mobile (or null)  */
    drills_in_flight:   null,   /*  Set of the viewer's drilled paths sent, not answered  */
    with_treedb_tables: false,
    canvas_id:          null,
    operation_mode:     null,
    layout:             null,
    _topics_subscribed: {},
    _legend_state:      null,   /*  the engine's last EV_LEGEND_STATE  */
    _find_result:       null,   /*  ...and its last EV_FIND_RESULT  */
    _links_subscribed:  false,  /*  EV_TREEDB_NODE_LINKED/UNLINKED (treedb-wide)  */
    parent_rereads:     null,   /*  Map of the linked parents being read again (reread_linked_parent)  */
    reread_seq:         0,      /*  ...and the number of the last of those requests  */

    is_pinhold_window:  false, // inherited of v6, todo review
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

    /*  The drills of the raw-json viewer sent and not yet answered:
     *  answered on the disconnect edge (answer_drills_in_flight).  */
    priv.drills_in_flight = new Set();
    priv.parent_rereads = new Map();

    /*
     *  CHILD subscription model
     */
    let subscriber = gobj_read_pointer_attr(gobj, "subscriber");
    if(!subscriber) {
        subscriber = gobj_parent(gobj);
    }
    gobj_subscribe_event(gobj, null, {}, subscriber);

    if(!priv.treedb_name) {
        log_error(`${gobj_name(gobj)} -> treedb_name not configured`);
    }

    /*
     *  `edition` is the ONLY mode that draws write affordances, and the
     *  mode is a PERSISTED user preference: a graph that was left in
     *  edition on a master would come back in edition on a replica.
     *  Fall back to `reading` before the G6 child is born with it.
     */
    if(gobj_read_bool_attr(gobj, "readonly") && priv.operation_mode === "edition") {
        gobj_write_str_attr(gobj, "operation_mode", "reading");
    }

    /*
     *  set canvas_id, before build_ui()
     */
    let canvas_id = clean_name(gobj_name(gobj)) + "-canvas";
    gobj_write_attr(gobj, "canvas_id", canvas_id);

    /*
     *  Build UI
     */
    let $container = build_ui(gobj);

    /*
     *  Get canvas container
     */
    let $container_canvas = find_by_id($container, priv.canvas_id);

    priv.gobj_nodes_tree = gobj_create_service(
        `${gobj_name(gobj)}-g6`,
        "C_G6_NODES_TREE",
        {
            $container: $container_canvas,
            subscriber: gobj,
            gobj_remote_yuno: priv.gobj_remote_yuno,
            treedb_name: priv.treedb_name,
            topics: priv.topics,
            operation_mode: priv.operation_mode,
            layout: priv.layout,
            // TODO review if needed
            // topics_style: priv.topics_style,
            with_treedb_tables: priv.with_treedb_tables,
            hook_port_position: "bottom",
            fkey_port_position: "top",
            expand_depth: gobj_read_integer_attr(gobj, "expand_depth"),
            fold_level: gobj_read_integer_attr(gobj, "fold_level"),
            fold_page_size: gobj_read_integer_attr(gobj, "fold_page_size"),
            minimap_min_nodes: gobj_read_integer_attr(gobj, "minimap_min_nodes"),
            with_gridline: gobj_read_bool_attr(gobj, "with_gridline"),
            with_fullscreen: gobj_read_bool_attr(gobj, "with_fullscreen"),
            with_toolbar: gobj_read_bool_attr(gobj, "with_toolbar"),
            toolbar_position: gobj_read_str_attr(gobj, "toolbar_position"),
            confirm_delete_node: gobj_read_bool_attr(gobj, "confirm_delete_node"),
            confirm_unlink_edge: gobj_read_bool_attr(gobj, "confirm_unlink_edge"),
            hidden_topics: gobj_read_attr(gobj, "hidden_topics") || [],
            main_topic: gobj_read_str_attr(gobj, "main_topic") || "",
            loose_topics: gobj_read_attr(gobj, "loose_topics") || [],
            node_mode: gobj_read_str_attr(gobj, "node_mode") || "expanded",
            node_labels: gobj_read_bool_attr(gobj, "node_labels"),
            edge_shape: gobj_read_str_attr(gobj, "edge_shape") || "curved",
            camera: gobj_read_attr(gobj, "camera") || {},
        },
        gobj
    );

    /*
     *  Populate layout dropdown from child's available layouts
     */
    populate_nodes_tree_options(gobj);

    /*
     *  Treedb tables at start
     */
    if(priv.with_treedb_tables) {
        // priv.gobj_treedb_tables = gobj_create_service( TODO
        //     "", // TODO build_name(self, "Topics"),
        //     "Ui_treedb_tables", // TODO
        //     {
        //         subscriber: gobj,
        //         with_treedb_tables: priv.with_treedb_tables,
        //         // hook_data_viewer: Ui_hook_viewer_popup, TODO
        //         gobj_remote_yuno: priv.gobj_remote_yuno,
        //         treedb_name: priv.treedb_name,
        //         topics: priv.topics,
        //     },
        //     gobj
        // );
    }
}

/***************************************************************
 *          Framework Method: Writing
 ***************************************************************/
function mt_writing(gobj, path)
{
    let priv = gobj.priv;
}

/***************************************************************
 *          Framework Method: Start
 ***************************************************************/
function mt_start(gobj)
{
    let priv = gobj.priv;

    /*  The legend is built from the engine's EV_LEGEND_STATE, which
     *  arrives after a reconcile and not when the language changes:
     *  a chip's title says an ACTION (show / hide this topic), and
     *  the strip would keep the old language until somebody folded
     *  something. The keys travel in `data-i18n-title` too, so this
     *  is the belt to that pair of braces -- and it is what repaints
     *  the counted line of the find box, which has no key at all.  */
    let shell = yui_shell_of(gobj);
    if(shell) {
        gobj_subscribe_event(shell, "EV_LANGUAGE_CHANGED", {}, gobj);
    }

    if(priv.gobj_nodes_tree) {
        gobj_start(priv.gobj_nodes_tree);
    }
    if(priv.gobj_treedb_tables) {
        gobj_start(priv.gobj_treedb_tables);
    }

    request_treedb_descs(gobj);

    return 0;
}

/***************************************************************
 *          Framework Method: Stop
 ***************************************************************/
function mt_stop(gobj)
{
    let shell = yui_shell_of(gobj);
    if(shell) {
        yui_shell_set_sub_routes(shell, gobj_read_str_attr(gobj, "base_route"), null);
        gobj_unsubscribe_event(shell, "EV_LANGUAGE_CHANGED", {}, gobj);
    }
    close_json_viewer(gobj);
    gobj_stop_children(gobj);
}

/***************************************************************
 *          Framework Method: Destroy
 ***************************************************************/
function mt_destroy(gobj)
{
    let priv = gobj.priv;
    /*  The find box rate-limits itself with a timer; a view torn down
     *  between the keystroke and the send would fire an event into a
     *  destroyed gobj. */
    if(priv.find_timer) {
        clearTimeout(priv.find_timer);
        priv.find_timer = null;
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
    let priv = gobj.priv;

    /*----------------------------------------------*
     *  Layout Schema
     *----------------------------------------------*/
    let padding = gobj_read_attr(gobj, "padding");
    let $toolbar = make_toolbar(gobj);
    refresh_node_shape_buttons(gobj, $toolbar);

    /*  The back link is pinned in the row, BEFORE the toolbar, so the
     *  toolbar's horizontal scroll never carries it off-screen. */
    let $back = make_back_to_topics(gobj);
    let row_items = $back ? [$back, $toolbar] : [$toolbar];

    let $container = createElement2(
        // Don't use is-flex, don't work well with is-hidden
        ['div', {class: 'C_YUI_TREEDB_GRAPH', style: `height:100%; display:flex; flex-direction:column;`}, [
            ['div', {class: 'GRAPH_TOOLBAR_ROW is-flex-grow-0 is-flex is-align-items-center'}, row_items],
            /*  The legend: a strip under the toolbar, ALWAYS there, one
             *  chip per topic. It is the graph's layer control, not a
             *  colour key: a chip shows or hides its topic, marks the main
             *  one, shows the loose records, highlights. Painted from the
             *  engine's EV_LEGEND_STATE, which is the truth about what is
             *  drawn. A strip and not an overlay because it is read
             *  AGAINST the graph, and an overlay would cover the thing it
             *  explains. Scrolls sideways on a narrow screen. */
            ['div', {class: 'GRAPH_LEGEND is-flex-grow-0',
                     style: 'display:flex; flex-wrap:nowrap; align-items:center; ' +
                            'gap:.35rem; padding:.3rem .5rem; overflow-x:auto; ' +
                            'min-height:2.9rem;'}, []],
            ['div', {class: `GRAPH_BODY is-flex-grow-1 ${padding}`, style: 'height:100%; min-height:0; overflow:hidden;'}, [
                ['div', {id: priv.canvas_id, class: `GRAPH_CANVAS graph-container`, style: 'height:100%; min-height:0;border: 1px solid var(--bulma-border-weak);border-radius:0.2rem;'}, [
                ]]
            ]]
        ]]
    );

    gobj_write_attr(gobj, "$container", $container);
    refresh_language($container, t);
    refresh_raw_json_button(gobj);  /*  disabled until the backend session is up  */
    return $container;
}

/************************************************************
 *  The "Raw JSON" viewer issues a remote print-tranger, so it only makes
 *  sense with a live backend session — the remote (C_IEVENT_CLI) is in
 *  ST_SESSION exactly while connected. Enable the button only then; native
 *  `disabled` dims it (Bulma) and blocks its click.
 ************************************************************/
function is_connected(gobj)
{
    let remote = gobj_read_pointer_attr(gobj, "gobj_remote_yuno");
    return !!remote && gobj_current_state(remote) === "ST_SESSION";
}

function refresh_raw_json_button(gobj, connected)
{
    let $container = gobj_read_attr(gobj, "$container");
    if(!$container) {
        return;
    }
    if(typeof connected !== "boolean") {
        connected = is_connected(gobj);
    }
    let $raw = $container.querySelector(".TREEDB_JSON_BTN");
    if($raw) {
        $raw.disabled = !connected;
    }
}

/************************************************************
 *  The host (C_TREEDB_VIEW) forwards the backend transport edges here so the
 *  "Raw JSON" button disables the moment the session drops and re-enables on
 *  reconnect. The library view must not subscribe to the C_IEVENT_CLI itself
 *  (that forwards the subscription upstream and breaks the session).
 *  On the drop, the drills of the raw-json viewer still in flight are
 *  answered: the transport answers nothing in flight on a close.
 ************************************************************/
function ac_transport_state(gobj, event, kw, src)
{
    let connected = !!(kw && kw.connected);
    refresh_raw_json_button(gobj, connected);
    if(!connected) {
        answer_drills_in_flight(gobj);
        /*  The transport answers nothing in flight on a close  */
        gobj.priv.parent_rereads.clear();
    }
    return 0;
}

/************************************************************
 *   Show a non-blocking inline error banner at the top of the view
 *   (used when the treedb schema `descs` cannot load). Reuses a single
 *   banner so retries don't stack.
 ************************************************************/
function show_load_error(gobj, message)
{
    let $container = gobj_read_attr(gobj, "$container");
    if(!$container) {
        return;
    }
    let $err = $container.querySelector(".GRAPH_LOAD_ERROR");
    if(!$err) {
        $err = createElement2(
            ["div", {class: "GRAPH_LOAD_ERROR notification is-danger is-light m-3"}, []]
        );
        $container.insertBefore($err, $container.firstChild);
    }
    let treedb = gobj_read_attr(gobj, "treedb_name") || "";
    $err.textContent = (treedb ? `${treedb}: ` : "") + (message || t("cannot load treedb"));
}

/************************************************************
 *   Destroy UI
 ************************************************************/
function destroy_ui(gobj)
{
    let $container = gobj_read_attr(gobj, "$container");
    if($container) {
        if($container.parentNode) {
            $container.parentNode.removeChild($container);
        }
        gobj_write_attr(gobj, "$container", null);
    }
}

/************************************************************
 *  The label of an option of the two selects of the toolbar.
 *
 *  Both of them used to render their RAW names -- `reading`,
 *  `edition`, `dagre`, `manual` -- in every language, because
 *  neither went through `t()` at all. Not a missing key: a
 *  missing call.
 *
 *  Written as one literal per case, and deliberately not as
 *  `t(name)`: a consumer's `validate-locales.mjs` reads
 *  LITERALS, so a variable key is invisible to it -- the app
 *  ships without the entry and nothing says so, because
 *  i18next answers an unknown key with the key itself, which
 *  is exactly the English word that was there before. The
 *  same reason the keys are listed in the README.
 *
 *  The default is what a host that adds a layout of its own
 *  gets: the name it chose, which is what all of them got
 *  until now.
 ************************************************************/
function option_label(name)
{
    switch(name) {
        /*  Operation modes (`operation_modes` attr).  */
        case "reading":
            return t("reading");
        case "operation":
            return t("operation");
        case "writing":
            return t("writing");
        case "edition":
            return t("edition");

        /*  Layouts (`layout_names` of the G6 child).  */
        case "manual":
            return t("manual");
        case "treedb-tree":
            return t("treedb-tree");
        case "radial":
            return t("radial");
        case "dagre":
            return t("dagre");
        case "antv-dagre":
            return t("antv-dagre");
        case "d3-force":
            return t("d3-force");
        case "force-atlas2":
            return t("force-atlas2");

        default:
            return name;
    }
}

/************************************************************
 *
 ************************************************************/
/************************************************************
 *  The two toggles of the nodes' shape.
 *
 *  Closed nodes: every record a rounded square of its topic's
 *  colour, no ports, no text -- the topology of a graph of many
 *  nodes, which the cards hide behind their own size. Labels:
 *  the name under each square, when the squares alone do not say
 *  enough. Both persist, both are forwarded to the G6 child, and
 *  one node can be opened against the rule with a double click or
 *  its context menu (the child's business).
 ************************************************************/
function node_shape_items(gobj, wide)
{
    /*  Three push buttons in one group, not a select: a view is
     *  picked at a glance and in one press, and the pressed one
     *  SAYS which view is on -- a closed list says nothing until it
     *  is opened. Icons, because a card, a line and a figure draw
     *  themselves better than three words.  */
    let mode_buttons = NODE_MODES.map((mode) => {
        let key = NODE_MODE_LABELS[mode];
        return ['button', {class: 'GRAPH_NODE_MODE_BTN button', type: 'button',
                           'data-mode': mode,
                           style: {height: wide, width: '2.5em'},
                           title: t(key), 'data-i18n-title': key,
                           'aria-label': t(key), 'data-i18n-aria-label': key,
                           'aria-pressed': 'false'},
            yui_toolbar_icon(NODE_MODE_ICONS[mode]),
            {
                click: (evt) => {
                    evt.stopPropagation();
                    gobj_send_event(gobj, "EV_SET_NODE_MODE", {node_mode: mode}, gobj);
                }
            }
        ];
    });
    return [
        ['div', {class: 'GRAPH_NODE_MODE buttons has-addons',
                 style: 'margin:0 0 0 .5rem; flex:0 0 auto; flex-wrap:nowrap;'}, mode_buttons],
        ['button', {class: 'GRAPH_NODE_LABELS button', type: 'button',
                    style: {height: wide, width: '2.5em'},
                    title: t('node labels'), 'data-i18n-title': 'node labels',
                    'aria-label': t('node labels'), 'data-i18n-aria-label': 'node labels',
                    'aria-pressed': 'false'},
            yui_toolbar_icon('yi-font'),
            {
                click: (evt) => {
                    evt.stopPropagation();
                    gobj_send_event(gobj, "EV_TOGGLE_NODE_LABELS", {}, gobj);
                }
            }
        ],
        /*  How the lines are drawn: curves, or the elbows of an org
         *  chart. A toggle, so a pressed pill; disabled on a layout
         *  with no rows, where the edges stay curved anyway.  */
        ['button', {class: 'GRAPH_EDGE_ELBOW button', type: 'button',
                    style: {height: wide, width: '2.5em'},
                    title: t('elbow edges'), 'data-i18n-title': 'elbow edges',
                    'aria-label': t('elbow edges'), 'data-i18n-aria-label': 'elbow edges',
                    'aria-pressed': 'false'},
            yui_toolbar_icon('yi-diagram-project'),
            {
                click: (evt) => {
                    evt.stopPropagation();
                    gobj_send_event(gobj, "EV_TOGGLE_EDGE_SHAPE", {}, gobj);
                }
            }
        ],
    ];
}

/*  The three views of a record: the child's `node_mode`, the i18n
 *  key of each, and the glyph -- a card, a line, a figure.  */
const NODE_MODES = ['expanded', 'compact', 'shape'];
const NODE_MODE_LABELS = {
    expanded: 'full',
    compact:  'compact',
    shape:    'shape',
};
const NODE_MODE_ICONS = {
    expanded: 'yi-square',
    compact:  'yi-bars',
    shape:    'yi-hexagon-nodes',
};

/*  The keys that reach t() as data: the labels of NODE_MODE_LABELS.
 *  Published for a consumer's validate-locales, which asks the app's
 *  locales for every key of an exported `*_I18N_KEYS` array. A view
 *  added to NODE_MODE_LABELS adds its label here
 *  (i18n_key_functions.test.js checks it).  */
export const C_YUI_TREEDB_GRAPH_I18N_KEYS = [
    'full', 'compact', 'shape'
];

/*  The pressed view and the labels toggle, from the attrs. The
 *  toggle only means something on figures, so it is disabled
 *  elsewhere.
 *  `$root` is whatever holds the toolbar: the toolbar itself before
 *  the view is mounted, the view's container after.  */
function refresh_node_shape_buttons(gobj, $root)
{
    if(!$root) {
        return;
    }
    let mode = gobj_read_str_attr(gobj, "node_mode");
    if(!NODE_MODES.includes(mode)) {
        mode = 'expanded';
    }
    let labels = gobj_read_bool_attr(gobj, "node_labels");
    /*  A SELECTOR, not a toggle: it picks one of three views, so the
     *  chosen segment is FILLED (`selected_state`) and not drawn as a
     *  pressed pill. The labels button below IS a toggle -- on or off,
     *  no "which one" -- and keeps the pill.  */
    for(let $btn of $root.querySelectorAll('.GRAPH_NODE_MODE_BTN')) {
        let on = ($btn.getAttribute('data-mode') === mode);
        $btn.classList.toggle('selected_state', on);
        $btn.setAttribute('aria-pressed', on? 'true' : 'false');
    }
    set_pressed_state($root, '.GRAPH_NODE_LABELS', labels);
    let $labels = $root.querySelector('.GRAPH_NODE_LABELS');
    if($labels) {
        $labels.setAttribute('aria-pressed', labels? 'true' : 'false');
        $labels.disabled = (mode !== 'shape');
    }

    let elbow = (gobj_read_str_attr(gobj, "edge_shape") === "elbow");
    set_pressed_state($root, '.GRAPH_EDGE_ELBOW', elbow);
    let $elbow = $root.querySelector('.GRAPH_EDGE_ELBOW');
    if($elbow) {
        $elbow.setAttribute('aria-pressed', elbow? 'true' : 'false');
        let child = gobj.priv.gobj_nodes_tree;
        let rowless = child? (gobj_read_attr(child, "rowless_layouts") || []) : [];
        let layout = child? gobj_read_str_attr(child, "layout") : "";
        $elbow.disabled = rowless.includes(layout);
    }
}

/************************************************************
 *  The fold STEPPER: one level less, where the tree stands, one
 *  level more.
 *
 *  It replaces the fold pair (7.23.141). `expand all` opened every
 *  hook of the treedb -- the pile, on purpose, which on a treedb
 *  of thousands is a pile nobody reads -- and `collapse all` threw
 *  away everything the reader had opened. The stepper walks the
 *  MAIN tree a level at a time, the way the frontend view opens
 *  one level per press: `+` opens the next level under the main
 *  topic's roots, through every topic that is not hidden; `-`
 *  folds the deepest one. Pages and pills the reader opened stay.
 *
 *  The readout says what the two buttons act on, which no chevron
 *  can: the main topic -- its swatch and its name, which is DATA
 *  and never translated -- and `level/levels`. On a phone the name
 *  goes and the numbers stay. The level is the reader's, per
 *  treedb: persisted (`fold_level`) and handed to the engine on
 *  creation, so a reload opens where it was left.
 *
 *  Both buttons are born disabled: nothing can be stepped until
 *  the engine has said how deep the tree goes (EV_LEGEND_STATE).
 ************************************************************/
function fold_level_items(gobj, wide)
{
    let step_button = (cls, icon, key, event_name) => {
        return ['button', {class: `${cls} button`, type: 'button',
                           style: {height: wide, width: '2.5em'},
                           disabled: true,
                           title: t(key), 'data-i18n-title': key,
                           'aria-label': t(key), 'data-i18n-aria-label': key},
            yui_toolbar_icon(icon),
            {
                click: (evt) => {
                    evt.stopPropagation();
                    gobj_send_event(gobj, event_name, {}, gobj);
                }
            }
        ];
    };

    return [
        ['div', {class: 'GRAPH_FOLD_STEPPER buttons has-addons',
                 style: 'margin:0; flex:0 0 auto; flex-wrap:nowrap; align-items:stretch;'}, [
            /*  Tree boxes, not the pills' chevrons: a pill opens ONE hook,
             *  this steps a LEVEL of the whole tree.  */
            step_button('GRAPH_FOLD_COLLAPSE', 'yi-square-minus',
                        'collapse one level', 'EV_COLLAPSE_LEVEL'),
            /*  A `div` with the button skin, like the legend's main
             *  chip: a readout between two buttons of one group, not
             *  a third button, and at full strength -- `is-static`
             *  is Bulma's grey of something switched off.  */
            ['div', {class: 'GRAPH_FOLD_LEVEL button',
                     style: {height: wide, cursor: 'default', gap: '.35rem'},
                     role: 'status',
                     title: t('fold level'), 'data-i18n-title': 'fold level'}, [
                ['span', {class: 'GRAPH_FOLD_SWATCH',
                          style: 'display:none; width:.8rem; height:.8rem; border-radius:3px; ' +
                                 'flex:0 0 auto; border:1px solid rgba(0,0,0,.25);'}],
                ['span', {class: 'GRAPH_FOLD_TOPIC is-hidden-mobile',
                          style: 'max-width:10em; overflow:hidden; text-overflow:ellipsis; ' +
                                 'white-space:nowrap; font-weight:600;'}],
                /*  The WORD, not just the numbers: the legend chip under
                 *  it says `departments 2/3` too, and there it means
                 *  records on screen.  */
                ['span', {class: 'GRAPH_FOLD_WORD', i18n: 'level'}, 'level'],
                ['span', {class: 'GRAPH_FOLD_COUNT',
                          style: 'font-variant-numeric:tabular-nums;'}, '–'],
            ]],
            step_button('GRAPH_FOLD_EXPAND', 'yi-square-plus',
                        'expand one level', 'EV_EXPAND_LEVEL'),
        ]],
    ];
}

/*  Paint the stepper from the engine's last word (EV_LEGEND_STATE).  */
function refresh_fold_level(gobj)
{
    let priv = gobj.priv;
    let $container = gobj_read_attr(gobj, "$container");
    if(!$container) {
        return;
    }
    let $readout = $container.querySelector('.GRAPH_FOLD_LEVEL');
    if(!$readout) {
        return;
    }

    let state = priv._legend_state || {};
    let fold = state.fold || {};
    let levels = (fold.levels > 0)? fold.levels : 0;
    let level = (fold.level > 0)? fold.level : 0;
    let topic = fold.topic || "";
    let entry = (is_array(state.topics)? state.topics : []).find((e) => e.topic === topic);

    let $swatch = $readout.querySelector('.GRAPH_FOLD_SWATCH');
    $swatch.style.display = topic? 'inline-block' : 'none';
    $swatch.style.background = (entry && entry.color) || '#94a3b8';
    $readout.querySelector('.GRAPH_FOLD_TOPIC').textContent = topic;
    $readout.querySelector('.GRAPH_FOLD_COUNT').textContent =
        levels? `${level}/${levels}` : '–';

    let $collapse = $container.querySelector('.GRAPH_FOLD_COLLAPSE');
    let $expand = $container.querySelector('.GRAPH_FOLD_EXPAND');
    if($collapse) {
        $collapse.disabled = !(levels && level > 1);
    }
    if($expand) {
        $expand.disabled = !(levels && level < levels);
    }
}

/*  A button of the layout stepper: the layout before (`step` -1) or
 *  after (+1) the current one, in the order the engine offers them.  */
function layout_step_button(gobj, cls, icon, key, step)
{
    return ['button', {class: `${cls} button`, type: 'button',
                       style: {height: gobj_read_str_attr(gobj, "wide"), width: '2.5em'},
                       disabled: true,
                       title: t(key), 'data-i18n-title': key,
                       'aria-label': t(key), 'data-i18n-aria-label': key},
        yui_toolbar_icon(icon),
        {
            click: (evt) => {
                evt.stopPropagation();
                gobj_send_event(gobj, "EV_STEP_LAYOUT", {step: step}, gobj);
            }
        }
    ];
}

/*  Paint the layout stepper from the layout the engine is USING: it can
 *  differ from the persisted choice (auto_layout picks one for a treedb
 *  nobody arranged). The ends of the list disable their button.  */
function refresh_layout_stepper(gobj)
{
    let priv = gobj.priv;
    let $container = priv.$container;
    if(!$container || !priv.gobj_nodes_tree) {
        return;
    }
    let names = gobj_read_attr(priv.gobj_nodes_tree, "layout_names") || [];
    let index = names.indexOf(gobj_read_str_attr(priv.gobj_nodes_tree, "layout"));

    let $prev = $container.querySelector('.GRAPH_LAYOUT_PREV');
    let $next = $container.querySelector('.GRAPH_LAYOUT_NEXT');
    if($prev) {
        $prev.disabled = !(index > 0);
    }
    if($next) {
        $next.disabled = !(index >= 0 && index < names.length - 1);
    }
}

function make_toolbar(gobj)
{
    let priv = gobj.priv;

    /*---------------------------------------*
     *      Top Header toolbar
     *---------------------------------------*/
    let modes = gobj_read_attr(gobj, "operation_modes");
    if(gobj_read_bool_attr(gobj, "readonly")) {
        /*  A mode the user cannot have is not offered: `edition` is the
         *  one that draws the create / delete / link affordances.  */
        modes = modes.filter(mode => mode !== "edition");
    }
    /*  `value` EXPLICIT, and that is not decoration: an <option>
     *  with no value attribute answers with its own TEXT, so the
     *  moment the label is translated `evt.target.value` becomes
     *  "Edición" and the mode the FSM is told to enter is a word
     *  no `switch` of this gclass knows.  */
    let mode_options = modes.map(item =>
        ['option', {value: item, 'data-i18n': item}, option_label(item)]
    );

    /*
     *  Three sections, by what the control is ABOUT:
     *      left    how the graph is built: layout and operation mode
     *      center  how it is SHOWN: the fold pair and the node views
     *      right   what it is asked: find, refresh, the raw json
     *
     *  Left: layout and mode selectors
     *  Layout options are empty — populated after child creation
     *  via populate_nodes_tree_options()
     */
    let left_items = [
        /*  The rótulo beside a select is a SPAN: it names it for the eye
         *  and for nothing else -- and it is `is-hidden-mobile`, so on a
         *  phone even the eye loses it and the control says only its
         *  current value. The name goes on the select, and a `title`
         *  with it, which is what carries the meaning where the label
         *  is gone.  */
        ['span', {class: 'GRAPH_LAYOUT_LABEL is-hidden-mobile', style: 'padding-right:5px;', i18n: 'layout'}, 'layout'],
        ['div', {class: 'select'}, [
            ['select', {class: 'GRAPH_LAYOUT_SELECT',
                        title: t('layout'), 'data-i18n-title': 'layout',
                        'aria-label': t('layout'), 'data-i18n-aria-label': 'layout'}]
        ], {
            change: (evt) => {
                evt.stopPropagation();
                gobj_send_event(gobj, "EV_SET_LAYOUT", {layout: evt.target.value}, gobj);
            }
        }],
        /*  One step up or down the list without opening it: layouts are
         *  picked by trying them one after another, and a list closes on
         *  every pick. Born disabled, like the fold stepper: the options
         *  arrive with the child (populate_nodes_tree_options).  */
        ['div', {class: 'GRAPH_LAYOUT_STEPPER buttons has-addons',
                 style: 'margin:0 0 0 .25rem; flex:0 0 auto; flex-wrap:nowrap; align-items:stretch;'}, [
            layout_step_button(gobj, 'GRAPH_LAYOUT_PREV', 'yi-arrow-up', 'previous layout', -1),
            layout_step_button(gobj, 'GRAPH_LAYOUT_NEXT', 'yi-arrow-down', 'next layout', 1),
        ]],

        ['span', {class: 'GRAPH_MODE_LABEL is-hidden-mobile', style: 'padding-left:10px; padding-right:5px;', i18n: 'operation mode'}, 'operation mode'],
        ['div', {class: 'select'}, [
            ['select', {class: 'GRAPH_MODE_SELECT',
                        title: t('operation mode'), 'data-i18n-title': 'operation mode',
                        'aria-label': t('operation mode'),
                        'data-i18n-aria-label': 'operation mode'}, mode_options]
        ], {
            change: (evt) => {
                evt.stopPropagation();
                gobj_send_event(gobj, "EV_SET_OPERATION_MODE", {operation_mode: evt.target.value}, gobj);
            }
        }],

    ];

    /*
     *  Center: how the graph is SHOWN.
     */
    let center_items = [
        /*  The fold stepper: one level less or more of the main tree,
         *  and between the two, which tree and which level.  */
        ...fold_level_items(gobj, gobj_read_str_attr(gobj, "wide")),

        /*  The view of the nodes -- full cards, one-line pills or
         *  figures -- and the name under a figure.  */
        ...node_shape_items(gobj, gobj_read_str_attr(gobj, "wide")),
    ];

    /*
     *  Right, after the find box: ask the backend again, and read its
     *  raw json.
     */
    let backend_items = [
        /*  Icon + label, and the label is `is-hidden-mobile`: on a phone
         *  this is a bare icon, so the name has to be on the button.  */
        ['button', {class: 'GRAPH_REFRESH button',
                    title: t('refresh'), 'data-i18n-title': 'refresh',
                    'aria-label': t('refresh'), 'data-i18n-aria-label': 'refresh'}, [
            yui_toolbar_icon('yi-arrows-rotate'),
            ['span', {class: 'is-hidden-mobile', style: 'padding-left:5px;', i18n: 'refresh'}, 'refresh']
        ], {
            click: (evt) => {
                evt.stopPropagation();
                gobj_send_event(gobj, "EV_REFRESH_TREEDB", {evt}, gobj);
            }
        }],

        /*  Inspect the treedb's raw tranger json in the lazy tree viewer
         *  (print-tranger on the C_NODE service). A treedb can be huge, so
         *  the viewer drills in on demand — see open_json_viewer.  */
        ['button', {class: 'button ml-2 TREEDB_JSON_BTN',
                    title: t('raw json'), 'aria-label': t('raw json'),
                    'data-i18n-title': 'raw json', 'data-i18n-aria-label': 'raw json'}, [
            yui_toolbar_icon('yi-code'),
            ['span', {class: 'is-hidden-mobile', style: 'padding-left:5px;', i18n: 'raw json'}, 'raw json']
        ], {
            click: (evt) => {
                evt.stopPropagation();
                gobj_send_event(gobj, "EV_OPEN_JSON", {}, gobj);
            }
        }],
    ];

    /*
     *  Right: find a node.
     *
     *  A graph of a few hundred records has no other way in: the only way
     *  to locate one was to read every card. The box lights every match
     *  ON SCREEN with the same amber the topic focus uses and changes
     *  nothing else (no unfold, no layout, no camera); Enter centres the
     *  next lit card, Shift+Enter the previous. It SAYS how many it found,
     *  and how many more are folded away or in hidden topics — a graph
     *  with no amber looks the same whether nothing matched or the matches
     *  are not on screen.
     */
    /*  Materialised, not a spec: attach_clear() hangs the NORM clear (✕)
     *  on a real element.  Clearing dispatches a synthetic `input`, which
     *  goes through the same rate-limited handler and fires EV_FIND_NODES
     *  with an empty term — the box and the highlight clear together.  */
    let $find_input = createElement2(
        ['input', {
            class: 'GRAPH_FIND_INPUT input',
            type: 'text',
            /*  A placeholder is not a text node, so the data-i18n walk
             *  cannot reach it: it needs its own key. */
            placeholder: t('search'),
            'data-i18n-placeholder': 'search',
            /*  The title is where Enter is told: nothing else on the
             *  box says it can step through the matches.  */
            title: t('find on screen'),
            'data-i18n-title': 'find on screen',
            'aria-label': t('find on screen'),
            'data-i18n-aria-label': 'find on screen'
        }, [], {
            /*  Rate-limited, not delayed for effect: a match repaints the
             *  cards it lands on, and on a large treedb the first letter
             *  typed can match hundreds. This is input plumbing — the
             *  event still carries every action to the FSM, just not one
             *  per keystroke. */
            input: (evt) => {
                evt.stopPropagation();
                let text = evt.target.value.trim();
                if(priv.find_timer) {
                    clearTimeout(priv.find_timer);
                }
                priv.find_timer = setTimeout(function() {
                    priv.find_timer = null;
                    gobj_send_event(gobj, "EV_FIND_NODES", {text: text}, gobj);
                }, 250);
            },
            /*  Enter steps through the lit cards. A term still waiting
             *  on the rate limit is sent first, or Enter would step
             *  through the matches of the term before it.  */
            keydown: (evt) => {
                if(evt.key !== 'Enter' || evt.isComposing) {
                    return;
                }
                evt.preventDefault();
                evt.stopPropagation();
                if(priv.find_timer) {
                    clearTimeout(priv.find_timer);
                    priv.find_timer = null;
                    gobj_send_event(
                        gobj, "EV_FIND_NODES", {text: evt.target.value.trim()}, gobj
                    );
                }
                gobj_send_event(gobj, "EV_FIND_NEXT", {back: evt.shiftKey}, gobj);
            }
        }]);

    let $find_control = createElement2(
        ['div', {class: 'GRAPH_FIND control has-icons-left',
                 style: 'margin-right:.5rem; max-width:12rem; min-width:7rem;'}, [
            $find_input,
            ['span', {class: 'icon is-left'}, [yui_toolbar_icon('yi-magnifying-glass')]]
        ]]);
    attach_clear($find_control, $find_input);

    let find_items = [
        $find_control,
        /*  ONE counted span, not a number beside a word: "1 matches" is
         *  what two spans always produce, because nothing there can see
         *  the count. `t(key, {count})` picks `matches_one` for one and
         *  falls back to the base key for the rest, in both languages.
         *  No `i18n` attribute on it: refresh_language() would call t()
         *  WITHOUT the count and put the plural back over the singular.
         *  Nothing re-translates it, so it is repainted on the next
         *  find, and it is hidden while the box is empty.  */
        /*  `display:flex` inline and NOT the `is-flex` helper: both Bulma
         *  helpers carry !important, so `is-hidden is-flex` on one element
         *  is decided by whichever lands later in the stylesheet — and the
         *  count showed with an empty box. An inline rule loses to
         *  `is-hidden`'s !important and applies the moment it is removed,
         *  which is the toggle this needs. */
        ['div', {class: 'GRAPH_FIND_RESULT is-hidden',
                 style: 'display:flex; align-items:center; gap:.3rem; ' +
                        'margin-right:.5rem; font-size:.85rem;'}, [
            ['span', {class: 'GRAPH_FIND_COUNT'}, '']
        ]]
    ];

    let right_items = [
        ...find_items,
        ...backend_items,
    ];

    const $toolbar_header = yui_toolbar({}, [
        ['div', {class: 'yui-horizontal-toolbar-section left'}, left_items],
        ['div', {class: 'yui-horizontal-toolbar-section center'}, center_items],
        ['div', {class: 'GRAPH_MODE_BUTTONS yui-horizontal-toolbar-section right'}, right_items]
    ]);

    refresh_language($toolbar_header, t);

    return $toolbar_header;
}

/************************************************************
 *  "← back": shown only when the host supplies `back_route`. Absent
 *  (e.g. an app with its own nav) ⇒ no button.
 *
 *  It goes where browser Back goes (EV_BACK_TO_TOPICS): the route the
 *  reader was on before, and `back_route` only when there is none. It
 *  used to go to `back_route` -- the topics grid -- whatever came before,
 *  so a graph opened from one topic sent the reader to the cards while
 *  Back returned to that topic. The `href` stays `back_route`: a real
 *  link, for a middle click or a copied address.
 *
 *  It is deliberately NOT a toolbar item: yui_toolbar() lays its items in
 *  a horizontally SCROLLING container, and this is the only control here
 *  that leaves the view instead of acting on the graph — a way out cannot
 *  depend on where the toolbar happens to be scrolled. It sits pinned
 *  ahead of the toolbar, on the same row (see build_ui), like the topics
 *  view's back button, whose plain non-scrolling strip never moves.
 ************************************************************/
function make_back_to_topics(gobj)
{
    let back_route = gobj_read_attr(gobj, "back_route") || "";
    if(!back_route) {
        return null;
    }

    let $back = createElement2(
        ['a', {class: 'GRAPH_BACK_TOPICS button ml-1 mr-1 is-flex-shrink-0',
               href: back_route,
               title: t('back'), 'aria-label': t('back'),
               'data-i18n-title': 'back', 'data-i18n-aria-label': 'back'}, [
            ['span', {class: 'icon'}, [['i', {class: 'yi-arrow-left'}]]],
            ['span', {class: 'is-hidden-mobile', style: 'padding-left:5px;',
                      i18n: 'back'}, 'back']
        ], {
            click: (evt) => {
                evt.preventDefault();
                gobj_send_event(gobj, "EV_BACK_TO_TOPICS", {}, gobj);
            }
        }]
    );
    refresh_language($back, t);

    return $back;
}

/************************************************************
 *  True on a phone-width viewport (Bulma's mobile breakpoint).
 ************************************************************/
function is_mobile()
{
    return typeof window !== "undefined" && window.innerWidth <= 768;
}

/************************************************************
 *  Raw-tranger JSON viewer: a C_YUI_JSON driving its own DOM, hosted in a
 *  moveable C_YUI_WINDOW on desktop / an adaptive modal sheet on mobile. It
 *  is a helper of THIS view (CHILD model: it publishes EV_EXPAND_PATH back
 *  to us), single at a time.
 *
 *  A treedb's tranger can be enormous, so the first fetch is collapsed
 *  (print-tranger with lists/dicts limits) and the viewer drills in on
 *  demand: EV_EXPAND_PATH -> print-tranger path=<path> -> EV_SUBTREE_LOADED.
 *
 *  print-tranger must exist on the backend C_NODE service (SDK >= the
 *  release that added it); against an older backend the command answers
 *  "command not found" and the viewer shows that error.
 ************************************************************/
function open_json_viewer(gobj)
{
    let priv = gobj.priv;
    if(priv.json_win || priv.json_modal) {
        return;     /*  already open  */
    }
    if(!gclass_find_by_name("C_YUI_JSON")) {
        log_error(`${gobj_short_name(gobj)}: C_YUI_JSON not registered by the app`);
        yui_shell_show_error(yui_shell_of(gobj), "raw json viewer unavailable", {t: t});
        return;
    }

    let mobile = is_mobile();
    let shell = yui_shell_of(gobj);

    let jv = gobj_create_service(
        `treedb-json-${clean_name(gobj_name(gobj))}`,
        "C_YUI_JSON",
        {
            /*  No `title`: the host titles it — the window's title bar on
             *  desktop, the dialog's header on mobile. The viewer's own
             *  title would land INSIDE that host, doubling it.  */
            subscriber: gobj        /*  publishes EV_EXPAND_PATH to us  */
        },
        gobj
    );
    if(!jv) {
        log_error(`${gobj_short_name(gobj)}: cannot create the JSON viewer`);
        return;
    }
    priv.json_gobj = jv;

    /*  CREATED, not started. `mt_create` builds the DOM; `mt_start`
     *  RENDERS it -- and the viewer's graph view measures a canvas and
     *  puts a ResizeObserver on it, both of which need the element to be
     *  in the document, which the presenter below is what does. Started
     *  here it worked only while the reader had last used the tree view;
     *  with the graph view remembered it built detached, attached no
     *  observer, and the canvas never followed the window again.  */
    let $box = gobj_read_pointer_attr(jv, "$container");

    if(mobile) {
        if(!shell) {
            log_error(`${gobj_short_name(gobj)}: no shell, cannot open the JSON sheet`);
            close_json_viewer(gobj);
            return;
        }
        priv.json_modal = yui_shell_show_modal(shell, /* i18n: data */ $box, {
            dialog:        true,
            logical_class: "TREEDB_JSON_SHEET",
            title_prefix: priv.treedb_name,
            title:         "raw json",
            t:             t,
            on_close: () => {
                if(gobj_is_destroying(gobj)) {
                    return;
                }
                gobj_send_event(gobj, "EV_JSON_CLOSED", {}, gobj);
            }
        });
        gobj_start(jv);     /*  mounted: now it can measure itself  */
    } else {
        /*  The WINDOW layer, where every window lives (the legacy
         *  '#top-layer' when a page has one): no `$parent` takes it. It
         *  was the shell's popup layer -- above the drawer, in the way of
         *  the toolbar's dropdowns (they opened BEHIND it where they met),
         *  and in an order of its own no other window could rise above.  */
        let $win_parent = (typeof document !== "undefined" &&
            document.getElementById("top-layer")) || null;

        priv.json_win = gobj_create_service(
            `treedb-jsonwin-${clean_name(gobj_name(gobj))}`,
            "C_YUI_WINDOW",
            {
                $parent:    $win_parent,
                subscriber: null,
                modal:      false,
                showMax:    true,
                showFooter: false,
                resizable:  true,
                center:     true,
                auto_save_size_and_position: true,
                width:      640,
                height:     620,
                logical_class: "TREEDB_JSON_WINDOW",
                title_prefix: priv.treedb_name,
                title:      "raw json",
                icon:       "yi-code",
                body:       $box,
                manager:    null,
                on_close: () => {
                    if(gobj_is_destroying(gobj)) {
                        return;
                    }
                    gobj_send_event(gobj, "EV_JSON_CLOSED", {}, gobj);
                }
            },
            gobj
        );
        if(!priv.json_win) {
            log_error(`${gobj_short_name(gobj)}: cannot create the JSON window`);
            close_json_viewer(gobj);
            return;
        }
        gobj_start(priv.json_win);
        gobj_start(jv);     /*  mounted: now it can measure itself  */
    }

    request_print_tranger(gobj, "");    /*  first fetch: whole tranger, collapsed  */
}

/************************************************************
 *  Close the JSON viewer (user dismiss / teardown). Destroys the viewer
 *  gobj and whichever presenter is up, then clears the refs.
 ************************************************************/
function close_json_viewer(gobj)
{
    let priv = gobj.priv;
    let jv = priv.json_gobj;
    let win = priv.json_win;
    let modal = priv.json_modal;

    priv.json_gobj = null;
    priv.json_win = null;
    priv.json_modal = null;
    priv.drills_in_flight.clear();

    if(win && is_gobj(win)) {
        try {
            /*  STOP, then destroy — same rule as the viewer below: the
             *  window was STARTED on open, and gobj_destroy() raises the
             *  `destroying` flag before it can stop a running gobj, so
             *  destroying it straight logs two errors and skips mt_stop.
             *  The ✕ path already stopped it (close_window) — guard. */
            if(gobj_is_running(win)) {
                gobj_stop(win);
            }
            gobj_destroy(win);
        } catch(e) {
            log_warning(`${gobj_short_name(gobj)}: already gone: ${e}`);
        }
    }
    if(modal && typeof modal.close === "function") {
        try {
            modal.close();
        } catch(e) {
            log_warning(`${gobj_short_name(gobj)}: already gone: ${e}`);
        }
    }
    if(jv && is_gobj(jv)) {
        try {
            /*  STOP, then destroy: gobj_destroy() raises the `destroying`
             *  flag before it can stop a running gobj, so destroying it
             *  straight logs "Destroying a RUNNING gobj" + "gobj NULL or
             *  DESTROYED" and skips its mt_stop. GUARDED, because the
             *  viewer is now started AFTER its presenter is up: the two
             *  failure paths that get here arrive with it created and
             *  never started. */
            if(gobj_is_running(jv)) {
                gobj_stop(jv);
            }
            gobj_destroy(jv);
        } catch(e) {
            log_warning(`${gobj_short_name(gobj)}: already gone: ${e}`);
        }
    }
}

/************************************************************
 *  A drill (or the whole document) that will get no answer from the
 *  backend is answered HERE, or its stub shows "loading" for the life
 *  of the viewer: C_YUI_JSON ignores every click on a pending path.
 *  `answer` is {i18n: <key>} or {error: <text>}.
 ************************************************************/
function answer_print_tranger_refused(gobj, path, answer)
{
    let jv = gobj.priv.json_gobj;
    if(!jv || !is_gobj(jv) || gobj_is_destroying(jv)) {
        return;     /*  no viewer to answer: the refusal is already logged  */
    }
    if(path) {
        gobj_send_event(jv, "EV_SUBTREE_ERROR",
            Object.assign({path: path}, answer), gobj);
    } else {
        yui_shell_show_error(yui_shell_of(gobj), answer.i18n || answer.error, {t: t});
    }
}

/************************************************************
 *  The text of a transport's refusal: gobj_command() answers a string,
 *  a command response or a number. Data only ("" when it says
 *  nothing): the caller writes its own key as the fallback, where
 *  validate-locales reads it.
 ************************************************************/
function refusal_text(ret)
{
    if(typeof ret === "string" && ret) {
        return ret;
    }
    if(ret && typeof ret === "object" && typeof ret.comment === "string" && ret.comment) {
        return ret.comment;
    }
    return "";
}

/************************************************************
 *  Fetch the treedb's raw tranger (or one subtree when `path` is set) as
 *  bounded, drillable JSON. Collapsed at 100 so a huge tranger stays a
 *  small payload of `__collapsed__` stubs the viewer expands on demand.
 ************************************************************/
function request_print_tranger(gobj, path)
{
    let priv = gobj.priv;
    if(!priv.gobj_remote_yuno) {
        log_error(`${gobj_short_name(gobj)}: No gobj_remote_yuno defined`);
        answer_print_tranger_refused(gobj, path, {i18n: "no session"});
        return;
    }
    if(!is_connected(gobj)) {
        log_warning(`${gobj_short_name(gobj)}: print-tranger '${path || ""}' ` +
            `not asked: no session`);
        answer_print_tranger_refused(gobj, path, {i18n: "no session"});
        return;
    }
    let ret = gobj_command(priv.gobj_remote_yuno, "print-tranger",
        {
            service:     priv.treedb_name,
            expanded:    1,
            lists_limit: 100,
            dicts_limit: 100,
            path:        path || "",
            /*  What comes BACK: the answer carries only this frame, and
             *  without the path a drill replaced the whole document.  */
            __md_command__: {path: path || ""}
        }, gobj);
    if(ret) {
        log_error(ret);
        /*  The transport's own words travel as `error`, text the viewer
         *  draws as it came. Our fallback is a KEY, and travels as `i18n`:
         *  as `error` it was drawn raw, "print-tranger failed" in English
         *  in every language.  */
        const refusal = refusal_text(ret);
        if(refusal) {
            answer_print_tranger_refused(gobj, path, {error: /* i18n: data */ refusal});
        } else {
            answer_print_tranger_refused(gobj, path, {i18n: "print-tranger failed"});
        }
        return;
    }
    if(path) {
        priv.drills_in_flight.add(path);
    }
}

/************************************************************
 *  The session dropped: a drill already sent will never be answered
 *  (the transport answers nothing in flight on a close), and its stub
 *  would show "loading" for the life of the viewer. Answered here, so a
 *  click once the session is back asks again. Idempotent: both edges of
 *  one drop may arrive.
 ************************************************************/
function answer_drills_in_flight(gobj)
{
    let priv = gobj.priv;
    let paths = Array.from(priv.drills_in_flight);
    priv.drills_in_flight.clear();
    paths.forEach((path) => {
        log_warning(`${gobj_short_name(gobj)}: transport closed, the drill ` +
            `'${path}' of the raw json is lost`);
        answer_print_tranger_refused(gobj, path, {i18n: "the connection dropped"});
    });
}

/************************************************************
 *  Populate layout dropdown from child's available layouts
 ************************************************************/
function populate_nodes_tree_options(gobj)
{
    let priv = gobj.priv;
    let $container = priv.$container;

    let layout_names = gobj_read_attr(priv.gobj_nodes_tree, "layout_names");
    let $layout_select = $container.querySelector('.GRAPH_LAYOUT_SELECT');
    if($layout_select && layout_names) {
        for(let name of layout_names) {
            let option = document.createElement('option');
            option.value = name;
            /*  The key travels in the attribute so a language change
             *  re-translates it: `refresh_language()` only touches a
             *  node that carries its own key, and this select is built
             *  once, after the child answers with its layouts.  */
            option.setAttribute('data-i18n', name);
            option.textContent = option_label(name);
            $layout_select.appendChild(option);
        }
        // Restore persisted layout selection
        let current_layout = gobj_read_str_attr(priv.gobj_nodes_tree, "layout");
        if(current_layout) {
            $layout_select.value = current_layout;
        }
        refresh_layout_stepper(gobj);
        refresh_node_shape_buttons(gobj, $container);
    }

    // Restore persisted operation_mode selection
    let $operation_mode_select = $container.querySelector('.GRAPH_MODE_SELECT');
    $operation_mode_select.value = priv.operation_mode;
}

/************************************************************
 *  Command to remote service
 *  Get nodes of a topic
 ************************************************************/
function treedb_nodes(gobj, treedb_name, topic_name, options)
{
    let priv = gobj.priv;

    if(!priv.gobj_remote_yuno) {
        log_error(`${gobj_short_name(gobj)}: No gobj_remote_yuno defined`);
        return;
    }

    let command = "nodes";

    let kw = {
        service: treedb_name,
        treedb_name: treedb_name,
        topic_name: topic_name,
        options: options || {}
    };

    kw.__md_command__ = { // Data to be returned
        topic_name: topic_name,
    };

    let ret = gobj_command(priv.gobj_remote_yuno,
        command,
        kw,
        gobj
    );
    if(ret) {
        log_error(ret);
    }
}

/************************************************************
 *  Command to remote service: re-read ONE node (by id).
 *
 *  Used to resync a node whose links changed: the answer is fed to the
 *  nodes-tree as EV_NODE_UPDATED, whose fkey diff (old vs new refs) is what
 *  draws or clears the edge. Reusing that path keeps the tree the single
 *  owner of the edge model — the alternative (deriving the edge here from
 *  the event's parent/child ids) would duplicate it.
 ************************************************************/
function treedb_get_node(gobj, treedb_name, topic_name, node_id, reread_seq)
{
    let priv = gobj.priv;

    if(!priv.gobj_remote_yuno) {
        log_error(`${gobj_short_name(gobj)}: No gobj_remote_yuno defined`);
        return -1;
    }

    let kw = {
        service: treedb_name,
        treedb_name: treedb_name,
        topic_name: topic_name,
        node_id: node_id,
        options: {
            list_dict: true     /*  same shape as the initial `nodes` load  */
        }
    };

    kw.__md_command__ = { // Data to be returned
        topic_name: topic_name,
        node_id: node_id,
        reread_seq: reread_seq
    };

    let ret = gobj_command(priv.gobj_remote_yuno,
        "node",
        kw,
        gobj
    );
    if(ret) {
        log_error(ret);
        return -1;
    }
    return 0;
}

/************************************************************
 *  Read again a parent whose hook a link or an unlink moved
 *  (ac_treedb_node_linked), ONE read in flight per parent: a
 *  link that comes while it is out only marks it dirty, and
 *  its answer asks once more (answer_linked_parent_reread).
 *  A burst of links to one parent costs two reads of it, not
 *  one per link -- each read is the parent with every child.
 *  Each request carries its `seq`: only its own answer settles
 *  the entry. The mechanism of C_YUI_TREEDB_TOPICS, whole.
 ************************************************************/
function reread_linked_parent(gobj, treedb_name, topic_name, node_id)
{
    let priv = gobj.priv;
    let key = `${topic_name}\u0000${node_id}`;
    let in_flight = priv.parent_rereads.get(key);
    if(in_flight) {
        in_flight.dirty = true;
        return 0;
    }
    let seq = ++priv.reread_seq;
    priv.parent_rereads.set(key, {dirty: false, seq: seq});
    let ret = treedb_get_node(gobj, treedb_name, topic_name, node_id, seq);
    if(ret < 0) {
        priv.parent_rereads.delete(key);    // Error already logged
    }
    return ret;
}

/************************************************************
 *  A whole read of a topic brought every record as it is now:
 *  the re-reads of its parents still out have nothing to add,
 *  and their answers, when they come, are not taken. It is also
 *  what bounds an entry whose answer never comes on a live
 *  session: the drop clears every entry (ac_transport_state),
 *  the next read of the topic clears its own.
 ************************************************************/
function forget_topic_rereads(gobj, topic_name)
{
    let prefix = `${topic_name}\u0000`;
    for(const key of Array.from(gobj.priv.parent_rereads.keys())) {
        if(key.startsWith(prefix)) {
            gobj.priv.parent_rereads.delete(key);
        }
    }
}

/************************************************************
 *  The answer of a parent's re-read. It is a refresh nobody
 *  asked for, so a failure is a warning, never the app's error
 *  modal: a force-delete of a loaded parent publishes UNLINKED
 *  per child, and the re-read reaches the backend after the
 *  delete ("Node not found") -- in every open viewer.
 *
 *  Only the answer of the request in flight counts: one cut by
 *  a drop, or superseded by a whole read of the topic, that
 *  arrives after a new request went out must neither settle
 *  the new one nor update the card with older data.
 *
 *  The parent goes to the engine as an UPDATE: its fkeys did
 *  not move, its record (the hook, with its children) did.
 *
 *  Then, if links came while it was out, the parent is read
 *  once more -- when its topic is still loaded.
 ************************************************************/
function answer_linked_parent_reread(gobj, result, comment, data, kw_command)
{
    let priv = gobj.priv;
    let topic_name = kw_get_str(gobj, kw_command, "topic_name", "", 0);
    let node_id = kw_get_str(gobj, kw_command, "node_id", "", 0);
    let seq = kw_get_int(gobj, kw_command, "reread_seq", 0, 0);
    let key = `${topic_name}\u0000${node_id}`;
    let in_flight = priv.parent_rereads.get(key);
    if(!in_flight || in_flight.seq !== seq) {
        if(result < 0) {
            log_warning(`${gobj_short_name(gobj)}: late failure of the re-read of ` +
                `the linked parent '${topic_name}^${node_id}' dropped, it was ` +
                `settled already (a drop, or a whole read of the topic): ${comment || ""}`);
        }
        return 0;
    }
    priv.parent_rereads.delete(key);

    if(result < 0) {
        log_warning(`${gobj_short_name(gobj)}: the re-read of the linked parent ` +
            `'${topic_name}^${node_id}' failed: ${comment || ""}`);
    } else if(priv.gobj_nodes_tree) {
        gobj_send_event(priv.gobj_nodes_tree,
            "EV_NODE_UPDATED",
            {
                topic_name: topic_name,
                node: data
            },
            gobj
        );
    }

    if(in_flight.dirty && is_connected(gobj) && priv._topics_subscribed[topic_name]) {
        reread_linked_parent(gobj, priv.treedb_name, topic_name, node_id);  // Error already logged
    }
    return 0;
}

/************************************************************
 *  Command to remote service
 ************************************************************/
function treedb_create_node(gobj, treedb_name, topic_name, record, options)
{
    let priv = gobj.priv;

    if(!priv.gobj_remote_yuno) {
        log_error(`${gobj_short_name(gobj)}: No gobj_remote_yuno defined`);
        return;
    }

    let command = "create-node";

    let kw = {
        service: treedb_name,
        treedb_name: treedb_name,
        topic_name: topic_name,
        record: record,
        options: options || {}
    };

    kw.__md_command__ = { // Data to be returned
        topic_name: topic_name,
    };

    let ret = gobj_command(priv.gobj_remote_yuno,
        command,
        kw,
        gobj
    );
    if(ret) {
        log_error(ret);
    }
}

/************************************************************
 *  Command to remote service
 ************************************************************/
function treedb_update_node(gobj, treedb_name, topic_name, record, options, graphs_load)
{
    let priv = gobj.priv;

    if(!priv.gobj_remote_yuno) {
        log_error(`${gobj_short_name(gobj)}: No gobj_remote_yuno defined`);
        return -1;
    }

    let command = "update-node";

    let kw = {
        service: treedb_name,
        treedb_name: treedb_name,
        topic_name: topic_name,
        record: record,
        options: options || {}
    };

    kw.__md_command__ = { // Data to be returned
        topic_name: topic_name,
    };
    /*  The answer carries this echo and nothing else of the request: a
     *  refused `__graphs__` write is told to the engine by the topic it
     *  arranges, so that topic has to travel here.  */
    if(topic_name === "__graphs__") {
        kw.__md_command__.graph_topic = graph_topic_of(record);
        /*  And the engine's LOAD it was sent from: a refusal answered
         *  after a reload is not about the arrangement shown now.  */
        if(graphs_load !== undefined) {
            kw.__md_command__.graphs_load = graphs_load;
        }
    }

    let ret = gobj_command(priv.gobj_remote_yuno,
        command,
        kw,
        gobj
    );
    if(ret) {
        log_error(ret);
        return -1;
    }
    return 0;
}

/************************************************************
 *  Command to remote service
 ************************************************************/
function treedb_delete_node(gobj, treedb_name, topic_name, record, options)
{
    let priv = gobj.priv;

    if(!priv.gobj_remote_yuno) {
        log_error(`${gobj_short_name(gobj)}: No gobj_remote_yuno defined`);
        return;
    }

    let command = "delete-node";

    let kw = {
        service: treedb_name,
        treedb_name: treedb_name,
        topic_name: topic_name,
        record: record,
        options: options || {}
    };

    kw.__md_command__ = { // Data to be returned
        topic_name: topic_name,
    };

    let ret = gobj_command(priv.gobj_remote_yuno,
        command,
        kw,
        gobj
    );
    if(ret) {
        log_error(ret);
    }
}

/************************************************************
 *  What a link or an unlink asks back with its answer: the
 *  topic of the CHILD (the node a link saves) and both refs.
 *  `child_ref` is "topic^id", `parent_ref` "topic^id^hook".
 ************************************************************/
function link_echo(parent_ref, child_ref)
{
    let child_topic = (typeof child_ref === "string") ? child_ref.split("^")[0] : "";
    return {
        topic_name: child_topic,
        parent_ref: parent_ref,
        child_ref:  child_ref
    };
}

/************************************************************
 *  The record a write answered: the node the store wrote (an
 *  update or a create), deleted, or the child of a link. The
 *  answer's frame carries back only `__md_command__`, never the
 *  request's own record.
 ************************************************************/
function answered_record(data)
{
    if(data && typeof data === "object" && !Array.isArray(data)) {
        return data;
    }
    if(Array.isArray(data) && data[0] && typeof data[0] === "object") {
        return data[0];
    }
    return {};
}

/************************************************************
 *  Command to remote service
 ************************************************************/
function treedb_link_nodes(gobj, treedb_name, parent_ref, child_ref, options)
{
    let priv = gobj.priv;

    if(!priv.gobj_remote_yuno) {
        log_error(`${gobj_short_name(gobj)}: No gobj_remote_yuno defined`);
        return;
    }

    let command = "link-nodes";

    let kw = {
        service: treedb_name,
        treedb_name: treedb_name,
        parent_ref: parent_ref,
        child_ref: child_ref,
        options: options || {}
    };
    kw.__md_command__ = link_echo(parent_ref, child_ref);

    let ret = gobj_command(priv.gobj_remote_yuno,
        command,
        kw,
        gobj
    );
    if(ret) {
        log_error(ret);
    }
}

/************************************************************
 *  Command to remote service
 ************************************************************/
function treedb_unlink_nodes(gobj, treedb_name, parent_ref, child_ref, options)
{
    let priv = gobj.priv;

    if(!priv.gobj_remote_yuno) {
        log_error(`${gobj_short_name(gobj)}: No gobj_remote_yuno defined`);
        return;
    }

    let command = "unlink-nodes";

    let kw = {
        service: treedb_name,
        treedb_name: treedb_name,
        parent_ref: parent_ref,
        child_ref: child_ref,
        options: options || {}
    };
    kw.__md_command__ = link_echo(parent_ref, child_ref);

    let ret = gobj_command(priv.gobj_remote_yuno,
        command,
        kw,
        gobj
    );
    if(ret) {
        log_error(ret);
    }
}

/************************************************************
 *  Command to remote service
 ************************************************************/
function request_treedb_descs(gobj)
{
    let priv = gobj.priv;

    if(!priv.gobj_remote_yuno) {
        log_error(`${gobj_short_name(gobj)}: No gobj_remote_yuno defined`);
        return;
    }

    let command = "descs";

    let kw = {
        service: priv.treedb_name,
        treedb_name: priv.treedb_name
    };

    let ret = gobj_command(priv.gobj_remote_yuno,
        command,
        kw,
        gobj
    );
    if(ret) {
        log_error(ret);
    }
}

/************************************************************
 *  Process topic descriptions received from remote
 ************************************************************/
function process_treedb_descs(gobj, descs)
{
    let priv = gobj.priv;

    gobj_write_attr(gobj, "descs", descs);  // TRIGGER POINT: Topics cleared

    /*
     *  descs is a dict: { __snaps__: {…}, roles: {…}, users: {…} }
     */

    if(priv.gobj_nodes_tree) {
        gobj_send_event(priv.gobj_nodes_tree,
            "EV_DESCS",
            descs,
            gobj
        );
    }

    /*
     *  System topics
     *  Get firstly __graphs__, it contains data to personalize graph nodes
     */
    for(const topic_name of Object.keys(descs)) {
        if(topic_name.substring(0, 2) === "__") {
            /*
             *  Only get __graphs__
             */
            if(topic_name === '__graphs__') {
                get_nodes(gobj, topic_name);
            }
        }
    }

    /*
     *  User topics
     */
    for(const [topic_name, desc] of Object.entries(descs)) {
        if(topic_name.substring(0, 2) === "__") {
            continue;   // ignore system topics
        }
        //create_combo(gobj, desc);
        get_nodes(gobj, topic_name);
    }

    /*  Declare per-topic focus sub-routes to the site map (ROUTING.md). */
    register_sub_routes(gobj);
}

/************************************************************
 *  Declare this graph's per-topic focus sub-routes to the site map.
 *  Route-agnostic except for the host-supplied `base_route`. Cleared
 *  on stop.
 ************************************************************/
function register_sub_routes(gobj)
{
    let shell = yui_shell_of(gobj);
    let base = gobj_read_str_attr(gobj, "base_route");
    if(!shell || !base) {
        return;
    }
    let descs = gobj_read_attr(gobj, "descs");
    let system = gobj_read_bool_attr(gobj, "system");
    let nodes = [];
    if(descs) {
        for(const topic of Object.keys(descs)) {
            if(!system && topic.substring(0, 2) === "__") {
                continue;
            }
            nodes.push({route: base + "/" + topic, label: topic,
                        icon: "yi-hexagon-nodes", gclass: GCLASS_NAME});
        }
    }
    yui_shell_set_sub_routes(shell, base, nodes);
}

/************************************************************
 *
 ************************************************************/
function get_nodes(gobj, topic_name)
{
    let priv = gobj.priv;
    const treedb_name = priv.treedb_name;

    subscribe_treedb(gobj, topic_name);

    /*
     *  Get data
     */
    treedb_nodes(
        gobj,
        treedb_name,
        topic_name,
        {
            list_dict: true
        }
    );
}

/************************************************************
 *  EV_TREEDB_NODE_LINKED / EV_TREEDB_NODE_UNLINKED are TREEDB-wide, not
 *  per-topic: their kw is the RELATIONSHIP
 *  ({hook_name, parent_topic_name, child_topic_name, parent_id, child_id,
 *  treedb_name}), with no `topic_name` — so they are subscribed ONCE, and
 *  filtered by treedb_name alone (a {topic_name} filter would match nothing).
 *
 *  NOTE: the backend only publishes them when its C_NODE service runs
 *  with `with_link_events` (the default since SDK 7.26.0; a v1 backend
 *  sets it off). Without it, a link/unlink is announced the
 *  backward-compatible way — an
 *  EV_TREEDB_NODE_UPDATED of the PARENT — which cannot move an edge here:
 *  an edge IS a fkey of the CHILD (link-saves-child), and the parent's fkeys
 *  did not change. That is why an open Graph kept showing stale edges when
 *  another operator linked two nodes.
 ************************************************************/
function subscribe_treedb_links(gobj)
{
    let priv = gobj.priv;
    if(priv._links_subscribed) {
        return;
    }
    priv._links_subscribed = true;

    for(let event of ["EV_TREEDB_NODE_LINKED", "EV_TREEDB_NODE_UNLINKED"]) {
        gobj_subscribe_event(priv.gobj_remote_yuno,
            event,
            {
                __service__: priv.treedb_name,
                __filter__: {
                    "treedb_name": priv.treedb_name
                }
            },
            gobj
        );
    }
}

/************************************************************
 *
 ************************************************************/
function subscribe_treedb(gobj, topic_name)
{
    let priv = gobj.priv;
    const gobj_remote_yuno = priv.gobj_remote_yuno;
    const treedb_name = priv.treedb_name;

    subscribe_treedb_links(gobj);

    /*
     *  Avoid repetitions of subscribings
     */
    if(priv._topics_subscribed[topic_name]) {
        return;
    }
    priv._topics_subscribed[topic_name] = true;

    gobj_subscribe_event(gobj_remote_yuno,
        "EV_TREEDB_NODE_CREATED",
        {
            __service__: treedb_name,
            __filter__: {
                "treedb_name": treedb_name,
                "topic_name": topic_name
            }
        },
        gobj
    );
    gobj_subscribe_event(gobj_remote_yuno,
        "EV_TREEDB_NODE_UPDATED",
        {
            __service__: treedb_name,
            __filter__: {
                "treedb_name": treedb_name,
                "topic_name": topic_name
            }
        },
        gobj
    );
    gobj_subscribe_event(gobj_remote_yuno,
        "EV_TREEDB_NODE_DELETED",
        {
            __service__: treedb_name,
            __filter__: {
                "treedb_name": treedb_name,
                "topic_name": topic_name
            }
        },
        gobj
    );
}

/************************************************************
 *
 ************************************************************/
function unsubscribe_treedb(gobj, topic_name)
{
    let priv = gobj.priv;
    const gobj_remote_yuno = priv.gobj_remote_yuno;
    const treedb_name = priv.treedb_name;

    /*
     *  Avoid repetitions of unsubscribings
     */
    if(!priv._topics_subscribed[topic_name]) {
        return;
    }
    priv._topics_subscribed[topic_name] = false;

    gobj_unsubscribe_event(gobj_remote_yuno,
        "EV_TREEDB_NODE_CREATED",
        {
            __service__: treedb_name,
            __filter__: {
                "treedb_name": treedb_name,
                "topic_name": topic_name
            }
        },
        gobj
    );
    gobj_unsubscribe_event(gobj_remote_yuno,
        "EV_TREEDB_NODE_UPDATED",
        {
            __service__: treedb_name,
            __filter__: {
                "treedb_name": treedb_name,
                "topic_name": topic_name
            }
        },
        gobj
    );
    gobj_unsubscribe_event(gobj_remote_yuno,
        "EV_TREEDB_NODE_DELETED",
        {
            __service__: treedb_name,
            __filter__: {
                "treedb_name": treedb_name,
                "topic_name": topic_name
            }
        },
        gobj
    );

    /*  The treedb-wide LINKED/UNLINKED subscription rides the per-topic
     *  ones: when the last topic goes, it goes too — otherwise it outlives
     *  every view of the treedb and keeps pushing events nobody will use
     *  (the handler's _topics_subscribed guards make them no-ops, but the
     *  traffic still crosses the wire).  */
    let any_left = false;
    for(let k in priv._topics_subscribed) {
        if(priv._topics_subscribed[k]) {
            any_left = true;
            break;
        }
    }
    if(!any_left && priv._links_subscribed) {
        priv._links_subscribed = false;
        for(let ev of ["EV_TREEDB_NODE_LINKED", "EV_TREEDB_NODE_UNLINKED"]) {
            gobj_unsubscribe_event(gobj_remote_yuno,
                ev,
                {
                    __service__: treedb_name,
                    __filter__: {
                        "treedb_name": treedb_name
                    }
                },
                gobj
            );
        }
    }
}

/********************************************
 *  Refresh data from remote
 ********************************************/
function refresh_data(gobj)
{
    let priv = gobj.priv;

    if(priv.gobj_nodes_tree) { // TODO must do clear_graph(gobj)
        gobj_send_event(priv.gobj_nodes_tree,
            "EV_CLEAR_DATA",
            {},
            gobj
        );
    }
    request_treedb_descs(gobj);
}

/********************************************
 *  The last gate before a write leaves for the yuno. The `edition`
 *  mode is gone on a replica, so no button can raise these -- but the
 *  G6 child also publishes them from its undo/redo history and from
 *  saving the node geometry, and a write that got this far would
 *  travel, be refused by the yuno, and come back as a toast with the
 *  graph already redrawn.
 ********************************************/
function refuse_if_readonly(gobj, event)
{
    if(!gobj_read_bool_attr(gobj, "readonly")) {
        return false;
    }
    log_error(`${gobj_short_name(gobj)}: ${event} refused, treedb ` +
        `'${gobj_read_str_attr(gobj, "treedb_name")}' is READ-ONLY`);
    return true;
}




                    /***************************
                     *      Actions
                     ***************************/




/********************************************
 *  Remote response
 ********************************************/
function ac_mt_command_answer(gobj, event, kw, src)
{
    if(!sent_by_transport(gobj, event, src)) {
        return -1;      // Warning already logged, once a minute
    }

    let priv = gobj.priv;

    let result;
    let comment;
    let schema;
    let data;

    try {
        result = kw.result;
        comment = kw.comment;
        schema = kw.schema;
        data = kw.data;
    } catch (e) {
        log_error(e);
        return -1;
    }
    let __command__ = msg_iev_get_stack(gobj, kw, "command_stack", true);
    let command = kw_get_str(gobj, __command__, "command", "", kw_flag_t.KW_REQUIRED);
    let kw_command = kw_get_dict(gobj, __command__, "kw", {}, kw_flag_t.KW_REQUIRED);

    /*
     *  print-tranger feeds the raw-JSON viewer, correlated by the echoed
     *  `path`: empty = first whole-tranger fetch (EV_SET_JSON), a set path =
     *  a lazy drill (EV_SUBTREE_LOADED). Handled before the generic error
     *  path so a failed drill marks its own branch, not the whole view.
     */
    if(command === "print-tranger") {
        let jv = priv.json_gobj;
        if(!jv || !is_gobj(jv) || gobj_is_destroying(jv)) {
            return 0;   /*  viewer closed before its answer landed: benign  */
        }
        let path = kw_get_str(gobj, kw_command, "path", "", 0);
        if(path) {
            let in_flight = priv.drills_in_flight.delete(path);
            if(!in_flight && result < 0) {
                /*  Already answered (the drop answered it, or the viewer
                 *  was refilled): a second answer would log it twice.  */
                log_warning(`${gobj_short_name(gobj)}: late failure of the drill ` +
                    `'${path}' dropped, it was already answered: ${comment || ""}`);
                return 0;
            }
        } else {
            /*  A whole document replaces every stub the drills were for.  */
            priv.drills_in_flight.clear();
        }
        if(result < 0) {
            if(path && comment) {
                gobj_send_event(jv, "EV_SUBTREE_ERROR",
                    {path: path, error: comment}, gobj);    // the backend's words
            } else if(path) {
                /*  No word from the backend: our fallback, a KEY, as `i18n`
                 *  -- the viewer draws it translated, and it changes
                 *  language with the app. As `error` it was drawn raw.  */
                gobj_send_event(jv, "EV_SUBTREE_ERROR",
                    {path: path, i18n: "print-tranger failed"}, gobj);
            } else {
                yui_shell_show_error(yui_shell_of(gobj),
                    /* i18n: data */ comment || "print-tranger failed", {t: t});
            }
            return 0;
        }
        if(path) {
            gobj_send_event(jv, "EV_SUBTREE_LOADED", {path: path, json: data}, gobj);
        } else {
            gobj_send_event(jv, "EV_SET_JSON", {json: data}, gobj);
        }
        return 0;
    }

    /*
     *  A parent re-read because a link or an unlink moved its hook
     *  (ac_treedb_node_linked). Before the generic error path: its
     *  failure is a warning, never the app-wide modal.
     */
    if(command === "node") {
        return answer_linked_parent_reread(gobj, result, comment, data, kw_command);
    }

    if(result < 0) {
        if(command === "descs") {
            /*  The schema couldn't load (not a treedb, no authz for it, backend
             *  down…). Show an inline banner in the view rather than a blocking
             *  app-modal that wedges the whole SPA behind an empty tab. */
            show_load_error(gobj, t(/* i18n: data */ comment));
        } else {
            yui_shell_show_error(yui_shell_of(gobj), /* i18n: data */ comment, {t: t});
        }
        // HACK don't return for non-descs, pass errors when need it.
    }

    switch(command) {
        case "descs":
            if(result >= 0) {
                process_treedb_descs(gobj, data);
            }
            break;

        case "nodes":
            if(result >= 0) {
                /*  Every record of the topic, as it is now  */
                forget_topic_rereads(gobj, kw_get_str(gobj, kw_command, "topic_name", "", 0));
                /*
                 *  Here it could update cols of `descs`
                 *  seeing if they have changed in schema argument (controlling the version?)
                 *  Now the schema pass to creation of nodes is get from `descs`.
                 */
                gobj_send_event(priv.gobj_nodes_tree,
                    "EV_LOAD_DATA",
                    {
                        kw_command: kw_command,
                        schema: schema,
                        data: data
                    },
                    gobj
                );
            }
            break;

        case "create-node":
        case "update-node":
        case "delete-node":
        case "link-nodes":
        case "unlink-nodes":
            /*
             *  The graph redraws itself from the treedb's own EV_TREEDB_NODE_*
             *  events, which arrive for EVERY writer. This says what those
             *  cannot: THIS view has just written, and the yuno took it. A host
             *  whose save is not finished with the record -- a schema editor,
             *  where the yuno still has to be restarted to re-read the schema --
             *  needs exactly that, and cannot use the node events without
             *  answering its own writes in a loop.
             *
             *  Same event and same kw as C_YUI_TREEDB_TOPICS, plus `command`:
             *  in a graph a LINK is as much a write as a record is, and a
             *  link adds its two refs. Read from what THIS view knows and
             *  from the answer, never from the request: the frame carries
             *  back only `__md_command__`. `treedb_name` is the view's,
             *  `record` is the node the store answered (the child, for a
             *  link).
             *
             *  `__graphs__` is EXCLUDED, and that exclusion is the point of
             *  reading this comment: the view writes that topic ITSELF, one
             *  record per topic, every time the layout is saved. It is this
             *  view's bookkeeping, not the operator's data -- reporting it
             *  would tell a schema editor that the schema changed because
             *  somebody dragged a node.
             */
            if(result < 0 && command === "update-node") {
                graphs_write_refused(gobj,
                    kw_get_str(gobj, kw_command, "topic_name", "", 0),
                    kw_get_str(gobj, kw_command, "graph_topic", "", 0),
                    kw_command ? kw_command.graphs_load : undefined);
            }
            if(result >= 0 &&
                kw_get_str(gobj, kw_command, "topic_name", "", 0) !== "__graphs__") {
                let written = {
                    treedb_name: priv.treedb_name,
                    topic_name:  kw_get_str(gobj, kw_command, "topic_name", "", 0),
                    record:      answered_record(data),
                    created:     (command === "create-node"),
                    command:     command
                };
                if(command === "link-nodes" || command === "unlink-nodes") {
                    written.parent_ref = kw_get_str(gobj, kw_command, "parent_ref", "", 0);
                    written.child_ref = kw_get_str(gobj, kw_command, "child_ref", "", 0);
                }
                gobj_publish_event(gobj, "EV_RECORD_WRITTEN", written);
            }
            break;

        default:
            log_error(`${gobj_short_name(gobj)} Command unknown: ${command}`);
    }

    return 0;
}

/********************************************
 *  Remote subscription response
 ********************************************/
function ac_treedb_node_created(gobj, event, kw, src)
{
    if(!sent_by_transport(gobj, event, src)) {
        return -1;      // Warning already logged, once a minute
    }

    let priv = gobj.priv;
    let treedb_name = kw_get_str(gobj, kw, "treedb_name", "", 0);
    let topic_name = kw_get_str(gobj, kw, "topic_name", "", 0);
    let node = kw_get_dict_value(gobj, kw, "node", null, 0);

    if(treedb_name !== priv.treedb_name) {
        log_error("It's not my treedb_name: " + treedb_name);
        return 0;
    }

    let schema = priv.descs[topic_name];

    if(priv.gobj_nodes_tree) {
        gobj_send_event(priv.gobj_nodes_tree,
            "EV_NODE_CREATED",
            {
                schema: schema,
                topic_name: topic_name,
                node: node
            },
            gobj
        );
    }

    return 0;
}

/********************************************
 *  Remote subscription response
 ********************************************/
function ac_treedb_node_updated(gobj, event, kw, src)
{
    if(!sent_by_transport(gobj, event, src)) {
        return -1;      // Warning already logged, once a minute
    }

    let priv = gobj.priv;
    let treedb_name = kw_get_str(gobj, kw, "treedb_name", "", 0);
    let topic_name = kw_get_str(gobj, kw, "topic_name", "", 0);
    let node = kw_get_dict_value(gobj, kw, "node", null, 0);

    if(treedb_name !== priv.treedb_name) {
        log_error("It's not my treedb_name: " + treedb_name);
        return 0;
    }

    if(priv.gobj_nodes_tree) {
        gobj_send_event(priv.gobj_nodes_tree,
            "EV_NODE_UPDATED",
            {
                topic_name: topic_name,
                node: node
            },
            gobj
        );
    }

    return 0;
}

/********************************************
 *  Remote subscription response: two nodes were LINKED or UNLINKED
 *  (by us, or by another operator on the same treedb).
 *
 *  The kw is the relationship, not a node:
 *      {hook_name, parent_topic_name, child_topic_name,
 *       parent_id, child_id, treedb_name}
 *
 *  An edge IS a fkey of the CHILD (link-saves-child), and the treedb
 *  publishes the child it saved as its own EV_TREEDB_NODE_UPDATED: that
 *  update is what moves the edge (ac_treedb_node_updated), so the child is
 *  NOT read again here. It was, and a link cost three updates of the
 *  engine and two reads: the child's update, the child read again (the
 *  same record), and the parent. A link that saves no child (the pair was
 *  linked already, or only the parent's hook was filled) moved no fkey:
 *  there is no edge to move.
 *
 *  The PARENT is what the event does not carry: its hook (the children
 *  list it shows, and what the hook-data viewer reads) changed in memory
 *  even though it was never saved. It is read again, one read in flight
 *  per parent (reread_linked_parent).
 *
 *  Only a topic already loaded in the graph is re-read: a link to a topic
 *  the user never opened has no node here to update.
 ********************************************/
function ac_treedb_node_linked(gobj, event, kw, src)
{
    if(!sent_by_transport(gobj, event, src)) {
        return -1;      // Warning already logged, once a minute
    }

    let priv = gobj.priv;
    let treedb_name = kw_get_str(gobj, kw, "treedb_name", "", 0);
    let parent_topic_name = kw_get_str(gobj, kw, "parent_topic_name", "", 0);
    let parent_id = kw_get_str(gobj, kw, "parent_id", "", 0);
    let child_id = kw_get_str(gobj, kw, "child_id", "", 0);

    if(treedb_name !== priv.treedb_name) {
        log_error("It's not my treedb_name: " + treedb_name);
        return 0;
    }
    if(!child_id || !parent_id) {
        log_error(`${gobj_short_name(gobj)}: ${event} without parent_id/child_id`);
        return -1;
    }

    if(!priv._topics_subscribed[parent_topic_name]) {
        return 0;
    }

    return reread_linked_parent(gobj, treedb_name, parent_topic_name, parent_id); // Error already logged
}

/********************************************
 *  Remote subscription response
 ********************************************/
function ac_treedb_node_deleted(gobj, event, kw, src)
{
    if(!sent_by_transport(gobj, event, src)) {
        return -1;      // Warning already logged, once a minute
    }

    let priv = gobj.priv;
    let treedb_name = kw_get_str(gobj, kw, "treedb_name", "", 0);
    let topic_name = kw_get_str(gobj, kw, "topic_name", "", 0);
    let node = kw_get_dict_value(gobj, kw, "node", null, 0);

    if(treedb_name !== priv.treedb_name) {
        log_error("It's not my treedb_name: " + treedb_name);
        return 0;
    }

    if(priv.gobj_nodes_tree) {
        gobj_send_event(priv.gobj_nodes_tree,
            "EV_NODE_DELETED",
            {
                topic_name: topic_name,
                node: node
            },
            gobj
        );
    }

    return 0;
}

/********************************************
 *  Refresh treedb action
 ********************************************/
function ac_refresh_treedb(gobj, event, kw, src)
{
    /*
     *  Get data
     */
    refresh_data(gobj);
    return 0;
}

/********************************************
 *  Open the raw-tranger JSON viewer.
 ********************************************/
function ac_open_json(gobj, event, kw, src)
{
    open_json_viewer(gobj);
    return 0;
}

/********************************************
 *  The viewer asked to load a collapsed subtree: re-issue print-tranger
 *  for that path. The answer returns through ac_mt_command_answer and is
 *  fed back as EV_SUBTREE_LOADED / EV_SUBTREE_ERROR.
 ********************************************/
function ac_json_expand_path(gobj, event, kw, src)
{
    request_print_tranger(gobj, (kw && kw.path) || "");
    return 0;
}

/********************************************
 *  The JSON viewer was dismissed (X / dock / Escape / back), or torn down
 *  by close_json_viewer(): release the viewer and clear the refs.
 ********************************************/
function ac_json_closed(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let jv = priv.json_gobj;
    priv.json_gobj = null;
    priv.json_win = null;
    priv.json_modal = null;
    priv.drills_in_flight.clear();
    if(jv && is_gobj(jv)) {
        try {
            /*  STOP before destroy — the viewer was STARTED in open_json_viewer
             *  (see close_json_viewer for the full rationale). */
            gobj_stop(jv);
            gobj_destroy(jv);
        } catch(e) {
            log_warning(`${gobj_short_name(gobj)}: already gone: ${e}`);
        }
    }
    return 0;
}

/********************************************
 *  Event from G6_nodes_tree
 *  kw: {
 *      treedb_name,
 *      parent_topic_name,
 *      child_topic_name,
 *      child_field_name,
 *      child_field_value,
 *      click_x,
 *      click_y
 *  }
 ********************************************/
function ac_show_hook_data(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let treedb_name = kw.treedb_name;
    let parent_topic_name = kw.parent_topic_name;
    let child_topic_name = kw.child_topic_name;
    let child_field_name = kw.child_field_name;
    let child_field_value = kw.child_field_value;

    if(!priv.hook_data_viewer) {
        trace_msg(kw);
        return 0;
    }

    let name = "Graph Hook>" + treedb_name + ">" +
        parent_topic_name + ">" +
        child_topic_name + ">" +
        child_field_name + ">" +
        child_field_value;
    let found_gobj = gobj_find_service(name);
    if(!found_gobj) {
        found_gobj = gobj_create_service(
            name,
            priv.hook_data_viewer,
            kw,
            gobj
        );
        gobj_start(found_gobj);
    } else {
        gobj_send_event(found_gobj, "EV_TOGGLE", {}, gobj);
    }

    return 0;
}

/********************************************
 *  Event from G6_nodes_tree
 ********************************************/
function ac_show_treedb_topic(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let topic_name = kw.topic_name;

    if(!priv.gobj_treedb_tables) {
        log_error("gobj_treedb_tables not available");
        return 0;
    }

    let gobj_topic_formtable = gobj_send_event(priv.gobj_treedb_tables,
        "EV_GET_TOPIC_FORMTABLE",
        {
            topic_name: topic_name
        },
        gobj
    );

    if(gobj_topic_formtable) {
        gobj_send_event(gobj_topic_formtable, "EV_TOGGLE", {}, gobj);
    } else {
        log_error("Topic Formtable not found: " + topic_name);
    }

    return 0;
}

/********************************************
 *  Event from G6_nodes_tree
 *  kw: {
 *      treedb_name,
 *      topic_name,
 *      record
 *  }
 ********************************************/
function ac_vertex_clicked(gobj, event, kw, src)
{
    return 0;
}

/********************************************
 *  Event from G6_nodes_tree
 *  kw: {
 *      child_topic_name,
 *      child_topic_id,
 *      child_fkey,
 *      parent_topic_name,
 *      parent_topic_id,
 *      parent_hook
 * }
 ********************************************/
function ac_edge_clicked(gobj, event, kw, src)
{
    return 0;
}

/********************************************
 *  Message from G6_nodes_tree
 *  kw: {
 *      topic_name,
 *      record,
 *      options
 *  }
 *  Send to backend
 ********************************************/
function ac_create_node(gobj, event, kw, src)
{
    let priv = gobj.priv;

    if(refuse_if_readonly(gobj, event)) {
        return -1;
    }

    let treedb_name = priv.treedb_name;
    let topic_name = kw.topic_name;
    let record = kw.record;
    let options = kw.options || {};

    return treedb_create_node(
        gobj,
        treedb_name,
        topic_name,
        record,
        options
    );
}

/********************************************
 *  Message from G6_nodes_tree
 *  kw: {
 *      topic_name,
 *      record,
 *      options
 *  }
 *  Send to backend
 ********************************************/
function ac_update_node(gobj, event, kw, src)
{
    let priv = gobj.priv;

    let treedb_name = priv.treedb_name;
    let topic_name = kw.topic_name;
    let record = kw.record;
    let options = kw.options || {};
    let graphs_load = kw.graphs_load;

    if(refuse_if_readonly(gobj, event)) {
        graphs_write_refused(gobj, topic_name, graph_topic_of(record), graphs_load);
        return -1;
    }

    /*  The engine's arrangement is sent with no way back when it lands,
     *  so one that cannot leave must be said here: out of session the
     *  transport may answer nothing at all.  */
    if(topic_name === "__graphs__" && !is_connected(gobj)) {
        log_warning(`${gobj_short_name(gobj)}: no session, the arrangement ` +
            `was not sent`);
        graphs_write_refused(gobj, topic_name, graph_topic_of(record), graphs_load);
        return -1;
    }

    let ret = treedb_update_node(
        gobj,
        treedb_name,
        topic_name,
        record,
        options,
        graphs_load
    );
    if(ret < 0) {
        graphs_write_refused(gobj, topic_name, graph_topic_of(record), graphs_load);
    }
    return ret;
}

/************************************************************
 *  The topic a `__graphs__` record arranges.
 ************************************************************/
function graph_topic_of(record)
{
    if(!record || typeof record !== "object") {
        return "";
    }
    return record.topic || record.id || "";
}

/************************************************************
 *  A write of `__graphs__` did not land. The engine
 *  (C_G6_NODES_TREE) took it for granted when it left -- nothing
 *  answers it when it lands -- so it is told, and its next Save
 *  writes the topic again. Other topics are the operator's data:
 *  the answer's error says what happened to them. `graphs_load` is
 *  the engine's load the write was sent from, handed back so it can
 *  tell a refusal of an earlier load from one of the current.
 ************************************************************/
function graphs_write_refused(gobj, topic_name, topic, graphs_load)
{
    let priv = gobj.priv;

    if(topic_name !== "__graphs__") {
        return;
    }
    if(!topic) {
        log_error(`${gobj_short_name(gobj)}: a refused __graphs__ write names no topic`);
        return;
    }
    if(!priv.gobj_nodes_tree) {
        return;     /*  no engine: nothing believes it was saved  */
    }
    let kw = {topic: topic};
    if(graphs_load !== undefined) {
        kw.graphs_load = graphs_load;
    }
    gobj_send_event(priv.gobj_nodes_tree, "EV_GRAPHS_WRITE_REFUSED", kw, gobj);
}

/********************************************
 *  Message from G6_nodes_tree
 *  kw: {
 *      topic_name,
 *      record,
 *      options
 *  }
 *  Send to backend
 ********************************************/
function ac_delete_node(gobj, event, kw, src)
{
    let priv = gobj.priv;

    if(refuse_if_readonly(gobj, event)) {
        return -1;
    }

    let treedb_name = priv.treedb_name;
    let topic_name = kw.topic_name;
    let record = kw.record;
    let options = kw.options || {};

    return treedb_delete_node(
        gobj,
        treedb_name,
        topic_name,
        record,
        options
    );
}

/********************************************
 *  Message from G6_nodes_tree
 *  kw: {
 *      parent_ref,
 *      child_ref,
 *      options
 *  }
 *  Send to backend
 ********************************************/
function ac_link_nodes(gobj, event, kw, src)
{
    let priv = gobj.priv;

    if(refuse_if_readonly(gobj, event)) {
        return -1;
    }

    let treedb_name = priv.treedb_name;
    let parent_ref = kw.parent_ref;
    let child_ref = kw.child_ref;
    let options = kw.options || {};

    return treedb_link_nodes(
        gobj,
        treedb_name,
        parent_ref,
        child_ref,
        options
    );
}

/********************************************
 *  Message from G6_nodes_tree
 *  kw: {
 *      parent_ref,
 *      child_ref,
 *      options
 *  }
 *  Send to backend
 ********************************************/
function ac_unlink_nodes(gobj, event, kw, src)
{
    let priv = gobj.priv;

    if(refuse_if_readonly(gobj, event)) {
        return -1;
    }

    let treedb_name = priv.treedb_name;
    let parent_ref = kw.parent_ref;
    let child_ref = kw.child_ref;
    let options = kw.options || {};

    return treedb_unlink_nodes(
        gobj,
        treedb_name,
        parent_ref,
        child_ref,
        options
    );
}

/********************************************
 *  Message from G6_nodes_tree
 ********************************************/
function ac_run_node(gobj, event, kw, src)
{
    // TODO what is this?
    // let record = kw.record;
    //
    // let url = record.url;
    // let dst_role = record.dst_role;
    // let dst_service = record.dst_service;
    // let dst_yuno = record.dst_yuno;
    // let viewer_engine = record.viewer_engine;
    //
    // let gclass = gclass_find_by_name(viewer_engine);
    // if(!gclass) {
    //     log_error("Viewer engine (gclass) not found: " + viewer_engine);
    //     return -1;
    // }
    //
    // let name = viewer_engine + ">" + url + ">" + dst_role + ">" + dst_service;
    // let found_gobj = gobj_find_service(name);
    // if(!found_gobj) {
    //     found_gobj = gobj_create_service(
    //         name,
    //         gclass,
    //         {
    //             is_pinhold_window: true,
    //             window_title: name,
    //             window_image: "",
    //
    //             dst_role: dst_role,
    //             dst_service: dst_service,
    //             dst_yuno: dst_yuno,
    //             url: url
    //         },
    //         gobj
    //     );
    //     gobj_start(found_gobj);
    // } else {
    //     gobj_send_event(found_gobj, "EV_TOGGLE", {}, gobj);
    // }

    return 0;
}

/********************************************
 *  From wrapped $ui, destroy self
 *  - Top toolbar informing of window close
 *      {destroying: true}   Window destroying
 *      {destroying: false}  Window minifying
 ********************************************/
function ac_close_window(gobj, event, kw, src)
{
    let priv = gobj.priv;

    if(priv.is_pinhold_window) {
        gobj_destroy(gobj);
    }
    return 0;
}

/************************************************************
 *
 ************************************************************/
function ac_set_layout(gobj, event, kw, src)
{
    let priv = gobj.priv;

    let layout = kw.layout;
    gobj_write_str_attr(gobj, "layout", layout);
    gobj_save_persistent_attrs(gobj, "layout");

    let $layout_select = priv.$container.querySelector('.GRAPH_LAYOUT_SELECT');
    $layout_select.value = priv.layout;

    gobj_send_event(
        priv.gobj_nodes_tree,
        "EV_SET_LAYOUT",
        {
            layout: layout
        },
        gobj
    );
    refresh_layout_stepper(gobj);
    refresh_node_shape_buttons(gobj, priv.$container);

    return 0;
}

/************************************************************
 *  One press of the layout stepper (EV_STEP_LAYOUT {step}): the
 *  layout before or after the one the engine is using, in the order
 *  it offers them. The buttons are disabled at the ends, so a step
 *  out of the list is a sender that did not read them.
 ************************************************************/
function ac_step_layout(gobj, event, kw, src)
{
    let priv = gobj.priv;

    let step = (kw && kw.step) || 0;
    let names = gobj_read_attr(priv.gobj_nodes_tree, "layout_names") || [];
    let index = names.indexOf(gobj_read_str_attr(priv.gobj_nodes_tree, "layout")) + step;
    if(step === 0 || index < 0 || index >= names.length) {
        log_error(`${gobj_short_name(gobj)}: layout step ${step} is out of the list`);
        return -1;
    }

    gobj_send_event(gobj, "EV_SET_LAYOUT", {layout: names[index]}, gobj);
    return 0;
}

/************************************************************
 *
 ************************************************************/
function ac_set_operation_mode(gobj, event, kw, src)
{
    let priv = gobj.priv;

    let operation_mode = kw.operation_mode;
    if(operation_mode === "edition" && gobj_read_bool_attr(gobj, "readonly")) {
        /*  The select does not offer it on a replica, so getting here means
         *  the event came from somewhere else -- and it is the mode that
         *  turns on every write affordance.  */
        log_error(`${gobj_short_name(gobj)}: edition mode refused, treedb ` +
            `'${gobj_read_str_attr(gobj, "treedb_name")}' is READ-ONLY`);
        return -1;
    }
    gobj_write_str_attr(gobj, "operation_mode", operation_mode);
    gobj_save_persistent_attrs(gobj, "operation_mode");

    let $operation_mode_select = priv.$container.querySelector('.GRAPH_MODE_SELECT');
    $operation_mode_select.value = priv.operation_mode;

    gobj_send_event(
        priv.gobj_nodes_tree,
        "EV_SET_OPERATION_MODE",
        {
            operation_mode: operation_mode
        },
        gobj
    );

    /*
     *  Announce the change so an embedder can mirror it (e.g. into
     *  the URL route).  Optional subscriber: EVF_NO_WARN_SUBS.
     */
    gobj_publish_event(gobj, "EV_OPERATION_MODE_CHANGED", {
        operation_mode: operation_mode
    });

    return 0;
}

/************************************************************
 *  Focus the graph on a topic (a topic card's graph icon, or a
 *  `.../graphs/db/<sel>/<topic>` deep link): forward it to the G6
 *  tree, which centres + highlights that topic's nodes (deferring
 *  until its data is loaded).
 ************************************************************/
/************************************************************
 *  Fill the legend strip with one entry per topic: a swatch in the
 *  topic's colour and its name. The colours belong to the graph child —
 *  it assigns them from its palette when the schema arrives — so they
 *  are read from there and never guessed twice.
 *
 *  An entry is a BUTTON: clicking it focuses that topic, clicking the
 *  focused one clears the focus. The focus travels the same way a topic
 *  card's graph icon travels — as EV_TOPIC_SELECTED, which the host turns
 *  into the URL, so what you are looking at stays linkable.
 ************************************************************/
/*  The legend is the strip UNDER the toolbar, and the two are read as
 *  one thing: it is a layer CONTROL, so it is built at the toolbar's
 *  size and not one step under it. `is-small` was kept for its
 *  padding, on the argument that a chip per topic has to fit on one
 *  row -- and the strip SCROLLS sideways (`overflow-x:auto`), so it
 *  never had to fit anything. It is gone.
 *
 *  The count is the one deliberate step down: it is the number beside
 *  the name, not the name. `has-text-grey` is what it used to wear,
 *  and Bulma's grey on the dark scheme is 3.86:1 -- under the 4.5 that
 *  small text needs, which is why it read as a smudge. It takes the
 *  chip's own colour at 80%: 12:1 in dark, 10:1 in light, and still
 *  visibly secondary.  */
const LEGEND_GLYPH_STYLE = `font-size:${YUI_TOOLBAR_ICON_SIZE}; line-height:1; color:inherit;`;
const LEGEND_NAME_STYLE  = 'font-size:1rem; line-height:1.2;';
const LEGEND_COUNT_STYLE = 'margin-left:.4rem; font-size:.875rem; opacity:.8;';

/*  The MAIN topic is the trunk the whole tree hangs from, and it was
 *  the one chip drawn as unavailable: its body was a `<button
 *  disabled>` (because it cannot be hidden) and Bulma paints that at
 *  half opacity, with its star a grey `span` beside four bright ones.
 *  The most important chip of the strip read as the dead one.
 *
 *  It is not a button any more -- a control that does nothing should
 *  not look like a control that is broken. It is a `div` wearing the
 *  same `.button` skin, at full strength, with the name in bold and
 *  the star in gold.  */
const LEGEND_MAIN_NAME_STYLE = LEGEND_NAME_STYLE + ' font-weight:700;';
/*  `--bulma-warning-on-scheme` and NOT `--bulma-warning`: the raw
 *  brand colour is the same bright gold in both schemes, which is
 *  10.4:1 on the dark ground and **1.75:1** on the light one -- a
 *  star nobody could see in daylight. The `-on-scheme` variant is
 *  what Bulma keeps for a brand colour used as INK: the same hue,
 *  darkened to 23% lightness when the scheme is light.  */
const LEGEND_STAR_MAIN_STYLE = LEGEND_GLYPH_STYLE +
    ' color:var(--bulma-warning-on-scheme, var(--bulma-warning, #ffdd57));';

/*  The focused chip is HIGHLIGHTED, not pressed. The body of a chip is
 *  the show/hide toggle, and that is what its `aria-pressed` says;
 *  the focus belongs to the crosshair next to it, which is the button
 *  that looks pressed. 7.23.73 painted the body with `pressed_state`
 *  as well, so the eye and the screen reader read two different
 *  states off one button -- and the count, `has-text-grey` by Bulma's
 *  `!important`, sat grey on the near-black at 2.7:1. A ring inside
 *  the border marks the chip without repainting anything in it.
 *  Inset, because a chip lives in a `has-addons` group and a shadow
 *  outside the box is clipped by its neighbours.  */
const LEGEND_FOCUSED_STYLE = 'box-shadow: inset 0 0 0 2px var(--bulma-text, #2e333d);';

/************************************************************
 *  The name of a topic in the legend: schema data, never markup.
 ************************************************************/
function legend_name_item(topic_name, is_main, hidden)
{
    return ['span', {class: 'GRAPH_LEGEND_NAME',
                     style: (is_main? LEGEND_MAIN_NAME_STYLE : LEGEND_NAME_STYLE) +
                            (hidden? ' text-decoration:line-through; opacity:.6;' : '')},
            text_node(topic_name)];
}

function refresh_legend(gobj)
{
    let priv = gobj.priv;
    let $container = gobj_read_attr(gobj, "$container");
    if(!$container) {
        return;
    }
    let $legend = $container.querySelector(".GRAPH_LEGEND");
    if(!$legend) {
        return;
    }

    let state = priv._legend_state;
    $legend.textContent = "";
    if(!state || !is_array(state.topics)) {
        return;     /*  nothing drawn yet: the engine has not spoken  */
    }

    /*  ALPHABETICAL, always, and the main topic takes no seat of its
     *  own. It used to lead the strip, so starring a topic moved every
     *  chip -- the one just pressed jumped out from under the pointer
     *  -- and the rest came in the backend's order, which is not the
     *  same from one load to the next. A chip is found by WHERE it is;
     *  the main one is already told apart by its gold star and its
     *  bold name.  */
    let topics = state.topics.slice().sort((a, b) => {
        return String(a.topic).localeCompare(String(b.topic));
    });

    /*  Only a topic hooked to ITSELF can be the main one, so only those
     *  offer the star -- and only when there is more than one to pick
     *  from: with a single hierarchical topic the choice is made.  */
    let hierarchical_count = topics.filter((e) => e.hierarchical && !e.hidden).length;

    for(let entry of topics) {
        let topic_name = entry.topic;
        let is_main = (topic_name === state.main_topic);
        let focused = (priv.focus_topic === topic_name);
        let hidden = !!entry.hidden;

        /*  A control with a small, named target for each of the things
         *  the strip can do, so a finger lands on ONE of them:
         *      the body      show / hide (the main topic cannot be hidden)
         *      ★             make it the main topic
         *      +N            show / hide its loose records
         *      ⌖             highlight (the focus)
         *  The names are DATA: a topic name carries no i18n key and is
         *  never translated; the counts are numbers.  */
        let controls = [];

        controls.push(
            ['span', {class: 'GRAPH_LEGEND_SWATCH',
                      style: `display:inline-block; width:.8rem; height:.8rem; ` +
                             `border-radius:3px; margin-right:.35rem; flex:0 0 auto; ` +
                             `background:${entry.color || "#94a3b8"}; ` +
                             `border:1px solid rgba(0,0,0,.25);` +
                             (hidden? 'opacity:.35;' : '')}],
            legend_name_item(topic_name, is_main, hidden),
            ['span', {class: 'GRAPH_LEGEND_COUNT',
                      style: LEGEND_COUNT_STYLE},
             hidden? `${entry.total}` : `${entry.visible}/${entry.total}`]
        );

        const body_key = is_main? 'main topic' : (hidden? 'show topic' : 'hide topic');

        /*  Built as an object first: an attribute that is `undefined`
         *  is still SET by createElement2 (to the string "undefined"),
         *  and a `disabled="undefined"` button is a disabled button --
         *  every chip was dead except its star.  */
        let body_attrs = {
            class: 'GRAPH_LEGEND_ITEM button' +
                   (focused? ' GRAPH_LEGEND_FOCUSED' : '') +
                   (is_main? ' GRAPH_LEGEND_MAIN' : ''),
            type: 'button',
            style: 'gap:0; flex:0 0 auto;' + (focused? ' ' + LEGEND_FOCUSED_STYLE : ''),
            /*  The KEY as well as the text: the strip is redrawn only
             *  when the engine speaks again (EV_LEGEND_STATE), and a
             *  language change is not that -- refresh_language() reaches
             *  what carries `data-i18n-title` and nothing else. The key
             *  is picked here because the chip is rebuilt whenever the
             *  state behind it changes.  */
            title: t(body_key),
            'data-i18n-title': body_key,
            'aria-label': topic_name,
            'aria-pressed': hidden? 'false' : 'true',
        };
        /*  The main topic cannot be hidden, so its body is not a toggle
         *  and must not be drawn as one that is broken: a `div` with the
         *  same `.button` skin, at full strength. `disabled` on a button
         *  is Bulma's half opacity, which put the trunk of the tree in
         *  the strip's weakest chip.  */
        let $body;
        if(is_main) {
            delete body_attrs['aria-pressed'];
            $body = createElement2(['div', body_attrs, controls]);
        } else {
            $body = createElement2(
                ['button', body_attrs, controls, {
                    click: (evt) => {
                        evt.stopPropagation();
                        gobj_send_event(gobj, "EV_LEGEND_TOPIC",
                            {topic: topic_name, action: "toggle"}, gobj);
                    }
                }]
            );
        }

        let extras = [];

        /*  The star: filled on the main one, hollow on the others,
         *  where it moves the star. On a main topic the READER chose it
         *  is a button too: pressing it hands the choice back to the
         *  graph (deduced again). On a deduced one it is a mark.  */
        if(is_main && state.main_chosen) {
            /*  MARKED, not pressed -- the same distinction the focused
             *  chip makes two constants above, and for the same reason
             *  here: the star IS the gold mark of the main topic, and a
             *  `pressed_state` repaints the ground under it. 7.23.99
             *  made the glyph inherit the pressed ink so it could be
             *  seen at all; that cost the colour, which is what the
             *  star says. The ring inside the border marks the CHOICE
             *  and leaves the gold alone.  */
            extras.push(['button', {class: 'GRAPH_LEGEND_STAR button',
                                    type: 'button',
                                    style: 'padding:0 .5rem; ' + LEGEND_FOCUSED_STYLE,
                                    title: t('main topic'), 'data-i18n-title': 'main topic',
                                    'aria-label': t('main topic'),
                                    'data-i18n-aria-label': 'main topic',
                                    'aria-pressed': 'true'},
                         [['span', {style: LEGEND_STAR_MAIN_STYLE}, '★']], {
                click: (evt) => {
                    evt.stopPropagation();
                    gobj_send_event(gobj, "EV_LEGEND_TOPIC",
                        {topic: "", action: "main"}, gobj);
                }
            }]);
        } else if(is_main) {
            /*  Deduced, not chosen: a MARK and not a button. Gold and at
             *  full strength all the same -- `is-static` painted it the
             *  grey of something switched off, next to four bright
             *  stars that only offer to become this one.  */
            extras.push(['span', {class: 'GRAPH_LEGEND_STAR button',
                                  style: 'padding:0 .5rem; cursor:default;',
                                  title: t('main topic'), 'data-i18n-title': 'main topic'},
                         [['span', {style: LEGEND_STAR_MAIN_STYLE}, '★']]]);
        } else if(!hidden && entry.hierarchical && hierarchical_count > 1) {
            extras.push(['button', {class: 'GRAPH_LEGEND_STAR button',
                                    type: 'button', style: 'padding:0 .5rem;',
                                    title: t('main topic'), 'data-i18n-title': 'main topic',
                                    'aria-label': t('main topic'),
                                    'data-i18n-aria-label': 'main topic'},
                         [['span', {style: LEGEND_GLYPH_STYLE}, '☆']], {
                click: (evt) => {
                    evt.stopPropagation();
                    gobj_send_event(gobj, "EV_LEGEND_TOPIC",
                        {topic: topic_name, action: "main"}, gobj);
                }
            }]);
        }

        /*  Loose records: the ones that should hang from the main tree
         *  and do not. Only where there are any, and only for a topic
         *  the schema hangs from the main one.  */
        if(!hidden && entry.linked && entry.loose > 0) {
            extras.push(['button', {
                class: 'GRAPH_LEGEND_LOOSE button' +
                       (entry.loose_shown? ' pressed_state' : ''),
                type: 'button', style: 'padding:0 .55rem;',
                title: t('loose records'), 'data-i18n-title': 'loose records',
                'aria-label': t('loose records'),
                'data-i18n-aria-label': 'loose records',
                'aria-pressed': entry.loose_shown? 'true' : 'false'
            }, `+${entry.loose}`, {
                click: (evt) => {
                    evt.stopPropagation();
                    gobj_send_event(gobj, "EV_LEGEND_TOPIC",
                        {topic: topic_name, action: "loose"}, gobj);
                }
            }]);
        }

        if(!hidden) {
            extras.push(['button', {
                class: 'GRAPH_LEGEND_FOCUS button' +
                       (focused? ' pressed_state' : ''),
                type: 'button', style: 'padding:0 .5rem;',
                title: t('highlight topic'), 'data-i18n-title': 'highlight topic',
                'aria-label': t('highlight topic'),
                'data-i18n-aria-label': 'highlight topic',
                'aria-pressed': focused? 'true' : 'false'
            }, [['i', {class: 'yi-location-crosshairs', style: LEGEND_GLYPH_STYLE}]], {
                click: (evt) => {
                    evt.stopPropagation();
                    gobj_send_event(gobj, "EV_LEGEND_TOPIC",
                        {topic: topic_name, action: "focus"}, gobj);
                }
            }]);
        }

        let $chip = createElement2(
            /*  `align-items: stretch`: Bulma's `.buttons` centres its
             *  children, so the star and the crosshair -- a glyph and
             *  nothing else -- stood 20px tall beside a 30px chip body
             *  that carries a swatch, a name and a count. In a
             *  `has-addons` group that reads as three buttons of three
             *  heights welded together.  */
            ['div', {class: 'GRAPH_LEGEND_CHIP buttons has-addons',
                     style: 'margin:0; flex:0 0 auto; flex-wrap:nowrap; ' +
                            'align-items:stretch;'},
             [$body].concat(extras.map((spec) => createElement2(spec)))]
        );
        $legend.appendChild($chip);
    }
}

/************************************************************
 *  The application changed language. `refresh_language()` has
 *  already been over the document by now (the shell runs it
 *  before publishing), so what is left is what carries no key:
 *  the legend, whose chips say an ACTION that depends on the
 *  state, and the find box's counted line.
 ************************************************************/
function ac_language_changed(gobj, event, kw, src)
{
    refresh_legend(gobj);
    refresh_find_result(gobj);
    return 0;
}

/************************************************************
 *  The engine said what is drawn: repaint the strip.
 ************************************************************/
function ac_legend_state(gobj, event, kw, src)
{
    let priv = gobj.priv;
    priv._legend_state = kw || null;
    refresh_legend(gobj);
    refresh_fold_level(gobj);
    return 0;
}

/************************************************************
 *
 ************************************************************/
/************************************************************
 *  One of the legend's settings changed: write it, SAVE it (they
 *  are the reader's, per treedb) and tell the engine.
 ************************************************************/
function set_legend_list_attr(gobj, name, event_name, topics)
{
    let priv = gobj.priv;

    gobj_write_attr(gobj, name, topics);
    gobj_save_persistent_attrs(gobj, name);
    if(priv.gobj_nodes_tree) {
        gobj_send_event(priv.gobj_nodes_tree, event_name, {topics: topics}, gobj);
    }
}

function legend_list_attr(gobj, name)
{
    let list = gobj_read_attr(gobj, name);
    return is_array(list)? list.slice() : [];
}

/************************************************************
 *  A legend entry was clicked: focus that topic, or clear the focus if
 *  it was already the focused one. Published UP rather than applied
 *  here, so the URL follows — the host owns the route.
 ************************************************************/
function ac_legend_topic(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let topic = (kw && kw.topic) || "";
    let action = (kw && kw.action) || "focus";
    if(!topic && action !== "main") {
        log_error(`${gobj_short_name(gobj)}: legend click with no topic`);
        return -1;
    }

    let state = priv._legend_state || {};

    switch(action) {
        case "toggle": {
            /*  Show or hide the topic. Never the main one: hiding the
             *  trunk turns everything into roots, which is the pile.  */
            if(topic === state.main_topic) {
                log_error(`${gobj_short_name(gobj)}: the main topic '${topic}' cannot be hidden`);
                return -1;
            }
            let hidden = legend_list_attr(gobj, "hidden_topics");
            if(str_in_list(hidden, topic)) {
                delete_from_list(hidden, topic);
            } else {
                hidden.push(topic);
            }
            set_legend_list_attr(gobj, "hidden_topics", "EV_SET_HIDDEN_TOPICS", hidden);
            return 0;
        }

        case "loose": {
            let loose = legend_list_attr(gobj, "loose_topics");
            if(str_in_list(loose, topic)) {
                delete_from_list(loose, topic);
            } else {
                loose.push(topic);
            }
            set_legend_list_attr(gobj, "loose_topics", "EV_SET_LOOSE_TOPICS", loose);
            return 0;
        }

        case "main": {
            gobj_write_str_attr(gobj, "main_topic", topic);
            gobj_save_persistent_attrs(gobj, "main_topic");
            if(priv.gobj_nodes_tree) {
                gobj_send_event(priv.gobj_nodes_tree, "EV_SET_MAIN_TOPIC", {topic: topic}, gobj);
            }
            return 0;
        }

        case "focus":
            break;

        default:
            log_error(`${gobj_short_name(gobj)}: legend action unknown: ${action}`);
            return -1;
    }

    let next = (priv.focus_topic === topic)? "" : topic;

    /*  APPLY, then announce — in that order, and both halves are needed.
     *  The host mirrors the announcement into the URL and remembers the
     *  segment it just wrote, so the route change it causes comes back
     *  DEDUPED: a legend that only announced moved the URL and focused
     *  nothing. This is the same contract the topics view keeps, where
     *  clicking a topic shows it and says so.  */
    /*  `reveal: "all"`: a click on the legend is "show me these", and
     *  these means every record of the topic, however deep it is folded
     *  away. The route that lands on a topic sends no `reveal` and gets
     *  one page -- it fires on every load, and a whole topic there is
     *  the pile back before anybody touched anything.  */
    gobj_send_event(gobj, "EV_SET_FOCUS_TOPIC", {topic: next, reveal: "all"}, gobj);
    gobj_publish_event(gobj, "EV_TOPIC_SELECTED", {topic: next});
    return 0;
}

/************************************************************
 *  The child chose a layout for a treedb nobody has arranged yet.
 *  Only the SELECT is moved: the pick is a default, not the user's
 *  choice, so it is not persisted — the day somebody drags a node the
 *  saved geometry exists and `manual` is right again.
 ************************************************************/
function ac_layout_autoset(gobj, event, kw, src)
{
    let $container = gobj_read_attr(gobj, "$container");
    if(!$container) {
        return 0;
    }
    let $select = $container.querySelector(".GRAPH_LAYOUT_SELECT");
    let layout = (kw && kw.layout) || "";
    if(!$select || !layout) {
        return 0;
    }
    $select.value = layout;
    refresh_layout_stepper(gobj);
    refresh_node_shape_buttons(gobj, $container);
    return 0;
}

/************************************************************
 *  The reader moved the camera, and it has settled.
 *
 *  Persisted like every other choice of this toolbar, and for the
 *  same reason: a zoom is a decision, and a decision that dies with
 *  the tab has to be taken again every morning. The engine debounces,
 *  so this runs once per gesture and not once per wheel notch.
 ************************************************************/
function ac_camera_changed(gobj, event, kw, src)
{
    /*  `node` travels with the rest and is not optional: a camera is a
     *  NODE at a viewport pixel, and one rebuilt here as `{zoom, x, y}`
     *  -- which is what this did -- is a camera the engine refuses to
     *  restore, so the graph came back at the right zoom in the wrong
     *  place. Copy the fields the contract names, all of them.  */
    gobj_write_attr(gobj, "camera", {
        zoom: kw.zoom, node: kw.node, x: kw.x, y: kw.y
    });
    gobj_save_persistent_attrs(gobj, "camera");
    return 0;
}

/************************************************************
 *  Forward the find down to the graph child.
 ************************************************************/
function ac_find_nodes(gobj, event, kw, src)
{
    let priv = gobj.priv;
    if(priv.gobj_nodes_tree) {
        gobj_send_event(
            priv.gobj_nodes_tree,
            "EV_FIND_NODES",
            {text: (kw && kw.text) || ""},
            gobj
        );
    }
    return 0;
}

/************************************************************
 *  Enter in the find box: forward the step down to the graph child.
 ************************************************************/
function ac_find_next(gobj, event, kw, src)
{
    let priv = gobj.priv;
    if(priv.gobj_nodes_tree) {
        gobj_send_event(
            priv.gobj_nodes_tree,
            "EV_FIND_NEXT",
            {back: !!(kw && kw.back)},
            gobj
        );
    }
    return 0;
}

/************************************************************
 *  One press of the fold stepper (EV_EXPAND_LEVEL /
 *  EV_COLLAPSE_LEVEL): the level moves by one, is SAVED (the
 *  reader's, per treedb) and reaches the G6 child, which owns
 *  the tree.
 *
 *  The readout moves at once, not when the engine speaks again:
 *  a reconcile is asynchronous, and a second press that came
 *  before it would step from the level already left -- two
 *  presses, one level.
 ************************************************************/
function ac_fold_level_step(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let fold = priv._legend_state && priv._legend_state.fold;

    if(!fold || !(fold.levels > 0)) {
        log_error(`${gobj_short_name(gobj)}: ${event} with no tree to step through`);
        return -1;
    }
    let level = fold.level + ((event === "EV_EXPAND_LEVEL")? 1 : -1);
    if(level < 1 || level > fold.levels) {
        log_error(`${gobj_short_name(gobj)}: ${event}: level ${level} out of 1..${fold.levels}`);
        return -1;
    }

    gobj_write_attr(gobj, "fold_level", level);
    gobj_save_persistent_attrs(gobj, "fold_level");
    fold.level = level;
    refresh_fold_level(gobj);
    if(priv.gobj_nodes_tree) {
        gobj_send_event(priv.gobj_nodes_tree, "EV_SET_FOLD_LEVEL", {level: level}, gobj);
    }
    return 0;
}

/************************************************************
 *  The view of the nodes and the labels toggle of the toolbar:
 *  the attr changes, persists, shows on the control, and reaches
 *  the G6 child, which owns the nodes.
 ************************************************************/
function ac_set_node_mode(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let mode = (kw && NODE_MODES.includes(kw.node_mode))? kw.node_mode : "expanded";

    gobj_write_str_attr(gobj, "node_mode", mode);
    gobj_save_persistent_attrs(gobj, "node_mode");
    refresh_node_shape_buttons(gobj, priv.$container);
    if(priv.gobj_nodes_tree) {
        gobj_send_event(priv.gobj_nodes_tree, "EV_SET_NODE_MODE", {node_mode: mode}, gobj);
    }
    return 0;
}

function ac_toggle_edge_shape(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let shape = (gobj_read_str_attr(gobj, "edge_shape") === "elbow")? "curved" : "elbow";

    gobj_write_str_attr(gobj, "edge_shape", shape);
    gobj_save_persistent_attrs(gobj, "edge_shape");
    refresh_node_shape_buttons(gobj, priv.$container);
    if(priv.gobj_nodes_tree) {
        gobj_send_event(priv.gobj_nodes_tree, "EV_SET_EDGE_SHAPE", {edge_shape: shape}, gobj);
    }
    return 0;
}

function ac_toggle_node_labels(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let labels = !gobj_read_bool_attr(gobj, "node_labels");

    gobj_write_bool_attr(gobj, "node_labels", labels);
    gobj_save_persistent_attrs(gobj, "node_labels");
    refresh_node_shape_buttons(gobj, priv.$container);
    if(priv.gobj_nodes_tree) {
        gobj_send_event(priv.gobj_nodes_tree, "EV_SET_NODE_LABELS", {node_labels: labels}, gobj);
    }
    return 0;
}

/************************************************************
 *  How many nodes the term matched, from the graph child. Zero with a
 *  term typed is an ANSWER and is shown; an empty box shows nothing.
 ************************************************************/
function ac_find_result(gobj, event, kw, src)
{
    /*  Kept, because the line is COMPOSED -- a counted word and a
     *  count of hidden topics -- so no i18n key in the DOM can
     *  re-translate it: its owner repaints it from the last answer
     *  when the language changes.  */
    gobj.priv._find_result = kw || null;
    refresh_find_result(gobj);
    return 0;
}

function refresh_find_result(gobj)
{
    let kw = gobj.priv._find_result;
    let $container = gobj_read_attr(gobj, "$container");
    if(!$container) {
        return 0;
    }
    let $result = $container.querySelector(".GRAPH_FIND_RESULT");
    let $count = $container.querySelector(".GRAPH_FIND_COUNT");
    if(!$result || !$count) {
        return 0;
    }

    let term = (kw && kw.term) || "";
    if(!term) {
        $result.classList.add("is-hidden");
        $count.textContent = "";
        return 0;
    }

    let text = t("matches", {count: (kw && kw.matches) || 0});
    /*  Where Enter stands among the lit cards: "3/12 matches".  */
    let current = (kw && kw.current) || 0;
    if(current > 0) {
        text = `${current}/${text}`;
    }
    /*  Matches NOT lit, counted apart: "0" alone reads as "does not
     *  exist" when it means "is folded away" or "is hidden".  */
    let extra = [];
    let folded = (kw && kw.folded_matches) || 0;
    if(folded > 0) {
        extra.push(`+${folded} ${t("not shown")}`);
    }
    let hidden = (kw && kw.hidden_matches) || 0;
    if(hidden > 0) {
        extra.push(`+${hidden} ${t("hidden topics")}`);
    }
    if(extra.length) {
        text += ` (${extra.join(", ")})`;
    }
    $count.textContent = text;
    $result.classList.remove("is-hidden");
    return 0;
}

function clear_find_box(gobj)
{
    let priv = gobj.priv;
    if(priv.find_timer) {
        clearTimeout(priv.find_timer);
        priv.find_timer = null;
    }
    let $container = gobj_read_attr(gobj, "$container");
    let $input = $container? $container.querySelector(".GRAPH_FIND_INPUT") : null;
    if($input) {
        $input.value = "";
        refresh_clear($input);
    }
    priv._find_result = null;
    refresh_find_result(gobj);
}

function ac_set_focus_topic(gobj, event, kw, src)
{
    let priv = gobj.priv;
    priv.focus_topic = (kw && kw.topic) || "";

    /*  The URL wins over the strip: a route that lands on a hidden
     *  topic shows it first, or it would highlight nothing and say
     *  nothing about why.  */
    if(priv.focus_topic) {
        let hidden = legend_list_attr(gobj, "hidden_topics");
        if(str_in_list(hidden, priv.focus_topic)) {
            delete_from_list(hidden, priv.focus_topic);
            set_legend_list_attr(gobj, "hidden_topics", "EV_SET_HIDDEN_TOPICS", hidden);
        }
    }

    /*  A topic focus takes the highlight from the find (the engine
     *  drops its term), so the box must not go on showing a term
     *  nothing is lit for.  */
    if(priv.focus_topic) {
        clear_find_box(gobj);
    }

    if(priv.gobj_nodes_tree) {
        gobj_send_event(
            priv.gobj_nodes_tree,
            "EV_FOCUS_TOPIC",
            {topic: priv.focus_topic, reveal: (kw && kw.reveal) || "page"},
            gobj
        );
    }
    /*  Keep the legend's mark on the topic that is actually focused —
     *  including when the focus arrives from the URL and not from a click. */
    refresh_legend(gobj);
    return 0;
}

/************************************************************
 *  "← back": to the route the reader was on before, as browser Back,
 *  and to `back_route` when there is none (the page landed here).
 ************************************************************/
function ac_back_to_topics(gobj, event, kw, src)
{
    let shell = yui_shell_of(gobj);
    let came_from = shell ? yui_shell_previous_route(shell) : "";
    if(came_from) {
        yui_shell_navigate(shell, came_from, {push: true});
        return 0;
    }
    let back_route = gobj_read_attr(gobj, "back_route") || "";
    if(!back_route) {
        log_error(`${gobj_short_name(gobj)}: back asked with no back_route`);
        return -1;
    }
    window.location.hash = back_route;
    return 0;
}

/************************************************************
 *  Parent (routing) inform us that we go showing
 *
 *      {
 *          href: href
 *      }
 *
 *  WARNING href is the full path,
 *  the path relative to this gobj is the right part of split href by '?'
 ************************************************************/
function ac_show(gobj, event, kw, src)
{
    let priv = gobj.priv;
    return gobj_send_event(priv.gobj_nodes_tree, event, kw, gobj);
}

/************************************************************
 *   Parent (routing) inform us that we go hidden
 ************************************************************/
function ac_hide(gobj, event, kw, src)
{
    let priv = gobj.priv;
    return gobj_send_event(priv.gobj_nodes_tree, event, kw, gobj);
}




                    /***************************
                     *          FSM
                     ***************************/




/*---------------------------------------------*
 *          Global methods table
 *---------------------------------------------*/
const gmt = {
    mt_create:      mt_create,
    mt_writing:     mt_writing,
    mt_start:       mt_start,
    mt_stop:        mt_stop,
    mt_destroy:     mt_destroy,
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
            ["EV_MT_COMMAND_ANSWER",        ac_mt_command_answer,       null],
            ["EV_TREEDB_NODE_CREATED",      ac_treedb_node_created,     null],
            ["EV_TREEDB_NODE_UPDATED",      ac_treedb_node_updated,     null],
            ["EV_TREEDB_NODE_DELETED",      ac_treedb_node_deleted,     null],
            ["EV_TREEDB_NODE_LINKED",       ac_treedb_node_linked,      null],
            ["EV_TREEDB_NODE_UNLINKED",     ac_treedb_node_linked,      null],
            ["EV_REFRESH_TREEDB",           ac_refresh_treedb,          null],
            ["EV_OPEN_JSON",                ac_open_json,               null],
            ["EV_EXPAND_PATH",              ac_json_expand_path,        null],
            ["EV_JSON_CLOSED",              ac_json_closed,             null],
            ["EV_SHOW_HOOK_DATA",           ac_show_hook_data,          null],
            ["EV_SHOW_TREEDB_TOPIC",        ac_show_treedb_topic,       null],
            ["EV_VERTEX_CLICKED",           ac_vertex_clicked,          null],
            ["EV_EDGE_CLICKED",             ac_edge_clicked,            null],
            ["EV_CREATE_NODE",              ac_create_node,             null],
            ["EV_DELETE_NODE",              ac_delete_node,             null],
            ["EV_UPDATE_NODE",              ac_update_node,             null],
            ["EV_LINK_NODES",               ac_link_nodes,              null],
            ["EV_UNLINK_NODES",             ac_unlink_nodes,            null],
            ["EV_RUN_NODE",                 ac_run_node,                null],
            ["EV_CLOSE_WINDOW",             ac_close_window,            null],
            ["EV_SET_LAYOUT",               ac_set_layout,              null],
            ["EV_STEP_LAYOUT",              ac_step_layout,             null],
            ["EV_SET_OPERATION_MODE",       ac_set_operation_mode,      null],
            ["EV_SET_FOCUS_TOPIC",          ac_set_focus_topic,         null],
            ["EV_FIND_NODES",               ac_find_nodes,              null],
            ["EV_FIND_NEXT",                ac_find_next,               null],
            ["EV_EXPAND_LEVEL",             ac_fold_level_step,         null],
            ["EV_COLLAPSE_LEVEL",           ac_fold_level_step,         null],
            ["EV_SET_NODE_MODE",            ac_set_node_mode,           null],
            ["EV_TOGGLE_NODE_LABELS",       ac_toggle_node_labels,      null],
            ["EV_TOGGLE_EDGE_SHAPE",        ac_toggle_edge_shape,       null],
            ["EV_LAYOUT_AUTOSET",           ac_layout_autoset,          null],
            ["EV_CAMERA_CHANGED",           ac_camera_changed,          null],
            ["EV_LEGEND_TOPIC",             ac_legend_topic,            null],
            ["EV_LEGEND_STATE",             ac_legend_state,            null],
            ["EV_FIND_RESULT",              ac_find_result,             null],
            ["EV_SHOW",                     ac_show,                    null],
            ["EV_BACK_TO_TOPICS",           ac_back_to_topics,          null],
            ["EV_HIDE",                     ac_hide,                    null],
            ["EV_TRANSPORT_STATE",          ac_transport_state,         null],
            ["EV_LANGUAGE_CHANGED",         ac_language_changed,        null],
        ]]
    ];

    /*---------------------------------------------*
     *          Events
     *---------------------------------------------*/
    const event_types = [
        ["EV_MT_COMMAND_ANSWER",        event_flag_t.EVF_PUBLIC_EVENT],
        ["EV_TREEDB_NODE_CREATED",      event_flag_t.EVF_PUBLIC_EVENT],
        ["EV_TREEDB_NODE_UPDATED",      event_flag_t.EVF_PUBLIC_EVENT],
        ["EV_TREEDB_NODE_DELETED",      event_flag_t.EVF_PUBLIC_EVENT],
        ["EV_TREEDB_NODE_LINKED",       event_flag_t.EVF_PUBLIC_EVENT],
        ["EV_TREEDB_NODE_UNLINKED",     event_flag_t.EVF_PUBLIC_EVENT],
        ["EV_REFRESH_TREEDB",           0],
        ["EV_OPEN_JSON",                0],
        ["EV_EXPAND_PATH",              0],
        ["EV_JSON_CLOSED",              0],
        ["EV_SHOW_HOOK_DATA",           0],
        ["EV_SHOW_TREEDB_TOPIC",        0],
        ["EV_VERTEX_CLICKED",           0],
        ["EV_EDGE_CLICKED",             0],
        ["EV_CREATE_NODE",              0],
        ["EV_DELETE_NODE",              0],
        ["EV_UPDATE_NODE",              0],
        ["EV_LINK_NODES",               0],
        ["EV_UNLINK_NODES",             0],
        ["EV_RUN_NODE",                 0],
        ["EV_CLOSE_WINDOW",             0],
        ["EV_SET_LAYOUT",               0],
        ["EV_STEP_LAYOUT",              0],
        ["EV_SET_OPERATION_MODE",       0],
        ["EV_SET_FOCUS_TOPIC",          0],
        ["EV_FIND_NODES",               0],
        ["EV_FIND_NEXT",                0],
        ["EV_EXPAND_LEVEL",             0],
        ["EV_COLLAPSE_LEVEL",           0],
        ["EV_SET_NODE_MODE",            0],
        ["EV_TOGGLE_NODE_LABELS",       0],
        ["EV_TOGGLE_EDGE_SHAPE",        0],
        ["EV_FIND_RESULT",              0],
        ["EV_LAYOUT_AUTOSET",           0],
        ["EV_CAMERA_CHANGED",           0],
        ["EV_LEGEND_TOPIC",             0],
        ["EV_LEGEND_STATE",             0],
        ["EV_TOPIC_SELECTED",
            event_flag_t.EVF_OUTPUT_EVENT | event_flag_t.EVF_NO_WARN_SUBS],
        ["EV_OPERATION_MODE_CHANGED",
            event_flag_t.EVF_OUTPUT_EVENT | event_flag_t.EVF_NO_WARN_SUBS],
        ["EV_RECORD_WRITTEN",
            event_flag_t.EVF_OUTPUT_EVENT | event_flag_t.EVF_NO_WARN_SUBS],
        ["EV_SHOW",                     0],
        ["EV_BACK_TO_TOPICS",           0],
        ["EV_HIDE",                     0],
        ["EV_LANGUAGE_CHANGED",         0],
        ["EV_TRANSPORT_STATE",          0],
    ];

    /*----------------------------------------*
     *          Create the gclass
     *----------------------------------------*/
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

/***************************************************************************
 *          Register GClass
 ***************************************************************************/
function register_c_yui_treedb_graph()
{
    if(gclass_find_by_name(GCLASS_NAME, false)) {
        return 0;
    }
    /*  This view hosts a C_G6_NODES_TREE child — the graph ENGINE — and
     *  creates it BY NAME.  Without its gclass the view builds fine, the
     *  child does not, and the failure lands as "GClass not registered"
     *  from inside a component the host never named.  Same arrangement
     *  C_YUI_JSON makes for C_YUI_JSON_GRAPH.  */
    if(!gclass_find_by_name("C_G6_NODES_TREE", false)) {
        register_c_g6_nodes_tree();
    }
    return create_gclass(GCLASS_NAME);
}

export {
    register_c_yui_treedb_graph,
    legend_name_item,       // exported for its test
};

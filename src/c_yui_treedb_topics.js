/***********************************************************************
 *          c_yui_treedb_topics.js
 *
 *          Management of TreeDB's topics with Bulma tabs
 *
 *          Copyright (c) 2025-2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/

import {
    SDATA,
    SDATA_END,
    data_type_t,
    event_flag_t,
    kw_flag_t,
    gclass_create,
    log_error,
    gobj_read_pointer_attr,
    gobj_subscribe_event,
    gobj_unsubscribe_event,
    gobj_parent,
    sprintf,
    gobj_name,
    gobj_find_child,
    gobj_read_attr,
    createElement2,
    kw_get_dict_value,
    kw_get_str,
    kw_get_int,
    gobj_send_event,
    gobj_publish_event,
    gobj_write_attr,
    gobj_short_name,
    gobj_read_str_attr,
    gobj_read_bool_attr,
    gobj_read_integer_attr,
    gobj_start,
    gobj_stop,
    gobj_is_running,
    gobj_current_state,
    gobj_create_service,
    gobj_create_pure_child,
    gobj_command,
    gobj_match_children,
    msg_iev_get_stack,
    kw_get_dict, gobj_stop_children,
    refresh_language,
    gobj_destroy,
    is_gobj,
    gobj_is_destroying,
    log_warning,
    gclass_find_by_name,
    clean_name,
    is_object,
    is_array,
    empty_string,
} from "@yuneta/gobj-js";

import "./c_yui_treedb_topics.css";
import {
    track_form_write,
    settle_form_write,
    abandon_form_writes,
} from "./form_writes_in_flight.js";

import {yui_shell_show_error, yui_shell_show_modal} from "./shell_modals.js";
import {
    yui_shell_of,
    yui_shell_icons_changed,
    yui_shell_set_sub_routes,
    yui_shell_navigate,
    yui_shell_last_route_under,
    yui_shell_previous_route,
} from "./c_yui_shell.js";
import {nodes_answer} from "./nodes_answer.js";
import {sent_by_transport} from "./sent_by_transport.js";
import {
    ICONS_TOPIC,
    yui_icons_set_user,
    yui_icons_put_user,
    yui_icons_remove_user
} from "./lib_icons.js";
import {yui_toolbar_icon} from "./yui_toolbar.js";
import {
    desc_pkey2s, desc_tkey, col_key_roles, system_flag_names
} from "./treedb_topic_keys.js";

import {t} from "i18next";
import {text_node} from "./yui_text.js";
import {css_string} from "./yui_selector.js";

/***************************************************************
 *              Constants
 ***************************************************************/
const GCLASS_NAME = "C_YUI_TREEDB_TOPICS";

/*
 *  How a topic TABLE reads its rows. `hook_size`: a hook comes back as
 *  its COUNT, `[{"size": N}]`, not as the id of every child. The cell
 *  only ever showed the number, and a click on it opens the child topic
 *  filtered (EV_OPEN_LINKED) -- so the ids were downloaded for nothing:
 *  every device id, once per device type, on every load of that topic.
 *
 *  Only the table LOADS use it. The writes keep their own options, and
 *  the node events still carry whole hooks (c_node publishes them with
 *  `list_dict`, whatever a reader asked for); the cell counts either
 *  shape (`treedb_hook_data_size`), and so does a delete's question
 *  (`delete_impact`'s ref_count).
 */
const TABLE_READ_OPTIONS = {list_dict: true, hook_size: true};

/***************************************************************
 *              Data
 ***************************************************************/
const attrs_table = [
SDATA(data_type_t.DTP_POINTER,  "subscriber",       0,  null,   "Subscriber of output events"),
SDATA(data_type_t.DTP_POINTER,  "gobj_remote_yuno", 0,  null,   "Remote yuno for data fetching"),
SDATA(data_type_t.DTP_STRING,   "treedb_name",      0,  null,   "Remote TreeDB service name"),
SDATA(data_type_t.DTP_STRING,   "assets_service",   0,  "assets", "Remote service that answers `get-asset` (a C_ASSETS) for the bytes of the treedb's `file` columns: the form's preview and the table's file popup ask it. Empty: nothing is asked, and a file cell opens a marker saying the asset is not available"),
SDATA(data_type_t.DTP_JSON,     "descs",            0,  null,   "Description of topics"),
SDATA(data_type_t.DTP_BOOLEAN,  "with_remote_paging",   0,  false,  "Each topic table pulls its rows a PAGE at a time (`nodes` from/limit) instead of loading the topic whole. ⚠️ DO NOT TURN THIS ON: a partial topic BREAKS LINKING -- the link picker of a record is built from the rows the PARENT topic's table holds, which with paging is one page, so the right parent is usually not offered and an existing link the form cannot match is dropped on save. Off in every consumer until linking asks the backend instead of the sibling table"),
SDATA(data_type_t.DTP_INTEGER,  "page_size",            0,  0,      "Rows per page of each topic table (the DISPLAY; the fetch is whole). 0 leaves the table's own default"),
SDATA(data_type_t.DTP_BOOLEAN,  "with_selection_bar",   0,  false,  "Each topic table shows the shared selection bar (\"N selected\" + a way out) above it while in edition mode. OFF by default: the bar takes its words from the HOST's i18n, so a host that turns it on must define \"{{n}} selected\" and \"clear selection\""),
SDATA(data_type_t.DTP_BOOLEAN,  "system",           0,  false,  "Manage system topics (true) or user topics (false)"),
SDATA(data_type_t.DTP_STRING,   "tabs_style",       0,  "is-toggle is-fullwidth", "Bulma tab styling"),
SDATA(data_type_t.DTP_BOOLEAN,  "with_cards_landing",0, false,  "Land on a grid of topic cards (list->detail): a card opens its table, with the tabs bar + a back-to-grid button. Off = tabs only (legacy)."),
SDATA(data_type_t.DTP_BOOLEAN,  "readonly",         0,  false,  "The whole treedb is read-only: every topic opens without its write affordances and the write events are refused. Set it when this yuno is not the MASTER of the treedb's tranger -- only the master can write, and the yuno answers 'READ-ONLY' to a write since SDK 7.13.0 (ask `treedb-info`)"),
SDATA(data_type_t.DTP_JSON,     "card_action_routes",0, null,   "Hash-route templates {info, table, graph} with a {topic} placeholder (host-supplied, route-agnostic). Present ⇒ cards show the info and table icons, and `graph` without its `/{topic}` is the toolbar's graph button (the card has no graph icon: its topic segment is a focus); absent ⇒ a single card that opens the table."),
SDATA(data_type_t.DTP_JSON,     "landing_routes",   0,  null,   "Host-supplied hashes for the two landing sub-views {cards, schema}; the toggle navigates to them so the landing is URL-addressable (ROUTING.md). Absent ⇒ toggle flips in-view only (legacy)."),
SDATA(data_type_t.DTP_STRING,   "base_route",       0,  "",     "This view's base route (host-supplied); used to declare its sub-routes (topics / info / schema) to the site map (ROUTING.md contributor)."),
SDATA(data_type_t.DTP_STRING,   "source_url",       0,  "",     "The backend this view browses (host-supplied, typically the wss url of the connection), shown in the toolbar. A tab label names the TREEDB, and the same treedb name lives on more than one node, so the node has to be readable somewhere -- and a tab is too narrow to carry a url. Empty ⇒ nothing is shown."),
SDATA(data_type_t.DTP_POINTER,  "$container",       0,  null,   "Root HTML element, show/hide managed by external routing"),
SDATA(data_type_t.DTP_POINTER,  "$current_item",    0,  null,   "Currently selected item"),
SDATA(data_type_t.DTP_STRING,   "last_selection",   0,  null,   "Last href selection"),
SDATA_END()
];

let PRIVATE_DATA = {
    $container:         null,
    treedb_name:        "",
    gobj_remote_yuno:   null,
    descs:              null,
    _topics_subscribed: {},
    _pending_info:      null,   /*  topic whose info panel to show once descs load  */
    _selected_card_topic: null, /*  highlighted topic card in the landing grid  */
    _landing_view:      "cards",/*  landing sub-view: "cards" | "schema"  */
    schema_gobj:        null,   /*  C_YUI_TREEDB_SCHEMA child (built lazily)  */
    json_gobj:          null,   /*  C_YUI_JSON raw-tranger viewer (or null)  */
    json_win:           null,   /*  C_YUI_WINDOW hosting it, desktop (or null)  */
    json_modal:         null,   /*  shell modal hosting it, mobile (or null)  */
    drills_in_flight:   null,   /*  Set of the viewer's drilled paths sent, not answered  */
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
    /*  The writes of topic forms sent and not yet answered, by topic
     *  and serial (form_writes_in_flight): answered refused when the
     *  transport closes under them.  */
    gobj.priv.form_writes = {};
    /*  The session dropped since the tables were read: every open table
     *  may be stale (a write the drop cut, node events published while
     *  nobody heard them). Read again when the session is back
     *  (reread_open_topics), never out of session.  */
    gobj.priv.reread_on_session = false;
    gobj.priv.conn_shell = null;    /*  the shell whose EV_CONNECTION_STATE we hear  */
    /*  The drills of the raw-json viewer sent and not yet answered:
     *  answered on the disconnect edge (answer_drills_in_flight).  */
    gobj.priv.drills_in_flight = new Set();
    /*  The parents re-read because a link moved their hook, by
     *  "<topic>\u0000<id>", each with `dirty` when another link came
     *  while its read was out, and the `seq` of its request: an
     *  answer of another request is not its (reread_linked_parent).  */
    gobj.priv.parent_rereads = new Map();
    gobj.priv.reread_seq = 0;

    build_ui(gobj);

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
    /*  The app's backend connection, as the app tells its shell
     *  (yui_shell_set_connection_state). A write in flight when it drops
     *  is never answered, and its form waited for ever in every host
     *  that did not forward EV_TRANSPORT_STATE -- two apps
     *  among them. The transport itself is
     *  not subscribed to: see ac_transport_state().  */
    let shell = yui_shell_of(gobj);
    if(shell) {
        gobj_subscribe_event(shell, "EV_CONNECTION_STATE", {}, gobj);
        gobj.priv.conn_shell = shell;
    }
    request_treedb_descs(gobj);
}

/***************************************************************
 *          Framework Method: Stop
 ***************************************************************/
function mt_stop(gobj)
{
    let priv = gobj.priv;
    if(priv.conn_shell) {
        if(!gobj_is_destroying(priv.conn_shell)) {
            gobj_unsubscribe_event(priv.conn_shell, "EV_CONNECTION_STATE", {}, gobj);
        }
        priv.conn_shell = null;
    }

    /*  Retire our site-map sub-routes so a torn-down view leaves no
     *  stale children in the map (ROUTING.md contributor). */
    let shell = yui_shell_of(gobj);
    if(shell) {
        yui_shell_set_sub_routes(shell, gobj_read_str_attr(gobj, "base_route"), null);
    }
    close_json_viewer(gobj);
    gobj_stop_children(gobj);
}

/***************************************************************
 *          Framework Method: Destroy
 ***************************************************************/
function mt_destroy(gobj)
{
    destroy_ui(gobj);
}

/************************************************************
 *      Framework Method command
 ************************************************************/
function mt_command_parser(gobj, command, kw, src)
{
    switch(command) {
        case "help":
            return cmd_help(gobj, command, kw, src);
        case "get_topic_data":
            return cmd_get_topic_data(gobj, command, kw, src);
        default:
            log_error("Command not found: %s", command);
            return {
                "result": -1,
                "comment": sprintf("Command not found: %s", command),
                "schema": null,
                "data": null
            };
    }
}



                    /***************************
                     *      Commands
                     ***************************/




/************************************************************
 *
 ************************************************************/
function cmd_help(gobj, cmd, kw, src)
{
    return {
        "result": 0,
        "comment": "",
        "schema": null,
        "data": null
    };
}

/************************************************************
 *
 ************************************************************/
function cmd_get_topic_data(gobj, cmd, kw, src)
{
    let topic_name = kw.topic_name;

    let gobj_topic_form = gobj_find_child(gobj,
        {
            __gobj_name__: `${gobj_name(gobj)}?${topic_name}`
        }
    );

    if(!gobj_topic_form) {
        return {
            "result": -1,
            "comment": sprintf("gobj child %s not found", topic_name),
            "schema": null,
            "data": null
        };
    }

    return gobj_command(gobj_topic_form, cmd, kw, gobj);
}




                    /***************************
                     *      Local Methods
                     ***************************/




/************************************************************
 *   Build UI
 ************************************************************/
function build_ui(gobj)
{
    let source_url = gobj_read_str_attr(gobj, "source_url") || "";

    /*  The treedb as a graph, AS THE READER LEFT IT. The route is the
     *  card template without its `/{topic}`; a host whose template does
     *  not end in it, or gives none, gets no button. Not a fixed link:
     *  the graph's focus lives in its url (`<graph>/<topic>`), so the
     *  bare route took it away every time -- the click asks the shell
     *  where the reader last was under that route (ac_open_graph).  */
    let graph_href = graph_route_of(gobj);
    let graph_items = [];
    if(graph_href) {
        graph_items.push(
            ['button', {class: 'button TREEDB_GRAPH_BTN',
                        style: 'margin-left:auto;',
                        title: t('graph'), 'aria-label': t('graph'),
                        'data-i18n-title': 'graph', 'data-i18n-aria-label': 'graph'}, [
                ['span', {class: 'icon'}, [yui_toolbar_icon('yi-hexagon-nodes')]],
                ['span', {i18n: 'graph'}, 'graph']
            ], {
                click: (evt) => {
                    evt.stopPropagation();
                    gobj_send_event(gobj, "EV_OPEN_GRAPH", {}, gobj);
                }
            }]
        );
    }

    /*----------------------------------------------*
     *  Layout Schema
     *----------------------------------------------*/
    let $container = createElement2(
        ['div', {class: `C_YUI_TREEDB_TOPICS ${gobj_read_attr(gobj, "treedb_name")}`, style: 'height:100%; display:flex; flex-direction:column;'}, [
            ['div', {class: 'is-flex-grow-0'}, [
                ['div', {class: 'is-flex is-align-items-center TREEDB_TOPICS_TOOLBAR',
                         style: 'gap:.25rem; padding:.25rem .25rem;'}, [
                    /*  This toolbar never holds more than THREE buttons at once
                     *  (back|toggle on the left, graph and json on the right),
                     *  so the labels stay on mobile — a deliberate exception
                     *  to the icon-only-on-mobile rule: bare squares side by
                     *  side read as the same control, and the toggle and the
                     *  graph wear the same icon. They fit at 360px because the
                     *  source url between them gives way down to its icon. The
                     *  graph's toolbar has many more, so it keeps
                     *  is-hidden-mobile. */

                    /*  Back to where the reader was (cards-landing mode only);
                     *  hidden until a topic is open. It is 'back' and not
                     *  'topics' because that is where it goes: the previous
                     *  topic, the landing, or the view the reader came from. */
                    ['button', {class: 'button TREEDB_TOPICS_BACK is-hidden',
                                title: t('back'), 'aria-label': t('back'),
                                'data-i18n-title': 'back', 'data-i18n-aria-label': 'back'}, [
                        ['span', {class: 'icon'}, [yui_toolbar_icon('yi-arrow-left')]],
                        ['span', {i18n: 'back'}, 'back']
                    ], {
                        click: (evt) => {
                            evt.stopPropagation();
                            gobj_send_event(gobj, "EV_BACK_TO_TOPICS", {}, gobj);
                        }
                    }],
                    /*  Landing view toggle: cards grid <-> schema graph
                     *  (topics as nodes). Shown only on the landing.
                     *
                     *  The glyph is the draughtsman's compass, not the
                     *  `hexagon-nodes` of the graph: the button one place
                     *  to its left opens the graph of the DATA, and the
                     *  two wore the same shape with only their labels
                     *  telling them apart -- which on a narrow toolbar is
                     *  nothing. A schema is the PLAN of the treedb. */
                    ['button', {class: 'button TREEDB_LANDING_TOGGLE is-hidden',
                                title: t('schema graph'), 'aria-label': t('schema graph'),
                                'data-i18n-title': 'schema graph',
                                'data-i18n-aria-label': 'schema graph'}, [
                        ['span', {class: 'icon'}, [yui_toolbar_icon('yi-compass-drafting')]],
                        ['span', {i18n: 'schema'}, 'schema']
                    ], {
                        click: (evt) => {
                            evt.stopPropagation();
                            gobj_send_event(gobj, "EV_TOGGLE_LANDING_VIEW", {}, gobj);
                        }
                    }],
                    /*  The schema as JSON -- the `descs` the view is drawing,
                     *  which is what a person writing a schema literal, or
                     *  chasing a flag that did not take, actually needs to
                     *  read. Landing-only, like the toggle it stands next
                     *  to; the `raw json` button further right is another
                     *  thing entirely (the tranger's content). */
                    ['button', {class: 'button TREEDB_SCHEMA_JSON_BTN is-hidden',
                                title: t('schema json'), 'aria-label': t('schema json'),
                                'data-i18n-title': 'schema json',
                                'data-i18n-aria-label': 'schema json'}, [
                        ['span', {class: 'icon'}, [yui_toolbar_icon('yi-code')]],
                        ['span', {i18n: 'schema json'}, 'schema json']
                    ], {
                        click: (evt) => {
                            evt.stopPropagation();
                            gobj_send_event(gobj, "EV_OPEN_SCHEMA_JSON", {}, gobj);
                        }
                    }],
                    /*  The backend this view browses. The tab that hosts this
                     *  view is labelled with the TREEDB name, and the same
                     *  treedb name lives on more than one node — two tabs
                     *  reading `treedb_yuneta_agent` are two different
                     *  machines. A tab label cannot carry a url without
                     *  becoming unreadable, so the url is here, where there is
                     *  room for it. Hidden when the host supplies none. */
                    ['div', {class: source_url?
                                'TREEDB_TOPICS_SOURCE' : 'TREEDB_TOPICS_SOURCE is-hidden',
                             title: source_url, 'aria-label': source_url}, [
                        ['span', {class: 'icon'}, [yui_toolbar_icon('yi-server')]],
                        ['span', {class: 'TREEDB_TOPICS_SOURCE_URL'}, text_node(source_url)]
                    ]],
                    ...graph_items,
                    /*  Inspect the treedb's raw tranger json (whole service,
                     *  print-tranger, lazy drill). Last and flush right, away
                     *  from the back arrow it sat next to: the `margin-left:
                     *  auto` goes on the first button of the right group,
                     *  which is the graph one when there is one. */
                    ['button', {class: 'button TREEDB_JSON_BTN',
                                style: graph_href? '' : 'margin-left:auto;',
                                title: t('raw json'), 'aria-label': t('raw json'),
                                'data-i18n-title': 'raw json', 'data-i18n-aria-label': 'raw json'}, [
                        ['span', {class: 'icon'}, [yui_toolbar_icon('yi-code')]],
                        ['span', {i18n: 'raw json'}, 'raw json']
                    ], {
                        click: (evt) => {
                            evt.stopPropagation();
                            gobj_send_event(gobj, "EV_OPEN_JSON", {}, gobj);
                        }
                    }],
                ]],
                ['div', {class: `tabs ${gobj_read_attr(gobj, "tabs_style")}`, style: ''}, [
                    ['ul', {}]
                ]],
            ]],
            ['div', {class: 'is-flex-grow-1 sub-container', style: 'height:100%; min-height:0; overflow: auto;'}, [
            ]],
            /*  Cards-landing grid (list->detail): one card per topic, shown on
             *  entry; a click opens the topic's table. Empty/hidden in the
             *  legacy tabs-only mode. Reuses the shell's .yui-nav-cards look. */
            ['div', {class: 'is-flex-grow-1 TREEDB_TOPICS_LANDING is-hidden',
                     style: 'min-height:0; overflow:auto;'}, [
                ['div', {class: 'yui-nav-cards'}, []]
            ]],
            /*  Schema-graph landing (topics as nodes): hosts a C_YUI_TREEDB_SCHEMA
             *  child, built lazily on first toggle. */
            ['div', {class: 'is-flex-grow-1 TREEDB_TOPICS_SCHEMA is-hidden',
                     style: 'min-height:0; overflow:hidden;'}, []],
            /*  Routed topic-info panel (the card's info icon / .../<topic>/info):
             *  a read-only schema view built from the topic's desc. Hidden until
             *  the info route is active. */
            ['div', {class: 'is-flex-grow-1 TREEDB_TOPIC_INFO is-hidden',
                     style: 'min-height:0; overflow:auto;'}, []]
        ]]
    );
    gobj_write_attr(gobj, "$container", $container);
    refresh_language($container, t);
    refresh_toolbar_buttons(gobj);  /*  starts disabled until connected / a tree topic  */

    /*  Cards-landing: present the (still empty) grid from the first paint so
     *  there is no flash of an empty tabs bar while the schema loads. */
    if(gobj_read_bool_attr(gobj, "with_cards_landing")) {
        show_topics_landing(gobj);
    }
}

/************************************************************
 *  The graph's route with no topic: the host's card template
 *  `card_action_routes.graph` without its trailing `/{topic}`,
 *  as a ROUTE (no `#`). "" when the host gives no such template.
 ************************************************************/
function graph_route_of(gobj)
{
    let routes = gobj_read_attr(gobj, "card_action_routes");
    let tpl = (is_object(routes) && typeof routes.graph === "string")? routes.graph : "";
    if(!/\/\{topic\}$/.test(tpl)) {
        return "";
    }
    return tpl.replace(/\/\{topic\}$/, "").replace(/^#/, "");
}

/************************************************************
 *  Is the backend session live? The Raw JSON viewer issues a remote
 *  print-tranger, so it only makes sense with a session — the remote
 *  (C_IEVENT_CLI) is in ST_SESSION exactly while connected.
 ************************************************************/
function is_connected(gobj)
{
    let remote = gobj_read_pointer_attr(gobj, "gobj_remote_yuno");
    return !!remote && gobj_current_state(remote) === "ST_SESSION";
}

/************************************************************
 *  Enable the "Raw JSON" button only when the backend session is up (it
 *  issues a remote print-tranger). Called at build, on every tab change, and
 *  when the host forwards a transport edge (EV_TRANSPORT_STATE). `connected`
 *  defaults to the live session state; the host passes it explicitly on a
 *  transport edge because the remote's state may not have settled yet. Native
 *  `disabled` dims the button (Bulma) and blocks its click.
 ************************************************************/
function refresh_toolbar_buttons(gobj, connected)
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
    let $err = $container.querySelector(".TOPICS_LOAD_ERROR");
    if(!$err) {
        $err = createElement2(
            ["div", {class: "TOPICS_LOAD_ERROR notification is-danger is-light m-3"}, []]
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
 *   Add tab
 ************************************************************/
function add_tab(gobj, gobj2, id, text, icon)
{
    let $container = gobj_read_attr(gobj, "$container");
    let $tabs = $container.querySelector('ul');

    /*
     *  Create li a
     */
    /*  A tab is a control: it carries a title and a name.  Both are the
     *  topic's own name, untranslated: it is the schema's identifier, the
     *  one the relations, the graph and the backend speak.  */
    let $item = createElement2(
        ['li', {class: ''}, [ // is-active
            ['a', {href: id, title: text, 'aria-label': text}]
        ]]
    );
    $tabs.appendChild($item);
    $item.gobj = gobj2; // Cross-reference

    /*
     *  TAB: Add icon/text to a
     */
    let $a = $item.querySelector('a');

    /*
     *  Add icon
     */
    if(icon) {
        $a.appendChild(
            createElement2(
                ['span', {class: 'icon is-hidden-mobile'}, [yui_toolbar_icon(icon)]]
            )
        );
    }

    /*
     *  TAB: Add text
     */
    $a.appendChild(
        createElement2(['span', {class: ''}, text_node(text)])
    );

    /*
     *  Self-contained tab navigation.  The `href` is kept only as a
     *  stable id (remove_tab selects by it); intercept the click so
     *  we do NOT mutate window.location.hash.  Historically this
     *  component relied on the legacy C_YUI_MAIN/C_YUI_ROUTING host
     *  catching `#<gobj>?<topic>` and sending EV_SHOW back; under the
     *  new C_YUI_SHELL no host does that and the bogus hash would be
     *  rejected by the shell router.  Dispatching EV_SHOW to self
     *  works under any host (old or new).
     */
    $a.addEventListener("click", function(ev) {
        ev.preventDefault();
        select_topic_by_id(gobj, id);
    });

    /*
     *  SUB-CONTAINER, add child content
     */
    let $sub_container = $container.querySelector('.sub-container');

    let $child_content = gobj_read_attr(gobj2, "$container");
    $child_content.classList.add("is-hidden");
    $sub_container.appendChild($child_content);
}

/************************************************************
 *   Destroy UI
 ************************************************************/
function remove_tab(gobj, gobj2, id)
{
    let $container = gobj_read_attr(gobj, "$container");
    let $a = $container.querySelector(`a[href="${css_string(id)}"]`);
    if($a) {
        let $li = $a.parentNode;
        if($li) {
            $li.classList.remove('is-active');
            if($li.parentNode) {
                $li.parentNode.removeChild($li);
            }
        }
    }
    let $child_content = gobj_read_attr(gobj2, "$container");
    if($child_content && $child_content.parentNode) {
        $child_content.parentNode.removeChild($child_content);
    }
    /*  Drop its landing card too, if any. */
    let $card = $container.querySelector(
        `.TREEDB_TOPIC_CARD[data-topic-href="${css_string(id)}"]`);
    if($card && $card.parentNode) {
        $card.parentNode.removeChild($card);
    }
}

/************************************************************
 *  Select a topic: the single entry point for a tab click AND a
 *  landing-card click. Switch locally now (instant, works standalone)
 *  and tell any host so it can mirror the topic into the URL path
 *  (deep-link / reload restore). Optional sub: EVF_NO_WARN_SUBS so
 *  standalone use stays quiet.
 ************************************************************/
function select_topic_by_id(gobj, id)
{
    gobj_send_event(gobj, "EV_SHOW", {href: id}, gobj);
    let topic = id.indexOf("?") >= 0 ? id.split("?")[1] : id;
    gobj_publish_event(gobj, "EV_TOPIC_SELECTED", {topic: topic});
}

/************************************************************
 *  One icon-action anchor of a topic card: a REAL hash link
 *  (deep-linkable, middle-clickable) — the shell routes it on
 *  hashchange, no JS click handler needed.
 ************************************************************/
function card_action_anchor(logical_class, icon, i18n_key, href)
{
    return ['a', {
        class:                  logical_class,
        href:                   href,
        title:                  t(i18n_key),
        'aria-label':           t(i18n_key),
        'data-i18n-title':      i18n_key,
        'data-i18n-aria-label': i18n_key
    }, [
        ['span', {class: 'icon'}, [['i', {class: icon, 'aria-hidden': 'true'}]]]
    ]];
}

/************************************************************
 *  What a topic card says about its topic, from its desc alone
 *  (no request): its version and how many columns it has, the
 *  topics it hangs FROM (its fkeys) and the ones that hang from
 *  it (its hooks). The names are DATA and are not translated;
 *  each label carries its key. Lists are cut with an ellipsis,
 *  whole in the title.
 ************************************************************/
function topic_card_meta(desc)
{
    if(!is_object(desc)) {
        return [];
    }
    let cols = is_array(desc.cols)? desc.cols : [];
    let n_cols = 0;
    let parents = [];
    let children = [];
    for(let col of cols) {
        if(!col || !col.id || col.id.charAt(0) === "_") {
            continue;
        }
        n_cols++;
        if(is_object(col.fkey)) {
            for(let t_name of Object.keys(col.fkey)) {
                if(!parents.includes(t_name)) {
                    parents.push(t_name);
                }
            }
        }
        if(is_object(col.hook)) {
            for(let t_name of Object.keys(col.hook)) {
                if(!children.includes(t_name)) {
                    children.push(t_name);
                }
            }
        }
    }

    let meta = [];
    let head = [];
    if(desc.topic_version !== undefined && desc.topic_version !== null && desc.topic_version !== "") {
        head.push(['span', {class: 'TREEDB_TOPIC_CARD_VERSION',
                            title: t('version'), 'data-i18n-title': 'version'},
                   text_node(`v${desc.topic_version}`)]);
    }
    head.push(['span', {class: 'TREEDB_TOPIC_CARD_COLS'}, [
        ['span', {}, text_node(n_cols)],
        ['span', {i18n: 'columns'}, 'columns']
    ]]);
    meta.push(['div', {class: 'TREEDB_TOPIC_CARD_META'}, head]);

    /*  The secondary keys come before the relations: they change what
     *  a record of this topic IS (several instances under one id).  */
    let pkey2s = desc_pkey2s(desc);
    if(pkey2s.length) {
        let list = pkey2s.join(", ");
        meta.push(['div', {class: 'TREEDB_TOPIC_CARD_REL TREEDB_TOPIC_CARD_PKEY2S', title: list}, [
            ['span', {class: 'TREEDB_TOPIC_CARD_REL_LABEL', i18n: 'pkey2s'}, 'pkey2s'],
            ['span', {class: 'TREEDB_TOPIC_CARD_REL_LIST'}, text_node(list)]
        ]]);
    }

    let relation = (cls, key, arrow, names) => {
        let list = names.join(", ");
        return ['div', {class: `TREEDB_TOPIC_CARD_REL ${cls}`, title: list}, [
            ['span', {class: 'TREEDB_TOPIC_CARD_REL_ARROW', 'aria-hidden': 'true'}, arrow],
            ['span', {class: 'TREEDB_TOPIC_CARD_REL_LABEL', i18n: key}, key],
            ['span', {class: 'TREEDB_TOPIC_CARD_REL_LIST'}, text_node(list)]
        ]];
    };
    if(parents.length) {
        meta.push(relation('TREEDB_TOPIC_CARD_PARENTS', 'parents', '↑', parents));
    }
    if(children.length) {
        meta.push(relation('TREEDB_TOPIC_CARD_CHILDREN', 'children', '↓', children));
    }
    return meta;
}

/************************************************************
 *  Add one topic card to the cards-landing grid (list->detail).
 *  With `card_action_routes` (host-supplied templates) the card
 *  shows three hash-routed icons — info / table / graph. Without,
 *  it falls back to a single card that opens the table (same id
 *  contract as the tab, `<gobj>?<topic>`).
 ************************************************************/
function add_topic_card(gobj, id, text, icon, desc)
{
    let $container = gobj_read_attr(gobj, "$container");
    let $grid = $container.querySelector(".TREEDB_TOPICS_LANDING .yui-nav-cards");
    if(!$grid) {
        return;
    }

    let routes = gobj_read_attr(gobj, "card_action_routes");
    if(!is_object(routes)) {
        /*  Legacy single-action card: the whole card opens the table. */
        let $card = createElement2(
            ['a', {class: 'yui-nav-item yui-nav-card TREEDB_TOPIC_CARD',
                   href: '#', 'data-topic-href': id,
                   title: text, 'aria-label': text}, [
                ['span', {class: 'icon is-medium'}, [['i', {class: icon || 'yi-table',
                    'aria-hidden': 'true'}]]],
                ['span', {class: 'yui-nav-label'}, text_node(text)]
            ]]
        );
        $card.addEventListener("click", function(ev) {
            ev.preventDefault();
            select_topic_by_id(gobj, id);
        });
        $grid.appendChild($card);
        refresh_language($card, t);
        return;
    }

    /*  Two-icon card: info / table, real hash anchors. {topic} in each
     *  template is the raw topic name (identifier-safe, matching the
     *  tab/host `<base_route>/<topic>` convention).
     *
     *  NO graph icon any more. Its route was `<graph>/<topic>`, and that
     *  segment is a FOCUS: every way into the graph from a card arrived
     *  with that topic highlighted, over whatever the reader had left
     *  there. The graph is one button in the toolbar now, with no topic
     *  (routes.graph still feeds it), and the room goes to what the card
     *  can say about its topic. */
    let topic = id.indexOf("?") >= 0 ? id.split("?")[1] : id;
    let fill = (tpl) => String(tpl || "").replace("{topic}", topic);

    let actions = [];
    if(routes.info) {
        actions.push(card_action_anchor(
            "TREEDB_CARD_INFO", "yi-circle-info", "info", fill(routes.info)));
    }
    if(routes.table) {
        actions.push(card_action_anchor(
            "TREEDB_CARD_TABLE", "yi-table", "table", fill(routes.table)));
    }

    let $card = createElement2(
        ['div', {class: 'TREEDB_TOPIC_CARD', 'data-topic': topic}, [
            ['span', {class: 'TREEDB_TOPIC_CARD_NAME'}, text_node(text)],
            ...topic_card_meta(desc),
            ['div', {class: 'TREEDB_TOPIC_CARD_ACTIONS'}, actions]
        ]]
    );
    if(gobj.priv._selected_card_topic === topic) {
        $card.classList.add("is-selected");
    }
    /*  A click anywhere on the card selects it (highlight). A click that
     *  ALSO lands on an icon still runs the icon's hash navigation (we don't
     *  preventDefault) — "click outside = select, click an icon = select +
     *  enter". Selection crosses the FSM like every action. */
    $card.addEventListener("click", function() {
        gobj_send_event(gobj, "EV_SELECT_TOPIC_CARD", {topic: topic}, gobj);
    });
    $grid.appendChild($card);
    refresh_language($card, t);
}

/************************************************************
 *  Cards-landing mode: show the topic-cards grid (the section
 *  index), hide the tabs bar + the topic table, hide the back
 *  button. Deactivate any active tab so nothing looks selected.
 ************************************************************/
function show_topics_landing(gobj)
{
    let $container = gobj_read_attr(gobj, "$container");
    if(!$container) {
        return;
    }
    let $tabs = $container.querySelector(".tabs");
    let $sub = $container.querySelector(".sub-container");
    let $landing = $container.querySelector(".TREEDB_TOPICS_LANDING");
    let $schema = $container.querySelector(".TREEDB_TOPICS_SCHEMA");
    let $info = $container.querySelector(".TREEDB_TOPIC_INFO");
    let $back = $container.querySelector(".TREEDB_TOPICS_BACK");
    let $toggle = $container.querySelector(".TREEDB_LANDING_TOGGLE");
    let $schema_json = $container.querySelector(".TREEDB_SCHEMA_JSON_BTN");
    if($tabs) {
        $tabs.classList.add("is-hidden");
    }
    if($sub) {
        $sub.classList.add("is-hidden");
    }
    if($info) {
        $info.classList.add("is-hidden");
    }
    if($back) {
        $back.classList.add("is-hidden");
    }
    /*  Cards grid vs schema graph — the two landing sub-views. */
    let schema_mode = gobj.priv._landing_view === "schema";
    if($toggle) {
        $toggle.classList.remove("is-hidden");   /*  the toggle lives on the landing  */
        $toggle.classList.toggle("is-primary", schema_mode);
    }
    if($schema_json) {
        /*  The schema's json is worth reading when the schema is what is
         *  on screen; on the cards grid it is one more button in the way.  */
        $schema_json.classList.toggle("is-hidden", !schema_mode);
    }
    if(schema_mode) {
        if($landing) {
            $landing.classList.add("is-hidden");
        }
        /*  Reveal the pane BEFORE building: G6 renders at 0×0 in a
         *  display:none container. */
        if($schema) {
            $schema.classList.remove("is-hidden");
        }
        build_schema_child(gobj);
        if(gobj.priv.schema_gobj) {
            gobj_send_event(gobj.priv.schema_gobj, "EV_SHOW", {}, gobj);
        }
    } else {
        if($schema) {
            $schema.classList.add("is-hidden");
        }
        if($landing) {
            $landing.classList.remove("is-hidden");
        }
    }

    /*  Hide the currently shown topic content + deactivate its tab. */
    let $current_item = gobj_read_attr(gobj, "$current_item");
    if($current_item) {
        $current_item.classList.remove("is-active");
        let gobj2 = $current_item.gobj;
        if(gobj2) {
            let $child = gobj_read_attr(gobj2, "$container");
            if($child) {
                $child.classList.add("is-hidden");
            }
        }
    }
}

/************************************************************
 *  Lazily build the schema-graph child (C_YUI_TREEDB_SCHEMA) into
 *  the landing's schema pane. It draws the treedb as topics+links
 *  from `descs` (already loaded) and navigates on a node click via
 *  the table hash route.
 ************************************************************/
function build_schema_child(gobj)
{
    let priv = gobj.priv;
    if(priv.schema_gobj) {
        return;
    }
    /*  Wait for the schema: on a deep-link/F5 to `.../schema` the route
     *  arrives before `descs` load. Building now would render an empty
     *  graph that never refreshes; process_treedb_descs re-shows the
     *  landing once descs arrive, which calls us again. */
    if(!is_object(gobj_read_attr(gobj, "descs"))) {
        return;
    }
    if(!gclass_find_by_name("C_YUI_TREEDB_SCHEMA")) {
        log_error(`${gobj_short_name(gobj)}: C_YUI_TREEDB_SCHEMA not registered by the app`);
        return;
    }
    let $container = gobj_read_attr(gobj, "$container");
    let $pane = $container && $container.querySelector(".TREEDB_TOPICS_SCHEMA");
    if(!$pane) {
        return;
    }
    let routes = gobj_read_attr(gobj, "card_action_routes");
    let node_route = (is_object(routes) && routes.table) ? routes.table : "";

    let schema = gobj_create_pure_child(
        "schema_" + clean_name(gobj_name(gobj)),
        "C_YUI_TREEDB_SCHEMA",
        {
            subscriber: gobj,
            descs:      gobj_read_attr(gobj, "descs"),
            node_route: node_route,
            system:     gobj_read_bool_attr(gobj, "system")
        },
        gobj
    );
    if(!schema) {
        log_error(`${gobj_short_name(gobj)}: cannot create the schema view`);
        return;
    }
    priv.schema_gobj = schema;
    let $sc = gobj_read_attr(schema, "$container");
    if($sc) {
        $pane.appendChild($sc);
    }
    gobj_start(schema);
}

/************************************************************
 *  Cards-landing mode: enter a topic (hide the grid, show the
 *  tabs bar + the topic table + the back button). No-op unless
 *  the landing is enabled.
 ************************************************************/
function show_topic_detail(gobj)
{
    if(!gobj_read_bool_attr(gobj, "with_cards_landing")) {
        return;
    }
    let $container = gobj_read_attr(gobj, "$container");
    if(!$container) {
        return;
    }
    let $tabs = $container.querySelector(".tabs");
    let $sub = $container.querySelector(".sub-container");
    let $landing = $container.querySelector(".TREEDB_TOPICS_LANDING");
    let $schema = $container.querySelector(".TREEDB_TOPICS_SCHEMA");
    let $info = $container.querySelector(".TREEDB_TOPIC_INFO");
    let $back = $container.querySelector(".TREEDB_TOPICS_BACK");
    let $toggle = $container.querySelector(".TREEDB_LANDING_TOGGLE");
    let $schema_json = $container.querySelector(".TREEDB_SCHEMA_JSON_BTN");
    if($landing) {
        $landing.classList.add("is-hidden");
    }
    if($schema) {
        $schema.classList.add("is-hidden");
    }
    if($info) {
        $info.classList.add("is-hidden");
    }
    if($schema_json) {
        $schema_json.classList.add("is-hidden");
    }
    if($toggle) {
        $toggle.classList.add("is-hidden");   /*  landing-only  */
    }
    if($tabs) {
        $tabs.classList.remove("is-hidden");
    }
    if($sub) {
        $sub.classList.remove("is-hidden");
    }
    if($back) {
        $back.classList.remove("is-hidden");
    }
}

/************************************************************
 *  Cards-landing mode: show the routed topic-info panel (the card's
 *  info icon / .../<topic>/info) — a read-only schema view built from
 *  the topic's desc. Hide the grid, tabs and table; show the back
 *  button. If the schema has not arrived yet, remember the topic and
 *  replay once descs load (deep-link / F5 on an info URL).
 ************************************************************/
function show_topic_info(gobj, topic)
{
    let priv = gobj.priv;
    if(empty_string(topic)) {
        show_topics_landing(gobj);
        return;
    }
    let descs = gobj_read_attr(gobj, "descs");
    if(!descs) {
        priv._pending_info = topic;   /*  wait for the schema  */
        return;
    }
    let desc = descs[topic];
    if(!is_object(desc)) {
        /*  Unknown topic (stale deep-link): fall back to the grid. */
        log_error(`${gobj_short_name(gobj)}: info for unknown topic '${topic}'`);
        show_topics_landing(gobj);
        return;
    }

    let $container = gobj_read_attr(gobj, "$container");
    let $info = $container && $container.querySelector(".TREEDB_TOPIC_INFO");
    if(!$info) {
        return;
    }
    build_topic_info_panel(gobj, $info, topic, desc);
    refresh_language($info, t);

    let $tabs = $container.querySelector(".tabs");
    let $sub = $container.querySelector(".sub-container");
    let $landing = $container.querySelector(".TREEDB_TOPICS_LANDING");
    let $schema = $container.querySelector(".TREEDB_TOPICS_SCHEMA");
    let $back = $container.querySelector(".TREEDB_TOPICS_BACK");
    let $toggle = $container.querySelector(".TREEDB_LANDING_TOGGLE");
    let $schema_json = $container.querySelector(".TREEDB_SCHEMA_JSON_BTN");
    if($landing) {
        $landing.classList.add("is-hidden");
    }
    if($schema) {
        $schema.classList.add("is-hidden");
    }
    if($schema_json) {
        $schema_json.classList.add("is-hidden");
    }
    if($toggle) {
        $toggle.classList.add("is-hidden");
    }
    if($tabs) {
        $tabs.classList.add("is-hidden");
    }
    if($sub) {
        $sub.classList.add("is-hidden");
    }
    if($info) {
        $info.classList.remove("is-hidden");
    }
    if($back) {
        $back.classList.remove("is-hidden");
    }
}

/************************************************************
 *  Build the read-only topic-info panel from a topic desc: the
 *  topic name, its KEYS, and a table of columns (name / type /
 *  key relationship). Everything is guarded — a malformed desc
 *  renders a shorter panel, never throws.
 *
 *  The keys are what an operator has to know before touching a
 *  record, so they are all said, and the empty ones too: a
 *  topic with `pkey2s` keeps several instances under one id,
 *  and an empty `tkey` means the time of a record is the time
 *  it was appended -- a row missing is not the same as "none".
 ************************************************************/
function build_topic_info_panel(gobj, $info, topic, desc)
{
    while($info.firstChild) {
        $info.removeChild($info.firstChild);
    }

    let pkey = desc.pkey || "";
    let pkey2s = desc_pkey2s(desc);
    let tkey = desc_tkey(desc);

    /*  Topic metadata: version / system / pkey / pkey2s / tkey. The
     *  version and the secondary keys are emphasised as tags. */
    let $meta = [];
    let push_meta = (key, $val) => {
        $meta.push(
            ["tr", {class: `TREEDB_TOPIC_INFO_${key.toUpperCase()}`}, [
                ["th", {i18n: key, style: "width:11rem;"}, key],
                ["td", {}, [$val]]
            ]]
        );
    };
    if(desc.topic_version !== undefined && desc.topic_version !== null && desc.topic_version !== "") {
        push_meta("version", ["span", {class: "tag is-info"}, text_node(desc.topic_version)]);
    }
    let sf_names = system_flag_names(desc.system_flag);
    if(sf_names.length > 0) {
        push_meta("system", ["code", {title: `${desc.system_flag}`}, sf_names.join(" | ")]);
    }
    if(pkey) {
        push_meta("pkey", ["code", {}, text_node(pkey)]);
    }
    if(pkey2s.length > 0) {
        push_meta("pkey2s", ["span", {class: "tags"},
            pkey2s.map(name => ["span", {class: "tag is-warning"}, text_node(name)])
        ]);
    }
    push_meta("tkey", tkey
        ? ["code", {}, text_node(tkey)]
        : ["span", {class: "has-text-grey", i18n: "append time"}, "append time"]
    );

    let $rows = [];
    let cols = is_array(desc.cols) ? desc.cols : [];
    for(let col of cols) {
        if(!col || !col.id || col.id.charAt(0) === "_") {
            continue;
        }
        let type = col.type || (is_array(col.flag) ? col.flag.join(", ") : (col.flag || ""));
        let roles = col_key_roles(desc, col.id);
        let parts = roles.slice();
        if(is_object(col.fkey)) {
            parts.push("→ " + Object.keys(col.fkey).join(", "));
        } else if(is_object(col.hook)) {
            parts.push("hook → " + Object.keys(col.hook).join(", "));
        }
        let rel = parts.join(" · ");
        let is_key = roles.length > 0;
        $rows.push(
            ["tr", is_key ? {class: "TREEDB_TOPIC_INFO_KEY_COL"} : {}, [
                ["td", {}, [["code", is_key ? {class: "has-text-weight-bold"} : {}, text_node(col.id)]]],
                ["td", {}, text_node(type)],
                ["td", is_key ? {class: "has-text-weight-semibold"} : {}, text_node(rel)]
            ]]
        );
    }

    let $panel = createElement2(
        ["div", {class: "TREEDB_TOPIC_INFO_CARD content"}, [
            ["h3", {class: "TREEDB_TOPIC_INFO_TITLE title is-5"}, [
                ["span", {class: "icon-text"}, [
                    ["span", {class: "icon"}, [["i", {class: "yi-circle-info"}]]],
                    ["span", {}, text_node(topic)]
                ]]
            ]],
            ["table", {class: "table is-narrow TREEDB_TOPIC_INFO_META mb-4"}, [
                ["tbody", {}, $meta]
            ]],
            ["h4", {class: "title is-6 mb-2", i18n: "columns"}, "columns"],
            ["table", {class: "table is-fullwidth is-striped is-narrow"}, [
                ["thead", {}, [
                    ["tr", {}, [
                        ["th", {i18n: "column"}, "column"],
                        ["th", {i18n: "type"}, "type"],
                        ["th", {i18n: "key"}, "key"]
                    ]]
                ]],
                ["tbody", {}, $rows]
            ]]
        ]]
    );
    $info.appendChild($panel);
}

/************************************************************
 *  Command to remote service
 ************************************************************/
function request_treedb_descs(gobj)
{
    let gobj_remote_yuno = gobj_read_pointer_attr(gobj, "gobj_remote_yuno");
    if(!gobj_remote_yuno) {
        log_error(`${gobj_short_name(gobj)}: No gobj_remote_yuno defined`);
        return;
    }

    let command = "descs";
    let treedb_name = gobj_read_str_attr(gobj, "treedb_name");
    let kw = {
        service: treedb_name,
        treedb_name: treedb_name
    };

    let ret = gobj_command(
        gobj_remote_yuno,
        command,
        kw,
        gobj
    );
    if(ret) {
        log_error(ret);
    }
}

/************************************************************
 *  A user view shows the topics of the user and, of the system
 *  topics, only __icons__: its nodes are what the user ADDS to
 *  the app (the icons a column `icon` can name), so editing them
 *  is the user's business. The other `__` topics are the
 *  treedb's own bookkeeping.
 ************************************************************/
function topic_is_shown(topic_name)
{
    return topic_name.substring(0, 2) !== "__" || topic_name === ICONS_TOPIC;
}

/************************************************************
 *  The topics in ALPHABETICAL order, for the cards, the tabs
 *  and the site map: the backend's order is not the same from
 *  one load to the next, and a reader finds a topic by its
 *  place. The system topics (__*__) sort first.
 ************************************************************/
function sorted_topic_names(descs)
{
    return Object.keys(descs).sort((a, b) => {
        return a.localeCompare(b);
    });
}

/************************************************************
 *  The nodes of __icons__ are the user icons of the app: each
 *  load and each write of them goes to the icon registry
 *  (lib_icons.js), and the shell tells the views that decided
 *  at render time whether a name was an icon.
 *
 *  how: "load" (nodes = the whole topic), "put" (one node
 *  created or updated) or "remove" (one node deleted).
 ************************************************************/
function feed_user_icons(gobj, how, nodes)
{
    switch(how) {
        case "load":
            yui_icons_set_user(nodes);
            break;
        case "put":
            for(const node of nodes) {
                yui_icons_put_user(node);
            }
            break;
        case "remove":
            for(const node of nodes) {
                if(node && typeof node.id === "string") {
                    yui_icons_remove_user(node.id);
                }
            }
            break;
        default:
            log_error(`${gobj_short_name(gobj)}: feed_user_icons(): unknown '${how}'`);
            return;
    }

    let shell = yui_shell_of(gobj);
    if(shell) {
        yui_shell_icons_changed(shell);
    }
}

/************************************************************
 *  Response of remote command
 ************************************************************/
function process_treedb_descs(gobj)
{
    /*
     *  descs is a dict: { __snaps__: {…}, roles: {…}, users: {…} }
     *  Create a topic_form for each topic
     *  Add a Bulma tab for each topic
     */
    let gobj_remote_yuno = gobj_read_pointer_attr(gobj, "gobj_remote_yuno");
    let descs = gobj_read_attr(gobj, "descs");
    let system = gobj_read_bool_attr(gobj, "system");
    let treedb_name = gobj_read_str_attr(gobj, "treedb_name");
    let readonly = gobj_read_bool_attr(gobj, "readonly");
    for(const key of sorted_topic_names(descs)) {
        let desc = descs[key];
        if(!system && !topic_is_shown(key)) {
            continue;
        }

        let kw_topic_form = {
            subscriber: gobj,  // HACK get all output events

            /*  One flag, not three: a read-only treedb has no writable
             *  topic. (The old TODO here asked for the authz to decide the
             *  buttons; the authz is a per-user question the backend answers
             *  per command, while this is a property of the STORE.)  */
            readonly: readonly,
            with_new_button: !readonly,
            with_delete_button: !readonly,

            treedb_name: treedb_name,
            topic_name: key,
            desc: desc,
            /*  __icons__ is read WHOLE, never by pages: its nodes are the
             *  user icons of the app (feed_user_icons), and a page of them
             *  would leave the rest of the icons undrawn.  */
            with_remote_paging: key !== ICONS_TOPIC &&
                gobj_read_bool_attr(gobj, "with_remote_paging"),
            page_size: gobj_read_integer_attr(gobj, "page_size"),
            with_selection_bar: gobj_read_bool_attr(gobj, "with_selection_bar"),
            /*  This host answers every write of the form (see
             *  answer_form_write): the form closes on success only.  */
            form_waits_for_answer: true
        };

        let id = `${gobj_name(gobj)}?${desc.topic_name}`;
        let gobj_topic_form = gobj_create_service(
            id,
            "C_YUI_TREEDB_TOPIC_WITH_FORM",
            kw_topic_form,
            gobj
        );

        // TODO get icon from remote config
        add_tab(gobj, gobj_topic_form, id, key, "yi-table");
        add_topic_card(gobj, id, key, "yi-table", desc);

        gobj_start(gobj_topic_form);
    }

    /*
     *  Activate the selection: in-memory last_selection if set
     *  (intra-session tab change), else the persisted topic from a
     *  previous page load, else null → ac_show selects the first
     *  tab.  ac_show falls back to first if the href has no tab
     *  (e.g. the persisted topic no longer exists in the schema).
     */
    let href = gobj_read_str_attr(gobj, "last_selection");
    if(gobj_read_bool_attr(gobj, "with_cards_landing")) {
        /*  Cards-landing: the grid IS the entry point, so DON'T auto-restore
         *  the persisted topic — only honour an explicit deep-link (a host
         *  EV_SHOW / EV_SHOW_TOPIC_INFO carrying a topic arrived while descs
         *  were loading). No topic in flight ⇒ land on the grid. */
        if(gobj.priv._pending_info) {
            let ti = gobj.priv._pending_info;
            gobj.priv._pending_info = null;
            show_topic_info(gobj, ti);
        } else if(href && href.indexOf("?") >= 0) {
            gobj_send_event(gobj, "EV_SHOW", {href: href}, gobj);
        } else {
            show_topics_landing(gobj);
        }
    } else {
        if(!href) {
            try {
                let topic = window.localStorage.getItem(
                    `yui_treedb_topics:${gobj_name(gobj)}`
                );
                if(topic) {
                    href = `${gobj_name(gobj)}?${topic}`;
                }
            } catch(e) {
                // localStorage unavailable — fall through to first tab
            }
        }
        gobj_send_event(
            gobj,
            "EV_SHOW",
            {
                href: href
            },
            gobj
        );
    }

    /*
     *  Subscribe events to manage Ui_treedb_topic_form kids
     *  and get data
     */
    let kids = gobj_match_children(
        gobj,
        {
            __gclass_name__: "C_YUI_TREEDB_TOPIC_WITH_FORM"
        }
    );
    for(let i=0; i<kids.length; i++) {
        let kid = kids[i];
        let topic_name = gobj_read_attr(kid, "topic_name");
        get_nodes(gobj, topic_name);
    }

    /*  Declare our view-owned sub-routes to the site map now the schema
     *  is known (ROUTING.md contributor). */
    register_sub_routes(gobj);
}

/************************************************************
 *  Declare this view's deep, view-owned sub-routes to the site map:
 *  the schema landing, and per-topic table + info. Route-agnostic
 *  except for the host-supplied `base_route`. Cleared on stop.
 ************************************************************/
function register_sub_routes(gobj)
{
    let shell = yui_shell_of(gobj);
    let base = gobj_read_str_attr(gobj, "base_route");
    if(!shell || empty_string(base)) {
        return;
    }
    let system = gobj_read_bool_attr(gobj, "system");
    let descs = gobj_read_attr(gobj, "descs");
    let nodes = [];
    if(is_object(gobj_read_attr(gobj, "landing_routes"))) {
        nodes.push({route: base + "/schema", label: "schema",
                    icon: "yi-compass-drafting", gclass: "C_YUI_TREEDB_SCHEMA"});
    }
    if(is_object(descs)) {
        for(let topic of sorted_topic_names(descs)) {
            if(!system && !topic_is_shown(topic)) {
                continue;
            }
            nodes.push({
                route:    base + "/" + topic,
                label:    topic,
                icon:     "yi-table",
                gclass:   GCLASS_NAME,
                children: [
                    {route: base + "/" + topic + "/info", label: "info",
                     icon: "yi-circle-info", gclass: GCLASS_NAME}
                ]
            });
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
     *  Get data — unless the table pulls its own pages, in which case it has
     *  already asked (or is about to) and a second whole-topic fetch would be
     *  the very transfer paging exists to avoid.
     */
    let gobj_topic_form = get_gobj_formtable(gobj, topic_name);
    if(gobj_topic_form && gobj_read_bool_attr(gobj_topic_form, "with_remote_paging")) {
        return;
    }

    treedb_nodes(
        gobj,
        treedb_name,
        topic_name,
        Object.assign({}, TABLE_READ_OPTIONS)
    );
}

/************************************************************
 *
 ************************************************************/
function subscribe_treedb(gobj, topic_name)
{
    let priv = gobj.priv;
    const gobj_remote_yuno = priv.gobj_remote_yuno;
    const treedb_name = priv.treedb_name;

    /*
     *  Avoid repetitions of subscribings
     */
    if(priv._topics_subscribed[topic_name]) {
        return;
    }
    priv._topics_subscribed[topic_name] = true;

    gobj_subscribe_event(
        gobj_remote_yuno,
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
    gobj_subscribe_event(
        gobj_remote_yuno,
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
    gobj_subscribe_event(
        gobj_remote_yuno,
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

    /*
     *  A link/unlink changes the hook of the PARENT, and a backend with
     *  `with_link_events` (the default since SDK 7.26.0) tells it as the
     *  relationship, with no `topic_name`: the parent's topic is
     *  `parent_topic_name`. The child's row moves on its own UPDATED.
     */
    for(let event of ["EV_TREEDB_NODE_LINKED", "EV_TREEDB_NODE_UNLINKED"]) {
        gobj_subscribe_event(
            gobj_remote_yuno,
            event,
            {
                __service__: treedb_name,
                __filter__: {
                    "treedb_name": treedb_name,
                    "parent_topic_name": topic_name
                }
            },
            gobj
        );
    }
}

/************************************************************
 *   The counterpart of subscribe_treedb(), and NOBODY CALLS IT
 *   today: a topic subscribed once stays subscribed for the life
 *   of the view, and the whole set is released when the view (and
 *   with it its transport) is destroyed. So there is no leak to
 *   fix, and no caller to add on that account.
 *
 *   It is kept deliberately. It is the only place that knows the
 *   exact shape the remote subscription was made with — the five
 *   events, `__service__` and the `treedb_name`+`topic_name` (or
 *   `parent_topic_name`) filter — and a remote unsubscribe only lands if it matches
 *   the subscribe verbatim. Deleting it would not remove that
 *   knowledge, it would move it to whoever needs it next, to be
 *   rederived from the subscribe side and got right again.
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
    for(let event of ["EV_TREEDB_NODE_LINKED", "EV_TREEDB_NODE_UNLINKED"]) {
        gobj_unsubscribe_event(gobj_remote_yuno,
            event,
            {
                __service__: treedb_name,
                __filter__: {
                    "treedb_name": treedb_name,
                    "parent_topic_name": topic_name
                }
            },
            gobj
        );
    }
}

/********************************************
 *
 ********************************************/
function get_gobj_formtable(gobj, topic_name)
{
    let kids = gobj_match_children(
        gobj,
        {
            __gclass_name__: "C_YUI_TREEDB_TOPIC_WITH_FORM"
        }
    );

    for(let i=0; i<kids.length; i++) {
        let kid = kids[i];
        let topic_name_ = gobj_read_attr(kid, "topic_name");
        if(topic_name_ === topic_name) {
            return kid;
        }
    }

    return null;
}

/************************************************************
 *  Command to remote service
 ************************************************************/
function treedb_nodes(gobj, treedb_name, topic_name, options, page, purpose)
{
    let command = "nodes";

    let gobj_remote_yuno = gobj_read_pointer_attr(gobj, "gobj_remote_yuno");
    let kw = {
        service: treedb_name,
        treedb_name: treedb_name,
        topic_name: topic_name,
        options: options || {}
    };

    kw.__md_command__ = { // Data to be returned
        topic_name: topic_name,
    };
    if(purpose) {
        kw.__md_command__.purpose = purpose;
    }

    /*  A PAGE, when the table asked for one. `from` is 1-based and a
     *  backend that does not know these two answers the whole list, which
     *  nodes_answer() reads as one page — so an old backend degrades to
     *  exactly what it always did. */
    if(page) {
        kw.from = page.from;
        kw.limit = page.limit;
        kw.__md_command__.req_id = page.req_id;
    }

    // TODO review msg_iev_write_key(kw, "__topic_name__", topic_name);

    let ret = gobj_command(
        gobj_remote_yuno,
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
 *  Command to remote service: one node, in the shape the table
 *  reads its topic with (TABLE_READ_OPTIONS)
 ************************************************************/
function treedb_get_node(gobj, treedb_name, topic_name, node_id, reread_seq)
{
    let gobj_remote_yuno = gobj_read_pointer_attr(gobj, "gobj_remote_yuno");
    let kw = {
        service: treedb_name,
        treedb_name: treedb_name,
        topic_name: topic_name,
        node_id: node_id,
        options: Object.assign({}, TABLE_READ_OPTIONS)
    };

    kw.__md_command__ = { // Data to be returned
        topic_name: topic_name,
        node_id: node_id,
        reread_seq: reread_seq
    };

    let ret = gobj_command(
        gobj_remote_yuno,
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
 *  Is the row of `node_id` loaded in the table of its topic?
 *  A table not open, or open on other rows (a page that does
 *  not hold it), shows nothing of the node: there is nothing to
 *  refresh, its rows are read when they are shown.
 ************************************************************/
function is_row_loaded(gobj, topic_name, node_id)
{
    let gobj_formtable = get_gobj_formtable(gobj, topic_name);
    if(!gobj_formtable) {
        return false;
    }
    let tabulator = gobj_read_attr(gobj_formtable, "tabulator");
    if(!tabulator) {
        return false;
    }
    return !!tabulator.getRow(node_id);
}

/************************************************************
 *  Read again a parent whose hook a link or an unlink moved
 *  (ac_treedb_node_linked), ONE read in flight per parent: a
 *  link that comes while it is out only marks it dirty, and
 *  its answer asks once more (answer_linked_parent_reread).
 *  A burst of links to one parent costs two reads of it, not
 *  one per link -- each read is the parent with every child.
 *  Each request carries its `seq`: only its own answer settles
 *  the entry.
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
 *  A whole read of a topic brought every row as it is now: the
 *  re-reads of its parents still out have nothing to add, and
 *  their answers, when they come, are not taken. It is also
 *  what bounds an entry whose answer never comes on a live
 *  session (a request lost by the backend): the drop clears
 *  every entry (ac_transport_state), the next read of the
 *  topic (its refresh, its open, the reconnect) clears its own.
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
 *  the new one nor update the row with older data.
 *
 *  Then, if links came while it was out, the parent is read
 *  once more -- when its row is still loaded.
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
    } else {
        /*  A table closed while the read was out has no row to update.  */
        let gobj_formtable = get_gobj_formtable(gobj, topic_name);
        if(gobj_formtable) {
            gobj_send_event(
                gobj_formtable,
                "EV_LOAD_NODE_UPDATED",
                [data],
                gobj
            );
        }
    }

    if(in_flight.dirty && is_connected(gobj) && is_row_loaded(gobj, topic_name, node_id)) {
        reread_linked_parent(
            gobj, gobj_read_str_attr(gobj, "treedb_name"), topic_name, node_id
        );  // Error already logged
    }
    return 0;
}

/************************************************************
 *  Command to remote service
 ************************************************************/
function treedb_create_node(gobj, treedb_name, topic_name, record, options)
{
    let command = "create-node";

    let gobj_remote_yuno = gobj_read_pointer_attr(gobj, "gobj_remote_yuno");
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
    // TODO review msg_iev_write_key(kw, "__topic_name__", topic_name);

    let ret = gobj_command(
        gobj_remote_yuno,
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
function treedb_update_node(gobj, treedb_name, topic_name, record, options, form_write, created)
{
    let command = "update-node";

    let gobj_remote_yuno = gobj_read_pointer_attr(gobj, "gobj_remote_yuno");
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
    if(form_write) {
        kw.__md_command__.form_write = form_write;
    }
    if(created) {
        /*  A create goes out as an update-node (create_only); the answer
         *  says `created` only if the request says it back.  */
        kw.__md_command__.created = true;
    }
    // TODO review msg_iev_write_key(kw, "__topic_name__", topic_name);

    let ret = gobj_command(
        gobj_remote_yuno,
        command,
        kw,
        gobj
    );
    if(ret) {
        log_error(ret);
        return -1;
    }
    track_form_write(gobj.priv.form_writes, form_write, topic_name);
    return 0;
}

/************************************************************
 *  Command to remote service
 ************************************************************/
function treedb_delete_node(gobj, treedb_name, topic_name, record, options)
{
    let command = "delete-node";

    let gobj_remote_yuno = gobj_read_pointer_attr(gobj, "gobj_remote_yuno");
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
    // TODO review msg_iev_write_key(kw, "__topic_name__", topic_name);

    let ret = gobj_command(
        gobj_remote_yuno,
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
 *  True on a phone-width viewport (Bulma's mobile breakpoint).
 ************************************************************/
function is_mobile()
{
    return typeof window !== "undefined" && window.innerWidth <= 768;
}

/************************************************************
 *  JSON viewer (a single C_YUI_JSON in a window/modal): print-tranger of the
 *  whole service (lazy drill). CHILD model: the viewer publishes
 *  EV_EXPAND_PATH to us.
 ************************************************************/
function open_json_viewer(gobj, opts)
{
    let priv = gobj.priv;
    let schema = !!(opts && opts.schema);

    /*  Already open: just re-fetch, whichever document it is showing.  */
    if(priv.json_win || priv.json_modal) {
        if(schema) {
            request_schema_file(gobj);
        } else {
            request_print_tranger(gobj, "");
        }
        return;
    }

    if(!gclass_find_by_name("C_YUI_JSON")) {
        log_error(`${gobj_short_name(gobj)}: C_YUI_JSON not registered by the app`);
        yui_shell_show_error(yui_shell_of(gobj), "raw json viewer unavailable", {t: t});
        return;
    }

    let mobile = is_mobile();
    let shell = yui_shell_of(gobj);

    let jv = gobj_create_service(
        `treedb-topics-json-${clean_name(gobj_name(gobj))}`,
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
    gobj_start(jv);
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
            title:         schema? "schema json" : "raw json",
            t:             t,
            on_close: () => {
                if(gobj_is_destroying(gobj)) {
                    return;
                }
                gobj_send_event(gobj, "EV_JSON_CLOSED", {}, gobj);
            }
        });
    } else {
        /*  The WINDOW layer, where every window lives (the legacy
         *  '#top-layer' when a page has one): no `$parent` takes it. It
         *  was the shell's popup layer -- above the drawer, in the way of
         *  the toolbar's dropdowns (they opened BEHIND it where they met),
         *  and in an order of its own no other window could rise above.  */
        let $win_parent = (typeof document !== "undefined" &&
            document.getElementById("top-layer")) || null;

        priv.json_win = gobj_create_service(
            `treedb-topics-jsonwin-${clean_name(gobj_name(gobj))}`,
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
                title:      schema? "schema json" : "raw json",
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
    }

    if(schema) {
        request_schema_file(gobj);
    } else {
        request_print_tranger(gobj, "");
    }
}

/************************************************************
 *  Close the JSON viewer (user dismiss / teardown).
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
            /*  STOP, then destroy — the viewer was STARTED in open_json_viewer.
             *  gobj_destroy() raises the `destroying` flag before it can stop a
             *  running gobj, so destroying it straight logs "Destroying a
             *  RUNNING gobj" + "gobj NULL or DESTROYED" and skips its mt_stop. */
            gobj_stop(jv);
            gobj_destroy(jv);
        } catch(e) {
            log_warning(`${gobj_short_name(gobj)}: already gone: ${e}`);
        }
    }
}

/************************************************************
 *  Fetch the treedb's raw tranger (or one subtree when `path` is set),
 *  collapsed at 100 so a huge tranger stays a small payload of
 *  `__collapsed__` stubs the viewer expands on demand.
 ************************************************************/
function request_schema_file(gobj)
{
    let priv = gobj.priv;
    let remote = gobj_read_pointer_attr(gobj, "gobj_remote_yuno");
    if(!remote) {
        log_error(`${gobj_short_name(gobj)}: No gobj_remote_yuno defined`);
        return;
    }
    let ret = gobj_command(remote, "schema-file", {service: priv.treedb_name}, gobj);
    if(ret) {
        log_error(ret);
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
 *  The whole tranger, for the raw-json viewer.
 ************************************************************/
function request_print_tranger(gobj, path)
{
    let priv = gobj.priv;
    let remote = gobj_read_pointer_attr(gobj, "gobj_remote_yuno");
    if(!remote) {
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
    let ret = gobj_command(remote, "print-tranger",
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





/***************************************************************
 *  The last gate before a write leaves for the yuno. The per-topic
 *  children already hide their write buttons when the treedb is
 *  read-only, but the record events converge HERE, and this is the
 *  gclass that owns the treedb: a write that got this far on a replica
 *  would travel, be refused by the yuno, and come back as a toast --
 *  after the table had already drawn the row.
 ***************************************************************/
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




/************************************************************
 *  Remote response
 ************************************************************/
function ac_mt_command_answer(gobj, event, kw, src)
{
    if(!sent_by_transport(gobj, event, src)) {
        return -1;      // Warning already logged, once a minute
    }

    let webix_msg = kw;

    let result;
    let comment;
    let schema;
    let data;

    try {
        result = webix_msg.result;
        comment = webix_msg.comment;
        schema = webix_msg.schema;
        data = webix_msg.data;
    } catch (e) {
        log_error(e);
        return -1;
    }
    let __command__  = msg_iev_get_stack(gobj, kw, "command_stack", true);
    let command = kw_get_str(gobj, __command__, "command", "", kw_flag_t.KW_REQUIRED);
    let kw_command = kw_get_dict(gobj, __command__, "kw", {}, kw_flag_t.KW_REQUIRED);

    /*
     *  The JSON viewer's feed: `print-tranger` (whole tranger, lazy drill by
     *  echoed `path`). Handled before the generic error path, which returns
     *  early.
     */
    if(command === "print-tranger") {
        let jv = gobj.priv.json_gobj;
        if(!jv || !is_gobj(jv) || gobj_is_destroying(jv)) {
            return 0;   /*  viewer closed before its answer landed: benign  */
        }
        let path = kw_get_str(gobj, kw_command, "path", "", 0);
        if(path) {
            let in_flight = gobj.priv.drills_in_flight.delete(path);
            if(!in_flight && result < 0) {
                /*  Already answered (the drop answered it, or the viewer
                 *  was refilled): a second answer would log it twice.  */
                log_warning(`${gobj_short_name(gobj)}: late failure of the drill ` +
                    `'${path}' dropped, it was already answered: ${comment || ""}`);
                return 0;
            }
        } else {
            /*  A whole document replaces every stub the drills were for.  */
            gobj.priv.drills_in_flight.clear();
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
     *  The schema as it is STORED -- the `<treedb>.treedb_schema.json` of
     *  the node -- which is NOT what `descs` answers: the file keys its
     *  cols by name and carries the schema and topic versions. An older
     *  backend has no such command and says so; the viewer shows that.
     */
    if(command === "schema-file") {
        let jv = gobj.priv.json_gobj;
        if(!jv || !is_gobj(jv) || gobj_is_destroying(jv)) {
            return 0;   /*  viewer closed before its answer landed: benign  */
        }
        if(result < 0) {
            yui_shell_show_error(yui_shell_of(gobj),
                /* i18n: data */ comment || "schema-file failed", {t: t});
            return 0;
        }
        gobj_send_event(jv, "EV_SET_JSON", {json: data}, gobj);
        return 0;
    }

    /*
     *  An asset, for a form's preview or a file popup. Before the generic
     *  error path too: an asset that cannot be served is SHOWN where it
     *  was asked for (the missing marker, with the reason), not raised as
     *  an app-wide modal over the form that asked.
     */
    if(command === "get-asset") {
        let asset_topic = kw_get_str(gobj, kw_command, "topic_name", "", 0);
        let req_id = kw_get_str(gobj, kw_command, "req_id", "", 0);
        let gobj_topic_form = gobj_find_child(gobj, {
            __gobj_name__: `${gobj_name(gobj)}?${asset_topic}`
        });
        if(!gobj_topic_form || !req_id) {
            log_error(`${gobj_short_name(gobj)}: get-asset answer for nobody: ` +
                `topic '${asset_topic}', req_id '${req_id}'`);
            return 0;
        }
        if(result < 0) {
            gobj_send_event(gobj_topic_form, "EV_ASSET_FAILED",
                {req_id: req_id, error: comment || "get-asset failed"}, gobj);
        } else {
            gobj_send_event(gobj_topic_form, "EV_ASSET_LOADED",
                {req_id: req_id, answer: data}, gobj);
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
            /*  A refused write leaves the TABLE showing what the operator
             *  typed and the store holding what it had. That is tolerable
             *  for a form (it stays open on the values it failed with) and
             *  is not for a cell edited in place, which looks saved. Put the
             *  topic back to what the treedb actually has. */
            if(command === "update-node" || command === "create-node") {
                let failed_topic = kw_get_str(gobj, kw_command, "topic_name", "", 0);
                let form_write = kw_get_int(gobj, kw_command, "form_write", 0, 0);
                if(failed_topic) {
                    if(is_connected(gobj)) {
                        gobj_send_event(gobj, "EV_REFRESH_TOPIC",
                            {topic_name: failed_topic}, gobj);
                    } else {
                        /*  A failure out of session is the DROP, not a
                         *  refusal: a routing adapter settles what it had
                         *  in flight when its session closes. The topic
                         *  cannot be read now -- asked, the transport
                         *  refuses it ("cannot route 'nodes' -- not in
                         *  session"). The reconnect reads it.  */
                        log_warning(`${gobj_short_name(gobj)}: the write of ` +
                            `'${failed_topic}' was cut by the drop: the topic is ` +
                            `read again when the session is back`);
                        gobj.priv.reread_on_session = true;
                    }
                }
                /*  Answered once: the transport closing may have answered
                 *  this form already (ac_transport_state).  */
                if(settle_form_write(gobj.priv.form_writes, form_write, failed_topic)) {
                    answer_form_write(
                        gobj,
                        get_gobj_formtable(gobj, failed_topic),
                        form_write,
                        false
                    );
                }
            }
        }
        return 0;
    }

    switch(command) {
        case "descs":
            if(result >= 0) {
                gobj_write_attr(gobj, "descs", data);
                process_treedb_descs(gobj);
            }
            break;

        case "nodes":
            let topic_name = kw_get_str(gobj, kw_command, "topic_name", "", kw_flag_t.KW_REQUIRED);
            if(result >= 0) {
                let gobj_topic_form = gobj_find_child(gobj, {
                    __gobj_name__: `${gobj_name(gobj)}?${topic_name}`
                });
                /*  `nodes` answers a plain list, or — when asked for a page —
                 *  the {total_rows, pages, data} envelope. Both shapes are
                 *  alive at once and will be for a long time: this SPA talks
                 *  to backends the operator configures, and an older one
                 *  answers the plain list whatever is asked of it. Reading
                 *  the shape rather than assuming it is what keeps the table
                 *  from rendering an object's keys as rows the day a backend
                 *  upgrades — and it is what lets a paging table survive a
                 *  backend that cannot page: the whole list arrives as one
                 *  page, which is the truth. */
                let answer = nodes_answer(data);
                /*  The correlation id rides in `__md_command__`, which is the
                 *  same place `topic_name` rides — and `kw_command` IS that
                 *  object: C_IEVENT_CLI EXTRACTS `__md_command__` from the kw
                 *  and pushes it as the command stack's `kw`. So it is read
                 *  flat, one level up from where the sent kw put it, and it
                 *  never travels to the backend as a parameter it does not
                 *  know. */
                let req_id = kw_get_str(gobj, kw_command, "req_id", "", 0);
                let purpose = kw_get_str(gobj, kw_command, "purpose", "", 0);
                if(purpose === "json") {
                    /*  The table's Raw JSON: the same records WITH their
                     *  metadata, for the viewer -- never for the table,
                     *  whose rows must stay metadata-free (they go back to
                     *  the backend on a save). */
                    gobj_send_event(
                        gobj_topic_form,
                        "EV_JSON_LOADED",
                        {rows: answer.rows},
                        gobj
                    );
                } else if(req_id) {
                    forget_topic_rereads(gobj, topic_name); // the rows a table shows, read now
                    gobj_send_event(
                        gobj_topic_form,
                        "EV_PAGE_LOADED",
                        {
                            req_id: req_id,
                            rows:   answer.rows,
                            pages:  answer.pages,
                            total:  answer.total
                        },
                        gobj
                    );
                } else {
                    forget_topic_rereads(gobj, topic_name);
                    if(topic_name === ICONS_TOPIC) {
                        feed_user_icons(gobj, "load", answer.rows);
                    }
                    gobj_send_event(
                        gobj_topic_form,
                        "EV_LOAD_NODES",
                        answer.rows,
                        gobj
                    );
                }
            }
            break;

        case "create-node":
        case "update-node":
        case "delete-node":
            /*
             *  The view refreshes itself from the treedb's own
             *  EV_TREEDB_NODE_* events, which arrive for EVERY writer. This
             *  says something those cannot: THIS view has just written THIS
             *  record, and it succeeded. A host whose save is not finished
             *  with one record — a schema editor, where a column change also
             *  has to raise the versions that publish it — needs exactly that,
             *  and cannot use the node events without answering its own writes
             *  in a loop.
             */
            /*  From what THIS view knows and from the answer, never from
             *  the request: the frame carries back only `__md_command__`,
             *  so `treedb_name` and `record` read there arrived empty.
             *  `record` is the node the store answered, as it was written
             *  (for a delete, the node deleted). The table's own +New goes
             *  out as an update-node, so `created` is also what the request
             *  echoes back in `__md_command__`.  */
            gobj_publish_event(gobj, "EV_RECORD_WRITTEN", {
                treedb_name: gobj_read_str_attr(gobj, "treedb_name"),
                topic_name:  kw_get_str(gobj, kw_command, "topic_name", "", 0),
                record:      answered_record(data),
                created:     (command === "create-node") ||
                             kw_command.created === true,
                command:     command
            });
            if(command === "delete-node") {
                /*  The rows go away on the treedb's own EV_TREEDB_NODE_DELETED;
                 *  a delete has no form waiting for its answer.  */
                break;
            }
            settle_form_write(gobj.priv.form_writes,
                kw_get_int(gobj, kw_command, "form_write", 0, 0),
                kw_get_str(gobj, kw_command, "topic_name", "", 0));
            answer_form_write(
                gobj,
                get_gobj_formtable(gobj, kw_get_str(gobj, kw_command, "topic_name", "", 0)),
                kw_get_int(gobj, kw_command, "form_write", 0, 0),
                true
            );
            break;

        default:
            log_error(`${gobj_short_name(gobj)} Command unknown: ${command}`);
    }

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
    let href = kw.href;

    /*  Cards-landing: a show without a concrete `?<topic>` means "enter the
     *  workspace" — land on the grid instead of auto-opening the first tab.
     *  The bare tab route is always the CARDS sub-view (schema has its own
     *  `.../schema` route), so reset it here — this is what makes Back from
     *  the schema landing return to the cards. */
    if(gobj_read_bool_attr(gobj, "with_cards_landing") &&
            (!href || href.indexOf("?") < 0)) {
        gobj.priv._landing_view = "cards";
        show_topics_landing(gobj);
        refresh_toolbar_buttons(gobj);
        return 0;
    }

    let $container = gobj_read_attr(gobj, "$container");
    let $current_item = gobj_read_attr(gobj, "$current_item");
    let $a = $container.querySelector(`a[href="${css_string(href)}"]`);
    if($a) {
        /*
         *  href pointing to inside gobj (with ? right part)
         */
        if($current_item && $current_item !== $a.parentNode) {
            $current_item.classList.remove('is-active');
            /*
             *  ac_show is the single owner of the tab switch: a
             *  self-contained tab click sends only EV_SHOW (no
             *  EV_HIDE from a host router), so hide the previously
             *  shown topic content here or it stays visible.
             */
            let prev = $current_item.gobj;
            if(prev) {
                let $prev = gobj_read_attr(prev, "$container");
                if($prev) {
                    $prev.classList.add("is-hidden");
                }
            }
        }
        $current_item = $a.parentNode;
        gobj_write_attr(gobj, "$current_item", $current_item);
        $current_item.classList.add('is-active');
    } else {
        /*
         *  href pointing without ? right part, select the first item
         */
        if(!$current_item) {
            // Get the first item
            $current_item = $container.querySelector(`li`);
            gobj_write_attr(gobj, "$current_item", $current_item);
        }
        if($current_item) {
            $current_item.classList.add('is-active');
        }
    }

    /*
     *  Save last selection, the topics can be not arrived yet.
     *  Also persist the topic so a full page reload (the gobj is
     *  recreated, last_selection is lost) restores the same tab.
     *  Keyed by the stable gobj name so it is per-treedb/per-view.
     */
    gobj_write_attr(gobj, "last_selection", href);
    if(href && href.indexOf("?") >= 0) {
        let topic = href.split("?")[1];
        try {
            window.localStorage.setItem(
                `yui_treedb_topics:${gobj_name(gobj)}`, topic
            );
        } catch(e) {
            // localStorage unavailable (privacy mode) — non-fatal
        }
    }

    /*
     *  Show sub-container
     */
    if($current_item) {
        let gobj2 = $current_item.gobj;
        if(gobj2) {
            let $sub_container = gobj_read_attr(gobj2, "$container");
            if($sub_container) {
                $sub_container.classList.remove("is-hidden");
            }
            gobj_send_event(gobj2, "EV_SHOW", kw, gobj);
        }
        /*  A concrete topic is open: leave the cards grid for the detail
         *  (tabs bar + table + back button). No-op in tabs-only mode. */
        show_topic_detail(gobj);
    }

    refresh_toolbar_buttons(gobj);  /*  the new tab may or may not be a tree  */
    return 0;
}

/************************************************************
 *  Show the routed topic-info panel (card info icon / .../<topic>/info).
 ************************************************************/
function ac_show_topic_info(gobj, event, kw, src)
{
    show_topic_info(gobj, kw && kw.topic);
    return 0;
}

/************************************************************
 *  Highlight the clicked topic card in the landing grid (single
 *  selection). Visual only — navigation, when the click was on an
 *  icon, is the anchor's own hash routing.
 ************************************************************/
function ac_select_topic_card(gobj, event, kw, src)
{
    let topic = kw && kw.topic;
    gobj.priv._selected_card_topic = topic || null;
    let $container = gobj_read_attr(gobj, "$container");
    if(!$container) {
        return 0;
    }
    $container.querySelectorAll(".TREEDB_TOPIC_CARD").forEach(function($c) {
        $c.classList.toggle("is-selected", $c.dataset.topic === topic);
    });
    return 0;
}

/************************************************************
 *  Toggle the landing between the cards grid and the schema graph.
 *  The landing is a POSITION, so this NAVIGATES (a real hash push via
 *  the host-supplied `landing_routes`) rather than mutating in-view
 *  state — the route change then drives the switch (EV_SET_LANDING_VIEW),
 *  so it is URL-addressable, F5-safe and Back-friendly (ROUTING.md §3).
 *  Falls back to an in-view flip only when no routes were supplied.
 ************************************************************/
function ac_toggle_landing_view(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let target = (priv._landing_view === "schema") ? "cards" : "schema";
    let routes = gobj_read_attr(gobj, "landing_routes");
    let href = is_object(routes) ? routes[target] : null;
    if(href && typeof window !== "undefined") {
        /*  The url already says `target` while the screen shows the other
         *  view: assigning the same hash fires no route change, so the
         *  switch would never come and the button would do nothing. The
         *  screen and the url disagreeing is a broken invariant -- said,
         *  and then the screen follows the url.  */
        if(window.location.hash === href) {
            log_error(`${gobj_short_name(gobj)}: landing view '${priv._landing_view}' ` +
                `on screen under the '${target}' url (${href}): following the url`);
            set_landing_view(gobj, target);
            return 0;
        }
        window.location.hash = href;   /*  push; route drives the switch  */
        return 0;
    }
    /*  Legacy: no routes → flip in-view (not URL-addressable). */
    set_landing_view(gobj, target);
    return 0;
}

/************************************************************
 *  Set the landing sub-view ("cards" | "schema") and render it.
 *  Driven by the route (EV_SET_LANDING_VIEW) or the legacy toggle.
 ************************************************************/
function set_landing_view(gobj, view)
{
    gobj.priv._landing_view = (view === "schema") ? "schema" : "cards";
    show_topics_landing(gobj);   /*  syncs the toggle + shows the pane  */
}

/************************************************************
 *  Route → landing sub-view (.../db/<sel>/schema or bare tab).
 ************************************************************/
function ac_set_landing_view(gobj, event, kw, src)
{
    set_landing_view(gobj, kw && kw.view);
    return 0;
}

/************************************************************
 *  Back from a topic to WHERE THE READER WAS.
 *
 *  Browser Back and this button must land on the same place, or the
 *  reader cannot tell which one to trust. The button went to the
 *  landing whatever came before it, so "linked records" from `models`
 *  opened `devices`, and the arrow then showed the cards instead of
 *  `models`, where Back went.
 *
 *  So it asks the shell for the route before this one
 *  (yui_shell_previous_route): the previous topic, the landing, or the
 *  view the reader came from. With none -- the page landed on this
 *  topic -- it goes to the landing, as before.
 ************************************************************/
function ac_back_to_topics(gobj, event, kw, src)
{
    let shell = yui_shell_of(gobj);
    let came_from = shell ? yui_shell_previous_route(shell) : "";
    if(came_from) {
        yui_shell_navigate(shell, came_from, {push: true});
        return 0;
    }

    /*  With host routes the landing is a POSITION, so Back GOES there, the
     *  way the toggle does, and the route drives the switch.
     *
     *  It used to paint the landing it remembered and tell the host "no
     *  topic", which the host turns into the BARE route -- always the
     *  cards. After a click on a node of the SCHEMA landing that left the
     *  schema on screen under a cards url, and from then on the toggle
     *  navigated to the url the page already had: no route change came and
     *  the button did nothing. There was no way out of the schema.  */
    let routes = gobj_read_attr(gobj, "landing_routes");
    let href = is_object(routes) ? routes[gobj.priv._landing_view] : null;
    if(href && typeof window !== "undefined") {
        window.location.hash = href;   /*  push; route drives the switch  */
        return 0;
    }

    /*  Legacy: no routes. Paint it here, and tell the host the topic
     *  segment is gone so a reload re-lands on the grid.  */
    show_topics_landing(gobj);
    gobj_publish_event(gobj, "EV_TOPIC_SELECTED", {topic: ""});
    return 0;
}

/************************************************************
 *  A backend transport edge, from either of two places:
 *    - EV_TRANSPORT_STATE, forwarded by a host that keeps one
 *      transport per view (gui_treedb's C_TREEDB_VIEW, gui_agent's
 *      C_AGENT_TREEDB_VIEW);
 *    - EV_CONNECTION_STATE, published by the SHELL when the app tells
 *      it its backend went up or down (yui_shell_set_connection_state),
 *      which is what every single-backend app already does for the
 *      toolbar dot. No host has to remember anything for this one.
 *  Both can arrive for one edge; what is done here is idempotent.
 *  The toolbar disables the JSON viewers the moment the session drops
 *  (and re-enables them on reconnect). The library view must not
 *  subscribe to the C_IEVENT_CLI itself: that forwards the subscription
 *  upstream and breaks the session.
 ************************************************************/
function ac_transport_state(gobj, event, kw, src)
{
    let connected = !!(kw && kw.connected);
    refresh_toolbar_buttons(gobj, connected);

    /*
     *  A write in flight when the transport closes is never answered by
     *  the backend: its form stayed open and busy for ever. Answered
     *  refused: the form stays open on what
     *  was typed, and the person saves again when the session is back.
     *  The same for a drill of the raw-json viewer: its stub is answered.
     */
    if(!connected) {
        /*  What happens in the store while the session is down reaches
         *  no table: its node events are published to nobody. Every open
         *  table is read again when the session is back.  */
        gobj.priv.reread_on_session = true;
        gobj.priv.parent_rereads.clear();   /*  the reconnect reads every open table  */
        answer_drills_in_flight(gobj);
        abandon_form_writes(gobj.priv.form_writes).forEach((w) => {
            log_warning(`${gobj_short_name(gobj)}: transport closed, the write ${w.form_write} of '${w.topic_name}' is lost`);
            answer_form_write(
                gobj,
                get_gobj_formtable(gobj, w.topic_name),
                w.form_write,
                false
            );
        });
    } else {
        reread_open_topics(gobj);
    }
    return 0;
}

/************************************************************
 *  The session is back after a drop: read every open table again,
 *  as the schema editor reloads its model. A drop cuts the writes
 *  in flight AND the node events published meanwhile, so any
 *  table may be stale, not only the one a cut write left.
 *
 *  Only when the TRANSPORT says so too -- the app's connection
 *  (EV_CONNECTION_STATE) can report "up" before the transport of
 *  this view is in session, and a read asked then is refused. The
 *  read waits for an edge that finds the transport in session, and
 *  is done once, though both edges report the same "up".
 ************************************************************/
function reread_open_topics(gobj)
{
    let priv = gobj.priv;
    if(!priv.reread_on_session || !is_connected(gobj)) {
        return;
    }
    priv.reread_on_session = false;
    gobj_match_children(gobj, {
        __gclass_name__: "C_YUI_TREEDB_TOPIC_WITH_FORM"
    }).forEach((form) => {
        let topic_name = gobj_read_attr(form, "topic_name");
        if(topic_name) {
            gobj_send_event(gobj, "EV_REFRESH_TOPIC", {topic_name: topic_name}, gobj);
        }
    });
}

/************************************************************
 *   Parent (routing) inform us that we go hidden
 ************************************************************/
function ac_hide(gobj, event, kw, src)
{
    /*
     *  Deactivate tab
     */
    let $current_item = gobj_read_attr(gobj, "$current_item");
    if($current_item) {
        $current_item.classList.remove('is-active');
    }

    /*
     *  Hide sub-container
     */
    if($current_item) {
        let gobj2 = $current_item.gobj;
        if(gobj2) {
            let $sub_container = gobj_read_attr(gobj2, "$container");
            if($sub_container) {
                $sub_container.classList.add("is-hidden");
            }
            gobj_send_event(gobj2, "EV_HIDE", {}, gobj);
        }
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

    let treedb_name = kw_get_str(gobj, kw, "treedb_name", "", 0);
    let topic_name = kw_get_str(gobj, kw, "topic_name", "", 0);
    let node = kw_get_dict_value(gobj, kw, "node", null, 0);

    if(treedb_name === gobj_read_str_attr(gobj, "treedb_name")) {
        if(topic_name === ICONS_TOPIC) {
            feed_user_icons(gobj, "put", [node]);
        }
        let gobj_formtable = get_gobj_formtable(gobj, topic_name);
        gobj_send_event(
            gobj_formtable,
            "EV_LOAD_NODE_CREATED",
            [node],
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

    let treedb_name = kw_get_str(gobj, kw, "treedb_name", "", 0);
    let topic_name = kw_get_str(gobj, kw, "topic_name", "", 0);
    let node = kw_get_dict_value(gobj, kw, "node", null, 0);

    if(treedb_name === gobj_read_str_attr(gobj, "treedb_name")) {
        if(topic_name === ICONS_TOPIC) {
            feed_user_icons(gobj, "put", [node]);
        }
        let gobj_formtable = get_gobj_formtable(gobj, topic_name);
        gobj_send_event(
            gobj_formtable,
            "EV_LOAD_NODE_UPDATED",
            [node],
            gobj
        );
    }

    return 0;
}

/********************************************
 *  Remote subscription response
 *  EV_TREEDB_NODE_LINKED / EV_TREEDB_NODE_UNLINKED: the relationship
 *  ({hook_name, parent_topic_name, child_topic_name, parent_id,
 *  child_id, treedb_name}), not a node. The parent's hook changed and
 *  the event does not carry it: read the parent again -- only when its
 *  row is loaded (a table not open, or on another page, has nothing to
 *  refresh), and one read in flight per parent (reread_linked_parent).
 ********************************************/
function ac_treedb_node_linked(gobj, event, kw, src)
{
    if(!sent_by_transport(gobj, event, src)) {
        return -1;      // Warning already logged, once a minute
    }

    let treedb_name = kw_get_str(gobj, kw, "treedb_name", "", 0);
    let parent_topic_name = kw_get_str(gobj, kw, "parent_topic_name", "", 0);
    let parent_id = kw_get_str(gobj, kw, "parent_id", "", 0);

    if(treedb_name !== gobj_read_str_attr(gobj, "treedb_name")) {
        return 0;
    }
    if(!parent_topic_name || !parent_id) {
        log_error(`${gobj_short_name(gobj)}: ${event} without parent_topic_name/parent_id`);
        return -1;
    }

    if(!is_row_loaded(gobj, parent_topic_name, parent_id)) {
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

    let treedb_name = kw_get_str(gobj, kw, "treedb_name", "", 0);
    let topic_name = kw_get_str(gobj, kw, "topic_name", "", 0);
    let node = kw_get_dict_value(gobj, kw, "node", null, 0);

    if(treedb_name === gobj_read_str_attr(gobj, "treedb_name")) {
        if(topic_name === ICONS_TOPIC) {
            feed_user_icons(gobj, "remove", [node]);
        }
        let gobj_formtable = get_gobj_formtable(gobj, topic_name);
        gobj_send_event(
            gobj_formtable,
            "EV_NODE_DELETED",
            [node],
            gobj
        );
    }

    return 0;
}

/********************************************
 *  Event from formtable
 *  kw: {
 *      topic_name,
 *      record
 *  }
 ********************************************/
function ac_create_record(gobj, event, kw, src)
{
    let form_write = (kw && kw.form_write) || 0;
    if(refuse_if_readonly(gobj, event)) {
        answer_form_write(gobj, src, form_write, false);
        return -1;      /*  Error already logged  */
    }
    let treedb_name = gobj_read_str_attr(gobj, "treedb_name");
    let topic_name = gobj_read_attr(src, "topic_name");
    let record = kw.record;
    if(refuse_without_session(gobj, topic_name)) {
        answer_form_write(gobj, src, form_write, false);
        return -1;      /*  Error already logged  */
    }

    /*  `create_only`: +New makes a NEW record. With `create` alone a taken
     *  id was an update -- the record overwritten and, through autolink
     *  with the selects empty, unlinked, answered "Node update!". A
     *  backend older than the option ignores it
     *  and keeps the old upsert.  */
    let options = {
        list_dict: true,
        create: true,
        create_only: true,
        autolink: true
    };

    if(treedb_update_node( // HACK use the powerful update_node
            gobj, treedb_name, topic_name, record, options, form_write, true) < 0) {
        answer_form_write(gobj, src, form_write, false);
        return -1;      /*  Error already logged  */
    }
    return 0;
}

/********************************************
 *  A topic table wants its records as json, WITH the metadata of
 *  each one (its Raw JSON button). The table's own rows are read
 *  without it, so this is a read of its own: the whole topic, and
 *  the table keeps to the rows it shows.
 ********************************************/
function ac_request_json(gobj, event, kw, src)
{
    let topic_name = kw.topic_name || gobj_read_attr(src, "topic_name");
    if(!topic_name) {
        log_error(`${gobj_short_name(gobj)}: a json request with no topic`);
        return -1;
    }
    return treedb_nodes(
        gobj,
        gobj_read_str_attr(gobj, "treedb_name"),
        topic_name,
        Object.assign({}, TABLE_READ_OPTIONS, {with_metadata: true}),
        null,
        "json"
    );    // Error already logged
}

/********************************************
 *  A topic table wants a page.
 *
 *  The transport is ours, so the table asks and we fetch; the answer
 *  finds its way back by the `req_id` we echo. A backend that cannot
 *  page answers the whole list, which the table takes as one page —
 *  which is the truth, and is why the table can ask without knowing
 *  what it is talking to.
 ********************************************/
function ac_request_page(gobj, event, kw, src)
{
    let topic_name = kw.topic_name || gobj_read_attr(src, "topic_name");
    if(!topic_name || !kw.req_id) {
        log_error(`${gobj_short_name(gobj)}: a page request with no topic or no id`);
        return -1;
    }

    let ret = treedb_nodes(
        gobj,
        gobj_read_str_attr(gobj, "treedb_name"),
        topic_name,
        Object.assign({}, TABLE_READ_OPTIONS),
        {from: kw.from, limit: kw.limit, req_id: kw.req_id}
    );

    if(ret < 0) {
        /*  The command never went out, so no answer will ever come: tell the
         *  table now instead of leaving it spinning until its watchdog. */
        gobj_send_event(src, "EV_PAGE_FAILED",
            {req_id: kw.req_id, error: "cannot reach the backend"}, gobj);
    }
    return 0;
}

/********************************************
 *  Event from formtable: open the records a hook of one row links --
 *  the CHILD topic's table, filtered to the rows whose fkey names that
 *  row. A hook is the question "which records hang from this one", and
 *  the child's table is where that answer can be read: it pages, it
 *  searches, it opens a record and it exports -- which a list of ids in
 *  a popup could not do past a few dozen of them.
 *  {
 *      topic_name:     the child topic
 *      fkey:           its fkey column that points back
 *      parent_topic:   the topic of the row the hook is on
 *      parent_id:      that row's id
 *      hook:           the hook column
 *  }
 ********************************************/
function ac_open_linked(gobj, event, kw, src)
{
    let child = get_gobj_formtable(gobj, kw.topic_name);
    if(!child) {
        /*  A child topic this view does not show: a system topic in a
         *  user view, or one the schema names and the backend did not
         *  describe.  */
        log_error(`${gobj_short_name(gobj)}: cannot open '${kw.topic_name}', ` +
            `linked from '${kw.parent_topic}^${kw.parent_id}': that topic is not in this view`);
        return -1;
    }

    /*  Through the same entry point as a tab click: the switch is local
     *  and the host mirrors it into the URL, so Back returns to the
     *  topic the hook was clicked in.  */
    select_topic_by_id(gobj, gobj_name(child));

    gobj_send_event(child, "EV_FILTER_BY_PARENT", {
        fkey:           kw.fkey,
        parent_topic:   kw.parent_topic,
        parent_id:      kw.parent_id,
        hook:           kw.hook
    }, gobj);
    return 0;
}

/********************************************
 *  Event from formtable: the bytes of one asset a `file` column names,
 *  for the form's preview or the table's file popup.
 *
 *  Asked to the ASSETS service and not to the treedb: storing is the
 *  treedb's, the way out is C_ASSETS's (a signed url when a web server
 *  sits in front of the store, the bytes inline when there is none). The
 *  answer goes back down to the table that asked, by `req_id`.
 *
 *  A read: a read-only treedb still answers it.
 ********************************************/
function ac_request_asset(gobj, event, kw, src)
{
    if(!kw.req_id || !kw.asset_id) {
        log_error(`${gobj_short_name(gobj)}: an asset request with no id`);
        return -1;
    }

    let assets_service = gobj_read_str_attr(gobj, "assets_service");
    let gobj_remote_yuno = gobj_read_pointer_attr(gobj, "gobj_remote_yuno");
    if(!assets_service || !gobj_remote_yuno) {
        gobj_send_event(src, "EV_ASSET_FAILED", {
            req_id: kw.req_id,
            error:  assets_service? "cannot reach the backend": "no assets service"
        }, gobj);
        return 0;
    }

    let ret = gobj_command(
        gobj_remote_yuno,
        "get-asset",
        {
            service:    assets_service,
            asset_id:   kw.asset_id,
            __md_command__: {   // Data to be returned
                topic_name: kw.topic_name || gobj_read_attr(src, "topic_name"),
                req_id:     kw.req_id
            }
        },
        gobj
    );
    if(ret) {
        log_error(ret);
        /*  The command never went out, so no answer will ever come.  */
        gobj_send_event(src, "EV_ASSET_FAILED",
            {req_id: kw.req_id, error: "cannot reach the backend"}, gobj);
    }
    return 0;
}

/********************************************
 *  Event from formtable: ONE field of one record, edited in place.
 *
 *  Written as a PARTIAL update and, deliberately, with NO `autolink`.
 *  `treedb_update_node()` merges (`json_object_update`), so the fields
 *  it does not carry are left alone; and `autolink` is what wipes a
 *  node's links to rebuild them from the fkeys the record carries — on
 *  a partial record that reads as "no parents" and DETACHES the node,
 *  answering success. A cell edit changes a scalar and must not be able
 *  to touch a link at all.
 *
 *  This is why it is its own event and not EV_UPDATE_RECORD: that one
 *  DOES send autolink, and may, because the form hands it the whole
 *  record with its fkeys in it.
 ********************************************/
function ac_update_field(gobj, event, kw, src)
{
    if(refuse_if_readonly(gobj, event)) {
        return -1;      /*  Error already logged  */
    }
    let topic_name = kw.topic_name || gobj_read_attr(src, "topic_name");
    let descs = gobj_read_attr(gobj, "descs") || {};
    let desc = descs[topic_name];
    let pkey = (desc && desc.pkey) || "id";

    if(kw.id === undefined || kw.id === null || !kw.field) {
        log_error(`${gobj_short_name(gobj)}: a field write with no id or no field`);
        return -1;
    }

    let record = {};
    record[pkey] = kw.id;
    record[kw.field] = kw.value;

    return treedb_update_node(
        gobj,
        gobj_read_str_attr(gobj, "treedb_name"),
        topic_name,
        record,
        {list_dict: true}
    );
}

/********************************************
 *  Event from formtable
 *  kw: {
 *      topic_name,
 *      record
 *  }
 ********************************************/
function ac_update_record(gobj, event, kw, src)
{
    let form_write = (kw && kw.form_write) || 0;
    if(refuse_if_readonly(gobj, event)) {
        answer_form_write(gobj, src, form_write, false);
        return -1;      /*  Error already logged  */
    }
    let treedb_name = gobj_read_str_attr(gobj, "treedb_name");
    let topic_name = gobj_read_attr(src, "topic_name");
    let record = kw.record;
    if(refuse_without_session(gobj, topic_name)) {
        answer_form_write(gobj, src, form_write, false);
        return -1;      /*  Error already logged  */
    }

    let options = {
        list_dict: true,
        autolink: true
    };

    if(treedb_update_node(
            gobj, treedb_name, topic_name, record, options, form_write) < 0) {
        answer_form_write(gobj, src, form_write, false);
        return -1;      /*  Error already logged  */
    }
    return 0;
}

/************************************************************
 *  A write sent with no session never leaves: C_IEVENT_CLI logs
 *  "Not in session" and answers null, as it does when the command
 *  went -- so a form waiting for the answer waited for ever. Refused
 *  before it is sent, aloud.
 ************************************************************/
function refuse_without_session(gobj, topic_name)
{
    if(is_connected(gobj)) {
        return false;
    }
    log_error(`${gobj_short_name(gobj)}: no session, the write of '${topic_name}' was not sent`);
    yui_shell_show_error(yui_shell_of(gobj), "no session", {t: t});
    return true;
}

/************************************************************
 *  Tell a topic form how its write ended: EV_WRITE_DONE closes
 *  it, EV_WRITE_REFUSED leaves it open on what was typed. Every
 *  way a form's write can end passes here -- refused before it
 *  left (read-only, no session) or answered by the backend -- so
 *  a form never waits for an answer that will not come.
 ************************************************************/
function answer_form_write(gobj, gobj_topic_form, form_write, ok)
{
    if(!form_write) {
        return;     /*  Not a form's write (a cell edited in place)  */
    }
    if(!gobj_topic_form) {
        log_error(`${gobj_short_name(gobj)}: no topic form to answer write ${form_write}`);
        return;
    }
    gobj_send_event(
        gobj_topic_form,
        ok ? "EV_WRITE_DONE" : "EV_WRITE_REFUSED",
        {form_write: form_write},
        gobj
    );
}

/********************************************
 *  Event from formtable
 *  kw: {
 *      topic_name,
 *      record
 *  }
 ********************************************/
function ac_delete_record(gobj, event, kw, src)
{
    if(refuse_if_readonly(gobj, event)) {
        return -1;      /*  Error already logged  */
    }
    let treedb_name = gobj_read_str_attr(gobj, "treedb_name");
    let topic_name = gobj_read_attr(src, "topic_name");
    let record = kw.record;
    let options = {
        force: true
    };

    return treedb_delete_node(
        gobj,
        treedb_name,
        topic_name,
        record,
        options
    );
}

/********************************************
 *  Event from formtable
 *  kw: {
 *      topic_name,
 *  }
 ********************************************/
function ac_refresh_topic(gobj, event, kw, src)
{
    let gobj_topic_form = get_gobj_formtable(gobj, kw.topic_name);
    if(gobj_topic_form && gobj_read_bool_attr(gobj_topic_form, "with_remote_paging")) {
        /*  A table that pulls refreshes by pulling: pushing a whole topic
         *  into a paged table would replace its page with everything. */
        gobj_send_event(gobj_topic_form, "EV_REPULL_PAGE", {}, gobj);
        return 0;
    }

    let options = Object.assign({}, TABLE_READ_OPTIONS);

    let treedb_name = gobj_read_str_attr(gobj, "treedb_name");

    treedb_nodes(
        gobj,
        treedb_name,
        kw.topic_name,
        options
    );

    return 0;
}

/********************************************
 *  Open the raw-tranger JSON viewer (whole service).
 ********************************************/
function ac_open_json(gobj, event, kw, src)
{
    open_json_viewer(gobj);
    return 0;
}

/********************************************
 *  The schema, as the json it is: the `descs` the schema graph is
 *  drawing. Same viewer and same host as the tranger's raw json --
 *  one at a time, so it closes whatever was open first.
 ********************************************/
function ac_open_schema_json(gobj, event, kw, src)
{
    open_json_viewer(gobj, {schema: true});
    return 0;
}

/********************************************
 *  Open the graph where the reader left it: its last visited
 *  route under the graph's base -- `<graph>/<topic>` when a topic
 *  was focused there -- or the bare base when the graph was never
 *  opened in this page. A user move: pushed, so Back returns.
 ********************************************/
function ac_open_graph(gobj, event, kw, src)
{
    let base = graph_route_of(gobj);
    if(!base) {
        log_error(`${gobj_short_name(gobj)}: open graph with no graph route`);
        return -1;
    }
    let shell = yui_shell_of(gobj);
    if(!shell) {
        log_error(`${gobj_short_name(gobj)}: open graph with no shell`);
        return -1;
    }
    yui_shell_navigate(shell, yui_shell_last_route_under(shell, base), {push: true});
    return 0;
}

/********************************************
 *  The viewer asked to load a collapsed subtree (tranger mode only):
 *  re-issue print-tranger for that path.
 ********************************************/
function ac_json_expand_path(gobj, event, kw, src)
{
    request_print_tranger(gobj, (kw && kw.path) || "");
    return 0;
}

/********************************************
 *  The JSON viewer was dismissed / torn down: release it, clear refs.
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




                    /***************************
                     *          FSM
                     ***************************/




/*---------------------------------------------*
 *          Global methods table
 *---------------------------------------------*/
const gmt = {
    mt_create:          mt_create,
    mt_start:           mt_start,
    mt_stop:            mt_stop,
    mt_destroy:         mt_destroy,
    mt_command_parser:  mt_command_parser,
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
            ["EV_MT_COMMAND_ANSWER",    ac_mt_command_answer,       null],
            ["EV_TREEDB_NODE_CREATED",  ac_treedb_node_created,     null],
            ["EV_TREEDB_NODE_UPDATED",  ac_treedb_node_updated,     null],
            ["EV_TREEDB_NODE_DELETED",  ac_treedb_node_deleted,     null],
            ["EV_TREEDB_NODE_LINKED",   ac_treedb_node_linked,      null],
            ["EV_TREEDB_NODE_UNLINKED", ac_treedb_node_linked,      null],
            ["EV_CREATE_RECORD",        ac_create_record,           null],
            ["EV_UPDATE_RECORD",        ac_update_record,           null],
            ["EV_UPDATE_FIELD",         ac_update_field,            null],
            ["EV_REQUEST_PAGE",         ac_request_page,            null],
            ["EV_REQUEST_JSON",         ac_request_json,            null],
            ["EV_REQUEST_ASSET",        ac_request_asset,           null],
            ["EV_OPEN_LINKED",          ac_open_linked,             null],
            ["EV_DELETE_RECORD",        ac_delete_record,           null],
            ["EV_REFRESH_TOPIC",        ac_refresh_topic,           null],
            ["EV_OPEN_JSON",            ac_open_json,               null],
            ["EV_OPEN_SCHEMA_JSON",     ac_open_schema_json,        null],
            ["EV_OPEN_GRAPH",           ac_open_graph,              null],
            ["EV_EXPAND_PATH",          ac_json_expand_path,        null],
            ["EV_JSON_CLOSED",          ac_json_closed,             null],
            ["EV_SHOW",                 ac_show,                    null],
            ["EV_SHOW_TOPIC_INFO",      ac_show_topic_info,         null],
            ["EV_SELECT_TOPIC_CARD",    ac_select_topic_card,       null],
            ["EV_TOGGLE_LANDING_VIEW",  ac_toggle_landing_view,     null],
            ["EV_SET_LANDING_VIEW",     ac_set_landing_view,        null],
            ["EV_HIDE",                 ac_hide,                    null],
            ["EV_BACK_TO_TOPICS",       ac_back_to_topics,          null],
            ["EV_TRANSPORT_STATE",      ac_transport_state,         null],
            ["EV_CONNECTION_STATE",     ac_transport_state,         null],
        ]]
    ];

    /*---------------------------------------------*
     *          Events
     *---------------------------------------------*/
    const event_types = [
        ["EV_MT_COMMAND_ANSWER",    event_flag_t.EVF_PUBLIC_EVENT],
        ["EV_TREEDB_NODE_CREATED",  event_flag_t.EVF_PUBLIC_EVENT],
        ["EV_TREEDB_NODE_UPDATED",  event_flag_t.EVF_PUBLIC_EVENT],
        ["EV_TREEDB_NODE_DELETED",  event_flag_t.EVF_PUBLIC_EVENT],
        ["EV_TREEDB_NODE_LINKED",   event_flag_t.EVF_PUBLIC_EVENT],
        ["EV_TREEDB_NODE_UNLINKED", event_flag_t.EVF_PUBLIC_EVENT],
        ["EV_CREATE_RECORD",        0],
        ["EV_UPDATE_RECORD",        0],
        ["EV_UPDATE_FIELD",         0],
        ["EV_REQUEST_PAGE",         0],
        ["EV_REQUEST_JSON",         0],
        ["EV_REQUEST_ASSET",        0],
        ["EV_OPEN_LINKED",          0],
        ["EV_DELETE_RECORD",        0],
        ["EV_RECORD_WRITTEN",       event_flag_t.EVF_OUTPUT_EVENT|
                                    event_flag_t.EVF_NO_WARN_SUBS],
        ["EV_REFRESH_TOPIC",        0],
        ["EV_OPEN_JSON",            0],
        ["EV_OPEN_SCHEMA_JSON",     0],
        ["EV_OPEN_GRAPH",           0],
        ["EV_EXPAND_PATH",          0],
        ["EV_JSON_CLOSED",          0],
        ["EV_SHOW",                 0],
        ["EV_SHOW_TOPIC_INFO",      0],
        ["EV_SELECT_TOPIC_CARD",    0],
        ["EV_TOGGLE_LANDING_VIEW",  0],
        ["EV_SET_LANDING_VIEW",     0],
        ["EV_HIDE",                 0],
        ["EV_BACK_TO_TOPICS",       0],
        ["EV_TRANSPORT_STATE",      0],
        ["EV_CONNECTION_STATE",     0],
        ["EV_TOPIC_SELECTED",
            event_flag_t.EVF_OUTPUT_EVENT | event_flag_t.EVF_NO_WARN_SUBS]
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
function register_c_yui_treedb_topics()
{
    return create_gclass(GCLASS_NAME);
}

export { register_c_yui_treedb_topics };

/***********************************************************************
 *          treedb_graph_link_reread.wiring.test.js
 *
 *      C_YUI_TREEDB_GRAPH and a link (or an unlink) of two nodes.
 *
 *      The treedb says a link with two events: the EV_TREEDB_NODE_UPDATED
 *      of the CHILD it saved (the edge is the child's fkey) and the
 *      EV_TREEDB_NODE_LINKED of the relationship. The graph answered
 *      the second by reading BOTH nodes again: the child, which it had
 *      just received, and the parent. One link was three updates of the
 *      engine and two reads; a burst of links to one parent, one read
 *      of that parent -- with every child -- per link.
 *
 *      Pinned here:
 *        - the child is not read again: its own update moves the edge;
 *        - the parent is, ONE read in flight per parent: a link that
 *          comes while it is out marks it, and its answer reads once
 *          more;
 *        - only the answer of the read in flight is taken: one that a
 *          whole read of the topic, or a drop of the session, has
 *          superseded is not;
 *        - a re-read that fails is a warning, not the app's error modal
 *          (a force-delete of a parent publishes UNLINKED per child,
 *          and the read reaches the backend after the delete);
 *        - a parent of a topic that is not loaded is not read.
 *
 *      The real view, on an engine and a transport of the test.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect, beforeAll, beforeEach} from "vitest";
import {install_dom_double} from "../test/dom_double.js";

install_dom_double();

if(!globalThis.ResizeObserver) {
    globalThis.ResizeObserver = class {
        observe() {
        }
        unobserve() {
        }
        disconnect() {
        }
    };
}

const {
    SDATA, SDATA_END, data_type_t, event_flag_t,
    gclass_create,
    gobj_start_up, gobj_create_yuno, gobj_create, gobj_create_service,
    gobj_start, gobj_send_event,
    gobj_read_pointer_attr, gobj_subscribe_event,
    gobj_change_state,
    set_log_callback,
} = await import("@yuneta/gobj-js");

const logged = [];
const commands = [];        /*  what the fake transport was asked  */
const told = [];            /*  what the fake engine was told  */

function remote_command_parser(gobj, command, kw, src)
{
    commands.push({command, kw, src});
    return null;
}

const DESCS = {
    sites: {topic_name: "sites", pkey: "id", cols: [
        {id: "id", header: "Id", type: "string", flag: ["persistent", "required"]},
        {id: "devices", header: "Devices", type: "list", flag: ["hook"], hook: {devices: "site"}}
    ]},
    devices: {topic_name: "devices", pkey: "id", cols: [
        {id: "id", header: "Id", type: "string", flag: ["persistent", "required"]},
        {id: "site", header: "Site", type: "string", flag: ["persistent", "fkey"],
         fkey: {sites: "devices"}}
    ]}
};

let yuno = null;

beforeAll(async () => {
    gobj_start_up(null, null, null, null, null, null, null);
    set_log_callback((level, msg) => {
        logged.push({level: String(level), msg: String(msg)});
    });

    gclass_create("C_TEST_HOST", [], [["ST_IDLE", []]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    const HOST_EVENTS = ["EV_RECORD_WRITTEN", "EV_TOPIC_SELECTED", "EV_OPERATION_MODE_CHANGED"];
    gclass_create(
        "C_TEST_GRAPH_HOST",
        HOST_EVENTS.map((e) => [e, 0]),
        [["ST_IDLE", HOST_EVENTS.map((e) => [e, () => 0, null])]],
        {}, 0, [SDATA_END()], {}, 0, 0, 0, 0
    );
    /*  The transport: it takes the commands, and declares what a treedb
     *  publishes so that the view can subscribe to it.  */
    const OUT = event_flag_t.EVF_OUTPUT_EVENT | event_flag_t.EVF_NO_WARN_SUBS;
    gclass_create(
        "C_TEST_REMOTE",
        [
            ["EV_TREEDB_NODE_CREATED", OUT], ["EV_TREEDB_NODE_UPDATED", OUT],
            ["EV_TREEDB_NODE_DELETED", OUT], ["EV_TREEDB_NODE_LINKED", OUT],
            ["EV_TREEDB_NODE_UNLINKED", OUT]
        ],
        [["ST_SESSION", []], ["ST_DISCONNECTED", []]],
        {mt_command_parser: remote_command_parser},
        0, [SDATA_END()], {}, 0, 0, 0, 0
    );

    /*  The engine, registered BEFORE the view so the view uses it: it
     *  records every event it is sent.  */
    const record = (gobj, event, kw) => {
        told.push({event, kw});
        return 0;
    };
    const ENGINE_EVENTS = [
        "EV_DESCS", "EV_CLEAR_DATA", "EV_LOAD_DATA", "EV_NODE_CREATED",
        "EV_NODE_UPDATED", "EV_NODE_DELETED", "EV_GRAPHS_WRITE_REFUSED",
        "EV_SHOW", "EV_HIDE", "EV_RESIZE", "EV_THEME", "EV_LANGUAGE_CHANGED",
        "EV_SET_OPERATION_MODE", "EV_SET_LAYOUT"
    ];
    gclass_create(
        "C_G6_NODES_TREE",
        ENGINE_EVENTS.map((e) => [e, 0]),
        [["ST_IDLE", ENGINE_EVENTS.map((e) => [e, record, null])]],
        {
            mt_create: (gobj) => {
                const subscriber = gobj_read_pointer_attr(gobj, "subscriber");
                if(subscriber) {
                    gobj_subscribe_event(gobj, null, {}, subscriber);
                }
            }
        },
        0,
        [
            SDATA(data_type_t.DTP_POINTER, "subscriber", 0, null, ""),
            SDATA(data_type_t.DTP_POINTER, "$container", 0, null, ""),
            SDATA(data_type_t.DTP_POINTER, "gobj_remote_yuno", 0, null, ""),
            SDATA(data_type_t.DTP_STRING, "treedb_name", 0, "", ""),
            SDATA(data_type_t.DTP_JSON, "layout_names", 0, "[]", ""),
            SDATA(data_type_t.DTP_STRING, "layout", 0, "", ""),
            SDATA_END()
        ],
        {}, 0, 0, 0, 0
    );

    const {register_c_yui_treedb_graph} = await import("./c_yui_treedb_graph.js");
    register_c_yui_treedb_graph();

    yuno = gobj_create_yuno("link_reread_yuno", "C_TEST_HOST", {});
    gobj_start(yuno);
});

beforeEach(() => {
    logged.length = 0;
    commands.length = 0;
    told.length = 0;
});

/*  The answer as the real transports build it: the command frame
 *  carries back only `__md_command__`.  */
function answer(host, remote, request, result, comment, data)
{
    const md_command = request.kw.__md_command__ || {};
    gobj_send_event(host, "EV_MT_COMMAND_ANSWER", {
        result: result,
        comment: comment || "",
        data: (data === undefined) ? null : data,
        __md_iev__: {command_stack: [{command: request.command, kw: md_command}]}
    }, remote);
}

/*  The view started, its descs answered, its topics read: the treedb
 *  is loaded and subscribed.  */
function build(name)
{
    const remote = gobj_create_service(`${name}_remote`, "C_TEST_REMOTE", {}, yuno);
    gobj_change_state(remote, "ST_SESSION");
    const view_host = gobj_create(`${name}_view_host`, "C_TEST_GRAPH_HOST", {}, yuno);
    const host = gobj_create_service(`${name}_graph`, "C_YUI_TREEDB_GRAPH", {
        gobj_remote_yuno: remote,
        treedb_name: "treedb_test",
        subscriber: view_host
    }, yuno);
    gobj_start(host);
    const descs_request = commands.find((c) => c.command === "descs");
    expect(descs_request).toBeTruthy();
    answer(host, remote, descs_request, 0, "", JSON.parse(JSON.stringify(DESCS)));
    for(const request of commands.filter((c) => c.command === "nodes")) {
        answer(host, remote, request, 0, "", []);
    }
    logged.length = 0;
    commands.length = 0;
    told.length = 0;
    return {remote, host};
}

function linked(host, remote, parent_id, child_id, event)
{
    return gobj_send_event(host, event || "EV_TREEDB_NODE_LINKED", {
        treedb_name: "treedb_test",
        hook_name: "devices",
        parent_topic_name: "sites",
        child_topic_name: "devices",
        parent_id: parent_id,
        child_id: child_id
    }, remote);
}

function reads()
{
    return commands.filter((c) => c.command === "node")
        .map((c) => `${c.kw.topic_name}^${c.kw.node_id}`);
}

function updates()
{
    return told.filter((t) => t.event === "EV_NODE_UPDATED")
        .map((t) => `${t.kw.topic_name}^${t.kw.node.id}`);
}

function problems(level)
{
    return logged.filter((l) => l.level === level).map((l) => l.msg);
}

describe("a link reads the parent again, once, and not the child", () => {

    test("one link: the child's update and one read of the parent", () => {
        const {remote, host} = build("l1");
        /*  What the treedb publishes for a link: the child it saved...  */
        gobj_send_event(host, "EV_TREEDB_NODE_UPDATED", {
            treedb_name: "treedb_test", topic_name: "devices",
            node: {id: "d1", site: "sites^s1^devices"}
        }, remote);
        /*  ...and the relationship.  */
        expect(linked(host, remote, "s1", "d1")).toBe(0);

        expect(reads()).toEqual(["sites^s1"]);
        expect(updates()).toEqual(["devices^d1"]);

        answer(host, remote, commands[0], 0, "", {id: "s1", devices: [{id: "d1"}]});
        expect(updates()).toEqual(["devices^d1", "sites^s1"]);
        expect(reads()).toEqual(["sites^s1"]);
        expect(problems("error")).toEqual([]);
        expect(problems("warning")).toEqual([]);
    });

    test("an unlink is read the same way", () => {
        const {remote, host} = build("l2");
        linked(host, remote, "s1", "d1", "EV_TREEDB_NODE_UNLINKED");
        expect(reads()).toEqual(["sites^s1"]);
    });

    test("a burst of links to one parent: two reads of it, not one per link", () => {
        const {remote, host} = build("l3");
        for(let i = 0; i < 10; i++) {
            linked(host, remote, "s1", `d${i}`);
        }
        expect(reads()).toEqual(["sites^s1"]);

        /*  Its answer: taken, and the parent read once more for the
         *  links that came while it was out.  */
        answer(host, remote, commands[0], 0, "", {id: "s1", devices: []});
        expect(updates()).toEqual(["sites^s1"]);
        expect(reads()).toEqual(["sites^s1", "sites^s1"]);

        answer(host, remote, commands[1], 0, "", {id: "s1", devices: []});
        expect(updates()).toEqual(["sites^s1", "sites^s1"]);
        expect(reads()).toEqual(["sites^s1", "sites^s1"]);
        expect(problems("error")).toEqual([]);
    });

    test("two parents are two reads", () => {
        const {remote, host} = build("l4");
        linked(host, remote, "s1", "d1");
        linked(host, remote, "s2", "d2");
        expect(reads()).toEqual(["sites^s1", "sites^s2"]);
    });

    test("a re-read that fails is a warning, and the next link reads again", () => {
        const {remote, host} = build("l5");
        linked(host, remote, "s1", "d1");
        answer(host, remote, commands[0], -1, "Node not found");
        expect(updates()).toEqual([]);
        expect(problems("error")).toEqual([]);
        expect(problems("warning").some((m) => /re-read of the linked parent 'sites\^s1' failed/.test(m)))
            .toBe(true);

        linked(host, remote, "s1", "d2");
        expect(reads()).toEqual(["sites^s1", "sites^s1"]);
    });

    test("the answer of a read that a drop superseded is not taken", () => {
        const {remote, host} = build("l6");
        linked(host, remote, "s1", "d1");
        const stale = commands[0];
        /*  The host says the session dropped, and came back  */
        gobj_send_event(host, "EV_TRANSPORT_STATE", {connected: false}, host);
        gobj_send_event(host, "EV_TRANSPORT_STATE", {connected: true}, host);

        linked(host, remote, "s1", "d2");
        expect(reads()).toEqual(["sites^s1", "sites^s1"]);

        answer(host, remote, stale, 0, "", {id: "s1", devices: ["stale"]});
        expect(updates()).toEqual([]);

        answer(host, remote, commands[1], 0, "", {id: "s1", devices: []});
        expect(updates()).toEqual(["sites^s1"]);
        expect(problems("error")).toEqual([]);
    });

    test("a parent of a topic that is not loaded is not read", () => {
        const {remote, host} = build("l7");
        gobj_send_event(host, "EV_TREEDB_NODE_LINKED", {
            treedb_name: "treedb_test",
            hook_name: "things",
            parent_topic_name: "elsewhere",
            child_topic_name: "devices",
            parent_id: "e1",
            child_id: "d1"
        }, remote);
        expect(reads()).toEqual([]);
        expect(problems("error")).toEqual([]);
    });
});

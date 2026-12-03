/***********************************************************************
 *          treedb_view_frame_source.wiring.test.js
 *
 *      A frame that a peer addresses to a treedb view by its service
 *      name, through the REAL C_IEVENT_CLI. The transport delivers a
 *      frame with a `dst_service` to the service of that name that has
 *      the event public, whatever transport the frame came by. So an app
 *      with two backends (two transports), or a control center that hands
 *      a browser the answer of a node addressed to the name that the node
 *      wrote, reaches a view of another backend. Up to 7.32.17 the view
 *      took it: the schema of one backend painted in the view of the
 *      other. The view takes it only from its own transport, which is
 *      the C_IEVENT_CLI that delivers its own frames (the transport is
 *      the `src` of what it delivers).
 *
 *      Driven through two real C_IEVENT_CLIs and the real
 *      C_YUI_TREEDB_TOPICS on a document double; the WebSocket is a
 *      double whose frames the test writes.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect, beforeAll, afterAll, vi} from "vitest";
import {install_dom_double} from "../test/dom_double.js";

install_dom_double();

const {
    SDATA, SDATA_END, data_type_t,
    gclass_create, gobj_write_attr,
    gobj_start_up, gobj_create_yuno, gobj_create, gobj_create_service,
    gobj_start, gobj_stop_tree, gobj_destroy, gobj_is_destroying,
    gobj_read_attr, gobj_current_state, gobj_send_event,
    register_c_timer, register_c_ievent_cli,
    set_log_callback,
} = await import("@yuneta/gobj-js");
const {register_c_yui_treedb_topics} = await import("./c_yui_treedb_topics.js");

const logged = [];
const built = [];
let yuno = null;

/*  A socket that opens when it is told, and whose frames the test writes.  */
const sockets = [];
class FakeWebSocket {
    static CONNECTING = 0;
    static OPEN = 1;
    static CLOSING = 2;
    static CLOSED = 3;

    constructor(url) {
        this.url = url;
        this.readyState = FakeWebSocket.CONNECTING;
        this.sent = [];
        sockets.push(this);
    }
    send(data) {
        this.sent.push(JSON.parse(data));
    }
    close() {
        this.readyState = FakeWebSocket.CLOSED;
    }
    open() {
        this.readyState = FakeWebSocket.OPEN;
        this.onopen();
    }
    frame(event, kw) {
        this.onmessage({data: JSON.stringify({event: event, kw: kw})});
    }
}

/*  The identity accepted: the transport is in session.  */
function in_session(socket)
{
    socket.open();
    socket.frame("EV_IDENTITY_CARD_ACK", {
        result: 0, comment: "", username: "u", services_roles: {},
        __md_iev__: {ievent_gate_stack: [
            {src_yuno: "db", src_role: "db", src_service: "treedb_test"}
        ]}
    });
}

/*  The answer of `descs`, addressed to a service by its name, as a
 *  server writes it.  */
function descs_answer_to(service, topic)
{
    return {
        result: 0, comment: "", schema: null,
        data: {[topic]: {topic_name: topic, cols: {}}},
        __md_iev__: {
            ievent_gate_stack: [{dst_service: service, src_yuno: "db",
                src_role: "db", src_service: "treedb_test"}],
            command_stack: [{command: "descs", kw: {}}]
        }
    };
}

beforeAll(() => {
    vi.stubGlobal("WebSocket", FakeWebSocket);
    gobj_start_up(null, null, null, null, null, null, null);
    set_log_callback((level, msg) => {
        logged.push({level: String(level), msg: String(msg)});
    });
    register_c_timer();
    register_c_ievent_cli();
    register_c_yui_treedb_topics();

    gclass_create("C_TEST_HOST", [], [["ST_IDLE", []]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    /*  What the app does with the edges of a transport: here, nothing.  */
    const edges = ["EV_ON_OPEN", "EV_ON_CLOSE", "EV_ON_ID_NAK", "EV_ON_OPEN_ERROR"];
    gclass_create(
        "C_TEST_LINK_HOST",
        edges.map((e) => [e, 0]),
        [["ST_IDLE", edges.map((e) => [e, () => 0, null])]],
        {}, 0, [SDATA_END()], {}, 0, 0, 0, 0
    );
    /*  A topic form, as the view creates one per topic of `descs`.  */
    gclass_create(
        "C_YUI_TREEDB_TOPIC_WITH_FORM",
        [["EV_LOAD_NODES", 0]],
        [["ST_IDLE", [["EV_LOAD_NODES", () => 0, null]]]],
        {
            mt_create: (gobj) => {
                gobj_write_attr(gobj, "$container", document.createElement("div"));
            }
        },
        0,
        [
            SDATA(data_type_t.DTP_STRING, "topic_name", 0, "", "topic"),
            SDATA(data_type_t.DTP_POINTER, "$container", 0, null, "the tab's content"),
            SDATA_END()
        ],
        {}, 0, 0, 0, 0
    );
    /*  A routing adapter as the view's transport, the shape of a host
     *  that reaches its backends through one link (gui_agent's
     *  C_AGENT_TREEDB_LINK): it takes the view's commands, and hands
     *  the view their answers as itself.  */
    gclass_create(
        "C_TEST_ADAPTER", [], [["ST_SESSION", []]],
        {mt_command_parser: () => null},
        0, [SDATA_END()], {}, 0, 0, 0, 0
    );
    gclass_create(
        "C_TEST_VIEW_HOST",
        [["EV_RECORD_WRITTEN", 0], ["EV_TOPIC_SELECTED", 0]],
        [["ST_IDLE", [
            ["EV_RECORD_WRITTEN", () => 0, null],
            ["EV_TOPIC_SELECTED", () => 0, null]
        ]]],
        {}, 0, [SDATA_END()], {}, 0, 0, 0, 0
    );
});

beforeAll(() => {
    yuno = gobj_create_yuno("frame_source_yuno", "C_TEST_HOST", {});
    gobj_start(yuno);
});

afterAll(() => {
    for(const g of built.splice(0)) {
        if(!gobj_is_destroying(g)) {
            gobj_stop_tree(g);
            gobj_destroy(g);
        }
    }
    vi.unstubAllGlobals();
});

describe("a frame addressed to a treedb view by its name", () => {

    test("by another transport is dropped; by the view's own it is taken", () => {
        const link_host = gobj_create("link_host", "C_TEST_LINK_HOST", {}, yuno);
        const transports = [];
        for(const name of ["backend_a", "backend_b"]) {
            const iev = gobj_create_service(name, "C_IEVENT_CLI", {
                url: `wss://${name}.example:1800`,
                wanted_yuno_role: "db",
                wanted_yuno_service: "treedb_test",
                subscriber: link_host
            }, yuno);
            built.push(iev);
            gobj_start(iev);
            transports.push(iev);
        }
        expect(sockets.length).toBe(2);
        in_session(sockets[0]);
        in_session(sockets[1]);
        expect(transports.map((g) => gobj_current_state(g))).toEqual(["ST_SESSION", "ST_SESSION"]);

        /*  The view of backend A: its `descs` goes out by A.  */
        const view_host = gobj_create("view_host", "C_TEST_VIEW_HOST", {}, yuno);
        const view = gobj_create_service("treedb_view_a", "C_YUI_TREEDB_TOPICS", {
            treedb_name: "treedb_test",
            gobj_remote_yuno: transports[0]
        }, view_host);
        built.unshift(view);
        gobj_start(view);
        expect(sockets[0].sent.map((f) => f.event)).toContain("EV_MT_COMMAND");
        const before = gobj_read_attr(view, "descs");

        /*  Backend B addresses an answer to the name of A's view.  */
        sockets[1].frame("EV_MT_COMMAND_ANSWER", descs_answer_to("treedb_view_a", "forged"));
        expect(gobj_read_attr(view, "descs")).toEqual(before);
        expect(logged.filter((l) => l.level === "warning" &&
            l.msg.includes("EV_MT_COMMAND_ANSWER from 'C_IEVENT_CLI^backend_b'") &&
            l.msg.includes("which is not the transport of this view")).length).toBe(1);

        /*  Backend A's own answer is taken.  */
        sockets[0].frame("EV_MT_COMMAND_ANSWER", descs_answer_to("treedb_view_a", "users"));
        expect(Object.keys(gobj_read_attr(view, "descs") || {})).toEqual(["users"]);
    });

    test("by the link under an adapter is dropped; the adapter's answer is taken", () => {
        /*  One link reaches several nodes, and a node writes the name its
         *  answer goes to. The view talks through an adapter, so what the
         *  link delivers straight to the view's name is not its answer.  */
        const link_host = gobj_create("link_host2", "C_TEST_LINK_HOST", {}, yuno);
        const link = gobj_create_service("the_link", "C_IEVENT_CLI", {
            url: "wss://control.example:1800",
            subscriber: link_host
        }, yuno);
        built.push(link);
        gobj_start(link);
        const socket = sockets[sockets.length - 1];
        in_session(socket);

        const adapter = gobj_create("adapter_b", "C_TEST_ADAPTER", {}, yuno);
        const view_host = gobj_create("view_host2", "C_TEST_VIEW_HOST", {}, yuno);
        const view = gobj_create_service("treedb_view_node_b", "C_YUI_TREEDB_TOPICS", {
            treedb_name: "treedb_test",
            gobj_remote_yuno: adapter
        }, view_host);
        built.unshift(view);
        gobj_start(view);
        const before = gobj_read_attr(view, "descs");

        socket.frame("EV_MT_COMMAND_ANSWER", descs_answer_to("treedb_view_node_b", "forged"));
        expect(gobj_read_attr(view, "descs")).toEqual(before);
        expect(logged.some((l) => l.level === "warning" &&
            l.msg.includes("EV_MT_COMMAND_ANSWER from 'C_IEVENT_CLI^the_link'"))).toBe(true);

        gobj_send_event(view, "EV_MT_COMMAND_ANSWER", descs_answer_to("", "users"), adapter);
        expect(Object.keys(gobj_read_attr(view, "descs") || {})).toEqual(["users"]);
    });
});

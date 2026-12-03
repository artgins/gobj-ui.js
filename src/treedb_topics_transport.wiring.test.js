/***********************************************************************
 *          treedb_topics_transport.wiring.test.js
 *
 *      The WIRING of a form's write and the backend going away, driven
 *      through the real gclasses (C_YUI_SHELL, C_YUI_TREEDB_TOPICS) on a
 *      document double. The helper (form_writes_in_flight.js) was tested
 *      and right; what failed was that two hosts never called the action
 *      that uses it, which no helper test
 *      can see.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect, beforeAll, beforeEach, vi} from "vitest";
import {install_dom_double} from "../test/dom_double.js";

install_dom_double();

/*  The app-wide error modal: what it is asked to show is asserted.  */
const shown = vi.hoisted(() => []);
vi.mock("./shell_modals.js", async (importOriginal) => {
    const original = await importOriginal();
    return {
        ...original,
        yui_shell_show_error: (shell, message) => {
            shown.push(message);
            return {close() {}};
        },
    };
});

const gobj_js = await import("@yuneta/gobj-js");
const {
    SDATA, SDATA_END, data_type_t, event_flag_t,
    gclass_create,
    gobj_start_up, gobj_create_yuno, gobj_create, gobj_create_service,
    gobj_start, gobj_send_event, gobj_write_attr, gobj_read_attr,
    gobj_change_state, gobj_current_state,
    set_log_callback,
} = gobj_js;
const {register_c_yui_shell, yui_shell_set_connection_state, yui_shell_icons_changed} = await import("./c_yui_shell.js");
const {register_c_yui_treedb_topics} = await import("./c_yui_treedb_topics.js");

const logged = [];
const icons_heard = [];      /*  the EV_ICONS_CHANGED a declaring app heard  */
const written = [];         /*  the EV_RECORD_WRITTEN the host heard  */
const answers = [];         /*  what the fake forms were told  */
const loaded = [];          /*  the rows each fake form was loaded with  */
const updated = [];         /*  the rows each fake form was told changed  */
const commands = [];        /*  what the fake transport was asked  */

/*
 *  The transport: answers nothing, like a C_IEVENT_CLI whose socket is
 *  about to drop. Its state is what `is_connected()` reads. Out of
 *  session it refuses what it is asked, as gui_agent's routing adapter
 *  (C_AGENT_TREEDB_LINK) does.
 */
function remote_command_parser(gobj, command, kw, src)
{
    commands.push({command, kw});
    if(gobj_current_state(gobj) !== "ST_SESSION") {
        return `cannot route '${command}' -- not in session`;
    }
    return null;
}

/*
 *  A topic form, as C_YUI_TREEDB_TOPICS finds it (by gclass name and
 *  `topic_name`) to answer its write.
 */
function ac_form_answer(gobj, event, kw, src)
{
    answers.push({topic: gobj.priv_topic, event, form_write: kw.form_write});
    return 0;
}

function ac_form_load(gobj, event, kw, src)
{
    loaded.push({topic: gobj.priv_topic, rows: kw});
    return 0;
}

function ac_form_update(gobj, event, kw, src)
{
    updated.push({topic: gobj.priv_topic, rows: kw});
    return 0;
}

let yuno = null;
let remote = null;

beforeAll(() => {
    gobj_start_up(null, null, null, null, null, null, null);
    set_log_callback((level, msg) => {
        logged.push({level: String(level), msg: String(msg)});
    });

    gclass_create("C_TEST_HOST", [], [["ST_IDLE", []]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    gclass_create(
        "C_TEST_REMOTE",
        [],
        [["ST_SESSION", []], ["ST_DISCONNECTED", []]],
        {mt_command_parser: remote_command_parser},
        0, [SDATA_END()], {}, 0, 0, 0, 0
    );
    gclass_create(
        "C_YUI_TREEDB_TOPIC_WITH_FORM",
        [["EV_WRITE_DONE", 0], ["EV_WRITE_REFUSED", 0], ["EV_LOAD_NODES", 0],
         ["EV_LOAD_NODE_UPDATED", 0]],
        [["ST_IDLE", [
            ["EV_WRITE_DONE",    ac_form_answer, null],
            ["EV_WRITE_REFUSED", ac_form_answer, null],
            ["EV_LOAD_NODES",    ac_form_load,   null],
            ["EV_LOAD_NODE_UPDATED", ac_form_update, null]
        ]]],
        {
            /*  What the view mounts as the topic's tab.  */
            mt_create: (gobj) => {
                gobj_write_attr(gobj, "$container", document.createElement("div"));
            }
        },
        0,
        [
            SDATA(data_type_t.DTP_STRING, "topic_name", 0, "", "topic"),
            SDATA(data_type_t.DTP_POINTER, "$container", 0, null, "the tab's content"),
            SDATA(data_type_t.DTP_BOOLEAN, "with_remote_paging", 0, false, "pulls its pages"),
            SDATA(data_type_t.DTP_POINTER, "tabulator", 0, null, "the table: only getRow() is read"),
            SDATA_END()
        ],
        {}, 0, 0, 0, 0
    );
    /*  The host of the view: it hears what a CHILD view publishes.  */
    gclass_create(
        "C_TEST_VIEW_HOST",
        [["EV_RECORD_WRITTEN", 0], ["EV_TOPIC_SELECTED", 0]],
        [["ST_IDLE", [
            ["EV_RECORD_WRITTEN", (gobj, event, kw) => {
                written.push(kw);
                return 0;
            }, null],
            ["EV_TOPIC_SELECTED", () => 0, null]
        ]]],
        {}, 0, [SDATA_END()], {}, 0, 0, 0, 0
    );
    /*  An app that subscribes to EVERY event of its shell and declares
     *  none of the new ones: the shape of two consumer apps.  */
    gclass_create("C_TEST_APP", [], [["ST_IDLE", []]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    /*  An app that DOES declare it: it must still be told.  */
    gclass_create(
        "C_TEST_ICONS_APP",
        [["EV_ICONS_CHANGED", 0]],
        [["ST_IDLE", [
            ["EV_ICONS_CHANGED", () => {
                icons_heard.push(1);
                return 0;
            }, null]
        ]]],
        {}, 0, [SDATA_END()], {}, 0, 0, 0, 0
    );

    register_c_yui_shell();
    register_c_yui_treedb_topics();

    yuno = gobj_create_yuno("wiring_yuno", "C_TEST_HOST", {});
    gobj_start(yuno);
});

beforeEach(() => {
    logged.length = 0;
    written.length = 0;
    answers.length = 0;
    commands.length = 0;
    loaded.length = 0;
    updated.length = 0;
    shown.length = 0;
});

function build(name)
{
    const app = gobj_create(`${name}_app`, "C_TEST_APP", {}, yuno);
    gobj_start(app);
    const shell = gobj_create(`${name}_shell`, "C_YUI_SHELL", {config: {shell: {}}, default_route: "/home", subscriber: app}, app);
    gobj_start(shell);

    remote = gobj_create_service(`${name}_remote`, "C_TEST_REMOTE", {}, yuno);
    gobj_change_state(remote, "ST_SESSION");

    const host = gobj_create(`${name}_host`, "C_TEST_VIEW_HOST", {}, yuno);
    const topics = gobj_create_service(`${name}_topics`, "C_YUI_TREEDB_TOPICS", {
        treedb_name: "treedb_test",
        gobj_remote_yuno: remote
    }, host);
    gobj_start(topics);

    const forms = {};
    for(const topic of ["users", "roles"]) {
        /*  Named as the view names its forms: the answer of a `nodes`
         *  finds its table by that name.  */
        /*  The ids of the rows the table holds: what a link reads
         *  again is a parent whose row is loaded.  */
        const rows = new Set();
        forms[topic] = gobj_create(`${name}_topics?${topic}`, "C_YUI_TREEDB_TOPIC_WITH_FORM",
            {topic_name: topic, tabulator: {getRow: (id) => (rows.has(id)? {id}: false)}}, topics);
        forms[topic].priv_topic = topic;
        forms[topic].rows = rows;
    }
    /*  What the start of a shell with no routes says is the fixture's,
     *  not the behaviour under test: the check starts here.  */
    logged.length = 0;
    return {app, shell, topics, forms};
}

function save(topics, form, form_write)
{
    gobj_send_event(topics, "EV_UPDATE_RECORD",
        {record: {id: "x"}, form_write: form_write}, form);
}

/*  EVERY error the run logged: the check a deployed page gets too.  */
function errors()
{
    return logged.filter((l) => l.level === "error").map((l) => l.msg);
}

describe("a Save in flight when the backend drops", () => {

    test("the shell's connection edge answers every form, with no host forwarding", () => {
        const {shell, topics, forms} = build("t1");
        yui_shell_set_connection_state(shell, true);

        /*  Two forms, each at ITS serial 1: two writes, not one.  */
        save(topics, forms.users, 1);
        save(topics, forms.roles, 1);
        expect(commands.filter((c) => c.command === "update-node").length).toBe(2);
        expect(answers).toEqual([]);

        yui_shell_set_connection_state(shell, false);

        expect(answers).toEqual([
            {topic: "users", event: "EV_WRITE_REFUSED", form_write: 1},
            {topic: "roles", event: "EV_WRITE_REFUSED", form_write: 1},
        ]);
        expect(errors()).toEqual([]);
    });

    test("a host that also forwards EV_TRANSPORT_STATE: each write answered once", () => {
        const {shell, topics, forms} = build("t2");
        yui_shell_set_connection_state(shell, true);
        save(topics, forms.users, 1);

        gobj_send_event(topics, "EV_TRANSPORT_STATE", {connected: false}, topics);
        yui_shell_set_connection_state(shell, false);

        expect(answers).toEqual([
            {topic: "users", event: "EV_WRITE_REFUSED", form_write: 1},
        ]);
    });

    test("only an EDGE is published: a repeated 'down' answers nothing twice", () => {
        const {shell, topics, forms} = build("t3");
        yui_shell_set_connection_state(shell, true);
        save(topics, forms.users, 1);
        yui_shell_set_connection_state(shell, false);
        yui_shell_set_connection_state(shell, false);
        expect(answers.length).toBe(1);
    });

    test("an app subscribed to every shell event is not sent the new one", () => {
        /*  C_TEST_APP declares no event at all: were EV_CONNECTION_STATE
         *  published to it, the FSM would log "Event NOT DEFINED".  */
        const {shell} = build("t4");
        yui_shell_set_connection_state(shell, true);
        yui_shell_set_connection_state(shell, false);
        expect(errors()).toEqual([]);
    });

    test("nor EV_ICONS_CHANGED, which 7.26.6 added to the shell", () => {
        /*  An app hosting a treedb view heard it on every load of
         *  `__icons__` and answered "Event NOT DEFINED in state".  */
        const {shell} = build("t4b");
        yui_shell_icons_changed(shell);
        expect(errors()).toEqual([]);
    });

    test("an app that declares EV_ICONS_CHANGED is still told", () => {
        icons_heard.length = 0;
        const app = gobj_create("t4c_app", "C_TEST_ICONS_APP", {}, yuno);
        gobj_start(app);
        const shell = gobj_create("t4c_shell", "C_YUI_SHELL",
            {config: {shell: {}}, default_route: "/home", subscriber: app}, app);
        gobj_start(shell);
        logged.length = 0;
        yui_shell_icons_changed(shell);
        expect(icons_heard.length).toBe(1);
        expect(errors()).toEqual([]);
    });

    test("an answer from the backend settles its own form only", () => {
        const {shell, topics, forms} = build("t5");
        yui_shell_set_connection_state(shell, true);
        save(topics, forms.users, 1);
        save(topics, forms.roles, 1);

        /*  The answer of the users write, the way C_IEVENT_CLI delivers it:
         *  the request's `__md_command__` as the frame on top of the
         *  command_stack, and nothing else of the request.  */
        const users_write = commands.find((c) => c.command === "update-node" &&
            c.kw.topic_name === "users");
        const ok = {result: 0, comment: "", data: [{id: "x", name: "stored"}], __md_iev__: {
            command_stack: [{command: "update-node", kw: users_write.kw.__md_command__}]
        }};
        gobj_send_event(topics, "EV_MT_COMMAND_ANSWER", ok, remote);
        expect(answers).toEqual([
            {topic: "users", event: "EV_WRITE_DONE", form_write: 1},
        ]);
        /*  What the host is told names the treedb and carries the record
         *  the store answered: read off that frame, both arrived empty.  */
        expect(written).toEqual([{
            treedb_name: "treedb_test",
            topic_name: "users",
            record: {id: "x", name: "stored"},
            created: false,
            command: "update-node"
        }]);

        yui_shell_set_connection_state(shell, false);
        expect(answers).toEqual([
            {topic: "users", event: "EV_WRITE_DONE", form_write: 1},
            {topic: "roles", event: "EV_WRITE_REFUSED", form_write: 1},
        ]);
    });
});

/*
 *  The success answer of a request, the way C_IEVENT_CLI delivers it: the
 *  request's `__md_command__` as the frame, and nothing else of it.
 */
function answer_ok(request, data)
{
    return {result: 0, comment: "", data: data, __md_iev__: {
        command_stack: [{command: request.command, kw: request.kw.__md_command__}]
    }};
}

/*
 *  Before gobj-ui 7.25.19 a delete answered published nothing (the case
 *  was an empty `break`), and `created` compared the command with
 *  "create-node" -- which the view never sends: its +New goes out as an
 *  update-node with `create_only`, so `created` was always false.
 */
describe("EV_RECORD_WRITTEN of a create and of a delete", () => {

    test("a +New answered says created: true", () => {
        const {shell, topics, forms} = build("tc1");
        yui_shell_set_connection_state(shell, true);
        gobj_send_event(topics, "EV_CREATE_RECORD",
            {record: {id: "n1"}, form_write: 1}, forms.users);

        const request = commands.find((c) => c.command === "update-node");
        expect(request.kw.options.create_only).toBe(true);
        gobj_send_event(topics, "EV_MT_COMMAND_ANSWER",
            answer_ok(request, [{id: "n1", name: "new"}]), remote);

        expect(written).toEqual([{
            treedb_name: "treedb_test",
            topic_name: "users",
            record: {id: "n1", name: "new"},
            created: true,
            command: "update-node"
        }]);
        expect(answers).toEqual([
            {topic: "users", event: "EV_WRITE_DONE", form_write: 1},
        ]);
        expect(errors()).toEqual([]);
    });

    test("an edit answered says created: false", () => {
        const {shell, topics, forms} = build("tc2");
        yui_shell_set_connection_state(shell, true);
        save(topics, forms.users, 1);
        const request = commands.find((c) => c.command === "update-node");
        gobj_send_event(topics, "EV_MT_COMMAND_ANSWER",
            answer_ok(request, [{id: "x"}]), remote);
        expect(written.map((w) => w.created)).toEqual([false]);
    });

    test("a delete answered is published with the node deleted", () => {
        const {shell, topics, forms} = build("tc3");
        yui_shell_set_connection_state(shell, true);
        gobj_send_event(topics, "EV_DELETE_RECORD", {record: {id: "x"}}, forms.roles);

        const request = commands.find((c) => c.command === "delete-node");
        expect(request).toBeTruthy();
        gobj_send_event(topics, "EV_MT_COMMAND_ANSWER",
            answer_ok(request, [{id: "x", name: "gone"}]), remote);

        expect(written).toEqual([{
            treedb_name: "treedb_test",
            topic_name: "roles",
            record: {id: "x", name: "gone"},
            created: false,
            command: "delete-node"
        }]);
        /*  A delete has no form waiting for its answer.  */
        expect(answers).toEqual([]);
        expect(errors()).toEqual([]);
    });

    test("a delete refused publishes nothing", () => {
        const {shell, topics, forms} = build("tc4");
        yui_shell_set_connection_state(shell, true);
        gobj_send_event(topics, "EV_DELETE_RECORD", {record: {id: "x"}}, forms.roles);
        const request = commands.find((c) => c.command === "delete-node");
        gobj_send_event(topics, "EV_MT_COMMAND_ANSWER", {
            result: -1, comment: "linked", data: null, __md_iev__: {
                command_stack: [{command: "delete-node", kw: request.kw.__md_command__}]
            }
        }, remote);
        expect(written).toEqual([]);
    });
});

/*
 *  The answer the routing adapter gives a write it had in flight when
 *  its session closed: a failure, settled by the adapter itself.
 */
function failed_write(topic_name, form_write)
{
    const md = {topic_name: topic_name};   /*  the request's __md_command__, and only it  */
    if(form_write) {
        md.form_write = form_write;
    }
    return {result: -1, comment: "the session closed", data: null, __md_iev__: {
        command_stack: [{command: "update-node", kw: md}]
    }};
}

function nodes_asked()
{
    return commands.filter((c) => c.command === "nodes").map((c) => c.kw.topic_name);
}

describe("a write cut by the drop does not reload out of session", () => {

    test("the failure lands before the edge: no reload now, one on the reconnect", () => {
        const {shell, topics} = build("t6");
        yui_shell_set_connection_state(shell, true);

        /*  A cell edited in place: it looks saved until the topic is read again.  */
        gobj_send_event(topics, "EV_UPDATE_FIELD",
            {topic_name: "users", id: "x", field: "name", value: "typed"}, topics);
        expect(commands.filter((c) => c.command === "update-node").length).toBe(1);

        /*  The adapter leaves ST_SESSION and settles what it had in flight.  */
        gobj_change_state(remote, "ST_DISCONNECTED");
        gobj_send_event(topics, "EV_MT_COMMAND_ANSWER", failed_write("users", 0), remote);

        expect(nodes_asked()).toEqual([]);
        expect(errors().filter((m) => m.includes("not in session"))).toEqual([]);

        gobj_send_event(topics, "EV_TRANSPORT_STATE", {connected: false}, topics);
        expect(nodes_asked()).toEqual([]);

        /*  The reconnect reads every open table -- once, though two edges
         *  report it.  */
        gobj_change_state(remote, "ST_SESSION");
        gobj_send_event(topics, "EV_TRANSPORT_STATE", {connected: true}, topics);
        yui_shell_set_connection_state(shell, true);
        expect(nodes_asked().sort()).toEqual(["roles", "users"]);
        expect(errors()).toEqual([]);
    });

    test("the edge lands first: the form is answered once, the reload waits", () => {
        const {shell, topics, forms} = build("t7");
        yui_shell_set_connection_state(shell, true);
        save(topics, forms.users, 1);

        gobj_change_state(remote, "ST_DISCONNECTED");
        yui_shell_set_connection_state(shell, false);
        gobj_send_event(topics, "EV_MT_COMMAND_ANSWER", failed_write("users", 1), remote);

        expect(answers).toEqual([
            {topic: "users", event: "EV_WRITE_REFUSED", form_write: 1},
        ]);
        expect(nodes_asked()).toEqual([]);

        gobj_change_state(remote, "ST_SESSION");
        yui_shell_set_connection_state(shell, true);
        expect(nodes_asked().sort()).toEqual(["roles", "users"]);
        expect(errors()).toEqual([]);
    });

    test("an edge that says 'up' before the transport is: the reload still waits", () => {
        const {shell, topics} = build("t8");
        yui_shell_set_connection_state(shell, true);
        gobj_send_event(topics, "EV_UPDATE_FIELD",
            {topic_name: "roles", id: "x", field: "name", value: "typed"}, topics);
        gobj_change_state(remote, "ST_DISCONNECTED");
        gobj_send_event(topics, "EV_MT_COMMAND_ANSWER", failed_write("roles", 0), remote);
        yui_shell_set_connection_state(shell, false);

        /*  The app's connection is back, the view's transport is not yet.  */
        yui_shell_set_connection_state(shell, true);
        expect(nodes_asked()).toEqual([]);

        gobj_change_state(remote, "ST_SESSION");
        gobj_send_event(topics, "EV_TRANSPORT_STATE", {connected: true}, topics);
        expect(nodes_asked().sort()).toEqual(["roles", "users"]);
        expect(errors().filter((m) => m.includes("not in session"))).toEqual([]);
    });

    test("a write refused IN session reloads its topic at once", () => {
        const {shell, topics} = build("t9");
        yui_shell_set_connection_state(shell, true);
        gobj_send_event(topics, "EV_UPDATE_FIELD",
            {topic_name: "users", id: "x", field: "name", value: "typed"}, topics);
        gobj_send_event(topics, "EV_MT_COMMAND_ANSWER", failed_write("users", 0), remote);
        expect(nodes_asked()).toEqual(["users"]);
    });
});

/*
 *  The answer of a `nodes`, the way C_IEVENT_CLI delivers it.
 */
function nodes_answer_of(topic_name, rows)
{
    return {result: 0, comment: "", data: rows, __md_iev__: {
        command_stack: [{command: "nodes", kw: {topic_name: topic_name}}]
    }};
}

describe("what the drop hid is read again on the reconnect", () => {

    test("a node created during the drop is in its table after the reconnect", () => {
        const {shell, topics} = build("t10");
        yui_shell_set_connection_state(shell, true);

        /*  No write in flight: the session just drops. While it is down,
         *  another writer creates a user; its EV_TREEDB_NODE_CREATED is
         *  published to nobody.  */
        gobj_change_state(remote, "ST_DISCONNECTED");
        gobj_send_event(topics, "EV_TRANSPORT_STATE", {connected: false}, topics);
        yui_shell_set_connection_state(shell, false);
        expect(nodes_asked()).toEqual([]);

        gobj_change_state(remote, "ST_SESSION");
        gobj_send_event(topics, "EV_TRANSPORT_STATE", {connected: true}, topics);
        yui_shell_set_connection_state(shell, true);

        /*  Every open table is read once, though two edges said "up".  */
        expect(nodes_asked().sort()).toEqual(["roles", "users"]);

        gobj_send_event(topics, "EV_MT_COMMAND_ANSWER",
            nodes_answer_of("users", [{id: "x"}, {id: "created_during_the_drop"}]), remote);
        expect(loaded).toEqual([
            {topic: "users", rows: [{id: "x"}, {id: "created_during_the_drop"}]}
        ]);
        expect(errors()).toEqual([]);
    });

    test("an 'up' with no drop before it reads nothing", () => {
        const {shell, topics} = build("t11");
        yui_shell_set_connection_state(shell, true);
        gobj_send_event(topics, "EV_TRANSPORT_STATE", {connected: true}, topics);
        expect(nodes_asked()).toEqual([]);
    });

    test("an edge that says 'up' before the transport is in session waits", () => {
        const {shell, topics} = build("t12");
        yui_shell_set_connection_state(shell, true);
        gobj_change_state(remote, "ST_DISCONNECTED");
        yui_shell_set_connection_state(shell, false);

        yui_shell_set_connection_state(shell, true);
        expect(nodes_asked()).toEqual([]);
        expect(errors().filter((m) => m.includes("not in session"))).toEqual([]);

        gobj_change_state(remote, "ST_SESSION");
        gobj_send_event(topics, "EV_TRANSPORT_STATE", {connected: true}, topics);
        expect(nodes_asked().sort()).toEqual(["roles", "users"]);
    });
});

/*
 *  SDK 7.26.0 turns `with_link_events` on by default: a link or an unlink
 *  no longer arrives as the parent's EV_TREEDB_NODE_UPDATED, but as the
 *  relationship, which carries no node. The parent's row (its hook column)
 *  must still move: the view reads the parent again.
 */
describe("a link told as EV_TREEDB_NODE_LINKED / UNLINKED", () => {

    for(const event of ["EV_TREEDB_NODE_LINKED", "EV_TREEDB_NODE_UNLINKED"]) {
        test(`${event} re-reads the parent and updates its row`, () => {
            const {shell, topics, forms} = build(`tl_${event}`);
            yui_shell_set_connection_state(shell, true);
            forms.roles.rows.add("admin");

            gobj_send_event(topics, event, {
                treedb_name: "treedb_test",
                hook_name: "users",
                parent_topic_name: "roles",
                parent_id: "admin",
                child_topic_name: "users",
                child_id: "alice"
            }, remote);

            const request = commands.find((c) => c.command === "node");
            expect(request.kw.topic_name).toBe("roles");
            expect(request.kw.node_id).toBe("admin");
            expect(request.kw.options).toEqual({list_dict: true, hook_size: true});

            gobj_send_event(topics, "EV_MT_COMMAND_ANSWER",
                answer_ok(request, {id: "admin", users: [{size: 1}]}), remote);
            expect(updated).toEqual([
                {topic: "roles", rows: [{id: "admin", users: [{size: 1}]}]}
            ]);
            expect(errors()).toEqual([]);
        });
    }

    test("a link of another treedb reads nothing", () => {
        const {shell, topics} = build("tl_other");
        yui_shell_set_connection_state(shell, true);
        gobj_send_event(topics, "EV_TREEDB_NODE_LINKED", {
            treedb_name: "treedb_other",
            hook_name: "users",
            parent_topic_name: "roles",
            parent_id: "admin",
            child_topic_name: "users",
            child_id: "alice"
        }, remote);
        expect(commands.filter((c) => c.command === "node")).toEqual([]);
        expect(errors()).toEqual([]);
    });

    /*
     *  Each read of a parent is the parent with every child. A burst of
     *  links to one parent (a bulk link, an import) must not cost one read
     *  per link per open view: one read in flight per parent, and one more
     *  when links came while it was out.
     */
    function link(topics, parent_id, child_id)
    {
        gobj_send_event(topics, "EV_TREEDB_NODE_LINKED", {
            treedb_name: "treedb_test",
            hook_name: "users",
            parent_topic_name: "roles",
            parent_id: parent_id,
            child_topic_name: "users",
            child_id: child_id
        }, remote);
    }

    function node_reads()
    {
        return commands.filter((c) => c.command === "node");
    }

    test("a burst of links to one loaded parent: at most two reads", () => {
        const {shell, topics, forms} = build("tl_burst");
        yui_shell_set_connection_state(shell, true);
        forms.roles.rows.add("admin");

        for(let i = 0; i < 50; i++) {
            link(topics, "admin", `user${i}`);
        }
        expect(node_reads().length).toBe(1);

        /*  The first answer: links came while it was out, one more read.  */
        gobj_send_event(topics, "EV_MT_COMMAND_ANSWER",
            answer_ok(node_reads()[0], {id: "admin"}), remote);
        expect(node_reads().length).toBe(2);

        /*  The second: nothing came meanwhile, the burst is over.  */
        gobj_send_event(topics, "EV_MT_COMMAND_ANSWER",
            answer_ok(node_reads()[1], {id: "admin"}), remote);
        expect(node_reads().length).toBe(2);
        expect(updated.length).toBe(2);

        /*  A link after the burst reads again.  */
        link(topics, "admin", "late");
        expect(node_reads().length).toBe(3);
        expect(errors()).toEqual([]);
    });

    test("a link to a parent not loaded reads nothing", () => {
        const {shell, topics, forms} = build("tl_unloaded");
        yui_shell_set_connection_state(shell, true);
        forms.roles.rows.add("other");

        link(topics, "admin", "alice");
        expect(node_reads()).toEqual([]);
        expect(errors()).toEqual([]);
    });

    test("a link to a parent of a topic with no table reads nothing", () => {
        const {shell, topics} = build("tl_notable");
        yui_shell_set_connection_state(shell, true);
        gobj_send_event(topics, "EV_TREEDB_NODE_LINKED", {
            treedb_name: "treedb_test",
            hook_name: "items",
            parent_topic_name: "groups",
            parent_id: "g1",
            child_topic_name: "items",
            child_id: "i1"
        }, remote);
        expect(node_reads()).toEqual([]);
        expect(errors()).toEqual([]);
    });

    test("a drop abandons the read in flight: the next link reads again", () => {
        const {shell, topics, forms} = build("tl_drop");
        yui_shell_set_connection_state(shell, true);
        forms.roles.rows.add("admin");
        link(topics, "admin", "alice");
        link(topics, "admin", "bob");
        expect(node_reads().length).toBe(1);

        gobj_change_state(remote, "ST_DISCONNECTED");
        gobj_send_event(topics, "EV_TRANSPORT_STATE", {connected: false}, topics);
        /*  The adapter settles the read it had in flight: no second read
         *  out of session, no modal.  */
        gobj_send_event(topics, "EV_MT_COMMAND_ANSWER", {
            result: -1, comment: "the session closed", data: null, __md_iev__: {
                command_stack: [{command: "node", kw: node_reads()[0].kw.__md_command__}]
            }
        }, remote);
        expect(node_reads().length).toBe(1);

        gobj_change_state(remote, "ST_SESSION");
        gobj_send_event(topics, "EV_TRANSPORT_STATE", {connected: true}, topics);
        link(topics, "admin", "carol");
        expect(node_reads().length).toBe(2);
        expect(errors()).toEqual([]);
        expect(shown).toEqual([]);
    });

    function failed_read(request, comment)
    {
        return {result: -1, comment: comment, data: null, __md_iev__: {
            command_stack: [{command: "node", kw: request.kw.__md_command__}]
        }};
    }

    function warnings()
    {
        return logged.filter((l) => l.level === "warning").map((l) => l.msg);
    }

    /*
     *  A force-delete of a loaded parent publishes UNLINKED per child, and
     *  the re-read reaches the backend after the delete: "Node not found".
     *  A refresh nobody asked for: a warning, never the app-wide modal.
     */
    test("a re-read that fails while connected: a warning, no modal, settled", () => {
        const {shell, topics, forms} = build("tl_fail");
        yui_shell_set_connection_state(shell, true);
        forms.roles.rows.add("admin");
        link(topics, "admin", "alice");
        link(topics, "admin", "bob");   /*  dirty  */
        expect(node_reads().length).toBe(1);

        /*  The row is gone meanwhile: the dirty entry asks nothing more.  */
        forms.roles.rows.delete("admin");
        gobj_send_event(topics, "EV_MT_COMMAND_ANSWER",
            failed_read(node_reads()[0], "Node not found"), remote);
        expect(shown).toEqual([]);
        expect(errors()).toEqual([]);
        expect(warnings().some((m) => m.includes("re-read of the linked parent") &&
            m.includes("Node not found"))).toBe(true);
        expect(node_reads().length).toBe(1);
        expect(updated).toEqual([]);

        /*  Settled: the next link of a loaded parent reads again.  */
        forms.roles.rows.add("admin");
        link(topics, "admin", "carol");
        expect(node_reads().length).toBe(2);
    });

    /*
     *  A read cut by a drop answers -1 LATE, after the reconnect and after
     *  a new read of the same parent went out: it is not the new read's
     *  answer, and settles nothing of it.
     */
    test("a late failure of a read cut by a drop does not settle the new read", () => {
        const {shell, topics, forms} = build("tl_late");
        yui_shell_set_connection_state(shell, true);
        forms.roles.rows.add("admin");
        link(topics, "admin", "alice");
        const first = node_reads()[0];

        gobj_change_state(remote, "ST_DISCONNECTED");
        gobj_send_event(topics, "EV_TRANSPORT_STATE", {connected: false}, topics);
        gobj_change_state(remote, "ST_SESSION");
        gobj_send_event(topics, "EV_TRANSPORT_STATE", {connected: true}, topics);

        link(topics, "admin", "bob");
        expect(node_reads().length).toBe(2);
        const second = node_reads()[1];

        gobj_send_event(topics, "EV_MT_COMMAND_ANSWER",
            failed_read(first, "the session closed"), remote);
        expect(shown).toEqual([]);
        expect(errors()).toEqual([]);

        /*  The second read is still the one in flight: a link only marks it.  */
        link(topics, "admin", "carol");
        expect(node_reads().length).toBe(2);

        gobj_send_event(topics, "EV_MT_COMMAND_ANSWER",
            answer_ok(second, {id: "admin"}), remote);
        expect(updated).toEqual([{topic: "roles", rows: [{id: "admin"}]}]);
        expect(node_reads().length).toBe(3);    /*  dirty: one more  */
    });

    /*
     *  A whole read of the topic brings every row as it is now: a re-read
     *  still out is moot, its late answer is not taken (older data), and
     *  the parent is free to be read on the next link -- which is also
     *  what releases an entry whose answer never comes.
     */
    test("a whole read of the topic settles its re-reads still out", () => {
        const {shell, topics, forms} = build("tl_whole");
        yui_shell_set_connection_state(shell, true);
        forms.roles.rows.add("admin");
        link(topics, "admin", "alice");
        const lost = node_reads()[0];

        gobj_send_event(topics, "EV_MT_COMMAND_ANSWER",
            nodes_answer_of("roles", [{id: "admin"}]), remote);

        link(topics, "admin", "bob");
        expect(node_reads().length).toBe(2);

        gobj_send_event(topics, "EV_MT_COMMAND_ANSWER",
            answer_ok(lost, {id: "admin", stale: true}), remote);
        expect(updated).toEqual([]);
        expect(errors()).toEqual([]);
        expect(shown).toEqual([]);
    });
});

/*
 *  The topics are shown in ALPHABETICAL order, whatever order the
 *  backend's `descs` comes in: the backend's order is not the same from
 *  one load to the next. The view loads its topics in the order it shows
 *  them, so the `nodes` requests tell that order.
 */
describe("the topics in alphabetical order", () => {

    function load_descs(name, system)
    {
        const host = gobj_create(`${name}_host`, "C_TEST_VIEW_HOST", {}, yuno);
        const topics = gobj_create_service(`${name}_topics`, "C_YUI_TREEDB_TOPICS", {
            treedb_name: "treedb_test",
            gobj_remote_yuno: remote,
            system: system
        }, host);
        gobj_start(topics);
        commands.length = 0;
        const descs = {};
        for(const topic of ["users", "__snaps__", "places", "__icons__",
                            "controllers", "__assets__", "device_types"]) {
            descs[topic] = {topic_name: topic, cols: {}};
        }
        gobj_send_event(topics, "EV_MT_COMMAND_ANSWER", {
            result: 0, comment: "", data: descs, __md_iev__: {
                command_stack: [{command: "descs", kw: {}}]
            }
        }, remote);
        return commands.filter((c) => c.command === "nodes")
            .map((c) => c.kw.topic_name);
    }

    test("every topic, the system ones first, when system is true", () => {
        build("to0");
        expect(load_descs("to1", true)).toEqual([
            "__assets__", "__icons__", "__snaps__",
            "controllers", "device_types", "places", "users"
        ]);
    });

    test("the user topics and __icons__, when system is false", () => {
        expect(load_descs("to2", false)).toEqual([
            "__icons__", "controllers", "device_types", "places", "users"
        ]);
    });
});

/*
 *  The view is a NAMED SERVICE with its answer and the node events
 *  public: that is how its transport delivers them. So a frame that a
 *  peer addresses to the name reaches it by another transport too -- a
 *  node behind a control center writes the name its answer goes to, and
 *  an app with two backends has two transports. Up to 7.32.17 the view
 *  took it from any of them: one node's schema or records painted in the
 *  view of another. What the backend says is taken from the view's own
 *  transport only.
 */
describe("what the backend says comes from the view's transport only", () => {

    function other_transport(name)
    {
        const other = gobj_create_service(`${name}_other`, "C_TEST_REMOTE", {}, yuno);
        gobj_change_state(other, "ST_SESSION");
        return other;
    }

    function drops()
    {
        return logged.filter((l) => l.level === "warning" &&
            l.msg.includes("which is not the transport of this view"));
    }

    test("a `nodes` answer of another transport fills no table; the view's own does", () => {
        const {shell, topics} = build("tt1");
        yui_shell_set_connection_state(shell, true);
        const other = other_transport("tt1");

        gobj_send_event(topics, "EV_MT_COMMAND_ANSWER",
            nodes_answer_of("users", [{id: "forged"}]), other);
        expect(loaded).toEqual([]);
        expect(drops().length).toBe(1);
        expect(drops()[0].msg).toContain("EV_MT_COMMAND_ANSWER from 'C_TEST_REMOTE^tt1_other'");

        gobj_send_event(topics, "EV_MT_COMMAND_ANSWER",
            nodes_answer_of("users", [{id: "x"}]), remote);
        expect(loaded).toEqual([{topic: "users", rows: [{id: "x"}]}]);
        expect(errors()).toEqual([]);
    });

    test("a `descs` answer of another transport rewrites no schema", () => {
        const {topics} = build("tt2");
        const other = other_transport("tt2");
        const before = gobj_read_attr(topics, "descs");
        gobj_send_event(topics, "EV_MT_COMMAND_ANSWER", {
            result: 0, comment: "", data: {forged: {topic_name: "forged", cols: {}}},
            __md_iev__: {command_stack: [{command: "descs", kw: {}}]}
        }, other);
        expect(gobj_read_attr(topics, "descs")).toEqual(before);
        expect(commands.filter((c) => c.command === "nodes")).toEqual([]);
    });

    test("the node events of another transport change no row", () => {
        const {shell, topics, forms} = build("tt3");
        yui_shell_set_connection_state(shell, true);
        forms.roles.rows.add("admin");
        const other = other_transport("tt3");

        gobj_send_event(topics, "EV_TREEDB_NODE_UPDATED", {
            treedb_name: "treedb_test", topic_name: "users", node: {id: "x", name: "forged"}
        }, other);
        for(const event of ["EV_TREEDB_NODE_LINKED", "EV_TREEDB_NODE_UNLINKED"]) {
            gobj_send_event(topics, event, {
                treedb_name: "treedb_test", hook_name: "users",
                parent_topic_name: "roles", parent_id: "admin",
                child_topic_name: "users", child_id: "alice"
            }, other);
        }
        expect(updated).toEqual([]);
        expect(commands.filter((c) => c.command === "node")).toEqual([]);

        gobj_send_event(topics, "EV_TREEDB_NODE_UPDATED", {
            treedb_name: "treedb_test", topic_name: "users", node: {id: "x", name: "stored"}
        }, remote);
        expect(updated).toEqual([{topic: "users", rows: [{id: "x", name: "stored"}]}]);
        expect(errors()).toEqual([]);
    });

    test("a burst of them is one warning, and the next one says the count", () => {
        const {topics} = build("tt4");
        const other = other_transport("tt4");
        for(let i = 0; i < 20; i++) {
            gobj_send_event(topics, "EV_TREEDB_NODE_DELETED", {
                treedb_name: "treedb_test", topic_name: "users", node: {id: `n${i}`}
            }, other);
        }
        expect(drops().length).toBe(1);
        expect(drops()[0].msg).toContain("(1 since the last warning)");

        /*  A minute later: the 19 kept quiet, and this one.  */
        const now = performance.now();
        const clock = vi.spyOn(performance, "now").mockReturnValue(now + 61 * 1000);
        try {
            gobj_send_event(topics, "EV_TREEDB_NODE_DELETED", {
                treedb_name: "treedb_test", topic_name: "users", node: {id: "late"}
            }, other);
        } finally {
            clock.mockRestore();
        }
        expect(drops().length).toBe(2);
        expect(drops()[1].msg).toContain("(20 since the last warning)");
    });
});

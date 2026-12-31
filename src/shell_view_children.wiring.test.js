/***********************************************************************
 *          shell_view_children.wiring.test.js
 *
 *      A view goes away with what it left open. The view hosts a window
 *      that runs, and the window hosts its content, that runs too: the
 *      view does not stop them (a view that opens a window with
 *      yui_window_open() does not keep it). C_YUI_SHELL and C_YUI_NODE
 *      stop the tree of the view before they destroy it, so no gobj is
 *      destroyed while it runs, and each one is stopped once.
 *
 *      Driven through the real C_YUI_SHELL on a document double.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect, beforeAll, beforeEach, afterEach} from "vitest";
import {install_dom_double, FakeElement} from "../test/dom_double.js";

install_dom_double();

Object.defineProperty(FakeElement.prototype, "isConnected", {
    configurable: true,
    get() {
        let n = this;
        while(n) {
            if(n === document.documentElement) {
                return true;
            }
            n = n.parentNode;
        }
        return false;
    }
});

const {
    SDATA, SDATA_END, data_type_t, gclass_create, gobj_write_attr,
    gobj_start_up, gobj_create_yuno, gobj_create, gobj_create_pure_child,
    gobj_start, gobj_stop, gobj_destroy, gobj_is_running, gobj_name, gobj_send_event,
    set_log_callback,
} = await import("@yuneta/gobj-js");
const {register_c_yui_shell, yui_shell_navigate, yui_shell_set_submenu} =
    await import("./c_yui_shell.js");
const {register_c_yui_node} = await import("./c_yui_node.js");
const {register_c_yui_nav} = await import("./c_yui_nav.js");

const logged = [];
const stopped = [];     /*  the names, in the order of their mt_stop  */
const destroyed = [];   /*  the same for mt_destroy  */
const views = {};       /*  name -> the last view made with it  */
let shell = null;
let yuno = null;
let seq = 0;

beforeAll(async () => {
    const i18next = (await import("i18next")).default;
    await i18next.init({lng: "en", resources: {}});
    gobj_start_up(null, null, null, null, null, null, null);
    set_log_callback((level, msg) => {
        logged.push({level: String(level), msg: String(msg)});
    });
    gclass_create("C_TEST_CHILDREN_HOST", [], [["ST_IDLE", []]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);

    const life = {
        mt_stop: (gobj) => {
            stopped.push(gobj_name(gobj));
        },
        mt_destroy: (gobj) => {
            destroyed.push(gobj_name(gobj));
        }
    };
    gclass_create("C_TEST_OPEN_WINDOW", [], [["ST_IDLE", []]], life, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    gclass_create(
        "C_TEST_OPENER_VIEW", [], [["ST_IDLE", []]],
        Object.assign({
            mt_create: (gobj) => {
                gobj_write_attr(gobj, "$container", document.createElement("div"));
                views[gobj_name(gobj)] = gobj;
            }
        }, life),
        0,
        [
            SDATA(data_type_t.DTP_POINTER, "$container", 0, null, "view root"),
            SDATA_END()
        ],
        {}, 0, 0, 0, 0
    );

    register_c_yui_shell();
    register_c_yui_nav();
    register_c_yui_node();
    yuno = gobj_create_yuno("view_children_yuno", "C_TEST_CHILDREN_HOST", {});
    gobj_start(yuno);
});

beforeEach(() => {
    logged.length = 0;
    stopped.length = 0;
    destroyed.length = 0;
    for(const name of Object.keys(views)) {
        delete views[name];
    }
    shell = gobj_create(`children_shell_${++seq}`, "C_YUI_SHELL",
        {config: config(), use_hash: false}, yuno);
    gobj_start(shell);
});

afterEach(() => {
    end_shell();
});

function end_shell()
{
    if(shell) {
        gobj_stop(shell);
        gobj_destroy(shell);
        shell = null;
    }
}

function target(lifecycle, name)
{
    return {stage: "main", gclass: "C_TEST_OPENER_VIEW", kw: {}, lifecycle: lifecycle, name: name};
}

function config()
{
    return {
        shell: {
            zones: {
                left:      {host: "menu.primary"},
                "top-sub": {host: "menu.secondary"},
                center:    {host: "stage.main"}
            },
            stages: {main: {zone: "center", default_route: "/plain"}}
        },
        menu: {
            primary: {
                render: {left: {layout: "vertical", icon_pos: "left"}},
                items: [
                    {id: "plain", name: "plain", route: "/plain",
                        target: target("keep_alive", "plain_view")},
                    {id: "kept", name: "kept", route: "/kept",
                        target: target("keep_alive", "kept_view")},
                    {id: "gone", name: "gone", route: "/gone",
                        target: target("lazy_destroy", "gone_view")},
                    {id: "devices", name: "devices", route: "/devices",
                        submenu: {render: {"top-sub": "tabs"}, items: [
                            {id: "first", name: "first", route: "/devices/first",
                                target: target("keep_alive", "first_view")}
                        ]}},
                    {id: "tree", name: "tree", route: "/tree",
                        target: {
                            stage: "main", gclass: "C_YUI_NODE", lifecycle: "keep_alive",
                            name: "the_tree",
                            kw: {
                                node_id: "tree", base_route: "/tree",
                                children: [
                                    {id: "acc", label: "acc",
                                        content: {gclass: "C_TEST_OPENER_VIEW", kw: {}}}
                                ]
                            }
                        }}
                ]
            }
        }
    };
}

/*  What yui_window_open() leaves: a window that runs, child of the view,
 *  with its content running inside.  */
function open_window(view)
{
    const win = gobj_create_pure_child("the_window", "C_TEST_OPEN_WINDOW", {}, view);
    gobj_start(win);
    const content = gobj_create_pure_child("the_content", "C_TEST_OPEN_WINDOW", {}, win);
    gobj_start(content);
    expect(gobj_is_running(win) && gobj_is_running(content)).toBe(true);
}

function problems()
{
    return logged.filter((l) => l.level === "error" || l.level === "warning").map((l) => l.msg);
}

function expect_gone_in_order(view_name)
{
    const names = [view_name, "the_window", "the_content"];
    expect(problems()).toEqual([]);
    expect(stopped.filter((n) => names.includes(n))).toEqual(names);
    expect(destroyed.filter((n) => names.includes(n)).sort()).toEqual([...names].sort());
}

describe("a view that goes away with a window open", () => {
    test("the shell stops (a logout)", () => {
        yui_shell_navigate(shell, "/kept");
        open_window(views.kept_view);
        end_shell();
        expect_gone_in_order("kept_view");
    });

    test("a lazy_destroy view is left", () => {
        yui_shell_navigate(shell, "/gone");
        open_window(views.gone_view);
        yui_shell_navigate(shell, "/plain");
        expect_gone_in_order("gone_view");
    });

    test("the route of a view is taken out of the submenu", () => {
        yui_shell_set_submenu(shell, "devices", [
            {id: "node_a", name: "node_a", route: "/devices/node_a",
                target: target("keep_alive", "node_a_view")}
        ]);
        yui_shell_navigate(shell, "/devices/node_a");
        open_window(views.node_a_view);
        yui_shell_navigate(shell, "/plain");
        yui_shell_set_submenu(shell, "devices", []);
        expect_gone_in_order("node_a_view");
    });

    test("a node of a C_YUI_NODE tree gets another content", () => {
        const acc = open_tree_node();
        gobj_send_event(acc, "EV_SET_CONTENT",
            {content: {gclass: "C_TEST_OPENER_VIEW", kw: {}}}, acc);
        expect_gone_in_order("__content__");
    });

    test("a node of a C_YUI_NODE tree is removed", () => {
        const acc = open_tree_node();
        yui_shell_navigate(shell, "/plain");
        const tree = acc.parent;
        gobj_send_event(tree, "EV_REMOVE_NODE", {node_id: "acc"}, tree);
        expect_gone_in_order("__content__");
    });
});

function open_tree_node()
{
    yui_shell_navigate(shell, "/tree/acc");
    const content = views["__content__"];
    open_window(content);
    return content.parent;
}

/***********************************************************************
 *          node_default_child.wiring.test.js
 *
 *      A branch of a C_YUI_NODE tree whose index is not a landing (no
 *      content, four children) declares `default_child`. A route that
 *      enters the branch and ends there opens that child, with a
 *      REPLACE of the url: Back does not return to an index nobody saw.
 *      Where the parent remembers the operator left the branch
 *      (`remember_position`) wins. A route from inside the branch (its
 *      backbar, its crumb) goes up to its index. Without the option
 *      nothing changes: the index of cards. A `default_child` that
 *      names no child is refused, loudly.
 *
 *      A route the reader comes BACK to is not entering: Back, Forward
 *      and a reload (F5) land on an entry of the session history, which
 *      holds a place the reader saw, and the node shows it as it is.
 *
 *      Driven through the real C_YUI_SHELL (with the hash), C_YUI_NODE
 *      and C_YUI_NAV on a document double, with a model of the session
 *      history and of the Navigation API: an assignment to location.hash
 *      pushes an entry, says so (`currententrychange` of type "push",
 *      then popstate) and queues a hashchange, as a click on a link
 *      does; a replaceState rewrites the current entry; a Back or a
 *      Forward moves the index and says `currententrychange` of type
 *      "traverse" before its popstate, as Chromium and Firefox do.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect, beforeAll, beforeEach, afterEach} from "vitest";
import {install_dom_double} from "../test/dom_double.js";

install_dom_double();

const {
    SDATA, SDATA_END, data_type_t, gclass_create, gobj_write_attr, gobj_read_attr,
    gobj_read_bool_attr, gobj_start_up, gobj_create_yuno, gobj_create,
    gobj_start, gobj_stop, gobj_destroy, gobj_is_running, gobj_publish_event,
    gobj_send_event, gobj_subscribe_event, gobj_current_state, set_log_callback,
} = await import("@yuneta/gobj-js");
const {register_c_yui_shell} = await import("./c_yui_shell.js");
const {register_c_yui_node} = await import("./c_yui_node.js");
const {register_c_yui_nav} = await import("./c_yui_nav.js");

const logged = [];
const alive = [];
const routes = [];
const actions = [];         /*  the hash each action route fired on  */
let yuno = null;
let seq = 0;

/*  The session history: its entries (hashes), the key of each, and
 *  the current one. `load` is how the document was loaded
 *  (performance's navigation type) and `activation` the key of the
 *  entry it was loaded on.  */
const session = {entries: [], keys: [], index: 0, hash: "", key_seq: 0,
                 nav_listeners: [], load: "navigate", activation: ""};

function new_key()
{
    session.key_seq++;
    return `k${session.key_seq}`;
}

function say_entry_change(type, from)
{
    for(const l of session.nav_listeners.slice()) {
        if(l.type === "currententrychange") {
            l.fn({type: "currententrychange", navigationType: type, from: from});
        }
    }
}

function fire_popstate()
{
    const ev = new Event("popstate");
    ev.state = null;
    window.dispatchEvent(ev);
}

function install_history(load, hash)
{
    session.hash = hash || "";
    session.entries = [session.hash];
    session.keys = [new_key()];
    session.index = 0;
    session.nav_listeners = [];
    session.load = load || "navigate";
    session.activation = session.keys[0];
    Object.defineProperty(window.location, "hash", {
        configurable: true,
        get() {
            return session.hash;
        },
        set(v) {
            let h = String(v || "");
            if(h && h.charAt(0) !== "#") {
                h = "#" + h;
            }
            if(h === session.hash) {
                return;
            }
            const from = {key: session.keys[session.index], index: session.index};
            session.hash = h;
            session.entries.splice(session.index + 1);
            session.keys.splice(session.index + 1);
            session.entries.push(h);
            session.keys.push(new_key());
            session.index++;
            say_entry_change("push", from);
            fire_popstate();
            setTimeout(() => {
                window.dispatchEvent(new Event("hashchange"));
            }, 0);
        }
    });
    window.history.replaceState = (state, title, url) => {
        if(typeof url === "string" && url.includes("#")) {
            session.hash = url.slice(url.indexOf("#"));
        }
        session.entries[session.index] = session.hash;
    };
    /*  A push by code: a new entry, said by the Navigation API, and
     *  no popstate nor hashchange.  */
    window.history.pushState = (state, title, url) => {
        const from = {key: session.keys[session.index], index: session.index};
        if(typeof url === "string" && url.includes("#")) {
            session.hash = url.slice(url.indexOf("#"));
        }
        session.entries.splice(session.index + 1);
        session.keys.splice(session.index + 1);
        session.entries.push(session.hash);
        session.keys.push(new_key());
        session.index++;
        say_entry_change("push", from);
    };
    window.navigation = {
        get currentEntry() {
            return {key: session.keys[session.index], index: session.index};
        },
        get activation() {
            return {entry: {key: session.activation}, navigationType: session.load};
        },
        addEventListener(type, fn) {
            session.nav_listeners.push({type, fn});
        },
        removeEventListener(type, fn) {
            session.nav_listeners = session.nav_listeners.filter(
                (l) => !(l.type === type && l.fn === fn));
        }
    };
    window.performance = {
        getEntriesByType(type) {
            return (type === "navigation")? [{type: session.load}] : [];
        }
    };
}

/*  The reader's Back (-1) or Forward (+1): the browser moves the index,
 *  says the traversal, fires popstate and queues the hashchange.  */
async function traverse(delta)
{
    const to = session.index + delta;
    const from = {key: session.keys[session.index], index: session.index};
    const left = session.hash;
    session.index = to;
    session.hash = session.entries[to];
    say_entry_change("traverse", from);
    if(session.hash !== left) {
        setTimeout(() => {
            window.dispatchEvent(new Event("hashchange"));
        }, 0);
    }
    fire_popstate();
    await settle();
}

function next_task()
{
    return new Promise((resolve) => setTimeout(resolve, 0));
}

async function settle()
{
    for(let i = 0; i < 6; i++) {
        await next_task();
    }
}

beforeAll(async () => {
    const i18next = (await import("i18next")).default;
    await i18next.init({lng: "en", resources: {}});
    gobj_start_up(null, null, null, null, null, null, null);
    set_log_callback((level, msg) => {
        logged.push({level: String(level), msg: String(msg)});
    });
    gclass_create("C_TEST_DC_HOST", [], [["ST_IDLE", []]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    /*  What the shell says of each route it shows.  */
    gclass_create(
        "C_TEST_DC_ROUTES",
        [["EV_ROUTE_CHANGED", 0], ["EV_DC_ACTION", 0]],
        [["ST_IDLE", [
            ["EV_ROUTE_CHANGED", (gobj, event, kw) => {
                routes.push({route: kw.route, from_history: kw.from_history});
                return 0;
            }, null],
            /*  The event of an action route.  */
            ["EV_DC_ACTION", () => {
                actions.push(window.location.hash);
                return 0;
            }, null]
        ]]],
        {}, 0, [SDATA_END()], {}, 0, 0, 0, 0
    );
    gclass_create(
        "C_TEST_DC_VIEW", [], [["ST_IDLE", []]], {
            mt_create: (gobj) => {
                gobj_write_attr(gobj, "$container", document.createElement("div"));
            }
        }, 0, [
            SDATA(data_type_t.DTP_POINTER, "$container", 0, null, "view root"),
            SDATA_END()
        ], {}, 0, 0, 0, 0
    );
    register_c_yui_shell();
    register_c_yui_nav();
    register_c_yui_node();
    yuno = gobj_create_yuno("node_default_child_yuno", "C_TEST_DC_HOST", {});
    gobj_start(yuno);
});

beforeEach(() => {
    logged.length = 0;
    routes.length = 0;
    actions.length = 0;
    install_history();
});

afterEach(async () => {
    await settle();
    for(const gobj of alive.splice(0)) {
        if(gobj_is_running(gobj)) {
            gobj_stop(gobj);
        }
        gobj_destroy(gobj);
    }
    delete window.navigation;
    delete window.performance;
});

const page = (id) => ({id: id, label: id, content: {gclass: "C_TEST_DC_VIEW", kw: {}}});

/*  The shape of the request: /versions remembers positions, and its
 *  child `sdk` has four children and no content of its own.  */
function versions_kw(opts)
{
    /*  `repos` holds pages of its own: a position two levels under `sdk`.  */
    const repos = {id: "repos", label: "repos", children: [page("x"), page("y")]};
    const sdk = {
        id: "sdk", label: "sdk",
        projection: {index: {layout: "cards"}, chrome: {layout: "tabs"}},
        children: [page("published"), page("github"), page("this-node"), page("source-nodes"), repos]
    };
    if(opts.default_child !== undefined) {
        sdk.default_child = opts.default_child;
    }
    const kw = {
        node_id: "versions", base_route: "/versions",
        projection: {index: {layout: "cards"}, chrome: {layout: "tabs"}},
        children: [page("builds"), sdk]
    };
    if(opts.remember_position) {
        kw.remember_position = true;
    }
    if(opts.root_default_child !== undefined) {
        kw.default_child = opts.root_default_child;
    }
    return kw;
}

/*  The routes that redirect: a submenu parent (to its default child,
 *  a root with a default_child of its own), and the three kinds of
 *  action route that move to a resting route.  */
function redirect_items()
{
    const action = (redirect) => ({kind: "action", event: "EV_DC_ACTION", redirect: redirect});
    return [
        {id: "sys", name: "sys", route: "/sys", submenu: {default: "/sys/tree", items: [
            {id: "tree", name: "tree", route: "/sys/tree",
                target: {stage: "main", gclass: "C_YUI_NODE", lifecycle: "keep_alive", kw: {
                    node_id: "tree", base_route: "/sys/tree", default_child: "one",
                    projection: {index: {layout: "cards"}, chrome: {layout: "tabs"}},
                    children: [page("one"), page("two")]
                }}}
        ]}},
        {id: "map", name: "map", route: "/map", target: action("stay")},
        {id: "act-back", name: "act-back", route: "/act-back", target: action("back")},
        {id: "act-go", name: "act-go", route: "/act-go", target: action("/versions/sdk")}
    ];
}

function new_shell(opts)
{
    const recorder = gobj_create(`dc_routes_${++seq}`, "C_TEST_DC_ROUTES", {}, yuno);
    alive.push(recorder);
    let items = [
        {id: "home", name: "home", route: "/home",
            target: {stage: "main", gclass: "C_TEST_DC_VIEW", kw: {}}},
        {id: "versions", name: "versions", route: "/versions",
            target: {stage: "main", gclass: "C_YUI_NODE",
                lifecycle: "keep_alive", kw: versions_kw(opts)}}
    ];
    if(opts.with_redirects) {
        items = items.concat(redirect_items());
    }
    const shell = gobj_create(`dc_shell_${++seq}`, "C_YUI_SHELL", {
        config: {
            shell: {
                zones: {center: {host: "stage.main"}},
                stages: {main: {zone: "center", default_route: opts.default_route || "/home"}}
            },
            menu: {primary: {items: items}}
        },
        use_hash: true
    }, yuno);
    gobj_subscribe_event(shell, "EV_ROUTE_CHANGED", {}, recorder);
    gobj_subscribe_event(shell, "EV_DC_ACTION", {}, recorder);
    gobj_start(shell);
    alive.unshift(shell);
    return shell;
}

/*  A link clicked: the browser pushes the hash, the shell mounts on
 *  the hashchange, and whatever the node posts runs after it.  */
async function go(route)
{
    window.location.hash = "#" + route;
    await settle();
}

function tree_of(shell)
{
    return shell.priv.stages.main.items["/versions"];
}

function child_of(node, id)
{
    return node.priv.children.find((c) => gobj_read_attr(c, "node_id") === id) || null;
}

/*  What the operator sees of `sdk`, and where the url is.  */
function where(shell)
{
    const sdk = child_of(tree_of(shell), "sdk");
    const $body = sdk.priv.$body;
    return {
        route:   gobj_read_attr(shell, "current_route"),
        state:   gobj_current_state(sdk),
        showing: sdk.priv.active_child ? gobj_read_attr(sdk.priv.active_child, "node_id") : "",
        cards:   !!$body.querySelector(".NODE_INDEX")
    };
}

function problems()
{
    return logged.filter((l) => l.level === "error" || l.level === "warning").map((l) => l.msg);
}

describe("C_YUI_NODE default_child", () => {

    test("a route that enters the node opens its default child, replacing the url", async () => {
        const shell = new_shell({default_child: "published", remember_position: true});
        await settle();
        expect(session.entries).toEqual(["#/home"]);

        window.location.hash = "#/versions/sdk";
        await next_task();      // the hashchange: the shell mounts the route
        /*  The node posted the opening: nothing is painted meanwhile,
         *  not the index for one turn.  */
        expect(where(shell)).toEqual({
            route: "/versions/sdk", state: "ST_SELF", showing: "", cards: false
        });
        await settle();

        expect(where(shell)).toEqual({
            route: "/versions/sdk/published", state: "ST_CHILD", showing: "published", cards: false
        });
        /*  The bare route's entry was replaced: Back goes to /home.  */
        expect(session.entries).toEqual(["#/home", "#/versions/sdk/published"]);
        expect(problems()).toEqual([]);
    });

    test("where the parent remembers the operator left the node wins", async () => {
        const shell = new_shell({default_child: "published", remember_position: true});
        await go("/versions/sdk/github");
        await go("/versions/builds");

        /*  The tab of `sdk` points where the operator left it.  */
        const tree = tree_of(shell);
        const tabs = tree.priv.navs.find((n) => gobj_read_attr(n, "layout") === "tabs");
        const item = gobj_read_attr(tabs, "menu_items").find((it) => it.id === "sdk");
        expect(item.route).toBe("/versions/sdk/github");
        gobj_publish_event(tabs, "EV_NAV_CLICKED", {route: item.route, item_id: "sdk"});
        await settle();
        expect(where(shell).showing).toBe("github");

        /*  And a bare route to the node, from outside it, goes there too.  */
        await go("/versions/builds");
        await go("/versions/sdk");
        expect(where(shell)).toEqual({
            route: "/versions/sdk/github", state: "ST_CHILD", showing: "github", cards: false
        });
        expect(session.entries[session.index]).toBe("#/versions/sdk/github");
        expect(session.entries).not.toContain("#/versions/sdk");
        expect(problems()).toEqual([]);
    });

    test("a remembered position two levels down is opened whole", async () => {
        const shell = new_shell({default_child: "published", remember_position: true});
        await go("/versions/sdk/repos/y");
        await go("/versions/builds");

        /*  A link from outside the node to its bare route.  */
        await go("/versions/sdk");
        expect(where(shell)).toEqual({
            route: "/versions/sdk/repos/y", state: "ST_CHILD", showing: "repos", cards: false
        });
        const repos = child_of(child_of(tree_of(shell), "sdk"), "repos");
        expect(gobj_read_attr(repos.priv.active_child, "node_id")).toBe("y");
        expect(session.entries[session.index]).toBe("#/versions/sdk/repos/y");
        expect(session.entries).not.toContain("#/versions/sdk");
        expect(problems()).toEqual([]);
    });

    test("a remembered child that is gone gives way to the declared one", async () => {
        const shell = new_shell({default_child: "published", remember_position: true});
        await go("/versions/sdk/repos/y");
        await go("/versions/builds");
        const sdk = child_of(tree_of(shell), "sdk");
        gobj_send_event(sdk, "EV_REMOVE_NODE", {node_id: "repos"}, sdk);

        await go("/versions/sdk");
        expect(where(shell)).toEqual({
            route: "/versions/sdk/published", state: "ST_CHILD", showing: "published", cards: false
        });
        expect(problems()).toEqual([]);
    });

    test("a declared child that is gone is an error that names it", async () => {
        const shell = new_shell({default_child: "published"});
        await go("/versions/builds");
        const sdk = child_of(tree_of(shell), "sdk");
        gobj_send_event(sdk, "EV_REMOVE_NODE", {node_id: "published"}, sdk);

        await go("/versions/sdk");
        expect(where(shell)).toEqual({
            route: "/versions/sdk", state: "ST_SELF", showing: "", cards: true
        });
        expect(problems()).toEqual([
            "C_YUI_NODE '/versions/sdk': default_child 'published' names no child of it — showing the index"
        ]);
    });

    test("Back to an index the operator saw shows it, and rewrites nothing", async () => {
        const shell = new_shell({default_child: "published", remember_position: true});
        await go("/versions/sdk/github");
        await go("/versions/sdk");        // its backbar: the index, with a push
        await go("/versions/builds");
        const history = ["#/home", "#/versions/sdk/github", "#/versions/sdk", "#/versions/builds"];
        expect(session.entries).toEqual(history);

        await traverse(-1);
        expect(where(shell)).toEqual({
            route: "/versions/sdk", state: "ST_SELF", showing: "", cards: true
        });
        expect(session.entries).toEqual(history);
        expect(session.index).toBe(2);

        /*  Forward and Back again: the same index, the same history.  */
        await traverse(1);
        expect(where(shell).route).toBe("/versions/builds");
        await traverse(-1);
        expect(where(shell)).toEqual({
            route: "/versions/sdk", state: "ST_SELF", showing: "", cards: true
        });
        expect(session.entries).toEqual(history);
        expect(problems()).toEqual([]);
    });

    test("Back from outside the tree to an index the operator saw shows it", async () => {
        const shell = new_shell({default_child: "published", root_default_child: "sdk"});
        await go("/versions/sdk/github");
        await go("/versions");            // the root's index, from inside it
        await go("/home");                // out of the tree: every node off the path
        const history = ["#/home", "#/versions/sdk/github", "#/versions", "#/home"];
        expect(session.entries).toEqual(history);

        await traverse(-1);
        expect(gobj_read_attr(shell, "current_route")).toBe("/versions");
        expect(gobj_current_state(tree_of(shell))).toBe("ST_SELF");
        expect(session.entries).toEqual(history);
        expect(problems()).toEqual([]);
    });

    test("a reload (F5) of an index the operator saw shows it", async () => {
        install_history("reload", "#/versions/sdk");
        const shell = new_shell({default_child: "published", remember_position: true});
        await settle();
        expect(where(shell)).toEqual({
            route: "/versions/sdk", state: "ST_SELF", showing: "", cards: true
        });
        expect(session.entries).toEqual(["#/versions/sdk"]);

        /*  Only the entry the page was loaded on: a link from outside
         *  the node, after it, opens the child as always.  */
        await go("/home");
        await go("/versions/sdk");
        expect(where(shell).route).toBe("/versions/sdk/published");
        expect(problems()).toEqual([]);
    });

    test("a page opened on the bare route by a link opens the child", async () => {
        install_history("navigate", "#/versions/sdk");
        const shell = new_shell({default_child: "published"});
        await settle();
        expect(where(shell).route).toBe("/versions/sdk/published");
        expect(session.entries).toEqual(["#/versions/sdk/published"]);
        expect(problems()).toEqual([]);
    });

    test("a shell started on another entry than the reloaded one is not a reload", async () => {
        /*  The reader reloaded the page on /home and then followed a
         *  link to the bare route, before the shell started (a login).  */
        install_history("reload", "#/home");
        window.location.hash = "#/versions/sdk";
        await settle();
        const shell = new_shell({default_child: "published"});
        await settle();
        expect(where(shell).route).toBe("/versions/sdk/published");
        expect(problems()).toEqual([]);
    });

    test("without remember_position, a route from outside opens the declared child", async () => {
        const shell = new_shell({default_child: "published"});
        await go("/versions/sdk/github");
        await go("/versions/builds");
        await go("/versions/sdk");
        expect(where(shell).showing).toBe("published");
        expect(problems()).toEqual([]);
    });

    test("a route from inside the node goes up to its index", async () => {
        const shell = new_shell({default_child: "published", remember_position: true});
        await go("/versions/sdk/github");

        /*  What its backbar, or its crumb in the path, does.  */
        await go("/versions/sdk");
        expect(where(shell)).toEqual({
            route: "/versions/sdk", state: "ST_SELF", showing: "", cards: true
        });
        expect(session.entries[session.index]).toBe("#/versions/sdk");
        expect(problems()).toEqual([]);
    });

    test("without default_child nothing changes: the index of cards", async () => {
        const shell = new_shell({remember_position: true});
        await go("/versions/sdk");
        expect(where(shell)).toEqual({
            route: "/versions/sdk", state: "ST_SELF", showing: "", cards: true
        });
        const sdk = child_of(tree_of(shell), "sdk");
        expect(gobj_read_attr(sdk.priv.navs[0], "layout")).toBe("cards");
        expect(session.entries[session.index]).toBe("#/versions/sdk");
        expect(problems()).toEqual([]);
    });

    test("a chain of default children goes down, never back up", async () => {
        const shell = new_shell({default_child: "published", root_default_child: "sdk"});
        await settle();
        await go("/versions");
        expect(where(shell).route).toBe("/versions/sdk/published");
        expect(gobj_current_state(tree_of(shell))).toBe("ST_CHILD");
        expect(session.entries).toEqual(["#/home", "#/versions/sdk/published"]);
        expect(problems()).toEqual([]);
    });

    test("a default_child that names no child of a child spec refuses the spec", async () => {
        const shell = new_shell({default_child: "ghost"});
        await go("/versions");
        expect(child_of(tree_of(shell), "sdk")).toBe(null);
        expect(problems().some((m) =>
            /'\/versions\/sdk': 'default_child' 'ghost' names no child/.test(m))).toBe(true);
    });

    test("a default_child that names no child of the root is refused, and the root shows its index", async () => {
        const shell = new_shell({root_default_child: "ghost"});
        await go("/versions");
        const tree = tree_of(shell);
        expect(problems().some((m) =>
            /'\/versions': default_child 'ghost' names no child of it/.test(m))).toBe(true);
        expect(gobj_read_attr(tree, "default_child")).toBe("");
        expect(gobj_current_state(tree)).toBe("ST_SELF");
        expect(gobj_read_attr(shell, "current_route")).toBe("/versions");
    });
});

describe("C_YUI_SHELL from_history", () => {

    test("a Back, a Forward and a reload are from the history; a link and a redirect are not", async () => {
        install_history("reload", "#/home");
        new_shell({default_child: "published"});
        await settle();
        await go("/versions/sdk");
        await go("/versions/builds");
        await traverse(-1);
        await traverse(1);
        expect(routes).toEqual([
            {route: "/home",                    from_history: true},    // F5
            {route: "/versions/sdk",            from_history: false},   // a link
            {route: "/versions/sdk/published",  from_history: false},   // its redirect
            {route: "/versions/builds",         from_history: false},   // a link
            {route: "/versions/sdk/published",  from_history: true},    // Back
            {route: "/versions/builds",         from_history: true}     // Forward
        ]);
        expect(problems()).toEqual([]);
    });

    test("a page loaded by a link is not from the history", async () => {
        install_history("navigate", "#/home");
        new_shell({});
        await settle();
        expect(routes).toEqual([{route: "/home", from_history: false}]);
    });

    /*
     *  A redirect is a route that code chose, never one of the entry:
     *  the route a reload or a Back lands on is from the history, and
     *  where the shell sends it next is not. Up to c4ff099 the nested
     *  call of every redirect took the flag, and a node with a
     *  default_child showed its index instead of the child.
     */
    test("F5 on a submenu parent: its default child is not from the history", async () => {
        install_history("reload", "#/sys");
        const shell = new_shell({with_redirects: true});
        await settle();
        expect(gobj_read_attr(shell, "current_route")).toBe("/sys/tree/one");
        expect(routes).toEqual([
            {route: "/sys/tree",     from_history: false},   // the submenu's default
            {route: "/sys/tree/one", from_history: false}    // its default child
        ]);
        expect(session.entries).toEqual(["#/sys/tree/one"]);
        expect(problems()).toEqual([]);
    });

    test("F5 on an unknown route: the default route is not from the history", async () => {
        install_history("reload", "#/ghost");
        const shell = new_shell({default_child: "published", default_route: "/versions/sdk"});
        await settle();
        expect(where(shell).route).toBe("/versions/sdk/published");
        expect(routes[0]).toEqual({route: "/versions/sdk", from_history: false});
        expect(problems()).toEqual([
            "C_YUI_SHELL: unknown route '/ghost', redirecting to default '/versions/sdk'"
        ]);
    });

    test("F5 with no hash: the default route is not from the history", async () => {
        install_history("reload", "");
        const shell = new_shell({default_child: "published", default_route: "/versions/sdk"});
        await settle();
        expect(where(shell).route).toBe("/versions/sdk/published");
        expect(routes[0]).toEqual({route: "/versions/sdk", from_history: false});
        expect(problems()).toEqual([]);
    });

    test("F5 on a stay action: the route mounted under it is not from the history", async () => {
        install_history("reload", "#/map");
        const shell = new_shell({
            default_child: "published", default_route: "/versions/sdk", with_redirects: true
        });
        await settle();
        expect(routes[0]).toEqual({route: "/versions/sdk", from_history: false});
        expect(where(shell).showing).toBe("published");
        expect(actions).toEqual(["#/map"]);
        expect(problems()).toEqual([]);
    });

    for(const action of ["act-back", "act-go"]) {
        test(`F5 on an action that moves on (${action}): where it goes is not from the history`, async () => {
            install_history("reload", `#/${action}`);
            const shell = new_shell({
                default_child: "published", default_route: "/versions/sdk", with_redirects: true
            });
            await settle();
            expect(routes[0]).toEqual({route: "/versions/sdk", from_history: false});
            expect(where(shell).route).toBe("/versions/sdk/published");
            expect(actions.length).toBe(1);
            expect(problems()).toEqual([]);
        });
    }

    test("the route that a reload lands on is still from the history", async () => {
        /*  What the fix keeps: the first route itself, when the hash
         *  names it.  */
        install_history("reload", "#/versions/sdk");
        const shell = new_shell({default_child: "published", default_route: "/home"});
        await settle();
        expect(routes).toEqual([{route: "/versions/sdk", from_history: true}]);
        expect(where(shell).cards).toBe(true);
    });

    test("without the Navigation API a Back is not told, as before", async () => {
        delete window.navigation;
        new_shell({});
        await settle();
        await go("/versions/builds");
        await traverse(-1);
        expect(routes.map((r) => r.from_history)).toEqual([false, false, false]);
    });
});

describe("C_YUI_NODE remember_position in a child spec", () => {

    test("reaches the node it creates", async () => {
        /*  Up to 7.32.17 the check of the spec dropped it.  */
        const shell = new_shell({});
        await go("/versions");
        const tree = tree_of(shell);
        const kw = versions_kw({});
        kw.node_id = "versions2";
        kw.base_route = "/versions2";
        kw.children[1].remember_position = true;
        const other = gobj_create(`dc_tree_${++seq}`, "C_YUI_NODE", kw, shell);
        alive.unshift(other);
        expect(gobj_read_bool_attr(child_of(other, "sdk"), "remember_position")).toBe(true);
        expect(gobj_read_bool_attr(child_of(other, "builds"), "remember_position")).toBe(false);
        expect(gobj_read_bool_attr(tree, "remember_position")).toBe(false);
    });
});

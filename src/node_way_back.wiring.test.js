/***********************************************************************
 *          node_way_back.wiring.test.js
 *
 *      Where the "←" of a backbar goes.
 *
 *      UP one level, by default. A navigation can declare another way
 *      back (`back` of yui_shell_navigate()): a page of a record that
 *      sends the reader to another place of its section, where browser
 *      Back returns to the record. The backbar nearest to the page then
 *      goes there too, while the reader is on the entry that the
 *      navigation made: after a Back and a Forward, after a reload, over
 *      a dialog, after an action route that returns to the page. A route
 *      that comes by another road has none.
 *
 *      And a link flagged `tail_is_page` is a level: on a page below
 *      it, the "←" goes to the link and not to the index over it.
 *
 *      Driven through the real C_YUI_SHELL (with the hash), C_YUI_NODE
 *      and C_YUI_NAV on a document double, with a model of the session
 *      history that keeps the state of each entry.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect, beforeAll, beforeEach, afterEach} from "vitest";
import {install_dom_double} from "../test/dom_double.js";

install_dom_double();

const {
    SDATA, SDATA_END, data_type_t, gclass_create, gobj_write_attr, gobj_read_attr,
    gobj_start_up, gobj_create_yuno, gobj_create, gobj_start, gobj_stop,
    gobj_destroy, gobj_is_running, gobj_publish_event, set_log_callback,
} = await import("@yuneta/gobj-js");
const {
    register_c_yui_shell, yui_shell_navigate, yui_shell_register_overlay,
    yui_shell_overlay_dismissed,
} = await import("./c_yui_shell.js");
const {register_c_yui_node, yui_node_set_nav_mode} = await import("./c_yui_node.js");
const {register_c_yui_nav} = await import("./c_yui_nav.js");

const logged = [];
const alive = [];
let yuno = null;
let seq = 0;

/*  The session history: {hash, key, state} of each entry.  */
const session = {entries: [], index: 0, key_seq: 0, nav_listeners: [], load: "navigate", activation: ""};

function entry()
{
    return session.entries[session.index];
}

function add_entry(hash, state)
{
    session.key_seq++;
    session.entries.splice(session.index + 1);
    session.entries.push({hash: hash, key: `k${session.key_seq}`, state: state});
    session.index = session.entries.length - 1;
}

function hash_of(url)
{
    return (typeof url === "string" && url.includes("#")) ?
        url.slice(url.indexOf("#")) : entry().hash;
}

function say_entry_change(type, from)
{
    for(const l of session.nav_listeners.slice()) {
        l.fn({type: "currententrychange", navigationType: type, from: from});
    }
}

function fire_popstate()
{
    const ev = new Event("popstate");
    ev.state = entry().state;
    window.dispatchEvent(ev);
}

function queue_hashchange()
{
    setTimeout(() => {
        window.dispatchEvent(new Event("hashchange"));
    }, 0);
}

function traverse_now(delta)
{
    const from = {key: entry().key, index: session.index};
    const left = entry().hash;
    session.index += delta;
    say_entry_change("traverse", from);
    if(entry().hash !== left) {
        queue_hashchange();
    }
    fire_popstate();
}

function install_history()
{
    session.entries = [];
    session.index = -1;
    add_entry("", null);
    session.nav_listeners = [];
    loaded("navigate");
    Object.defineProperty(window.location, "hash", {
        configurable: true,
        get() {
            return entry().hash;
        },
        set(v) {
            const h = String(v || "").replace(/^#?/, "#");
            if(h === entry().hash) {
                return;
            }
            const from = {key: entry().key, index: session.index};
            add_entry(h, null);
            say_entry_change("push", from);
            fire_popstate();
            queue_hashchange();
        }
    });
    Object.defineProperty(window.history, "state", {
        configurable: true,
        get() {
            return structuredClone(entry().state);
        }
    });
    window.history.replaceState = (state, title, url) => {
        const hash = hash_of(url);
        entry().hash = hash;
        entry().state = structuredClone(state);
    };
    window.history.pushState = (state, title, url) => {
        const from = {key: entry().key, index: session.index};
        add_entry(hash_of(url), structuredClone(state));
        say_entry_change("push", from);
    };
    /*  Asynchronous, as in a browser.  */
    window.history.back = () => {
        setTimeout(() => traverse_now(-1), 0);
    };
    window.navigation = {
        get currentEntry() {
            return {key: entry().key, index: session.index};
        },
        get activation() {
            return {entry: {key: session.activation}, navigationType: session.load};
        },
        entries() {
            return session.entries.map((e, i) => ({key: e.key, index: i}));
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

function loaded(how)
{
    session.load = how;
    session.activation = entry().key;
}

async function settle()
{
    for(let i = 0; i < 8; i++) {
        await new Promise((resolve) => setTimeout(resolve, 0));
    }
}

/*  The reader's Back (-1) or Forward (+1).  */
async function traverse(delta)
{
    traverse_now(delta);
    await settle();
}

beforeAll(async () => {
    const i18next = (await import("i18next")).default;
    await i18next.init({lng: "es", resources: {es: {translation: {
        "back": "Atrás", "store": "Almacén", "map": "Mapa", "settings": "Ajustes", "goods": "Género"
    }}}});
    gobj_start_up(null, null, null, null, null, null, null);
    set_log_callback((level, msg) => {
        logged.push({level: String(level), msg: String(msg)});
    });
    gclass_create("C_TEST_WB_HOST", [], [["ST_IDLE", []]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    gclass_create(
        "C_TEST_WB_VIEW",
        [["EV_ROUTE_CHANGED", 0]],
        [["ST_IDLE", [["EV_ROUTE_CHANGED", () => 0, null]]]], {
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
    yuno = gobj_create_yuno("node_way_back_yuno", "C_TEST_WB_HOST", {});
    gobj_start(yuno);
});

beforeEach(() => {
    logged.length = 0;
    install_history();
});

function retire(gobj)
{
    if(gobj_is_running(gobj)) {
        gobj_stop(gobj);
    }
    gobj_destroy(gobj);
}

afterEach(async () => {
    await settle();
    for(const gobj of alive.splice(0)) {
        retire(gobj);
    }
    delete window.navigation;
    delete window.performance;
});

const page = (id) => ({id: id, label: id, content: {gclass: "C_TEST_WB_VIEW", kw: {}}});
const link = (id, more) => Object.assign(
    {id: id, label: id, link: {kind: "records", gclass: "C_TEST_WB_VIEW", kw: {}}}, more);
const BACKBAR = {index: {layout: "cards"}, chrome: {layout: "backbar"}};

/*  /store: a map of records (each one a page below a link), the
 *  settings, and goods, a branch with a backbar of its own.  */
function store_kw(opts)
{
    return {
        node_id: "store", label: "store", base_route: "/store",
        projection: BACKBAR,
        children: [
            link("map", {tail_is_page: opts.tail_is_page === true}),
            page("settings"),
            {id: "goods", label: "goods", projection: BACKBAR,
                default_child: opts.default_child || "",
                children: [page("new"), page("old")]}
        ]
    };
}

function new_shell(opts)
{
    const view = {stage: "main", gclass: "C_TEST_WB_VIEW", kw: {}};
    const action = (redirect) => ({
        stage: "main", kind: "action", event: "EV_LANGUAGE_CHANGED", redirect: redirect});
    const shell = gobj_create(`wb_shell_${++seq}`, "C_YUI_SHELL", {
        config: {
            shell: {
                zones: {left: {host: "menu.primary"}, center: {host: "stage.main"},
                        "top-sub": {host: "menu.secondary"}},
                stages: {main: {zone: "center", default_route: "/home"}}
            },
            menu: {primary: {items: [
                {id: "home", name: "home", route: "/home", target: view},
                {id: "store", name: "store", route: "/store", target: {
                    stage: "main", gclass: "C_YUI_NODE", lifecycle: "keep_alive",
                    kw: store_kw(opts || {})}},
                {id: "act-back", name: "act-back", route: "/act-back", target: action("back")},
                {id: "act-none", name: "act-none", route: "/act-none", target: action("none")},
                {id: "books", name: "books", route: "/books", submenu: {
                    index: true, render: {"top-sub": "tabs"}, items: [
                        {id: "sold", name: "sold", route: "/books/sold", target: view},
                        {id: "lent", name: "lent", route: "/books/lent", target: view}
                    ]}}
            ]}}
        },
        use_hash: true
    }, yuno);
    gobj_start(shell);
    alive.unshift(shell);
    return shell;
}

async function go(route)
{
    window.location.hash = "#" + route;
    await settle();
}

async function navigate(shell, route, opts)
{
    yui_shell_navigate(shell, route, opts);
    await settle();
}

/*  The backbars of the tree on screen, from the root down.  */
function backbars(shell)
{
    const out = [];
    let node = shell.priv.stages.main.items["/store"];
    while(node) {
        for(const nav of node.priv.navs) {
            if(gobj_read_attr(nav, "layout") === "backbar") {
                out.push(arrow(nav));
            }
        }
        node = node.priv.active_child;
    }
    return out;
}

function arrow(nav)
{
    const $a = gobj_read_attr(nav, "$container").querySelector(".yui-nav-back");
    return {
        to:   $a.getAttribute("data-route"),
        href: $a.getAttribute("href"),
        name: $a.getAttribute("aria-label"),
        title: $a.getAttribute("title"),
        text: $a.querySelector(".yui-nav-label").textContent,
        key:  $a.getAttribute("data-i18n-aria-label") || ""
    };
}

const up = (route, name, key) => (
    {to: route, href: "#" + route, name: name, title: name, text: name, key: key});
const UP = up("/store", "Almacén", "store");
const RECORD = "/store/map/north/stock";
const BACK = {route: RECORD, text: "store"};    /*  a name that is also a key  */
const TO_RECORD = up(RECORD, "store", "");

function problems()
{
    return logged.filter((l) => l.level === "error" || l.level === "warning").map((l) => l.msg);
}

/*  The reader goes from a record to the settings by a control of its page.  */
async function from_record_to_settings(shell)
{
    await go(RECORD);
    await navigate(shell, "/store/settings", {push: true, back: BACK});
}

describe("the way back that a navigation declares", () => {

    test("with none, the backbar goes up, as always", async () => {
        const shell = new_shell();
        await go(RECORD);
        await navigate(shell, "/store/settings");
        expect(backbars(shell)).toEqual([UP]);
        expect(entry().state).toBe(null);
        expect(problems()).toEqual([]);
    });

    test("the backbar goes to it, named by its data as it is, and a click lands there", async () => {
        const shell = new_shell();
        await from_record_to_settings(shell);
        expect(backbars(shell)).toEqual([TO_RECORD]);

        const nav = shell.priv.stages.main.items["/store"].priv.navs[0];
        gobj_publish_event(nav, "EV_NAV_CLICKED", {route: arrow(nav).to, item_id: "__index__"});
        await settle();
        expect(gobj_read_attr(shell, "current_route")).toBe(RECORD);
        /*  The record's own backbar goes up: nobody declared another.  */
        expect(backbars(shell)).toEqual([UP]);
        expect(problems()).toEqual([]);
    });

    test("a label is a key, and with neither a label nor a text it is named \"back\"", async () => {
        const shell = new_shell();
        await go(RECORD);
        await navigate(shell, "/store/settings", {back: {route: RECORD, label: "map"}});
        expect(backbars(shell)).toEqual([up(RECORD, "Mapa", "map")]);
        await go(RECORD);
        await navigate(shell, "/store/settings", {back: {route: RECORD}});
        expect(backbars(shell)).toEqual([up(RECORD, "Atrás", "back")]);
    });

    test("it is the entry's: Back and Forward find it, another road to the page has none", async () => {
        const shell = new_shell();
        await from_record_to_settings(shell);
        await traverse(-1);
        expect(gobj_read_attr(shell, "current_route")).toBe(RECORD);
        expect(backbars(shell)).toEqual([UP]);
        await traverse(1);
        expect(gobj_read_attr(shell, "current_route")).toBe("/store/settings");
        expect(backbars(shell)).toEqual([TO_RECORD]);

        await go("/home");
        await go("/store/settings");
        expect(backbars(shell)).toEqual([UP]);
        await traverse(-1);
        await traverse(-1);
        expect(backbars(shell)).toEqual([TO_RECORD]);
        expect(problems()).toEqual([]);
    });

    test("a reload finds it", async () => {
        const shell = new_shell();
        await from_record_to_settings(shell);
        alive.splice(alive.indexOf(shell), 1);
        retire(shell);
        loaded("reload");
        expect(backbars(new_shell())).toEqual([TO_RECORD]);
        expect(problems()).toEqual([]);
    });

    test("a dialog open: a position written over it, a reload on it and its close keep it", async () => {
        const shell = new_shell();
        await from_record_to_settings(shell);
        const overlay = yui_shell_register_overlay(shell, () => {});
        expect(entry().state.__yui_overlay__).toBeTruthy();
        /*  The route applied again, as a change of the navigation mode does.  */
        await navigate(shell, "/store/settings", {replace: true});
        expect(backbars(shell)).toEqual([TO_RECORD]);
        await navigate(shell, "/store/settings/x", {replace: true});
        expect(entry().state.__yui_back__.route).toBe(RECORD);
        await navigate(shell, "/store/settings", {replace: true});
        yui_shell_overlay_dismissed(shell, overlay);
        await settle();
        expect(entry().state.__yui_overlay__).toBe(undefined);
        await navigate(shell, "/store/settings", {replace: true});
        expect(backbars(shell)).toEqual([TO_RECORD]);
    });

    test.each(["/act-back", "/act-none"])(
        "an action route that returns to the page (%s) keeps it, also for a later reload", async (route) => {
            const shell = new_shell();
            await from_record_to_settings(shell);
            await go(route);
            expect(gobj_read_attr(shell, "current_route")).toBe("/store/settings");
            expect(entry().hash).toBe("#/store/settings");
            expect(backbars(shell)).toEqual([TO_RECORD]);
            expect(entry().state.__yui_back__.route).toBe(RECORD);
        });

    test("a route that waits for a back() of the shell keeps its way back", async () => {
        const shell = new_shell();
        await go(RECORD);
        const overlay = yui_shell_register_overlay(shell, () => {});
        /*  A dialog's action: it closes the dialog and navigates.  */
        yui_shell_overlay_dismissed(shell, overlay);
        yui_shell_navigate(shell, "/store/settings", {back: BACK});
        expect(shell.priv.deferred_route).toBe("/store/settings");
        await settle();
        expect(gobj_read_attr(shell, "current_route")).toBe("/store/settings");
        expect(backbars(shell)).toEqual([TO_RECORD]);
        expect(problems()).toEqual([]);
    });

    test("only the backbar nearest to the page: the ones over it go up", async () => {
        const shell = new_shell();
        await go(RECORD);
        await navigate(shell, "/store/goods/new", {back: BACK});
        expect(backbars(shell)).toEqual([UP, TO_RECORD]);
        await go("/store/goods/old");
        expect(backbars(shell)).toEqual([UP, up("/store/goods", "Género", "goods")]);
    });

    test("in the mode \"back\" too, and in \"path\" there is no backbar to aim", async () => {
        const shell = new_shell();
        const root = () => shell.priv.stages.main.items["/store"];
        await go(RECORD);
        yui_node_set_nav_mode(root(), "back");
        await navigate(shell, "/store/goods/new", {back: BACK});
        expect(backbars(shell)).toEqual([TO_RECORD]);
        yui_node_set_nav_mode(root(), "path");
        await settle();
        expect(backbars(shell)).toEqual([]);
        yui_node_set_nav_mode(root(), "back");
        await settle();
        expect(backbars(shell)).toEqual([TO_RECORD]);
        expect(problems()).toEqual([]);
    });

    test("a redirect of the route it opens keeps it (default_child)", async () => {
        const shell = new_shell({default_child: "old"});
        await go(RECORD);
        await navigate(shell, "/store/goods", {back: BACK});
        expect(gobj_read_attr(shell, "current_route")).toBe("/store/goods/old");
        expect(backbars(shell)).toEqual([UP, TO_RECORD]);
    });

    test("a redirect that ends on the page it returns to: the backbar goes up", async () => {
        const shell = new_shell({default_child: "old"});
        await go("/store/goods/old");
        await navigate(shell, "/store/goods/new", {back: {route: "/store/goods/old", text: "Old"}});
        await navigate(shell, "/store/goods/old", {replace: true});
        expect(backbars(shell)).toEqual([UP, up("/store/goods", "Género", "goods")]);
        expect(problems()).toEqual([]);
    });

    test("a section of the shell's menu: its backbar follows it and returns to its own", async () => {
        const shell = new_shell();
        const nav = () => shell.priv.navs.find((n) => gobj_read_attr(n, "layout") === "backbar");
        const own = up("/books", "books", "books");
        await go("/books/sold");
        expect(arrow(nav())).toEqual(own);
        await navigate(shell, "/books/lent", {back: {route: "/books/sold", text: "Sold 7"}});
        expect(arrow(nav())).toEqual(up("/books/sold", "Sold 7", ""));
        await go("/books/sold");
        expect(arrow(nav())).toEqual(own);
        expect(problems()).toEqual([]);
    });

    test("one that cannot be kept is said, and the navigation goes on", async () => {
        const shell = new_shell();
        await go(RECORD);
        await navigate(shell, "/store/settings", {replace: true, back: BACK});
        expect(backbars(shell)).toEqual([UP]);
        expect(problems().join("\n")).toMatch(/makes no history entry to keep it \(a replace\)/);
        logged.length = 0;
        await go(RECORD);
        await navigate(shell, "/store/settings", {back: {text: "nowhere"}});
        expect(gobj_read_attr(shell, "current_route")).toBe("/store/settings");
        expect(backbars(shell)).toEqual([UP]);
        expect(problems().join("\n")).toMatch(/is ignored: it has no 'route'/);
    });

    test("one declared for the page on the screen is said, and a second click on the same control is not", async () => {
        const shell = new_shell();
        await go("/store/settings");
        await navigate(shell, "/store/settings", {back: BACK});
        expect(backbars(shell)).toEqual([UP]);
        expect(problems().join("\n")).toMatch(/makes no history entry to keep it \(the page is on the screen already\)/);
        logged.length = 0;
        await from_record_to_settings(shell);
        await navigate(shell, "/store/settings", {back: BACK});
        expect(backbars(shell)).toEqual([TO_RECORD]);
        expect(problems()).toEqual([]);
    });
});

describe("a link whose tail is a page (tail_is_page)", () => {

    test("without the flag, the backbar of a page below it goes to the index over it", async () => {
        const shell = new_shell();
        await go(RECORD);
        expect(backbars(shell)).toEqual([UP]);
    });

    test("with it, the backbar goes to the link, and from the link to the index", async () => {
        const shell = new_shell({tail_is_page: true});
        await go(RECORD);
        expect(backbars(shell)).toEqual([up("/store/map", "Mapa", "map")]);
        await go("/store/map");
        expect(backbars(shell)).toEqual([UP]);
        await go("/store/settings");
        expect(backbars(shell)).toEqual([UP]);
        expect(problems()).toEqual([]);
    });

    test("a declared way back wins over it", async () => {
        const shell = new_shell({tail_is_page: true});
        await go("/store/settings");
        await navigate(shell, RECORD, {back: {route: "/store/settings", label: "settings"}});
        expect(backbars(shell)).toEqual([up("/store/settings", "Ajustes", "settings")]);
    });
});

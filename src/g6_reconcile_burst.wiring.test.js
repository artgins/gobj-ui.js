/***********************************************************************
 *          g6_reconcile_burst.wiring.test.js
 *
 *      C_G6_NODES_TREE under a BURST of changes of the data.
 *
 *      Each EV_NODE_CREATED / EV_NODE_UPDATED / EV_NODE_DELETED used to
 *      build the tree of the fold again from every record of every
 *      topic, and to queue a reconcile of its own -- a pass over all
 *      that is on screen and two draws of G6. A hundred events from the
 *      backend (an import; a link publishes several) were a hundred
 *      reconciles, one behind the other, each drawing the same picture.
 *
 *      Pinned here:
 *        - a burst of changes asks for ONE reconcile, with an event the
 *          gobj posts to itself (EV_RECONCILE_FOLD): it runs on the next
 *          turn and reads the model as the whole burst left it;
 *        - a change that comes while a reconcile RUNS asks for the next
 *          one: nothing is lost;
 *        - an update that moves no fkey does not build the tree again:
 *          the node of the model takes the new record;
 *        - an update that moves a fkey does, and the edge moves;
 *        - an update of a folded record whose links did not move draws
 *          nothing by itself;
 *        - the reconcile reads the edges of G6 once, not once per link
 *          (get_edge_by_link copied the whole graph for each).
 *
 *      The real gclass on a G6 Graph double that holds the nodes and
 *      the edges it is given and counts what it is asked.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect, beforeAll, beforeEach} from "vitest";
import {install_dom_double} from "../test/dom_double.js";

install_dom_double();

const {
    SDATA, SDATA_END, data_type_t,
    gclass_create, gobj_start_up, gobj_create_yuno, gobj_create_pure_child,
    gobj_send_event, gobj_posted_events_size, register_c_timer, set_log_callback,
} = await import("@yuneta/gobj-js");
const {register_c_g6_nodes_tree} = await import("./c_g6_nodes_tree.js");

const logged = [];
const published = [];

/*  G6, as far as the fold asks it: it holds the data, and counts.  */
function fake_graph()
{
    const nodes = new Map();
    const edges = new Map();
    const count = {draw: 0, getData: 0, getEdgeData: 0};
    const known = {
        rendered: true,
        count: count,
        getPlugins: () => [],
        setPlugins: () => {},
        getPluginInstance: () => ({on() {}, off() {}}),
        updatePlugin: () => {},
        getBehaviors: () => [],
        setBehaviors: () => {},
        getZoom: () => 1,
        getData: () => {
            count.getData++;
            return {nodes: Array.from(nodes.values()), edges: Array.from(edges.values()), combos: []};
        },
        getNodeData: (id) => {
            if(id === undefined) {
                return Array.from(nodes.values());
            }
            if(!nodes.has(id)) {
                throw new Error(`Node not found: ${id}`);   /*  as G6 does  */
            }
            return nodes.get(id);
        },
        getEdgeData: (id) => {
            if(id === undefined) {
                count.getEdgeData++;
                return Array.from(edges.values());
            }
            return edges.get(id);
        },
        addNodeData: (list) => {
            for(const nd of list) {
                nodes.set(nd.id, nd);
            }
        },
        updateNodeData: (list) => {
            for(const nd of list) {
                const cur = nodes.get(nd.id);
                if(cur) {
                    cur.style = Object.assign({}, cur.style, nd.style);
                }
            }
        },
        removeNodeData: (ids) => {
            for(const id of ids) {
                nodes.delete(id);
                for(const [eid, e] of Array.from(edges)) {
                    if(e.source === id || e.target === id) {
                        edges.delete(eid);
                    }
                }
            }
        },
        addEdgeData: (list) => {
            for(const e of list) {
                edges.set(e.id, e);
            }
        },
        updateEdgeData: () => {},
        removeEdgeData: (ids) => {
            for(const id of ids) {
                edges.delete(id);
            }
        },
        draw: () => {
            count.draw++;
            return Promise.resolve();
        },
        layout: () => Promise.resolve(),
        render: () => Promise.resolve(),
        fitView: () => Promise.resolve(),
    };
    return new Proxy(known, {
        get: (t, k) => (k in t) ? t[k] : (() => undefined)
    });
}

function descs()
{
    return {
        sites: {topic_name: "sites", pkey: "id", cols: [
            {id: "id", header: "Id", type: "string", flag: ["persistent", "required"]},
            {id: "name", header: "Name", type: "string", flag: ["persistent", "writable"]},
            {id: "sites", header: "Sites", type: "list", flag: ["hook"], hook: {sites: "site_id"}},
            {id: "site_id", header: "Parent", type: "string", flag: ["persistent", "fkey"],
             fkey: {sites: "sites"}},
            {id: "devices", header: "Devices", type: "list", flag: ["hook"], hook: {devices: "site"}}
        ]},
        devices: {topic_name: "devices", pkey: "id", cols: [
            {id: "id", header: "Id", type: "string", flag: ["persistent", "required"]},
            {id: "name", header: "Name", type: "string", flag: ["persistent", "writable"]},
            {id: "site", header: "Site", type: "string", flag: ["persistent", "fkey"],
             fkey: {sites: "devices"}}
        ]}
    };
}

function records()
{
    return {
        sites: [
            {id: "root", name: "Root", site_id: ""},
            {id: "north", name: "North", site_id: "sites^root^sites"},
            {id: "south", name: "South", site_id: "sites^root^sites"},
            /*  two levels down: folded at the level the tree opens on  */
            {id: "deep", name: "Deep", site_id: "sites^north^sites"},
            {id: "deeper", name: "Deeper", site_id: "sites^deep^sites"}
        ],
        devices: [
            {id: "d1", name: "Device 1", site: "sites^north^devices"},
            {id: "d2", name: "Device 2", site: "sites^north^devices"},
            {id: "d3", name: "Device 3", site: "sites^south^devices"}
        ]
    };
}

let yuno = null;

beforeAll(() => {
    gobj_start_up(null, null, null, null, null, null, null);
    set_log_callback((level, msg) => {
        logged.push({level: String(level), msg: String(msg)});
    });
    register_c_timer();
    register_c_g6_nodes_tree();
    /*  The host hears everything the tree publishes (CHILD model).  */
    const host_events = [
        "EV_FIND_RESULT", "EV_LAYOUT_AUTOSET", "EV_CAMERA_CHANGED", "EV_LEGEND_STATE",
        "EV_VERTEX_CLICKED", "EV_EDGE_CLICKED", "EV_CREATE_NODE", "EV_UPDATE_NODE",
        "EV_DELETE_NODE", "EV_LINK_NODES", "EV_UNLINK_NODES", "EV_SHOW_HOOK_DATA",
        "EV_SHOW_TREEDB_TOPIC"
    ];
    gclass_create(
        "C_TEST_BURST_HOST",
        host_events.map((e) => [e, 0]),
        [["ST_IDLE", host_events.map((e) => [e, (gobj, ev, kw) => {
            published.push({event: ev, kw: kw});
            return 0;
        }, null])]],
        {}, 0,
        [SDATA(data_type_t.DTP_STRING, "node_uuid", 0, "test-node-uuid", ""), SDATA_END()],
        {}, 0, 0, 0, 0
    );
    yuno = gobj_create_yuno("burst_yuno", "C_TEST_BURST_HOST", {});
});

beforeEach(() => {
    logged.length = 0;
    published.length = 0;
});

function errors()
{
    /*  The real G6 that mt_create builds has no canvas to render on in
     *  this document double: the tests replace it with theirs.  */
    return logged.filter((l) => l.level === "error" && !/graph render failed/.test(l.msg))
        .map((l) => l.msg);
}

/*  The posted events are delivered on a timer of 0 ms, and a reconcile
 *  is a chain of promises: both are over after this.  */
async function settled(tree)
{
    for(let i = 0; i < 50; i++) {
        await new Promise((resolve) => setTimeout(resolve, 0));
        await tree.priv._fold_chain;
        if(gobj_posted_events_size() === 0 && !tree.priv._reconcile_asked) {
            break;
        }
    }
    await tree.priv._fold_chain;
}

function reconciles()
{
    return published.filter((p) => p.event === "EV_LEGEND_STATE").length;
}

let seq = 0;

/*  A tree with the treedb loaded and drawn.  */
async function build()
{
    const $container = document.createElement("div");
    const tree = gobj_create_pure_child(`burst_tree_${++seq}`, "C_G6_NODES_TREE",
        {$container: $container, fold_level: 3}, yuno);
    const graph = fake_graph();
    tree.priv.graph = graph;
    tree.priv.graph_rendered = true;
    tree.priv.treedb_name = "treedb_x";
    tree.priv.__graphs__ = [];

    const d = descs();
    const r = records();
    gobj_send_event(tree, "EV_DESCS", d, tree);
    for(const topic_name of Object.keys(r)) {
        gobj_send_event(tree, "EV_LOAD_DATA", {
            kw_command: {topic_name: topic_name},
            data: r[topic_name]
        }, tree);
    }
    await settled(tree);
    published.length = 0;
    graph.count.draw = 0;
    graph.count.getData = 0;
    graph.count.getEdgeData = 0;
    return {tree, graph, records: r};
}

function update(tree, topic_name, node)
{
    return gobj_send_event(tree, "EV_NODE_UPDATED", {topic_name: topic_name, node: node}, tree);
}

function link_edges(graph)
{
    return graph.getEdgeData().filter((e) => e.data && e.data.parent_topic)
        .map((e) => `${e.data.parent_id}>${e.data.child_topic}^${e.data.child_id}`).sort();
}

describe("a burst of changes of the data asks for one reconcile", () => {

    test("the treedb is on screen, folded under the level asked", async () => {
        const {graph} = await build();
        const ids = graph.getNodeData().map((nd) => nd.id).join(" ");
        expect(ids).toContain("root");
        expect(ids).toContain("north");
        expect(ids).toContain("d1");
        expect(ids).not.toContain("deeper");
        expect(link_edges(graph)).toContain("north>devices^d1");
        expect(errors()).toEqual([]);
    });

    test("twenty updates of a field: one reconcile, the tree not built again", async () => {
        const {tree, graph, records: r} = await build();
        const model = tree.priv._fold_model;

        for(let i = 0; i < 20; i++) {
            const node = Object.assign({}, r.devices[i % 3], {name: `Renamed ${i}`});
            expect(update(tree, "devices", node)).toBe(0);
        }
        /*  Asked, not run: the reconcile is an event on its way  */
        expect(tree.priv._reconcile_asked).toBe(true);
        expect(reconciles()).toBe(0);

        await settled(tree);
        expect(reconciles()).toBe(1);
        expect(tree.priv._reconcile_asked).toBe(false);

        /*  Same tree, new records in it  */
        expect(tree.priv._fold_model).toBe(model);
        expect(model.nodes.get("devices^d2").record.name).toBe("Renamed 19");
        expect(tree.priv.records.devices[1].name).toBe("Renamed 19");
        /*  ...and on the card  */
        const card = graph.getNodeData().find((nd) => nd.data && nd.data.record &&
            nd.data.record.id === "d2");
        expect(card.data.record.name).toBe("Renamed 19");
        expect(errors()).toEqual([]);
    });

    test("the reconcile reads the edges once, not the whole graph once per link", async () => {
        const {tree, graph, records: r} = await build();
        update(tree, "devices", Object.assign({}, r.devices[0], {name: "x"}));
        await settled(tree);
        expect(reconciles()).toBe(1);
        /*  One read of the edges for the pass over the links of every
         *  node on screen, and the one copy of the graph the minimap
         *  counts its nodes on; it was one copy per link (7 here).  */
        expect(graph.count.getData).toBeLessThanOrEqual(1);
        expect(graph.count.getEdgeData).toBe(1);
        /*  No link drawn twice  */
        const links = link_edges(graph);
        expect(new Set(links).size).toBe(links.length);
        expect(errors()).toEqual([]);
    });

    test("an update that moves a fkey builds the tree again and moves the edge", async () => {
        const {tree, graph, records: r} = await build();
        const model = tree.priv._fold_model;
        expect(link_edges(graph)).toContain("north>devices^d1");

        update(tree, "devices", Object.assign({}, r.devices[0], {site: "sites^south^devices"}));
        expect(tree.priv._fold_model).not.toBe(model);
        expect(tree.priv._fold_model.nodes.get("devices^d1").parents[0].node_key).toBe("sites^south");

        await settled(tree);
        expect(reconciles()).toBe(1);
        const links = link_edges(graph);
        expect(links).toContain("south>devices^d1");
        expect(links).not.toContain("north>devices^d1");
        expect(new Set(links).size).toBe(links.length);
        expect(errors()).toEqual([]);
    });

    test("an update of a folded record whose links did not move draws nothing by itself", async () => {
        const {tree, graph, records: r} = await build();
        expect(graph.getNodeData().some((nd) => String(nd.id).indexOf("deeper") >= 0)).toBe(false);

        update(tree, "sites", Object.assign({}, r.sites[4], {name: "Deeper renamed"}));
        expect(graph.count.draw).toBe(0);
        expect(tree.priv._history_paused).toBe(false);
        expect(tree.priv._fold_model.nodes.get("sites^deeper").record.name).toBe("Deeper renamed");

        await settled(tree);
        expect(reconciles()).toBe(1);
        expect(errors()).toEqual([]);
    });

    test("created and deleted records: one reconcile, all of them in it", async () => {
        const {tree, graph, records: r} = await build();
        for(let i = 0; i < 5; i++) {
            gobj_send_event(tree, "EV_NODE_CREATED", {
                topic_name: "devices",
                node: {id: `new${i}`, name: `New ${i}`, site: "sites^south^devices"}
            }, tree);
        }
        gobj_send_event(tree, "EV_NODE_DELETED", {topic_name: "devices", node: r.devices[1]}, tree);
        expect(reconciles()).toBe(0);

        await settled(tree);
        expect(reconciles()).toBe(1);
        const links = link_edges(graph);
        for(let i = 0; i < 5; i++) {
            expect(links).toContain(`south>devices^new${i}`);
        }
        expect(links).not.toContain("north>devices^d2");
        expect(tree.priv._fold_model.nodes.has("devices^d2")).toBe(false);
        expect(errors()).toEqual([]);
    });

    test("a change that comes while a reconcile runs asks for the next one", async () => {
        const {tree, graph, records: r} = await build();
        /*  The draw of the first reconcile waits for us  */
        let release = null;
        const held = new Promise((resolve) => {
            release = resolve;
        });
        const draw = graph.draw;
        let holding = true;
        graph.draw = () => {
            graph.count.draw++;
            return holding ? held : Promise.resolve();
        };

        gobj_send_event(tree, "EV_NODE_CREATED", {
            topic_name: "devices", node: {id: "first", name: "First", site: "sites^south^devices"}
        }, tree);
        await new Promise((resolve) => setTimeout(resolve, 5));     /*  it started  */
        expect(tree.priv._reconcile_asked).toBe(false);
        expect(reconciles()).toBe(0);

        /*  Three more while it draws: one reconcile for the three  */
        for(const id of ["second", "third", "fourth"]) {
            gobj_send_event(tree, "EV_NODE_CREATED", {
                topic_name: "devices", node: {id: id, name: id, site: "sites^south^devices"}
            }, tree);
        }
        expect(tree.priv._reconcile_asked).toBe(true);

        holding = false;
        release();
        graph.draw = draw;
        await settled(tree);
        expect(reconciles()).toBe(2);
        const links = link_edges(graph);
        for(const id of ["first", "second", "third", "fourth"]) {
            expect(links).toContain(`south>devices^${id}`);
        }
        expect(errors()).toEqual([]);
    });
});

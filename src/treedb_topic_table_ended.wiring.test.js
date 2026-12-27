// @vitest-environment jsdom
/***********************************************************************
 *          treedb_topic_table_ended.wiring.test.js
 *
 *      C_YUI_TREEDB_TOPIC_WITH_FORM on a REAL Tabulator, ended before
 *      its table is built: in the turn that made it, and with its first
 *      page on the way (remote paging, where Tabulator says
 *      `tableBuilt` when the page comes). Up to 7.42.2 the table was
 *      built after the end, and the view logged "no table to filter".
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {test, expect, beforeAll, beforeEach} from "vitest";

globalThis.ResizeObserver = class {
    observe() {
    }
    unobserve() {
    }
    disconnect() {
    }
};
globalThis.matchMedia = () => ({matches: false, addEventListener() {}, removeEventListener() {}});

const i18next = (await import("i18next")).default;
await i18next.init({lng: "en", resources: {}});

const {
    SDATA_END, gclass_create, set_log_callback, gobj_read_attr,
    gobj_start_up, gobj_create_yuno, gobj_create_service, gobj_start, gobj_stop, gobj_destroy,
} = await import("@yuneta/gobj-js");
const {register_c_yui_treedb_topic_with_form} = await import("./c_yui_treedb_topic_with_form.js");

const DESC = {id: "devices", pkey: "id", cols: [
    {id: "id", header: "Id", type: "string", flag: ["persistent", "required"]},
    {id: "name", header: "name", type: "string", flag: ["persistent"]},
]};
const logged = [];
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let yuno = null;

beforeAll(() => {
    gobj_start_up(null, null, null, null, null, null, null);
    set_log_callback((level, msg) => {
        logged.push({level: String(level), msg: String(msg)});
    });
    gclass_create("C_TEST_ENDED_HOST", [["EV_REQUEST_PAGE", 0]], [["ST_IDLE", [
        ["EV_REQUEST_PAGE", () => 0, null],     // never answered
    ]]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    register_c_yui_treedb_topic_with_form();
    yuno = gobj_create_yuno("ended_yuno", "C_TEST_ENDED_HOST", {});
    gobj_start(yuno);
});

beforeEach(() => {
    logged.length = 0;
});

function open_view(name, kw = {})
{
    const view = gobj_create_service(name, "C_YUI_TREEDB_TOPIC_WITH_FORM", {
        treedb_name: "treedb_test", topic_name: "devices", desc: DESC, ...kw
    }, yuno);
    gobj_start(view);
    return {view, table: gobj_read_attr(view, "tabulator")};
}

test("the table of a view that ends in the turn that made it is not built", async () => {
    const {view, table} = open_view("ended_now");
    let built = 0;
    table.on("tableBuilt", () => built++);
    gobj_stop(view);
    gobj_destroy(view);
    await wait(20);
    expect(built).toBe(0);
    expect(logged.filter((l) => l.level === "error" || l.level === "warning")).toEqual([]);
});

test("a view that ends with its first page on the way logs no error", async () => {
    const {view, table} = open_view("ended_loading", {with_remote_paging: true});
    await wait(20);
    expect(table.initialized).toBe(true);
    gobj_stop(view);
    gobj_destroy(view);
    await wait(20);
    expect(logged.filter((l) => l.level === "error")).toEqual([]);
});

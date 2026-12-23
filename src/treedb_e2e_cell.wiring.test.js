/***********************************************************************
 *          treedb_e2e_cell.wiring.test.js
 *
 *      A column flagged `e2e` holds what the client of its end user
 *      encrypted (e2e.js of gobj-js), and C_YUI_TREEDB_TOPIC_WITH_FORM
 *      has no key. Its table says that there is a value and never shows
 *      the stored text; the column has no header filter, no sort and no
 *      inline editor; and its form does not have the field, so nothing
 *      typed there goes to the server in clear. The CSV of the table holds
 *      the mask too, and the search box does not look at the stored text.
 *
 *      A value is bound to the id of its node, so a copied row takes it
 *      along only when the copy keeps the id.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect, beforeAll, vi} from "vitest";
import {install_dom_double} from "../test/dom_double.js";

install_dom_double();

if(typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class {
        observe() {
        }
        unobserve() {
        }
        disconnect() {
        }
    };
}

const tables = vi.hoisted(() => []);
const selected = vi.hoisted(() => ({rows: []}));
vi.mock("tabulator-tables", () => {
    class FakeTabulator {
        constructor($el, settings) {
            this.element = $el;
            this.options = settings;
            tables.push(this);
            return new Proxy(this, {
                get(target, prop) {
                    if(prop in target) {
                        return target[prop];
                    }
                    return () => [];
                }
            });
        }
        on(event, fn) {
            this.handlers = this.handlers || {};
            this.handlers[event] = fn;
        }
        setFilter(fn) {
            this.filter = fn;
        }
        off() {
        }
        getSelectedData() {
            return selected.rows;
        }
        destroy() {
        }
    }
    return {TabulatorFull: FakeTabulator, Tabulator: FakeTabulator};
});

const {
    SDATA_END, gclass_create, set_log_callback,
    gobj_start_up, gobj_create_yuno, gobj_create_service, gobj_start, gobj_send_event,
} = await import("@yuneta/gobj-js");
const {register_c_yui_treedb_topic_with_form} = await import("./c_yui_treedb_topic_with_form.js");

const logged = [];
let yuno = null;

beforeAll(async () => {
    const i18next = (await import("i18next")).default;
    await i18next.init({lng: "en", resources: {}});
    gobj_start_up(null, null, null, null, null, null, null);
    set_log_callback((level, msg) => {
        logged.push({level: String(level), msg: String(msg)});
    });
    gclass_create("C_TEST_E2E_CELL_HOST", [], [["ST_IDLE", []]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    register_c_yui_treedb_topic_with_form();
    yuno = gobj_create_yuno("e2e_cell_yuno", "C_TEST_E2E_CELL_HOST", {});
    gobj_start(yuno);
});

describe("an e2e column of a treedb topic's table", () => {
    const VALUE = "e2e:1:a1b2c3d4:AAAAAAAAAAAAAAAA:QUJDREVGR0hJSktMTU5PUFFSU1RVVldYWVo=";

    test("the cell is a mask, with no filter, no sort and no editor", () => {
        const view = gobj_create_service("e2e_cell_view", "C_YUI_TREEDB_TOPIC_WITH_FORM", {
            treedb_name: "treedb_test",
            topic_name: "notes",
            with_header_filters: true,
            with_inline_edit: true,
            desc: {id: "notes", pkey: "id", cols: [
                {id: "id", header: "Id", type: "string", flag: ["persistent", "required"]},
                {id: "title", header: "Title", type: "string", flag: ["persistent", "writable"]},
                {id: "secret", header: "Private notes", type: "string",
                 flag: ["persistent", "writable", "e2e"]}
            ]}
        }, yuno);
        gobj_start(view);
        const columns = tables[tables.length - 1].options.columns;
        const secret = columns.find((c) => c.field === "secret");
        const title = columns.find((c) => c.field === "title");
        const text = (col, value) => {
            const out = col.formatter({getValue: () => value, getData: () => ({}), getField: () => col.field}, {}, () => {});
            return (out && typeof out === "object") ? out.textContent : String(out);
        };

        expect(secret).toBeDefined();
        const shown = text(secret, VALUE);
        expect(shown.length).toBeGreaterThan(0);
        expect(shown).not.toContain("e2e:");
        expect(shown).not.toContain("QUJD");
        expect(text(secret, "")).toBe("");
        expect(text(secret, null)).toBe("");

        expect(secret.headerSort).toBe(false);
        expect(secret.headerFilter).toBeUndefined();
        expect(secret.editor).toBeUndefined();
        /*  What Tabulator writes in a download  */
        expect(secret.accessorDownload(VALUE)).toBe(shown);
        expect(secret.accessorDownload("")).toBe("");
        expect(secret.accessorDownload(null)).toBe("");
        expect(title.accessorDownload).toBeUndefined();
        /*  The plain column beside it is as always  */
        expect(title.headerFilter).toBeDefined();
        expect(logged.filter((l) => l.level === "error")).toEqual([]);
    });
});

describe("the search box", () => {
    test("finds nothing in the stored text of an e2e column", () => {
        const view = gobj_create_service("e2e_search_view", "C_YUI_TREEDB_TOPIC_WITH_FORM", {
            treedb_name: "treedb_test",
            topic_name: "notes",
            desc: {id: "notes", pkey: "id", cols: [
                {id: "id", header: "Id", type: "string", flag: ["persistent", "required"]},
                {id: "title", header: "Title", type: "string", flag: ["persistent", "writable"]},
                {id: "secret", header: "Private notes", type: "string",
                 flag: ["persistent", "writable", "e2e"]}
            ]}
        }, yuno);
        gobj_start(view);
        const table = tables[tables.length - 1];
        table.handlers.tableBuilt();
        const row = {id: "1", title: "one", secret: "e2e:1:a1b2c3d4:AAAAAAAAAAAAAAAA:QUJD"};

        gobj_send_event(view, "EV_SEARCH", {text: "QUJ"}, view);
        expect(table.filter(row)).toBe(false);
        gobj_send_event(view, "EV_SEARCH", {text: "ONE"}, view);
        expect(table.filter(row)).toBe(true);
        expect(logged.filter((l) => l.level === "error")).toEqual([]);
    });
});

describe("a copied row", () => {
    const VALUE = "e2e:1:a1b2c3d4:AAAAAAAAAAAAAAAA:QUJDREVGR0hJSktMTU5PUFFSU1RVVldYWVo=";

    /*  What EV_COPY_ROWS puts on the clipboard for a topic with this id  */
    function copied_row(name, id_flag)
    {
        const view = gobj_create_service(name, "C_YUI_TREEDB_TOPIC_WITH_FORM", {
            treedb_name: "treedb_test",
            topic_name: "notes",
            desc: {id: "notes", pkey: "id", cols: [
                {id: "id", header: "Id", type: "string", flag: ["persistent", "required"].concat(id_flag)},
                {id: "title", header: "Title", type: "string", flag: ["persistent", "writable"]},
                {id: "secret", header: "Private notes", type: "string",
                 flag: ["persistent", "writable", "e2e"]}
            ]}
        }, yuno);
        gobj_start(view);

        let text = "";
        vi.stubGlobal("navigator", {clipboard: {
            writeText: (t) => {
                text = t;
                return Promise.resolve();
            }
        }});
        selected.rows = [{id: "1", title: "one", secret: VALUE}];
        gobj_send_event(view, "EV_COPY_ROWS", {}, view);
        vi.unstubAllGlobals();
        selected.rows = [];
        return JSON.parse(text).rows[0];
    }

    test("that gets another id goes without the e2e value: it would decrypt for nobody", () => {
        expect(copied_row("e2e_copy_rowid", ["rowid"])).toEqual({id: "", title: "one"});
    });

    test("that keeps its id keeps the value: it is of that place", () => {
        expect(copied_row("e2e_copy_same_id", [])).toEqual({id: "1", title: "one", secret: VALUE});
        expect(logged.filter((l) => l.level === "error")).toEqual([]);
    });
});

/***********************************************************************
 *          treedb_column_sorters.wiring.test.js
 *
 *      How C_YUI_TREEDB_TOPIC_WITH_FORM's table sorts a column.
 *
 *      - A column flagged `version` sorts part by part (gobj-js's
 *        version_cmp), so 7.32.4-1 comes before 7.32.11-1. As text, a
 *        deploy center's packages table put it after.
 *      - The pkey sorts in natural order ("d2" before "d10"), as the
 *        table always said it did. Up to 7.33.3 the code asked for a
 *        column with no sorter, and every column has one (the default is
 *        "string"), so the id was always sorted as text.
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
        on() {
        }
        off() {
        }
        destroy() {
        }
    }
    return {TabulatorFull: FakeTabulator, Tabulator: FakeTabulator};
});

const {
    SDATA_END, gclass_create, set_log_callback, version_cmp,
    gobj_start_up, gobj_create_yuno, gobj_create_service, gobj_start,
} = await import("@yuneta/gobj-js");
const {register_c_yui_treedb_topic_with_form} = await import("./c_yui_treedb_topic_with_form.js");

const logged = [];
let yuno = null;
let n_view = 0;

beforeAll(async () => {
    const i18next = (await import("i18next")).default;
    await i18next.init({lng: "en", resources: {}});
    gobj_start_up(null, null, null, null, null, null, null);
    set_log_callback((level, msg) => {
        logged.push({level: String(level), msg: String(msg)});
    });
    gclass_create("C_TEST_SORTERS_HOST", [], [["ST_IDLE", []]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    register_c_yui_treedb_topic_with_form();
    yuno = gobj_create_yuno("sorters_yuno", "C_TEST_SORTERS_HOST", {});
    gobj_start(yuno);
});

function table_of(cols)
{
    n_view++;
    const view = gobj_create_service(`sorters_view_${n_view}`, "C_YUI_TREEDB_TOPIC_WITH_FORM", {
        treedb_name: "treedb_test",
        topic_name: "packages",
        desc: {id: "packages", pkey: "id", cols: cols}
    }, yuno);
    gobj_start(view);
    const options = tables[tables.length - 1].options;
    return {
        options: options,
        col: (field) => options.columns.find((c) => c.field === field)
    };
}

const SORTED = ["7.32.4-1", "7.32.5-1", "7.32.9-1", "7.32.11-1", "7.32.12-1", "7.33.0-1"];
const SHUFFLED = ["7.33.0-1", "7.32.11-1", "7.32.4-1", "7.32.12-1", "7.32.9-1", "7.32.5-1"];

describe("a column flagged version", () => {
    test("sorts part by part, and has a filter and an editor", () => {
        const {col} = table_of([
            {id: "id", header: "Package", type: "string", flag: ["persistent", "required"]},
            {id: "version", header: "Version", type: "string",
             flag: ["persistent", "writable", "version"]}
        ]);
        const c = col("version");
        expect(c.sorter).toBe(version_cmp);
        expect([...SHUFFLED].sort(c.sorter)).toEqual(SORTED);
        expect(c.headerFilter).toBe("input");
        expect(c.editor).toBe("input");
        expect(logged.filter((l) => l.level === "error")).toEqual([]);
    });
});

describe("the pkey", () => {
    test("a text pkey sorts in natural order, and the table opens on it", () => {
        const {col, options} = table_of([
            {id: "id", header: "Package", type: "string", flag: ["persistent", "required"]}
        ]);
        const sorter = col("id").sorter;
        expect(typeof sorter).toBe("function");
        expect(["d10", "d2", "d1"].sort(sorter)).toEqual(["d1", "d2", "d10"]);
        expect(SHUFFLED.map((v) => `yuneta-agent@${v}`).sort(sorter))
            .toEqual(SORTED.map((v) => `yuneta-agent@${v}`));
        /*  Not Tabulator's "alphanum": two values that look like numbers
         *  are no decimals.  */
        expect(["1.10", "1.9"].sort(sorter)).toEqual(["1.9", "1.10"]);
        expect(sorter(null, "a")).toBeLessThan(0);
        expect(options.initialSort).toEqual([{column: "id", dir: "asc"}]);
    });

    test("the order of a text pkey is localeCompare's, with no collation set up at each comparison", () => {
        const {col} = table_of([
            {id: "id", header: "Package", type: "string", flag: ["persistent", "required"]}
        ]);
        const sorter = col("id").sorter;
        const ids = ["d10", "D2", "", null, "é", "e", "E", "ñu", "nu", "10", 9, "a`b^10", "a`b^9", "ss", "ß"];
        const order = ids.slice().sort(
            (a, b) => String(a ?? "").localeCompare(String(b ?? ""), undefined, {numeric: true})
        );
        let asked = 0;
        const localeCompare = String.prototype.localeCompare;
        String.prototype.localeCompare = function(...args) {
            asked++;
            return localeCompare.apply(this, args);
        };
        let sorted;
        try {
            sorted = ids.slice().sort(sorter);
        } finally {
            String.prototype.localeCompare = localeCompare;
        }
        expect(sorted).toEqual(order);
        expect(asked).toBe(0);
    });

    test("a pkey flagged version keeps version_cmp", () => {
        const {col} = table_of([
            {id: "id", header: "Version", type: "string", flag: ["persistent", "required", "version"]}
        ]);
        expect(col("id").sorter).toBe(version_cmp);
    });

    test("a rowid pkey keeps the number sorter", () => {
        const {col} = table_of([
            {id: "id", header: "Id", type: "string", flag: ["persistent", "required", "rowid"]}
        ]);
        expect(col("id").sorter).toBe("number");
    });
});

// @vitest-environment jsdom
/***********************************************************************
 *          table_page_size.wiring.test.js
 *
 *      The rows per page of the standard table (yui_table_standard.js)
 *      are remembered per table, on a REAL Tabulator in jsdom.
 *
 *      - Tabulator sends `pageSizeChanged` when it BUILDS the table,
 *        with the size it opens at (Page.js, calculatePageSizes). A
 *        copy of this memory in an app wrote that one, and kept the
 *        default of the day in every browser that opened the table.
 *        Opening a table writes nothing here.
 *      - The size the reader picks in the selector is the one the
 *        table opens at the next time, "All" included.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect, afterEach} from "vitest";

globalThis.ResizeObserver = class {
    observe() {
    }
    unobserve() {
    }
    disconnect() {
    }
};

const i18next = (await import("i18next")).default;
await i18next.init({lng: "es", resources: {
    es: {translation: {rows: "filas", rows_one: "fila"}}
}});

const {TabulatorFull: Tabulator} = await import("tabulator-tables");
const {yui_table_paging, yui_table_wire} = await import("./yui_table_standard.js");

const KEY = "yui_table_page_size:";

let tables = [];

afterEach(() => {
    for(let table of tables) {
        table.destroy();
    }
    tables = [];
    document.body.replaceChildren();
    window.localStorage.clear();
});

/*  A standard table that remembers its size under `persist_id`,
 *  built: `tableBuilt` comes after the constructor returns.  */
async function build_table(persist_id)
{
    let $div = document.createElement("div");
    document.body.appendChild($div);
    let data = [];
    for(let i = 0; i < 120; i++) {
        data.push({id: i, name: `n${i}`});
    }
    let table = new Tabulator($div, {
        ...yui_table_paging({persist_id: persist_id}),
        columns: [{title: "name", field: "name"}],
        data: data,
    });
    yui_table_wire(table, (k) => k, {persist_id: persist_id});
    tables.push(table);
    await new Promise((resolve) => {
        table.on("tableBuilt", () => resolve());
    });
    return {table, $div};
}

/*  What a reader does: pick a size in the footer's selector.  */
function pick_size($div, value)
{
    let $select = $div.querySelector(".tabulator-page-size");
    $select.value = value;
    $select.dispatchEvent(new Event("change"));
}

describe("the rows per page of a real table", () => {
    test("opening a table writes nothing", async () => {
        let {table} = await build_table("opened");
        expect(table.getPageSize()).toBe(25);
        expect(window.localStorage.getItem(KEY + "opened")).toBe(null);
    });

    test("the size picked is the one the table opens at next time", async () => {
        let first = await build_table("picked");
        pick_size(first.$div, "100");
        expect(first.table.getPageSize()).toBe(100);
        expect(window.localStorage.getItem(KEY + "picked")).toBe("100");

        let again = await build_table("picked");
        expect(again.table.getPageSize()).toBe(100);
        expect(again.$div.querySelector(".tabulator-page-size").value).toBe("100");
    });

    test("All is remembered as all", async () => {
        let first = await build_table("everything");
        pick_size(first.$div, "true");
        expect(window.localStorage.getItem(KEY + "everything")).toBe("true");

        let again = await build_table("everything");
        expect(again.table.getPageSize()).toBe(true);
    });

    test("going back to the default is a choice too", async () => {
        window.localStorage.setItem(KEY + "back", "50");
        let {table, $div} = await build_table("back");
        expect(table.getPageSize()).toBe(50);
        pick_size($div, "25");
        expect(window.localStorage.getItem(KEY + "back")).toBe("25");
    });

    test("each table keeps its own size", async () => {
        let a = await build_table("table_a");
        pick_size(a.$div, "50");
        let b = await build_table("table_b");
        expect(b.table.getPageSize()).toBe(25);
    });
});

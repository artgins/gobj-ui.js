// @vitest-environment jsdom
/***********************************************************************
 *          table_count.wiring.test.js
 *
 *      The row count of the standard table (yui_table_standard.js), on
 *      a REAL Tabulator in jsdom: what the footer says, and what the
 *      count leaves in the table.
 *
 *      - In a tree table (`dataTree`) Tabulator hands the counter the
 *        rows on DISPLAY, the children of an open row included, while
 *        the table holds its top rows only. Up to 7.32.17 the number
 *        came from the first and the word from the second: a node
 *        opened with its 12 children said "13 fila". The count is now
 *        of the top rows, both numbers.
 *      - Tabulator calls the counter on every page, filter, sort and
 *        data change, and keeps every language binding it is given for
 *        the life of the table. Up to 7.32.17 each count added one,
 *        holding a span that was no longer on the page: one more per
 *        key typed in a filter. Now a table has one.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect, beforeAll, afterEach} from "vitest";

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
    es: {translation: {rows: "filas", rows_one: "fila"}},
    en: {translation: {rows: "rows", rows_one: "row"}}
}});

const {TabulatorFull: Tabulator} = await import("tabulator-tables");
const {yui_table_paging, yui_table_filters} = await import("./yui_table_standard.js");

const COUNT_PATH = "pagination|counter|rows";

let tables = [];

afterEach(() => {
    for(let table of tables) {
        table.destroy();
    }
    tables = [];
    document.body.replaceChildren();
});

/*  A table of the standard paging, built: `tableBuilt` comes after
 *  the constructor returns.  */
async function build_table(settings)
{
    let $div = document.createElement("div");
    document.body.appendChild($div);
    let table = new Tabulator($div, {
        ...yui_table_paging(),
        ...settings,
    });
    tables.push(table);
    await new Promise((resolve) => {
        table.on("tableBuilt", () => resolve());
    });
    return {table, $div};
}

function count_text($div)
{
    let $count = $div.querySelector(".YUI_TABLE_COUNT");
    return $count ? $count.textContent : null;
}

function count_bindings(table)
{
    return (table.modules.localize.bindings[COUNT_PATH] || []).length;
}

function node(id, n_children)
{
    let children = [];
    for(let i = 1; i <= n_children; i++) {
        children.push({id: `${id}${i}`});
    }
    return {id: id, _children: children};
}

function tree_settings(data)
{
    return {
        columns:            yui_table_filters([{title: "id", field: "id"}]),
        dataTree:           true,
        dataTreeStartExpanded: false,
        dataTreeChildField: "_children",
        data:               data,
    };
}

beforeAll(() => {
    expect(i18next.language).toBe("es");
});

describe("the count of a tree table", () => {
    test("counts its top rows: an open node does not add its children", async () => {
        let {table, $div} = await build_table(tree_settings([node("a", 12)]));
        expect(count_text($div)).toBe("1 fila");

        table.getRows()[0].treeExpand();
        expect(table.getRows("display").length).toBe(13);   /*  on screen: 1 + 12  */
        expect(count_text($div)).toBe("1 fila");

        table.getRows()[0].treeCollapse();
        expect(count_text($div)).toBe("1 fila");
    });

    test("the number and the word say the same rows", async () => {
        let {table, $div} = await build_table(tree_settings([node("a", 3), node("b", 2)]));
        table.getRows()[1].treeExpand();
        expect(count_text($div)).toBe("2 filas");
    });

    test("with a filter on: the top rows it leaves of the top rows the table holds", async () => {
        let {table, $div} = await build_table(tree_settings([node("a", 3), node("b", 2)]));
        table.getRows()[0].treeExpand();
        table.setFilter("id", "=", "a");
        expect(count_text($div)).toBe("1 / 2 filas");
        table.clearFilter();
        expect(count_text($div)).toBe("2 filas");
    });
});

describe("the count of a flat table", () => {
    test("says the rows, and with a filter on, both numbers", async () => {
        let data = [];
        for(let i = 0; i < 27; i++) {
            data.push({id: `r${i}`, even: (i % 2) === 0});
        }
        let {table, $div} = await build_table({
            columns: yui_table_filters([{title: "id", field: "id"}]),
            data: data,
        });
        expect(count_text($div)).toBe("27 filas");
        table.setFilter("even", "=", true);
        expect(count_text($div)).toBe("14 / 27 filas");
        table.setFilter("id", "=", "r3");
        expect(count_text($div)).toBe("1 / 27 filas");
    });
});

describe("the language binding of the count", () => {
    test("a table holds one, whatever the number of counts", async () => {
        let {table, $div} = await build_table(tree_settings([node("a", 12), node("b", 1)]));
        table.getRows()[0].treeExpand();
        for(let i = 0; i < 6; i++) {
            table.setFilter("id", "like", i % 2 ? "a" : "b");
        }
        table.clearFilter();
        await table.replaceData([node("a", 2), node("b", 2), node("c", 2)]);
        table.setSort("id", "desc");
        expect(count_text($div)).toBe("3 filas");
        expect(count_bindings(table)).toBe(1);
    });

    test("and it still changes the word of the count on the page", async () => {
        let {table, $div} = await build_table(tree_settings([node("a", 1)]));
        table.setFilter("id", "like", "a");
        table.clearFilter();
        await i18next.changeLanguage("en");
        try {
            table.setLocale("default");     /*  what yui_tabulator_relocalize() ends with  */
            expect(count_text($div)).toBe("1 row");
        } finally {
            await i18next.changeLanguage("es");
        }
    });
});

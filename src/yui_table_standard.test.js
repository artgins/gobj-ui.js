/***********************************************************************
 *          yui_table_standard.test.js
 *
 *      The standard table (yui_table_standard.js): a filter on every
 *      column that holds data, the paginator always with every row
 *      loaded, and the row count of the footer in the table's locale.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect} from "vitest";
import {readFileSync} from "node:fs";
import {install_dom_double} from "../test/dom_double.js";

install_dom_double();

import i18next from "i18next";
import {set_log_callback} from "@yuneta/gobj-js";

await i18next.init({lng: "es", resources: {
    es: {translation: {rows: "filas", rows_one: "fila"}},
    en: {translation: {rows: "rows", rows_one: "row"}}
}});

import {
    YUI_TABLE_FILTER_MIN_WIDTH,
    yui_table_paging,
    yui_table_filters,
    yui_text_filter,
    yui_tree_filter,
    yui_table_wire,
} from "./yui_table_standard.js";

describe("the paging", () => {
    test("is local, always on, with the standard sizes", () => {
        let s = yui_table_paging();
        expect(s.pagination).toBe(true);
        expect(s.paginationMode).toBe("local");
        expect(s.paginationSize).toBe(25);
        expect(s.paginationSizeSelector).toEqual([25, 50, 100, true]);
        expect(typeof s.paginationCounter).toBe("function");
    });

    test("a size of its own is offered by the selector", () => {
        let s = yui_table_paging({size: 10});
        expect(s.paginationSize).toBe(10);
        expect(s.paginationSizeSelector).toEqual([10, 25, 50, 100, true]);
    });

    test("the sizes of the host are kept, and not shared between tables", () => {
        let a = yui_table_paging({size: 50, sizes: [50, 200, true]});
        expect(a.paginationSizeSelector).toEqual([50, 200, true]);
        let b = yui_table_paging();
        b.paginationSizeSelector.push(7);
        expect(yui_table_paging().paginationSizeSelector).toEqual([25, 50, 100, true]);
    });
});

describe("the row count", () => {
    function page_module()
    {
        let bindings = [];
        return {
            bindings: bindings,
            table: {
                modules: {
                    localize: {
                        langBind(path, cb) {
                            bindings.push({path, cb});
                            cb("ignored");
                        }
                    }
                }
            }
        };
    }

    test("says every active row, all pages together, in the app's plural", () => {
        let counter = yui_table_paging().paginationCounter;
        let page = page_module();
        let $el = counter.call(page, 25, 26, 2, 113, 5);
        expect($el.textContent).toBe("113 filas");
        expect(page.bindings.map((b) => b.path)).toEqual(["pagination|counter|rows"]);
        expect(counter.call(page_module(), 25, 1, 1, 1, 1).textContent).toBe("1 fila");
    });

    test("a language change asks the word again", async () => {
        let counter = yui_table_paging().paginationCounter;
        let page = page_module();
        let $el = counter.call(page, 25, 1, 1, 1, 1);
        await i18next.changeLanguage("en");
        page.bindings[0].cb("ignored");
        expect($el.textContent).toBe("1 row");
        await i18next.changeLanguage("es");
    });

    test("an empty table says 0", () => {
        let counter = yui_table_paging().paginationCounter;
        let $el = counter.call(page_module(), 25, 0, 1, 0, 0);
        expect($el.textContent).toBe("0 filas");
    });

    test("is a node, never a string Tabulator would put in as html", () => {
        let counter = yui_table_paging().paginationCounter;
        let $el = counter.call(page_module(), 25, 1, 1, 3, 1);
        expect(typeof $el).toBe("object");
        expect($el.className).toBe("YUI_TABLE_COUNT");
    });

    test("with a filter on, the rows it leaves of the rows the table holds", () => {
        let counter = yui_table_paging().paginationCounter;
        let page = page_module();
        let active = 12;
        page.table.getDataCount = (type) => (type === "active") ? active : 27;
        expect(counter.call(page, 25, 1, 1, 12, 1).textContent).toBe("12 / 27 filas");
        active = 27;
        expect(counter.call(page, 25, 1, 1, 27, 2).textContent).toBe("27 filas");
    });

    test("both numbers come from the table, never Tabulator's display count", () => {
        /*  A tree table: Tabulator hands the counter 13 rows on display
         *  (a node and its 12 children); the table holds one top row.  */
        let counter = yui_table_paging().paginationCounter;
        let page = page_module();
        page.table.getDataCount = () => 1;
        expect(counter.call(page, 25, 1, 1, 13, 1).textContent).toBe("1 fila");
    });

    test("a table that cannot be counted is said in the log, and counted by Tabulator", () => {
        let logged = [];
        set_log_callback((level, msg) => {
            logged.push({level: String(level), msg: String(msg)});
        });
        try {
            let counter = yui_table_paging().paginationCounter;
            let page = page_module();
            page.table.getDataCount = () => {
                throw new Error("gone");
            };
            expect(counter.call(page, 25, 1, 1, 3, 1).textContent).toBe("3 filas");
            expect(logged.filter((l) => l.level === "warning" && l.msg.includes("count")).length)
                .toBe(1);
        } finally {
            set_log_callback(null);
        }
    });

    test("one language binding per table, however many counts", async () => {
        let counter = yui_table_paging().paginationCounter;
        let page = page_module();
        page.table.getDataCount = () => 5;
        for(let i = 0; i < 10; i++) {
            counter.call(page, 25, 1, 1, 5, 1);
        }
        expect(page.bindings.length).toBe(1);

        /*  ... and the one binding changes the word of the LAST count,
         *  the one on the page.  */
        page.table.getDataCount = () => 1;
        let $last = counter.call(page, 25, 1, 1, 1, 1);
        await i18next.changeLanguage("en");
        page.bindings[0].cb("ignored");
        expect($last.textContent).toBe("1 row");
        await i18next.changeLanguage("es");

        /*  Another table has its own.  */
        let other = page_module();
        counter.call(other, 25, 1, 1, 2, 1);
        expect(other.bindings.length).toBe(1);
        expect(page.bindings.length).toBe(1);
    });

    test("without a localize module it still counts", () => {
        let counter = yui_table_paging().paginationCounter;
        let $el = counter.call({}, 25, 1, 1, 3, 1);
        expect($el.textContent).toBe("3 filas");
    });
});

describe("the filters", () => {
    test("a column of data gets a text box, and room for it", () => {
        let [c] = yui_table_filters([{title: "Name", field: "name"}]);
        expect(c.headerFilter).toBe("input");
        expect(c.minWidth).toBe(YUI_TABLE_FILTER_MIN_WIDTH);
    });

    test("a width set by the host is kept", () => {
        let [a, b] = yui_table_filters([
            {field: "a", width: 110},
            {field: "b", minWidth: 220},
        ]);
        expect(a.headerFilter).toBe("input");
        expect(a.minWidth).toBeUndefined();
        expect(a.width).toBe(110);
        expect(b.minWidth).toBe(220);
    });

    test("a tick gets a three-state tick", () => {
        let [c] = yui_table_filters([{field: "enabled", formatter: "tickCross"}]);
        expect(c.headerFilter).toBe("tickCross");
        expect(c.headerFilterParams).toEqual({tristate: true});
    });

    test("a column that says something keeps it", () => {
        let own = {field: "kind", headerFilter: "list", headerFilterParams: {values: ["a"]}};
        let off = {field: "user_id", headerFilter: false};
        let [a, b] = yui_table_filters([own, off]);
        expect(a).toBe(own);
        expect(b).toBe(off);
    });

    test("a control is not filtered: no field, or a control formatter", () => {
        let none = {title: "", formatter: () => "x"};
        let select = {field: "_select", formatter: "rowSelection"};
        let [a, b] = yui_table_filters([none, select]);
        expect(a.headerFilter).toBeUndefined();
        expect(b.headerFilter).toBeUndefined();
    });

    test("the groups are walked, and nothing is changed in place", () => {
        let inner = {field: "x"};
        let group = {title: "G", columns: [inner]};
        let [g] = yui_table_filters([group]);
        expect(g.columns[0].headerFilter).toBe("input");
        expect(inner.headerFilter).toBeUndefined();
        expect(group.columns[0]).toBe(inner);
    });

    test("not a list: given back as it is", () => {
        expect(yui_table_filters(null)).toBe(null);
    });
});

describe("the filter of what a cell shows", () => {
    const f = yui_text_filter((d) => d.disabled ? "Disabled" : "Enabled");

    test("compares the text shown, not the value, in any case", () => {
        expect(f("enab", false, {disabled: false})).toBe(true);
        expect(f("enab", true, {disabled: true})).toBe(false);
        expect(f("DIS", true, {disabled: true})).toBe(true);
    });

    test("an empty term passes everything", () => {
        expect(f("", true, {disabled: true})).toBe(true);
        expect(f(undefined, true, {disabled: true})).toBe(true);
    });

    test("a text_of that throws, or answers nothing, matches nothing", () => {
        let bad = yui_text_filter(() => {
            throw new Error("x");
        });
        expect(bad("a", null, {})).toBe(false);
        expect(yui_text_filter(() => null)("a", null, {})).toBe(false);
    });
});

describe("the filter of a tree", () => {
    const node = {
        host: "artgins",
        _children: [
            {label: "yuneta_agent"},
            {label: "controlcenter", _children: [{label: "auth_bff"}]},
        ]
    };
    const f = yui_tree_filter((d) => d.label || d.host);

    test("a row passes on its own text, in any case", () => {
        expect(f("ArtG", null, node)).toBe(true);
        expect(f("agent", null, node._children[0])).toBe(true);
    });

    test("a parent passes when a descendant matches, at any depth", () => {
        expect(f("control", null, node)).toBe(true);
        expect(f("bff", null, node)).toBe(true);
    });

    test("a row that does not match, with no descendant that does, fails", () => {
        expect(f("mqtt", null, node)).toBe(false);
        expect(f("control", null, node._children[0])).toBe(false);
    });

    test("an empty term passes everything", () => {
        expect(f("", null, node)).toBe(true);
        expect(f("   ", null, node)).toBe(true);
        expect(f(null, null, node)).toBe(true);
    });

    test("another child field, and a text_of that throws", () => {
        let g = yui_tree_filter((d) => d.name, "kids");
        expect(g("b", null, {name: "a", kids: [{name: "b"}]})).toBe(true);
        let bad = yui_tree_filter(() => {
            throw new Error("x");
        });
        expect(bad("a", null, {})).toBe(false);
    });

    test("with yui_table_filters, the column gets its text box", () => {
        let [c] = yui_table_filters([{field: "id", headerFilterFunc: f}]);
        expect(c.headerFilter).toBe("input");
        expect(c.headerFilterFunc).toBe(f);
    });
});

describe("the wiring", () => {
    test("names the filters when the table is built and on every rebuild", () => {
        let events = {};
        let table = {
            on(name, fn) {
                events[name] = fn;
            }
        };
        yui_table_wire(table, (k) => k);
        expect(Object.keys(events).sort()).toEqual(["columnsLoaded", "tableBuilt"]);
    });

    test("a table that is not there is ignored", () => {
        expect(() => yui_table_wire(null, (k) => k)).not.toThrow();
    });
});

/***************************************************************
 *  The example of yui_text_filter() in the README, run as it is
 *  written: its imports are taken from the modules it names, and
 *  `t` and `i18next` are the app's. Its first form handed an epoch
 *  to fmt_date_time(), which formats only a Date: every row gave "",
 *  and a typed term hid them all.
 ***************************************************************/
async function run_readme_text_filter_example()
{
    const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
    const blocks = [...readme.matchAll(/```js\n([\s\S]*?)```/g)].map((m) => m[1]);
    const block = blocks.find((b) => b.includes("yui_text_filter("));
    expect(block).toBeTruthy();

    const scope = {t: (key) => key, i18next: i18next};
    const imports = [];
    const body = block.replace(
        /^import\s*\{([^}]*)\}\s*from\s*"@yuneta\/gobj-ui\/src\/([^"]+)";[ \t]*$/gm,
        (line, names, file) => {
            imports.push({names: names, file: file});
            return "";
        }
    );
    for(const imp of imports) {
        const mod = await import(`./${imp.file}`);
        for(const name of imp.names.split(",").map((n) => n.trim()).filter(Boolean)) {
            expect(typeof mod[name], `${name} of ${imp.file}`).toBe("function");
            scope[name] = mod[name];
        }
    }
    const run = new Function(...Object.keys(scope), `${body}\nreturn columns;`);
    return run(...Object.values(scope));
}

describe("the README example of yui_text_filter", () => {
    test("filters a time column by the date that its cell shows", async () => {
        const [column] = await run_readme_text_filter_example();
        expect(column.headerFilter).toBe("input");

        const row = {time: Date.UTC(2026, 9, 14, 13, 5, 9) / 1000};
        const cell = {getData: () => row, getValue: () => row.time};
        const shown = column.formatter(cell);
        const {fmt_date_time} = await import("./yui_date_text.js");
        expect(shown).toBe(fmt_date_time(new Date(row.time * 1000), i18next.language));

        /*  The reader types a part of the date on screen: the row stays.  */
        expect(column.headerFilterFunc("2026", row.time, row)).toBe(true);
        expect(column.headerFilterFunc(shown.toUpperCase(), row.time, row)).toBe(true);
        expect(column.headerFilterFunc("1999", row.time, row)).toBe(false);
    });
});

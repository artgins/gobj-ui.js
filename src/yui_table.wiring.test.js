// @vitest-environment jsdom
/***********************************************************************
 *          yui_table.wiring.test.js
 *
 *      yui_table_create() on a REAL Tabulator in jsdom: the tags that
 *      filter, the chips of the summary, the record of a row, the place
 *      kept when the rows are replaced, and what a table leaves behind.
 *      (jsdom has no layout: that the table takes the size of its box is
 *      seen in a browser, on the demo's Table page.)
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect, beforeAll, beforeEach, afterEach} from "vitest";
import {readFileSync} from "node:fs";
import {join} from "node:path";

globalThis.ResizeObserver = class {
    observe() {
    }
    unobserve() {
    }
    disconnect() {
    }
};
globalThis.matchMedia = () => ({matches: false, addEventListener() {}, removeEventListener() {}});

/*  Tabulator draws no row in a box with no size, and jsdom gives none  */
for(const name of ["offsetWidth", "offsetHeight", "clientWidth", "clientHeight"]) {
    Object.defineProperty(HTMLElement.prototype, name, {configurable: true, get: () => 400});
}

const i18next = (await import("i18next")).default;
const ES = {
    running: "En marcha", stopped: "Parado", "show every row again": "ver todas",
    "show only the rows with this value": "ver estas", name: "nombre", state: "estado",
};
await i18next.init({lng: "en", resources: {es: {translation: ES}, en: {translation: {}}}});
const t = i18next.t.bind(i18next);

const {
    SDATA_END, gclass_create, createElement2,
    gobj_start_up, gobj_create_yuno, gobj_start, gobj_find_service, gobj_read_attr, gobj_send_event,
    set_log_callback,
} = await import("@yuneta/gobj-js");
const {register_c_yui_window} = await import("./c_yui_window.js");
const {yui_text_filter} = await import("./yui_table_standard.js");
const {
    yui_table_create, yui_table_set_data, yui_table_language_changed, yui_table_destroy,
    yui_summary_chip, yui_summary_refresh,
} = await import("./yui_table.js");

const ROWS = [
    {id: 1, name: "a", state: "running", ok: true,  hash: "0123456789"},
    {id: 2, name: "b", state: "stopped", ok: false, hash: "abcdefghij"},
    {id: 3, name: "c", state: "running", ok: false, hash: "klmnopqrst"},
];
const tag = (text, attrs = {}) => createElement2(["span", {class: "tag is-success is-light", ...attrs}, text]);
const columns = () => [
    {field: "name",  title: t("name")},
    {field: "state", title: t("state"), formatter: (cell) => tag(t(cell.getValue()), {title: "own"}),
        headerFilterFunc: yui_text_filter((row) => t(row.state))},
    {field: "ok",    title: "ok", headerFilter: "tickCross", headerFilterParams: {tristate: true},
        formatter: (cell) => tag(cell.getValue() ? "yes" : "no")},
    {field: "hash",  title: "hash", formatter: (cell) => createElement2(
        ["span", {title: cell.getValue()}, `${cell.getValue().slice(0, 4)}…`])},
];

const logged = [];
let yuno = null;
let tables = [];

beforeAll(() => {
    gobj_start_up(null, null, null, null, null, null, null);
    set_log_callback((level, msg) => {
        logged.push({level: String(level), msg: String(msg)});
    });
    gclass_create("C_TEST_TABLE_HOST", [], [["ST_IDLE", []]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    register_c_yui_window();
    yuno = gobj_create_yuno("table_yuno", "C_TEST_TABLE_HOST", {});
    gobj_start(yuno);
});

beforeEach(async () => {
    logged.length = 0;
    await i18next.changeLanguage("en");
});

afterEach(() => {
    tables.forEach(yui_table_destroy);
    tables = [];
    document.body.replaceChildren();
    expect(logged.filter((l) => l.level === "error" || l.level === "warning")).toEqual([]);
});

const turn = () => new Promise((resolve) => setTimeout(resolve, 0));

async function build(opts = {}, $host = document.body.appendChild(document.createElement("div")))
{
    const table = yui_table_create($host, {columns, data: ROWS, ...opts});
    tables.push(table);
    await new Promise((resolve) => table.on("tableBuilt", resolve));
    await turn();
    return {table, $host};
}

const names = (table) => table.getData("active").map((row) => row.name).join("");
const chip = ($host, field, text) => Array.from($host.querySelectorAll(`.yui-filter-chip[data-field="${field}"]`))
    .find(($c) => $c.textContent === text);
const key = ($el, name) => $el.dispatchEvent(new KeyboardEvent("keydown", {key: name, bubbles: true, cancelable: true}));

describe("a tag filters its column", () => {
    test("a press shows its rows, the next one every row; it says which", async () => {
        const {table, $host} = await build();
        expect(names(table)).toBe("abc");
        let $chip = chip($host, "state", "running");
        expect($chip.getAttribute("title")).toBe("own. show only the rows with this value");
        $chip.click();
        await turn();
        expect(names(table)).toBe("ac");
        $chip = chip($host, "state", "running");
        expect($chip.getAttribute("aria-pressed")).toBe("true");
        expect($chip.getAttribute("aria-label")).toBe("running: show every row again");
        expect($chip.classList.contains("is-link")).toBe(true);
        expect($chip.classList.contains("is-success")).toBe(false);
        $chip.click();
        await turn();
        expect(names(table)).toBe("abc");
        $chip = chip($host, "state", "running");
        expect($chip.className).toContain("is-success is-light");
        expect($chip.classList.contains("is-link")).toBe(false);
    });

    test("the keyboard does it too, and keeps its place", async () => {
        const {table, $host} = await build();
        const $chip = chip($host, "state", "stopped");
        for(const [name, rows] of [["Enter", "b"], [" ", "abc"]]) {
            key($chip, name);
            await turn();
            expect(names(table)).toBe(rows);
            expect(document.activeElement).toBe($chip);
        }
    });

    test("a yes/no column filters by its value", async () => {
        const {table, $host} = await build();
        chip($host, "ok", "no").click();
        await turn();
        expect(names(table)).toBe("bc");
        chip($host, "ok", "no").click();
        await turn();
        expect(names(table)).toBe("abc");
    });

    test("a tag with a control, and one of a column with no filter, are no chips", async () => {
        const {$host} = await build({columns: [
            {field: "name", title: "n", formatter: () => createElement2(["button", {class: "tag"}, "go"])},
            {field: "state", title: "s", headerFilter: false, formatter: () => tag("x")},
        ]});
        expect($host.querySelectorAll(".tag").length).toBe(6);
        expect($host.querySelectorAll(".yui-filter-chip").length).toBe(0);
    });
});

describe("the summary", () => {
    test("a chip sets its filters, all of them; it follows the table", async () => {
        const $summary = document.body.appendChild(document.createElement("div"));
        $summary.append(
            createElement2(yui_summary_chip("BOTH tag is-success is-light", {state: "running", ok: "false"}, "one", "1")),
            createElement2(yui_summary_chip("STOPPED tags", {state: "stopped"}, "stopped", [["span", {class: "tag"}, "1"]])));
        const {table, $host} = await build({$summary});
        const $both = $summary.querySelector(".BOTH");
        const $stopped = $summary.querySelector(".STOPPED");
        $both.click();
        await turn();
        expect(names(table)).toBe("c");
        expect($both.getAttribute("aria-pressed")).toBe("true");
        $both.click();
        await turn();
        expect(names(table)).toBe("abc");

        /*  Pressed by the tag of a cell too  */
        chip($host, "state", "stopped").click();
        await turn();
        expect($stopped.getAttribute("aria-pressed")).toBe("true");
        expect($stopped.querySelector(".tag").classList.contains("is-link")).toBe(true);

        /*  Drawn again by the view  */
        $summary.replaceChildren(createElement2(yui_summary_chip("NEW tag", {state: "stopped"}, "x", "1")));
        yui_summary_refresh(table);
        expect($summary.querySelector(".NEW").getAttribute("aria-pressed")).toBe("true");
    });
});

describe("a press on a row", () => {
    test("opens its record, whole; one on a chip does not", async () => {
        const {$host} = await build({record: {gobj: yuno, logical_class: "A_RECORD", title_of: (row) => row.name}});
        const $row = $host.querySelectorAll(".tabulator-row")[1];
        expect($row.getAttribute("aria-label")).toBe("b: open the record of this row");
        chip($host, "state", "stopped").click();
        await turn();
        expect(gobj_find_service("A_RECORD_WINDOW", false)).toBeFalsy();

        key($row, "Enter");
        const win = gobj_find_service("A_RECORD_WINDOW", false);
        const $win = gobj_read_attr(win, "$container");
        expect($win.querySelector(".WINDOW_TITLE_PREFIX").textContent).toBe("b");
        expect(Array.from($win.querySelectorAll("dt")).map(($e) => $e.textContent))
            .toEqual(["name", "state", "ok", "hash"]);
        expect(Array.from($win.querySelectorAll("dd")).map(($e) => $e.textContent))
            .toEqual(["b", "stopped", "no", "abcdefghij"]);
        gobj_send_event(win, "EV_CLOSE_WINDOW", {}, yuno);
    });

    test("on_row takes it, with the name of its action", async () => {
        const rows = [];
        const {$host} = await build({on_row: (row) => rows.push(row.name), row_action: "open the log"});
        const $row = $host.querySelector(".tabulator-row");
        expect($row.getAttribute("title")).toBe("open the log");
        $row.click();
        expect(rows).toEqual(["a"]);
    });
});

describe("new rows", () => {
    test("rows given before the table is built are not lost", async () => {
        const $host = document.body.appendChild(document.createElement("div"));
        const table = yui_table_create($host, {columns, data: ROWS});
        tables.push(table);
        yui_table_set_data(table, ROWS.slice(0, 1));
        await new Promise((resolve) => table.on("tableBuilt", resolve));
        await turn();
        expect(names(table)).toBe("a");
    });

    test("the filter and the scroll of each box stay; a box moved further down too", async () => {
        const $above = document.body.appendChild(document.createElement("div"));
        const $host = $above.appendChild(document.createElement("div"));
        const {table} = await build({}, $host);
        chip($host, "state", "running").click();
        await turn();
        const $rows = $host.querySelector(".tabulator-tableholder");
        $above.scrollTop = 120;
        $rows.scrollTop = 40;
        yui_table_set_data(table, [...ROWS, {id: 4, name: "d", state: "running", ok: true, hash: "x"}]);
        $above.scrollTop = 0;       // what the browser does while the table is empty
        $rows.scrollTop = 0;
        await turn();
        expect([$above.scrollTop, $rows.scrollTop]).toEqual([120, 40]);
        expect(names(table)).toBe("acd");

        yui_table_set_data(table, ROWS);
        $above.scrollTop = 300;
        await turn();
        expect($above.scrollTop).toBe(300);
    });
});

describe("the focus of the keyboard", () => {
    const with_button = () => [
        ...columns(),
        {field: "act", title: "act", headerFilter: false, formatter: () => createElement2(["div", {}, [
            ["button", {class: "FIRST", type: "button"}, "one"],
            ["button", {class: "SECOND", type: "button"}, "two"]
        ]])}
    ];
    const row_of = (table, id) => table.getRows("active").find((row) => row.getIndex() === id).getElement();
    const with_rows = {on_row: () => {}, columns: with_button};

    test("stays on its row, and on its button, when the rows are replaced", async () => {
        const {table} = await build(with_rows);
        row_of(table, 2).focus();
        const $old = document.activeElement;
        expect($old).toBe(row_of(table, 2));
        yui_table_set_data(table, [{...ROWS[2]}, {...ROWS[1]}, {...ROWS[0]}]);
        await turn();
        expect($old.isConnected).toBe(false);
        expect(document.activeElement).toBe(row_of(table, 2));

        row_of(table, 3).querySelector(".SECOND").focus();
        yui_table_set_data(table, ROWS.map((row) => ({...row})));
        await turn();
        expect(document.activeElement).toBe(row_of(table, 3).querySelector(".SECOND"));
    });
    test("goes nowhere when its row is gone, and is not taken from where the reader is", async () => {
        const {table} = await build(with_rows);
        row_of(table, 2).focus();
        yui_table_set_data(table, [{...ROWS[0]}]);
        await turn();
        expect(document.activeElement).toBe(document.body);
        yui_table_set_data(table, ROWS.map((row) => ({...row})));
        await turn();
        expect(document.activeElement).toBe(document.body);

        const $box = document.body.appendChild(document.createElement("input"));
        row_of(table, 2).focus();
        yui_table_set_data(table, ROWS.map((row) => ({...row})));
        $box.focus();
        await turn();
        expect(document.activeElement).toBe($box);
    });
});

test("a row that a filter or another page draws first has one height, in all its cells", async () => {
    /*  A cell is as high as its text, once it is in the document  */
    const height = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetHeight");
    Object.defineProperty(HTMLElement.prototype, "offsetHeight", {configurable: true, get() {
        if(!this.isConnected) {
            return 0;
        }
        return this.classList.contains("tabulator-cell") ? 20 * (1 + Math.floor(this.textContent.length / 10)) : 400;
    }});
    try {
        const data = Array.from({length: 46}, (_, i) => ({
            id: i, name: `n${i}`, state: i < 40 ? "running" : "stopped", note: i < 40 ? "" : "x".repeat(25)}));
        const {table, $host} = await build({data, size: 25, settings: {resizableRows: false}, columns: () => [
            {field: "name", title: "name"},
            {field: "state", title: "state"},
            {field: "note", title: "note", cssClass: "yui-cell-wrap", variableHeight: true},
        ]});
        const heights = () => new Set(Array.from($host.querySelectorAll(".tabulator-row .tabulator-cell"))
            .map(($cell) => $cell.style.height));
        expect(heights()).toEqual(new Set(["20px"]));
        table.setHeaderFilterValue("state", "stopped");
        await turn();
        expect($host.querySelectorAll(".tabulator-row").length).toBe(6);
        expect(heights()).toEqual(new Set(["60px"]));

        table.setHeaderFilterValue("state", "");
        await turn();
        await table.setPage(2);
        await turn();
        expect($host.querySelectorAll(".tabulator-row").length).toBe(21);
        expect(heights()).toEqual(new Set(["20px", "60px"]));
    } finally {
        Object.defineProperty(HTMLElement.prototype, "offsetHeight", height);
    }
});

test("a long text shows its ellipsis: no cell is a flex box, the style centers it", async () => {
    const {$host} = await build();
    const $cells = Array.from($host.querySelectorAll(".tabulator-row .tabulator-cell"));
    expect($cells.length).toBeGreaterThan(0);
    expect($cells.filter(($cell) => $cell.style.display.includes("flex"))).toEqual([]);
    expect($host.matches(".tabulator.yui-table")).toBe(true);
    const css = readFileSync(join(import.meta.dirname, "yui_table.css"), "utf8");
    expect(css).toMatch(/\.tabulator\.yui-table \.tabulator-row \.tabulator-cell \{\s*align-content: center;/);
});

test("another language: titles, rows and chips; the filter of a chip follows its text", async () => {
    const {table, $host} = await build();
    chip($host, "state", "stopped").click();
    await turn();
    await i18next.changeLanguage("es");
    yui_table_language_changed(table);
    await turn();
    expect(names(table)).toBe("b");
    expect(table.getHeaderFilterValue("state")).toBe("Parado");
    expect($host.querySelector(".tabulator-col-title").textContent).toBe("nombre");
    const $chip = chip($host, "state", "Parado");
    expect($chip.getAttribute("title")).toBe("own. ver todas");
    $chip.click();
    await turn();
    expect(names(table)).toBe("abc");
});

test("a table made again on the same host: one press, one action; a destroyed one takes nothing", async () => {
    const $host = document.body.appendChild(document.createElement("div"));
    const rows = [];
    const opts = {on_row: (row) => rows.push(row.name)};
    const first = await build(opts, $host);
    yui_table_destroy(first.table);
    const second = await build(opts, $host);
    key($host.querySelector(".tabulator-row"), "Enter");
    expect(rows).toEqual(["a"]);

    expect(yui_table_destroy(second.table)).toBe(null);
    expect(yui_table_destroy(null)).toBe(null);
    yui_table_set_data(second.table, ROWS);
    expect(logged.filter((l) => l.level === "error").length).toBe(1);
    logged.length = 0;
});

test("a table destroyed before it is built is not built after", async () => {
    const $host = document.body.appendChild(document.createElement("div"));
    const gone = yui_table_create($host, {columns, data: ROWS});
    let built = 0;
    gone.on("tableBuilt", () => built++);
    yui_table_destroy(gone);
    $host.append("what the view shows now");
    await turn();
    await turn();
    expect(built).toBe(0);
    expect($host.textContent).toBe("what the view shows now");

    yui_table_destroy(yui_table_create($host, {columns, data: ROWS}));
    const {table} = await build({}, $host);
    expect($host.querySelectorAll(".tabulator-header").length).toBe(1);
    expect(names(table)).toBe("abc");
});

test("a table that another one replaces on its host before it is built takes no row", async () => {
    const $host = document.body.appendChild(document.createElement("div"));
    const first = yui_table_create($host, {columns, data: ROWS});
    tables.push(first);
    const {table} = await build({}, $host);
    expect(first.getData()).toEqual([]);
    expect(names(table)).toBe("abc");
});

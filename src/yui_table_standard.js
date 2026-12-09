/***********************************************************************
 *          yui_table_standard.js
 *
 *          THE STANDARD TABLE: what every table of an admin view has.
 *
 *          The rule (README, "Conventions" -> "A table: a filter on
 *          every column, the paginator always, the toolbar in one
 *          row"):
 *
 *          - a FILTER on every column that holds data;
 *          - the PAGINATOR at the bottom, always -- also when every
 *            row fits in one page -- with every row loaded in the
 *            browser (local pagination);
 *          - the toolbars above the table in ONE row, which scrolls
 *            sideways when it does not fit (`yui_toolbar()`).
 *
 *          Three calls do the table's half of it:
 *
 *              let table = new Tabulator($div, {
 *                  ...yui_tabulator_lang(t),
 *                  ...yui_table_paging({persist_id: "accounts"}),
 *                  columns: yui_table_filters(columns),
 *              });
 *              yui_table_wire(table, t, {persist_id: "accounts"});
 *
 *          THE ROWS PER PAGE ARE REMEMBERED, per table and per browser
 *          (localStorage, `yui_table_page_size:<persist_id>`): the table
 *          opens at the size the reader chose last time. The same
 *          `persist_id` goes to both calls: `yui_table_paging()` reads
 *          the size, `yui_table_wire()` writes it when the reader
 *          changes it. A table with no `persist_id` remembers nothing.
 *          A table that pages from the backend, and so does not take
 *          the standard paging, uses the two halves itself:
 *          `yui_table_restore_page_size()` and
 *          `yui_table_keep_page_size()`.
 *
 *          WHY THE PAGINATOR STAYS WHEN EVERYTHING FITS: the footer is
 *          where a reader looks for "how many", and a control that
 *          comes and goes with the number of rows is a control that
 *          has to be looked for. The table also has the same shape in
 *          every view, which is the point of a standard.
 *
 *          WHY EVERY ROW IS LOADED: a filter and a sort work on what
 *          the browser holds. With remote pages, a filter searches one
 *          page and a "not found" is a lie. The exception is a store
 *          of records that cannot be loaded whole (the records of a
 *          timeranger2 topic), and it pages from the backend on
 *          purpose.
 *
 *          A TREE table (`dataTree`) filters each column with
 *          `yui_tree_filter()`: Tabulator filters a tree from its roots,
 *          and a parent that fails hides the children that match.
 *
 *          The row count needs the key "rows" in the app (every app
 *          that shows a treedb table has it already), and "rows_one"
 *          for one row ("1 row", "1 fila"). A tree table counts its
 *          top rows: the children of an open row are not counted.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import i18next from "i18next";

import {
    log_error,
    log_warning,
    kw_get_local_storage_value,
    kw_set_local_storage_value,
} from "@yuneta/gobj-js";

import {yui_tabulator_name_filters} from "./yui_tabulator_i18n.js";
import {yui_table_filter_clear} from "./yui_table_filter_clear.js";


/*  Rows per page, and the sizes the selector offers. `true` is
 *  Tabulator's "All".  */
const YUI_TABLE_PAGE_SIZE = 25;
const YUI_TABLE_PAGE_SIZES = [25, 50, 100, true];

/*  The width a column with a text filter needs: the placeholder in the
 *  LONGEST locale ("filtrar columna...", ~18 characters). The same
 *  floor as the treedb topic table.  */
const YUI_TABLE_FILTER_MIN_WIDTH = 150;

/*  Formatters whose cell is a CONTROL, not data: nothing to filter.  */
const CONTROL_FORMATTERS = ["rowSelection", "handle", "responsiveCollapse", "buttonCross"];

/*  The word of the count of each table, and the number it goes with:
 *  what the ONE language binding of a table changes (bind_count_word).  */
const count_words = new WeakMap();

/*  Where the rows per page of each table are remembered, in
 *  localStorage: a fact about THAT browser, like the theme. The
 *  treedb editor (C_YUI_TREEDB_TOPIC_WITH_FORM) keeps its own key,
 *  one per topic, since 7.23.51.  */
const PAGE_SIZE_STORE_PREFIX = "yui_table_page_size:";


/***************************************************************
 *  The word of the row count, in the app's language and plural.
 ***************************************************************/
function rows_word(count)
{
    return i18next.t("rows", {count: count, defaultValue: count === 1 ? "row" : "rows"});
}

/***************************************************************
 *  The word of the count changes language with the table's locale:
 *  `yui_tabulator_relocalize()` installs a new language, and the
 *  binding asks the word again.
 *
 *  ONE binding per table. Tabulator keeps every binding it is given
 *  for the life of the table, and the counter runs on every page,
 *  filter, sort and data change: up to 7.32.17 each count added one,
 *  holding a span that was no longer on the page. The binding
 *  changes the word of the last count, the one on the page.
 *
 *  A table with no localize module has no binding: its word stays
 *  in the language it was drawn in.
 ***************************************************************/
function bind_count_word(table, $word, count)
{
    if(!table) {
        return;
    }
    let bound = count_words.get(table);
    if(bound) {
        bound.$word = $word;
        bound.count = count;
        return;
    }
    let localize = table.modules ? table.modules.localize : null;
    if(!localize || typeof localize.langBind !== "function") {
        return;
    }
    bound = {$word: $word, count: count};
    count_words.set(table, bound);
    localize.langBind("pagination|counter|rows", () => {
        bound.$word.textContent = rows_word(bound.count);
    });
}

/***************************************************************
 *  The row count of the footer.
 *
 *  Called by Tabulator with `this` = its pagination module, on
 *  every page, filter, sort and data change. It counts the rows the
 *  filters leave, all pages together (`getDataCount("active")`). With
 *  a filter on, it says both: the rows the filters leave of the rows
 *  the table holds (`getDataCount()`), "12 / 27 rows".
 *
 *  Both numbers come from the table. Tabulator's `total_rows` counts
 *  the rows on DISPLAY: in a tree table (`dataTree`) that is also the
 *  children of each open row, while the table holds its top rows
 *  only. Up to 7.32.17 the number came from `total_rows` and the word
 *  from the table, and a node opened with its 12 children said
 *  "13 fila". A tree table counts its top rows. `total_rows` is used
 *  only when the table cannot be asked.
 *
 *  The number is data. The word is the app's plural of "rows"
 *  (`rows_one` for one, `rows` for the others; i18next falls back to
 *  `rows` when the form is missing), for the number it goes with: the
 *  total when there are two. Up to 7.32.4 it was one word for every
 *  number, "1 filas".
 *
 *  Returns a DOM node, never a string: Tabulator puts a string in
 *  with `innerHTML`.
 ***************************************************************/
function rows_counter(page_size, current_row, current_page, total_rows)
{
    let table = (this && this.table) ? this.table : null;

    let $count = document.createElement("span");
    $count.className = "YUI_TABLE_COUNT";

    /*  With a filter on, both numbers: the rows it leaves of the rows
     *  the table holds ("12 / 27"). The status lines the apps kept under
     *  their tables said it that way, and this count replaces them.  */
    let shown = total_rows || 0;
    let all = shown;
    if(table && typeof table.getDataCount === "function") {
        try {
            shown = table.getDataCount("active");
            all = table.getDataCount();
        } catch(e) {
            log_warning(`yui_table_standard: the table cannot count its rows, ` +
                        `the count is Tabulator's display count: ${e}`);
            shown = total_rows || 0;
            all = shown;
        }
    }
    let $number = document.createElement("span");
    $number.className = "YUI_TABLE_COUNT_NUMBER";
    $number.textContent = (all > shown) ? `${shown} / ${all}` : String(shown);

    let $word = document.createElement("span");
    $word.className = "YUI_TABLE_COUNT_WORD";
    $word.textContent = rows_word(all);
    bind_count_word(table, $word, all);

    $count.appendChild($number);
    $count.appendChild(document.createTextNode(" "));
    $count.appendChild($word);
    return $count;
}

/***************************************************************
 *  A number of rows per page that a table can take: a whole number
 *  above 0, or `true` (Tabulator's "All").
 ***************************************************************/
function is_page_size(size)
{
    return size === true || (Number.isInteger(size) && size > 0);
}

/***************************************************************
 *  The Tabulator `settings` with the rows per page that the reader
 *  chose last time for the table `persist_id`.
 *
 *  The size is taken only when the selector of the table offers it
 *  (`paginationSizeSelector`, a list): a size kept from an older
 *  version of the table opens it at its default, as before anything
 *  was kept. A table with no list of sizes reads nothing: the reader
 *  had no way to choose one.
 *
 *  The settings are copied, never changed in place. With no
 *  `persist_id`, or no pagination, they are given back as they are.
 ***************************************************************/
function yui_table_restore_page_size(settings, persist_id)
{
    if(!persist_id || !settings || !settings.pagination) {
        return settings;
    }
    let sizes = settings.paginationSizeSelector;
    if(!Array.isArray(sizes)) {
        return settings;
    }
    let key = PAGE_SIZE_STORE_PREFIX + persist_id;
    let size = kw_get_local_storage_value(key, null, false);
    if(size === null) {
        return settings;
    }
    if(!is_page_size(size)) {
        log_warning(`yui_table_restore_page_size(): localStorage key "${key}" ` +
                    `holds no page size (${JSON.stringify(size)}): the table opens at its default`);
        return settings;
    }
    if(!sizes.includes(size)) {
        return settings;
    }
    return {...settings, paginationSize: size};
}

/***************************************************************
 *  Remember the rows per page of the table `persist_id` each time
 *  the reader changes them. Call it right after `new Tabulator()`.
 *
 *  Only a CHOICE is written. Tabulator also sends `pageSizeChanged`
 *  when it builds the table, with the size the table opens at.
 *  Written, that one would keep today's default in the browser for
 *  ever: a later change of the default would never reach anybody who
 *  had opened the table once. A size the reader picks is written,
 *  the default included: going back to it is a choice too.
 ***************************************************************/
function yui_table_keep_page_size(table, persist_id)
{
    if(!persist_id || !table || typeof table.on !== "function") {
        return;
    }
    let key = PAGE_SIZE_STORE_PREFIX + persist_id;

    /*  The options exist as soon as the constructor returns; the table
     *  is built later. With no size of its own, Tabulator works out
     *  one from the height, and its first announcement is that one.  */
    let opening = table.options ? table.options.paginationSize : undefined;
    let current = is_page_size(opening) ? opening : null;

    table.on("pageSizeChanged", (size) => {
        if(current === null) {
            current = size;
            return;
        }
        if(size === current) {
            return;
        }
        if(!is_page_size(size)) {
            log_error(`yui_table_keep_page_size(): table "${persist_id}": bad page size: ${size}`);
            return;
        }
        current = size;
        kw_set_local_storage_value(key, size);  // An error is logged by it
    });
}

/***************************************************************
 *  The pagination settings of a standard table.
 *
 *  opts:
 *      size        rows per page (default 25)
 *      sizes       what the selector offers (default [25, 50, 100, true])
 *      persist_id  the name under which the table remembers the size
 *                  the reader chooses (none: it remembers nothing).
 *                  The same name goes to `yui_table_wire()`, which
 *                  writes it. Unique in the app: two tables with the
 *                  same name share the size.
 *
 *  Spread them into the Tabulator settings. Local pagination: the
 *  host gives the table every row (`data` or `setData()`).
 ***************************************************************/
function yui_table_paging(opts)
{
    let o = opts || {};
    let size = o.size || YUI_TABLE_PAGE_SIZE;
    let sizes = Array.isArray(o.sizes) ? o.sizes.slice() : YUI_TABLE_PAGE_SIZES.slice();
    if(typeof size === "number" && !sizes.includes(size)) {
        sizes.unshift(size);
    }
    return yui_table_restore_page_size({
        pagination:             true,
        paginationMode:         "local",
        paginationSize:         size,
        paginationSizeSelector: sizes,
        paginationCounter:      rows_counter
    }, o.persist_id);
}

/***************************************************************
 *  The columns, each with its header filter.
 *
 *  A column gets a filter when it has a `field` and says nothing
 *  about one (`headerFilter` undefined):
 *
 *      - a tick (`formatter: "tickCross"`) gets a three-state tick:
 *        any, yes, no;
 *      - any other gets a text box ("like": a part of the value, in
 *        any case), and a minimum width for the box, unless the
 *        column sets `width` or `minWidth` itself.
 *
 *  A column that says something keeps it: its own filter, or
 *  `headerFilter: false` for a column whose cell is a control (a
 *  row of action buttons). A column with no field, or whose cell is
 *  a control by its formatter (the selection checkbox), gets none.
 *  The groups of columns are walked.
 *
 *  The definitions are copied, never changed in place.
 ***************************************************************/
function yui_table_filters(columns)
{
    if(!Array.isArray(columns)) {
        return columns;
    }
    return columns.map((column) => {
        if(!column || typeof column !== "object") {
            return column;
        }
        if(Array.isArray(column.columns)) {
            return {...column, columns: yui_table_filters(column.columns)};
        }
        if(!column.field || column.headerFilter !== undefined) {
            return column;
        }
        if(CONTROL_FORMATTERS.includes(column.formatter)) {
            return column;
        }
        if(column.formatter === "tickCross") {
            return {
                ...column,
                headerFilter:       "tickCross",
                headerFilterParams: {tristate: true}
            };
        }
        let filtered = {...column, headerFilter: "input"};
        if(filtered.width === undefined && filtered.minWidth === undefined) {
            filtered.minWidth = YUI_TABLE_FILTER_MIN_WIDTH;
        }
        return filtered;
    });
}

/***************************************************************
 *  The header filter of a column whose cell SHOWS something else
 *  than its value: a boolean drawn as "enabled", a time drawn as a
 *  date, a list drawn as names.
 *
 *  `text_of(data)` answers the text that the row shows in the
 *  column. The row passes when it holds the term, in any case. A
 *  plain text filter compares the VALUE, so "enabled" finds nothing
 *  in a column of `false`. The cell and the filter take their text
 *  from the same function, so the filter finds what the cell shows:
 *
 *      const time_text = (d) =>
 *          fmt_date_time(new Date(epoch_to_ms(d.time)), i18next.language);
 *
 *      {title: t("created"), field: "time",
 *       formatter: (cell) => time_text(cell.getData()),
 *       headerFilterFunc: yui_text_filter(time_text)}
 *
 *  fmt_date_time() formats a Date only, "" for anything else: handed
 *  the epoch, every row gives "" and a typed term hides them all.
 *  The README's example is run by yui_table_standard.test.js.
 *
 *  NOT for a column of STATES whose words hold one another: in
 *  Spanish "Habilitado" is inside "Deshabilitado", in English
 *  "Connected" inside "Disconnected", so a search of any part of the
 *  text cannot isolate one state. Compare from the start of each word
 *  there (the apps gui_agent and gui_treedb do), or give the column a
 *  list.
 *
 *  `yui_table_filters()` then gives the column its text box.
 ***************************************************************/
function yui_text_filter(text_of)
{
    return function(term, value, data) {
        let needle = String(term ?? "").trim().toLowerCase();
        if(!needle) {
            return true;
        }
        let text = "";
        try {
            text = String(text_of(data) ?? "");
        } catch(e) {
            text = "";
        }
        return text.toLowerCase().includes(needle);
    };
}

/***************************************************************
 *  The header filter of a column of a TREE table (`dataTree`).
 *
 *  `text_of(data)` answers the text that a row shows in the column.
 *  A row passes when its own text holds the term (in any case), or
 *  when the text of one of its descendants does.
 *
 *  Why the descendants: Tabulator filters a tree from its roots, and
 *  a parent that fails is hidden with all its children. A filter on
 *  the name of a yuno would hide every node, and the yunos with
 *  them. With this one the node stays, and Tabulator then filters
 *  its children with the same function (`dataTreeFilter`, on by
 *  default), so only the yunos that match are shown.
 *
 *  `child_field` is the table's `dataTreeChildField` ("_children").
 *
 *      {title: t("name"), field: "id",
 *       headerFilterFunc: yui_tree_filter((d) => d.label || d.host)}
 *
 *  `yui_table_filters()` then gives the column its text box.
 ***************************************************************/
function yui_tree_filter(text_of, child_field)
{
    let field = child_field || "_children";

    function matches(data, needle, depth)
    {
        if(!data || typeof data !== "object") {
            return false;
        }
        let text = "";
        try {
            text = String(text_of(data) ?? "");
        } catch(e) {
            text = "";
        }
        if(text.toLowerCase().includes(needle)) {
            return true;
        }
        /*  A guard against a cycle in data that is not a tree.  */
        if(depth > 32) {
            return false;
        }
        let children = data[field];
        if(!Array.isArray(children)) {
            return false;
        }
        return children.some((child) => matches(child, needle, depth + 1));
    }

    return function(term, value, data) {
        let needle = String(term ?? "").trim().toLowerCase();
        if(!needle) {
            return true;
        }
        return matches(data, needle, 0);
    };
}

/***************************************************************
 *  What the header filters need after the table is drawn.
 *
 *  Tabulator draws the filter boxes with no name, and draws them
 *  again on every rebuild of the columns: each one gets its name
 *  ("filter by column") and its ✕ (`yui_table_filter_clear()`).
 *
 *  With `opts.persist_id` (the name given to `yui_table_paging()`),
 *  it also remembers the rows per page the reader chooses
 *  (`yui_table_keep_page_size()`).
 *
 *  Call it right after `new Tabulator(...)`: the table announces
 *  `tableBuilt` later.
 ***************************************************************/
function yui_table_wire(table, t, opts)
{
    if(!table || typeof table.on !== "function") {
        return;
    }
    let o = opts || {};
    table.on("tableBuilt", () => {
        yui_tabulator_name_filters(table, t);
        yui_table_filter_clear(table);
    });
    table.on("columnsLoaded", () => {
        yui_tabulator_name_filters(table, t);
    });
    yui_table_keep_page_size(table, o.persist_id);
}

export {
    YUI_TABLE_PAGE_SIZE,
    YUI_TABLE_PAGE_SIZES,
    YUI_TABLE_FILTER_MIN_WIDTH,
    yui_table_paging,
    yui_table_filters,
    yui_text_filter,
    yui_tree_filter,
    yui_table_wire,
    yui_table_restore_page_size,
    yui_table_keep_page_size,
};

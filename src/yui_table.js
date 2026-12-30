/***********************************************************************
 *          yui_table.js
 *
 *      A whole table of a view: yui_table_create() makes the Tabulator
 *      with the standard table (yui_table_standard.js: a filter on every
 *      column, the paginator always, the rows per page remembered) and
 *      with what Tabulator does not do:
 *
 *        - NEW ROWS KEEP THE PLACE. yui_table_set_data() replaces the
 *          rows, and the page, the filters and the scroll stay: the
 *          scroll of the rows and that of every box above the table. So
 *          does the focus of the keyboard, also when the table takes a
 *          new size: the row with the same `index` (`id`, unless the
 *          settings say another one) takes it back.
 *        - THE TABLE TAKES THE SIZE OF ITS BOX, also in a window that the
 *          reader resizes, and when it was made in a hidden tab (it
 *          measures 0 there, and drew no row until the browser window
 *          changed size).
 *        - A TAG FILTERS ITS COLUMN. A tag (`.tag`) that a formatter
 *          draws in a column with a text or a yes/no filter is a chip: a
 *          press shows only the rows with that value, a second one shows
 *          every row again.
 *        - A CHIP OF THE SUMMARY above the table does the same, with one
 *          filter or several (yui_summary_chip()).
 *        - A ROW OPENS ITS RECORD, with a press or with Enter: each
 *          column with its title and its whole value, in a window. The
 *          press never paints the row.
 *
 *      A formatter returns DOM, never a string: Tabulator puts a string
 *      in with innerHTML, and a tag inside one is no chip.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {t} from "i18next";
import {TabulatorFull as Tabulator} from "tabulator-tables";

import {createElement2, log_error, log_warning} from "@yuneta/gobj-js";

import {yui_tabulator_lang, yui_tabulator_relocalize} from "./yui_tabulator_i18n.js";
import {yui_table_paging, yui_table_filters, yui_table_wire} from "./yui_table_standard.js";
import {yui_window_open} from "./yui_window_open.js";
import {text_node} from "./yui_text.js";
import {yui_tabulator_cancel_build} from "./yui_tabulator_build.js";

import "./yui_table.css";

/*  table -> what it needs and Tabulator does not keep  */
const STATE = new WeakMap();
/*  $host -> the state of the last table made in it: a table made again in
 *  a host takes away the listeners of the one before, destroyed or not  */
const HOST_STATE = new WeakMap();

const CHIP = ".yui-filter-chip[data-field]";
const SUMMARY_CHIP = ".yui-summary-chip[data-filters]";
const CONTROLS = "button, a, input, select, textarea, label";
const FOCUSABLE = "button, a, input, select, textarea, [tabindex]";

/*  The color classes of a tag of Bulma  */
const COLOR_CLASS = /^is-(primary|link|info|success|warning|danger|dark|light|white|black)$/;

/***************************************************************
 *  A listener of a table, taken off with it
 ***************************************************************/
function listen(state, $el, type, fn, capture)
{
    $el.addEventListener(type, fn, capture);
    state.listeners.push([$el, type, fn, capture]);
}

function release(state)
{
    state.released = true;
    for(const [$el, type, fn, capture] of state.listeners) {
        $el.removeEventListener(type, fn, capture);
    }
    state.listeners = [];
    if(state.observer) {
        state.observer.disconnect();
        state.observer = null;
    }
    if(state.frame) {
        cancelAnimationFrame(state.frame);
        state.frame = 0;
    }
}

/***************************************************************
 *  The header filter of a column, as text: "" with none
 ***************************************************************/
function filter_text(table, field)
{
    if(!table.getColumn(field)) {
        return "";
    }
    return String(table.getHeaderFilterValue(field) ?? "");
}

function is_filtered_by(table, filters)
{
    const fields = Object.keys(filters);
    return fields.length > 0 && fields.every((field) => {
        const value = String(filters[field]);
        return value !== "" && filter_text(table, field) === value;
    });
}

/***************************************************************
 *  Filter by `filters` ({field: value}); when the table already
 *  does, clear them
 ***************************************************************/
function toggle_filters(table, filters)
{
    const clear = is_filtered_by(table, filters);
    for(const field of Object.keys(filters)) {
        const column = table.getColumn(field);
        if(!column || !column.getDefinition().headerFilter) {
            log_warning(`yui_table: no header filter on the column '${field}'`);
            continue;
        }
        const value = String(filters[field]);
        if(column.getDefinition().headerFilter === "tickCross") {
            table.setHeaderFilterValue(field, clear ? null : value === "true");
        } else {
            table.setHeaderFilterValue(field, clear ? "" : value);
        }
    }
}

/***************************************************************
 *  A chip pressed or not: its name says what a press does, and a
 *  pressed one is solid blue, whatever its color (it comes back)
 ***************************************************************/
function mark_chip($chip, $tags, label, pressed)
{
    const action = pressed ? "show every row again" : "show only the rows with this value";
    const own = $chip.getAttribute("data-own-title") || "";
    $chip.setAttribute("aria-pressed", pressed ? "true" : "false");
    $chip.setAttribute("title", own ? `${own}. ${t(action)}` : t(action));
    $chip.setAttribute("aria-label", `${label}: ${t(action)}`);
    $chip.classList.toggle("is-pressed", pressed);
    for(const $tag of $tags) {
        if(!$tag.hasAttribute("data-colors")) {
            $tag.setAttribute("data-colors",
                Array.from($tag.classList).filter((c) => COLOR_CLASS.test(c)).join(" "));
        }
        const colors = $tag.getAttribute("data-colors").split(" ").filter(Boolean);
        $tag.classList.remove("is-link", ...colors);
        $tag.classList.add(...(pressed ? ["is-link"] : colors));
        $tag.classList.toggle("yui-chip-pressed", pressed);
    }
}

function mark_filter_chip(table, $chip)
{
    const filters = {[$chip.getAttribute("data-field")]: $chip.getAttribute("data-value")};
    mark_chip($chip, [$chip], String($chip.textContent || "").trim(), is_filtered_by(table, filters));
}

function filters_of($chip)
{
    return JSON.parse($chip.getAttribute("data-filters"));    // written by yui_summary_chip()
}

/***************************************************************
 *  The chips on screen follow the filters of the table
 ***************************************************************/
function refresh_chips(table, state)
{
    for(const $chip of state.$host.querySelectorAll(CHIP)) {
        mark_filter_chip(table, $chip);
    }
    if(!state.$summary) {
        return;
    }
    for(const $chip of state.$summary.querySelectorAll(SUMMARY_CHIP)) {
        const $tags = $chip.classList.contains("tag") ? [$chip] : Array.from($chip.querySelectorAll(".tag"));
        mark_chip($chip, $tags, $chip.getAttribute("data-label") || "",
            state.built && is_filtered_by(table, filters_of($chip)));
    }
}

/***************************************************************
 *  The formatter of a filtered column: each tag it draws, with a
 *  text and no control in it or around it, becomes a chip. A text
 *  filter looks for the text of the tag, a yes/no one for the value.
 ***************************************************************/
function chip_column(column)
{
    if(Array.isArray(column.columns)) {
        return {...column, columns: column.columns.map(chip_column)};
    }
    const by_text = column.headerFilter === "input";
    if(!column.field || typeof column.formatter !== "function" ||
            !(by_text || column.headerFilter === "tickCross")) {
        return column;
    }
    const formatter = column.formatter;
    return {
        ...column,
        formatter: function(cell, params, on_rendered) {
            const $out = formatter(cell, params, on_rendered);
            if($out && typeof $out === "object" && $out.nodeType === 1) {
                make_chips(cell, $out, by_text);
            }
            return $out;
        }
    };
}

function make_chips(cell, $out, by_text)
{
    const $tags = Array.from($out.querySelectorAll(".tag"));
    if($out.classList.contains("tag")) {
        $tags.unshift($out);
    }
    for(const $tag of $tags) {
        const text = String($tag.textContent || "").trim();
        if(!text || text === "—" || $tag.closest(CONTROLS) || $tag.querySelector(CONTROLS)) {
            continue;
        }
        if($tag.hasAttribute("title")) {
            $tag.setAttribute("data-own-title", $tag.getAttribute("title"));
        }
        $tag.classList.add("yui-filter-chip");
        $tag.setAttribute("data-field", cell.getColumn().getField());
        $tag.setAttribute("data-value", by_text ? text : String(cell.getValue() === true));
        $tag.setAttribute("role", "button");
        $tag.setAttribute("tabindex", "0");
        mark_filter_chip(cell.getTable(), $tag);
    }
}

/***************************************************************
 *  The columns as the table takes them. A function gives them again
 *  with the titles of another language.
 ***************************************************************/
function table_columns(columns)
{
    const list = (typeof columns === "function") ? columns() : columns;
    return yui_table_filters(list || []).map(chip_column);
}

/***************************************************************
 *  A row that opens something is a control: Tab reaches it, and it
 *  says which row it is and what it opens
 ***************************************************************/
function name_row($row, name, action)
{
    $row.classList.add("yui-row-opens");
    $row.setAttribute("tabindex", "0");
    $row.setAttribute("title", action);
    $row.setAttribute("aria-label", name ? `${name}: ${action}` : action);
}

/***************************************************************
 *  The record of a row in a window: each column with a title, and
 *  the whole value of its cell. A cell that shows the start of its
 *  value (a hash) has the whole one in a `title`.
 ***************************************************************/
function open_record(record, row)
{
    let items = [];
    for(const cell of row.getCells()) {
        const column = cell.getColumn();
        if(!column.getField()) {
            continue;
        }
        const $title = column.getElement().querySelector(".tabulator-col-title");
        const name = String(($title && $title.textContent) || "").trim();
        if(!name) {
            continue;
        }
        const $cell = cell.getElement();
        let text = String($cell.textContent || "").trim();
        for(const $titled of $cell.querySelectorAll("[title]:not(.yui-filter-chip)")) {
            const whole = $titled.getAttribute("title");
            const start = text.replace(/(…|\.\.\.)$/, "");
            if(whole.length > text.length && start && whole.startsWith(start)) {
                text = whole;
            }
        }
        items.push(
            ["dt", {class: "yui-record-name has-text-weight-semibold", "data-field": column.getField()},
                text_node(name)],
            ["dd", {class: "yui-record-value"}, text_node(text || "—")]
        );
    }
    const cls = record.logical_class || "ROW_RECORD";
    const $box = createElement2(["div", {class: `${cls}_BOX`}, [
        ["dl", {class: `${cls} yui-record`}, items]
    ]]);
    yui_window_open(record.gobj, $box, {
        logical_class: `${cls}_WINDOW`,
        title_prefix:  record.title_of ? String(record.title_of(row.getData()) ?? "") : "",
        title:         "the record",
        width:         record.width || 640,
    });
}

/***************************************************************
 *  With a column of `variableHeight`, each layout of Tabulator (6.7.1)
 *  measures every row, also the ones of other pages, that have no cell
 *  yet: they get no height, they count as measured, and when they are
 *  drawn each cell keeps its own height. Measure them here.
 ***************************************************************/
function measure_rows(table)
{
    for(const row of table.getRows("visible")) {
        const $cell = row.getElement().querySelector(".tabulator-cell");
        if($cell && !$cell.style.height && "normalizeHeight" in row) {     // not in a row of totals
            row.normalizeHeight();
        }
    }
}

/***************************************************************
 *  The table draws again when its box takes a new size, and when it
 *  comes into sight: Tabulator does it only when the browser window
 *  changes size. One redraw a frame, in its place (the page and the
 *  scroll stay); a size that its own drawing gave is not a new one.
 ***************************************************************/
function follow_box(table, state)
{
    if(typeof ResizeObserver === "undefined") {
        return;
    }
    const $host = state.$host;
    const size_of = () => `${$host.clientWidth}x${$host.clientHeight}`;
    let size = "";
    let hidden = !($host.isConnected && $host.offsetWidth > 0);

    table.on("renderComplete", function() {
        size = size_of();
    });
    state.observer = new ResizeObserver(function(entries) {
        if(entries[entries.length - 1].contentRect.width <= 0) {
            hidden = true;
            return;
        }
        if(!state.built || state.frame || (!hidden && size_of() === size)) {
            return;
        }
        hidden = false;
        state.frame = requestAnimationFrame(function() {
            state.frame = 0;
            const focus = hold_focus(table, $host);
            table.redraw();
            release_focus(table, focus);
            size = size_of();
        });
    });
    state.observer.observe($host);
}

/***************************************************************
 *  While the rows are replaced the table is empty for a moment, and
 *  a layout then cuts the scroll of each box above it. Each one cut
 *  gets its place back, before the browser paints; one that the
 *  reader moved further down stays.
 ***************************************************************/
function hold_place($host)
{
    let boxes = [];
    let hold = ($box) => {
        if($box && $box.scrollTop > 0 && !boxes.some((b) => b.$box === $box)) {
            boxes.push({$box, top: $box.scrollTop, left: $box.scrollLeft});
        }
    };
    for(let $e = $host.parentElement; $e; $e = $e.parentElement) {
        hold($e);
    }
    hold(document.scrollingElement);
    const $rows = $host.querySelector(".tabulator-tableholder");
    if($rows && ($rows.scrollTop > 0 || $rows.scrollLeft > 0)) {
        boxes.push({$box: $rows, top: $rows.scrollTop, left: $rows.scrollLeft});
    }
    return boxes;
}

function release_place(boxes)
{
    for(const {$box, top, left} of boxes) {
        if($box.scrollTop < top) {
            $box.scrollTop = top;
        }
        if($box.scrollLeft < left) {
            $box.scrollLeft = left;
        }
    }
}

/***************************************************************
 *  A drawing takes the rows out, and the focus goes with them, to
 *  <body>. Where it is before: null out of the rows, or in a row with
 *  no index. `nth` is the control of its cell; -1 the row itself.
 ***************************************************************/
function hold_focus(table, $host)
{
    const $had = document.activeElement;
    const $row = ($had && $host.contains($had)) ? $had.closest(".tabulator-row") : null;
    const row = $row ? table.getRows("active").find((r) => r.getElement() === $row) : null;
    const index = row ? row.getIndex() : undefined;
    if(index === undefined || index === null) {
        return null;
    }
    const $cell = $had.closest(".tabulator-cell");
    return {
        index: index,
        field: $cell ? $cell.getAttribute("tabulator-field") : null,
        nth:   $cell ? Array.from($cell.querySelectorAll(FOCUSABLE)).indexOf($had) : -1
    };
}

/***************************************************************
 *  The same control of the same row takes the focus back, or its row
 *  when the control is gone; not when the reader is on something, nor
 *  when the row is not on the screen
 ***************************************************************/
function release_focus(table, held)
{
    if(!held || (document.activeElement && document.activeElement !== document.body)) {
        return;
    }
    const row = table.getRows("active").find((r) => r.getIndex() === held.index);
    const $row = row ? row.getElement() : null;
    if(!$row || !$row.isConnected) {
        return;
    }
    const cell = (held.nth >= 0 && held.field) ? row.getCell(held.field) : null;
    const $control = cell ? cell.getElement().querySelectorAll(FOCUSABLE)[held.nth] : null;
    ($control || $row).focus({preventScroll: true});
}

/***************************************************************
 *  Make a table in `$host`. opts:
 *
 *      columns     Tabulator columns, or a function that gives them (it
 *                  is called again when the language changes). Each one
 *                  gets its filter, unless it says `headerFilter`.
 *      data        the rows, when there are some already
 *      persist_id  the name that keeps the rows per page
 *      size, sizes the rows per page, as in yui_table_paging()
 *      max_height  a CSS height; by default the table takes its box
 *      row_class   a logical class for each row
 *      $summary    the element with the chips of yui_summary_chip()
 *      record      a press on a row opens its record in a window:
 *                      gobj           the view, which owns the window
 *                      logical_class  X: X_WINDOW and X_BOX (ROW_RECORD)
 *                      title_of(data) the name of the row
 *                      width          px (640)
 *      on_row      on_row(data): a press on a row does this instead (the
 *                  view sends itself an event)
 *      row_action  an i18n KEY: what a press on a row does
 *                  ("open the record of this row")
 *      settings    more Tabulator options
 *
 *  Returns the Tabulator table. Its rows go in with
 *  yui_table_set_data(), and it goes with yui_table_destroy().
 ***************************************************************/
function yui_table_create($host, opts = {})
{
    const record = opts.record || null;
    const with_rows = !!(record || opts.on_row);
    const settings = opts.settings || {};
    let state = {
        $host:     $host,
        $summary:  opts.$summary || null,
        columns:   opts.columns,
        built:     false,
        pending:   opts.data || null,
        listeners: [],
        observer:  null,
        frame:     0,
        released:  false,
    };
    const before = HOST_STATE.get($host);
    if(before) {
        release(before);
    }
    HOST_STATE.set($host, state);
    $host.classList.add("yui-table");       // yui_table.css

    const table = new Tabulator($host, {
        layout:         "fitDataFill",
        selectableRows: false,
        maxHeight:      opts.max_height || "100%",
        /*  Every row of the page is drawn: the virtual renderer draws none
         *  in a hidden tab, where it measures 0  */
        renderVertical: "basic",
        autoResize:     false,      // follow_box()
        columnDefaults: {headerHozAlign: "left"},   // no vertAlign: a flex cell shows no ellipsis
        placeholder:    () => createElement2(
            ["span", {class: "TABLE_EMPTY yui-text-quiet", i18n: "no rows"}, t("no rows")]),
        ...yui_tabulator_lang(t),
        ...yui_table_paging({size: opts.size, sizes: opts.sizes, persist_id: opts.persist_id}),
        ...settings,
        columns:        table_columns(opts.columns),
        rowFormatter:   function(row) {
            const $row = row.getElement();
            if(opts.row_class) {
                $row.classList.add(opts.row_class);
            }
            if(with_rows) {
                const name = record && record.title_of ? String(record.title_of(row.getData()) ?? "") : "";
                name_row($row, name, t(opts.row_action || "open the record of this row"));
            }
            if(typeof settings.rowFormatter === "function") {
                settings.rowFormatter(row);
            }
        },
    });
    STATE.set(table, state);
    yui_table_wire(table, t, {persist_id: opts.persist_id});

    table.on("tableBuilt", function() {
        state.built = true;
        const rows = state.pending;
        state.pending = null;
        if(rows && !state.released) {
            yui_table_set_data(table, rows);
        }
    });
    table.on("renderComplete", function() {
        if(!state.released) {
            refresh_chips(table, state);
            measure_rows(table);
        }
    });
    follow_box(table, state);

    /*  In the capture phase, before the row: a press on a chip is not a
     *  press on its row  */
    listen(state, $host, "click", function(evt) {
        const $chip = evt.target.closest(CHIP);
        if($chip) {
            evt.stopPropagation();
            toggle_filters(table, {[$chip.getAttribute("data-field")]: $chip.getAttribute("data-value")});
            if($chip.isConnected) {
                $chip.focus({preventScroll: true});     // the rows were taken out and put back
            }
        }
    }, true);
    listen(state, $host, "keydown", function(evt) {
        const $el = evt.target;
        const is_chip = $el.matches(CHIP);
        if((evt.key === "Enter" && (is_chip || $el.matches(".yui-row-opens"))) || (evt.key === " " && is_chip)) {
            evt.preventDefault();
            evt.stopPropagation();
            $el.click();
        }
    }, true);
    if(state.$summary) {
        listen(state, state.$summary, "click", function(evt) {
            const $chip = evt.target.closest(SUMMARY_CHIP);
            if($chip && state.built) {
                toggle_filters(table, filters_of($chip));
            }
        }, false);
    }
    if(with_rows) {
        table.on("rowClick", function(evt, row) {
            if(evt.target.closest(CONTROLS)) {
                return;
            }
            if(opts.on_row) {
                opts.on_row(row.getData());
            } else {
                open_record(record, row);
            }
        });
    }
    return table;
}

/***************************************************************
 *  Replace the rows: the page, the filters, the scroll and the focus
 *  stay
 ***************************************************************/
function yui_table_set_data(table, rows)
{
    const state = STATE.get(table);
    if(!state) {
        log_error("yui_table_set_data(): not a table of yui_table_create(), or a destroyed one");
        return;
    }
    if(!state.built) {
        state.pending = rows || [];     // Tabulator takes no data yet
        return;
    }
    const boxes = hold_place(state.$host);
    const focus = hold_focus(table, state.$host);
    table.replaceData(rows || []).then(function() {
        release_place(boxes);
        if(!state.released) {
            release_focus(table, focus);
        }
    }).catch(function(e) {
        if(!state.released) {
            log_error(`yui_table_set_data(): ${e}`);
        }
    });
}

/***************************************************************
 *  The chips of a row in the column `field`
 ***************************************************************/
function chips_of(row, field)
{
    const cell = row.getCell(field);
    return cell ? Array.from(cell.getElement().querySelectorAll(CHIP)) : [];
}

/***************************************************************
 *  Where a filter that is the text of a chip shows: the row and the
 *  place of the chip in its cell, or null (a text that was typed)
 ***************************************************************/
function chip_place(table, filter)
{
    for(const row of table.getRows("active")) {
        const index = chips_of(row, filter.field)
            .findIndex(($chip) => $chip.getAttribute("data-value") === String(filter.value));
        if(index >= 0) {
            return {row, index};
        }
    }
    return null;
}

/***************************************************************
 *  The language changed: the texts of Tabulator, the titles, the
 *  rows and the chips. The filters stay; the one of a chip looks for
 *  its text in the new language.
 ***************************************************************/
function yui_table_language_changed(table)
{
    const state = STATE.get(table);
    if(!state) {
        log_error("yui_table_language_changed(): not a table of yui_table_create(), or a destroyed one");
        return;
    }
    if(!state.built) {
        return;     // it is built with the language of now
    }
    const filters = table.getHeaderFilters().map((f) => ({
        field: f.field, value: f.value, place: chip_place(table, f)
    }));
    yui_tabulator_relocalize(table, t);
    table.setColumns(table_columns(state.columns));
    for(const filter of filters) {
        let value = filter.value;
        if(filter.place && typeof value === "string") {
            /*  A row out of sight (another page, a hidden tab) holds the cells
             *  of before until it is drawn: made here as a draw does  */
            filter.place.row._getSelf().initialize(true);
            const $chip = chips_of(filter.place.row, filter.field)[filter.place.index];
            value = $chip ? $chip.getAttribute("data-value") : value;
        }
        table.setHeaderFilterValue(filter.field, value);
    }
    table.redraw(true);
    refresh_chips(table, state);
}

/***************************************************************
 *  Destroy a table. Returns null:
 *      priv.table = yui_table_destroy(priv.table);
 ***************************************************************/
function yui_table_destroy(table)
{
    const state = table ? STATE.get(table) : null;
    if(state) {
        release(state);
        if(HOST_STATE.get(state.$host) === state) {
            HOST_STATE.delete(state.$host);
        }
        STATE.delete(table);
        yui_tabulator_cancel_build(table);
        table.destroy();
    }
    return null;
}

/***************************************************************
 *  The createElement2() description of a chip of the summary of a
 *  table: a press filters the table by `filters` ({field: value}, the
 *  text that the filter of the column looks for), another one clears
 *  them.
 *
 *      cls      its logical class, and its look: "tag is-success
 *               is-light", or "tags" for a group of tags
 *      label    its name for a reader, already in the language
 *      content  what it shows
 *
 *  Its element goes in the `$summary` of the table.
 ***************************************************************/
function yui_summary_chip(cls, filters, label, content)
{
    const action = "show only the rows with this value";
    return ["button", {
        class: `${cls} yui-summary-chip`,
        type: "button",
        "data-filters": JSON.stringify(filters),
        "data-label": label,
        "aria-pressed": "false",
        title: t(action),
        "aria-label": `${label}: ${t(action)}`
    }, content];
}

/***************************************************************
 *  The view drew its summary again: its chips follow the filters
 ***************************************************************/
function yui_summary_refresh(table)
{
    const state = STATE.get(table);
    if(state) {
        refresh_chips(table, state);
    }
}

export {
    yui_table_create,
    yui_table_set_data,
    yui_table_language_changed,
    yui_table_destroy,
    yui_summary_chip,
    yui_summary_refresh,
};

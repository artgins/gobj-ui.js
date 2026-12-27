/***********************************************************************
 *          c_yui_treedb_topic_with_form.js
 *
 *          Table of TreeDB topic with FORM for editing
 *
 *          Copyright (c) 2025-2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/

import {
    SDATA,
    SDATA_END,
    data_type_t,
    event_flag_t,
    gclass_create,
    log_error,
    gobj_read_pointer_attr,
    gobj_subscribe_event,
    gobj_unsubscribe_event,
    gobj_parent,
    sprintf,
    gobj_read_attr,
    json_deep_copy,
    createElement2,
    gobj_send_event,
    gobj_post_event,
    clean_name,
    is_array,
    is_string,
    is_object,
    str_in_list,
    getPositionRelativeToBody,
    treedb_get_field_desc,
    treedb_decoder_fkey,
    empty_string,
    is_date,
    kwid_find_one_record,
    treedb_hook_data_size,
    parseBoolean,
    json_size,
    trace_msg,
    log_warning,
    kwid_get_ids,
    gobj_create_pure_child,
    gobj_start,
    gobj_create_service,
    gobj_is_destroying,
    gobj_stop,
    gobj_destroy,
    gobj_is_running,
    gclass_find_by_name,
    gobj_write_attr,
    gobj_read_bool_attr,
    gobj_read_integer_attr,
    gobj_read_str_attr,
    gobj_write_bool_attr,
    gobj_publish_event,
    gobj_command,
    gobj_name,
    gobj_short_name,
    refresh_language,
    version_cmp,
} from "@yuneta/gobj-js";

import {
    yui_shell_confirm_yesnocancel,
    yui_shell_confirm_danger,
    yui_shell_confirm_ok,
    yui_shell_show_modal,
} from "./shell_modals.js";

import {
    yui_shell_of,
} from "./c_yui_shell.js";

import {register_c_yui_form, svg_error_text} from "./c_yui_form.js";
import {register_c_yui_json} from "./c_yui_json.js";
import {attach_clear} from "./yui_inputs.js";

import {yui_tabulator_lang, yui_tabulator_relocalize,
        yui_tabulator_name_filters,
        yui_tabulator_name_row_selects,
        yui_tabulator_name_editor} from "./yui_tabulator_i18n.js";
import {yui_tabulator_keep_edit_on_redraw, yui_tabulator_close_editor} from "./yui_tabulator_edit.js";
import {yui_tabulator_cancel_build} from "./yui_tabulator_build.js";

import {
    yui_selection_column,
    yui_selection_settings,
    yui_selection_bar,
    yui_selected_rows,
    yui_row_ids,
    yui_rows_by_ids,
    yui_clear_selection,
} from "./yui_table_select.js";

import {yui_table_filter_clear} from "./yui_table_filter_clear.js";
import {
    yui_icon_is_defined,
    yui_icons_is_svg_field,
    yui_svg_icon_element
} from "./lib_icons.js";
import {row_matches} from "./yui_row_search.js";
import {col_is_e2e, e2e_columns, e2e_mask} from "./treedb_e2e.js";

import i18next, {t} from "i18next";
import {safe_locale} from "./yui_date_text.js";

import {yui_toolbar, yui_toolbar_icon} from "./yui_toolbar.js";

import {
    plan_treedb_writes, READONLY_FORM_TOOLBAR, col_goes_back_to_treedb,
    instance_keys_of
} from "./treedb_write_plan.js";
import {
    yui_file_read, yui_files_manifest, yui_file_id_label, yui_file_size_label
} from "./yui_file_field.js";
import {
    yui_asset_ids, yui_asset_element, yui_asset_open_link, yui_asset_release
} from "./yui_asset.js";
import {delete_impact} from "./delete_impact.js";
import {find_by_id} from "./yui_selector.js";
import {parse_json_field} from "./form_json_field.js";

import "./c_yui_treedb_topic_with_form.css";
import {yui_shell_show_error} from "./shell_modals.js";
import {set_toolbar_busy} from "./form_busy.js";
import "./tabulator.css";
import {cell_text, hook_cell_spec} from "./table_cell_text.js";

import { TabulatorFull as Tabulator } from "tabulator-tables";
import {text_node, text_list_item_formatter} from "./yui_text.js";
import {yui_csv_downloader} from "./yui_csv.js";
import {time_value_to_text} from "./form_time_value.js";

/***************************************************************
 *              Constants
 ***************************************************************/
const GCLASS_NAME = "C_YUI_TREEDB_TOPIC_WITH_FORM";

/*
 *  Where the reader's page size is remembered.
 *
 *  In localStorage and not in a persistent attr: how many rows somebody
 *  wants in front of them is a fact about THAT browser, not about the
 *  yuno, and a library gclass cannot assume the host app wired the
 *  persistence functions. Same reasoning as `C_YUI_GOBJ_TREE_JS` and
 *  `C_YUI_JSON`.
 *
 *  Keyed by the gobj name, which the host builds as `<view>?<topic>`, so
 *  the size is remembered PER TOPIC. That is the useful grain: a topic of
 *  5891 devices and one of 22 do not want the same page.
 */
const PAGE_SIZE_STORE_PREFIX = "yui_treedb_page_size:";

/************************************************************
 *  The size the reader left, or null when there is none.
 *  `true` is Tabulator's "All" and it round-trips as the boolean:
 *  JSON.parse gives it back as one, and a string "true" would be
 *  read by Tabulator as a size of NaN.
 ************************************************************/
function load_page_size(gobj)
{
    try {
        let raw = window.localStorage.getItem(
            PAGE_SIZE_STORE_PREFIX + gobj_name(gobj)
        );
        if(raw === null) {
            return null;
        }
        let size = JSON.parse(raw);
        if(size === true) {
            return true;
        }
        if(typeof size === "number" && size > 0) {
            return size;
        }
        return null;
    } catch(e) {
        /*  localStorage unavailable (private mode) or a value somebody
         *  else wrote: the table opens at its default size, which is
         *  the same thing that happened before it was remembered.  */
        return null;
    }
}

/************************************************************
 *
 ************************************************************/
function save_page_size(gobj, size)
{
    try {
        window.localStorage.setItem(
            PAGE_SIZE_STORE_PREFIX + gobj_name(gobj),
            JSON.stringify(size)
        );
    } catch(e) {
        // localStorage unavailable (private mode) — non-fatal
    }
}

/***************************************************************
 *              Data
 ***************************************************************/
const attrs_table = [
/*---------------- Public Attributes ----------------*/
SDATA(data_type_t.DTP_POINTER,  "subscriber",           0,  null,   "Subscriber of output events"),
SDATA(data_type_t.DTP_STRING,   "treedb_name",          0,  null,   "Remote service treedb name"),
SDATA(data_type_t.DTP_STRING,   "topic_name",           0,  null,   "Topic name"),
SDATA(data_type_t.DTP_POINTER,  "desc",                 0,  null,   "Description of topics"),

/*---------------- Edition Mode ----------------*/
SDATA(data_type_t.DTP_BOOLEAN,  "readonly",             0,  false,  "The topic cannot be written: no edition mode, no new/delete/paste, no in-row icons, and the record form opens without its save toolbar. Set it when the treedb is not the master of its tranger (only the master can write; the yuno refuses otherwise), or when the user lacks the authz"),
SDATA(data_type_t.DTP_BOOLEAN,  "with_edition_mode",    0,  true,   "Enable EDITION mode showing EDIT Button toolbar"),
SDATA(data_type_t.DTP_BOOLEAN,  "with_new_button",      0,  true,   "Button toolbar NEW"),
SDATA(data_type_t.DTP_BOOLEAN,  "with_delete_button",   0,  true,   "Button toolbar DELETE"),
SDATA(data_type_t.DTP_BOOLEAN,  "with_copy_button",     0,  true,   "Button toolbar COPY"),
SDATA(data_type_t.DTP_BOOLEAN,  "with_paste_button",         0,  true,   "Button toolbar PASTE"),
SDATA(data_type_t.DTP_BOOLEAN,  "form_waits_for_answer",     0,  false,  "The form stays open (busy) after a Save until the host answers EV_WRITE_DONE (close) or EV_WRITE_REFUSED (stay open on what was typed). Off: the form closes when the write is published, whatever the backend says. The host must echo the `form_write` serial of EV_CREATE_RECORD / EV_UPDATE_RECORD; C_YUI_TREEDB_TOPICS does"),
SDATA(data_type_t.DTP_BOOLEAN,  "with_refresh_button",       0,  true,   "Button toolbar REFRESH"),
SDATA(data_type_t.DTP_BOOLEAN,  "with_search_button",        0,  true,   "Button toolbar SEARCH"),
SDATA(data_type_t.DTP_BOOLEAN,  "with_schema_button",        0,  true,   "Button toolbar SCHEMA (show the topic's desc)"),
SDATA(data_type_t.DTP_BOOLEAN,  "with_columns_button",       0,  true,   "Button toolbar COLUMNS (choose which columns the table shows)"),
SDATA(data_type_t.DTP_BOOLEAN,  "with_json_button",          0,  true,   "Button toolbar RAW JSON (the table's records as json, with the metadata of each record)"),
SDATA(data_type_t.DTP_BOOLEAN,  "with_export_button",        0,  true,   "Button toolbar EXPORT (download as CSV what the table holds)"),
SDATA(data_type_t.DTP_BOOLEAN,  "with_header_filters",       0,  true,   "Per-column filter box in the table header, on the columns a text/number match means something (not hooks, fkeys or json)"),
SDATA(data_type_t.DTP_BOOLEAN,  "with_inline_edit",          0,  true,   "Edit a writable scalar cell in place while in edition mode (the record form keeps the rest)"),
SDATA(data_type_t.DTP_BOOLEAN,  "with_remote_paging",        0,  false,  "Pull the topic a PAGE at a time from the backend (`nodes` from/limit) instead of loading it whole. Needs a backend that pages. ⚠️ DO NOT TURN THIS ON: it breaks LINKS -- see the note above the tabulator settings. It is off in every consumer until linking works with a partial topic"),
SDATA(data_type_t.DTP_INTEGER,  "page_size",                 0,  0,      "Rows per page. 0 leaves the `tabulator_settings` value alone. With with_remote_paging it is also the size of each fetch (200 when unset)"),
SDATA(data_type_t.DTP_BOOLEAN,  "with_in_row_edit_icons",    0,  true,   "Add a last column with internal EDIT/DELETE icon"),

SDATA(data_type_t.DTP_BOOLEAN,  "editable",             0,  false,  "Edit state"),

/*---------------- Selection Mode ----------------*/
SDATA(data_type_t.DTP_INTEGER,  "max_col_width",        0,  420,    "Ceiling, in px, for a data column. The table lays out `fitDataFill`, which sizes a column to its DATA: one `description` holding a paragraph took the whole viewport and left every other column off screen. 0 removes the ceiling; a reader still widens any column by hand (columns are resizable)"),
SDATA(data_type_t.DTP_BOOLEAN,  "with_checkbox",        0,  true,   "Auxiliary first column to select rows"),
SDATA(data_type_t.DTP_BOOLEAN,  "with_radio",           0,  false,  "Auxiliary first column to select one row"),
SDATA(data_type_t.DTP_BOOLEAN,  "with_selection_bar",   0,  false,  "Show the shared selection bar (\"N selected\" + a way out) above the table while in edition mode. OFF by default: the bar takes its words from the HOST's i18n, and a host that has not defined \"{{n}} selected\" and \"clear selection\" would render the keys"),
SDATA(data_type_t.DTP_BOOLEAN,  "broadcast_select_rows_event",   0,  false, "Publish EV_SELECT_ROWS to the subscriber. OFF by default: the event is an OUTPUT event, so a host that turns it on must declare EV_SELECT_ROWS in its own FSM or it answers \"Event NOT DEFINED in state\" on every selected row"),
SDATA(data_type_t.DTP_BOOLEAN,  "broadcast_unselect_rows_event", 0,  false, "Publish EV_UNSELECT_ROWS to the subscriber. Same contract as broadcast_select_rows_event, and INDEPENDENT of it: a host that wants both sets both"),

/*---------------- Tabulator Defaults ----------------*/
SDATA(data_type_t.DTP_JSON,     "tabulator_settings",   0,  {
    layout: "fitDataFill",
    columnDefaults: {
        resizable: true
    },
    pagination: true,
    paginationSize: 25,
    paginationSizeSelector: [25, 50, 100, true],
    placeholder: "No data available",   /*  overridden per-language at create  */
    maxHeight: "100%"
}, "Default settings for Tabulator"),

/*---------------- Internal Attributes ----------------*/
SDATA(data_type_t.DTP_POINTER,  "$container",           0,  null,   "HTML container for UI"),
SDATA(data_type_t.DTP_POINTER,  "tabulator",            0,  null,   "Tabulator instance"),
SDATA(data_type_t.DTP_POINTER,  "selection_bar",        0,  null,   "The selection bar (yui_table_select.js), when with_selection_bar"),
SDATA(data_type_t.DTP_STRING,   "table_id",             0,  null,   "Table div ID"),
SDATA(data_type_t.DTP_STRING,   "toolbar_id",           0,  null,   "Toolbar ID"),
SDATA(data_type_t.DTP_STRING,   "popup_id",             0,  null,   "Edit form popup ID"),

SDATA_END()
];

let PRIVATE_DATA = {
    _pending_pages:     null,       // req_id -> {resolve, reject, timer}
    _page_seq:          0,          // correlation id of a page request
    _page_total:        null,       // rows the topic HAS, from the last page answer
    _page_size:         null,       // rows per page in effect (remembered across visits)
    $container:         null,
    treedb_name:        "",
    topic_name:         "",
    tabulator:          null,
    form:               null,   // hosted C_YUI_FORM child (while dialog open)
    form_modal:         null,   // { close } handle of the adaptive dialog
    schema_gobj:        null,   // hosted C_YUI_JSON child (while schema open)
    schema_modal:       null,   // { close } handle of the schema dialog (phone)
    schema_win:         null,   // C_YUI_WINDOW presenting it (laptop)
    cell_json_gobj:     null,   // hosted C_YUI_JSON child (while a cell is open)
    cell_json_modal:    null,   // { close } handle of the cell dialog (phone)
    table_json_gobj:    null,   // hosted C_YUI_JSON child (while the table json is open)
    table_json_win:     null,   // C_YUI_WINDOW presenting it (laptop)
    table_json_modal:   null,   // { close } handle of the table json dialog (phone)
    cell_json_win:      null,   // C_YUI_WINDOW presenting it (laptop)
    cell_file_box:      null,   // $box of the file popup (while a file cell is open)
    cell_file_modal:    null,   // { close } handle of the file dialog (phone)
    cell_file_win:      null,   // C_YUI_WINDOW presenting it (laptop)
    _pending_assets:    null,   // req_id -> {target, col, id, slot, timer}
    _asset_seq:         0,      // correlation id of an asset request
    parent_filter:      null,   // {fkey, parent_topic, parent_id, hook}: rows linked to one record
    search_term:        "",     // the search box, lower-cased ("" = none)
    $parent_filter:     null,   // the chip that says the parent filter is on
    hook_choice_modal:  null,   // { close } of "which child topic?" (a hook with several)
};

let __gclass__ = null;

/*  True on a phone-width viewport (Bulma's mobile breakpoint).  */
function is_mobile()
{
    return typeof window !== "undefined" && window.innerWidth <= 768;
}

/************************************************************
 *  Present a JSON viewer's $container.
 *
 *  On a LAPTOP a floating C_YUI_WINDOW: a JSON document is
 *  something you read WHILE looking at the table behind it —
 *  you move it, you resize it, you maximise it when the
 *  document is big.  A modal can do none of that, and it
 *  darkens exactly the rows you opened the cell from.
 *
 *  On a phone the modal sheet stays: there is no room to
 *  arrange anything, and the sheet already carries the shell's
 *  Escape / Back handling.
 *
 *  Returns {win, modal} — exactly one of them is set.
 ************************************************************/
function present_json_popup(gobj, $box, opts)
{
    let shell = yui_shell_of(gobj);
    if(!shell) {
        log_error(`${gobj_short_name(gobj)}: no shell, cannot present the json`);
        return null;
    }

    if(is_mobile()) {
        return {
            modal: yui_shell_show_modal(shell, $box, {
                dialog:        true,
                logical_class: opts.logical_class + "_SHEET",
                title_prefix:  opts.title_prefix,
                title:         opts.title,
                t:             t,
                on_close:      opts.on_close
            }),
            win: null
        };
    }

    let win = gobj_create_service(
        opts.name,
        "C_YUI_WINDOW",
        {
            $parent:    popup_mount_layer(),
            subscriber: null,
            modal:      false,
            showMax:    true,
            showFooter: false,
            resizable:  true,
            center:     true,
            auto_save_size_and_position: true,
            width:      720,
            height:     620,
            logical_class: opts.logical_class + "_WINDOW",
            title_prefix:  opts.title_prefix,
            title:         opts.title,
            icon:          opts.icon,
            body:          $box,
            manager:       null,
            /*  C_YUI_WINDOW.close_window() calls this and THEN stops and
             *  destroys itself, so a teardown that also destroys the
             *  window destroys it twice — two "gobj NULL or DESTROYED".
             *  `opts.forget_window()` drops the host's reference first;
             *  the ✕ path is the window retiring ITSELF.  */
            on_close:      function() {
                if(gobj_is_destroying(gobj)) {
                    return;
                }
                opts.forget_window();
                opts.on_close();
            }
        },
        gobj
    );
    if(!win) {
        log_error(`${gobj_short_name(gobj)}: cannot create the json window`);
        return null;
    }
    gobj_start(win);
    return {win: win, modal: null};
}

/************************************************************
 *  Retire a presenting window: reference cleared FIRST, then
 *  stop, then destroy.
 *
 *  The order is the whole content of this function.  The ✕ of
 *  the window calls back into the teardown that calls this, so
 *  clearing the reference first is what stops the recursion.
 *  And it is STOP then destroy because the window was started
 *  on open: handing a running gobj to gobj_destroy() makes the
 *  framework rescue it and say so — "Destroying a RUNNING
 *  gobj" — which is a caller's bug, not a framework message.
 *  Same lesson `c_tranger_view.close_json_viewer` carries.
 ************************************************************/
function retire_popup_window(win)
{
    if(!win) {
        return;
    }
    try {
        if(gobj_is_running(win)) {
            gobj_stop(win);
        }
        gobj_destroy(win);
    } catch(e) {
        log_warning(`${GCLASS_NAME}: json window already gone: ${e}`);
    }
}

/************************************************************
 *  Where a json window of this view lives: null, the WINDOW
 *  layer of the shell, where every window lives -- below the
 *  shell's dialogs, so a confirm asked over it paints above it
 *  (the legacy C_YUI_MAIN '#popup-layer' when a page has one).
 *  It was the shell's popup layer: above the drawer, in the way
 *  of the toolbar's dropdowns, and in an order of its own no
 *  other window could rise above.
 ************************************************************/
function popup_mount_layer()
{
    return document.getElementById("popup-layer") || null;
}




                    /******************************
                     *      Framework Methods
                     ******************************/




/***************************************************************
 *          Framework Method: Create
 ***************************************************************/
function mt_create(gobj)
{
    /*  0 = not reading; otherwise the serial of the read in flight. A
     *  serial and not a flag, so that a read whose form was closed and
     *  reopened cannot land on the new form.  */
    gobj.priv.reading_files = 0;
    gobj.priv.read_serial = 0;
    /*  0 = no write of the form waiting for its answer; otherwise the
     *  serial the host echoes in EV_WRITE_DONE / EV_WRITE_REFUSED.  */
    gobj.priv.awaiting_write = 0;
    gobj.priv.write_serial = 0;
    /*  The busy transition of the form's toolbar (set_toolbar_busy)  */
    gobj.priv.form_busy = {busy: false};

    let name = clean_name(gobj_name(gobj));
    gobj_write_attr(gobj, "table_id", "table" + name);
    gobj_write_attr(gobj, "toolbar_id", "toolbar" + name);
    gobj_write_attr(gobj, "popup_id", "popup" + name);

    build_ui(gobj);

    /*
     *  CHILD subscription model
     */
    let subscriber = gobj_read_pointer_attr(gobj, "subscriber");
    if(!subscriber) {
        subscriber = gobj_parent(gobj);
    }
    gobj_subscribe_event(gobj, null, {}, subscriber);
}

/***************************************************************
 *          Framework Method: Start
 ***************************************************************/
function mt_start(gobj)
{
    /*  The shell publishes the language switch (yui_shell_language_changed):
     *  the column headers re-translate themselves (they carry data-i18n — see
     *  col_label), but Tabulator's OWN chrome is drawn once and needs to be
     *  told.  */
    let shell = yui_shell_of(gobj);
    if(shell) {
        gobj_subscribe_event(shell, "EV_LANGUAGE_CHANGED", {}, gobj);
        /*  An `icon` cell decides when it is drawn whether its name is an
         *  icon (icon_formatter), and a user icon can arrive after that.  */
        gobj_subscribe_event(shell, "EV_ICONS_CHANGED", {}, gobj);
    }
    create_tabulator(gobj);
}

/***************************************************************
 *          Framework Method: Stop
 ***************************************************************/
function mt_stop(gobj)
{
    let shell = yui_shell_of(gobj);
    if(shell) {
        gobj_unsubscribe_event(shell, "EV_LANGUAGE_CHANGED", {}, gobj);
        gobj_unsubscribe_event(shell, "EV_ICONS_CHANGED", {}, gobj);
    }
    close_form_dialog(gobj);
    close_schema_dialog(gobj);
    close_cell_json_dialog(gobj);
    close_table_json_dialog(gobj);
    close_cell_file_dialog(gobj);
    close_hook_choice(gobj);
    drop_pending_assets(gobj);
    drop_pending_pages(gobj);
    table__destroy(gobj);
}

/***************************************************************
 *          Framework Method: Destroy
 ***************************************************************/
function mt_destroy(gobj)
{
    /*  A destroy with the edit dialog open (e.g. the hosted view is
     *  rebuilt on a transport rebind) must tear the dialog down too:
     *  it unhooks the Escape handler (shell chain or document
     *  listener) and removes the dialog DOM. */
    close_form_dialog(gobj);
    close_schema_dialog(gobj);
    close_cell_json_dialog(gobj);
    close_table_json_dialog(gobj);
    close_cell_file_dialog(gobj);
    close_hook_choice(gobj);
    drop_pending_assets(gobj);
    destroy_ui(gobj);
}

/************************************************************
 *      Framework Method command
 ************************************************************/
function mt_command_parser(gobj, command, kw, src)
{
    switch(command) {
        case "help":
            return cmd_help(gobj, command, kw, src);
        case "get_topic_data":
            return cmd_get_topic_data(gobj, command, kw, src);
        default:
            log_error("Command not found: %s", command);
            return {
                "result": -1,
                "comment": sprintf("Command not found: %s", command),
                "schema": null,
                "data": null
            };
    }
}




                    /***************************
                     *      Commands
                     ***************************/




/************************************************************
 *
 ************************************************************/
function cmd_help(gobj, cmd, kw, src)
{
    return {
        "result": 0,
        "comment": "",
        "schema": null,
        "data": null
    };
}

/************************************************************
 *
 ************************************************************/
function cmd_get_topic_data(gobj, cmd, kw, src)
{
    let webix = {
        "result": 0,
        "comment": "",
        "schema": null,
        "data": null
    };

    let tabulator = gobj_read_attr(gobj, "tabulator");
    webix.data = tabulator.getData();
    return webix;
}




                    /***************************
                     *      Local Methods
                     ***************************/




/************************************************************
 *
 ************************************************************/
// Function to read text from the clipboard
async function readClipboard(gobj)
{
    try {
        const text = await navigator.clipboard.readText();
        let kw = JSON.parse(text);
        gobj_send_event(gobj, "EV_PASTE_ROWS", kw, gobj);
    } catch (error) {
        log_error(`Failed to read clipboard contents: ${error}`);
    }
}

/************************************************************
 *   Build UI
 ************************************************************/
function build_ui(gobj)
{
    function create_table_toolbar()
    {
        // TODO authorization: only when the user may modify the data!!!
        // TODO keep these buttons at the top when scrolling (clip ?)
        let $table_toolbar = [];
        /*  One plan decides every write affordance (treedb_write_plan.js):
         *  `readonly` is the STATE of the topic and beats each with_* flag,
         *  and stating that in five `!readonly &&` expressions is five places
         *  to forget the sixth.  */
        let plan = write_plan(gobj);
        let with_edition_mode = plan.edition_mode;
        let with_new_button = plan.new_button;
        let with_delete_button = plan.delete_button;
        let with_copy_button = gobj_read_bool_attr(gobj, "with_copy_button");
        let with_paste_button = plan.paste_button;

        let toolbar_id = gobj_read_str_attr(gobj, "toolbar_id");

        if(with_edition_mode) {
            $table_toolbar = createElement2(
                ['div', {id: `${toolbar_id}`, class: 'TREEDB_TABLE_ACTIONS buttons mb-0'}]
            );
            /*  Edit is a MODE TOGGLE, not one more action: it arms/disarms
             *  the buttons that modify the table (new/delete/copy/paste),
             *  which is why it comes first and why delete sits among them
             *  instead of being pushed away from the harmless ones. Do not
             *  reorder this group as if they were peer actions.  */
            let $edit_button = createElement2(
                ['button', {id: ``, class: 'button button-edit-record mr-1',
                                title: t('edit'), 'data-i18n-title': 'edit',
                                'aria-label': t('edit'), 'data-i18n-aria-label': 'edit'}, [
                    yui_toolbar_icon('yi-pen'),
                    ['span',
                        {
                            class: 'is-hidden-mobile', i18n: 'edit', style: 'padding-left:5px;'
                        },
                        'edit'
                    ]
                ], {
                    'click': (event) => {
                        /////////////////////////////////////////////////////
                        //  WARNING
                        //  if do not stop propagation, the event will arrive until body,
                        //  and a auto-closing function will remove is-active class
                        //  and this popup will not open
                        //  (Bulma components that it opens with toggling "is-active" class)
                        /////////////////////////////////////////////////////
                        event.stopPropagation();
                        gobj_send_event(gobj, "EV_EDITION_MODE", {}, gobj);
                    }
                }
            ]);
            $table_toolbar.appendChild($edit_button);

            if(with_new_button) {
                let $new_button = createElement2(
                    ['button', {id: ``, class: 'button button-new-record mr-1',
                                title: t('new'), 'data-i18n-title': 'new',
                                'aria-label': t('new'), 'data-i18n-aria-label': 'new', disabled: true}, [
                        yui_toolbar_icon('yi-plus'),
                        ['span',
                            {
                                class: 'is-hidden-mobile', i18n: 'new', style: 'padding-left:5px;'
                            },
                            'new'
                        ]
                    ], {
                        'click': (event) => {
                            event.stopPropagation();
                            gobj_send_event(gobj, "EV_NEW_ROW", {}, gobj);
                        }
                    }
                ]);
                $table_toolbar.appendChild($new_button);
            }

            if(with_delete_button) {
                let $delete_button = createElement2(
                    ['button', {id: ``, class: 'button button-delete-record mr-1',
                                title: t('delete'), 'data-i18n-title': 'delete',
                                'aria-label': t('delete'), 'data-i18n-aria-label': 'delete', disabled: true}, [
                        yui_toolbar_icon('yi-trash'),
                        ['span',
                            {
                                class: 'is-hidden-mobile', i18n: 'delete', style: 'padding-left:5px;'
                            },
                            'delete'
                        ]
                    ], {
                        'click': (event) => {
                            event.stopPropagation();
                            // Delete selected rows ({} empty)
                            gobj_send_event(gobj, "EV_DELETE_ROWS", {}, gobj);
                        }
                    }
                ]);
                $table_toolbar.appendChild($delete_button);
            }

            if(with_copy_button) {
                let $copy_button = createElement2(
                    ['button', {id: ``, class: 'button button-copy-record mr-1',
                                title: t('copy'), 'data-i18n-title': 'copy',
                                'aria-label': t('copy'), 'data-i18n-aria-label': 'copy', disabled: true}, [
                        yui_toolbar_icon('yi-copy'),
                        ['span',
                            {
                                class: 'is-hidden-mobile', i18n: 'copy', style: 'padding-left:5px;'
                            },
                            'copy'
                        ]
                    ], {
                        'click': (event) => {
                            event.stopPropagation();
                            // copy selected rows ({} empty)
                            gobj_send_event(gobj, "EV_COPY_ROWS", {}, gobj);
                        }
                    }
                    ]);
                $table_toolbar.appendChild($copy_button);
            }

            if(with_paste_button) {
                let $paste_button = createElement2(
                    ['button', {id: ``, class: 'button button-paste-record mr-1',
                                title: t('paste'), 'data-i18n-title': 'paste',
                                'aria-label': t('paste'), 'data-i18n-aria-label': 'paste', disabled: true}, [
                        yui_toolbar_icon('yi-paste'),
                        ['span',
                            {
                                class: 'is-hidden-mobile', i18n: 'paste', style: 'padding-left:5px;'
                            },
                            'paste'
                        ]
                    ], {
                        'click': async function(event) {
                            event.stopPropagation();
                            await readClipboard(gobj);
                        }
                    }]
                );
                $table_toolbar.appendChild($paste_button);
            }
        }
        return $table_toolbar;
    }

    let $table_toolbar = create_table_toolbar();

    /*----------------------------------------------*
     *  View toolbar: Search, Refresh
     *  Always visible, independent of edition mode
     *----------------------------------------------*/
    let toolbar_id = gobj_read_str_attr(gobj, "toolbar_id");

    /*  The tools of the list (search, refresh) sit apart from the record
     *  actions: actions left, tools right, and on mobile the tools take a
     *  row of their own with the search stretched across it. */
    let $view_toolbar = createElement2(
        ['div', {class: 'TREEDB_TABLE_TOOLS is-flex is-align-items-center'}]
    );

    let with_refresh_button     = gobj_read_bool_attr(gobj, "with_refresh_button");
    let with_search_button      = gobj_read_bool_attr(gobj, "with_search_button");
    let with_schema_button      = gobj_read_bool_attr(gobj, "with_schema_button");
    let with_columns_button     = gobj_read_bool_attr(gobj, "with_columns_button");
    let with_json_button        = gobj_read_bool_attr(gobj, "with_json_button");
    let with_export_button      = gobj_read_bool_attr(gobj, "with_export_button");

    if(with_search_button) {
        let search_id = `${toolbar_id}_search`;
        let $search_box = createElement2(
            ['div', {class: 'TREEDB_TABLE_SEARCH control has-icons-left mr-1'}, [
                ['input', {
                    id: search_id,
                    class: 'input',
                    type: 'text',
                    /*  The placeholder is not a text node, so the
                     *  data-i18n walk cannot reach it — it needs its own
                     *  key or it stays English for good.
                     *
                     *  And a placeholder is not a NAME: it goes away the
                     *  moment something is typed, and a reader is not
                     *  obliged to announce it. The box carries no <label>
                     *  either, so without the two below it is an unnamed
                     *  text field. */
                    placeholder: t('search'),
                    'data-i18n-placeholder': 'search',
                    title: t('search'), 'data-i18n-title': 'search',
                    'aria-label': t('search'), 'data-i18n-aria-label': 'search'
                }],
                ['span', {class: 'icon is-left'}, [
                    yui_toolbar_icon('yi-magnifying-glass')
                ]]
            ]]
        );
        let $search_input = find_by_id($search_box, search_id);
        /*  NORM clear (✕): dispatches a synthetic `input`, so the tabulator
         *  filter below re-runs (empty term → clearFilter).  */
        attach_clear($search_box, $search_input);
        if($search_input) {
            /*  The DOM handler's only job is to turn the keystroke into an
             *  event: searching is a user action, so it crosses the FSM and
             *  shows up in the `machine` trace like every other one. */
            $search_input.addEventListener('input', (event) => {
                gobj_send_event(
                    gobj,
                    "EV_SEARCH",
                    {text: event.target.value.trim()},
                    gobj
                );
            });
        }
        $view_toolbar.appendChild($search_box);
    }

    if(with_schema_button) {
        /*  What the columns of this topic ARE: types, flags, fkeys. The
         *  table shows the data; this shows the contract the data answers
         *  to, which is what you need when a value is refused or a link
         *  does not appear. */
        let $schema = createElement2(
            ['button', {class: 'TREEDB_TABLE_SCHEMA button mr-1',
                        title: t('schema'), 'data-i18n-title': 'schema',
                        'aria-label': t('schema'), 'data-i18n-aria-label': 'schema'}, [
                yui_toolbar_icon('yi-compass-drafting'),
                ['span', {class: 'is-hidden-mobile', i18n: 'schema', style: 'padding-left:5px;'}, 'schema']
            ], {
                'click': (event) => {
                    event.stopPropagation();
                    gobj_send_event(gobj, "EV_SHOW_SCHEMA", {}, gobj);
                }
            }]
        );
        $view_toolbar.appendChild($schema);
    }

    /*  The ORDER is a contract shared with every table toolbar of the
     *  ecosystem: what is particular to this view first (search, schema),
     *  then the common block ALWAYS as Refresh, Columns, (Raw JSON,) Export, then Close
     *  when there is one. A button that moves from view to view has to be
     *  looked for every time. */
    if(with_refresh_button) {
        let $refresh = createElement2(
            ['button', {class: 'button mr-1',
                        title: t('refresh'), 'data-i18n-title': 'refresh',
                        'aria-label': t('refresh'), 'data-i18n-aria-label': 'refresh'}, [
                yui_toolbar_icon('yi-arrows-rotate'),
                ['span', {class: 'is-hidden-mobile', i18n: 'refresh', style: 'padding-left:5px;'}, 'refresh']
            ], {
                'click': (event) => {
                    event.stopPropagation();
                    gobj_send_event(gobj, "EV_REFRESH", {}, gobj);
                }
            }]
        );
        $view_toolbar.appendChild($refresh);
    }

    if(with_columns_button) {
        /*  A topic with a dozen columns is wider than the screen, and until
         *  now the reader could not decide WHICH of them to keep: the table
         *  simply scrolled sideways for ever. */
        let $columns = createElement2(
            ['button', {class: 'TREEDB_TABLE_COLUMNS button mr-1',
                        title: t('choose the columns to show'),
                        'data-i18n-title': 'choose the columns to show',
                        'aria-label': t('columns'), 'data-i18n-aria-label': 'columns'}, [
                yui_toolbar_icon('yi-columns'),
                ['span', {class: 'is-hidden-mobile', i18n: 'columns', style: 'padding-left:5px;'}, 'columns']
            ], {
                'click': (event) => {
                    event.stopPropagation();
                    gobj_send_event(gobj, "EV_OPEN_COLUMNS", {}, gobj);
                }
            }]
        );
        $view_toolbar.appendChild($columns);
    }

    if(with_json_button) {
        /*  The records of the table as json, WITH the metadata of each one
         *  (__md_treedb__: rowids, t/tm, tag, pure_node...). The rows the
         *  table holds carry no metadata -- it is filtered out of the read
         *  that fills it -- so the host asks the backend again, with it. */
        let $json = createElement2(
            ['button', {class: 'TREEDB_TABLE_JSON button mr-1',
                        title: t('raw json'), 'data-i18n-title': 'raw json',
                        'aria-label': t('raw json'), 'data-i18n-aria-label': 'raw json'}, [
                yui_toolbar_icon('yi-code'),
                ['span', {class: 'is-hidden-mobile', i18n: 'raw json', style: 'padding-left:5px;'}, 'raw json']
            ], {
                'click': (event) => {
                    event.stopPropagation();
                    gobj_send_event(gobj, "EV_SHOW_TABLE_JSON", {}, gobj);
                }
            }]
        );
        $view_toolbar.appendChild($json);
    }

    if(with_export_button) {
        /*  What the TABLE holds, filters and column choice applied — not the
         *  topic. A server-side dump of every node is not something this view
         *  can stream, and the title says so. */
        let $export = createElement2(
            ['button', {class: 'TREEDB_TABLE_EXPORT button mr-1',
                        title: t('download the rows loaded in this table as csv'),
                        'data-i18n-title': 'download the rows loaded in this table as csv',
                        'aria-label': t('export'), 'data-i18n-aria-label': 'export'}, [
                yui_toolbar_icon('yi-file-csv'),
                ['span', {class: 'is-hidden-mobile', i18n: 'export', style: 'padding-left:5px;'}, 'export']
            ], {
                'click': (event) => {
                    event.stopPropagation();
                    gobj_send_event(gobj, "EV_EXPORT_TABLE", {}, gobj);
                }
            }]
        );
        $view_toolbar.appendChild($export);
    }

    /*----------------------------------------------*
     *  Layout Schema
     *----------------------------------------------*/
    let table_id = gobj_read_str_attr(gobj, "table_id");
    /*
     *  A FLEX COLUMN, and that is the whole point of this block.
     *
     *  It used to be a plain `height:100%` box with the toolbar and the
     *  table stacked inside it. The toolbar took its natural height and the
     *  table asked for `maxHeight: 100%` -- 100% of the CONTAINER, not of
     *  what the toolbar left -- so the box overflowed by exactly the height
     *  of the toolbar. The parent scrolls (`overflow:auto`), so the page
     *  ended up with TWO scrolls, and what fell off the bottom was the
     *  table's own footer: the row count and the paginator. Scrolling the
     *  outer one to reach them pushed the toolbar out of sight instead.
     *
     *  As a column with the chrome at `flex:none` and the table at
     *  `flex:1 1 auto; min-height:0`, the table is sized to the space that
     *  is actually left, its footer stays put, and the only thing that
     *  scrolls is the rows -- which is the one scroll a table should have.
     */
    let $container = createElement2(
        ['div', {class: 'C_YUI_TREEDB_TOPIC_WITH_FORM',
                 style: 'height:100%; min-height:0; display:flex; flex-direction:column;'}, [
            ['div', {class: 'TREEDB_TABLE_TOOLBAR toolbar_tabulator_table m-1',
                     style: 'flex:none; min-width:0;'}],
            ['div',
                {
                    id: `${table_id}`,
                    style: 'margin-top:0px !important; flex:1 1 auto; min-height:0;',
                }
            ]
        ]]
    );
    /*  The shared selection bar, between the toolbar and the table. It is
     *  the only thing that says HOW MANY rows are ticked: with 200 rows to a
     *  page, the checkboxes that answer that question are not all on screen.
     *  Opt-in, because it takes its words from the host's i18n.  */
    if(gobj_read_bool_attr(gobj, "with_checkbox") &&
            gobj_read_bool_attr(gobj, "with_selection_bar")) {
        let bar = yui_selection_bar(t, {
            name:     "TREEDB_TABLE",
            actions:  [],   /*  the toolbar above already carries them  */
            on_clear: () => gobj_send_event(gobj, "EV_CLEAR_SELECTION", {}, gobj)
        });
        gobj_write_attr(gobj, "selection_bar", bar);
        /*  Chrome too: it must not take height from the rows. */
        bar.$el.style.flex = "none";
        $container.insertBefore(bar.$el, find_by_id($container, table_id));
    }

    /*  The parent filter, when a hook of another row opened this table
     *  (EV_FILTER_BY_PARENT). Hidden until then. The topic is a KEY (it is
     *  translated like the tab that names it) and the id is DATA.  */
    let $parent_filter = createElement2(
        ['div', {class: 'TREEDB_PARENT_FILTER is-hidden', style: 'flex:none;'}, [
            ['span', {class: 'PARENT_FILTER_LABEL', i18n: 'filtered by'}, 'filtered by'],
            ['span', {class: 'PARENT_FILTER_TOPIC'}, ''],
            ['strong', {class: 'PARENT_FILTER_ID'}, ''],
            ['button', {
                class: 'delete PARENT_FILTER_CLEAR',
                type: 'button',
                title: t('clear filter'),
                'data-i18n-title': 'clear filter',
                'aria-label': t('clear filter'),
                'data-i18n-aria-label': 'clear filter'
            }, [], {
                click: () => {
                    gobj_send_event(gobj, "EV_CLEAR_PARENT_FILTER", {}, gobj);
                }
            }]
        ]]
    );
    gobj.priv.$parent_filter = $parent_filter;
    $container.insertBefore($parent_filter, find_by_id($container, table_id));

    /*  ONE row, the record actions on the left and the tools on the
     *  right, scrolled sideways when it does not fit -- never wrapped
     *  into two (see the css). The two groups are sections of the
     *  toolbar: they do not shrink and do not wrap.  */
    let $toolbar_slot = $container.querySelector('.toolbar_tabulator_table');
    let $actions = ($table_toolbar instanceof Element)?
        $table_toolbar : createElement2(['div', {}]);
    $actions.classList.add('yui-horizontal-toolbar-section');
    $view_toolbar.classList.add('yui-horizontal-toolbar-section');
    $toolbar_slot.appendChild(
        yui_toolbar({class: 'TREEDB_TABLE_BAR'}, [$actions, $view_toolbar])
    );

    gobj_write_attr(gobj, "$container", $container);
    refresh_language($container, t);
}

/************************************************************
 *   What the SELECTION drives: the two toolbar buttons that act
 *   on it, and the bar that counts it.
 *
 *   Read from the table every time, never from a running tally:
 *   rows leave the selection by routes that do not announce it
 *   (deleting a selected row deselects it SILENTLY, see
 *   ac_node_deleted).
 ************************************************************/
function render_selection_state(gobj)
{
    let $container = gobj_read_attr(gobj, "$container");
    let $delete = $container ? $container.querySelector(`.button-delete-record`) : null;
    let $copy = $container ? $container.querySelector(`.button-copy-record`) : null;

    /*  Each on its own: with_delete_button / with_copy_button = false build
     *  no button, and asking for BOTH left the other one never enabled.  */
    let some = yui_selected_rows(gobj_read_attr(gobj, "tabulator")).length > 0;
    let enable = some && gobj_read_bool_attr(gobj, "editable");
    for(let $button of [$delete, $copy]) {
        if(!$button) {
            continue;
        }
        if(enable) {
            $button.removeAttribute("disabled");
        } else {
            $button.setAttribute("disabled", true);
        }
    }

    render_selection_bar(gobj);
}

/************************************************************
 *   How many rows are ticked, on the bar.
 *
 *   Only while the table is EDITABLE: outside edition its checkbox
 *   column is hidden (`hideColumn`), and a count of rows nobody can
 *   see or untick is a count you cannot act on. Leaving edition also
 *   drops the selection (ac_edition_mode).
 ************************************************************/
function render_selection_bar(gobj)
{
    let bar = gobj_read_attr(gobj, "selection_bar");
    if(!bar) {
        return;
    }
    if(!gobj_read_bool_attr(gobj, "editable")) {
        bar.set_count(0);
        return;
    }
    bar.set_count(yui_selected_rows(gobj_read_attr(gobj, "tabulator")).length);
}

/************************************************************
 *   Destroy UI
 ************************************************************/
function destroy_ui(gobj)
{
    let $container = gobj_read_attr(gobj, "$container");
    if($container) {
        if($container.parentNode) {
            $container.parentNode.removeChild($container);
        }
        gobj_write_attr(gobj, "$container", null);
    }
}

/***************************************************************************
 *  Function to convert dataset (of DOM Element) to plain object
 ***************************************************************************/
function datasetToObject(dataset)
{
    return Object.fromEntries(
        Object.entries(dataset).map(([key, value]) => [key, value])
    );
}

/******************************************************************
 *   i18n label for a schema column.
 *
 *   Key cascade (i18next tries each in order, first hit wins):
 *     1) "<topic_name>.<col.id>"  — per-topic, stable.  Needed
 *        because some col.ids are NOT unique across topics: every
 *        topic has an `id` pkey but its caption differs ("Device
 *        Group" vs "Device" vs "User"…).  A flat `id` key could
 *        only ever be one of them.
 *     2) "<col.id>"               — shared, stable.  Generic
 *        columns (enabled, description, role…) translate once and
 *        apply to every topic; no need to repeat them per topic.
 *     3) defaultValue: col.header || col.id — untranslated column
 *        reads exactly as before (zero regression).
 *
 *   Both key parts are schema **ids**: stable, never reworded
 *   (unlike col.header, which a release may recaption and would
 *   then silently break a header-keyed translation).  So: add a
 *   `topic.col` entry only for the ambiguous ones (the `id`
 *   columns); leave the rest on the flat shared key.
 ******************************************************************/
function col_label(col, topic_name)
{
    let keys = topic_name ? [topic_name + "." + col.id, col.id] : [col.id];
    return t(keys, { defaultValue: col.header || col.id });
}

/******************************************************************
 *   Column-title formatter: render the header as a span carrying
 *   `data-i18n` (the shared col id) so a live language switch —
 *   which calls refresh_language(document.body) — retranslates the
 *   Tabulator headers in place, without rebuilding the table. Only
 *   tag translatable columns; otherwise keep the schema header
 *   (refresh_language would otherwise overwrite it with the raw id).
 *   Tabulator re-runs this on redraw, so the full cascade re-applies.
 ******************************************************************/
function col_title_formatter(gobj, col)
{
    let topic_name = gobj_read_str_attr(gobj, "topic_name");
    return function(cell, formatterParams, onRendered) {
        let text = col_label(col, topic_name);
        let attrs = {};
        const NO_I18N = "\x00";
        /*  The key a language change re-translates the header by is the
         *  one the cascade TOOK -- '<topic>.<col>' before '<col>', as
         *  col_label() reads them. Up to 7.26.34 it was always the bare
         *  '<col>': a header translated by its topic's key alone carried
         *  none (and stayed in its language), one translated by both went
         *  to the bare column's text. The shell's apps did not show it --
         *  their view rebuilds its columns on EV_LANGUAGE_CHANGED, after
         *  refresh_language(), and this formatter runs the cascade again
         *  -- but a refresh_language() alone did. The column is the
         *  host's schema: data.  */
        let key = null;
        if(topic_name &&
                t(/* i18n: data */ topic_name + "." + col.id, {defaultValue: NO_I18N}) !== NO_I18N) {
            key = topic_name + "." + col.id;
        } else if(t(col.id, {defaultValue: NO_I18N}) !== NO_I18N) {
            key = col.id;
        }
        if(key) {
            attrs.i18n = /* i18n: data */ key;
        }
        /*  What the column IS, the `description` of its schema: the title
         *  of the header, in the app's language when its locale has the
         *  text as a key, and a dotted underline says there is one. The
         *  form writes it under the field, where a phone reads it.  */
        let description = is_string(col.description)? col.description.trim() : "";
        if(description) {
            attrs.class = "TOPIC_COL_DESCRIBED yui-col-described";
            attrs.title = t(/* i18n: data */ description);      // the host's schema
            attrs["data-i18n-title"] = /* i18n: data */ description;
            /*  And the whole header, not the word alone: up to 7.34.3 a
             *  pointer that rested beside the name, or on the sort arrow,
             *  found no title. The filter box keeps its own.  */
            let $col = (cell && typeof cell.getColumn === "function")? cell.getColumn().getElement() : null;
            if($col) {
                $col.setAttribute("title", attrs.title);
                $col.setAttribute("data-i18n-title", /* i18n: data */ description);
            }
        }
        return createElement2(['span', attrs, text_node(text)]);
    };
}

/******************************************************************
 *   Build table with Tabulator
 *   This fn is called on start and when desc attribute is set.
 *   desc contains the description (columns) of table to create
 ******************************************************************/
function create_tabulator(gobj)
{
    let table_id = gobj_read_str_attr(gobj, "table_id");
    let desc = gobj_read_attr(gobj, "desc");
    let with_header_filters = gobj_read_bool_attr(gobj, "with_header_filters");
    let with_inline_edit = gobj_read_bool_attr(gobj, "with_inline_edit");

    let columns = [];

    /*
     *  Add the checkbox/radio selection column.
     */
    let with_checkbox = gobj_read_bool_attr(gobj, "with_checkbox");
    let with_radio = gobj_read_bool_attr(gobj, "with_radio");
    if(with_checkbox) {
        /*  The SHARED column (yui_table_select.js), not a copy of it: this
         *  table is where its two decisions were learned, and it was the one
         *  table not applying the second. Its header checkbox took
         *  `selectRow(undefined)` -- Tabulator's "every row LOADED", the ones
         *  the header filters hide included -- and the button beside it
         *  DELETES. It now ticks the active rows, the ones on screen.
         *
         *  Still `visible: false` and still 40px wide: this table reveals the
         *  column in edit mode (`showColumn`), and the geometry is its own.  */
        columns.push(yui_selection_column({
            field:   "_check_box_state_",  // WARNING _check_box_state_ widely used
            width:   40,
            visible: false
        }));
    } else if(with_radio) {
        columns.push({
            formatter: "rowSelection",
            field: "_check_box_state_",  // WARNING _check_box_state_ widely used
            hozAlign: "center",
            width: 40,
            visible: false,
            headerSort: false
        });
    }

    /*
     *  Cell formatter — called on every cell display.
     *  Tabulator only accepts: string, number, boolean, DOM Node, null, or undefined.
     *  Returning any other object (e.g. Array, plain {}) triggers a console.warn and
     *  renders an empty cell (see tabulator Cell.js _generateContents).
     *  transform__treedb_value_2_table_value() is responsible for the conversion;
     *  it has a final guard that JSON.stringifies any object that slips through.
     */
    function formatter(cell, formatterParams, onRendered)
    {
        let value = cell.getValue();
        let row = cell.getData();
        let field = cell.getField();
        let col = get_schema_col(gobj, field);
        if(col) {
            return transform__treedb_value_2_table_value(gobj, col, value, row, field);
        }
        return "???";
    }

    /*
     *  Click on a JSON-document cell (dict/list/blob/template/…): the cell
     *  can only ever show a truncated preview, so open the whole value in
     *  the viewer. The kw carries the IDENTITY of the cell (row id + col
     *  id), never the value itself — the machine trace dumps the kw.
     */
    function json_cell_click(e, cell)
    {
        if(!cell.getElement().querySelector('.JSON_CELL')) {
            return;     // empty document: nothing to open
        }
        e.stopPropagation();

        let pkey = desc.pkey || "id";
        let row_id = cell.getData()[pkey];
        if(row_id === undefined || row_id === null) {
            log_error(
                `${gobj_short_name(gobj)}: row without pkey '${pkey}',` +
                ` cannot open the json of '${cell.getField()}'`
            );
            return;
        }
        gobj_send_event(
            gobj,
            "EV_SHOW_CELL_JSON",
            {row_id: row_id, col_id: cell.getField()},
            gobj
        );
    }

    /*  A filter box per column, on the columns where a text/number match
     *  MEANS something. A hook holds children, a dict holds a subtree and a
     *  date cell shows a formatted string over an epoch number — matching
     *  the raw value there answers a question nobody asked, so those columns
     *  get no box rather than a box that lies. An fkey does get one: "which
     *  rows point at X" is the question fkey columns exist to answer, and its
     *  value is stringified first because a fkey can arrive as a ref string,
     *  a list of them or a dict.
     */
    /*  A cell you can type into, and the ones you cannot.
     *
     *  Editing in place is for a SCALAR the table can round-trip. A hook
     *  holds children and an fkey IS a link — both are edited by linking,
     *  not by typing — a dict or a list is a document (the form has an
     *  editor for it), and a date cell shows a formatted string over an
     *  epoch, so typing into it would write the string. Those stay with
     *  the form, which is one click away on the same row.
     *
     *  The schema decides the rest: only a column flagged `writable` is
     *  offered, and never the pkey — renaming what a record is KEYED by
     *  is not a field edit.
     */
    const INLINE_EDITABLE = [
        "string", "integer", "real",
        "email", "url", "tel", "id", "hex", "currency", "percent", "uuid",
        "version"
    ];

    function inline_editor_for(colDef, col, field_desc)
    {
        if(!field_desc.is_writable) {
            return;
        }
        if(col.id === (desc.pkey || "id")) {
            return;
        }

        switch(field_desc.type) {
            case "boolean":
                colDef.editor = "tickCross";
                break;
            case "enum":
                colDef.editor = "list";
                colDef.editorParams = {
                    values: field_desc.enum_list || [],
                    itemFormatter: text_list_item_formatter     // schema data
                };
                break;
            case "integer":
            case "real":
                colDef.editor = "number";
                break;
            default:
                if(!INLINE_EDITABLE.includes(field_desc.type)) {
                    return;
                }
                colDef.editor = "input";
                break;
        }

        /*  A FUNCTION, not a flag: edition mode is toggled on a table that
         *  is already built (ac_edition_mode only shows and hides columns),
         *  so the answer has to be asked for at the moment of the click. */
        colDef.editable = function() {
            return gobj_read_bool_attr(gobj, "editable") &&
                   !gobj_read_bool_attr(gobj, "readonly");
        };

        /*  The box Tabulator draws in the cell being edited is named after
         *  its column -- the header's own cascade -- in the language of
         *  that moment.  */
        yui_tabulator_name_editor(colDef, function() {
            return col_label(col, gobj_read_str_attr(gobj, "topic_name"));
        });
    }

    const FILTERABLE = [
        "string", "integer", "real", "rowid", "uuid", "qualified",
        "email", "url", "tel", "id", "hex", "currency", "percent", "version"
    ];

    function fkey_matches(term, value)
    {
        if(term === "" || term === null || term === undefined) {
            return true;
        }
        if(value === null || value === undefined) {
            return false;
        }
        let text = (typeof value === "string")? value : JSON.stringify(value);
        return text.toLowerCase().includes(String(term).toLowerCase());
    }

    /*  A time is filtered by the date the cell SHOWS, in the app's
     *  language: the value is an epoch (or an ISO text), and typing what
     *  one reads found nothing.  */
    function time_matches(real_type)
    {
        return function(term, value) {
            let needle = String(term ?? "").trim().toLowerCase();
            if(!needle) {
                return true;
            }
            let text = time_value_to_text(value, real_type, safe_locale(i18next.language));
            return String(text || "").toLowerCase().includes(needle);
        };
    }

    function apply_header_filter(colDef, field_desc)
    {
        switch(field_desc.type) {
            /*  A document, a list of links, a file reference: the JSON
             *  text is what is searched, the same reading as an fkey
             *  (every column of data has a filter, gobj-ui README,
             *  "Conventions" -> "A table: a filter on every column, the
             *  paginator always, the toolbar in one row").  */
            case "object":
            case "dict":
            case "template":
            case "array":
            case "list":
            case "coordinates":
            case "blob":
            case "gbuffer":
            case "hook":
            case "file":
                colDef.headerFilter = "input";
                colDef.headerFilterFunc = fkey_matches;
                break;
            case "now":
            case "time":
                colDef.headerFilter = "input";
                colDef.headerFilterFunc = time_matches(field_desc.real_type);
                break;
            /*  The name of an image, a colour, an icon: text.  */
            case "image":
            case "color":
            case "icon":
                colDef.headerFilter = "input";
                break;
            case "boolean":
                colDef.headerFilter = "tickCross";
                colDef.headerFilterParams = {tristate: true};
                break;
            case "enum":
                colDef.headerFilter = "list";
                colDef.headerFilterParams = {
                    values: field_desc.enum_list || [],
                    clearable: true,
                    itemFormatter: text_list_item_formatter     // schema data
                };
                break;
            case "fkey":
                colDef.headerFilter = "input";
                colDef.headerFilterFunc = fkey_matches;
                break;
            default:
                if(FILTERABLE.includes(field_desc.type)) {
                    colDef.headerFilter = "input";
                }
                break;
        }

        /*  A column carrying a text box needs room for the box. The table
         *  lays out `fitDataFill`, which sizes a column to its DATA: a
         *  `Role` column holding "root" came out narrower than its own
         *  filter, whose placeholder was cut to "filtrar c". The tick of a
         *  boolean is not a box and stays as narrow as it wants.
         *
         *  150 and not a rounder number: it is what the placeholder needs
         *  in the LONGEST locale ("filtrar columna...", ~18 characters).
         *  The placeholder cannot be shortened per column — it comes from
         *  the shared Tabulator locale, which is exactly what re-renders it
         *  on a language switch; a per-column one would freeze in the
         *  language it was built in.  */
        if(colDef.headerFilter && colDef.headerFilter !== "tickCross") {
            colDef.minWidth = 150;
        }
    }

    let max_col_width = gobj_read_integer_attr(gobj, "max_col_width");

    for (let i = 0; i < desc.cols.length; i++) {
        let col = desc.cols[i];
        if(!col.id || col.id[0]==='_') {
            continue;
        }

        let hozAlign;
        let vertAlign;
        let sorter = "string";
        let cellClick;
        let colFormatter = formatter;
        let formatterParams;
        const field_desc = treedb_get_field_desc(col);
        if(field_desc.is_hidden) {
            continue;
        }
        /*  The drawing of a user icon: the cell shows the icon, not its
         *  source, and it is edited in the form (a text area with a
         *  preview) -- never typed into a cell, nor filtered.  */
        if(yui_icons_is_svg_field(gobj_read_str_attr(gobj, "topic_name"), col.id)) {
            field_desc.type = "svg";
        }
        switch(field_desc.type) {
            case "svg":
                hozAlign = "center";
                vertAlign = "middle";
                colFormatter = svg_cell_formatter;
                break;
            case "hook":
                hozAlign = "center";
                cellClick = function(e, cell) {
                    let target = e.target.closest('.hook_cell');
                    if(!target) {
                        return;
                    }
                    e.stopPropagation();
                    let data = Object.fromEntries(
                        Object.entries(target.dataset).map(([k, v]) => [k, v])
                    );
                    let kw_hook = {};
                    if(data && data.row_id) {
                        let pos = getPositionRelativeToBody(target);
                        kw_hook = {
                            treedb_name: gobj_read_attr(gobj, "treedb_name"),
                            topic_name: gobj_read_attr(gobj, "topic_name"),
                            row_id: data.row_id,
                            col_id: data.col_id,
                            click_x: pos.left,
                            click_y: pos.top
                        };
                    }
                    gobj_send_event(gobj, "EV_SHOW_HOOK_DATA", kw_hook, gobj);
                };
                break;
            case "image":
                hozAlign = "center";
                vertAlign = "middle";
                colFormatter = "image";
                formatterParams = {
                    height: "18px",
                    width: "auto",
                };
                break;
            case "color":
                hozAlign = "center";
                colFormatter = "color";
                break;
            case "icon":
                /*  The NAME of an icon of the app's set, not a file --
                 *  which is why `image` cannot stand in for it: it built
                 *  an `<img src="yi-bolt">` and drew a broken image.  */
                hozAlign = "center";
                vertAlign = "middle";
                colFormatter = icon_formatter;
                break;
            /*  An fkey into __assets__. It draws the id and NOT the
             *  picture, because a picture is a `get-asset` per cell -- an
             *  action, with its own event and its own answer -- and a
             *  table of 50 rows would fire 50 of them at render time. The
             *  id is what the cell can say honestly on its own; a CLICK
             *  asks for the bytes and shows them (EV_SHOW_CELL_FILE).  */
            case "file":
                colFormatter = file_cell_formatter;
                cellClick = function(e, cell) {
                    if(!e.target.closest('.FILE_CELL_LINK')) {
                        return;     /*  an empty cell: nothing to show  */
                    }
                    e.stopPropagation();
                    let pkey = desc.pkey || "id";
                    let row_id = cell.getData()[pkey];
                    if(row_id === undefined || row_id === null) {
                        log_error(
                            `${gobj_short_name(gobj)}: row without pkey '${pkey}',` +
                            ` cannot open the file of '${cell.getField()}'`
                        );
                        return;
                    }
                    gobj_send_event(
                        gobj,
                        "EV_SHOW_CELL_FILE",
                        {row_id: row_id, col_id: cell.getField()},
                        gobj
                    );
                };
                break;
            case "object":
            case "dict":
            case "template":
            case "array":
            case "list":
            case "coordinates":
            case "blob":
            case "gbuffer":
                cellClick = json_cell_click;
                break;
            case "boolean":
                hozAlign = "center";
                vertAlign = "middle";
                sorter = "boolean";
                colFormatter = "tickCross";
                break;
            case "integer":
            case "real":
                hozAlign = "right";
                sorter = "number";
                break;
            /*  A rowid is a NUMBER stored as a string key: sorted as text,
             *  "9" lands after "69". Read like the integer it is.  */
            case "rowid":
                hozAlign = "right";
                sorter = "number";
                break;
            /*  A version, sorted part by part: as text, "7.32.11-1" lands
             *  before "7.32.4-1".  */
            case "version":
                sorter = version_cmp;
                break;
        }

        let colDef = {
            title: col_label(col, gobj_read_str_attr(gobj, "topic_name")),
            titleFormatter: col_title_formatter(gobj, /* i18n: data */ col),     // a column of the schema
            field: col.id,
            sorter: sorter,
            hozAlign: hozAlign,
            formatter: colFormatter,
        };
        /*  A ceiling, because `fitDataFill` sizes a column to its DATA and
         *  a text column has no natural width: one `description` holding a
         *  paragraph -- the agent's `configurations` is full of them --
         *  came out wider than the viewport and pushed every other column,
         *  the id included, off the screen. The cell keeps its whole text;
         *  what the ceiling costs is having to widen the column, or open
         *  the record, to read the end of it.
         *  `maxInitialWidth`, not `maxWidth`: the latter is a HARD ceiling
         *  that neither the drag handle nor the double click could pass;
         *  this one caps only the width the
         *  layout gives, and leaves the column to the reader.  */
        if(max_col_width > 0) {
            colDef.maxInitialWidth = max_col_width;
        }
        /*  An `e2e` column holds what the client of its end user
         *  encrypted, and this view has no key: the cell says that there
         *  is a value and never shows the stored text, and the column is
         *  not filtered, sorted nor edited here (the server refuses a
         *  plain value in it).  */
        const is_e2e = col_is_e2e(col);
        if(is_e2e) {
            colDef.formatter = e2e_cell_formatter;
            colDef.accessorDownload = e2e_mask;     // the CSV holds what the table shows
            colDef.headerSort = false;
        }
        if(with_header_filters && !is_e2e) {
            apply_header_filter(colDef, field_desc);
        }
        if(with_inline_edit && !is_e2e) {
            inline_editor_for(colDef, col, field_desc);
        }
        if(vertAlign) {
            colDef.vertAlign = vertAlign;
        }
        if(formatterParams) {
            colDef.formatterParams = formatterParams;
        }
        if(cellClick) {
            colDef.cellClick = cellClick;
        }
        columns.push(colDef);
    }

    /*
     *  Column with operators: edit, delete
     */
    /*  Two ICON-ONLY buttons with no name of any kind -- and written as an
     *  HTML STRING, where no sweep of `createElement2` specs can see them.
     *  `t()` alone is enough and no `data-i18n-aria-label` is needed: a
     *  language change re-runs `setColumns()`, which re-runs this
     *  formatter. The text goes through an escaper because a translation
     *  is text entering an attribute.  */
    function attr_text(value) {
        return String(value)
            .replace(/&/g, "&amp;").replace(/"/g, "&quot;")
            .replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }

    function operateFormatter(cell, formatterParams, onRendered) {
        return [
            `<button class="ROW_OP ROW_OP_EDIT button without-border px-2 edit" ` +
                `title="${attr_text(t("edit"))}" ` +
                `aria-label="${attr_text(t("edit"))}">`,
                '<i style="" class="yi-pen has-text-link"></i>',
            '</button>',
            `<button class="ROW_OP ROW_OP_DELETE button without-border px-2 remove" ` +
                `title="${attr_text(t("delete"))}" ` +
                `aria-label="${attr_text(t("delete"))}">`,
                '<i style="" class="yi-trash has-text-danger"></i>',
            '</button>'
        ].join('');
    }

    let with_in_row_edit_icons = write_plan(gobj).in_row_icons;
    if(with_in_row_edit_icons) {
        columns.push({
            field: '_operation',
            /*  A FORMATTER and not a `title`, like every other column of
             *  this table: a language change re-runs `setColumns()` over
             *  the SAME definitions, so a title decided when they were
             *  built -- `'Op'`, in English and abbreviated -- is frozen
             *  there for the life of the view.  */
            title: '',
            titleFormatter: () => t('operations'),
            hozAlign: 'center',
            frozen: "right",
            visible: false,
            headerSort: false,
            formatter: operateFormatter,
            cellClick: function(e, cell) {
                let row = cell.getRow().getData();
                let index = cell.getRow().getPosition();
                if(e.target.closest('.edit')) {
                    e.stopPropagation();
                    gobj_send_event(gobj, "EV_EDIT_RECORD", {index: index}, gobj);
                } else if(e.target.closest('.remove')) {
                    e.stopPropagation();
                    gobj_send_event(gobj, "EV_DELETE_ROWS", {row: row}, gobj);
                }
            }
        });
    }

    let pkey = desc.pkey || "id";
    /*  Selection is driven ONLY by the checkbox column, never by clicking
     *  the row: "highlight" keeps the rowSelection checkbox fully working
     *  (it calls toggleSelect() directly) while disabling click-to-select,
     *  so opening the edit (yi-pen) form no longer implicitly ticks the
     *  row. Radio keeps single click-select (its own widget).  */
    let selectable = false;
    if(with_checkbox) {
        selectable = yui_selection_settings().selectableRows;
    } else if(with_radio) {
        selectable = 1;     /*  pick ONE: the radio's own widget  */
    }

    let tabulator_settings = json_deep_copy(gobj_read_attr(gobj, "tabulator_settings"));

    /*  Remote paging: the TABLE pulls, instead of the host pushing the whole
     *  topic down. Only a topic that does NOT fit pays for it, and for that
     *  one loading it whole was never an option anyway.
     *
     *  `filterMode: "local"` says the plain truth: the header filters and the
     *  search box work on the page that is loaded. Same as the tranger
     *  browser's Rows card, and for the same reason — the alternative is
     *  pushing every filter to the backend and changing what "search" means.
     *
     *  ⚠️ AND IT IS OFF IN EVERY CONSUMER, because it BREAKS LINKING.
     *  `build_fkey_options()` asks the PARENT topic's table for the rows it
     *  holds (`get_topic_data` -> `tabulator.getData()`), and with paging
     *  that is one page. So the link picker offers 200 of the 5891 possible
     *  parents -- the right one is usually not among them -- and a record
     *  whose parent is not on the loaded page opens with an fkey the form
     *  cannot match, which saving then drops. Local pagination has none of
     *  this: `getData()` answers the WHOLE dataset whatever page is on
     *  screen, so paginating the DISPLAY is safe and only paginating the
     *  FETCH is not.
     *
     *  A treedb is a memory database -- the backend holds the topic in RAM
     *  either way -- so paging buys little and costs the links. It stays
     *  here, working and tested, for the day linking learns to ask the
     *  BACKEND for a parent instead of the sibling table.
     */
    if(gobj_read_bool_attr(gobj, "with_remote_paging")) {
        let page_size = gobj_read_integer_attr(gobj, "page_size") || 200;
        Object.assign(tabulator_settings, {
            pagination:             true,
            paginationMode:         "remote",
            filterMode:             "local",
            paginationSize:         page_size,
            /*  `true` is Tabulator's "All", and here it is not a courtesy:
             *  `filterMode: "local"` means the header filters and the search
             *  box only see the page that is loaded, so on a topic that does
             *  not fit, searching for something on page 17 finds nothing.
             *  "All" is the way out, and the backend has it -- `nodes` takes
             *  `limit: 0` for "every one", answering the plain list. */
            paginationSizeSelector: [50, 100, 200, 500, true],
            ajaxURL:                "nodes",   /*  dummy: only fires the func  */
            ajaxRequestFunc: function(url, config, params) {
                /*  Widget plumbing, not an action: Tabulator wants a PROMISE
                 *  back — it is a data source. The action is the event this
                 *  parks on. */
                return request_page(gobj, params.page || 1, params.size || page_size);
            }
        });
    }

    /*  Rows per page for the LOCAL paginator too, when the host asks for
     *  one: with the fetch no longer paged, `page_size` is the only thing
     *  left that says how many rows a reader wants in front of them, and a
     *  host that had 200 should not drop to 25 for having stopped paging the
     *  fetch. The sizes offered go up with it -- a selector that cannot name
     *  the size in use is a selector Tabulator has to patch itself.  */
    if(!gobj_read_bool_attr(gobj, "with_remote_paging")) {
        let page_size = gobj_read_integer_attr(gobj, "page_size");
        if(page_size > 0 && tabulator_settings.pagination) {
            tabulator_settings.paginationSize = page_size;
            tabulator_settings.paginationSizeSelector = [50, 100, 200, 500, true];
        }
    }

    /*  The size the reader picked last time, which outranks both defaults
     *  above. Applied here, once the two paths have set theirs, so it is
     *  written in ONE place -- and applied to `paginationSize` only: the
     *  SELECTOR keeps offering the same sizes, and a remembered value that
     *  is not one of them Tabulator adds to the list itself.  */
    let remembered_size = load_page_size(gobj);
    if(remembered_size !== null && tabulator_settings.pagination) {
        tabulator_settings.paginationSize = remembered_size;
    }
    /*  What the table OPENS at, remembered or default. Tabulator announces
     *  `pageSizeChanged` at build time too, with the size it starts at, and
     *  saving that one would freeze today's default in the reader's browser
     *  for ever: a later change of the default would never reach anybody who
     *  had once opened the table. Only a real change is written.  */
    gobj.priv._page_size = tabulator_settings.paginationSize;

    /*  Normalized records are read by their KEY: a topic table opens
     *  sorted by `id` (the pkey), ascending and natural (`d2` before
     *  `d10`) -- unless the app set its own order, or the table pages
     *  from the backend, where a sort in the browser would reorder one
     *  page and say nothing about the others.  */
    let pkey_col = columns.find((c) => c && c.field === pkey);
    if(pkey_col && !tabulator_settings.initialSort &&
            !gobj_read_bool_attr(gobj, "with_remote_paging")) {
        /*  Only over the default of a text column: a rowid or a version
         *  keeps the sorter of its type. Up to 7.33.3 this asked for "no
         *  sorter", which no column has (the default is "string"), so the
         *  id was always sorted as text and "d10" came before "d2".  */
        if(pkey_col.sorter === "string") {
            pkey_col.sorter = natural_sorter;
        }
        tabulator_settings.initialSort = [{column: pkey, dir: "asc"}];
    }

    Object.assign(tabulator_settings, {
        index: pkey,
        columns: columns,
        selectableRows: selectable,
        /*  Row-count footer (updated on every data change below). */
        /*  No colour of its own: `#6b7280` was one grey written into
         *  the html for both schemes, and on the dark footer it read
         *  3.29:1. It inherits the footer's, which tabulator.css
         *  themes.  */
        footerElement: "<span class='yui-tabulator-rowcount yui-text-quiet' " +
            "style='display:block;text-align:right;font-size:0.8rem;" +
            "padding:0 0.6rem;'></span>",
        /*  The size of the table is watched HERE (watch_table_size), not by
         *  Tabulator. Its own observers took a hidden tab -- `display:none`,
         *  0x0 -- for a resize, and redrew a table that had no layout: a row
         *  reads `offsetTop` 0 there, so the redraw put the top of the
         *  virtual buffer at the top of the view, and every visit to another
         *  tab and back moved the reader a dozen rows up the page.  */
        autoResize: false,
    });

    /*
     *  Attach by ELEMENT, resolved inside OUR $container — a bare `#id`
     *  selector needs the element to be in the document already (a view
     *  built before being mounted crashes Tabulator: "no element found",
     *  then .on() dies on externalEvents null) and is shadowed by any
     *  stale duplicate id elsewhere in the page.
     */
    let $view_container = gobj_read_attr(gobj, "$container");
    let $table_el = $view_container ?
        find_by_id($view_container, table_id) : null;
    if(!$table_el) {
        log_error(`${gobj_short_name(gobj)}: table element '#${table_id}' not found in $container`);
        return;
    }
    /*  Tabulator renders its own chrome — the paginator, the placeholder, the
     *  loading/error notices — and nothing ever passed those through i18n: the
     *  table sat in English inside a Spanish view. Hand it the current
     *  language (every key falls back to what it used to render, so an app
     *  that defines none of them sees no change).  */
    let tabulator = new Tabulator($table_el,
        Object.assign({}, tabulator_settings, yui_tabulator_lang(t), {
            /*  The placeholder ships as an English literal in the settings
             *  default; hand it the current language (falling back to exactly
             *  what it said before for an app that does not define the key).  */
            placeholder: t("no data available", {defaultValue: "No data available"})
        }));
    yui_tabulator_keep_edit_on_redraw(tabulator);
    watch_table_size(gobj, tabulator);

    /*  "highlight" still paints the whole-row hover wash (and a pointer
     *  cursor), which reads as a selection. This table selects only via the
     *  checkbox, so suppress the hover: rows stay visually static, and only
     *  a checkbox-selected row changes colour (see tabulator.css). */
    if(with_checkbox) {
        $table_el.classList.add("yui-no-row-hover");
    }

    /*  Keep the footer in sync with the visible (active) row count.
     *  The paginator is NOT hidden when everything fits in one page:
     *  a standard table shows it always (README, "Conventions" -> "A
     *  table: a filter on every column, the paginator always, the
     *  toolbar in one row"). Up to 7.32.0 it was hidden then, and the
     *  footer of a small topic did not look like the footer of a big
     *  one. */
    /*  `explicit_count` is for the ONE caller that cannot ask the table:
     *  `dataFiltered` is dispatched from INSIDE Tabulator's filter(), which
     *  only RETURNS the surviving rows to the pipeline afterwards — so
     *  `getDataCount("active")` still answers the pre-filter set there and
     *  the footer claimed "5 rows" over four. The event hands us the rows
     *  it just kept; that is the number. Every other caller passes nothing
     *  and the table is asked. The `typeof` guard matters because
     *  `dataProcessed` / `dataChanged` are registered directly and hand a
     *  DATA ARRAY as their first argument.  */
    function update_rowcount(explicit_count) {
        let $rc = tabulator.element &&
            tabulator.element.querySelector(".yui-tabulator-rowcount");
        if(!$rc) {
            return;
        }
        let n = 0;
        if(typeof explicit_count === "number") {
            n = explicit_count;
        } else {
            try {
                n = tabulator.getDataCount("active");
            } catch(e) {
                log_warning(`${gobj_short_name(gobj)}: cannot count the table's rows: ${e}`);
                n = 0;
            }
        }
        /*  Remote paging: `n` is the PAGE, so saying "50 rows" of a topic
         *  with 114 would be a lie by omission. Say both. */
        let paged = gobj_read_bool_attr(gobj, "with_remote_paging");
        let total = gobj.priv._page_total;
        if(!paged) {
            /*  With a filter on, both: the rows it leaves of the rows the
             *  table holds -- the same reading as the standard table
             *  (yui_table_standard.js).  */
            try {
                total = tabulator.getDataCount();
            } catch(e) {
                total = n;
            }
        }
        /*  The word in the plural of the number it goes with: "1 fila",
         *  "13 filas" (`rows_one` / `rows`). Up to 7.32.4, "1 filas".  */
        if(typeof total === "number" && total > n) {
            $rc.textContent = `${n} / ${total} ${t("rows", {count: total})}`;
        } else {
            $rc.textContent = `${n} ${t("rows", {count: n})}`;
        }
    }

    /*  `columnsLoaded` and not only `tableBuilt`: EVERY rebuild of the
     *  columns rebuilds the header, and the header carries two things
     *  Tabulator draws without a name -- the per-column filter box and the
     *  select-all checkbox. A language change runs `setColumns()`, so the
     *  names put on at build were thrown away with the old header and the
     *  boxes came back in English. This event fires on both paths.  */
    tabulator.on("columnsLoaded", function() {
        yui_tabulator_name_filters(tabulator, t);
        yui_tabulator_name_row_selects(tabulator, t);
    });
    tabulator._ready = false;
    tabulator.on("tableBuilt", function() {
        if(tabulator.destroyed === true) {
            return;     // the view ended with its first page on the way
        }
        /*  Tabulator gives its header-filter boxes no name of any kind:
         *  on screen the column above says what each one filters, and to
         *  a reader they are a row of anonymous text boxes.  */
        yui_tabulator_name_filters(tabulator, t);
        /*  The HEADER box too, and here rather than only in
         *  `renderComplete`: an EMPTY table renders no body, so that event
         *  never fires and the one box it does draw -- the header's -- kept
         *  Tabulator's English name. Eight such tables were on screen in
         *  the deployed schemas window, with six boxes between them and not
         *  one row.  */
        yui_tabulator_name_row_selects(tabulator, t);
        tabulator._ready = true;
        apply_row_filters(gobj);
        update_rowcount();
        /*  The ✕ of each header filter. A filter is removed by erasing what
         *  was typed, and with several columns filtered, getting back to the
         *  whole table meant remembering which ones were touched. */
        yui_table_filter_clear(tabulator);
        if(tabulator._pendingData !== undefined) {
            tabulator.setData(tabulator._pendingData);
            delete tabulator._pendingData;
        }
    });
    /*  dataProcessed: after load/sort.  dataChanged: rows added/removed/
     *  edited.  dataFiltered: after a filter runs — and that one is the
     *  reason the footer used to LIE. It read "5 Filas" over four visible
     *  rows, because filtering fires its own event and neither of the other
     *  two. Nobody had noticed while the only filter was the global search
     *  box; a filter per column made it a claim you read on every keystroke. */
    /*  Tabulator hard-codes `aria-label="Select Row"` on the box its
     *  rowSelection formatter draws, and it draws a fresh one on EVERY
     *  render -- so this hangs off `renderComplete`, not `tableBuilt`:
     *  a name put on once is gone with the next sort or page. */
    tabulator.on("renderComplete", function() {
        yui_tabulator_name_row_selects(tabulator, t);
    });
    tabulator.on("dataProcessed", update_rowcount);
    tabulator.on("dataChanged", update_rowcount);
    /*  The reader changed the page size. The widget has already done the
     *  work -- it re-pages itself -- so what crosses the machine is the
     *  DECISION, which is the half worth remembering and the half that
     *  shows up in the trace. */
    tabulator.on("pageSizeChanged", function(size) {
        gobj_send_event(gobj, "EV_PAGE_SIZE_CHANGED", {size: size}, gobj);
    });
    /*  A cell edited in place. Announced as ONE FIELD of one record — not
     *  as the row — and that is the whole safety of it: the host writes it
     *  with a partial update and no `autolink`, so nothing but that field
     *  moves. `autolink` wipes a node's links and rebuilds them from the
     *  fkeys the record carries, so sending a row that the table shaped for
     *  DISPLAY would unlink the node and answer success.  */
    tabulator.on("cellEdited", function(cell) {
        let pkey = (gobj_read_attr(gobj, "desc") || {}).pkey || "id";
        let data = cell.getRow().getData();
        let id = data ? data[pkey] : undefined;
        if(id === undefined || id === null) {
            log_error(`${gobj_short_name(gobj)}: edited a row with no '${pkey}'`);
            cell.restoreOldValue();
            return;
        }
        gobj_send_event(
            gobj,
            "EV_CELL_EDITED",
            {
                id:    id,
                field: cell.getField(),
                value: cell.getValue()
            },
            gobj
        );
    });

    tabulator.on("dataFiltered", function(filters, rows) {
        update_rowcount(Array.isArray(rows)? rows.length : undefined);
    });
    /*  A click on a row, while the table is NOT in edition mode, OPENS the
     *  record to be read. It used to do nothing at all: selection is driven
     *  by the checkbox column and editing by the pencil, so the biggest
     *  target on screen was the one thing that answered nothing.
     *
     *  Only outside edition mode: in it a click starts editing a cell, and
     *  the pencil already opens the same record to be written.
     *
     *  Cells that carry an action of their own are left alone -- a json
     *  preview opens its viewer, a hook opens its children, the Op buttons
     *  edit and delete -- and the question is asked of the SCHEMA rather
     *  than of the markup, so a new formatter does not silently start
     *  opening two things at once.  */
    tabulator.on("rowClick", function(e, row) {
        if(gobj_read_bool_attr(gobj, "editable")) {
            return;
        }
        let $cell = e.target? e.target.closest(".tabulator-cell") : null;
        let field = $cell? $cell.getAttribute("tabulator-field") : null;
        if(field && cell_has_its_own_action(gobj, field)) {
            return;
        }
        gobj_send_event(gobj, "EV_SHOW_RECORD", {index: row.getPosition()}, gobj);
    });

    tabulator.on("rowSelected", function(row) {
        gobj_send_event(gobj, "EV_SELECT_ROWS", {rows: [row.getData()]}, gobj);
    });
    tabulator.on("rowDeselected", function(row) {
        gobj_send_event(gobj, "EV_UNSELECT_ROWS", {rows: [row.getData()]}, gobj);
    });
    gobj_write_attr(gobj, "tabulator", tabulator);

    refresh_language(gobj_read_attr(gobj, "$container"), t);
}

/************************************************************
 *   Tell the machine when the table changes size.
 *
 *   What Tabulator's `autoResize` did, minus its mistake: a
 *   table under a hidden tab measures 0x0, and that is not a
 *   size to lay a table out to (ac_table_resized ignores it).
 *   One event per frame, as the graphs do.
 ************************************************************/
function watch_table_size(gobj, tabulator)
{
    let priv = gobj.priv;
    unwatch_table_size(gobj);
    priv.table_size = null;
    if(typeof ResizeObserver === "undefined") {
        return;
    }
    let ro = new ResizeObserver((entries) => {
        let rect = entries[entries.length - 1].contentRect;
        let size = {width: Math.floor(rect.width), height: Math.floor(rect.height)};
        if(priv.table_resize_raf) {
            cancelAnimationFrame(priv.table_resize_raf);
        }
        priv.table_resize_raf = requestAnimationFrame(() => {
            priv.table_resize_raf = 0;
            gobj_send_event(gobj, "EV_TABLE_RESIZED", size, gobj);
        });
    });
    ro.observe(tabulator.element);
    priv.table_resize_observer = ro;

    /*  Where the reader is, kept for the next sight: a browser drops the
     *  scroll of an element that goes `display:none`, and gives it back
     *  at 0 -- the rows Tabulator drew for the old position are still
     *  there, under 0, and the view shows only the padding above them.
     *  Plumbing, not an action: one per scrolled pixel.  */
    priv.table_scroll = {top: 0, left: 0};
    tabulator.on("scrollVertical", (top) => {
        priv.table_scroll.top = top;
    });
    tabulator.on("scrollHorizontal", (left) => {
        priv.table_scroll.left = left;
    });
}

function unwatch_table_size(gobj)
{
    let priv = gobj.priv;
    if(priv.table_resize_raf) {
        cancelAnimationFrame(priv.table_resize_raf);
        priv.table_resize_raf = 0;
    }
    if(priv.table_resize_observer) {
        priv.table_resize_observer.disconnect();
        priv.table_resize_observer = null;
    }
}

/************************************************************
 *   Destroy Tabulator instance
 ************************************************************/
function table__destroy(gobj)
{
    unwatch_table_size(gobj);
    let tabulator = gobj_read_attr(gobj, "tabulator");
    if(tabulator) {
        yui_tabulator_close_editor(tabulator, gobj_short_name(gobj));
        yui_tabulator_cancel_build(tabulator);
        try {
            tabulator.destroy();
        } catch(e) {
            log_warning(`${gobj_short_name(gobj)}: cannot destroy the table: ${e}`);
        }
        gobj_write_attr(gobj, "tabulator", null);
    }
}

/************************************************************
 *  Cell of a col flagged `icon`: the value is the NAME of an
 *  icon of the app's set ("yi-bolt"), so it is DRAWN.
 *
 *  Built as a DOM node and not as an HTML string: the value is
 *  raw record data and must never be parsed as markup -- and
 *  here it also becomes a CSS class, so it is filtered to the
 *  shape of a class name before it gets near one.
 *
 *  A name the set does not carry falls back to the TEXT of it.
 *  The catch-all rule `[class^="yi-"]::before` paints a
 *  currentColor box for any name, so drawing it anyway would
 *  render a solid square -- a glyph nobody recognises rather
 *  than a mistake somebody can fix.
 ************************************************************/
/************************************************************
 *  What a `file` column shows in a table cell: the asset it names.
 *
 *  A sha256 in full is 64 characters of noise in a column, so it is
 *  shortened and the whole of it goes to the popup the click opens. Empty
 *  is SAID, not left blank -- a blank cell and a cell whose asset failed
 *  to load look the same, and only one of them is normal.
 *
 *  The value arrives already turned into ids joined by ", "
 *  (transform__treedb_value_2_table_value), and an array column names
 *  several: the first is shown and the rest counted.
 ************************************************************/
function file_cell_ids(value)
{
    if(is_array(value)) {
        return yui_asset_ids(value);
    }
    return String(value || "").split(",")
        .map((s) => s.trim())
        .filter((s) => !!s)
        .flatMap((s) => yui_asset_ids(s));
}

/************************************************************
 *  Tabulator sorter of the pkey: natural order, the digits
 *  read as numbers, so "d2" comes before "d10" and
 *  "x@7.32.4-1" before "x@7.32.11-1". Not Tabulator's own
 *  "alphanum": it compares two values that look like numbers
 *  as decimals, so "1.10" came before "1.9".
 *
 *  One collator for all: localeCompare() with options sets one
 *  up at each comparison, twenty times the cost of the order.
 ************************************************************/
const NATURAL_COLLATOR = new Intl.Collator(undefined, {numeric: true});

function natural_sorter(a, b)
{
    return NATURAL_COLLATOR.compare(String(a ?? ""), String(b ?? ""));
}

function file_cell_formatter(cell, formatterParams, onRendered)
{
    const ids = file_cell_ids(cell.getValue());
    if(!ids.length) {
        const $empty = createElement2(
            ["span", {class: "FILE_CELL is-empty", "data-i18n": "no file"}, "no file"]
        );
        return $empty;
    }
    const children = [
        ['span', {class: 'FILE_CELL_ICON icon yi-eye'}],
        ['span', {class: 'FILE_CELL_ID'}, text_node(yui_file_id_label(ids[0]))]
    ];
    if(ids.length > 1) {
        children.push(['span', {class: 'FILE_CELL_MORE'}, `+${ids.length - 1}`]);
    }
    /*  A link and not a button, like the JSON cell beside it; named for
     *  the eye and for a reader, through its key.  */
    return createElement2(
        ['a', {
            class: 'FILE_CELL FILE_CELL_LINK',
            title: t('show file'),
            'data-i18n-title': 'show file',
            'aria-label': t('show file'),
            'data-i18n-aria-label': 'show file'
        }, children]
    );
}

function icon_formatter(cell)
{
    let name = cell.getValue();
    if(!is_string(name) || empty_string(name)) {
        return "";
    }
    name = name.trim();

    if(!/^[a-z0-9-]+$/.test(name) || !yui_icon_is_defined(name)) {
        /*  The NAME, in plain grey, and no invented label around it: it
         *  is a developer's problem (a schema naming a glyph the set
         *  does not carry) and the name IS the whole diagnosis -- while
         *  a sentence here would be one more i18n key for every app
         *  that mounts this table.  */
        return createElement2([
            "span",
            {class: "ICON_CELL_UNKNOWN is-size-7 yui-text-quiet", title: name},
            text_node(name)     // data, not markup: it failed the name check
        ]);
    }

    return createElement2([
        "span",
        {class: `ICON_CELL ${name}`, title: name, "aria-label": name}
    ]);
}

/************************************************************
 *  Cell of an `e2e` column: a mask when it holds a value, and
 *  nothing when it does not. Never the stored text.
 ************************************************************/
function e2e_cell_formatter(cell)
{
    let mask = e2e_mask(cell.getValue());
    if(!mask) {
        return "";
    }
    return createElement2(["span", {class: "E2E_CELL yui-text-quiet"}, mask]);
}

/************************************************************
 *  Cell of the drawing of a user icon (`svg` of __icons__): the
 *  icon itself, as the app will draw it. A drawing that cannot
 *  be drawn says why, in plain grey -- the same honest half as
 *  an unknown icon name in icon_formatter.
 ************************************************************/
function svg_cell_formatter(cell)
{
    let svg = cell.getValue();
    if(!is_string(svg) || empty_string(svg)) {
        return "";
    }
    let preview = yui_svg_icon_element(svg);
    if(preview.error) {
        let text = svg_error_text(preview.error);
        return createElement2([
            "span",
            {class: "ICON_CELL_UNKNOWN is-size-7 yui-text-quiet", title: text},
            text
        ]);
    }
    preview.element.classList.add("ICON_CELL");
    return preview.element;
}

/************************************************************
 *  Cell of a col holding a JSON document (dict/list/blob/
 *  template/coordinates/…): a one-line truncated preview,
 *  marked as a link because the click opens the whole value
 *  in a viewer (json_cell_click -> EV_SHOW_CELL_JSON).
 *
 *  An empty document gets no link — there is nothing to open,
 *  and json_cell_click uses its absence to ignore the click.
 *
 *  Built as a DOM node and not as an HTML string: the preview
 *  is raw record data, so it must never be parsed as markup.
 ************************************************************/
function build_json_cell_preview(value)
{
    if(value === null || value === undefined || json_size(value) === 0) {
        return "";
    }

    let text = JSON.stringify(value);
    if(text && text.length > 20) {
        text = text.substring(0, 20) + "…";
    }

    return createElement2(
        ['a', {
            class: 'JSON_CELL',
            title: t('show json'),
            'data-i18n-title': 'show json',
            'aria-label': t('show json'),
            'data-i18n-aria-label': 'show json'
        }, [
            ['span', {class: 'JSON_CELL_ICON icon yi-code'}],
            ['span', {class: 'JSON_CELL_PREVIEW'}, text_node(text)]
        ]]
    );
}

/************************************************************
 *  Convert a record column value from backend to frontend
 ************************************************************/
function transform__treedb_value_2_table_value(gobj, col, value, row, field)
{
    let priv = gobj.priv;
    const field_desc = treedb_get_field_desc(col);

    switch(field_desc.type) {
        case "string":
        case "email":   // string subtype — plain text in the cell
        case "tel":     // string subtype — plain text in the cell
        case "url":     // string subtype — plain text in the cell
        case "version": // string subtype — plain text in the cell
        case "rowid":       // the record's own key — shown as it comes
        case "qualified":   // idem, the name with its ancestors in front
            break;
        case "integer":
            break;
        case "real":
            break;
        case "boolean":
            // Handled by Tabulator's built-in "tickCross" formatter (see colDef above)
            break;
        case "object":
        case "dict":
        case "template":
        case "array":
        case "list":
        case "coordinates":
        case "blob":
        case "gbuffer":
            value = build_json_cell_preview(value);
            break;

        case "enum":
            switch(field_desc.real_type) {
                case "string":
                    break;
                case "object":
                case "dict":
                case "array":
                case "list":
                    value = JSON.stringify(value);
                    break;
            }
            break;

        case "hook":    // Convert data from backend to frontend TABLE CELL
            let items = treedb_hook_data_size(value);

            if(items > 0) {
                /*  DOM, not an HTML string: the row id is record data. A
                 *  language change re-runs
                 *  setColumns(), which re-runs this.  */
                value = createElement2(hook_cell_spec(
                    row.id, col.id, items, t("show linked records"), "show linked records"
                ));
            } else {
                value = "";
            }
            break;

        case "file":    // an fkey into __assets__, read like any other
        case "fkey":    // Convert data from backend to frontend TABLE CELL
            let new_value = [];
            if(value) {
                if(is_string(value)) {
                    let fkey = treedb_decoder_fkey(col, value);
                    if(fkey) {
                        new_value.push(fkey.id);
                    }
                } else if(is_array(value)) {
                    for(let i=0; i<value.length; i++) {
                        let fkey = treedb_decoder_fkey(col, value[i]);
                        if(fkey) {
                            new_value.push(fkey.id);
                        }
                    }
                } else {
                    log_error("fkey type unsupported: " + JSON.stringify(value));
                }
            }

            value = new_value.join(", ");
            break;

        case "now":
        case "time":
            switch(field_desc.real_type) {
                case "string":
                case "integer":
                    /*  An ISO text for a string column (up to 7.26.46 read
                     *  with parseInt, as 2026 seconds), none for no time.
                     *  The APP's language and 24 hours, as C_YUI_FORM's
                     *  cells (up to 7.26.51 the browser's language, 12
                     *  hours). A language change re-runs setColumns(),
                     *  which re-runs this.  */
                    value = time_value_to_text(
                        value, field_desc.real_type, safe_locale(i18next.language)
                    );
                    if(value) {
                        value = createElement2(['span', {class: 'is-size-7'}, text_node(value)]);
                    }
                    break;
            }
            break;

        case "color":
            // Handled by Tabulator's built-in "color" formatter (see colDef above)
            break;

        case "icon":
            // Handled by icon_formatter() (see colDef above)
            break;

        case "image":
            // Handled by Tabulator's built-in "image" formatter (see colDef above)
            break;

        default:
            log_error(`transform__treedb_value_2_table_value() unhandled type '${field_desc.type}' (real_type='${field_desc.real_type}') for field '${field}', topic ${priv.topic_name}`);
            break;

    }

    // Tabulator only accepts string, number, boolean, DOM Node, null, or undefined.
    // Any other object (Array, plain {}) produces a console.warn and an empty cell.
    // This guard catches cases where the backend sends an unexpected type for a field
    // (e.g. list_dict=1 converting an unset string/enum field to []).
    if(value !== null && value !== undefined && typeof value === "object" && !(value instanceof Node)) {
        log_error(`transform__treedb_value_2_table_value() unexpected object value for field '${field}' (type='${field_desc.type}', real_type='${field_desc.real_type}'): ${JSON.stringify(value)}, topic ${priv.topic_name}`);
        value = JSON.stringify(value);
    }

    /*
     *  A string is record data, and Tabulator would parse it as markup
     *  (innerHTML): `a<b` lost its text, a field holding an `<img onerror>`
     *  ran it. Shown as a text node.
     */
    if(typeof value === "string" && value !== "") {
        value = cell_text(value);
    }

    return value;
}

/************************************************************
 *  Build the form template from desc.cols: EVERY field of the
 *  record, the ones that cannot be written included.
 *
 *  They used to be dropped, and a record was then shown as the
 *  handful of its fields somebody may type: an asset opened as
 *  its id alone, with its type, its size, its date and where it
 *  came from -- everything a person opens an asset to read --
 *  nowhere on screen. What a form is for is READING a record;
 *  writing it is one of the two things you can do next.
 *
 *  C_YUI_FORM renders a col that is not `writable` read-only on
 *  its own (`build_form_field_conf`), so this is the whole of
 *  it. What must NOT follow is sending them back:
 *  `strip_read_only_cols()` drops them from every write of the
 *  form (`publish_treedb_write()`), and the reason is written at
 *  `col_goes_back_to_treedb()`.
 *
 *  Still out: hooks (a hook is not a field of the record, it is
 *  the children hanging off it), hidden cols, and the `_`
 *  scaffolding the table adds.
 ************************************************************/
function build_form_template(gobj)
{
    let desc = gobj_read_attr(gobj, "desc");
    let template = [];
    for(let col of desc.cols) {
        if(!col.id || col.id.charAt(0) === '_') {
            continue;
        }
        const field_desc = treedb_get_field_desc(col);
        if(field_desc.is_hidden) {
            continue;
        }
        if(field_desc.type === "hook") {
            continue;   // hooks don't appear in forms
        }
        if(col_is_e2e(col)) {
            /*  Its value is of the end user: this form has no key to
             *  show it, and a value typed here would go in clear (the
             *  server refuses it). An update leaves it as it is. A
             *  create goes without it: when the column is `required`
             *  the server refuses the create, and the node is made by
             *  the view of the app, which has the key (README).  */
            continue;
        }
        template.push(col);
    }
    return template;
}

/************************************************************
 *  Collect the linkable parent rows for every fkey col:
 *  {topic_name: rows}, asked to the topics manager (parent)
 *  with the same command the old embedded form used. Collected
 *  fresh on every dialog open, so new parent rows are always
 *  offered.
 ************************************************************/
function build_fkey_options(gobj)
{
    let desc = gobj_read_attr(gobj, "desc");
    let fkey_options = {};
    for(let col of desc.cols) {
        const field_desc = treedb_get_field_desc(col);
        if(field_desc.type !== "fkey" || !is_object(col.fkey)) {
            continue;
        }
        // HACK we work only with one fkey (same as the whole stack)
        let topic_name = Object.keys(col.fkey)[0];
        if(!topic_name || fkey_options[topic_name] !== undefined) {
            continue;
        }
        let webix = gobj_command(
            gobj_parent(gobj),
            "get_topic_data",
            {topic_name: topic_name},
            gobj
        );
        fkey_options[topic_name] = (webix && is_array(webix.data))? webix.data : [];
    }
    return fkey_options;
}

/************************************************************
 *  Open the edit/create dialog hosting a C_YUI_FORM child.
 *  The child is created fresh on every open (schema and fkey
 *  options are read at its build time) and destroyed on close.
 *  Its EV_SAVE_RECORD (CHILD model) arrives already in treedb
 *  shape — see ac_form_save_record().
 ************************************************************/
function open_form_dialog(gobj, mode, record)
{
    close_form_dialog(gobj);    // only one dialog at a time

    let priv = gobj.priv;
    let desc = gobj_read_attr(gobj, "desc");
    let topic_name = gobj_read_str_attr(gobj, "topic_name");

    let shell = yui_shell_of(gobj);
    if(!shell) {
        log_error(`${gobj_short_name(gobj)}: no shell, cannot open the edit form`);
        return;
    }

    /*  The title says WHAT YOU ARE DOING, and it has to survive a
     *  language change.
     *
     *  It used to be composed here -- `t("new") + " " + t(topic_name)`
     *  -- and handed to the dialog as its `title`, which the header
     *  renders as an i18n KEY. So the composed sentence was looked up
     *  as a key, found nothing, and rendered as itself: right the first
     *  time, because both halves had been translated already, and
     *  FROZEN in that language for the life of the dialog. Switching
     *  language left "Nuevo usuarios" on an English page.
     *
     *  The header carries two halves and only one of them can hold a
     *  key: `title_prefix` is DATA and is never translated, `title` is
     *  the KIND and re-translates. So the record id goes in the prefix
     *  -- it is the one part no language touches -- and the kind takes
     *  the key. The topic name leaves the title: it is what the TAB
     *  behind the dialog says, and the form's own fields say it again,
     *  while "new"/"edit"/"view" is what only this header can tell you.
     *  All three are keys this library already uses.  */
    let pkey = desc.pkey || "id";
    const title = (mode === "create")? "new" : ((mode === "view")? "view" : "edit");
    let title_prefix = "";
    if(mode !== "create") {
        let rid = record ? String(record[pkey] ?? "") : "";
        title_prefix = empty_string(rid)? "" : rid;
    }

    /*  "view" is an "update" that writes nothing: same title, same pkey
     *  handling (readonly), every field read-only and the write half of
     *  the toolbar gone. It is what a row click opens when the table is
     *  NOT in edition mode -- reading a record is the ordinary thing to
     *  want, and until now a click on a row did nothing at all.  */
    let view_only = (mode === "view");
    let form_mode = view_only? "update" : mode;

    /*  A flex column so the hosted form takes the dialog height: fields
     *  scroll internally and the form's bottom toolbar stays visible. */
    let $body = createElement2(
        ['div', {class: 'TREEDB_FORM_BODY',
                 style: 'display:flex; flex-direction:column; height:100%;'}, []]
    );

    /*  The instance this form writes to, kept as the record HAD it: the
     *  widget is not trusted with an address (instance_keys_of()).  */
    priv.form_instance = (form_mode === "update")? instance_keys_of(record, desc) : null;

    let form_plan = write_plan(gobj);
    let form = gobj_create_pure_child(
        "form_" + clean_name(gobj_name(gobj)),
        "C_YUI_FORM",
        {
            template:       build_form_template(gobj),
            record:         record,
            fkey_options:   build_fkey_options(gobj),
            form_mode:      form_mode,
            readonly:       view_only,
            /*  A read-only topic still OPENS its form -- looking at a record
             *  is the point of a replica -- with the cells not editable and
             *  the write half of the toolbar gone. A null plan leaves the
             *  form's own default alone.  */
            ...((view_only? READONLY_FORM_TOOLBAR : form_plan.form_toolbar)?
                {toolbar: view_only? READONLY_FORM_TOOLBAR.slice()
                                   : form_plan.form_toolbar} : {}),
            /*  Editing the raw topic record: structured cols
             *  (template / table / coordinates) are raw JSON editors,
             *  not interpreted into sub-widgets (the pre-merge behaviour). */
            render_mode:    "edit",
            pkey:           desc.pkey || "id",
            topic_name:     topic_name,
            editable:       !form_plan.readonly && !view_only,
            $parent:        $body
        },
        gobj
    );
    priv.form = form;

    let $form_container = gobj_read_attr(form, "$container");
    if($form_container) {
        $form_container.style.flex = "1 1 auto";
        $form_container.style.minHeight = "0";
    }

    /*  The standardized adaptive dialog, like the sibling treedb views: a
     *  centered card with the X at the top-right on desktop, a full-screen
     *  sheet with a back arrow on mobile; Escape / browser Back / backdrop
     *  are wired by the shell. `before_close` preserves the unsaved-changes
     *  guard — it vetoes the dismiss and, on confirm, closes the modal
     *  itself. `on_close` tears the hosted form child down. */
    priv.form_modal = yui_shell_show_modal(shell, $body, {
        dialog:        true,
        logical_class: "TREEDB_FORM_SHEET",
        title_prefix:  title_prefix,
        title:         title,
        t:             t,
        before_close:  function() {
            return form_may_close(gobj);
        },
        on_close:      function() {
            teardown_form_child(gobj);
        }
    });

    gobj_start(form);           // mt_start loads `record` into the form
    refresh_language($body, t); // translate anything the form emitted on start

    /*  The form shows the asset a `file` column names only once the host
     *  has fetched it -- asking the backend is this gclass's action.  */
    request_form_previews(gobj, record);

    /*  Focus the pkey unless the mode made it readonly (update) —
     *  then the first editable field. */
    let $with_focus = $body.querySelector('.with-focus:not([readonly])');
    if(!$with_focus) {
        $with_focus = $body.querySelector(
            'input.input:not([readonly]), textarea, select'
        );
    }
    if($with_focus) {
        $with_focus.focus();
    }
}

/************************************************************
 *  Unsaved-changes guard for the dialog's `before_close` hook.
 *  Returns true to allow the dismiss; otherwise the form has
 *  pending edits, and it asks: the confirm's promise is a VETO
 *  that tells the dialog when the question is over (a Back that
 *  asked gets its history entry back then, below nothing). On
 *  "yes" the confirm closes the modal itself (EV_WINDOW_TO_CLOSE
 *  contract).
 ************************************************************/
function form_may_close(gobj)
{
    let priv = gobj.priv;
    if(priv.form) {
        let kw = {};
        gobj_send_event(priv.form, "EV_WINDOW_TO_CLOSE", kw, gobj);
        if(kw.abort_close) {
            /*  The message the FORM returned, not a copy of it. The dialog
             *  takes its message as an i18n KEY, so a second literal here is
             *  a second key to define — and the one that was here had never
             *  been defined in any locale, which renders as the English
             *  sentence itself, in every language, for ever. */
            return confirm_then(gobj, /* i18n: C_YUI_FORM_I18N_KEYS */ kw.warning || "all changes will be lost",
                {what: "close_form"});
        }
    }
    return true;
}

/************************************************************
 *  Destroy the hosted C_YUI_FORM child. Called from the modal's
 *  on_close — the shell has already removed the dialog DOM and
 *  retired its Escape / history entries.
 ************************************************************/
function teardown_form_child(gobj)
{
    let priv = gobj.priv;
    priv.reading_files = 0;     // a read in flight lands on nobody
    priv.awaiting_write = 0;    // and so does the answer of a write
    priv.form_busy = {busy: false};     // its toolbar goes with it
    priv.form_instance = null;
    if(priv.form) {
        if(gobj_is_running(priv.form)) {
            gobj_stop(priv.form);
        }
        gobj_destroy(priv.form);
        priv.form = null;
    }
    priv.form_modal = null;
}

/************************************************************
 *  Ask, and turn the answer into an EVENT.
 *
 *  A dialog's promise settles outside the machine: acting from its
 *  `.then` puts the decision -- delete these records, throw these
 *  edits away -- in a callback the `machine` trace never sees, and
 *  in a view that may be gone by the time the person answers.
 *
 *  `kw` carries an IDENTITY and never an object: the trace dumps
 *  it, and a gobj, a Tabulator row or a DOM node in there is a
 *  circular structure that breaks the very trace the FSM feeds.
 *
 *  Same shape as C_YUI_SCHEMA_EDITOR's confirm_then(). Answers
 *  the promise of the question, settled once it is over.
 ************************************************************/
function confirm_then(gobj, message, kw)
{
    return yui_shell_confirm_yesnocancel(
        yui_shell_of(gobj), message,
        {t: t, yes_label: "yes", no_label: "no", cancel_label: "cancel"}
    ).then(function(answer) {
        if(answer !== "yes" || gobj_is_destroying(gobj)) {
            return;
        }
        gobj_send_event(gobj, "EV_CONFIRMED", kw, gobj);
    });
}

/************************************************************
 *  Ask before a DELETE, and turn the answer into an EVENT, as
 *  confirm_then() does.
 *
 *  The question is the destructive one: the delete button is red,
 *  and the dialog opens with the focus on cancel, so Enter never
 *  deletes. Up to gobj-ui 7.32.14 it asked with yes / no / cancel,
 *  and its blue "yes" had the focus.
 ************************************************************/
function confirm_delete_then(gobj, question, kw)
{
    return yui_shell_confirm_danger(
        yui_shell_of(gobj), question,
        {t: t, confirm_label: "delete", cancel_label: "cancel"}
    ).then(function(yes) {
        if(!yes || gobj_is_destroying(gobj)) {
            return;
        }
        gobj_send_event(gobj, "EV_CONFIRMED", kw, gobj);
    });
}

/************************************************************
 *  Force the dialog down (bypasses the unsaved guard): used after a
 *  successful save and on teardown. Closing the modal runs its
 *  on_close, which tears the form child down.
 ************************************************************/
function close_form_dialog(gobj)
{
    let priv = gobj.priv;
    if(priv.form_modal) {
        let modal = priv.form_modal;
        priv.form_modal = null;
        modal.close();          // -> on_close -> teardown_form_child
        return;
    }
    teardown_form_child(gobj);
}

/************************************************************
 *  Show the topic's SCHEMA: its `desc` — pkey, cols, types,
 *  flags and fkey targets — in the standardized adaptive
 *  dialog, rendered by a C_YUI_JSON child. A viewer and not a
 *  <pre> dump because a forty-column topic is only readable
 *  collapsed and searchable.
 *
 *  Read-only and offline: the desc is already in this gobj,
 *  so no command is issued and nothing can be edited here.
 ************************************************************/
function open_schema_dialog(gobj)
{
    close_schema_dialog(gobj);      // only one at a time

    let priv = gobj.priv;

    let desc = gobj_read_attr(gobj, "desc");
    if(!desc) {
        log_error(`${gobj_short_name(gobj)}: no desc, no schema to show`);
        return;
    }

    let shell = yui_shell_of(gobj);
    if(!shell) {
        log_error(`${gobj_short_name(gobj)}: no shell, cannot open the schema view`);
        return;
    }

    let json_view = gobj_create_pure_child(
        "schema_" + clean_name(gobj_name(gobj)),
        "C_YUI_JSON",
        {
            /*  No `title`: the dialog header already titles it. The
             *  viewer's own would land inside the dialog, doubling it. */
        },
        gobj
    );
    if(!json_view) {
        log_error(`${gobj_short_name(gobj)}: cannot create the schema viewer`);
        return;
    }
    priv.schema_gobj = json_view;
    gobj_start(json_view);

    let $box = gobj_read_attr(json_view, "$container");
    if(!$box) {
        log_error(`${gobj_short_name(gobj)}: the schema viewer built no $container`);
        teardown_schema_child(gobj);
        return;
    }

    /*  Title split in two halves: the topic name is DATA (never
     *  translated) and "schema" is the kind (carries its i18n key), so
     *  the header re-translates on a language switch. */
    let presented = present_json_popup(gobj, /* i18n: data */ $box, {     // the viewer's own DOM
        name:          "schemawin_" + clean_name(gobj_name(gobj)),
        logical_class: "TREEDB_SCHEMA",
        title_prefix:  gobj_read_str_attr(gobj, "topic_name"),
        title:         "schema",
        icon:          "yi-compass-drafting",
        forget_window: function() {
            priv.schema_win = null;
        },
        on_close:      function() {
            teardown_schema_child(gobj);
        }
    });
    if(!presented) {
        teardown_schema_child(gobj);    // Error already logged
        return;
    }
    priv.schema_modal = presented.modal;
    priv.schema_win = presented.win;

    gobj_send_event(json_view, "EV_SET_JSON", {json: desc}, gobj);
}

/************************************************************
 *  Destroy the hosted C_YUI_JSON child. Called from the
 *  schema modal's on_close — the shell has already removed
 *  the dialog DOM and retired its Escape / history entries.
 ************************************************************/
function teardown_schema_child(gobj)
{
    let priv = gobj.priv;
    if(priv.schema_gobj) {
        if(gobj_is_running(priv.schema_gobj)) {
            gobj_stop(priv.schema_gobj);
        }
        gobj_destroy(priv.schema_gobj);
        priv.schema_gobj = null;
    }
    let win = priv.schema_win;
    priv.schema_win = null;
    retire_popup_window(win);
    priv.schema_modal = null;
}

/************************************************************
 *  Close the schema dialog (teardown, or a second open).
 *  Closing the modal runs its on_close, which tears the
 *  viewer child down.
 ************************************************************/
function close_schema_dialog(gobj)
{
    let priv = gobj.priv;
    if(priv.schema_modal) {
        let modal = priv.schema_modal;
        priv.schema_modal = null;
        modal.close();          // -> on_close -> teardown_schema_child
        return;
    }
    teardown_schema_child(gobj);
}

/************************************************************
 *  Show the JSON document held by ONE CELL — the value of a
 *  dict/list/object/array/blob/template/coordinates col — in
 *  the standardized adaptive dialog, rendered by a C_YUI_JSON
 *  child. The cell can only show a 20-char preview; this is
 *  where the value is actually readable (collapsed, searchable).
 *
 *  Read-only and offline: the record is already in the table,
 *  so no command is issued and nothing can be edited here (the
 *  edit form remains the way to change the value).
 ************************************************************/
function open_cell_json_dialog(gobj, row_id, col_id)
{
    close_cell_json_dialog(gobj);   // only one at a time

    let priv = gobj.priv;

    let tabulator = gobj_read_attr(gobj, "tabulator");
    if(!tabulator) {
        log_error(`${gobj_short_name(gobj)}: no table, no cell to show`);
        return;
    }
    let row = tabulator.getRow(row_id);
    if(!row) {
        log_error(`${gobj_short_name(gobj)}: row '${row_id}' not found in the table`);
        return;
    }
    let value = row.getData()[col_id];
    if(value === undefined) {
        log_error(`${gobj_short_name(gobj)}: row '${row_id}' has no col '${col_id}'`);
        return;
    }

    let shell = yui_shell_of(gobj);
    if(!shell) {
        log_error(`${gobj_short_name(gobj)}: no shell, cannot open the cell json`);
        return;
    }

    let json_view = gobj_create_pure_child(
        "cell_" + clean_name(gobj_name(gobj)),
        "C_YUI_JSON",
        {
            /*  No `title`: the dialog header already titles it. */
        },
        gobj
    );
    if(!json_view) {
        log_error(`${gobj_short_name(gobj)}: cannot create the cell json viewer`);
        return;
    }
    priv.cell_json_gobj = json_view;
    gobj_start(json_view);

    let $box = gobj_read_attr(json_view, "$container");
    if(!$box) {
        log_error(`${gobj_short_name(gobj)}: the cell json viewer built no $container`);
        teardown_cell_json_child(gobj);
        return;
    }

    /*  Title split in two halves, same contract as the schema dialog: the
     *  record id is DATA (never translated) and the column carries its own
     *  i18n key — the shared `col.id` one, so the header re-translates on a
     *  language switch and reads as the raw id where the app defines no key
     *  (exactly what an untranslated column header already shows). */
    let presented = present_json_popup(gobj, /* i18n: data */ $box, {     // the viewer's own DOM
        name:          "cellwin_" + clean_name(gobj_name(gobj)),
        logical_class: "TREEDB_CELL_JSON",
        title_prefix:  String(row_id),
        title:         col_id,
        icon:          "yi-code",
        forget_window: function() {
            priv.cell_json_win = null;
        },
        on_close:      function() {
            teardown_cell_json_child(gobj);
        }
    });
    if(!presented) {
        teardown_cell_json_child(gobj);     // Error already logged
        return;
    }
    priv.cell_json_modal = presented.modal;
    priv.cell_json_win = presented.win;

    gobj_send_event(json_view, "EV_SET_JSON", {json: value}, gobj);
}

/************************************************************
 *  Destroy the hosted C_YUI_JSON child. Called from the cell
 *  modal's on_close — the shell has already removed the dialog
 *  DOM and retired its Escape / history entries.
 ************************************************************/
function teardown_cell_json_child(gobj)
{
    let priv = gobj.priv;
    if(priv.cell_json_gobj) {
        if(gobj_is_running(priv.cell_json_gobj)) {
            gobj_stop(priv.cell_json_gobj);
        }
        gobj_destroy(priv.cell_json_gobj);
        priv.cell_json_gobj = null;
    }
    let win = priv.cell_json_win;
    priv.cell_json_win = null;
    retire_popup_window(win);
    priv.cell_json_modal = null;
}

/************************************************************
 *  Close the cell json dialog (teardown, or a second open).
 *  Closing the modal runs its on_close, which tears the
 *  viewer child down.
 ************************************************************/
function close_cell_json_dialog(gobj)
{
    let priv = gobj.priv;
    if(priv.cell_json_modal) {
        let modal = priv.cell_json_modal;
        priv.cell_json_modal = null;
        modal.close();          // -> on_close -> teardown_cell_json_child
        return;
    }
    teardown_cell_json_child(gobj);
}

/************************************************************
 *  Ask the host for the bytes of ONE asset.
 *
 *  Same contract as the page requests: the transport belongs to the
 *  HOST, so the request goes up as an event and the answer comes back
 *  down as one, correlated by a `req_id` the host echoes. What is parked
 *  here is WHERE the answer goes -- the form's preview of a column, or a
 *  slot of the file popup -- and the watchdog, because a request whose
 *  answer never lands would leave a "loading" on screen for ever.
 *
 *  `target` is kept here and never travels: it holds a gobj and a DOM
 *  node, and a kw is plain json.
 ************************************************************/
const ASSET_TIMEOUT_MS = 30000;

function request_asset(gobj, asset_id, target)
{
    let priv = gobj.priv;
    if(!priv._pending_assets) {
        priv._pending_assets = {};
    }
    let req_id = `a${++priv._asset_seq}`;

    let timer = window.setTimeout(function() {
        gobj_send_event(gobj, "EV_ASSET_FAILED",
            {req_id: req_id, error: "asset request timed out"}, gobj);
    }, ASSET_TIMEOUT_MS);

    priv._pending_assets[req_id] = Object.assign({id: asset_id, timer: timer}, target);

    gobj_publish_event(
        gobj,
        "EV_REQUEST_ASSET",
        {
            topic_name: gobj_read_str_attr(gobj, "topic_name"),
            req_id:     req_id,
            asset_id:   asset_id
        }
    );
}

/************************************************************
 *  Take a parked asset request out, however it ended. Null when
 *  it was already settled (a late answer after a timeout).
 ************************************************************/
function take_pending_asset(gobj, req_id)
{
    let priv = gobj.priv;
    let pend = priv._pending_assets? priv._pending_assets[req_id] : null;
    if(!pend) {
        return null;
    }
    delete priv._pending_assets[req_id];
    if(pend.timer) {
        window.clearTimeout(pend.timer);
    }
    return pend;
}

/************************************************************
 *  Forget every parked asset request: the view is going away,
 *  and a watchdog firing into a stopped gobj is an error for
 *  nothing.
 ************************************************************/
function drop_pending_assets(gobj)
{
    let priv = gobj.priv;
    if(priv._pending_assets) {
        for(const pend of Object.values(priv._pending_assets)) {
            if(pend.timer) {
                window.clearTimeout(pend.timer);
            }
        }
    }
    priv._pending_assets = null;
}

/************************************************************
 *  Ask for the asset of every `file` column the record names,
 *  for the form's preview. One per column: the form shows the
 *  asset the column keeps, which is the first it names.
 ************************************************************/
function request_form_previews(gobj, record)
{
    let priv = gobj.priv;
    if(!record || !priv.form) {
        return;
    }
    let desc = gobj_read_attr(gobj, "desc");
    for(let col of desc.cols) {
        if(!col.id || col.id.charAt(0) === '_') {
            continue;
        }
        const field_desc = treedb_get_field_desc(col);
        if(field_desc.type !== "file" || field_desc.is_hidden) {
            continue;
        }
        let ids = file_cell_ids(record[col.id]);
        if(!ids.length) {
            continue;   /*  a column that names nothing: nothing to fetch  */
        }
        request_asset(gobj, ids[0], {target: "form", form: priv.form, col: col.id});
    }
}

/************************************************************
 *  Show what a `file` cell names -- every asset, when the
 *  column is an array -- in the standardized adaptive dialog.
 *
 *  Unlike the JSON cell this is NOT offline: the row holds the
 *  ids and the bytes are the backend's, so each slot opens as
 *  "loading" and one `get-asset` per id fills it.
 ************************************************************/
function open_cell_file_dialog(gobj, row_id, col_id)
{
    close_cell_file_dialog(gobj);   // only one at a time

    let priv = gobj.priv;

    let tabulator = gobj_read_attr(gobj, "tabulator");
    if(!tabulator) {
        log_error(`${gobj_short_name(gobj)}: no table, no file cell to show`);
        return;
    }
    let row = tabulator.getRow(row_id);
    if(!row) {
        log_error(`${gobj_short_name(gobj)}: row '${row_id}' not found in the table`);
        return;
    }
    let ids = file_cell_ids(row.getData()[col_id]);
    if(!ids.length) {
        log_error(`${gobj_short_name(gobj)}: row '${row_id}' col '${col_id}' names no file`);
        return;
    }

    /*  The id is DATA, shown whole: it is what a person pastes into a
     *  command or compares, and the cell could only show it cut.  */
    let $items = ids.map((id) => createElement2(
        ['div', {class: 'CELL_FILE_ITEM'}, [
            ['div', {class: 'CELL_FILE_SLOT'}, [
                ['span', {class: 'CELL_FILE_LOADING', i18n: 'loading'}, 'loading']
            ]],
            ['div', {class: 'CELL_FILE_CAPTION'}, [
                ['span', {class: 'CELL_FILE_ID'}, text_node(id)]
            ]]
        ]]
    ));
    let $box = createElement2(['div', {class: 'TREEDB_CELL_FILE'}, $items]);

    /*  Title in two halves, same contract as the JSON cell: the record id
     *  is DATA and the column carries its own i18n key.  */
    let presented = present_json_popup(gobj, $box, {
        name:          "filewin_" + clean_name(gobj_name(gobj)),
        logical_class: "TREEDB_CELL_FILE",
        title_prefix:  String(row_id),
        title:         col_id,
        icon:          "yi-eye",
        forget_window: function() {
            priv.cell_file_win = null;
        },
        on_close:      function() {
            teardown_cell_file(gobj);
        }
    });
    if(!presented) {
        return;     // Error already logged
    }
    priv.cell_file_box = $box;
    priv.cell_file_modal = presented.modal;
    priv.cell_file_win = presented.win;

    ids.forEach((id, i) => {
        request_asset(gobj, id, {target: "popup", box: $box, slot: i});
    });
}

/************************************************************
 *  Fill one slot of the file popup with what came back.
 ************************************************************/
function fill_cell_file_slot(gobj, pend, answer, error)
{
    let priv = gobj.priv;
    if(!priv.cell_file_box || priv.cell_file_box !== pend.box) {
        return;     /*  that popup was closed or replaced: nobody to show it to  */
    }
    let $item = pend.box.querySelectorAll('.CELL_FILE_ITEM')[pend.slot];
    let $slot = $item? $item.querySelector('.CELL_FILE_SLOT') : null;
    let $caption = $item? $item.querySelector('.CELL_FILE_CAPTION') : null;
    if(!$slot || !$caption) {
        log_error(`${gobj_short_name(gobj)}: file popup has no slot ${pend.slot}`);
        return;
    }

    yui_asset_release($slot);
    $slot.replaceChildren(yui_asset_element(error? null: answer, {
        detail: error || pend.id,
        alt:    pend.id,
        class:  'CELL_FILE_MEDIA'
    }));
    refresh_language($slot, t);

    if(!error && answer) {
        let meta = [answer.content_type, yui_file_size_label(answer.size)]
            .filter((s) => !!s).join(" · ");
        if(meta) {
            $caption.appendChild(
                createElement2(['span', {class: 'CELL_FILE_META'}, text_node(meta)])
            );
        }
        /*  Full size, in the browser's own viewer: a photo is read at its
         *  size, not at the popup's.  */
        let $open = yui_asset_open_link(answer);
        if($open) {
            $caption.appendChild($open);
        }
    }
}

/************************************************************
 *  Retire the file popup. Called from its on_close -- the
 *  shell or the window has already removed the DOM. The blob
 *  urls it made are revoked; answers still in flight for it
 *  land on nobody (fill_cell_file_slot checks the box).
 ************************************************************/
function teardown_cell_file(gobj)
{
    let priv = gobj.priv;
    yui_asset_release(priv.cell_file_box);
    priv.cell_file_box = null;
    let win = priv.cell_file_win;
    priv.cell_file_win = null;
    retire_popup_window(win);
    priv.cell_file_modal = null;
}

/************************************************************
 *  Close the file popup (teardown, or a second open).
 ************************************************************/
function close_cell_file_dialog(gobj)
{
    let priv = gobj.priv;
    if(priv.cell_file_modal) {
        let modal = priv.cell_file_modal;
        priv.cell_file_modal = null;
        modal.close();          // -> on_close -> teardown_cell_file
        return;
    }
    teardown_cell_file(gobj);
}

/************************************************************
 *  Ask the host to open the rows of `topic_name` whose `fkey`
 *  names this row -- what a hook of this row links.
 ************************************************************/
function publish_open_linked(gobj, topic_name, fkey, parent_id, hook)
{
    gobj_publish_event(gobj, "EV_OPEN_LINKED", {
        topic_name:     topic_name,
        fkey:           fkey,
        parent_topic:   gobj_read_str_attr(gobj, "topic_name"),
        parent_id:      parent_id,
        hook:           hook
    });
}

/************************************************************
 *  "Which child topic?" -- for a hook whose children live in
 *  more than one. The standardized dialog, so Escape, Back and
 *  a click outside close it like every other one.
 ************************************************************/
function open_hook_choice_dialog(gobj, targets, parent_id, hook)
{
    close_hook_choice(gobj);
    let priv = gobj.priv;
    let shell = yui_shell_of(gobj);
    if(!shell) {
        log_error(`${gobj_short_name(gobj)}: no shell, cannot ask which topic to open`);
        return;
    }
    /*  The topic names are shown as the schema has them, untranslated,
     *  like the tabs that name them.  */
    let $body = createElement2(
        ['div', {class: 'TREEDB_HOOK_CHOICE'}, targets.map((tg) => {
            return ['button', {
                class: 'button HOOK_CHOICE_TOPIC',
                type: 'button',
                title: tg.topic_name,
                'aria-label': tg.topic_name
            }, [
                ['span', {}, text_node(tg.topic_name)]
            ], {
                click: () => {
                    gobj_send_event(gobj, "EV_CHOOSE_LINKED", {
                        topic_name: tg.topic_name,
                        fkey:       tg.fkey,
                        parent_id:  parent_id,
                        hook:       hook
                    }, gobj);
                }
            }];
        })]
    );
    priv.hook_choice_modal = yui_shell_show_modal(shell, $body, {
        dialog:        true,
        logical_class: "TREEDB_HOOK_CHOICE_SHEET",
        title:         "choose a topic",
        t:             t,
        on_close:      function() {
            priv.hook_choice_modal = null;
        }
    });
}

/************************************************************
 *  Close "which child topic?" if it is open.
 ************************************************************/
function close_hook_choice(gobj)
{
    let priv = gobj.priv;
    if(priv.hook_choice_modal) {
        let modal = priv.hook_choice_modal;
        priv.hook_choice_modal = null;
        modal.close();
    }
}

/************************************************************
 *  Does this row's `pf.fkey` name the parent record? The fkey
 *  arrives as one ref, a list of them or a dict keyed by ref,
 *  each in any of the shapes treedb_decoder_fkey() reads. The
 *  topic and the hook are compared when the ref carries them:
 *  one row can hang from the same parent through two hooks.
 ************************************************************/
function row_links_to(gobj, data, pf)
{
    let col = get_schema_col(gobj, pf.fkey);
    let v = data? data[pf.fkey] : null;
    if(!col || v === null || v === undefined || v === "") {
        return false;
    }
    let refs;
    if(is_array(v)) {
        refs = v;
    } else if(is_object(v) && v.id === undefined) {
        refs = Object.keys(v);
    } else {
        refs = [v];
    }
    for(let ref of refs) {
        if(ref === null || ref === undefined || ref === "") {
            continue;
        }
        let fk = treedb_decoder_fkey(col, ref);
        if(!fk || String(fk.id) !== pf.parent_id) {
            continue;
        }
        if(fk.topic_name && pf.parent_topic && fk.topic_name !== pf.parent_topic) {
            continue;
        }
        if(fk.hook_name && pf.hook && fk.hook_name !== pf.hook) {
            continue;
        }
        return true;
    }
    return false;
}

/************************************************************
 *  The ONE programmatic filter of the table: the parent filter
 *  AND the search term. Kept as state and applied here, because
 *  Tabulator's setFilter() replaces every programmatic filter.
 *  Before `tableBuilt` the state waits; tableBuilt applies it.
 ************************************************************/
function apply_row_filters(gobj)
{
    let priv = gobj.priv;
    let tabulator = gobj_read_attr(gobj, "tabulator");
    if(!tabulator) {
        log_error(`${gobj_short_name(gobj)}: no table to filter`);
        return;
    }
    if(!tabulator._ready) {
        return;     /*  tableBuilt applies it  */
    }
    let term = priv.search_term || "";
    let pf = priv.parent_filter;
    if(!term && !pf) {
        tabulator.clearFilter();
        return;
    }
    let desc = gobj_read_attr(gobj, "desc");
    let hidden = e2e_columns(desc ? desc.cols : null);
    tabulator.setFilter(function(data) {
        if(pf && !row_links_to(gobj, data, pf)) {
            return false;
        }
        /*  A treedb row is not flat: an fkey arrives as a list of
         *  objects. `row_matches()` walks into them and reads only the
         *  `id` of an fkey. See yui_row_search.js.  An `e2e` column
         *  is a mask in the table: its ciphertext would match a short
         *  term by chance, in a row that shows no reason.  */
        return !term || row_matches(data, term, hidden);
    });
}

/************************************************************
 *  Show or hide the chip that says the parent filter is on.
 ************************************************************/
function render_parent_filter(gobj)
{
    let priv = gobj.priv;
    let $chip = priv.$parent_filter;
    if(!$chip) {
        log_error(`${gobj_short_name(gobj)}: no parent-filter chip to paint`);
        return;
    }
    let pf = priv.parent_filter;
    if(!pf) {
        $chip.classList.add("is-hidden");
        return;
    }
    let $topic = $chip.querySelector(".PARENT_FILTER_TOPIC");
    $topic.textContent = pf.parent_topic;
    $chip.querySelector(".PARENT_FILTER_ID").textContent = pf.parent_id;
    $chip.classList.remove("is-hidden");
}

/************************************************************
 *  True if the topic's pkey col carries the "rowid" flag.
 ************************************************************/
function pkey_is_rowid(gobj)
{
    let desc = gobj_read_attr(gobj, "desc");
    let col_pkey = kwid_find_one_record(
        gobj,
        desc.cols,  // kw
        null,       // ids
        {           // jn_filter
            "id": desc.pkey
        }
    );
    if(!col_pkey) {
        return false;
    }
    return str_in_list(col_pkey.flag, "rowid");
}

/************************************************************
 *  Show the edit "update" form of a row (record)
 *  internally called from the icon edit at Op column
 ************************************************************/
function show_edit_form(gobj, row)
{
    /*  a rowid pkey has no "update": every save appends a new
     *  instance (timeranger semantics) — open in create mode  */
    let mode = pkey_is_rowid(gobj)? "create" : "update";
    open_form_dialog(gobj, mode, row);
}

/************************************************************
 *  Does a click on this column already mean something else?
 *
 *  The `_` columns are the table's own scaffolding (the selection
 *  checkbox, the Op buttons); a hook opens its children, a col
 *  holding a json document opens it in a viewer, and a `file` col
 *  opens its asset in a popup. Anything else is plain data, and a
 *  click on it means "show me this record".
 *
 *  `file` was missing when its popup arrived (7.23.159), so a click
 *  on a photo opened the popup AND the record on top of it: Tabulator
 *  fires `rowClick` from its own dispatcher, and the cell's
 *  stopPropagation() does not reach it.
 *
 *  Asked of the field TYPE only, the one the column's `cellClick` is
 *  chosen by (create_tabulator). It also asked the REAL type, and an
 *  fkey to several parents is an `array` that draws as text with no
 *  click of its own: a click on it opened nothing at all.
 ************************************************************/
const CELL_WITH_ACTION = [
    "hook", "object", "dict", "template", "array", "list",
    "coordinates", "blob", "gbuffer", "file"
];

function cell_has_its_own_action(gobj, field)
{
    if(!field || field.charAt(0) === '_') {
        return true;
    }
    let col = get_schema_col(gobj, field);
    if(!col) {
        return false;
    }
    const field_desc = treedb_get_field_desc(col);
    return CELL_WITH_ACTION.includes(field_desc.type);
}

/************************************************************
 *  Show a record to be READ: every field, none of them editable.
 *  What a row click opens while the table is not in edition mode.
 ************************************************************/
function show_view_form(gobj, row)
{
    open_form_dialog(gobj, "view", row);
}

/************************************************************
 *  Show the edit "create" form to a new record
 *  internally called from the top toolbar +New button
 ************************************************************/
function show_create_form(gobj, row)
{
    open_form_dialog(gobj, "create", row);
}

/************************************************************
 *  Return column schema of field id
 ************************************************************/
function get_schema_col(gobj, id)
{
    let desc = gobj_read_attr(gobj, "desc");
    for (let i = 0; i < desc.cols.length; i++) {
        let col = desc.cols[i];
        if(col.id === id) {
            return col;
        }
    }
    return null;
}

/************************************************************
 *  The record the FORM hands over, without the columns that do
 *  not go back to treedb (see col_goes_back_to_treedb()). The
 *  form has already encoded the values, so only the columns are
 *  taken out; keys that are not columns are left as they are.
 ************************************************************/
function strip_read_only_cols(gobj, record)
{
    let row = {};
    for(let field_name of Object.keys(record || {})) {
        let col = get_schema_col(gobj, field_name);
        if(col && !col_goes_back_to_treedb(gobj_read_attr(gobj, "desc"), col)) {
            continue;
        }
        row[field_name] = record[field_name];
    }
    return row;
}

/************************************************************
 *  Convert from frontend to backend
 *  operation: "create" "update"
 ************************************************************/
function transform__form_record_2_treedb_record(gobj, kw, operation)
{
    let desc = gobj_read_attr(gobj, "desc");
    let pkey = desc.pkey || "id";
    let row = {};

    for(let field_name of Object.keys(kw)) {
        if(empty_string(field_name)) {
            continue;
        }
        let col = get_schema_col(gobj, field_name);
        if(!col) {
            continue;
        }

        if(!col_goes_back_to_treedb(gobj_read_attr(gobj, "desc"), col)) {
            continue;
        }

        let value = kw[field_name];
        row[field_name] = transform__form_value_2_treedb_value(
            gobj, col, value, operation
        );
    }

    if(operation === "create" && empty_string(row[pkey])) {
        /*  The store hands out another id, and an `e2e` value is bound to
         *  the id it was encrypted for: in the new node it would decrypt
         *  for nobody. The copy goes without it.  */
        for(let col of desc.cols) {
            if(col_is_e2e(col)) {
                delete row[col.id];
            }
        }
    }
    return row;
}

/************************************************************
 *  Convert from frontend to backend
 *  operation: "create" "update"
 ************************************************************/
function transform__form_value_2_treedb_value(gobj, col, value, operation)
{
    const field_desc = treedb_get_field_desc(col);

    switch(field_desc.type) {
        case "rowid":
        case "qualified":
            /*  The store hands the key out: a rowid from the topic size, a
             *  qualified id from the parent and the name.  */
            if(operation==="create") {
                value = "";
            }
            break;

        case "string":
        case "email":
        case "password":
        case "url":
        case "image":
        case "tel":
        case "version":
            break;

        case "integer":
            value = parseInt(value) || 0;
            break;
        case "real":
            value = parseFloat(value)  || 0.0;
            break;
        case "boolean":
            value = parseBoolean(value);
            break;

        case "hook":    // Convert data from frontend to backend
            value = null;
            break;

        /*  A `file` column is written by the FORM, which sends the bare
         *  id and lets treedb expand it (the client never learns the
         *  derived hook name). In the table it is not editable in place.  */
        case "file":
            break;

        case "fkey":    // Convert data from frontend to backend
            value = build_fkey_ref(gobj, col, value);
            break;

        case "object":
        case "dict":
        case "template":
        case "array":
        case "list":
        case "coordinates":
        case "blob": {
            /*  A value that is no json of the column's shape is logged and
             *  handed on AS IT IS, the same as C_YUI_FORM does: an empty
             *  {} / [] in its place is a value nobody wrote (a copy put it
             *  on the clipboard, a save wiped the column). The form refuses
             *  to save such a field before it gets here.  */
            let r = parse_json_field(value, field_desc.type);
            if(r.error) {
                log_error(`${gobj_short_name(gobj)}: column '${col.id}' (${field_desc.type}) holds no valid json, handed on as it is`);
            } else {
                value = r.value;
            }
            break;
        }

        case "enum":
            switch(field_desc.real_type) {
                case "string":
                    if(is_array(value)) {
                        if(value.length > 0) {
                            value = value[0];
                        } else {
                            value = "";
                        }
                    }
                    break;
                case "object":
                case "dict":
                case "array":
                case "list":
                    break;
                default:
                    log_error("col type unknown 6: " + field_desc.real_type);
                    break;
            }
            break;

        case "now":
        case "time":
            switch(field_desc.real_type) {
                case "string":
                    if(value && is_date(value)) {
                        value = value.toISOString();
                    } else if(typeof value === "number" && value > 0) {
                        /*  The form hands an epoch in seconds (form_time_value);
                         *  a string column stores the instant as ISO text.  */
                        value = new Date(value * 1000).toISOString();
                    }
                    break;
                case "integer":
                    if(value && is_date(value)) {
                        value = (value.getTime())/1000;
                    }
                    break;
                default:
                    log_error("col type unknown 7: " + field_desc.real_type);
                    break;
            }
            break;

        case "color":
            switch(field_desc.real_type) {
                case "string":
                    // TODO
                    break;
                case "integer":
                    // TODO
                    break;
                default:
                    log_error("col type unknown 7: " + field_desc.real_type);
                    break;
            }
            break;

        default:
            log_error("col type unknown 8: " + field_desc.type);
            break;
    }

    return value;
}

/************************************************************
 *
 ************************************************************/
function fkey_in_col(col, topic_name, hook_name)
{
    let hook_name_ = col.fkey[topic_name];

    if(hook_name === hook_name_) {
        return true;
    }
    return false;
}

/************************************************************
 *
 ************************************************************/
function build_fkey_ref(gobj, col, value)
{
    let refs = null;

    switch(col.type) {
        case "string":
            break;

        case "object":
        case "dict":
            refs = {};
            break;

        case "array":
        case "list":
            refs = [];
            break;

        default:
            log_error("Merde type: " + col.type);
            return null;
    }

    if(is_array(value)) {
        for(let i=0; i<value.length; i++) {
            let v = value[i];
            if(is_string(v)) {
                // HACK we work only with one fkey
                let topic_name = Object.keys(col.fkey)[0]; // Get the first key
                let hook = col.fkey[topic_name];
                switch(col.type) {
                    case "string":
                        return topic_name + "^" + v + "^" + hook;

                    case "object":
                    case "dict":
                        refs[topic_name + "^" + v + "^" + hook] = true;
                        break;

                    case "array":
                    case "list":
                        refs.push(topic_name + "^" + v + "^" + hook);
                        break;
                }

            } else if(is_object(v)) {
                let topic_name = v.topic_name;
                let hook = v.hook_name;
                if(!fkey_in_col(col, topic_name, hook)) {
                    continue;
                }
                switch(col.type) {
                    case "string":
                        return topic_name + "^" + v.id + "^" + hook;

                    case "object":
                    case "dict":
                        refs[topic_name + "^" + v.id + "^" + hook] = true;
                        break;

                    case "array":
                    case "list":
                        refs.push(topic_name + "^" + v.id + "^" + hook);
                        break;
                }
            } else {
                log_error("Merde value1: " + v);
                return null;
            }
        }
    } else {
        log_error("Merde value2: " + value);
        return null;
    }

    return refs;
}





/***************************************************************
 *  A read-only topic refuses the write EVENTS too, not only their
 *  buttons. The buttons are gone, but an event can still arrive: a
 *  keyboard path, a hosted form that outlived the flag, a caller that
 *  sends EV_SAVE_RECORD itself. Refusing here is what makes `readonly`
 *  a state of the gclass rather than a way of drawing it -- and it
 *  fails LOUDLY, because an ignored write is how the backend used to
 *  behave and what this whole change exists to stop.
 ***************************************************************/
function write_plan(gobj)
{
    return plan_treedb_writes({
        readonly:               gobj_read_bool_attr(gobj, "readonly"),
        with_edition_mode:      gobj_read_bool_attr(gobj, "with_edition_mode"),
        with_new_button:        gobj_read_bool_attr(gobj, "with_new_button"),
        with_delete_button:     gobj_read_bool_attr(gobj, "with_delete_button"),
        with_paste_button:      gobj_read_bool_attr(gobj, "with_paste_button"),
        with_in_row_edit_icons: gobj_read_bool_attr(gobj, "with_in_row_edit_icons")
    });
}

/***************************************************************
 *  A read-only topic refuses the write EVENTS too, not only their
 *  buttons.
 ***************************************************************/
function refuse_if_readonly(gobj, event)
{
    if(!gobj_read_bool_attr(gobj, "readonly")) {
        return false;
    }
    log_error(`${gobj_short_name(gobj)}: ${event} refused, topic ` +
        `'${gobj_read_str_attr(gobj, "topic_name")}' is READ-ONLY`);
    return true;
}


                    /***************************
                     *      Actions
                     ***************************/




/************************************************************
 *  From external, at the beginning, load all topic data
 ************************************************************/
/***************************************************************
 *  One of MY json viewers (the schema, a cell, the table's records)
 *  met a `__collapsed__` sentinel and the reader opened it. The
 *  viewer never fetches: it asks its host, and waits on "loading"
 *  until it is answered. This view holds records, not a store it can
 *  read a subtree of -- the lazy drill is `print-tranger`, which the
 *  TOPICS view runs for its own viewer, over a whole tranger -- so the
 *  answer is that it cannot, and the viewer shows that on the stub
 *  instead of loading for ever.
 ***************************************************************/
function ac_expand_path(gobj, event, kw, src)
{
    let path = (kw && kw.path) || "";

    gobj_send_event(src, "EV_SUBTREE_ERROR", {
        path:      path,
        i18n:      "this part cannot be loaded here",
        by_design: true
    }, gobj);
    return 0;
}

/***************************************************************
 *  The language changed (the shell publishes it after the app switched).
 *
 *  The column headers carry their key (col_label's title formatter emits a
 *  data-i18n span), so refresh_language() has already re-translated them.
 *  What it cannot reach is what TABULATOR itself renders: its paginator, its
 *  placeholder, its loading/error notices — drawn once, from its own lang
 *  dict. Re-apply it in the new language.
 ***************************************************************/
function ac_language_changed(gobj, event, kw, src)
{
    let bar = gobj_read_attr(gobj, "selection_bar");
    if(bar) {
        bar.refresh();      /*  a count composed at render time  */
    }
    let tabulator = gobj_read_attr(gobj, "tabulator");
    if(!tabulator) {
        return 0;
    }
    yui_tabulator_relocalize(tabulator, t);
    try {
        tabulator.options.placeholder =
            t("no data available", {defaultValue: "No data available"});
        /*  Re-setting the locale makes Tabulator re-run the title formatter on
         *  the EXISTING header cell, which APPENDS its span to the one already
         *  there ("Device GroupDevice Group"). Rebuilding the columns from
         *  their own definitions renders each header once, from scratch.  */
        tabulator.setColumns(tabulator.getColumnDefinitions());
    } catch(e) {
        log_error(`${gobj_short_name(gobj)}: cannot re-render the table: ${e}`);
        return -1;
    }
    return 0;
}

/************************************************************
 *  The user icons changed (published by the shell): the cells
 *  of an `icon` column decided when they were drawn whether
 *  their name was an icon, so they are drawn again.
 ************************************************************/
function ac_icons_changed(gobj, event, kw, src)
{
    let tabulator = gobj_read_attr(gobj, "tabulator");
    if(!tabulator) {
        return 0;
    }
    let desc = gobj_read_attr(gobj, "desc");
    let cols = (desc && Array.isArray(desc.cols))? desc.cols : [];
    let icon_cols = cols.filter(col =>
        col && col.id && treedb_get_field_desc(col).type === "icon"
    );
    if(icon_cols.length === 0) {
        return 0;
    }
    try {
        for(const row of tabulator.getRows()) {
            row.reformat();
        }
    } catch(e) {
        log_error(`${gobj_short_name(gobj)}: cannot redraw the icon cells: ${e}`);
        return -1;
    }
    return 0;
}

function ac_load_nodes(gobj, event, kw, src)
{
    let data = kw;
    if(!is_array(data)) {
        log_error("ac_load_nodes(): FormTable, data MUST be an array");
        trace_msg(data);
        return -1;
    }

    let tabulator = gobj_read_attr(gobj, "tabulator");
    if(tabulator) {
        /*
         *  setData: Load data into the table. The old rows will be removed.
         *  Guard: defer until tableBuilt fires if Tabulator isn't ready yet.
         */
        if(tabulator._ready) {
            yui_tabulator_close_editor(tabulator, gobj_short_name(gobj));
            tabulator.setData(data);
        } else {
            tabulator._pendingData = data;
        }
    }

    /*
     *  TODO scroll to the updated row ???
     *  Select only if it has update/create mode
     */
    // if(data.length == 1) {
    //     if(!with_webix_id) {
    //         gobj_send_event(gobj, "EV_RECORD_BY_ID", {id:data[0].id}, gobj);
    //     } else {
    //         gobj_send_event(gobj, "EV_FIRST_RECORD", {}, gobj);
    //     }
    // } else if(data.length > 1) {
    //     if(last_selected_id) {
    //         gobj_send_event(gobj, "EV_RECORD_BY_ID", {id:last_selected_id.id}, gobj);
    //     } else {
    //         gobj_send_event(gobj, "EV_FIRST_RECORD", {}, gobj);
    //     }
    // }

    return 0;
}

/************************************************************
 *  From external, load node created
 ************************************************************/
function ac_load_node_created(gobj, event, kw, src)
{
    let data = kw;
    if(!is_array(data)) {
        log_error("ac_load_node_created(): FormTable, data MUST be an array");
        trace_msg(data);
        return -1;
    }

    let tabulator = gobj_read_attr(gobj, "tabulator");
    if(tabulator) {
        for(let record of data) {
            tabulator.addData([record]); // Add a new row to table
        }
    }

    /*
     *  TODO scroll to the updated row ???
     *  Select only if it has update/create mode
     */

    return 0;
}

/************************************************************
 *  From external, load node updated
 ************************************************************/
function ac_load_node_updated(gobj, event, kw, src)
{
    let data = kw;
    if(!is_array(data)) {
        log_error("ac_load_node_updated(): FormTable, data MUST be an array");
        trace_msg(data);
        return -1;
    }

    let tabulator = gobj_read_attr(gobj, "tabulator");
    if(tabulator) {
        for(let record of data) {
            /*
             *  updateData() REJECTS the promise on a row it cannot find and
             *  nobody awaits it, so the rejection surfaces as an unhandled
             *  "Update Error - Unable to find row" that names neither the
             *  gclass nor the topic. Ask first, like ac_node_deleted does.
             *
             *  A table nobody has opened holds NO rows, and a node event for
             *  it is not news: its rows are read when the topic is shown. A
             *  row missing from a table that IS loaded is.
             */
            let row = tabulator.getRow(record.id);
            if(row) {
                /*  Tabulator 6.6.0 redraws only the cells whose value changes
                 *  (strict !==, as below), and throws, painting half the row,
                 *  when one of them is the cell in edition. So the editor is
                 *  cancelled only then: the echo of the reader's own write of
                 *  the previous cell, arriving while Tab has opened the next
                 *  one, leaves it open and what is being typed in it.  */
                let $row = row.getElement();
                let $ed = $row? $row.querySelector(".tabulator-editing") : null;
                let ed_field = $ed? $ed.getAttribute("tabulator-field") : null;
                if(ed_field && Object.hasOwn(record, ed_field) &&
                        record[ed_field] !== row.getData()[ed_field]) {
                    log_warning(`${gobj_short_name(gobj)}: row '${record.id}' changed ` +
                        `'${ed_field}' under its open editor: the edit is cancelled`);
                    yui_tabulator_close_editor(tabulator, gobj_short_name(gobj));
                }
                tabulator.updateData([record]).catch((e) => {
                    log_error(`${gobj_short_name(gobj)}: cannot update row '${record.id}': ${e}`);
                });
            } else if(tabulator.getDataCount() > 0) {
                log_error(`${gobj_short_name(gobj)}: updated node is not in ` +
                    `the loaded table: ${record.id}`);
            }
        }
    }

    /*
     *  TODO scroll to the updated row ???
     *  Select only if it has update/create mode
     */

    return 0;
}

/************************************************************
 *  From external
 ************************************************************/
function ac_node_deleted(gobj, event, kw, src)
{
    let data = kw;
    if(!is_array(data)) {
        log_error("ac_node_deleted(): FormTable, data MUST be an array");
        trace_msg(data);
        return -1;
    }

    let tabulator = gobj_read_attr(gobj, "tabulator");

    if(tabulator) {
        for(let record of data) {
            const row = tabulator.getRow(record.id);
            if(row) {
                // Delete the row by pkey value
                tabulator.deleteRow(record.id);
            } else {
                log_error("delete_data: record not found: " + record.id);
            }
        }
    }

    /*  There WAS a commented-out `deselectRow()` here, asking whether it was
     *  needed. It is not: Tabulator's own SelectRow module subscribes to
     *  `row-deleting` and deselects the row it is about to remove, so a
     *  deleted row cannot stay in the selection.
     *
     *  What IS needed is this line. That deselect is SILENT
     *  (`_deselectRow(row, true)`), so no `rowDeselected` arrives, no
     *  EV_UNSELECT_ROWS is sent, and everything the selection drives would
     *  keep describing rows that are gone: the bar saying "3 selected" over a
     *  table with none, and Delete and Copy still enabled.  */
    render_selection_state(gobj);

    return 0;
}

/************************************************************
 *  General Edit button clicked:
 *  Set/Reset edition mode
 *      In edition mode the general New/Delete buttons are activated,
 *      and the Op column is visible (with row's edit/delete icons)
 ************************************************************/
function ac_edition_mode(gobj, event, kw, src)
{
    if(refuse_if_readonly(gobj, event)) {
        return -1;      /*  Error already logged  */
    }
    let tabulator = gobj_read_attr(gobj, "tabulator");

    /*
     *  Set button states according to editable state
     */
    let editable = gobj_read_bool_attr(gobj, "editable");
    editable = !editable;
    gobj_write_bool_attr(gobj, "editable", editable);

    let $container = gobj_read_attr(gobj, "$container");
    let $button_edit_record = $container.querySelector(`.button-edit-record`);
    let $button_new_record = $container.querySelector(`.button-new-record`);
    let $button_delete_record = $container.querySelector(`.button-delete-record`);
    let $button_copy_record = $container.querySelector(`.button-copy-record`);
    let $button_paste_record = $container.querySelector(`.button-paste-record`);

    if(editable) {
        /*
         *  Set edition mode
         */
        /*  with_new_button / with_delete_button = false build no button  */
        if($button_edit_record) {
            $button_edit_record.classList.add('is-primary');
        }
        if($button_new_record) {
            $button_new_record.classList.add('is-info');
            $button_new_record.removeAttribute("disabled");
        }
        if($button_delete_record) {
            $button_delete_record.classList.add('is-danger');
        }

        tabulator.showColumn('_operation');
        tabulator.showColumn('_check_box_state_');

        /*  with_copy_button / with_paste_button = false build no button  */
        if($button_paste_record) {
            $button_paste_record.removeAttribute("disabled");
        }

        let rows = yui_selected_rows(tabulator);
        if (rows.length) {
            if($button_delete_record) {
                $button_delete_record.removeAttribute("disabled");
            }
            if($button_copy_record) {
                $button_copy_record.removeAttribute("disabled");
            }
        }

    } else {
        /*
         *  Remove edition mode
         */
        if($button_edit_record) {
            $button_edit_record.classList.remove('is-primary');
        }
        if($button_new_record) {
            $button_new_record.classList.remove('is-info');
            $button_new_record.setAttribute("disabled", true);
        }
        if($button_delete_record) {
            $button_delete_record.classList.remove('is-danger');
            $button_delete_record.setAttribute("disabled", true);
        }

        tabulator.hideColumn('_operation');
        tabulator.hideColumn('_check_box_state_');

        /*  The selection belongs to edition: outside it the checkbox
         *  column is hidden, and a row left ticked stayed painted with
         *  nothing on screen to untick it or to act on it.  */
        yui_clear_selection(tabulator);

        if($button_copy_record) {
            $button_copy_record.setAttribute("disabled", true);
        }
        if($button_paste_record) {
            $button_paste_record.setAttribute("disabled", true);
        }
    }

    render_selection_bar(gobj);

    return 0;
}

/************************************************************
 *  From internal
 *  From general top toolbar "New" button
 *  FLow:
 *      - the form will create a new record and save it to the backend,
 *      - the backend will broadcast the new record that will be added to table
 ************************************************************/
function ac_new_row(gobj, event, kw, src)
{
    if(refuse_if_readonly(gobj, event)) {
        return -1;      /*  Error already logged  */
    }
    /*
     *  Build default values. TODO should this not be in the desc configuration?
     */
    let row = {};
    let desc = gobj_read_attr(gobj, "desc");
    for (let i = 0; i < desc.cols.length; i++) {
        let col = desc.cols[i];
        if(!col.id || col.id[0]==='_') {
            continue;
        }

        const field_desc = treedb_get_field_desc(col);
        switch(field_desc.type) {
            case "now":
                row[col.id] =  Math.floor(Date.now() / 1000);
                break;
            case "template":
                if(col.template) {
                    row[col.id] = col.template;
                }
                break;
            default:
                if(field_desc.default_value !== undefined) {
                    row[col.id] = field_desc.default_value;
                }
                break;
        }
    }

    show_create_form(gobj, row);

    return 0;
}

/************************************************************
 *  From internal
 *  - From the general top toolbar "Delete" button
 *      It will use the selected rows to delete them
 *          kw {} empty
 *  - From the column _operation delete icon inside a row
 *      It will delete this one row
 *          kw {row:}
 *
 *  What crosses the confirmation is the rows' IDENTITY, never their
 *  position: the view applies EV_TREEDB_NODE_* of every writer while the
 *  dialog is open, and a position names whatever row sits there when the
 *  person answers -- with force:true.
 ************************************************************/
function ac_delete_rows(gobj, event, kw, src)
{
    if(refuse_if_readonly(gobj, event)) {
        return -1;      /*  Error already logged  */
    }
    let tabulator = gobj_read_attr(gobj, "tabulator");

    if(json_size(kw) === 0) {
        /*----------------------------*
         *  Delete selected rows
         *----------------------------*/
        let rows = yui_selected_rows(tabulator);
        if (!rows.length) {
            yui_shell_confirm_ok(
                yui_shell_of(gobj), 'please select some row',
                {t: t, ok_label: "accept"}
            );
            return 0;
        }

        confirm_delete_then(gobj, build_delete_question(gobj, rows),
            {what: "delete_selection", ids: yui_row_ids(tabulator, rows)});

    } else {
        /*----------------------------*
         *  Delete one row
         *  {row: }
         *----------------------------*/
        confirm_delete_then(gobj, build_delete_question(gobj, kw.row),
            {what: "delete_row", ids: yui_row_ids(tabulator, [kw.row])});
    }

    return 0;
}

/************************************************************
 *  {what, ...} -- the person said yes to what confirm_then() or
 *  confirm_delete_then() asked. The rows are found again HERE by
 *  the ids the question named: the kw is plain json, and a
 *  Tabulator row is not.
 ************************************************************/
function ac_confirmed(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let what = kw? kw.what : "";

    if(what === "close_form") {
        if(priv.form_modal) {
            priv.form_modal.close();
        }
        return 0;
    }

    if(refuse_if_readonly(gobj, event)) {
        return -1;      /*  Error already logged  */
    }
    let tabulator = gobj_read_attr(gobj, "tabulator");
    let topic_name = gobj_read_str_attr(gobj, "topic_name");

    if(what === "delete_selection" || what === "delete_row") {
        let ids = Array.isArray(kw.ids) ? kw.ids : [];
        let found = yui_rows_by_ids(tabulator, ids);
        if(found.missing.length) {
            /*  Gone while the question was open (another writer deleted
             *  them): never replaced by the row that took their place.  */
            log_error(`${gobj_short_name(gobj)}: ${event}: rows gone while ` +
                `confirming the delete, not deleted: ${found.missing.join(", ")}`);
            /*  The person who answered "yes" is told, not only the
             *  log.  */
            yui_shell_show_error(yui_shell_of(gobj), "some records were gone before the delete", {t: t});
        }
        if(!found.rows.length) {
            return -1;      /*  Error already logged, or nothing was named  */
        }
        for(let row of found.rows) {
            // TODO why don't send once EV_DELETE_RECORD(S)
            gobj_publish_event(
                gobj,
                "EV_DELETE_RECORD",
                {topic_name: topic_name, record: row}
            );
        }
        return 0;
    }

    log_error(`${gobj_short_name(gobj)}: ${event} of nothing this view asked about: ${what}`);
    return -1;
}

/************************************************************
 *  From internal
 ************************************************************/
function ac_copy_rows(gobj, event, kw, src)
{
    let tabulator = gobj_read_attr(gobj, "tabulator");

    /*----------------------------*
     *  Copy selected rows
     *----------------------------*/
    let rows = yui_selected_rows(tabulator);
    if (!rows.length) {
        yui_shell_confirm_ok(
            yui_shell_of(gobj), 'please select some row',
            {t: t, ok_label: "accept"}
        );
        return 0;
    }

    let copy_rows = [];
    for(let row of rows) {
        let new_row = transform__form_record_2_treedb_record(gobj, row, "create");
        copy_rows.push(new_row);
    }

    let data = {
        treedb_name: gobj_read_str_attr(gobj, "treedb_name"),
        topic_name: gobj_read_str_attr(gobj, "topic_name"),
        rows: copy_rows
    };
    navigator.clipboard.writeText(JSON.stringify(data));

    return 0;
}

/************************************************************
 *  From internal
 ************************************************************/
function ac_paste_rows(gobj, event, kw, src)
{
    if(refuse_if_readonly(gobj, event)) {
        return -1;      /*  Error already logged  */
    }
    /*----------------------------*
     *  Paste rows
     *----------------------------*/
    if(kw.topic_name === gobj_read_str_attr(gobj, "topic_name") &&
            kw.treedb_name === gobj_read_str_attr(gobj, "treedb_name")) {
        for(let row of kw.rows) {
            gobj_publish_event(
                gobj,
                "EV_CREATE_RECORD",
                {
                    topic_name: gobj_read_str_attr(gobj, "topic_name"),
                    record: row
                }
            );
        }
    }

    return 0;
}

/************************************************************
 *  EV_SAVE_RECORD from the hosted C_YUI_FORM: kw is the
 *  record already in treedb shape (the form itself encodes
 *  fkeys, times and numbers). Route by the form's mode.
 ************************************************************/
function ac_form_save_record(gobj, event, kw, src)
{
    let priv = gobj.priv;

    if(refuse_if_readonly(gobj, event)) {
        return -1;      /*  Error already logged  */
    }
    let mode = gobj_read_str_attr(src, "form_mode");

    /*------------------------------------------------------*
     *  Did anybody pick a file?
     *
     *  A `File` is a host object and a kw is plain json, so the picked
     *  files never came with the record: the form KEPT them and this is
     *  where they are asked for. Nothing picked is the ordinary case.
     *------------------------------------------------------*/
    if(priv.reading_files) {
        /*  The toolbar is disabled while a read is in flight, so this is
         *  a keyboard shortcut or a script: said, and not a second write.  */
        log_warning(`${gobj_short_name(gobj)}: save ignored, still reading the picked files`);
        return -1;
    }

    let picked = {};
    const answer = gobj_command(src, "get_picked_files", {}, gobj);
    if(answer && answer.result >= 0 && answer.data) {
        picked = answer.data;
    }
    const cols = Object.keys(picked);

    if(cols.length === 0) {
        if(wait_for_write_answer(gobj)) {
            publish_treedb_write(gobj, mode, kw, null, priv.awaiting_write);
            return 0;
        }
        publish_treedb_write(gobj, mode, kw);

        /*  We are INSIDE the form child's gobj_publish_event stack, and
         *  closing the dialog tears that child down -- never destroy the
         *  publisher synchronously from a subscriber's callback. So the
         *  close is DEFERRED, and a deferral is not a time:
         *  gobj_post_event() delivers EV_CLOSE_FORM to us on the next
         *  turn of the loop, it drops it if we are being destroyed
         *  meanwhile, and it says so in the `machine` trace. A bare
         *  setTimeout(…, 0) did none of the three.  */
        gobj_post_event(gobj, "EV_CLOSE_FORM", {}, gobj);
        return 0;
    }

    /*------------------------------------------------------*
     *  Reading a file is a PROMISE, and a resolved promise is an OS
     *  notification: it enters the machine as an EVENT, never as a
     *  chain of callbacks that the trace cannot see. The dialog stays
     *  open until it lands, which is what tells the person that 40 MB
     *  are still going up -- and stays open BUSY: its toolbar is
     *  disabled and the save button spins, because a second Save
     *  during the read was a second write, and a Cancel was a save
     *  lost without a word. The serial travels with the read: a read
     *  whose form was closed meanwhile lands on nobody (ac_files_read).
     *------------------------------------------------------*/
    const serial = ++priv.read_serial;
    priv.reading_files = serial;
    set_form_busy(gobj, true);

    Promise.all(cols.map((col) => {
        return yui_file_read(picked[col]).then((read) => {
            return {col: col, read: read};
        });
    })).then((reads) => {
        const picks = {};
        reads.forEach((r) => {
            picks[r.col] = r.read;
        });
        gobj_send_event(gobj, "EV_FILES_READ",
            {serial: serial, mode: mode, record: kw, picks: picks}, gobj
        );
    }).catch((e) => {
        gobj_send_event(gobj, "EV_FILES_FAILED",
            {serial: serial, reason: (e && e.message)? e.message: String(e)}, gobj
        );
    });

    return 0;
}

/************************************************************
 *  The form's toolbar while a read or a write is in flight: every
 *  button disabled, the save button spinning (set_toolbar_busy). A
 *  transition: busy(true) while busy touches nothing, or a record
 *  with a picked file -- busy for the read, busy again for the
 *  write -- came back from a refusal with Save and Cancel dead.
 ************************************************************/
function set_form_busy(gobj, busy)
{
    let priv = gobj.priv;
    if(!priv.form) {
        return;
    }
    set_toolbar_busy(gobj_read_attr(priv.form, "$container"), priv.form_busy, busy);
}

/************************************************************
 *  Is this the read the view is waiting for? A read whose form was
 *  closed (teardown zeroes the serial) or replaced lands on nobody.
 ************************************************************/
function read_is_current(gobj, kw)
{
    let priv = gobj.priv;
    if(!priv.form || !priv.reading_files || kw.serial !== priv.reading_files) {
        log_warning(`${gobj_short_name(gobj)}: files read for a form that is gone, dropped`);
        return false;
    }
    return true;
}

/************************************************************
 *  The one place a write of this view leaves for the app.
 ************************************************************/
function publish_treedb_write(gobj, mode, record, jn_files, form_write)
{
    /*  Both writes of the form pass here, with and without files: the
     *  read-only columns it shows stay on screen and off the wire.  */
    const kw_write = {
        topic_name: gobj_read_str_attr(gobj, "topic_name"),
        record: strip_read_only_cols(gobj, record)
    };
    if(mode !== "create" && gobj.priv.form_instance) {
        /*  The pkey2 names the instance: the value the record had, not
         *  the one that came back through a datetime-local.  */
        Object.assign(kw_write.record, gobj.priv.form_instance);
    }
    if(form_write) {
        /*  The serial the host echoes back with the answer  */
        kw_write.form_write = form_write;
    }
    if(jn_files && Object.keys(jn_files).length > 0) {
        /*  Not a column: an instruction to the treedb write path,
         *  consumed and dropped at the door.  */
        kw_write.record.__files__ = jn_files;
    }
    gobj_publish_event(
        gobj,
        (mode === "create")? "EV_CREATE_RECORD" : "EV_UPDATE_RECORD",
        kw_write
    );
}

/************************************************************
 *  The deferred close of the form dialog, posted by the save
 *  from inside the form child's own publish stack.
 ************************************************************/
function ac_close_form(gobj, event, kw, src)
{
    close_form_dialog(gobj);
    return 0;
}

/************************************************************
 *  {mode, record, picks} -- the bytes are here now
 ************************************************************/
function ac_files_read(gobj, event, kw, src)
{
    if(!read_is_current(gobj, kw)) {
        return -1;      /*  Warning already logged  */
    }
    gobj.priv.reading_files = 0;
    const {record, __files__} = yui_files_manifest(kw.picks, kw.record);
    if(wait_for_write_answer(gobj)) {
        publish_treedb_write(gobj, kw.mode, record, __files__, gobj.priv.awaiting_write);
        return 0;
    }
    publish_treedb_write(gobj, kw.mode, record, __files__);
    close_form_dialog(gobj);
    return 0;
}

/************************************************************
 *  Does the form wait for the answer of its write? Then it stays
 *  open and BUSY, and the serial it waits for is taken here.
 *
 *  A refused write used to close the form all the same and throw
 *  away what was typed, although the README said it stayed open:
 *  the close was posted with the
 *  publish, before the backend had answered anything.
 ************************************************************/
function wait_for_write_answer(gobj)
{
    let priv = gobj.priv;
    if(!gobj_read_bool_attr(gobj, "form_waits_for_answer") || !priv.form) {
        return false;
    }
    priv.awaiting_write = ++priv.write_serial;
    set_form_busy(gobj, true);
    return true;
}

/************************************************************
 *  {form_write} -- the host says the form's write was done
 ************************************************************/
function ac_write_done(gobj, event, kw, src)
{
    let priv = gobj.priv;
    if(!priv.awaiting_write || !kw || kw.form_write !== priv.awaiting_write) {
        /*  Not the write this form waits for: its form was closed, or
         *  replaced by another one, meanwhile. Nothing to act on.  */
        return 0;
    }
    priv.awaiting_write = 0;
    set_form_busy(gobj, false);
    close_form_dialog(gobj);
    return 0;
}

/************************************************************
 *  {form_write} -- the host says the form's write was refused.
 *  The form stays OPEN on what was typed; the host has shown why.
 ************************************************************/
function ac_write_refused(gobj, event, kw, src)
{
    let priv = gobj.priv;
    if(!priv.awaiting_write || !kw || kw.form_write !== priv.awaiting_write) {
        return 0;   /*  Not the write this form waits for (see ac_write_done)  */
    }
    priv.awaiting_write = 0;
    set_form_busy(gobj, false);
    return 0;
}

/************************************************************
 *  {reason} -- the browser could not read what was picked
 *
 *  The form stays OPEN: the record is still there, and closing it would
 *  throw away what the person typed for a failure that is not theirs.
 ************************************************************/
function ac_files_failed(gobj, event, kw, src)
{
    if(!read_is_current(gobj, kw)) {
        return -1;      /*  Warning already logged  */
    }
    gobj.priv.reading_files = 0;
    set_form_busy(gobj, false);
    log_error(`${gobj_short_name(gobj)}: cannot read the picked file: ${kw.reason}`);
    /*  An i18n KEY, not a sentence: the dialog renders it with `i18n`, so
     *  a sentence here would be a key nobody defined and would render as
     *  itself in every language. The reason is DATA and stays in the log,
     *  where it can be read without being translated.  */
    yui_shell_confirm_ok(
        yui_shell_of(gobj), 'cannot read the picked file',
        {t: t, ok_label: "accept"}
    );
    return 0;
}

/************************************************************
 *  { rows: [row] }
 ************************************************************/
function ac_select_rows(gobj, event, kw, src)
{
    render_selection_state(gobj);

    if(gobj_read_bool_attr(gobj, "broadcast_select_rows_event")) {
        gobj_publish_event(gobj, event, kw);
    }

    return 0;
}

/************************************************************
 *  { rows: [row] }
 ************************************************************/
function ac_unselect_rows(gobj, event, kw, src)
{
    render_selection_state(gobj);

    // WARNING with radio, there is no unselect event.

    if(gobj_read_bool_attr(gobj, "broadcast_unselect_rows_event")) {
        gobj_publish_event(gobj, event, kw);
    }

    return 0;
}

/************************************************************
 *  The way out of a selection (the bar's clear button).
 ************************************************************/
function ac_clear_selection(gobj, event, kw, src)
{
    yui_clear_selection(gobj_read_attr(gobj, "tabulator"));
    render_selection_bar(gobj);
    return 0;
}

/************************************************************
 *  { locale: "es" }
 ************************************************************/
function ac_change_locale(gobj, event, kw, src)
{
    return 0;
}

/************************************************************
 *   let kw_hook = {
 *      treedb_name:
 *      topic_name:
 *      row_id:
 *      col_id:
 *      click_x:
 *      click_y:
 *  };
 ************************************************************/
function ac_show_hook_data(gobj, event, kw, src)
{
    /*  The hook's mapping says where its children live: {child_topic:
     *  fkey_col}. Opening that topic, filtered, replaced a popup listing
     *  every child id -- 5675 rows in a box with no height, no scroll and
     *  no way out but a click inside it, whose ids did nothing.  */
    let col = get_schema_col(gobj, kw.col_id);
    let hook = (col && is_object(col.hook))? col.hook : null;
    if(!hook || kw.row_id === undefined || kw.row_id === null) {
        log_error(`${gobj_short_name(gobj)}: hook '${kw.col_id}' names no child topic to open`);
        return -1;
    }
    let targets = Object.keys(hook).map((topic) => {
        return {topic_name: topic, fkey: hook[topic]};
    });
    if(targets.length === 1) {
        publish_open_linked(gobj, targets[0].topic_name, targets[0].fkey,
                            String(kw.row_id), kw.col_id);
        return 0;
    }
    open_hook_choice_dialog(gobj, targets, String(kw.row_id), kw.col_id);
    return 0;
}

/************************************************************
 *  A hook with several child topics: pick one.
 *  {topic_name, fkey, parent_id, hook}
 ************************************************************/
function ac_choose_linked(gobj, event, kw, src)
{
    close_hook_choice(gobj);
    publish_open_linked(gobj, kw.topic_name, kw.fkey, kw.parent_id, kw.hook);
    return 0;
}

/************************************************************
 *  Show only the rows linked to one record of another topic.
 *  Sent by the host when a hook of that record was clicked.
 *  {fkey, parent_topic, parent_id, hook}
 *
 *  Over the rows the table HOLDS: with `with_remote_paging` that
 *  is one page, which is one of the reasons that flag stays off.
 ************************************************************/
function ac_filter_by_parent(gobj, event, kw, src)
{
    let priv = gobj.priv;
    if(!kw || !kw.fkey || kw.parent_id === undefined || kw.parent_id === null) {
        log_error(`${gobj_short_name(gobj)}: a parent filter with no fkey or no parent`);
        return -1;
    }
    if(!get_schema_col(gobj, kw.fkey)) {
        log_error(`${gobj_short_name(gobj)}: parent filter on '${kw.fkey}', ` +
                  `which is not a column of '${gobj_read_str_attr(gobj, "topic_name")}'`);
        return -1;
    }
    priv.parent_filter = {
        fkey:           kw.fkey,
        parent_topic:   kw.parent_topic || "",
        parent_id:      String(kw.parent_id),
        hook:           kw.hook || ""
    };
    render_parent_filter(gobj);
    apply_row_filters(gobj);
    return 0;
}

/************************************************************
 *  The ✕ of the parent filter: back to the whole topic.
 ************************************************************/
function ac_clear_parent_filter(gobj, event, kw, src)
{
    gobj.priv.parent_filter = null;
    render_parent_filter(gobj);
    apply_row_filters(gobj);
    return 0;
}

/************************************************************
 *
 ************************************************************/
function ac_refresh(gobj, event, kw, src)
{
    gobj_publish_event(
        gobj,
        "EV_REFRESH_TOPIC",
        {
            topic_name: gobj_read_str_attr(gobj, "topic_name")
        }
    );

    return 0;
}

/************************************************************
 *  Show the JSON document of one cell
 *  {
 *      row_id:
 *      col_id:
 *  }
 ************************************************************/
function ac_show_cell_json(gobj, event, kw, src)
{
    open_cell_json_dialog(gobj, kw.row_id, /* i18n: data */ kw.col_id);

    return 0;
}

/************************************************************
 *  Show the asset(s) one `file` cell names
 *  {
 *      row_id:
 *      col_id:
 *  }
 ************************************************************/
function ac_show_cell_file(gobj, event, kw, src)
{
    open_cell_file_dialog(gobj, kw.row_id, /* i18n: data */ kw.col_id);

    return 0;
}

/************************************************************
 *  Hand an asset answer -- or why there is none -- to whoever
 *  asked for it, if it is still there to take it.
 ************************************************************/
function deliver_asset(gobj, pend, answer, error)
{
    let priv = gobj.priv;
    if(pend.target === "form") {
        if(!priv.form || priv.form !== pend.form) {
            return;     /*  that form was closed: nobody to show it to  */
        }
        gobj_send_event(priv.form, "EV_SET_FILE_PREVIEW", {
            name:   pend.col,
            id:     pend.id,
            answer: answer,
            error:  error
        }, gobj);
        return;
    }
    fill_cell_file_slot(gobj, pend, answer, error);
}

/************************************************************
 *  The host answered an asset.
 *  {req_id, answer}
 ************************************************************/
function ac_asset_loaded(gobj, event, kw, src)
{
    let pend = take_pending_asset(gobj, kw.req_id);
    if(!pend) {
        return 0;   /*  already settled: a late answer after a timeout  */
    }
    deliver_asset(gobj, pend, kw.answer || null, "");
    return 0;
}

/************************************************************
 *  The host could not answer it, or nobody did in time.
 *  {req_id, error}
 ************************************************************/
function ac_asset_failed(gobj, event, kw, src)
{
    let why = (kw && kw.error) || "asset request failed";
    let pend = take_pending_asset(gobj, kw.req_id);
    log_error(`${gobj_short_name(gobj)}: asset '${pend? pend.id : kw.req_id}': ${why}`);
    if(!pend) {
        return 0;   /*  already settled  */
    }
    deliver_asset(gobj, pend, null, why);
    return 0;
}

/************************************************************
 *  One cell of one record changed. Publish it UP as a field write;
 *  the host owns the treedb command and its options.
 ************************************************************/
function ac_cell_edited(gobj, event, kw, src)
{
    if(refuse_if_readonly(gobj, event)) {
        return -1;      /*  Error already logged  */
    }
    gobj_publish_event(
        gobj,
        "EV_UPDATE_FIELD",
        {
            topic_name: gobj_read_str_attr(gobj, "topic_name"),
            id:         kw.id,
            field:      kw.field,
            value:      kw.value
        }
    );
    return 0;
}

/************************************************************
 *  Show the schema (desc) of this topic
 ************************************************************/
function ac_show_schema(gobj, event, kw, src)
{
    open_schema_dialog(gobj);

    return 0;
}

/************************************************************
 *  The question a delete deserves.
 *
 *  These views delete with `force`, and `force` on a treedb node does
 *  not only remove it: its children are UNLINKED — they survive, loose
 *  — and it is cleaned off its parents. So "delete this row" can mean
 *  "detach eleven records from their only parent", and `are you sure`
 *  said none of it.
 *
 *  Built as DOM, not as a string, and that is forced rather than
 *  chosen: the dialog renders its message AS AN I18N KEY, so a
 *  composed sentence could never be one. Each translatable half
 *  carries its own key and the numbers sit between them as data —
 *  which is also the only way the question survives a language switch.
 ************************************************************/
function build_delete_question(gobj, records)
{
    let desc = gobj_read_attr(gobj, "desc");
    let impact = delete_impact(desc, records);

    /*  Every line is a flex row with a GAP, and the words carry no spaces of
     *  their own: `createElement2` TRIMS text nodes, so a `["span", {}, " "]`
     *  separator vanishes and the question reads "BorrarDeveloper". Spacing
     *  is CSS here, as it has to be anywhere text is composed from keys. */
    const ROW = "display:flex; align-items:baseline; gap:.35rem; flex-wrap:wrap;";
    let lines = [];

    /*  What is being deleted: one named record, or how many. */
    let pkey = (desc && desc.pkey) || "id";
    let one = (impact.records === 1 && Array.isArray(records))? records[0] :
              (impact.records === 1? records : null);
    if(one && one[pkey] !== undefined && one[pkey] !== null) {
        lines.push(["p", {class: "DELETE_ASK_WHAT", style: ROW}, [
            ["span", {i18n: "delete"}, t("delete")],
            ["strong", {}, text_node(one[pkey])]
        ]]);
    } else {
        lines.push(["p", {class: "DELETE_ASK_WHAT", style: ROW}, [
            ["span", {i18n: "delete"}, t("delete")],
            ["strong", {}, String(impact.records)],
            ["span", {i18n: "records"}, t("records")]
        ]]);
    }

    /*  What goes with it. Said only when there IS something: a loose
     *  record must not be dressed up as a dangerous one. */
    if(impact.children > 0) {
        lines.push(["p", {class: "DELETE_ASK_CHILDREN has-text-weight-semibold",
                          style: ROW}, [
            ["strong", {}, String(impact.children)],
            /*  `count` picks the singular: i18next looks for the `_one`
             *  variant and falls back to the base key for the plural, so the
             *  validator still sees a key it can find.
             *
             *  And NO `i18n` attribute on a counted word: refresh_language()
             *  re-translates whatever carries one, calling t() WITHOUT the
             *  count — which put the plural straight back over the singular.
             *  A counted word cannot be re-translated from its key alone.
             *  Nothing is lost: this is a MODAL, and a dialog with a backdrop
             *  never sees a language change — the button is behind it. */
            ["span", {},
                t("children will be unlinked, not deleted", {count: impact.children})]
        ]]);
    }
    if(impact.parents > 0) {
        lines.push(["p", {class: "DELETE_ASK_PARENTS", style: ROW}, [
            ["span", {i18n: "it will be detached from"}, t("it will be detached from")],
            ["strong", {}, String(impact.parents)],
            ["span", {}, t("parents", {count: impact.parents})]
        ]]);
    }

    lines.push(["p", {class: "DELETE_ASK_SURE", i18n: "are you sure"}, t("are you sure")]);

    return createElement2(["div", {class: "DELETE_ASK"}, lines]);
}

/************************************************************
 *  Ask the host for one page and park the promise Tabulator wants.
 *
 *  The transport belongs to the HOST, so the request goes up as an event
 *  and the answer comes back down as one; what lives here is only the
 *  promise, keyed by a correlation id the host echoes.
 *
 *  Rejected right away when there is nobody to ask: a request that can
 *  never be answered would leave the table spinning for ever and leak
 *  one entry per attempt. Same for the watchdog — the link can stay up
 *  and the answer still never land.
 ************************************************************/
const PAGE_TIMEOUT_MS = 20000;

function request_page(gobj, page, size)
{
    let priv = gobj.priv;

    return new Promise(function(resolve, reject) {
        if(!priv._pending_pages) {
            priv._pending_pages = {};
        }
        let req_id = `p${++priv._page_seq}`;

        let timer = window.setTimeout(function() {
            gobj_send_event(gobj, "EV_PAGE_TIMEOUT", {req_id: req_id}, gobj);
        }, PAGE_TIMEOUT_MS);

        priv._pending_pages[req_id] = {resolve: resolve, reject: reject, timer: timer};

        /*  "All" (Tabulator sends the size as `true`): `nodes` says every
         *  one with `limit: 0`, and then it answers the plain list -- which
         *  nodes_answer() reads as a single page, so the paginator hides and
         *  every filter sees every row. Arithmetic on `true` would send
         *  `limit: true` to a backend that wants an integer. */
        const all = (size === true);

        gobj_publish_event(
            gobj,
            "EV_REQUEST_PAGE",
            {
                topic_name: gobj_read_str_attr(gobj, "topic_name"),
                req_id:     req_id,
                from:       all? 1: (page - 1) * size + 1,  /*  `nodes` counts from 1  */
                limit:      all? 0: size
            }
        );
    });
}

/************************************************************
 *  The view stops: no page request is waited for any more. Each
 *  one's watchdog would otherwise fire EV_PAGE_TIMEOUT on a gobj
 *  stopped -- or destroyed -- 20 s later.
 ************************************************************/
function drop_pending_pages(gobj)
{
    let priv = gobj.priv;
    let pending = priv._pending_pages || {};
    priv._pending_pages = {};
    for(let req_id of Object.keys(pending)) {
        let pend = pending[req_id];
        if(pend.timer) {
            window.clearTimeout(pend.timer);
        }
        pend.reject(new Error("the view stopped"));
    }
}

/************************************************************
 *  Settle a parked page request, however it ended.
 ************************************************************/
function settle_page(gobj, req_id, value, error)
{
    let priv = gobj.priv;
    let pend = priv._pending_pages? priv._pending_pages[req_id] : null;
    if(!pend) {
        return;     /*  already settled: a late answer after a timeout  */
    }
    delete priv._pending_pages[req_id];
    if(pend.timer) {
        window.clearTimeout(pend.timer);
    }
    if(error) {
        pend.reject(new Error(error));
        return;
    }
    pend.resolve(value);
}

/************************************************************
 *  Pull the current page again. `replaceData()` re-runs
 *  ajaxRequestFunc for the page the reader is on, so a refresh keeps
 *  their position instead of throwing them back to the first page.
 ************************************************************/
function ac_repull_page(gobj, event, kw, src)
{
    let tabulator = gobj_read_attr(gobj, "tabulator");
    if(!tabulator) {
        return 0;
    }
    yui_tabulator_close_editor(tabulator, gobj_short_name(gobj));
    try {
        tabulator.replaceData();
    } catch(e) {
        log_error(`${gobj_short_name(gobj)}: cannot re-pull the page: ${e}`);
        return -1;
    }
    return 0;
}

/************************************************************
 *  The host answered a page.
 ************************************************************/
function ac_page_loaded(gobj, event, kw, src)
{
    if(typeof kw.total === "number") {
        gobj.priv._page_total = kw.total;
    }
    settle_page(gobj, kw.req_id, {
        data:      is_array(kw.rows)? kw.rows : [],
        last_page: kw.pages || 1,
        last_row:  (typeof kw.total === "number")? kw.total : 0
    }, null);
    return 0;
}

/************************************************************
 *  The host could not answer it.
 ************************************************************/
function ac_page_failed(gobj, event, kw, src)
{
    let why = (kw && kw.error) || "page request failed";
    log_error(`${gobj_short_name(gobj)}: ${why}`);
    settle_page(gobj, kw.req_id, null, why);
    return 0;
}

/************************************************************
 *  Nobody answered in time.
 ************************************************************/
function ac_page_timeout(gobj, event, kw, src)
{
    log_error(`${gobj_short_name(gobj)}: no answer for page request ` +
              `'${kw.req_id}' in ${PAGE_TIMEOUT_MS}ms`);
    settle_page(gobj, kw.req_id, null, "page request timed out");
    return 0;
}

/************************************************************
 *  Filter the loaded rows by a term matched against every non-internal
 *  field. `clearFilter()` with no argument drops only THIS filter: the
 *  per-column header filters are a separate layer and survive, so a
 *  cleared search box does not silently undo them.
 ************************************************************/
function ac_search(gobj, event, kw, src)
{
    let tabulator = gobj_read_attr(gobj, "tabulator");
    if(!tabulator) {
        log_error(`${gobj_short_name(gobj)}: no table to search`);
        return -1;
    }

    /*  Kept, and applied together with the parent filter: Tabulator's
     *  setFilter() REPLACES every programmatic filter and clearFilter()
     *  drops them all, so the search box used to wipe the parent filter
     *  and the parent filter would have wiped the search.  */
    gobj.priv.search_term = ((kw && kw.text) || "").toLowerCase();
    apply_row_filters(gobj);

    return 0;
}

/************************************************************
 *  Which columns the table shows: one checkbox per column, the current
 *  visibility ticked. The internal columns (`_check_box_state_`,
 *  `_operation`) are not offered — they are chrome, not data.
 ************************************************************/
function ac_open_columns(gobj, event, kw, src)
{
    let tabulator = gobj_read_attr(gobj, "tabulator");
    if(!tabulator) {
        log_error(`${gobj_short_name(gobj)}: no table, no columns to choose`);
        return -1;
    }

    let shell = yui_shell_of(gobj);
    if(!shell) {
        log_error(`${gobj_short_name(gobj)}: no shell, cannot open the column chooser`);
        return -1;
    }

    let $list = createElement2(['div', {class: 'TREEDB_COLUMNS_LIST'}]);
    let columns = tabulator.getColumns();
    for(let i = 0; i < columns.length; i++) {
        let column = columns[i];
        let field = column.getField();
        if(!field || field[0] === '_') {
            continue;
        }
        let $cb = createElement2(['input', {type: 'checkbox', class: 'mr-2'}]);
        $cb.checked = column.isVisible();
        $cb.addEventListener('change', () => {
            gobj_send_event(
                gobj,
                "EV_TOGGLE_COLUMN",
                {field: field, visible: $cb.checked},
                gobj
            );
        });
        $list.appendChild(createElement2(
            ['label', {class: 'checkbox is-block mb-1 TREEDB_COLUMN_ITEM'}, [
                $cb,
                ['span', {class: 'ml-2'}, text_node(column.getDefinition().title || field)]
            ]]
        ));
    }

    yui_shell_show_modal(shell, $list, {
        dialog:        true,
        logical_class: "TREEDB_COLUMNS_DIALOG",
        title_prefix:  gobj_read_str_attr(gobj, "topic_name"),
        title:         "columns",
        t:             t
    });

    return 0;
}

/************************************************************
 *  A row was clicked outside edition mode: open the record to be read.
 ************************************************************/
function ac_show_record(gobj, event, kw, src)
{
    let tabulator = gobj_read_attr(gobj, "tabulator");
    let index = kw? kw.index : undefined;
    if(!tabulator || typeof index !== "number") {
        log_error(`${gobj_short_name(gobj)}: no row ${index} to show`);
        return -1;
    }

    let row = tabulator.getRowFromPosition(index);
    if(!row) {
        log_error(`${gobj_short_name(gobj)}: row ${index} is gone`);
        return -1;
    }

    show_view_form(gobj, row.getData());

    return 0;
}

/************************************************************
 *  {index} -- the pencil of the Op column. Same shape as
 *  EV_SHOW_RECORD: the kw carries WHICH row, and the row itself
 *  is resolved here, where the table is.
 ************************************************************/
function ac_edit_record(gobj, event, kw, src)
{
    let tabulator = gobj_read_attr(gobj, "tabulator");
    let index = kw? kw.index : undefined;
    if(!tabulator || typeof index !== "number") {
        log_error(`${gobj_short_name(gobj)}: no row ${index} to edit`);
        return -1;
    }

    let row = tabulator.getRowFromPosition(index);
    if(!row) {
        log_error(`${gobj_short_name(gobj)}: row ${index} is gone`);
        return -1;
    }

    show_edit_form(gobj, row.getData());

    return 0;
}

/************************************************************
 *  The reader picked another page size: remember it, so coming back to
 *  this topic opens where they left it instead of at 200.
 ************************************************************/
function ac_page_size_changed(gobj, event, kw, src)
{
    let size = kw? kw.size : undefined;
    if(size !== true && !(typeof size === "number" && size > 0)) {
        log_error(`${gobj_short_name(gobj)}: bad page size: ${size}`);
        return -1;
    }

    if(size === gobj.priv._page_size) {
        return 0;       /*  the build-time announcement, not a decision  */
    }
    gobj.priv._page_size = size;
    save_page_size(gobj, size);

    return 0;
}

/************************************************************
 *  Show / hide one column.
 ************************************************************/
function ac_toggle_column(gobj, event, kw, src)
{
    let tabulator = gobj_read_attr(gobj, "tabulator");
    let field = (kw && kw.field) || "";
    if(!tabulator || !field) {
        log_error(`${gobj_short_name(gobj)}: no column '${field}' to toggle`);
        return -1;
    }

    try {
        if(kw.visible) {
            tabulator.showColumn(field);
        } else {
            tabulator.hideColumn(field);
        }
    } catch(e) {
        log_error(`${gobj_short_name(gobj)}: cannot toggle column '${field}': ${e}`);
        return -1;
    }

    return 0;
}

/************************************************************
 *  Download what the table HOLDS as CSV: the loaded rows, the visible
 *  columns, search and header filters applied — which is what the reader
 *  is looking at. Not the topic: a server-side dump of every node is not
 *  something this view can stream.
 ************************************************************/
function ac_export_table(gobj, event, kw, src)
{
    let tabulator = gobj_read_attr(gobj, "tabulator");
    if(!tabulator) {
        log_error(`${gobj_short_name(gobj)}: no table to export`);
        return -1;
    }

    let name = `${gobj_read_str_attr(gobj, "treedb_name")}-` +
               `${gobj_read_str_attr(gobj, "topic_name")}.csv`;
    name = name.replace(/[^\w.\-]+/g, "_");

    try {
        /*  Not Tabulator's own "csv": a value that starts like a formula
         *  must reach a spreadsheet as text (yui_csv.js).  */
        tabulator.download(yui_csv_downloader, name);
    } catch(e) {
        log_error(`${gobj_short_name(gobj)}: CSV export failed: ${e}`);
        return -1;
    }

    return 0;
}

/************************************************************
 *  The records of the table as json, with their metadata: ask
 *  the host for them (it owns the link to the backend). The rows
 *  the table holds were read WITHOUT metadata, so they cannot
 *  answer this themselves.
 ************************************************************/
function ac_show_table_json(gobj, event, kw, src)
{
    gobj_publish_event(
        gobj,
        "EV_REQUEST_JSON",
        {
            topic_name: gobj_read_str_attr(gobj, "topic_name")
        }
    );
    return 0;
}

/************************************************************
 *  The host's answer: the topic's records with metadata. What is
 *  shown is what the TABLE shows: when a filter or the search
 *  leaves some rows out, only the records of the rows left in
 *  (matched by id) are kept.
 ************************************************************/
function ac_json_loaded(gobj, event, kw, src)
{
    let records = (kw && Array.isArray(kw.rows)) ? kw.rows : [];

    let tabulator = gobj_read_attr(gobj, "tabulator");
    if(tabulator) {
        try {
            let active = tabulator.getData("active");
            if(active.length < tabulator.getDataCount()) {
                let ids = new Set(active.map((r) => String(r.id)));
                records = records.filter((r) => ids.has(String(r && r.id)));
            }
        } catch(e) {
            log_warning(`${gobj_short_name(gobj)}: cannot read the active rows: ${e}`);
        }
    }

    open_table_json_dialog(gobj, records);
    return 0;
}

/************************************************************
 *  Show the table's records in the adaptive json popup (a
 *  window on a laptop, a sheet on a phone). One at a time: a
 *  second open replaces the first.
 ************************************************************/
function open_table_json_dialog(gobj, records)
{
    close_table_json_dialog(gobj);

    let priv = gobj.priv;

    let json_view = gobj_create_pure_child(
        "tablejson_" + clean_name(gobj_name(gobj)),
        "C_YUI_JSON",
        {
            /*  No `title`: the popup header already titles it. */
        },
        gobj
    );
    if(!json_view) {
        log_error(`${gobj_short_name(gobj)}: cannot create the table json viewer`);
        return;
    }
    priv.table_json_gobj = json_view;
    gobj_start(json_view);

    let $box = gobj_read_attr(json_view, "$container");
    if(!$box) {
        log_error(`${gobj_short_name(gobj)}: the table json viewer built no $container`);
        teardown_table_json_child(gobj);
        return;
    }

    /*  The topic is DATA (the prefix), the title carries its key.  */
    let presented = present_json_popup(gobj, /* i18n: data */ $box, {     // the viewer's own DOM
        name:          "tablejsonwin_" + clean_name(gobj_name(gobj)),
        logical_class: "TREEDB_TABLE_JSON",
        title_prefix:  gobj_read_str_attr(gobj, "topic_name"),
        title:         "raw json",
        icon:          "yi-code",
        forget_window: function() {
            priv.table_json_win = null;
        },
        on_close:      function() {
            teardown_table_json_child(gobj);
        }
    });
    if(!presented) {
        teardown_table_json_child(gobj);    // Error already logged
        return;
    }
    priv.table_json_modal = presented.modal;
    priv.table_json_win = presented.win;

    gobj_send_event(json_view, "EV_SET_JSON", {json: records}, gobj);
}

/************************************************************
 *  Destroy the hosted C_YUI_JSON child of the table json.
 ************************************************************/
function teardown_table_json_child(gobj)
{
    let priv = gobj.priv;
    if(priv.table_json_gobj) {
        if(gobj_is_running(priv.table_json_gobj)) {
            gobj_stop(priv.table_json_gobj);
        }
        gobj_destroy(priv.table_json_gobj);
        priv.table_json_gobj = null;
    }
    let win = priv.table_json_win;
    priv.table_json_win = null;
    retire_popup_window(win);
    priv.table_json_modal = null;
}

/************************************************************
 *  Close the table json dialog (teardown, or a second open).
 ************************************************************/
function close_table_json_dialog(gobj)
{
    let priv = gobj.priv;
    if(priv.table_json_modal) {
        let modal = priv.table_json_modal;
        priv.table_json_modal = null;
        modal.close();          // -> on_close -> teardown_table_json_child
        return;
    }
    teardown_table_json_child(gobj);
}

/************************************************************
 *  {width, height}: the table's new size (watch_table_size).
 *
 *  0x0 is a HIDDEN table -- its tab, or the whole view, is
 *  `display:none` -- and nothing is laid out to it: a redraw
 *  there reads every row at `offsetTop` 0 and puts the top of
 *  the virtual buffer at the top of the view, which is what
 *  moved the reader a dozen rows up the page on every visit to
 *  another tab.
 *
 *  The redraw is done when the table is SEEN again, where the
 *  rows have their real offsets, after giving back the scroll the
 *  browser dropped with the `display:none` (watch_table_size). It is
 *  needed there even at the same size: Tabulator does not draw
 *  the data that arrives while it is hidden (a node event, a
 *  refresh), it leaves that to its next sight.
 ************************************************************/
function ac_table_resized(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let tabulator = gobj_read_attr(gobj, "tabulator");
    if(!tabulator) {
        log_error(`${gobj_short_name(gobj)}: a size of a table that is gone`);
        return -1;
    }

    if(!kw.width || !kw.height) {
        priv.table_hidden = true;
        return 0;
    }
    let was_hidden = priv.table_hidden;
    priv.table_hidden = false;

    let last = priv.table_size;
    priv.table_size = {width: kw.width, height: kw.height};

    if(!tabulator._ready) {
        return 0;   /*  Tabulator lays its first build out itself, at this size  */
    }
    if(!last) {
        tabulator.redraw(true);     /*  built hidden: never laid out  */
        return 0;
    }
    if(was_hidden) {
        let $holder = tabulator.element.querySelector(".tabulator-tableholder");
        if($holder) {
            $holder.scrollTop = priv.table_scroll.top;
            $holder.scrollLeft = priv.table_scroll.left;
        }
    }
    if(was_hidden ||
            last.width !== kw.width || last.height !== kw.height) {
        tabulator.redraw();
    }
    return 0;
}

/************************************************************
 *  {
 *      href: href
 *  }
 ************************************************************/
function ac_show(gobj, event, kw, src)
{
    let href = kw.href;

    return 0;
}

/************************************************************
 *
 ************************************************************/
function ac_hide(gobj, event, kw, src)
{
    return 0;
}




                    /***************************
                     *          FSM
                     ***************************/




/*---------------------------------------------*
 *          Global methods table
 *---------------------------------------------*/
const gmt = {
    mt_create:          mt_create,
    mt_start:           mt_start,
    mt_stop:            mt_stop,
    mt_destroy:         mt_destroy,
    mt_command_parser:  mt_command_parser,
};

/***************************************************************
 *          Create the GClass
 ***************************************************************/
function create_gclass(gclass_name)
{
    if(__gclass__) {
        log_error(`GClass ALREADY created: ${gclass_name}`);
        return -1;
    }

    /*---------------------------------------------*
     *          States
     *---------------------------------------------*/
    const states = [
        ["ST_IDLE", [
            ["EV_LANGUAGE_CHANGED",     ac_language_changed,   null],
            ["EV_ICONS_CHANGED",        ac_icons_changed,      null],
            ["EV_LOAD_NODES",           ac_load_nodes,         null],
            ["EV_LOAD_NODE_CREATED",    ac_load_node_created,  null],
            ["EV_LOAD_NODE_UPDATED",    ac_load_node_updated,  null],
            ["EV_NODE_DELETED",         ac_node_deleted,       null],

            ["EV_EDITION_MODE",         ac_edition_mode,       null],
            ["EV_SAVE_RECORD",          ac_form_save_record,   null],
            ["EV_CLOSE_FORM",           ac_close_form,         null],
            ["EV_WRITE_DONE",           ac_write_done,         null],
            ["EV_WRITE_REFUSED",        ac_write_refused,      null],
            ["EV_FILES_READ",           ac_files_read,         null],
            ["EV_FILES_FAILED",         ac_files_failed,       null],

            ["EV_NEW_ROW",              ac_new_row,            null],
            ["EV_DELETE_ROWS",          ac_delete_rows,        null],
            ["EV_CONFIRMED",            ac_confirmed,          null],
            ["EV_SELECT_ROWS",          ac_select_rows,        null],
            ["EV_CLEAR_SELECTION",      ac_clear_selection,    null],
            ["EV_UNSELECT_ROWS",        ac_unselect_rows,      null],
            ["EV_COPY_ROWS",            ac_copy_rows,          null],
            ["EV_PASTE_ROWS",           ac_paste_rows,         null],
            ["EV_SHOW_HOOK_DATA",       ac_show_hook_data,     null],
            ["EV_CHOOSE_LINKED",        ac_choose_linked,      null],
            ["EV_FILTER_BY_PARENT",     ac_filter_by_parent,   null],
            ["EV_CLEAR_PARENT_FILTER",  ac_clear_parent_filter, null],
            ["EV_SHOW_CELL_JSON",       ac_show_cell_json,     null],
            ["EV_SHOW_CELL_FILE",       ac_show_cell_file,     null],
            ["EV_ASSET_LOADED",         ac_asset_loaded,       null],
            ["EV_ASSET_FAILED",         ac_asset_failed,       null],
            ["EV_CHANGE_LOCALE",        ac_change_locale,      null],
            ["EV_REFRESH",              ac_refresh,            null],
            ["EV_SHOW_SCHEMA",          ac_show_schema,        null],
            ["EV_EXPAND_PATH",          ac_expand_path,        null],
            ["EV_CELL_EDITED",          ac_cell_edited,        null],
            ["EV_REPULL_PAGE",          ac_repull_page,        null],
            ["EV_PAGE_LOADED",          ac_page_loaded,        null],
            ["EV_PAGE_FAILED",          ac_page_failed,        null],
            ["EV_PAGE_TIMEOUT",         ac_page_timeout,       null],
            ["EV_SEARCH",               ac_search,             null],
            ["EV_OPEN_COLUMNS",         ac_open_columns,       null],
            ["EV_PAGE_SIZE_CHANGED",    ac_page_size_changed,  null],
            ["EV_SHOW_RECORD",          ac_show_record,        null],
            ["EV_EDIT_RECORD",          ac_edit_record,        null],
            ["EV_TOGGLE_COLUMN",        ac_toggle_column,      null],
            ["EV_EXPORT_TABLE",         ac_export_table,       null],
            ["EV_SHOW_TABLE_JSON",      ac_show_table_json,    null],
            ["EV_JSON_LOADED",          ac_json_loaded,        null],
            ["EV_TABLE_RESIZED",        ac_table_resized,      null],
            ["EV_SHOW",                 ac_show,               null],
            ["EV_HIDE",                 ac_hide,               null]
        ]]
    ];

    /*---------------------------------------------*
     *          Events
     *---------------------------------------------*/
    const event_types = [
        ["EV_LANGUAGE_CHANGED",     0],
        ["EV_ICONS_CHANGED",        0],
        ["EV_LOAD_NODES",           0],
        ["EV_LOAD_NODE_CREATED",    0],
        ["EV_LOAD_NODE_UPDATED",    0],
        ["EV_NODE_DELETED",         0],

        ["EV_EDITION_MODE",         0],
        ["EV_SAVE_RECORD",          0],
        ["EV_CLOSE_FORM",           0],
        ["EV_WRITE_DONE",           0],
        ["EV_WRITE_REFUSED",        0],
        ["EV_FILES_READ",           0],
        ["EV_FILES_FAILED",         0],
        ["EV_NEW_ROW",              0],
        ["EV_DELETE_ROWS",          0],
        ["EV_CONFIRMED",            0],
        ["EV_COPY_ROWS",            0],
        ["EV_PASTE_ROWS",           0],
        ["EV_CLEAR_SELECTION",      0],
        ["EV_SELECT_ROWS",          event_flag_t.EVF_OUTPUT_EVENT],
        ["EV_UNSELECT_ROWS",        event_flag_t.EVF_OUTPUT_EVENT],
        ["EV_SHOW_HOOK_DATA",       0],
        ["EV_CHOOSE_LINKED",        0],
        ["EV_FILTER_BY_PARENT",     0],
        ["EV_CLEAR_PARENT_FILTER",  0],
        ["EV_OPEN_LINKED",          event_flag_t.EVF_OUTPUT_EVENT],
        ["EV_SHOW_CELL_JSON",       0],
        ["EV_SHOW_CELL_FILE",       0],
        ["EV_ASSET_LOADED",         0],
        ["EV_ASSET_FAILED",         0],
        ["EV_REQUEST_ASSET",        event_flag_t.EVF_OUTPUT_EVENT],
        ["EV_CHANGE_LOCALE",        0],
        ["EV_REFRESH",              0],
        ["EV_SHOW_SCHEMA",          0],
        ["EV_EXPAND_PATH",          0],
        ["EV_CELL_EDITED",          0],
        ["EV_REPULL_PAGE",          0],
        ["EV_PAGE_LOADED",          0],
        ["EV_PAGE_FAILED",          0],
        ["EV_PAGE_TIMEOUT",         0],
        ["EV_UPDATE_FIELD",         event_flag_t.EVF_OUTPUT_EVENT],
        ["EV_REQUEST_PAGE",         event_flag_t.EVF_OUTPUT_EVENT],
        ["EV_SEARCH",               0],
        ["EV_OPEN_COLUMNS",         0],
        ["EV_PAGE_SIZE_CHANGED",    0],
        ["EV_SHOW_RECORD",          0],
        ["EV_EDIT_RECORD",          0],
        ["EV_TOGGLE_COLUMN",        0],
        ["EV_EXPORT_TABLE",         0],
        ["EV_SHOW_TABLE_JSON",      0],
        ["EV_JSON_LOADED",          0],
        ["EV_REQUEST_JSON",         event_flag_t.EVF_OUTPUT_EVENT],

        ["EV_CREATE_RECORD",        event_flag_t.EVF_OUTPUT_EVENT],
        ["EV_UPDATE_RECORD",        event_flag_t.EVF_OUTPUT_EVENT],
        ["EV_DELETE_RECORD",        event_flag_t.EVF_OUTPUT_EVENT],
        ["EV_REFRESH_TOPIC",        event_flag_t.EVF_OUTPUT_EVENT],

        ["EV_TABLE_RESIZED",        0],
        ["EV_SHOW",                 0],
        ["EV_HIDE",                 0]
    ];

    __gclass__ = gclass_create(
        gclass_name,
        event_types,
        states,
        gmt,
        0,  // lmt,
        attrs_table,
        PRIVATE_DATA,
        0,  // authz_table,
        0,  // command_table,
        0,  // s_user_trace_level
        0   // gclass_flag
    );

    if(!__gclass__) {
        return -1;
    }

    return 0;
}

/***************************************************************
 *          Register GClass
 ***************************************************************/
function register_c_yui_treedb_topic_with_form()
{
    /*  the edit/create dialog hosts a C_YUI_FORM child: make sure
     *  its gclass exists even if the app didn't register it  */
    if(!gclass_find_by_name("C_YUI_FORM", false)) {
        register_c_yui_form();
    }
    /*  same for the schema dialog's C_YUI_JSON viewer  */
    if(!gclass_find_by_name("C_YUI_JSON", false)) {
        register_c_yui_json();
    }
    return create_gclass(GCLASS_NAME);
}

export {
    register_c_yui_treedb_topic_with_form,
    /*  Exported for its test: an icon cell shows a name that fails the
     *  check as text, never as markup (it is a value of the record).  */
    icon_formatter,
};

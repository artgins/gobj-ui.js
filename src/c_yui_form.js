/***********************************************************************
 *          c_yui_form.js
 *
 *          Form (in Window or not)
 *
 *          Copyright (c) 2024-2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {
    SDATA,
    SDATA_END,
    event_flag_t,
    data_type_t,
    gclass_create,
    log_error,
    is_array,
    createElement2,
    clean_name,
    kw_has_key,
    is_object,
    json_deep_copy,
    gobj_read_pointer_attr,
    gobj_parent,
    gobj_subscribe_event,
    gobj_read_attr,
    gobj_send_event,
    gobj_read_bool_attr,
    gobj_name,
    gobj_write_attr,
    kwid_new_dict,
    sprintf,
    template_get_field_desc,
    gobj_write_bool_attr,
    gobj_short_name,
    empty_string,
    createOneHtml,
    create_template_record,
    is_date,
    is_string,
    parseBoolean,
    kw_set_dict_value,
    log_warning,
    kw_get_dict_value,
    gobj_read_str_attr,
    gobj_publish_event,
    refresh_language,
    treedb_decoder_fkey,
    gclass_find_by_name,
    gobj_is_destroying,
    html_markup,
    gobj_post_event,
    gobj_unsubscribe_event,
} from "@yuneta/gobj-js";

import i18next, {t} from "i18next";

import {
    yui_tabulator_name_row_selects,
    yui_tabulator_name_editor,
    yui_tabulator_relocalize
} from "./yui_tabulator_i18n.js";
import "tom-select/dist/css/tom-select.css"; // Import Tom-Select CSS
import TomSelect from "tom-select"; // Import Tom-Select JS

import { createJSONEditor } from 'vanilla-jsoneditor';
import "vanilla-jsoneditor/themes/jse-theme-dark.css";
import {
    yui_file_control
} from "./yui_file_field.js";
import {
    yui_asset_id,
    yui_asset_release
} from "./yui_asset.js";

import "./c_yui_form.css";
import {attach_clear, refresh_clear} from "./yui_inputs.js";
import {plan_toolbar, DEFAULT_TOOLBAR} from "./form_toolbar_plan.js";
import {field_is_readonly} from "./form_field_readonly.js";
/*  Read at field-build time only — deliberately NOT watched: the hosting
 *  dialog rebuilds the form on every open, and re-rendering a form under
 *  the user mid-edit would throw away what they typed. */
import {yui_is_dark} from "./yui_theme.js";
import {
    yui_icons_list,
    yui_icons_is_svg_field,
    yui_svg_icon_element
} from "./lib_icons.js";
/*  ORDER MATTERS, and it is this way round: `tabulator.css` is OUR sheet of
 *  fixes ON TOP of Tabulator's theme, and at equal specificity the cascade is
 *  decided by which one the bundle emits last. Imported before the theme (as
 *  it was), every fix that does not out-specify the theme silently loses --
 *  the header-filter border did, in every app that mounts a form.  */
import "tabulator-tables/dist/css/tabulator.min.css"; // Import Tabulator CSS
import "tabulator-tables/dist/css/tabulator_bulma.css";

import "./tabulator.css";
import {is_time_field} from "./json_view_helpers.js";
import {
    date_to_datetime_local, datetime_local_to_epoch, time_value_to_date, epoch_to_time_value,
    time_value_to_text
} from "./form_time_value.js";
import {form_time_cell_editor} from "./form_time_cell_editor.js";
import {yui_tabulator_keep_edit_on_redraw, yui_tabulator_close_editor} from "./yui_tabulator_edit.js";
import {yui_tabulator_cancel_build} from "./yui_tabulator_build.js";
import {safe_locale} from "./yui_date_text.js";
import {css_string} from "./yui_selector.js";
import {parse_json_field, json_editor_value} from "./form_json_field.js";
import {
    json_editor_menu_items,
    json_editor_context_menu_items,
    name_json_editor_menu,
} from "./form_json_editor_names.js";
import {yui_shell_of} from "./c_yui_shell.js";
import {text_node, text_title_formatter, text_list_item_formatter} from "./yui_text.js";
import { TabulatorFull as Tabulator } from "tabulator-tables"; // Import Full Tabulator JS
// import { Tabulator } from "tabulator-tables";  // Import light Tabulator JS


/***************************************************************
 *              Constants
 ***************************************************************/
const GCLASS_NAME = "C_YUI_FORM";

/***************************************************************
 *              Data
 ***************************************************************/
const attrs_table = [
SDATA(data_type_t.DTP_POINTER,  "subscriber",       0,  null,   "Subscriber of publishing messages"),
SDATA(data_type_t.DTP_POINTER,  "$parent",          0,  null,   "$container will be appended to $parent if not null, else do it manually"),
/*
 *  template: object -> TEMPLATE, array -> DESC
 */
SDATA(data_type_t.DTP_POINTER,  "template",         0,  "<div>You must supply a template for form</div>", "Template for form, object -> TEMPLATE, array -> DESC"),
SDATA(data_type_t.DTP_JSON,     "record",           0,  "{}",   "Data to form"),
SDATA(data_type_t.DTP_JSON,     "placeholders",     0,  "{}",   "Placeholder values for form fields"),
SDATA(data_type_t.DTP_JSON,     "fkey_options",     0,  "{}",   "Options for fkey fields: {topic_name: [ids or {id} records]}, read at build time"),
SDATA(data_type_t.DTP_STRING,   "form_mode",        0,  "",     "'create' (pkey editable+required) or 'update' (pkey readonly); empty = no pkey handling"),
SDATA(data_type_t.DTP_STRING,   "render_mode",      0,  "exec", "'exec' interprets structured cols (template->sub-form, table->grid, coordinates->picker); 'edit' shows them as raw JSON editors (record-editing, e.g. the treedb topic form)"),
SDATA(data_type_t.DTP_STRING,   "pkey",             0,  "id",   "Primary key field name, used by form_mode"),
SDATA(data_type_t.DTP_STRING,   "topic_name",       0,  "",     "Treedb topic name: labels use the i18n cascade '<topic>.<col>' -> '<col>' -> header (like table headers)"),
SDATA(data_type_t.DTP_BOOLEAN,  "editable",         0,  false,  "Default is editable, set false to readonly"),
SDATA(data_type_t.DTP_BOOLEAN,  "readonly",         0,  false,  "Show EVERY field read-only, whatever its schema says: a record being LOOKED at, not edited. Independent of `editable`, which drives the TABLE rendering; this one drives the FORM"),
SDATA(data_type_t.DTP_BOOLEAN,  "selectable",       0,  true,   "A click selects a row, when tabulator_settings selects rows (selectableRows)"),
SDATA(data_type_t.DTP_BOOLEAN,  "with_checkbox",    0,  false,  "Show a first column with checkbox to select rows (hidden while the form is not `selectable`)"),
SDATA(data_type_t.DTP_BOOLEAN,  "with_rownum",      0,  false,  "Print first column with row number"),
SDATA(data_type_t.DTP_BOOLEAN,  "with_delete_row_btn", 0,  false, "Print last column with delete row button"),
/*
 *  Which buttons the bottom toolbar shows, and in which order.  The
 *  default is the five it has always shown, so nothing moves for a
 *  caller that does not set it.
 *
 *  It exists because the toolbar was hardcoded: a three-field sign-up
 *  dialog with ONE action still got save + undo + clear + copy + paste,
 *  and the only way out was to not use this gclass at all.  `[]` hides
 *  the toolbar entirely, for a caller that supplies its own buttons.
 *
 *  Unknown names are ignored, with a warning: a typo must not silently
 *  drop the save button.
 */
/*  The default is the LIST, not a copy of it: written out here it was a
 *  second copy of `DEFAULT_TOOLBAR` that `plan_toolbar` never got to
 *  see -- the attr always has a value, so the module that decides the
 *  plan could change its default and nothing moved. Sliced because an
 *  attr default is handed out and must not be the shared array.  */
SDATA(data_type_t.DTP_JSON,     "toolbar",          0,  DEFAULT_TOOLBAR.slice(), "Toolbar buttons to show. The order inside each group is the order given here; which side each group takes is form_toolbar_plan.js. [] hides the toolbar"),
/*
 *  Defaults for tabulator
 */
SDATA(data_type_t.DTP_JSON,     "tabulator_settings",0,  {
    layout: "fitDataFill",
    validationMode: "highlight",
    columnDefaults: {
        resizable: true
    },
    maxHeight: "100%" // do not let table get bigger than the height of its parent element
}, "Default settings for Tabulator"),
SDATA(data_type_t.DTP_POINTER,  "$container",       0,  null,   "Container element"),
SDATA(data_type_t.DTP_STRING,   "form_id",          0,  "",     "Form identifier"),
SDATA(data_type_t.DTP_BOOLEAN,  "initialized",      0,  false,  "Indicates if it is initialized"),
SDATA(data_type_t.DTP_BOOLEAN,  "changes",          0,  false,  "Indicates if changes have been made"),
SDATA(data_type_t.DTP_BOOLEAN,  "edited",           0,  false,  "The reader changed the form (typed, cleared, pasted) since it was loaded, saved or undone: what closing it would lose. A field the record lacks, filled with its default, is a change of the form (`changes`) and not of the reader"),
SDATA_END()
];

let PRIVATE_DATA = {
    /*  > 0 while the FORM adds rows (a record loaded, a nested table
     *  filled): what a table says then is no change of the reader's
     *  (see create_tabulator's dataChanged).  */
    loading_rows: 0,
    /*  table_id -> WeakRef of its element: EV_ADD_TABLE_ROW and
     *  EV_LOAD_TABLE_ROWS name a table by id (a kw is plain json), see
     *  table_identity().  */
    tables: null,
    table_seq: 0,
    /*  The menus of the json editors are to be named: posted once, and
     *  named in ac_name_json_editors (form_json_editor_names.js).  */
    json_names_posted: false,
    /*  The shell this form hears the language change from.  */
    lang_shell: null,
    /*  Moved by every write of `changes` (set_changed_stated): a cell
     *  editor cancelled gives back the state it opened on only if
     *  nothing but its own typing moved it since (cell_edit).  */
    change_seq: 0,
    /*  The cell editor open: {table_id, edited, changes, seq}, see
     *  ac_cell_edit_opened.  */
    cell_edit: null,
};

let __gclass__ = null;




                    /***************************
                     *      Framework Methods
                     ***************************/




/************************************************************
 *      Framework Method create
 ************************************************************/
function mt_create(gobj)
{
    /*
     *  CHILD subscription model
     */
    let subscriber = gobj_read_pointer_attr(gobj, "subscriber");
    if(!subscriber) {
        subscriber = gobj_parent(gobj);
    }
    gobj_subscribe_event(gobj, null, {}, subscriber);

    let name = clean_name(gobj_name(gobj));
    gobj_write_attr(gobj, "form_id", "form" + name);

    gobj.priv.tables = new Map();
    build_ui(gobj);
}

/************************************************************
 *      Framework Method writing
 ************************************************************/
function mt_writing(gobj, path)
{
    if(path === "selectable") {
        /*  The checkbox column follows it, in every table built; and
         *  what was selected goes, or it would stay selected with no
         *  box and no click to take it off (the check refuses both).  */
        let $container = gobj_read_attr(gobj, "$container");
        if(!$container) {
            return;
        }
        let selectable = gobj_read_bool_attr(gobj, "selectable");
        for(let $table of $container.querySelectorAll(".yui-tabulator-table, .yui-tabulator-table-nested")) {
            if($table.tabulator) {
                show_row_selection(gobj, $table.tabulator);
                if(!selectable && $table.tabulator.initialized) {
                    $table.tabulator.deselectRow();
                }
            }
        }
    }
}

/************************************************************
 *      Framework Method destroy
 *      In this point, all children
 *      and subscriptions are already deleted.
 ************************************************************/
function mt_destroy(gobj)
{
    /*  A file preview holds blob urls, which keep their bytes alive
     *  until revoked -- and removing the DOM revokes nothing.  */
    yui_asset_release(gobj_read_attr(gobj, "$container"));
    destroy_ui(gobj);
}

/************************************************************
 *      Framework Method start
 ************************************************************/
function mt_start(gobj)
{
    let priv = gobj.priv;

    /*  The shell publishes the language switch (yui_shell_language_changed):
     *  what a json editor draws in its menu is drawn again in the new
     *  language (ac_language_changed). Its aria-labels carry their key and
     *  refresh_language() reaches them; a title and a button's text do not.  */
    let shell = yui_shell_of(gobj);
    if(shell) {
        gobj_subscribe_event(shell, "EV_LANGUAGE_CHANGED", {}, gobj);
        priv.lang_shell = shell;
    }

    let record = gobj_read_attr(gobj, "record");
    if(record) {
        gobj_send_event(gobj, "EV_LOAD_RECORD", record, gobj);
    }
}

/************************************************************
 *      Framework Method stop
 ************************************************************/
function mt_stop(gobj)
{
    let priv = gobj.priv;

    /*  The shell it subscribed to, if it is still there: a logout may
     *  have destroyed it, and its subscriptions with it.  */
    if(priv.lang_shell && !gobj_is_destroying(priv.lang_shell)) {
        gobj_unsubscribe_event(priv.lang_shell, "EV_LANGUAGE_CHANGED", {}, gobj);
    }
    priv.lang_shell = null;
}




                    /***************************
                     *      Local Methods
                     ***************************/




/************************************************************
 *  `changes` and the save/undo buttons. What the tables say is
 *  not switched here: they always say it (create_tabulator).
 ************************************************************/
function set_changed_stated(gobj, changed)
{
    gobj.priv.change_seq += 1;
    let $container = gobj_read_attr(gobj, "$container");
    let $form = $container.querySelector('form');

    /*
     *  Either of the two may be MISSING: since the toolbar is configurable
     *  (`toolbar`), a one-action dialog asks for ["save"] and there is no
     *  undo to enable here.  They used to be taken for granted, and leaving
     *  one out blew up with "can't access property setAttribute, a is null"
     *  at the first change in the form.
     */
    const enable = ($btn, on, color) => {
        if(!$btn) {
            return;
        }
        if(on) {
            $btn.removeAttribute("disabled");
        } else {
            $btn.setAttribute("disabled", true);
        }
        const $i = $btn.querySelector('span i');
        if($i) {
            $i.style.color = color;
        }
    };
    const OFF_COLOR = "hsl(var(--bulma-button-h), var(--bulma-button-s), var(--bulma-button-color-l))";

    let $button_save = $container.querySelector('.button-save');
    let $button_undo = $container.querySelector('.button-undo');

    if(changed) {
        /*
         *  Data changed, enable buttons to save/undo
         */
        gobj_write_bool_attr(gobj, "changes", true);

        enable($button_save, true, "MediumSeaGreen");
        enable($button_undo, true, "Magenta");

    } else {
        /*
         *  Data not changed, disable buttons to save/undo
         */
        gobj_write_bool_attr(gobj, "changes", false);
        gobj_write_bool_attr(gobj, "edited", false);

        enable($button_save, false, OFF_COLOR);
        enable($button_undo, false, OFF_COLOR);
    }
}

/************************************************************
 *  A change the READER made -- typed, cleared, pasted: what
 *  closing the form would lose (ac_window_to_close). Clearing
 *  and pasting wrote their values and marked nothing, so a form
 *  cleared or pasted into kept its save off.
 ************************************************************/
function set_edited_by_reader(gobj)
{
    set_changed_stated(gobj, true);
    gobj_write_bool_attr(gobj, "edited", true);
}

/************************************************************
 *
 ************************************************************/
// Function to read text from the clipboard
async function readClipboard(gobj)
{
    try {
        const text = await navigator.clipboard.readText();
        let kw = JSON.parse(text);
        gobj_send_event(gobj, "EV_PASTE_RECORD", kw, gobj);
    } catch (error) {
        log_error(`Failed to read clipboard contents: ${error}`);
    }
}

/************************************************************
 *   Bottom toolbar, from the `toolbar` attr.
 *
 *   The five buttons it can show, and their order, are the
 *   caller's: a dialog with a single action asks for ["save"],
 *   and [] leaves no toolbar at all.  Default is the five it
 *   always had, so nothing moves for a caller that says nothing.
 ************************************************************/
function toolbar_button(gobj, name)
{
    switch(name) {
        case "save":
            return ['button', {class: 'button p-1 button-save', title: t('save'), 'data-i18n-title': 'save', 'aria-label': t('save'), 'data-i18n-aria-label': 'save', disabled: true}, [
                ['span', {class: 'icon m-0'}, html_markup('<i class="yi-floppy-disk"></i>')],
                ['span', {class: 'is-hidden-mobile pl-1 pr-1', i18n: 'save'}, 'save']
            ], {
                click: function(evt) {
                    evt.stopPropagation();
                    gobj_send_event(gobj, "EV_SAVE_RECORD", {}, gobj);
                }
            }];
        case "undo":
            return ['button', {class: 'button p-1 button-undo', title: t('undo'), 'data-i18n-title': 'undo', 'aria-label': t('undo'), 'data-i18n-aria-label': 'undo', disabled: true}, [
                ['span', {class: 'icon m-0'}, html_markup('<i class="yi-arrow-rotate-left"></i>')],
                ['span', {class: 'is-hidden-mobile pl-1 pr-1', i18n: 'undo'}, 'undo']
            ], {
                click: function(evt) {
                    evt.stopPropagation();
                    gobj_send_event(gobj, "EV_UNDO_RECORD", {}, gobj);
                }
            }];
        case "clear":
            return ['button', {class: 'button p-1 button-clear', title: t('clear'), 'data-i18n-title': 'clear', 'aria-label': t('clear'), 'data-i18n-aria-label': 'clear'}, [
                ['span', {class: 'icon m-0'}, html_markup('<i class="yi-broom"></i>')],
                ['span', {class: 'is-hidden-mobile pl-1 pr-1', i18n: 'clear'}, 'clear']
            ], {
                click: function(evt) {
                    evt.stopPropagation();
                    gobj_send_event(gobj, "EV_CLEAR_RECORD", {}, gobj);
                }
            }];
        case "copy":
            return ['button', {class: 'button p-1 button-copy', title: t('copy'), 'data-i18n-title': 'copy', 'aria-label': t('copy'), 'data-i18n-aria-label': 'copy'}, [
                ['span', {class: 'icon m-0'}, html_markup('<i class="yi-copy"></i>')],
                ['span', {class: 'is-hidden-mobile pl-1 pr-1', i18n: 'copy'}, 'copy']
            ], {click: function(evt) {
                    evt.stopPropagation();
                    gobj_send_event(gobj, "EV_COPY_RECORD", {}, gobj);
                }
            }];
        case "paste":
            return ['button', {class: 'button p-1 button-paste', title: t('paste'), 'data-i18n-title': 'paste', 'aria-label': t('paste'), 'data-i18n-aria-label': 'paste'}, [
                ['span', {class: 'icon m-0'}, html_markup('<i class="yi-paste"></i>')],
                ['span', {class: 'is-hidden-mobile pl-1 pr-1', i18n: 'paste'}, 'paste']
            ], {click: async function(evt) {
                    evt.stopPropagation();
                    await readClipboard(gobj);
                }
            }];
        default:
            return null;   /*  plan_toolbar() already warned  */
    }
}

function build_toolbar(gobj)
{
    const plan = plan_toolbar(gobj_read_attr(gobj, "toolbar"));

    for(let name of plan.unknown) {
        /*  A typo must not silently drop the save button. */
        log_warning(`${gobj_short_name(gobj)}: unknown toolbar button '${name}'`);
    }
    if(!plan.left.length && !plan.right.length) {
        return ['span', {class: 'yui-toolbar-form-empty', style: 'display:none;'}, ''];
    }

    const justify = plan.single_group
        ? 'is-justify-content-center'
        : 'is-justify-content-space-between';

    let groups = [];
    if(plan.left.length) {
        groups.push(['div', {class: 'p-1 is-flex is-flex-direction-row is-align-items-center', style:'column-gap:6px;'},
            plan.left.map((n) => toolbar_button(gobj, n))]);
    }
    if(plan.right.length) {
        groups.push(['div', {class: 'p-1 is-flex is-flex-direction-row is-align-items-center', style:'column-gap:6px;'},
            plan.right.map((n) => toolbar_button(gobj, n))]);
    }

    return ['div', {class: `yui-toolbar-form is-flex-shrink-0 is-flex is-flex-direction-row ${justify} is-align-items-center`, style: 'width:100%; flex-wrap:wrap; row-gap:6px;'}, groups];
}

/************************************************************
 *   Build UI
 ************************************************************/
function build_ui(gobj)
{
    /*----------------------------------------------*
     *          Layout Schema
     *  HACK to build a layout with rows/columns,
     *  some with width/height variable and some with content size
     *
     *  <is-flex {is-flex-direction-row|is-flex-direction-column}>
     *      <is-flex-shrink-0>  -> content size
     *      <is-flex-grow-1>    -> remain space
     *
     *  the <is-flex> MUST BE defined his size if you want scrollbars
     *
     *----------------------------------------------*/
    let $container = createElement2(
        ['div', {class: 'C_YUI_FORM is-flex is-flex-direction-column overscroll-contain', style:'height:100%; width:100%; box-sizing:border-box;'}, [

            /*----------------------------*
             *      Form
             *----------------------------*/
            ['div', {
                class: 'yui-form is-flex-grow-1 p-2',
                style: 'overflow-y:auto; min-height:0;'
            }, build_form(gobj)],

            /*----------------------------*
             *      Bottom toolbar
             *----------------------------*/
            build_toolbar(gobj)
        ]]
    );

    gobj_write_attr(gobj, "$container", $container);
    apply_form_mode(gobj, $container.querySelector('form'));
    refresh_language($container, t);

    let $parent = gobj_read_attr(gobj, "$parent");
    if($parent) {
        $parent.appendChild($container);
    }
}

/************************************************************
 *   Destroy UI
 ************************************************************/
function destroy_ui(gobj)
{
    let $container = gobj_read_attr(gobj, "$container");
    if($container) {
        destroy_widgets(gobj, $container);
        if(gobj.priv && gobj.priv.tables) {
            gobj.priv.tables.clear();
        }
        if($container.parentNode) {
            $container.parentNode.removeChild($container);
        }
        gobj_write_attr(gobj, "$container", null);
    }
}

/************************************************************
 *  The icon a table cell draws as its control (delete the row,
 *  add a nested row): an element, so it carries its name. Drawn
 *  by Tabulator on every render, so t() at render time is
 *  current.
 ************************************************************/
function cell_icon(icon_class, key)
{
    /*  A control, not a picture: role, focus and the keys of a button. A
     *  key press clicks it, so it reaches the same Tabulator cellClick as
     *  the pointer.  */
    let $i = document.createElement('i');
    $i.className = icon_class;
    $i.setAttribute('role', 'button');
    $i.setAttribute('tabindex', '0');
    $i.setAttribute('title', t(key));
    $i.setAttribute('data-i18n-title', key);
    $i.setAttribute('aria-label', t(key));
    $i.setAttribute('data-i18n-aria-label', key);
    $i.addEventListener('keydown', function(evt) {
        if(evt.key === 'Enter' || evt.key === ' ') {
            evt.preventDefault();
            $i.click();
        }
    });
    return $i;
}

/************************************************************
 *  The identity of a table element, for the kw of
 *  EV_ADD_TABLE_ROW and EV_LOAD_TABLE_ROWS: a kw is plain json,
 *  and an element (with its `.tabulator`, circular) broke the
 *  `machine` trace that dumps it. Given on first use and kept on
 *  the element; the registry holds it weakly, so a nested table
 *  whose row is gone is not kept alive by it.
 ************************************************************/
function table_identity(gobj, $table)
{
    if(!$table.yui_table_id) {
        let priv = gobj.priv;
        /*  The entries of tables the collector already took go first.  */
        for(let [id, ref] of priv.tables) {
            if(!ref.deref()) {
                priv.tables.delete(id);
            }
        }
        priv.table_seq += 1;
        $table.yui_table_id = `t${priv.table_seq}`;
        priv.tables.set($table.yui_table_id, new WeakRef($table));
    }
    return $table.yui_table_id;
}

/************************************************************
 *  The element of a table identity, or null when it is gone.
 ************************************************************/
function find_table(gobj, table_id)
{
    let priv = gobj.priv;
    let ref = priv.tables? priv.tables.get(table_id) : null;
    let $table = ref? ref.deref() : null;
    if(!$table) {
        if(priv.tables) {
            priv.tables.delete(table_id);
        }
        return null;
    }
    return $table;
}

/************************************************************
 *  Destroy one third-party widget, saying why it could not be.
 ************************************************************/
function destroy_widget(gobj, what, widget)
{
    try {
        /*  vanilla-jsoneditor 3 destroys asynchronously: its failure
         *  is a rejected promise, which no try/catch sees.  */
        let r = widget.destroy();
        if(r && typeof r.then === "function") {
            r.catch((e) => {
                log_warning(`${gobj_short_name(gobj)}: cannot destroy ${what}: ${e}`);
            });
        }
    } catch(e) {
        log_warning(`${gobj_short_name(gobj)}: cannot destroy ${what}: ${e}`);
    }
}

/************************************************************
 *  The element of the table (`.tabulator` kept on it) that holds
 *  $el, the innermost one.
 ************************************************************/
function table_element_of($el)
{
    for(let $n = $el; $n; $n = $n.parentNode) {
        if($n.tabulator) {
            return $n;
        }
    }
    return null;
}

/************************************************************
 *  A table element that is gone: its identity is no table now,
 *  and what was waiting to be loaded in it never will be.
 ************************************************************/
function forget_table(gobj, $table)
{
    $table.yui_pending_rows = null;
    if($table.yui_table_id && gobj.priv && gobj.priv.tables) {
        gobj.priv.tables.delete($table.yui_table_id);
    }
}

/************************************************************
 *  Destroy the nested tables a row of a table built (its row
 *  formatter keeps them on the row's element), theirs first.
 *  Tabulator takes the row's DOM away when the row goes -- a
 *  reload, an undo, a deleted row -- and destroys nothing in it:
 *  each nested table stayed in Tabulator's registry, with its
 *  observers, for the life of the page.
 ************************************************************/
function destroy_row_tables(gobj, $row)
{
    let nested = $row.yui_nested || [];
    $row.yui_nested = null;
    for(let $nested of nested) {
        if($nested.tabulator) {
            yui_tabulator_close_editor($nested.tabulator, gobj_short_name(gobj));
            destroy_rows_tables(gobj, $nested.tabulator);
            yui_tabulator_cancel_build($nested.tabulator);
            destroy_widget(gobj, "nested table", $nested.tabulator);
            $nested.tabulator = null;
        }
        forget_table(gobj, $nested);
    }
}

/************************************************************
 *  Destroy the nested tables of every row of a table.
 ************************************************************/
function destroy_rows_tables(gobj, tabulator)
{
    for(let row of tabulator.getRows()) {
        destroy_row_tables(gobj, row.getElement());
    }
}

/************************************************************
 *  Destroy the third-party widgets the form built. Removing
 *  their DOM is not enough: Tom Select keeps listeners on
 *  `document` and `window`, the jsoneditor is a live Svelte app
 *  and a Tabulator keeps its observers -- each one a closure over
 *  this form, alive for the life of the page. Nested tables go
 *  first: their parent's destroy drops the rows they hang from.
 ************************************************************/
function destroy_widgets(gobj, $container)
{
    $container.querySelectorAll('.yui-form-data-input').forEach(($el) => {
        if($el.tom_select) {
            destroy_widget(gobj, "select", $el.tom_select);
            $el.tom_select = null;
        }
        if($el.jsoneditor) {
            destroy_widget(gobj, "json editor", $el.jsoneditor);
            $el.jsoneditor = null;
        }
        if($el.tabulator) {
            yui_tabulator_close_editor($el.tabulator, gobj_short_name(gobj));
            destroy_rows_tables(gobj, $el.tabulator);
            yui_tabulator_cancel_build($el.tabulator);
            destroy_widget(gobj, "table", $el.tabulator);
            $el.tabulator = null;
            forget_table(gobj, $el);
        }
    });
}

/******************************************************************
 *   Build form with bulma and createElement2
 ******************************************************************/
/************************************************************
 *  Put the field's NAME on its control.
 *
 *  The label of a field is written `<label for={name}>` -- and
 *  `for` matches an **id**, which no control here sets: they
 *  carry `name`. So the association reads right in the source
 *  and does not exist in the document, and every field of every
 *  form of this library was unlabelled for anything that is not
 *  an eye.
 *
 *  `aria-label` and not an `id`: two forms can be open at once
 *  (a record in a window and another in a modal), and duplicate
 *  ids would break the association for both. The key is the
 *  label's own, so a language change reaches it.
 ************************************************************/
function name_form_control($field, conf)
{
    if(!$field || typeof $field.querySelector !== "function" || !conf) {
        return;
    }
    let key = conf.label_i18n || conf.label || "";
    if(!key) {
        return;     /*  a field with no label names nothing  */
    }
    let $control = $field.querySelector("input, select, textarea");
    if($control && !$control.getAttribute("aria-label")) {
        $control.setAttribute("aria-label", t(key));
        $control.setAttribute("data-i18n-aria-label", key);
    }
    /*  And its title, as every control carries: the label sits apart
     *  from the box, and a narrow form takes it to another line.  */
    if($control && !$control.getAttribute("title")) {
        $control.setAttribute("title", t(key));
        $control.setAttribute("data-i18n-title", key);
    }

    /*  Tom Select HIDES the <select> it is given (`ts-hidden-accessible`)
     *  and draws its own text box in front of it. Naming the original
     *  therefore names the element nobody can reach: the box the reader
     *  actually lands on had no name at all. Give it the same one -- it
     *  is the same field -- and only when it has none, so a field that
     *  named its own box keeps it.  */
    let $ts = $field.querySelector(".ts-control input");
    if($ts && !$ts.getAttribute("aria-label")) {
        $ts.setAttribute("aria-label", t(key));
        $ts.setAttribute("data-i18n-aria-label", key);
    }
    if($ts && !$ts.getAttribute("title")) {
        $ts.setAttribute("title", t(key));
        $ts.setAttribute("data-i18n-title", key);
    }

    /*  The ✕ of the clear_button plugin is drawn by Tom Select too, with a
     *  title written once with t() and no key: named here, after the
     *  render, with its key, so it re-translates.  */
    let $clear = $field.querySelector(".ts-wrapper .clear-button");
    if($clear) {
        const CLEAR_KEY = "remove all selected options";
        $clear.setAttribute("role", "button");
        /*  A button a keyboard can reach and press: a key press clicks
         *  it, so it reaches Tom Select's own click handler.  */
        $clear.setAttribute("tabindex", "0");
        if(!$clear.yui_keys_wired) {
            $clear.yui_keys_wired = true;
            $clear.addEventListener("keydown", function(evt) {
                if(evt.key === "Enter" || evt.key === " ") {
                    evt.preventDefault();
                    $clear.click();
                }
            });
        }
        $clear.setAttribute("title", t(CLEAR_KEY));
        $clear.setAttribute("data-i18n-title", CLEAR_KEY);
        $clear.setAttribute("aria-label", t(CLEAR_KEY));
        $clear.setAttribute("data-i18n-aria-label", CLEAR_KEY);
    }
}

/************************************************************
 *  The ✕ of ONE selected option of a Tom Select: its
 *  remove_button plugin calls this for every option it draws.
 *
 *  The plugin's own was a div titled "Remove" in English -- never
 *  translated, no aria-label -- with tabindex -1, and the form
 *  turns Backspace deletion off (no_backspace_delete): a keyboard
 *  could not take one option out at all. Named here through t()
 *  with its key (so a language change reaches it), and pressed by
 *  Enter or Space as the clear button is: the key clicks it, which
 *  runs the plugin's own handler.
 ************************************************************/
function remove_option_button()
{
    const KEY = "remove this option";
    let $b = createElement2(['div', {
        class: 'remove', role: 'button', tabindex: '0',
        title: t(KEY), 'data-i18n-title': KEY,
        'aria-label': t(KEY), 'data-i18n-aria-label': KEY
    }, '×']);
    $b.addEventListener("keydown", function(evt) {
        if(evt.key === "Enter" || evt.key === " ") {
            evt.preventDefault();       // Space would scroll the page
            evt.stopPropagation();      // a key that pressed it is not Tom Select's
            $b.click();
        }
    });
    return $b;
}

/************************************************************
 *  The `onRenderMenu` of a json editor of this form.
 *
 *  The editor calls it with the items it is about to draw: they go
 *  back translated (json_editor_menu_items(), data for the editor
 *  to draw). What no item can carry -- an aria-label, the state of
 *  the mode buttons -- is written on the drawn buttons, after the
 *  render, by the form's FSM (EV_NAME_JSON_EDITORS): the callback
 *  only posts the event, once until it is handled. Posted, not
 *  sent: when it runs the editor has not drawn the menu yet.
 *
 *  A new function each call: handing an editor a new one is what
 *  makes it draw its menu again (ac_language_changed).
 ************************************************************/
function json_editor_render_menu(gobj)
{
    return function(items) {
        ask_json_editor_names(gobj);
        return json_editor_menu_items(items);
    };
}

/************************************************************
 *  The `onRenderContextMenu` of a json editor of this form: the
 *  same, for the menu it opens on a right click or Ctrl+Q. It is
 *  built each time it opens, in the language of that moment.
 ************************************************************/
function json_editor_render_context_menu(gobj)
{
    return function(items, context) {
        ask_json_editor_names(gobj);
        return json_editor_context_menu_items(items, context);
    };
}

/*  The editors' menus are to be named, once their render is on the
 *  page: posted once until EV_NAME_JSON_EDITORS is handled.  */
function ask_json_editor_names(gobj)
{
    let priv = gobj.priv;
    if(!priv.json_names_posted && !gobj_is_destroying(gobj)) {
        priv.json_names_posted = true;
        gobj_post_event(gobj, "EV_NAME_JSON_EDITORS", {}, gobj);
    }
}

function build_form(gobj)
{
    let form_id = gobj_read_str_attr(gobj, "form_id");
    let $form = createElement2(['form', {id: form_id, class: 'yui-form'}]);
    /*  Widget plumbing, not an action: the values are read from the
     *  controls, never submitted. Enter in a form of a single text box
     *  is an implicit submission, and up to 7.26.46 it reloaded the page.  */
    $form.addEventListener("submit", function(ev) {
        ev.preventDefault();
    });

    /*----------------------------*
     *  Check if template exists
     *----------------------------*/
    let template = gobj_read_attr(gobj, "template");
    if(!is_object(template) && !is_array(template)) {
        // template must a object (template form) or an array (treedb topic form)
        $form.appendChild(createOneHtml(template));
        return;
    }

    if(is_object(template)) {
        /*------------------------------*
         *  Must be a form template
         *------------------------------*/
        build_html_form(gobj, $form, "", template);

    } else if(is_array(template)) {
        /*-----------------------------------------------------*
         *  Must be a treedb desc, transform array in object
         *-----------------------------------------------------*/
        template = kwid_new_dict(gobj, template);
        build_html_form(gobj, $form, "", template);
    }

    return $form;
}

/******************************************************************
 *  Build the html form
 ******************************************************************/
function build_html_form(gobj, $form, prefix, template)
{
    Object.entries(template).forEach(([key, value]) => {
        const field_desc = form_template_field_desc(key, value);
        /*  The drawing of a user icon (`svg` of __icons__): a text area
         *  with the icon it draws below it.  */
        if(!prefix && yui_icons_is_svg_field(
                gobj_read_str_attr(gobj, "topic_name"), field_desc.name)) {
            field_desc.type = "svg";
        }
        let html_field_conf = build_form_field_conf(gobj, field_desc);

        /*
         *  items not filled
         */
        html_field_conf.name = field_desc.name;
        /*
         *  Label i18n: mirror the table-header cascade (col_label) so a
         *  column translates the same in the form and the table. The
         *  visible text resolves '<topic>.<col>' -> '<col>' -> header at
         *  build. Only set `label_i18n` (the retranslation key) when a
         *  translation actually exists, so refresh_language never
         *  clobbers an untranslated label with the raw col id — it keeps
         *  the header, exactly like col_label's `defaultValue`.
         */
        let topic_name = gobj_read_str_attr(gobj, "topic_name");
        let label_keys = topic_name
            ? [topic_name + "." + field_desc.name, field_desc.name]
            : [field_desc.name];
        const NO_I18N = "\x00";
        html_field_conf.label = t(label_keys, {defaultValue: field_desc.header});
        /*  The key it is re-translated by is the one the cascade TOOK: the
         *  first of `label_keys` that has a translation. Up to 7.26.34 only
         *  the bare column was asked -- a label translated by its
         *  '<topic>.<col>' alone carried its own translated TEXT as the
         *  key, and never changed language again; one translated by both
         *  switched to the bare column's text at the first language
         *  change. A column of the template is the host's schema: data.  */
        html_field_conf.label_i18n = label_keys.find(
            (k) => t(/* i18n: data */ k, {defaultValue: NO_I18N}) !== NO_I18N
        ) || null;
        html_field_conf.placeholder = field_desc.placeholder?t(/* i18n: data */ field_desc.placeholder):'';
        /*  What the field IS, the `description` of its column: a line
         *  under the field (a title on hover would not reach a phone).  */
        html_field_conf.description = (is_object(value) && is_string(value.description))?
            value.description.trim() : '';

        let placeholders = gobj_read_attr(gobj, "placeholders");
        if(placeholders[key]) {
            html_field_conf.placeholder = placeholders[key];
        }

        /*
         *  Build the html field and add to form, if <tag> is not-null.
         *  Its label and options are the schema's: column names and
         *  headers, data.
         */
        if(html_field_conf.tag) {
            let $field = create_form_field(gobj, $form, prefix, field_desc, /* i18n: data */ html_field_conf);
            name_form_control($field, /* i18n: data */ html_field_conf);
            $form.appendChild($field);
        }
    });
}

/************************************************************
 *  Convert the template types in html types for form
 *  Return a structure to build the html input
 *
 *        return field_conf = {
 *             tag: null,
 *             inputType: '',
 *             name: null,
 *             label: null,
 *             placeholder: '',
 *             options: [],    // options of select, select2, radio
 *             extras: {},     // extra html input/textarea attributes
 *             readonly: !is_writable,
 *             required: is_required,
 *         };
 *
 ************************************************************/
function build_form_field_conf(gobj, field_desc)
{
    let field_conf = {
        tag: null,
        inputType: '',

        name: null,             // Must be filled externally
        label: null,            // Must be filled externally
        placeholder: '',        // Must be filled externally

        options: [],            // select,select2,radio options
        extras: {},             // extra html input/textarea attributes
        /*  A form opened to LOOK at a record has no editable field, and
         *  that is a property of the opening, not of the schema: the same
         *  col is writable when the same form is opened to edit.  And an
         *  fkey is editable WITHOUT `writable`, because a link is not
         *  written, it is linked -- the rule and its why live in
         *  form_field_readonly.js.  */
        readonly: field_is_readonly(
            gobj_read_bool_attr(gobj, "readonly"), field_desc
        ),
        required: field_desc.is_required,
        hidden: field_desc.is_hidden,
        default_value: field_desc.default_value,
    };

    /*  'edit' mode edits the raw record: the structured cols
     *  (template / table / coordinates) are shown as raw JSON editors,
     *  like the pre-merge treedb topic form. 'exec' (default) interprets
     *  them into sub-widgets (sub-form / grid / coordinates picker).  */
    let raw_structured = gobj_read_str_attr(gobj, "render_mode") === "edit";

    switch(field_desc.type) {
        case "object":
        case "dict":
            /*  free-form dict (no subschema mechanism) edits as raw
             *  JSON; structured dicts use the "template" flag  */
            field_conf.tag = "jsoneditor";
            break;

        case "template":
            if(raw_structured) {
                field_conf.tag = "jsoneditor";
            } else {
                field_conf.tag = "fieldset";
                field_conf.options = field_desc.enum_list;
            }
            break;

        case "table":
            if(raw_structured) {
                field_conf.tag = "jsoneditor";
            } else {
                field_conf.tag = "table";
                field_conf.options = field_desc.enum_list;
            }
            break;

        case "blob":
            field_conf.tag = "jsoneditor";
            break;

        case "array":
        case "list":
            /*  free-form list (no subschema) edits as raw JSON;
             *  structured lists use the "table" flag  */
            field_conf.tag = "jsoneditor";
            break;

        case "enum":
            switch(field_desc.real_type) {
                case "string":
                    field_conf.tag = "select";
                    field_conf.options = field_desc.enum_list;
                    break;
                case "object":
                case "dict":
                case "array":
                case "list":
                    field_conf.tag = "select2";
                    field_conf.options = field_desc.enum_list;
                    break;
            }
            break;

        case "hook":
            // hooks don't appear in form
            break;

        case "fkey":
            field_conf.tag = "select2";
            field_conf.options = get_fkey_select_options(gobj, field_desc);
            break;

        /*  An fkey into __assets__, and NOT a select: what a person picks
         *  is a file on their machine, not a row of an index they have
         *  never seen. The bytes travel BESIDE the record (yui_file_field).  */
        case "file":
            field_conf.tag = "file";
            break;

        /*  The NAME of an icon, chosen from the icons there are -- each
         *  drawn beside its name -- and not typed from memory.  */
        case "icon":
            field_conf.tag = "select2";
            field_conf.options = yui_icons_list().map(icon => icon.name);
            break;

        case "svg":
            field_conf.tag = "textarea";
            field_conf.extras.rows = 6;
            field_conf.extras.spellcheck = "false";
            field_conf.extras.class = "textarea is-family-monospace";
            break;

        case "image":
        case "string":
        case "version":
            field_conf.tag = 'input';
            field_conf.inputType = 'text';
            break;

        case "integer":
            field_conf.tag = 'input';
            field_conf.inputType = 'text';
            field_conf.extras.inputmode = "decimal";
            field_conf.extras.pattern = "^-?\\d+$";
            break;

        case "real":
        case "number":
            field_conf.tag = 'input';
            field_conf.inputType = 'text';
            field_conf.extras.inputmode = "decimal";
            field_conf.extras.pattern = "^-?\\d+(\\.\\d+)?$";
            break;

        case "rowid":
        case "qualified":
            field_conf.tag = 'input';
            field_conf.inputType = 'text';
            break;

        case "boolean":
            field_conf.tag = 'checkbox';
            break;

        case "now":
        case "time":
            field_conf.tag = 'input';
            field_conf.inputType = 'datetime-local';
            switch(field_desc.real_type) {
                case "string":
                    break;
                case "integer":
                    break;
            }
            break;

        case "color":
            field_conf.tag = 'input';
            field_conf.inputType = 'color';
            switch(field_desc.real_type) {
                case "string":
                    break;
                case "integer":
                    break;
            }
            break;

        case "email":
            field_conf.tag = 'input';
            // field_conf.inputType = 'email';
            // field_conf.extras.inputmode = "email";
            break;

        case "password":
            field_conf.tag = 'input';
            field_conf.inputType = 'password';
            break;

        case "url":
            field_conf.tag = 'input';
            field_conf.inputType = 'url';
            field_conf.extras.inputmode = "url";
            break;

        case "tel":
            field_conf.tag = 'input';
            field_conf.inputType = 'tel';
            field_conf.extras.inputmode = "tel";
            break;

        case "id":
            field_conf.tag = 'input';
            break;

        case "currency":
            field_conf.tag = 'input';
            break;

        case "hex":
            field_conf.tag = 'input';
            break;

        case "binary":
            field_conf.tag = 'input';
            break;

        case "percent":
            field_conf.tag = 'input';
            break;

        case "base64":
            field_conf.tag = 'input';
            break;

        case "coordinates":
            field_conf.tag = raw_structured ? "jsoneditor" : "coordinates";
            break;

        default:
            log_error(sprintf("%s: type unknown '%s'", gobj_short_name(gobj), field_desc.type));
    }

    return field_conf;
}

/************************************************************
 *  Options for a fkey field: the ids of the parent topic's
 *  rows, taken from the `fkey_options` attr
 *  ({topic_name: [ids or {id} records]}, supplied by the host —
 *  the form never queries the backend or its parent itself).
 *  Read at build time.
 ************************************************************/
function get_fkey_select_options(gobj, field_desc)
{
    let fkey_desc = field_desc.fkey;
    if(!is_object(fkey_desc) || Object.keys(fkey_desc).length === 0) {
        log_error(sprintf("%s: fkey field '%s' without fkey mapping",
            gobj_short_name(gobj), field_desc.name
        ));
        return [];
    }

    // HACK we work only with one fkey (same as the treedb stack)
    let topic_name = Object.keys(fkey_desc)[0];

    let fkey_options = gobj_read_attr(gobj, "fkey_options");
    let list = is_object(fkey_options)? fkey_options[topic_name] : null;
    if(!is_array(list)) {
        log_warning(sprintf("%s: no fkey_options for topic '%s' (field '%s')",
            gobj_short_name(gobj), topic_name, field_desc.name
        ));
        return [];
    }

    let options = [];
    for(let item of list) {
        let id = is_object(item)? item.id : item;
        if(is_string(id) && !empty_string(id)) {
            options.push(id);
        }
    }
    return options;
}

/************************************************************
 *  Encode the select2 value (array of ids) into fkey ref(s)
 *  "topic_name^id^hook_name", shaped by the column real type:
 *      string      -> single ref (or null if no selection)
 *      object/dict -> {ref: true, ...}
 *      array/list  -> [ref, ...]
 ************************************************************/
function build_fkey_ref(gobj, field_desc, value)
{
    let fkey_desc = field_desc.fkey;
    if(!is_object(fkey_desc) || Object.keys(fkey_desc).length === 0) {
        log_error(sprintf("%s: fkey field '%s' without fkey mapping",
            gobj_short_name(gobj), field_desc.name
        ));
        return null;
    }

    // HACK we work only with one fkey (same as the treedb stack)
    let topic_name = Object.keys(fkey_desc)[0];
    let hook_name = fkey_desc[topic_name];

    let refs;
    switch(field_desc.real_type) {
        case "string":
            refs = null;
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
            log_error(sprintf("%s: fkey field '%s' with bad real_type '%s'",
                gobj_short_name(gobj), field_desc.name, field_desc.real_type
            ));
            return null;
    }

    if(!is_array(value)) {
        value = value? [value] : [];
    }

    for(let v of value) {
        let id = is_object(v)? v.id : v;
        if(!is_string(id) || empty_string(id)) {
            log_error(sprintf("%s: fkey field '%s' with bad value: %s",
                gobj_short_name(gobj), field_desc.name, JSON.stringify(v)
            ));
            continue;
        }
        let ref = topic_name + "^" + id + "^" + hook_name;
        switch(field_desc.real_type) {
            case "string":
                return ref;     // single-valued: first id wins
            case "object":
            case "dict":
                refs[ref] = true;
                break;
            case "array":
            case "list":
                refs.push(ref);
                break;
        }
    }

    return refs;
}

/************************************************************
 *  Apply the form mode to the pkey field:
 *      "update" -> pkey readonly, not required
 *      "create" -> pkey writable and required, unless the store
 *                  hands the key out itself (rowid, qualified)
 *  Empty form_mode keeps the template-declared behaviour
 *  (backward compatible).
 ************************************************************/
function apply_form_mode(gobj, $form)
{
    let mode = gobj_read_str_attr(gobj, "form_mode");
    if(empty_string(mode)) {
        return;
    }

    let pkey = gobj_read_str_attr(gobj, "pkey");
    let $input = $form.querySelector(`[name="${css_string(pkey)}"]`);
    if(!$input) {
        log_error(sprintf("%s: form_mode '%s' but form has no pkey field '%s'",
            gobj_short_name(gobj), mode, pkey
        ));
        return;
    }

    /*  A key the store composes is never typed: a rowid comes from the
     *  topic size, a qualified id from the parent and the name.  */
    let type = $input.field_desc? $input.field_desc.type: "";
    let store_makes_the_key = (type === "rowid" || type === "qualified");
    if(mode === "create" && !store_makes_the_key) {
        $input.removeAttribute("readonly");
        $input.setAttribute("required", "");
    } else {
        $input.setAttribute("readonly", "readonly");
        $input.removeAttribute("required");
    }
    /*  The pkey's editability just changed but no `input` fired — resync its
     *  clear (✕): shown now that "create" made it editable, hidden in
     *  "update". */
    refresh_clear($input);
}

/******************************************************************
 *  With html field conf builds an html element,
 *  ready to add to the form
 *
 *  Available html types:
 *      - input
 *      - textarea
 *      - select
 *      - select2
 *      - checkbox
 *      - radio
 *      - jsoneditor
 *      - fieldset
 *      - table
 *
 *  Input:
 *  {
 *      tag: field tag,
 *      inputType: input type,
 *      name: id
 *      label: ""
 *      placeholder: "",
 *      options: [{id:"", value:""}]]
 *      extras: {}
 *      readonly: bool
 *      required: bool
 *      hidden: bool
 *      default_value:
 *  }
 ******************************************************************/
function create_form_field(
    gobj,
    $form,
    prefix,
    field_desc,
    {
        tag,
        inputType,
        name,
        label,
        label_i18n,
        placeholder,
        options,
        extras, // extra html input/textarea attributes
        readonly,
        required,
        hidden,
        default_value,
        description
    }
)
{
    /*--------------------------------------*
     *      Create the FORM bulma structure
     *
     *      First part:
     *
     *      -> field
     *          -> field-label
     *              -> label
     *          -> field-body
     *              -> field
     *                  -> control
     *
     *      Second part below -> control
     *
     *                      -> <input>
     *                      -> <textarea>
     *                      -> <select>
     *                      -> <select2>
     *                      -> <checkbox>
     *                      -> <radio>
     *                      -> <jsoneditor>
     *                      -> <fieldset>
     *                      -> <table>
     *
     *--------------------------------------*/
    let $element;
    let $add_table = null;  // the table the field's "add" button adds a row to

    switch (tag) {
        case 'input':
            switch (inputType) {
                case 'color':
                    $element = createElement2(
                        ['div', {class: 'xfield field is-horizontal'}, [
                            ['div', {class: 'field-label is-normal' }, [
                                ["label", {class:"label ", i18n:(label_i18n||label), for:name}, text_node(label)]
                            ]],

                            ['div', {class: 'field-body'}, [
                                ['div', {class: 'field'}, [
                                    /*  Room for the swatch AND its value
                                     *  beside it (attach_color_value).  */
                                    ['div', {class: 'xcontrol control', style: 'max-width:220px;'}, []]
                                ]]
                            ]]
                        ]]
                    );
                    break;
                default:
                    $element = createElement2(
                        ['div', {class: 'xfield field is-horizontal'}, [
                            ['div', {class: 'field-label is-normal' }, [
                                ["label", {class:"label ", i18n:(label_i18n||label), for:name}, text_node(label)]
                            ]],

                            ['div', {class: 'field-body'}, [
                                ['div', {class: 'field'}, [
                                    ['div', {class: 'xcontrol control', style: ''}, []]
                                ]]
                            ]]
                        ]]
                    );
                    break;
            }
            break;
        case 'textarea':
        case "select":
        case "select2":
        case 'checkbox':
        case 'radio':
        case "jsoneditor":
        case "fieldset":
            $element = createElement2(
                ['div', {class: 'xfield field is-horizontal'}, [
                    ['div', {class: 'field-label is-normal' }, [
                        ["label", {class:"label ", i18n:(label_i18n||label), for:name}, text_node(label)]
                    ]],

                    ['div', {class: 'field-body'}, [
                        ['div', {class: 'field'}, [
                            ['div', {class: 'xcontrol control' }, []]
                        ]]
                    ]]
                ]
                ]);
            break;

        case "coordinates":
            $element = createElement2(
                ['div', {class: 'xfield field is-horizontal'}, [
                    ['div', {class: 'field-label is-normal' }, [
                        ["label", {class:"label ", i18n:(label_i18n||label), for:name}, text_node(label)]
                    ]],

                    ['div', {class: 'field-body'}, [
                        ['div', {class: 'field'}, [
                            ['div', {class: 'xcontrol control' }, []]
                        ]]
                    ]]
                ]
            ]);
            break;

        case "table":
            /*---------------------------------------*
             *  Create a "+" button to add new rows
             *---------------------------------------*/
            $element = createElement2(
                ['div', {class: 'field is-horizontal tabulator-buttons'}, [
                    ['div', {class: 'field-label is-normal' }, [
                        ['label', {class:'label', i18n:(label_i18n||label)}, text_node(label)]
                    ]],

                    ['div', {class: 'field-body'}, [
                        ['div', {class: 'field'}, [
                            ['div', {class: '' }, [
                                ['button', {class: 'button p-1', type: 'button',
                                            title: t('add'), 'data-i18n-title': 'add',
                                            'aria-label': t('add'), 'data-i18n-aria-label': 'add'}, [
                                    ['span', {class: 'icon m-0'}, html_markup('<i class="yi-plus"></i>')],
                                    ['span', {class: 'p-1 pr-2 is-hidden-mobile', i18n: 'add'}, 'add'],
                                ], {
                                    click: function(evt) {
                                        evt.stopPropagation();
                                        evt.preventDefault();
                                        if(!$add_table) {
                                            log_error(`${gobj_short_name(gobj)}: "add" of a field without a table`);
                                            return;
                                        }
                                        gobj_send_event(gobj,
                                            "EV_ADD_TABLE_ROW",
                                            {
                                                table_id: table_identity(gobj, $add_table),
                                                record: {},
                                            },
                                            gobj
                                        );
                                    }
                                }]
                            ]]
                        ]]
                    ]]
                ]]
            );
            $form.appendChild($element);
            $element = createElement2(
                ['div', {class: 'xfield field is-horizontal'}, [
                    ['div', {class: 'field-label is-normal' }, [
                        ['label', {class:'label'}, '']
                    ]],

                    ['div', {class: 'field-body', style: 'overflow-x: auto;'}, [
                        ['div', {class: 'field', style: 'overflow: hidden;'}, [
                            ['div', {class: 'xcontrol control', style: ''}, []]
                        ]]
                    ]]
                ]]
            );
            break;

        default:
            $element = createElement2(
                ['div', {class: 'xfield field is-horizontal'}, [
                    ['div', {class: 'field-label is-normal' }, [
                        ["label", {class:"label ", i18n:(label_i18n||label), for:name}, text_node(label)]
                    ]],

                    ['div', {class: 'field-body'}, [
                        ['div', {class: 'field'}, [
                            ['div', {class: 'xcontrol control' }, []]
                        ]]
                    ]]
                ]
            ]);
    }

    /*---------------------*
     *      Is hidden?
     *---------------------*/
    if(hidden) {
        $element.style.display = "none";
    }

    /*-------------------------------------------*
     *  Create $extend, the real input element
     *-------------------------------------------*/
    let $control = $element.querySelector('.xcontrol');
    let $extend = null;

    switch (tag) {
        case 'input':
        {
            let is_pkey = (name === gobj_read_str_attr(gobj, "pkey"));
            let attrs = {
                class: `input ${is_pkey?'with-focus':''}`,
                name: name,
                type: inputType,
                placeholder: placeholder
            };
            if(inputType === 'datetime-local') {
                /*  A time column is an epoch in SECONDS: without `step: 1`
                 *  the input holds minutes, and a save wrote the seconds
                 *  away (see form_time_value.js). */
                attrs.step = 1;
            }
            Object.assign(attrs, extras);

            if(readonly) {
                attrs.readonly = '';
            } else if(required) {
                attrs.required = '';
            }
            let extend = ['input', attrs, '', {
                'invalid': function (evt) {
                    mark_field_validity(this);
                },
                'input': function (evt) {
                    gobj_send_event(gobj, "EV_RECORD_CHANGED", {}, gobj);
                },
                'blur': function (evt) {
                    mark_field_validity(this);
                }
            }];

            $extend = createElement2(extend);
            $control.appendChild($extend);
            /*  NORM: every editable free-text field carries the clear (✕).
             *  Skip the non-text pickers (color swatch, datetime-local) where
             *  an emptied value makes no sense. The pkey is built `readonly`
             *  from the schema but apply_form_mode() makes it editable in
             *  "create" mode — attach the clear anyway (it self-hides while
             *  readonly). The synthetic `input` re-fires EV_RECORD_CHANGED. */
            if(inputType !== 'color' && inputType !== 'datetime-local' &&
                    (!readonly || is_pkey)) {
                attach_clear($control, $extend);
            }
            if(inputType === 'color') {
                attach_color_value($control, $extend);
            }
            break;
        }

        case 'textarea':
        {
            let attrs = {
                class: 'textarea',
                name: name,
                placeholder: placeholder
            };
            Object.assign(attrs, extras);

            if(readonly) {
                attrs.readonly = '';
            } else if(required) {
                attrs.required = '';
            }
            let extend = ['textarea', attrs];
            $extend = createElement2(extend);
            $control.appendChild($extend);
            if(field_desc.type === "svg") {
                attach_svg_preview(gobj, $control, $extend);
            }
            break;
        }

        case "select":
        {
            // ["item"]
            // <option value="item" data-i18n:"item"> item </option>
            let opts = options;
            if(!Array.isArray(opts)) {
                log_error(sprintf(
                    "%s: select field '%s' options not an array (type=%s, real_type=%s); rendering empty",
                    gobj_short_name(gobj), name, field_desc.type, field_desc.real_type
                ));
                opts = [];
            }
            let extend = ['div', {class: "select" },
                ["select",
                    {
                        name: name
                    },
                    opts.map(option =>
                        ['option', {value:option, i18n:option},
                         text_node(option)]     // data, not markup
                    ),
                    {
                        'change': function (evt) {
                            gobj_send_event(gobj, "EV_RECORD_CHANGED", {}, gobj);
                        }
                    }
                ]
            ];
            let $wrapper = createElement2(extend);
            $control.appendChild($wrapper);
            /*  the data-input marker must land on the SELECT, not on the
             *  bulma .select wrapper — get/set read/write $input.value */
            $extend = $wrapper.querySelector('select');
            break;
        }

        case "select2":
        {
            /*
             *  https://tom-select.js.org/docs/api/
             */
            /*  A malformed schema (enum without an array `enum_list`) must not
             *  crash the whole form — render an empty select and name the
             *  offender.  */
            let opts = options;
            if(!Array.isArray(opts)) {
                log_error(sprintf(
                    "%s: select2 field '%s' options not an array (type=%s, real_type=%s); rendering empty",
                    gobj_short_name(gobj), name, field_desc.type, field_desc.real_type
                ));
                opts = [];
            }
            /*  An icon name is not text to translate: it is a class.  */
            let is_icon = (field_desc.type === "icon");
            let extend = ["select",
                {
                    name: name,
                    class: '',
                    multiple: true,
                },
                opts.map(option => is_icon
                    ? ['option', {value:option}, text_node(option)]
                    : ['option', {value:option, i18n:option}, text_node(option)]
                )
            ];
            $extend = createElement2(extend);
            $control.appendChild($extend);
            $extend.tom_select = new TomSelect($extend, {
                allowEmptyOption: true,
                placeholder: placeholder,
                /*  single-valued fkey (real_type string): one selection only.
                 *  An icon column holds one name.  */
                maxItems: (is_icon || (field_desc.type === "fkey" &&
                    field_desc.real_type === "string"))? 1 : null,
                render: is_icon? icon_select_render() : undefined,
                plugins: {
                    'clear_button': {
                        /*  i18n keys are lower-case by convention (the apps'
                            validate-locales enforces it): this one was the only
                            capitalized key in the library, so no locale could
                            legally define it and it rendered as its own key.  */
                        'title': t('remove all selected options'),
                    },
                    'no_active_items': {},
                    'no_backspace_delete': {},
                    /*  Tom Select drew the ✕ of each selected option with
                     *  an English title ("Remove") and no name, out of the
                     *  keyboard's reach: drawn here instead
                     *  (remove_option_button).  */
                    'remove_button': {
                        html: remove_option_button
                    }
                }
            });
            $extend.tom_select.on('change', function() {
                gobj_send_event(gobj, "EV_RECORD_CHANGED", {}, gobj);
            });
            break;
        }

        case 'checkbox':
        {
            let extend = ['label', {class: 'checkbox'},
                ['input', {type: 'checkbox', name:name}, '', {
                    'change': function (evt) {
                        gobj_send_event(gobj, "EV_RECORD_CHANGED", {}, gobj);
                    }
                }]
            ];
            let $wrapper = createElement2(extend);
            $control.appendChild($wrapper);
            /*  the data-input marker must land on the checkbox INPUT,
             *  not on the label — get/set read/write $input.checked */
            $extend = $wrapper.querySelector('input');
            break;
        }

        case 'radio':
        {
            // TODO review, not tested: one radio, labelled by `options`
            /*  Built as nodes: the name and the label are data, and the
             *  label keeps its key so it re-translates. The <label> WRAPS
             *  its control, which is what names it.  */
            let label_key = String(options === undefined || options === null ? "" : options);
            $extend = createElement2(
                ['label', {class: 'radio'}, [
                    ['input', {type: 'radio', name: name}],
                    ['span', {i18n: label_key}, text_node(label_key)]
                ]]
            );
            $control.appendChild($extend);
            break;
        }

        case "jsoneditor":
        {
            let attrs = {
                class: 'jsoneditor' + (yui_is_dark() ? ' jse-theme-dark' : ''),
                name: name,
                style: ''
            };
            Object.assign(attrs, extras);

            if(readonly) {
                attrs.readonly = '';
            } else if(required) {
                attrs.required = '';
            }
            let extend = ['div', attrs];
            $extend = createElement2(extend);
            $control.appendChild($extend);
            $extend.jsoneditor = createJSONEditor({
                target: $extend,
                props: {
                    readOnly: !!readonly,
                    onChange: function() {
                        /*  A field marked wrong clears its mark as soon as
                         *  it holds good json again.  */
                        if($extend.yui_json_error) {
                            check_json_editor($extend);
                            mark_field_validity($extend);
                        }
                        gobj_send_event(gobj, "EV_RECORD_CHANGED", {}, gobj);
                    },
                    /*  The list lives in json_view_helpers.js: the JSON
                     *  viewer and this editor must recognise the SAME
                     *  fields, and a copy each is how they stopped
                     *  doing so.  */
                    timestampTag: function({field, value, path}) {
                        return is_time_field(field);
                    },
                    /*  Its menu and its context menu, in the app's
                     *  language, and named (form_json_editor_names.js).  */
                    onRenderMenu: json_editor_render_menu(gobj),
                    onRenderContextMenu: json_editor_render_context_menu(gobj),
                }
            });
            break;
        }

        case "fieldset":
        {
            // <fieldset>
            //     <legend> Fieldset Name </legend>
            let extend = ["fieldset", {name:name}];
            $extend = createElement2(extend);
            $control.appendChild($extend);
            $extend.template = options;
            let new_prefix = "";
            if(empty_string(prefix)) {
                new_prefix = name;
            } else {
                new_prefix = prefix + '`' + name;
            }
            build_html_form(gobj, $extend, new_prefix, options);
            break;
        }

        case "table":
        {
            let extend = ['div',
                {
                    class: 'yui-tabulator-table is-bordered is-striped',
                    style: ''
                }
            ];
            $extend = createElement2(extend);
            $control.appendChild($extend);
            $extend.tabulator = create_tabulator(gobj, $extend, name, options);
            $add_table = $extend;
            break;
        }

        case "coordinates":
        {
            let attrs = {
                class: 'yui-coordinates',
                name: name,
                // type: inputType,
                placeholder: placeholder
            };
            Object.assign(attrs, extras);

            if(readonly) {
                attrs.readonly = '';
            } else if(required) {
                attrs.required = '';
            }
            $extend = create_coordinates(gobj, attrs);
            $control.appendChild($extend);
            break;
        }

        case "file":
        {
            /*  The picked File is KEPT on the element and never enters the
             *  record: a kw is plain json and a File is a host object, so
             *  what the record carries is the id (yui_file_field).  */
            let file_control = yui_file_control(gobj, {
                name: name,
                value: "",      // set_form_values() fills it from the record
                readonly: readonly,
                on_pick: function() {
                    gobj_send_event(gobj, "EV_RECORD_CHANGED", {}, gobj);
                }
            });
            $extend = file_control.$control;
            $control.appendChild($extend);
            break;
        }

        default:
            $extend = createElement2(['strong', {class: 'has-text-danger'}, `Unsupported element type: "${tag}"`]);
            $control.appendChild($extend);
    }

    if($extend) {
        $control.appendChild(createElement2(['p', {class: 'help'}, '']));
        /*  Not a `.help`: that line is the validation's, and it is cleared
         *  and written by mark_field_validity(). This one goes after the
         *  control, out of a control's max-width (the color's).  */
        if(description) {
            let $desc = createElement2(
                ['p', {class: 'FORM_FIELD_DESCRIPTION yui-form-description',
                        i18n: /* i18n: data */ description},     // the host's schema
                    text_node(t(/* i18n: data */ description))]
            );
            $control.parentNode.insertBefore($desc, $control.nextSibling);
            describe_by_help($extend, $desc);
        }
        $extend.field_desc = field_desc;
        $extend.dataset.treedb_name = name;
        $extend.dataset.treedb_prefix = prefix;
        $extend.dataset.form_tag = tag;
        $extend.dataset.form_input_type = inputType;
        $extend.classList.add('yui-form-data-input');

        apply_readonly_to_control(readonly, tag, inputType, $extend);
    }

    return $element;
}

/******************************************************************
 *  A colour swatch beside its own value.
 *
 *  The swatch says WHICH colour and nothing else -- and the value is
 *  the half a person needs: to read it, to write it down, to paste it
 *  into the next record. Read-only it was unreachable altogether;
 *  editable it was a colour you could only pick, never copy.
 *
 *  A `<span>`, not a second input: the record is collected from the
 *  controls marked `yui-form-data-input`, and one field with two of
 *  them is a field read twice. It carries `user-select: all`, so one
 *  click takes the whole value and not the half a double-click would
 *  stop at (`#e0a800` is three words to a browser).
 ******************************************************************/
function attach_color_value($control, $input)
{
    let $value = createElement2(
        ['span', {class: 'yui-color-value is-family-monospace is-size-7'}, '']
    );

    function refresh() {
        let v = $input.value || "";
        $value.textContent = v;
        $value.title = v;
    }

    refresh();
    $input.addEventListener('input', refresh);
    /*  The swatch's value is also written from outside (loading a record
     *  into the form), and that fires nothing. `set_field_value()` ends
     *  in a synthetic `change`, which is why this listens to both.  */
    $input.addEventListener('change', refresh);
    $input.yui_color_value = $value;

    $control.appendChild($value);
}

/******************************************************************
 *  How the icon picker draws a name: the icon, then the name.
 *  The names come from yui_icons_list() -- class names, already
 *  [a-z0-9-] -- and are escaped anyway, because they are written
 *  as markup.
 ******************************************************************/
function icon_select_render()
{
    function draw(data, escape) {
        let name = escape(data.value);
        return `<div class="ICON_SELECT_ITEM"><span class="icon"><i class="${name}" aria-hidden="true"></i></span><span>${escape(data.text)}</span></div>`;
    }
    return {
        option: draw,
        item: draw
    };
}

/******************************************************************
 *  Why a drawing cannot be an icon, in the reader's language.
 *  The causes are the fixed set yui_svg_sanitize() answers, each
 *  written here as a literal t() so validate-locales sees it.
 ******************************************************************/
function svg_error_text(error)
{
    switch(error) {
        case "empty svg":
            return t("empty svg");
        case "svg too big":
            return t("svg too big");
        case "not an svg document":
            return t("not an svg document");
        case "svg without size":
            return t("svg without size");
        case "svg without shapes":
            return t("svg without shapes");
        default:
            log_error(`svg_error_text(): unknown cause '${error}'`);
            return error;
    }
}

/******************************************************************
 *  The icon a drawing (`svg` of __icons__) makes, below its text
 *  area, redrawn as it is typed: what is saved is what the app
 *  will show. A drawing that cannot be drawn says why, and what
 *  the sanitizer left out is named.
 ******************************************************************/
function attach_svg_preview(gobj, $control, $textarea)
{
    let $preview = createElement2(
        ['div', {class: 'SVG_PREVIEW is-flex is-align-items-center mt-2'}, [
            ['span', {class: 'SVG_PREVIEW_ICON icon is-large is-size-3'}],
            ['span', {class: 'SVG_PREVIEW_NOTE is-size-7 yui-text-quiet ml-2'}]
        ]]
    );
    $control.appendChild($preview);
    let $icon = $preview.querySelector('.SVG_PREVIEW_ICON');
    let $note = $preview.querySelector('.SVG_PREVIEW_NOTE');

    function redraw() {
        $icon.replaceChildren();
        $note.textContent = "";
        if(!$textarea.value || !$textarea.value.trim()) {
            return;
        }
        let preview = yui_svg_icon_element($textarea.value);
        if(preview.error) {
            $note.textContent = svg_error_text(preview.error);
            return;
        }
        $icon.appendChild(preview.element);
        if(preview.dropped && preview.dropped.length > 0) {
            /*  What the sanitizer left out is named as the svg names it
             *  (`script`, `@onclick`): it is the reader's own markup.  */
            $note.textContent = `${t("left out")}: ${preview.dropped.join(" ")}`;
        }
    }

    $textarea.yui_svg_preview = redraw;
    $textarea.addEventListener('input', function() {
        redraw();
        gobj_send_event(gobj, "EV_RECORD_CHANGED", {}, gobj);
    });
}

/******************************************************************
 *  `readonly` is an attribute of a TEXT control and of nothing else.
 *
 *  A `<select>` ignores it. So does a checkbox, and so does a radio:
 *  the browser accepts the attribute, stores it, and lets the reader
 *  change the value anyway. Only `disabled` stops them, and tom-select
 *  is a widget of its own that has to be told through its API.
 *
 *  Which is why a col that is not `writable` used to render an
 *  EDITABLE select: the field was built read-only, correctly, and the
 *  three controls that cannot be read-only said nothing about it.
 *
 *  `disabled` is safe here: the record is collected by reading each
 *  marked control's value, never by submitting the form, so a disabled
 *  control is still read -- unlike in a native submit, where it would
 *  be dropped.
 ******************************************************************/
function apply_readonly_to_control(readonly, tag, inputType, $extend)
{
    if(!readonly) {
        return;
    }

    switch(tag) {
        case 'select':
        case 'checkbox':
        case 'radio':
            $extend.setAttribute("disabled", "disabled");
            break;
        case 'select2':
            $extend.setAttribute("disabled", "disabled");
            if($extend.tom_select) {
                $extend.tom_select.disable();
            }
            break;
        case 'jsoneditor':
            /*  It IS read-only -- `readOnly` went to the editor when it was
             *  built -- and it did not LOOK it: a json editor with its menu
             *  bar on top invites an edit it will discard. The class mutes
             *  it (c_yui_form.css), which is the same thing a readonly
             *  `input` has done since it existed.  */
            $extend.classList.add('yui-jse-readonly');
            break;
        case 'file':
            /*  The button is hidden by the control itself; this is the
             *  INPUT, which stays in the DOM and would otherwise report a
             *  read-only form as writable.  */
            {
                const $picker = $extend.querySelector('.FILE_INPUT');
                if($picker) {
                    $picker.disabled = true;
                }
            }
            break;
        case 'input':
            /*  `readonly` does not apply to a colour input -- the spec lists
             *  the types it applies to and colour is not one of them -- so
             *  the swatch opens its picker and the value changes, and in a
             *  form that only sends writable cols the change is then
             *  silently dropped. Date and time DO honour it, and keep it:
             *  readonly stays selectable and copyable, disabled does not.  */
            if(inputType === 'color') {
                $extend.setAttribute("disabled", "disabled");
            }
            break;
        default:
            break;
    }
}


/******************************************************************
 *  Create coordinates
 ******************************************************************/
function create_coordinates(gobj, attrs)
{
    function getLocation(gobj, $input)
    {
        function showPosition(position) {
            const latitude = position.coords.latitude;
            const longitude = position.coords.longitude;
            $input.value = `${longitude}, ${latitude}`;

            $input.classList.remove('is-danger');
            $input.removeAttribute('aria-invalid');
            let $h = $input.closest('.xcontrol').parentNode.querySelector('.help');
            $h.textContent = '';
            $h.style.display = 'none';

            gobj_send_event(gobj, "EV_RECORD_CHANGED", {}, gobj);
        }

        function showError(error)
        {
            let errorMsg = "";

            switch (error.code) {
                case error.PERMISSION_DENIED:
                    errorMsg = t("permission denied");
                    break;
                case error.POSITION_UNAVAILABLE:
                    errorMsg = t("location unavailable");
                    break;
                case error.TIMEOUT:
                    errorMsg = t("timed out");
                    break;
                default:
                    errorMsg = t("unknown error");
                    break;
            }

            $input.classList.add('is-danger');
            $input.setAttribute('aria-invalid', 'true');
            let $h = $input.closest('.xcontrol').parentNode.querySelector('.help');
            describe_by_help($input, $h);
            $h.textContent = errorMsg;
            $h.style.display = 'block';
        }

        // Check if Geolocation API is supported
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(showPosition, showError);
        } else {
            $input.value = `0, 0`;
            let $h = $input.closest('.xcontrol').parentNode.querySelector('.help');
            $h.textContent = t("geolocation is not supported");
            $h.style.display = 'block';
        }
    }

    let extend = ['div', {class: 'field is-flex is-align-items-center'}, [
        ['div', {class: 'control has-icons-left'}, [
            [
                'input',
                {class: 'input', type: 'text',
                 /*  A placeholder is not a NAME: it disappears the moment
                  *  something is typed, and a reader is not obliged to
                  *  announce it. And the key must be whole -- a composed
                  *  `t('coordinates') + '...'` cannot carry one, so it
                  *  froze in the language it was built in.  */
                 placeholder: t('coordinates...'),
                 'data-i18n-placeholder': 'coordinates...',
                 title: t('coordinates'),
                 'data-i18n-title': 'coordinates',
                 'aria-label': t('coordinates'),
                 'data-i18n-aria-label': 'coordinates'},
                '',
                {
                    'input': function (evt) {
                        gobj_send_event(gobj, "EV_RECORD_CHANGED", {}, gobj);
                    }
                }
            ],
            [
                'span',
                {
                    class: 'icon is-left is-clickable'
                },
                html_markup('<i class="yi-location-crosshairs"></i>'),
                {
                    'click': function (evt) {
                        evt.stopPropagation();
                        let $input = this.closest('.control').querySelector('input');
                        getLocation(gobj, $input);
                    }
                }
            ]
        ]]
    ]];

    /*  NORM clear (✕): its synthetic `input` re-fires EV_RECORD_CHANGED, so
     *  clearing the coordinates updates the record like any hand edit.  */
    let $extend = createElement2(extend);
    let $control = $extend.querySelector('.control');
    attach_clear($control, $control.querySelector('input'));
    return $extend;
}

/******************************************************************
 *  Show the checkbox column of a table while the form is
 *  `selectable`, hide it while it is not. The column is the table's
 *  row header, the first of its structured columns. A table not
 *  built yet does it when it is (tableBuilt).
 ******************************************************************/
function show_row_selection(gobj, tabulator)
{
    if(!gobj_read_bool_attr(gobj, "with_checkbox") || !tabulator.initialized) {
        return;
    }
    let column = tabulator.getColumns(true).find(
        (c) => c.getDefinition().formatter === "rowSelection"
    );
    if(!column) {
        log_error(`${gobj_short_name(gobj)}: the table has no checkbox column to show or hide`);
        return;
    }
    if(gobj_read_bool_attr(gobj, "selectable")) {
        column.show();
    } else {
        column.hide();
    }
}

/******************************************************************
 *  Create tabulator
 *
 *  A row builds its nested tables the first time it is drawn, each
 *  BUILT with the rows of the row's own data (`rows`, a copy: the
 *  table keeps what it is given), and keeps them on its element
 *  (`yui_nested`) until the row goes (destroy_row_tables). A row
 *  drawn AGAIN -- a forced redraw, a column rebuilt -- has its
 *  children taken off by Tabulator before its formatter runs: they
 *  are put back as they are. Built anew, they came back empty, and
 *  the old ones stayed alive in Tabulator's registry.
 *
 *  A load that comes before the table is built waits for its
 *  `tableBuilt`, ONE per table (`yui_pending_rows`): a later load
 *  replaces it, a clear drops it. Each load used to hang a listener
 *  of its own, so two loads before the build drew the rows twice.
 *
 *  A nested table is not loaded after it is built, as the form's
 *  own tables are (EV_LOAD_TABLE_ROWS): each such load laid it out
 *  twice and redrew it once more, and with a nested table per row
 *  that was most of the time of a load.
 *
 *  A table selects rows only when a host sets `selectableRows` (true
 *  or a number) in `tabulator_settings`. Tabulator's SelectRow then
 *  toggles a row on its own click, asking `selectableRowsCheck` --
 *  the form's `selectable` -- first. Up to 7.26.44 the form toggled
 *  the row again in `rowClick`, which undid every click. The default
 *  `"highlight"` is left as it is, hover and all.
 *
 *  The checkbox column (`with_checkbox`) asks `selectable` too, and is
 *  not shown while the form is not selectable: Tabulator's row box
 *  ticks before its toggle is refused (a ticked box over a row not
 *  selected), and its header box selects every row asking nothing. Up
 *  to 7.26.45 the boxes were drawn and lied; with the default
 *  `selectableRows` they selected whatever `selectable` said. Up to
 *  7.26.46 `selectable` was read when the table was built; the column
 *  now follows every write of it (mt_writing, show_row_selection).
 *
 *  A click in a nested table stays there: it bubbled to the row that
 *  holds the table, whose own click listener (SelectRow's) toggled
 *  that row too.
 ******************************************************************/
function create_tabulator(gobj, $extend, name, template, rows)
{
    $extend.template = template;

    let tabulator_settings = json_deep_copy(gobj_read_attr(gobj, "tabulator_settings"));
    if(is_array(rows) && rows.length > 0) {
        tabulator_settings.data = json_deep_copy(rows);
    }

    /*  Tabulator toggles the row on its own click: `selectable` only vetoes  */
    let with_checkbox = gobj_read_bool_attr(gobj, "with_checkbox");
    let selectable_rows = tabulator_settings.selectableRows;
    if(selectable_rows === true || typeof selectable_rows === "number" || with_checkbox) {
        tabulator_settings.selectableRowsCheck = function() {
            return gobj_read_bool_attr(gobj, "selectable");
        };
    }

    let columns = [];
    if(gobj_read_bool_attr(gobj, "with_rownum")) {
        columns.push(
            {
                formatter: "rownum",
                hozAlign: "center",
                headerSort: false,
                resizable: false,
                width: 40
            }
        );
    }

    let sub_elements = [];
    tabulator_settings.columns = template2columns(gobj, columns, template, sub_elements);

    if(sub_elements.length > 0) {
        tabulator_settings.rowFormatter = function(row) {
            let $row = row.getElement();
            if($row.yui_nested) {   // drawn again: its tables, rows and all
                for(let $nested of $row.yui_nested) {
                    $row.appendChild($nested);
                }
                return;
            }
            $row.yui_nested = [];
            let data = row.getData() || {};
            for(let sub_element of sub_elements) {
                let extend = ['div',
                    {
                        class: 'yui-tabulator-table-nested pl-6 is-bordered is-striped',
                        "name": sub_element.name,
                    }
                ];
                let $extend = createElement2(extend);
                /*  Widget plumbing, not an action: the event is the nested table's  */
                $extend.addEventListener("click", function(ev) {
                    ev.stopPropagation();
                });
                $extend.addEventListener("mousedown", function(ev) {
                    if(ev.shiftKey) {
                        ev.stopPropagation();
                    }
                });
                let rows = data[sub_element.name];
                $extend.tabulator = create_tabulator(
                    gobj, $extend, sub_element.name, sub_element.template, rows
                );
                $row.appendChild($extend);
                $row.yui_nested.push($extend);
            }
        };
    }

    if(gobj_read_bool_attr(gobj, "with_delete_row_btn")) {
        columns.push(
            {
                formatter: function(cell, formatterParams) {
                    return cell_icon('yi-trash has-text-danger', 'delete');
                },
                width:40,
                hozAlign:"center",
                frozen: true,
                headerSort: false,
                resizable: false,
                cellClick: function(evt, cell) {
                    evt.stopPropagation();
                    evt.preventDefault();
                    let row = cell.getRow();
                    row.delete();
                }
            }
        );
    }

    if(with_checkbox) {
        tabulator_settings.rowHeader = {
            formatter: "rowSelection",
            titleFormatter: "rowSelection",
            headerSort: false,
            resizable: false,
            frozen: true,
            headerHozAlign: "center",
            hozAlign: "center",
            visible: gobj_read_bool_attr(gobj, "selectable")
        };
    }

    let tabulator = new Tabulator(
        $extend,
        tabulator_settings
    );
    yui_tabulator_keep_edit_on_redraw(tabulator);
    /*  What the READER does to a table -- edits a cell, adds or deletes a
     *  row -- reaches the form only through `dataChanged`. Wired here, on
     *  every table, nested ones included (a row's formatter builds them
     *  the first time the row is drawn), and never switched off: until
     *  7.26.40 it was unwired whenever the form was CHANGED and re-wired
     *  only by a save, an undo or a load of what is stored, so a form that
     *  opened changed (a field its record lacks, filled with its default)
     *  never heard its tables -- an edit there was not `edited`, and
     *  closing lost it without a question. The rows the form loads itself
     *  say nothing (`loading_rows`, ac_load_table_rows).  */
    tabulator.on("dataChanged", function() {
        if(gobj.priv.loading_rows > 0) {
            return;
        }
        gobj_send_event(gobj, "EV_RECORD_CHANGED", {}, gobj);
    });
    /*  What the reader TYPES in a cell editor is `edited` at once, as in a
     *  field of the form (its `input`): `dataChanged` comes only when the
     *  editor commits, and a host that reloads or closes the form by code
     *  asks `edited` first. Up to 7.26.45 a half-typed cell was not
     *  edited, and such a reload dropped it without a question. Only the
     *  editor of a cell of THIS table: not a header filter, not the
     *  selection box, not a nested table's editor (that table says it).  */
    $extend.addEventListener("input", function(ev) {
        let $target = ev.target;
        if(!$target || typeof $target.closest !== "function" ||
                !$target.closest(".tabulator-cell.tabulator-editing") ||
                table_element_of($target) !== $extend) {
            return;
        }
        gobj_send_event(gobj, "EV_RECORD_CHANGED",
            {typed_in: table_identity(gobj, $extend)}, gobj);
    });
    /*  An edit CANCELLED (Escape, a box left as it was) gives back the
     *  `edited` and `changes` the form had when its editor opened: what
     *  was typed in it is gone (ac_cell_edit_cancelled).  */
    tabulator.on("cellEditing", function() {
        if(gobj_is_destroying(gobj)) {
            return;
        }
        gobj_send_event(gobj, "EV_CELL_EDIT_OPENED",
            {table_id: table_identity(gobj, $extend)}, gobj);
    });
    tabulator.on("cellEditCancelled", function() {
        if(gobj_is_destroying(gobj)) {
            return;     // closed by the teardown (yui_tabulator_close_editor)
        }
        gobj_send_event(gobj, "EV_CELL_EDIT_CANCELLED",
            {table_id: table_identity(gobj, $extend)}, gobj);
    });
    $extend.yui_pending_rows = null;
    tabulator.on("tableBuilt", function() {
        show_row_selection(gobj, tabulator);
        let rows = $extend.yui_pending_rows;
        $extend.yui_pending_rows = null;
        if(rows && !gobj_is_destroying(gobj)) {
            gobj_send_event(gobj,
                "EV_LOAD_TABLE_ROWS",
                {
                    table_id: table_identity(gobj, $extend),
                    rows: rows
                },
                gobj
            );
        }
    });
    /*  A row the reader deletes takes its nested tables with it.  */
    tabulator.on("rowDeleted", function(row) {
        destroy_row_tables(gobj, row.getElement());
    });
    /*  Tabulator hard-codes `aria-label="Select Row"` on the box its
     *  rowSelection formatter draws, and it draws a fresh one on EVERY
     *  render -- so this hangs off `renderComplete`, not `tableBuilt`:
     *  a name put on once is gone with the next sort or page.  */
    tabulator.on("renderComplete", function() {
        yui_tabulator_name_row_selects(tabulator, t);
    });
    /*  And on every rebuild of the COLUMNS: an empty table renders no
     *  body, so `renderComplete` never fires and the header's own box
     *  would keep its English name -- and a `setColumns()` rebuilds the
     *  header, throwing away whatever name was on it.  */
    tabulator.on("columnsLoaded", function() {
        yui_tabulator_name_row_selects(tabulator, t);
    });
    tabulator.on("rowClick", function(e, row) {
        //e - the click event object
        //row - row component
        e.preventDefault();
    });

    tabulator.on("cellClick", function(e, cell) {
        //e - the click event object
        //cell - cell component
        e.preventDefault();
    });

    return tabulator;
}

/******************************************************************
 *  The title of a table's column: the schema's header, or the
 *  field's name, translated.
 ******************************************************************/
function column_title(field_desc)
{
    return t(/* i18n: data */ field_desc.header || field_desc.name);    // the host's schema
}

/******************************************************************
 *  {field: title} of a table's template, in the current language.
 ******************************************************************/
function table_column_titles(template)
{
    let titles = {};
    Object.entries(template || {}).forEach(([key, value]) => {
        const field_desc = form_template_field_desc(key, value);
        titles[field_desc.name] = column_title(field_desc);
    });
    return titles;
}

/*  The formatters of the time cells, so a language change finds them.  */
const TIME_CELL_FORMATTERS = new WeakSet();

/******************************************************************
 *  The formatter of a time cell: the local clock, 24 hours, in the
 *  APP's language (fmt_date_time of yui_date_text.js, as the cells of
 *  C_YUI_TREEDB_TOPIC_WITH_FORM): es "14 oct 2026, 15:05:09".
 ******************************************************************/
function time_cell_formatter(real_type)
{
    let formatter = function(cell) {
        return text_node(time_value_to_text(
            cell.getValue(), real_type, safe_locale(i18next.language)
        ));
    };
    TIME_CELL_FORMATTERS.add(formatter);
    return formatter;
}

/******************************************************************
 *  Draw the time cells of a table again, in the current language.
 *  Cell by cell, never a redraw of the rows: a row's formatter
 *  builds its nested tables anew -- empty. A cell being edited is
 *  its editor's; Tabulator formats it again when the editor closes.
 ******************************************************************/
function reformat_time_cells(tabulator)
{
    for(let column of tabulator.getColumns()) {
        let formatter = column.getDefinition().formatter;
        if(!TIME_CELL_FORMATTERS.has(formatter)) {
            continue;
        }
        for(let cell of column.getCells()) {
            let $cell = cell.getElement();
            if($cell.classList.contains("tabulator-editing")) {
                continue;
            }
            $cell.replaceChildren(formatter(cell));
        }
    }
}

/******************************************************************
 *  Convert a template's items in tabulator columns
 ******************************************************************/
function template2columns(gobj, columns, template, sub_elements)
{
    function get_editable_state(cell) {
        return gobj_read_bool_attr(gobj, "editable");
    }

    Object.entries(template).forEach(([key, value]) => {
        /*
         *  Decode the item in template into html item
         */
        const field_desc = form_template_field_desc(key, value);

        let readonly = !field_desc.is_writable;
        let validator = [];
        let column = {
            field: field_desc.name,
            title: column_title(field_desc),
            titleFormatter: text_title_formatter,
            editable: get_editable_state,
            editor: false,
            headerWordWrap: true,
            validator: validator,
        };

        if(field_desc.default_value !== undefined) {
            column.mutator = function (value) {
                if(value === undefined) {
                    return field_desc.default_value;

                } else {
                    return value;
                }
            };
        }

        if(field_desc.is_required) {
            validator.push("required");
        }

        /*  What a host knows and a schema cannot say: a template item may
         *  carry Tabulator validators of its own -- a validator's name, or
         *  a function of (cell, value, parameters) -- that its column runs
         *  besides `required`. A template that comes as json carries none;
         *  the host adds them to its copy before handing it on.  */
        if(is_object(value) && value.validator) {
            validator.push(...(Array.isArray(value.validator)? value.validator : [value.validator]));
        }

        // TODO add the validators needed, like validator.push("integer");

        switch(field_desc.type) {
            case "object":
            case "dict":
                // TODO it is another form: a button that opens it in a popup?
                // Object.entries(value).forEach(([key, value]) => {
                //     build_html_form_field_conf_from_template(gobj, $form, key, value);
                // });
                break;

            case "template":
                // field_conf.tag = "fieldset";
                // TODO when editing, it must be field_conf.tag = "jsoneditor";
                break;

            case "blob":
                // field_conf.tag = "jsoneditor";
                column.editor = "textarea";
                column.editorParams = {
                };
                break;

            case "table":
            case "array":
            case "list":
                // field_conf.tag = "table";
                // field_conf.options =  enum_list;
                // column.editor = "false";
                // TODO it is another table: give it buttons
                // TODO     - to show/hide the second table

                let template = field_desc.enum_list;
                sub_elements.push({
                    name: field_desc.name,
                    template: template
                });

                Object.assign(column, {
                    formatter: function(cell, formatterParams) {
                        return cell_icon('yi-plus has-text-link', 'add');
                    },
                    hozAlign:"center",
                    cellClick: function(evt, cell) {
                        evt.stopPropagation();
                        let $row = cell.getRow().getElement();
                        let $extend = $row.querySelector(`[name="${css_string(field_desc.name)}"]`);
                        if(!$extend) {
                            log_error(`${gobj_short_name(gobj)}: nested table '${field_desc.name}' not found in its row`);
                            return;
                        }
                        gobj_send_event(gobj,
                            "EV_ADD_TABLE_ROW",
                            {
                                table_id: table_identity(gobj, $extend),
                                record: {},
                            },
                            gobj
                        );
                    }
                });
                break;

            case "enum":
                column.editor = "list";
                column.editorParams = {
                    itemFormatter: text_list_item_formatter     // schema data
                };
                switch(field_desc.real_type) {
                    case "string": // TODO review types
                    case "object":
                    case "dict":
                    case "array":
                    case "list":
                        column.editorParams.values = field_desc.enum_list;
                        break;
                }
                break;

            case "hook":
                // hooks don't appear in form
                break;

            case "fkey":
                // build later
                break;

            case "image":
            case "icon":
            case "string":
            case "version":
                // field_conf.tag = 'input';
                // field_conf.inputType = 'text';
                column.editor = "input";
                column.editorParams = {
                    search: true,
                    selectContents: true,
                };
                break;

            case "integer":
                // field_conf.tag = 'input';
                // field_conf.inputType = 'text';
                // field_conf.extras.inputmode = "decimal";
                // field_conf.extras.pattern = "^-?\\d+$";
                column.editor = "input";
                column.editorParams = {
                    search: true,
                    selectContents: true,
                };
                // TODO validator.push("integer");
                break;

            case "real":
            case "number":
                // field_conf.tag = 'input';
                // field_conf.inputType = 'text';
                // field_conf.extras.inputmode = "decimal";
                // field_conf.extras.pattern = "^-?\\d+(\\.\\d+)?$";
                column.editor = "input";
                column.editorParams = {
                    search: true,
                    selectContents: true,
                };
                break;

            case "rowid":
            case "qualified":
                // field_conf.tag = 'input';
                // field_conf.inputType = 'text';
                column = null;
                break;

            case "boolean":
                // field_conf.tag = 'checkbox';
                column.editor = "tickCross";
                column.formatter = "tickCross";
                column.editorParams = {
                };
                column.hozAlign = "center";
                break;

            case "now":
            case "time":
                /*  Tabulator's `datetime` with a `format` needs luxon: see
                 *  form_time_cell_editor.js. Named after its column
                 *  (yui_tabulator_name_editor, below).  */
                column.editor = form_time_cell_editor(field_desc.real_type);
                column.editorParams = {
                    verticalNavigation: "table", //navigate cursor around table without changing the value
                };
                /*  The clock, not the epoch: up to 7.26.46 the cell showed
                 *  the raw number.  */
                column.formatter = time_cell_formatter(field_desc.real_type);
                break;

            case "color":
                // field_conf.tag = 'input';
                // field_conf.inputType = 'color';
                column.editor = "input";
                column.editorParams = {
                };
                switch(field_desc.real_type) {
                    case "string":
                        break;
                    case "integer":
                        break;
                }
                break;

            case "email":
                // field_conf.tag = 'input';
                // field_conf.inputType = 'email';
                // field_conf.extras.inputmode = "email";
                column.editor = "input";
                column.editorParams = {
                };
                break;

            case "password":
                // field_conf.tag = 'input';
                // field_conf.inputType = 'password';
                column = null;
                break;

            case "url":
                // field_conf.tag = 'input';
                // field_conf.inputType = 'url';
                // field_conf.extras.inputmode = "url";
                column.editor = "input";
                column.editorParams = {
                };
                break;

            case "tel":
                // field_conf.tag = 'input';
                // field_conf.inputType = 'tel';
                // field_conf.extras.inputmode = "tel";
                column.editor = "input";
                column.editorParams = {
                };
                break;

            case "id":
                // field_conf.tag = 'input';
                column.editor = "input";
                column.editorParams = {
                };
                break;

            case "currency":
                // field_conf.tag = 'input';
                column.editor = "input";
                column.editorParams = {
                };
                break;

            case "hex":
                // field_conf.tag = 'input';
                column.editor = "input";
                column.editorParams = {
                };
                break;

            case "binary":
                // field_conf.tag = 'input';
                column.editor = "input";
                column.editorParams = {
                };
                break;

            case "percent":
                // field_conf.tag = 'input';
                column.editor = "input";
                column.editorParams = {
                };
                break;

            case "base64":
                // field_conf.tag = 'input';
                column.editor = "textarea";
                column.editorParams = {
                };
                break;

            case "coordinates":
                // case not used by the moment
                log_warning("coordinates in template");
                break;

            default:
                log_error(sprintf("%s: type unknown '%s'", gobj_short_name(gobj), field_desc.type));
                column = null;
        }

        if(column) {
            if(readonly) {
                delete column.editor;
            }
            /*  The box Tabulator draws in a cell being edited is named
             *  after its column, in the language of that moment.  */
            yui_tabulator_name_editor(column, function() {
                return t(/* i18n: data */ field_desc.header || field_desc.name);  // the host's schema
            });
            columns.push(column);
        }
    });

    return columns;
}

/************************************************************
 *  A field of the template. A dot-token spec that names a
 *  `time` / `now` type and no real type ("time.writable") is
 *  an epoch, as the real type of a treedb time column is
 *  integer: template_get_field_desc() (gobj-js) gives every
 *  spec without one `string`, and a `string` time column is
 *  an ISO text (form_time_value.js). Since gobj-ui 7.26.47
 *  such a field showed its epoch as no time, and a save of
 *  any field wrote null over it.
 ************************************************************/
function form_template_field_desc(key, value)
{
    let field_desc = template_get_field_desc(key, value);
    if(is_string(value) && (field_desc.type === "time" || field_desc.type === "now") &&
            !value.split(".").includes(field_desc.real_type)) {
        field_desc.real_type = "integer";
    }
    return field_desc;
}

/************************************************************
 *  What is wrong with a field, in the APP's language.
 *
 *  `input.validationMessage` is the BROWSER's sentence in the BROWSER's
 *  locale: a Spanish form on an English Firefox says "Please fill out
 *  this field." and no i18n reaches it. The one case worth owning is
 *  the empty required field — by far the common one — and the rest
 *  falls back to the browser, whose wording for a bad pattern or an
 *  out-of-range number is more precise than anything generic here.
 ************************************************************/
function field_validation_message($input)
{
    let key = field_validation_key($input);
    if(key) {
        return t(/* i18n: C_YUI_FORM_I18N_KEYS, FORM_JSON_FIELD_I18N_KEYS */ key);
    }
    return $input.validationMessage;
}

/*  The keys this form hands on as data: the one field_validation_key()
 *  returns, which reaches t() by a variable, and the warning of a close
 *  it vetoes (`kw.warning`), which its HOST shows. Published for a
 *  consumer's validate-locales, which asks the app's locales for every
 *  key of an exported `*_I18N_KEYS` array; i18n_key_functions.test.js
 *  holds it to what field_validation_key() returns and to every
 *  `.warning =` of this module. (The json editor's own key is published
 *  by form_json_field.js.)  */
export const C_YUI_FORM_I18N_KEYS = ["this field is required", "all changes will be lost"];

/************************************************************
 *  The i18n key of the message, when the message is ours ("" when
 *  it is the browser's): written as the help line's data-i18n, so
 *  a language change re-translates the line on screen.
 ************************************************************/
function field_validation_key($input)
{
    if($input.yui_json_error) {
        return $input.yui_json_error;
    }
    let v = $input.validity;
    if(v && v.valueMissing) {
        return "this field is required";
    }
    return "";
}

/************************************************************
 *  Mark a field as wrong, or clear the mark. One place: the same
 *  three lines lived in the `invalid` and `blur` handlers of every
 *  field kind.
 ************************************************************/
function mark_field_validity($input)
{
    let $h = $input.parentNode? $input.parentNode.querySelector('.help') : null;

    /*  `validity.valid`, NEVER `checkValidity()`.
     *
     *  checkValidity() FIRES the `invalid` event, and this function is what
     *  that event's handler calls: one asks the other for ever. It cost a
     *  page full of "too much recursion" the first time Save reported a bad
     *  field. Reading `validity` asks the same question and fires nothing.
     *  A control with no `validity` (a wrapper div) is not invalid.  */
    let v = $input.validity;
    let ok = (!v || v.valid) && !$input.yui_json_error;

    if(ok) {
        $input.classList.remove('is-danger');
        $input.removeAttribute('aria-invalid');
        if($h) {
            $h.textContent = '';
            $h.removeAttribute('data-i18n');
            $h.style.display = 'none';
        }
        return true;
    }

    /*  The red outline is for the eye; a reader hears `aria-invalid`
     *  and the line under the box (aria-describedby). Up to gobj-ui
     *  7.26.48 a field Save refused -- a date with a part cleared, an
     *  empty required box -- said so to the eye only.  */
    $input.classList.add('is-danger');
    $input.setAttribute('aria-invalid', 'true');
    if($h) {
        describe_by_help($input, $h);
        let key = field_validation_key($input);
        if(key) {
            $h.setAttribute('data-i18n', /* i18n: C_YUI_FORM_I18N_KEYS, FORM_JSON_FIELD_I18N_KEYS */ key);
        } else {
            $h.removeAttribute('data-i18n');    // the browser's own sentence
        }
        $h.textContent = field_validation_message($input);
        $h.style.display = 'block';
    }
    return false;
}

/*  The help line under a box describes it: an id for the line, and
 *  the box's aria-describedby names it (kept with what it held).  */
let __help_seq__ = 0;

function describe_by_help($input, $h)
{
    if(!$h.id) {
        $h.id = `yui-form-help-${++__help_seq__}`;
    }
    let ids = ($input.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
    if(!ids.includes($h.id)) {
        ids.push($h.id);
        $input.setAttribute('aria-describedby', ids.join(' '));
    }
}

/************************************************************
 *
 ************************************************************/
function validate_form(gobj, $form)
{
    let validated = true;

    if(!$form.checkValidity()) {
        validated = false;
    }

    /*  checkValidity() does not see a jsoneditor: it is no form control.
     *  A text that is not json -- or not the column's shape -- used to be
     *  saved as {} or [].  */
    $form.querySelectorAll('.jsoneditor.yui-form-data-input').forEach($editor => {
        if(!check_json_editor($editor)) {
            validated = false;
            mark_field_validity($editor);
        }
    });

    /*  Tabulator's validate() answers `true`, or the LIST of the cells that
     *  failed -- and a list is truthy, so `!validate()` never refused a
     *  table: a cell left empty in a `required` column was saved. Tabulator
     *  marks every bad cell; the first one is brought into view.  */
    let $first_bad = null;
    function table_valid(tabulator) {
        let r = tabulator.validate();
        if(r === true) {
            return true;
        }
        if(!$first_bad && Array.isArray(r) && r.length > 0) {
            $first_bad = r[0].getElement();
        }
        return false;
    }

    $form.querySelectorAll('.yui-tabulator-table').forEach($table => {
        if(!table_valid($table.tabulator)) {
            validated = false;
        }

        $table.querySelectorAll('.yui-tabulator-table-nested').forEach($table_nested => {
            if(!table_valid($table_nested.tabulator)) {
                validated = false;
            }
        });
    });

    if($first_bad) {
        $first_bad.scrollIntoView({block: "nearest"});
    }

    return validated;
}

/************************************************************
 *  Does the jsoneditor `$editor` hold json its column can store?
 *  Leaves the answer on the element (`yui_json_error`, an i18n key
 *  or ""), where mark_field_validity() reads it.
 ************************************************************/
function check_json_editor($editor)
{
    let jsoneditor = $editor.jsoneditor;
    let field_desc = $editor.field_desc;
    if(!jsoneditor || !field_desc || $editor.hasAttribute('readonly')) {
        $editor.yui_json_error = "";
        return true;
    }
    let r = parse_json_field(json_editor_value(jsoneditor.get()), field_desc.type);
    $editor.yui_json_error = r.error;
    return !r.error;
}

/************************************************************
 *  Function to get input value based on its type
 ************************************************************/
function getInputValue($input) {
    if ($input.type === "checkbox" || $input.type === "radio") {
        return $input.checked;
    } else {
        return $input.value;
    }
}

/************************************************************
 *  The rows of a table as the form saves them: copies, each with
 *  the rows of the nested tables its row holds. A row's
 *  getData() is the row's OWN object: handed out in the save, a
 *  later edit wrote into what the host had been given.
 ************************************************************/
function table_values(tabulator)
{
    let value = [];
    for(let row of tabulator.getRows()) {
        let d = json_deep_copy(row.getData());
        for(let $nested of (row.getElement().yui_nested || [])) {
            if($nested.tabulator) {
                d[$nested.getAttribute("name")] = table_values($nested.tabulator);
            }
        }
        value.push(d);
    }
    return value;
}

/************************************************************
 *  Function to get input value based on its type
 ************************************************************/
function get_form_values(gobj, $form)
{
    const record = {};

    $form.querySelectorAll('.yui-form-data-input').forEach($input => {
        let $xfield = $input.closest('.xfield');
        let field_desc = $input.field_desc;
        let name = $input.dataset.treedb_name;
        let prefix = $input.dataset.treedb_prefix;
        let tag = $input.dataset.form_tag;
        let input_type = $input.dataset.form_input_type;

        let value = null;

        switch(tag) {
            case "input":
                switch(input_type) {
                    case "datetime-local":
                        /*  A box still showing what it was filled with
                         *  gives back the value it was filled from: read
                         *  as a wall time, an instant in the SECOND pass
                         *  of the hour the clocks go back is the first
                         *  one, and up to gobj-ui 7.26.50 a save with the
                         *  field untouched wrote it -3600 s
                         *  (form_time_value.js).  */
                        if($input.yui_time_kept &&
                                $input.value === $input.yui_time_kept.shown) {
                            value = $input.yui_time_kept.value;
                        } else {
                            value = datetime_local_to_epoch($input.value);
                        }
                        break;
                    default:
                        value = getInputValue($input);
                        break;
                }
                break;
            case "textarea":
                value = getInputValue($input);
                break;
            case "select":
                value = getInputValue($input);
                break;
            case "select2":
                value = $input.tom_select.getValue();
                break;
            case "checkbox":
                value = getInputValue($input);
                break;
            case "radio":
                value = getInputValue($input);
                break;

            /*  The id the column keeps, never the bytes. A file picked
             *  and not yet saved has no id -- the host reads the File
             *  itself, through `get_picked_files`, and builds __files__.  */
            case "file":
                value = $input.yui_file_value || "";
                break;

            case "jsoneditor":
                let jsoneditor = $input.jsoneditor;
                if(jsoneditor) {
                    name = $input.getAttribute('name');
                    let value_ = jsoneditor.get();
                    if(value_.text===undefined) {
                        value = JSON.stringify(value_.json, null, null);
                    } else {
                        value = value_.text;
                    }
                }
                break;

            case "fieldset":
                /*  A NODE of the template, not a leaf: its value is the
                 *  dict its own fields fill, and they come after it in the
                 *  document. No json anybody typed, so it skips the
                 *  conversion below, which handed its null on (7.26.8 to
                 *  7.26.32): the fields found no dict to write into and the
                 *  save stored the node as null.  */
                value = {};
                break;

            case "table":
                let template = gobj_read_attr(gobj, "template");
                if(!empty_string(name) && kw_has_key(template, name)) {
                    value = table_values($input.tabulator);
                }
                break;

            case "coordinates":
                /*
                 *
                 */
                if($input.tagName !== "INPUT") {
                    $input = $input.querySelector("input");
                }
                value = getInputValue($input);
                break;

            default:
                log_error(
                    sprintf("%s: $form type unknown: '%s'",
                        gobj_short_name(gobj),
                        tag
                    )
                );
                break;
        }

        if(tag !== "fieldset") {
            value = form_value_2_treedb_value(gobj, field_desc, value);
        }
        let path;
        if(empty_string(prefix)) {
            path = name;
        } else {
            path = prefix + '`' + name;
        }
        kw_set_dict_value(gobj, record, path, value);
        //record[name] = value;
    });

    return record;
}

/************************************************************
 *  Empty the form. A table not built yet has no rows to clear
 *  but may have a load waiting for its build: it is dropped too,
 *  or the rows cleared here came back when the table was built.
 *  The nested tables go with the rows that hold them.
 ************************************************************/
function clear_data(gobj, $form)
{
    let pkey = gobj_read_str_attr(gobj, "pkey");
    $form.querySelectorAll('input, select, textarea, .jsoneditor').forEach($input => {
        if($input.name !== pkey) {
            if($input.classList.contains("jsoneditor")) {
                let jsoneditor = $input.jsoneditor;
                if(jsoneditor) {
                    jsoneditor.set({text: ''});
                }
            } else if($input.type === 'checkbox') {
                $input.checked = false;
            } else if($input.type === 'radio') {
                $input.checked = false;

            } else if($input.type === 'datetime-local') { /* time */
                $input.value = null;
                $input.yui_time_kept = null;

            } else if($input.type === 'color') {
                /*  A colour input holds a colour: the "" a null is written
                 *  as is refused, the browser keeps its black, and Chrome
                 *  says so on the console, one line per field each time
                 *  the form is filled. Black, then, and the readout beside
                 *  the swatch told (writing `.value` fires nothing).  */
                $input.value = "#000000";
                if($input.yui_color_value) {
                    $input.yui_color_value.textContent = $input.value;
                    $input.yui_color_value.title = $input.value;
                }

            } else if($input.type === 'select-multiple') {
                $input.tom_select.clear();
            } else {
                $input.value = null;
                if($input.yui_svg_preview) {
                    $input.yui_svg_preview();
                }
            }
        }
    });

    /*  A file control is a `div`, so the input/select/textarea sweep above
     *  does not reach it, and Clear used to leave the old asset showing.  */
    $form.querySelectorAll('.FILE_FIELD').forEach($file => {
        $file.yui_file = null;
        $file.yui_file_value = "";
        let $picker = $file.querySelector('.FILE_INPUT');
        if($picker) {
            $picker.value = "";
        }
        if($file.yui_file_render) {
            $file.yui_file_render();
        }
    });

    $form.querySelectorAll('.yui-tabulator-table').forEach($table => {
        $table.yui_pending_rows = null;
        if($table.tabulator.initialized) {
            yui_tabulator_close_editor($table.tabulator, gobj_short_name(gobj));
            destroy_rows_tables(gobj, $table.tabulator);
            $table.tabulator.clearData();
        }
    });
}

/************************************************************
 *
 ************************************************************/
function clear_validation(gobj, $form)
{
    /*  Every field mark_field_validity() marks: a textarea and a json
     *  editor stayed red after a clear, as they stay `aria-invalid`.  */
    $form.querySelectorAll('input, .yui-form-data-input').forEach($input => {
        $input.classList.remove('is-danger');
        $input.removeAttribute('aria-invalid');
    });

    /*  Its key goes too: a language change re-translates every node
     *  that carries one, and wrote the message back into the line.  */
    $form.querySelectorAll('.help').forEach($input => {
        $input.textContent = '';
        $input.removeAttribute('data-i18n');
        $input.style.display = 'none';
    });

    $form.querySelectorAll('.yui-tabulator-table').forEach($table => {
        $table.tabulator.clearCellValidation();

        $table.querySelectorAll('.yui-tabulator-table-nested').forEach($table_nested => {
            $table_nested.tabulator.clearCellValidation();
        });
    });
}

/************************************************************
 *
 ************************************************************/
function convertColor(color)
{
    function rgbToHex(rgb) {
        const result = /^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/.exec(rgb);
        if (!result) {
            return null;
        }
        const r = parseInt(result[1], 10);
        const g = parseInt(result[2], 10);
        const b = parseInt(result[3], 10);
        return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase()}`;
    }

    const tempElement = document.createElement('div');
    tempElement.style.color = color;
    document.body.appendChild(tempElement);

    const rgbColor = window.getComputedStyle(tempElement).color;
    document.body.removeChild(tempElement);

    const hexColor = rgbToHex(rgbColor);
    return hexColor?hexColor:color;
}

/************************************************************
 *
 ************************************************************/
function set_form_values(gobj, template, $form, record)
{
    let modified = false;

    clear_data(gobj, $form);

    if(!record || Object.keys(record).length === 0) {
        record = create_template_record(template);
    }

    $form.querySelectorAll('.yui-form-data-input').forEach($input => {
        // let $xfield = $input.closest('.xfield');
        let field_desc = $input.field_desc;
        let name = $input.dataset.treedb_name;
        let prefix = $input.dataset.treedb_prefix;
        let tag = $input.dataset.form_tag;
        let input_type = $input.dataset.form_input_type;

        let path = "";
        if(empty_string(prefix)) {
            path = name;
        } else {
            path = prefix + '`' + name;
        }

        let value = kw_get_dict_value(gobj, record, path);
        if(value === undefined && field_desc.default_value !== undefined) {
            value = field_desc.default_value;
            modified = true;
        }
        let stored = (value === undefined)? null : value;
        value = treedb_value_2_form_value(gobj, field_desc, value);
        if(value === undefined) {
            /*  DOM 'value' setters stringify undefined as "undefined";
             *  null is safe (LegacyNullToEmptyString). */
            value = null;
        }

        switch(tag) {
            /*  A `file` column comes back as an fkey, in any of the three
             *  shapes a link takes -- the stored reference, the bare id
             *  `fkey_only_id` collapses it to, or an expanded ref -- so it
             *  is read with the reader that knows all three.  */
            case "file":
                $input.yui_file = null;
                $input.yui_file_value = yui_asset_id(value) || "";
                if($input.yui_file_render) {
                    $input.yui_file_render();
                }
                break;

            case "input":
                switch(input_type) {
                    case "datetime-local":
                        /*  value is a Date (see treedb_value_2_form_value).
                         *  The text kept is the one READ BACK: the browser
                         *  drops seconds of :00, so the text written never
                         *  matches it (get_form_values). An empty box keeps
                         *  nothing: it is no time, whatever was stored.  */
                        $input.value = date_to_datetime_local(value);
                        $input.yui_time_kept = ($input.value !== "")?
                            {value: stored, shown: $input.value} : null;
                        if($input.value === "" && stored !== null && stored !== "") {
                            log_warning(`${gobj_short_name(gobj)}: '${path}' holds ` +
                                        `${JSON.stringify(stored)}, which the time box cannot show: ` +
                                        `a save writes it as null`);
                        }
                        break;
                    case "color":
                        $input.value = convertColor(value);
                        /*  Writing `.value` fires nothing, so the readout
                         *  beside the swatch has to be told. */
                        if($input.yui_color_value) {
                            $input.yui_color_value.textContent = $input.value;
                            $input.yui_color_value.title = $input.value;
                        }
                        break;
                    default:
                        $input.value = value;
                        break;
                }
                break;
            case "textarea":
                $input.value = value;
                if($input.yui_svg_preview) {
                    $input.yui_svg_preview();
                }
                break;
            case "select":
                $input.value = value;
                break;
            case "select2":
                $input.tom_select.clear();
                /*  A name the list does not carry (an icon deleted, or
                 *  not loaded yet) is kept, not dropped: dropping it would
                 *  write "" on the next save of an unrelated field.  */
                if(field_desc && field_desc.type === "icon" &&
                        is_string(value) && value &&
                        !$input.tom_select.options[value]) {
                    $input.tom_select.addOption({value: value, text: value});
                }
                $input.tom_select.setValue(value);
                break;
            case "checkbox":
                $input.checked = value;  // Assume the value is true or false
                break;
            case "radio":
                // TODO review
                // let radio = $form.querySelector(`input[name="${key}"][value="${record[key]}"]`);
                // if (radio) {
                //     radio.checked = true;
                // }
                $input.value = value;
                break;

            case "jsoneditor":
                let jsoneditor = $input.jsoneditor;
                if(jsoneditor) {
                    jsoneditor.set(value ? value : {text: ''});
                }
                break;

            case "fieldset":
                /*
                 *  HACK: really this is the path of the value.
                 *  We are navigating by a tree data structure; this is one node, not a leaf.
                 */
                break;

            case "table":
                load_tabulator_data(gobj, $input, value ? value : []);
                break;

            case "coordinates":
                /*
                 *
                 */
                // input is below!
                if($input.tagName !== "INPUT") {
                    $input = $input.querySelector("input");
                }
                $input.value = value;
                break;

            default:
                log_error(
                    sprintf("%s: $form type unknown: '%s'",
                        gobj_short_name(gobj),
                        tag
                    )
                );
                break;
        }
        /*  Values were set programmatically (no `input` event) — resync the
         *  field's clear (✕) so a loaded value shows it right away. */
        refresh_clear($input);
    });

    return modified;
}

/************************************************************
 *  Load the rows of a record in a table: all of them at once
 *  (EV_LOAD_TABLE_ROWS), now if the table is built, else when it
 *  is (create_tabulator's `tableBuilt`).
 ************************************************************/
function load_tabulator_data(gobj, $table, value)
{
    if(!is_array(value)) {
        log_error(sprintf("%s: no data to load_tabulator_data()", gobj_short_name(gobj)));
        return;
    }
    let tabulator = $table.tabulator;
    if(!tabulator.initialized) {
        $table.yui_pending_rows = value.length > 0? value : null;
        return;
    }
    $table.yui_pending_rows = null;
    if(value.length === 0) {
        return;
    }
    gobj_send_event(gobj,
        "EV_LOAD_TABLE_ROWS",
        {
            table_id: table_identity(gobj, $table),
            rows: value
        },
        gobj
    );
}

/************************************************************
 *  Redraw a table once what was added to it is drawn: the
 *  "double scrollbar" Tabulator leaves when its rows grow.
 ************************************************************/
function redraw_table_later(gobj, $table)
{
    setTimeout(function() {
        if(gobj_is_destroying(gobj)) {
            return;     // the form went in the meantime: nothing to redraw
        }
        if($table && $table.tabulator) {    // it may be destroyed by now
            $table.tabulator.redraw();
        }
    }, 30);
}

/************************************************************
 *  Convert a record column value from backend
 *      to frontend form field
 ************************************************************/
function treedb_value_2_form_value(gobj, field_desc, value)
{
    let type = field_desc.type;
    let real_type = field_desc.real_type;

    /*  'edit' mode shows template/table/coordinates as raw JSON editors:
     *  hand the raw value to jsoneditor in its Content shape, exactly like
     *  object/dict/blob/array. In 'exec' mode these fall through to their
     *  interpreted-widget conversions below.  */
    if(gobj_read_str_attr(gobj, "render_mode") === "edit" &&
            (type === "template" || type === "table" || type === "coordinates")) {
        if(type === "table") {
            return {json: is_array(value)? value : []};
        }
        return {json: (is_object(value) || is_array(value))? value : {}};
    }

    switch(type) {
        /*  A `file` column is handed to the control AS IT COMES: the
         *  control reads the fkey itself (yui_asset_id knows the three
         *  shapes a link comes back in), and converting it here would be
         *  reading it twice, in two places, with two ideas of what a link
         *  looks like.  */
        case "file":
            return value;

        case "fkey": {
            /*  Decode ref(s) ("topic^id^hook", bare "$id", dict keys or
             *  {topic_name,id,hook_name}) into a plain array of ids for
             *  the select2 widget. */
            let new_value = [];
            if(is_string(value) && !empty_string(value)) {
                let fkey = treedb_decoder_fkey(field_desc, value);
                if(fkey) {
                    new_value.push(fkey.id);
                }
            } else if(is_array(value)) {
                for(let v of value) {
                    let fkey = treedb_decoder_fkey(field_desc, v);
                    if(fkey) {
                        new_value.push(fkey.id);
                    }
                }
            } else if(is_object(value)) {
                // dict-type fkeys store refs as keys {"topic^id^hook": true}
                for(let v of Object.keys(value)) {
                    let fkey = treedb_decoder_fkey(field_desc, v);
                    if(fkey) {
                        new_value.push(fkey.id);
                    }
                }
            }
            value = new_value;
            break;
        }
        case "hook":
        case "enum":
        case "uuid":
        case "rowid":
        case "qualified":
        case "password":
        case "email":
        case "url":
            break;
        case "now":
        case "time":
            /*  An epoch in SECONDS, or an ISO text for a string column;
             *  null when it holds no time (form_time_value.js).  */
            value = time_value_to_date(value, field_desc.real_type);
            break;
        case "date":
        case "color":
        case "image":
        case "icon":
        case "svg":
        case "tel":
        case "version":
        case "template":
        case "table":
        case "id":
        case "currency":
        case "hex":
        case "binary":
        case "percent":
        case "base64":
            break;

        case "string":
        case "integer":
        case "real":
        case "boolean":
            break;
        case "object":
        case "dict":
            /*  jsoneditor Content shape  */
            value = {json: is_object(value)? value : {}};
            break;
        case "blob":
            /*  jsoneditor Content shape (a blob may hold any json)  */
            value = {json: (is_object(value) || is_array(value))? value : {}};
            break;
        case "array":
        case "list":
            /*  jsoneditor Content shape  */
            value = {json: is_array(value)? value : []};
            break;
        case "number":
            break;
        case "coordinates":
            let longitude = 0;
            let latitude = 0;

            let coordinates = value;
            if(is_array(coordinates) && coordinates.length >=2) {
                /*
                 *  We use GeoJSON order: [lng,lat]
                 *
                 *  "geometry": {
                 *      "type": "Point",
                 *      "coordinates": [0, 0]
                 *  }
                 *
                 *  WARNING Google Maps is [lat, lng]
                 */
                longitude = coordinates[0];
                latitude = coordinates[1];
            } else if(is_object(coordinates)) {
                try {
                    coordinates = coordinates.geometry.coordinates;
                    longitude = coordinates[0];
                    latitude = coordinates[1];
                } catch (e) {
                    log_error(e);
                }
            }
            value = `${longitude}, ${latitude}`;
            break;

        default:
            log_error("treedb_value_2_form_value() type unknown: " + type);
            break;
    }

    return value;
}

/************************************************************
 *  A json field's value, parsed. validate_form() refuses a field
 *  that does not parse, so reaching the error here is a path that
 *  skipped it: logged, and the value is handed on AS IT IS. An
 *  empty `{}` / `[]` in its place is a value nobody wrote, and
 *  saved it wipes the column.
 ************************************************************/
function parse_json_value(gobj, field_desc, value)
{
    let r = parse_json_field(value, field_desc.type);
    if(r.error) {
        log_error(`${gobj_short_name(gobj)}: field '${field_desc.name}' (${field_desc.type}) holds no valid json, handed on as it is`);
        return value;
    }
    return r.value;
}

/************************************************************
 *  Convert from frontend to backend
 *  operation: "create" "update"
 ************************************************************/
function form_value_2_treedb_value(gobj, field_desc, value)
{
    let type = field_desc.type;
    let real_type = field_desc.real_type;

    /*  'edit' mode: template/table/coordinates come back as the raw JSON
     *  string typed into the jsoneditor — parse it, don't run the
     *  interpreted-widget conversions ('exec' mode) below.  */
    if(gobj_read_str_attr(gobj, "render_mode") === "edit" &&
            (type === "template" || type === "table" || type === "coordinates")) {
        return parse_json_value(gobj, field_desc, value);
    }

    switch(type) {
        /*  The BARE id, and treedb expands it into the full reference
         *  (`__assets__^<sha>^as_<T>_<C>`). That is the whole point of the
         *  host declaring nothing but the column: the client never has to
         *  learn the name of a hook that is DERIVED.  */
        case "file":
            break;

        case "fkey":
            value = build_fkey_ref(gobj, field_desc, value);
            break;
        case "hook":
            value = null;
            break;
        case "enum":
        case "uuid":
        case "rowid":
        case "qualified":
        case "password":
        case "email":
        case "url":
            break;
        case "now":
        case "time":
            switch(real_type) {
                case "string":
                case "integer":
                    /*  The box gives an epoch in seconds (get_form_values)  */
                    if(is_date(value)) {
                        value = Math.floor(value.getTime() / 1000);
                    }
                    value = epoch_to_time_value(value, real_type);
                    break;
                default:
                    log_error("incompatible type for time: " + real_type);
                    break;
            }
            break;
        case "icon":
            /*  The picker is a tom-select of one item, which answers a list  */
            if(Array.isArray(value)) {
                value = value.length > 0? value[0] : "";
            }
            break;
        case "date":
        case "color":
        case "image":
        case "tel":
        case "version":
        case "svg":
            break;
        case "template":
            value = parse_json_value(gobj, field_desc, value);
            break;
        case "table":
        case "id":
        case "currency":
        case "hex":
        case "binary":
        case "percent":
        case "base64":
            break;

        case "string":
            break;
        case "integer":
            value = parseInt(value) || 0;
            break;
        case "object":
        case "dict":
            /*  Parsed like a list: it went out as the editor's TEXT, and a
             *  backend that reads a bad text stores {} without a word. */
            value = parse_json_value(gobj, field_desc, value);
            break;
        case "array":
        case "list":
            value = parse_json_value(gobj, field_desc, value);
            break;
        case "real":
            value = parseFloat(value)  || 0.0;
            break;
        case "boolean":
            value = parseBoolean(value);
            break;
        case "blob":
            value = parse_json_value(gobj, field_desc, value);
            break;
        case "number":
            break;
        case "coordinates":
            // Split the string into an array and map it to floats
            let lnglat = value.split(",").map(num => parseFloat(num.trim()));
            value = {
                "geometry": {
                    "type": "Point",
                    "coordinates": [lnglat[0], lnglat[1]]
                }
            };
            break;

        default:
            log_error("form_value_2_treedb_value() type unknown: " + type);
            break;
    }



    return value;
}




                /***************************
                 *      Actions
                 ***************************/




/************************************************************
 *  From Window parent, is going to close.
 *
 *  It asks only for what the READER changed (`edited`). A record
 *  that lacks a field opens CHANGED -- the default fills it, and
 *  the save lights to store it -- but the reader did nothing, and
 *  the question asked of every such record, on every close, was
 *  about nothing they would lose.
 ************************************************************/
function ac_window_to_close(gobj, event, kw, src)
{
    if(gobj_read_bool_attr(gobj, "edited")) {
        kw.abort_close = true; // Don't close the window until fields repaired
        /*  An i18n KEY, not a sentence: the dialog renders its message with
         *  `i18n: message`. The English sentence that was here was a key
         *  nobody had defined, so it rendered as itself in every language —
         *  and no locale validator can see a key that travels as data. */
        kw.warning = "all changes will be lost";
    }
    return 0;
}

/************************************************************
 *  From external, load new record
 ************************************************************/
function ac_load_record(gobj, event, kw, src)
{
    gobj_write_attr(gobj, "record", kw);
    let $container = gobj_read_attr(gobj, "$container");
    let $form = $container.querySelector('form');

    gobj_write_bool_attr(gobj, "initialized", false);
    let modified = set_form_values(gobj, gobj_read_attr(gobj, "template"), $form, kw);
    apply_form_mode(gobj, $form);
    set_changed_stated(gobj, modified);
    gobj_write_bool_attr(gobj, "edited", false);
    gobj_write_bool_attr(gobj, "initialized", true);

    return 0;
}

/************************************************************
 *  From internal form button
 *  Publish record to be saved by external clients
 ************************************************************/
function ac_save_record(gobj, event, kw, src)
{
    let $container = gobj_read_attr(gobj, "$container");
    let $form = $container.querySelector('form');

    if(validate_form(gobj, $form)) {
        let values = get_form_values(gobj, $form);
        gobj_publish_event(gobj, "EV_SAVE_RECORD", values);
        set_changed_stated(gobj, false);
        return 0;
    }

    /*  Pressing Save on a form with a bad field used to do NOTHING: the
     *  `abort_close` / `warning` this branch set were written on the click's
     *  own kw, which nobody reads — that pair belongs to the close path, not
     *  to this one. The button looked broken.
     *
     *  reportValidity() is what the form owed the reader: it fires `invalid`
     *  on EVERY bad field (so all of them get marked, not just the one last
     *  touched) and puts the caret and the viewport on the first, which on a
     *  long form is the difference between "it did nothing" and "it is that
     *  one, up there".  */
    try {
        $form.reportValidity();
    } catch(e) {
        log_error(`${gobj_short_name(gobj)}: cannot report the form's validity: ${e}`);
    }

    /*  reportValidity() stops at the first field the BROWSER validates, and
     *  the nested tables validate themselves; mark every input we own so the
     *  count of red fields is the true one. */
    $form.querySelectorAll('.yui-form-data-input').forEach(($input) => {
        mark_field_validity($input);
    });

    return 0;
}

/************************************************************
 *  From internal form button
 ************************************************************/
function ac_undo_record(gobj, event, kw, src)
{
    let $container = gobj_read_attr(gobj, "$container");
    let $form = $container.querySelector('form');

    gobj_write_bool_attr(gobj, "initialized", false);
    set_form_values(gobj, gobj_read_attr(gobj, "template"), $form, gobj_read_attr(gobj, "record"));

    set_changed_stated(gobj, false);
    gobj_write_bool_attr(gobj, "initialized", true);

    return 0;
}

/************************************************************
 *  From internal form button
 ************************************************************/
function ac_clear_record(gobj, event, kw, src)
{
    let $container = gobj_read_attr(gobj, "$container");
    let $form = $container.querySelector('form');
    clear_validation(gobj, $form);
    clear_data(gobj, $form);
    set_edited_by_reader(gobj);
    return 0;
}

/************************************************************
 *  From the host: what it fetched for the asset a `file` column
 *  names -- the `get-asset` answer, or why there is none.
 *  {
 *      name:   the column
 *      id:     the asset id the answer is for
 *      answer: the get-asset answer, or null
 *      error:  why there is no answer, when there is none
 *  }
 *
 *  Kept on the control and drawn only while the column still names
 *  THAT id: an answer landing after the person picked another file
 *  or cleared the column must not bring the old picture back.
 ************************************************************/
function ac_set_file_preview(gobj, event, kw, src)
{
    let $container = gobj_read_attr(gobj, "$container");
    let $form = $container? $container.querySelector('form'): null;
    if(!$form) {
        log_error(`${gobj_short_name(gobj)}: no form to show the file preview in`);
        return -1;
    }

    let $file = null;
    $form.querySelectorAll('.FILE_FIELD').forEach(($el) => {
        if($el.dataset.treedb_name === kw.name) {
            $file = $el;
        }
    });
    if(!$file) {
        log_error(`${gobj_short_name(gobj)}: no file column '${kw.name}' in the form`);
        return -1;
    }

    $file.yui_file_stored = {
        id:     kw.id || "",
        answer: kw.answer || null,
        error:  kw.error || ""
    };
    if($file.yui_file_render) {
        $file.yui_file_render();
    }
    return 0;
}

/************************************************************
 *  From the add button of a table, outer or nested: the
 *  reader's new row. A change of the reader's (`dataChanged`).
 *  Tabulator keeps the object it is given and writes the
 *  reader's edits into it: it is given a copy. A row added to a
 *  nested table makes the row it lives in grow: the outer table
 *  is the one redrawn.
 *  {
 *      table_id:   the table (table_identity())
 *      record:     the new row, {} from the button
 *  }
 ************************************************************/
function ac_add_table_row(gobj, event, kw, src)
{
    let table_id = kw.table_id;
    let $table = find_table(gobj, table_id);
    let tabulator = $table? $table.tabulator : null;
    if(!tabulator) {
        log_error(`${gobj_short_name(gobj)}: EV_ADD_TABLE_ROW to a table that is gone: '${table_id}'`);
        return -1;
    }

    tabulator.addRow(json_deep_copy(is_object(kw.record)? kw.record : {}))
        .catch(function(error){
            log_error(`${gobj_short_name(gobj)}: cannot add a table row: ${error}`);
        });

    redraw_table_later(gobj, $table.closest('.yui-tabulator-table'));   // itself, if outer

    return 0;
}

/************************************************************
 *  From load_tabulator_data(): the rows of the record a table
 *  shows, all of them in ONE call and one redraw. A row at a time
 *  redrew every row of the table after each one: 300 rows took
 *  20 s, 300 with a nested table each 39 s.
 *
 *  Tabulator keeps the objects it is given (Row.setData() copies
 *  nothing) and a cell edit writes into them: handed the
 *  `record`'s own, an edit wrote into the record, and Undo --
 *  which loads the record again -- loaded the edit. It is given
 *  a copy.
 *
 *  And it says `dataChanged` INSIDE addData(), synchronously,
 *  once per row: rows the FORM loads are muted there, whenever
 *  they land -- also from a `tableBuilt` that comes after the
 *  load returned, which is why no timer can tell them from the
 *  reader's.
 *  {
 *      table_id:   the table (table_identity())
 *      rows:       [record, ...]
 *  }
 ************************************************************/
function ac_load_table_rows(gobj, event, kw, src)
{
    let table_id = kw.table_id;
    let $table = find_table(gobj, table_id);
    let tabulator = $table? $table.tabulator : null;
    if(!tabulator) {
        log_error(`${gobj_short_name(gobj)}: EV_LOAD_TABLE_ROWS to a table that is gone: '${table_id}'`);
        return -1;
    }
    if(!is_array(kw.rows)) {
        log_error(`${gobj_short_name(gobj)}: EV_LOAD_TABLE_ROWS without rows: '${table_id}'`);
        return -1;
    }
    if(kw.rows.length === 0) {
        return 0;
    }

    let rows = json_deep_copy(kw.rows);
    let added;
    gobj.priv.loading_rows++;
    try {
        added = tabulator.addData(rows);
    } finally {
        gobj.priv.loading_rows--;
    }
    added.catch(function(error){
        log_error(`${gobj_short_name(gobj)}: cannot load the rows of a table: ${error}`);
    });

    redraw_table_later(gobj, $table);

    return 0;
}

/************************************************************
 *  Internal event
 ************************************************************/
function ac_record_changed(gobj, event, kw, src)
{
    if(gobj_read_bool_attr(gobj, "initialized")) {
        let priv = gobj.priv;
        let open = priv.cell_edit;
        /*  Typing in the open editor, and nothing else since it opened  */
        let own = !!(open && kw && kw.typed_in === open.table_id &&
                     open.seq === priv.change_seq);
        set_edited_by_reader(gobj);
        if(own) {
            open.seq = priv.change_seq;
        }
    }
    return 0;
}

/************************************************************
 *  A cell editor opened, in the table `table_id`: what the form
 *  says now is what a cancel of it gives back.
 ************************************************************/
function ac_cell_edit_opened(gobj, event, kw, src)
{
    let priv = gobj.priv;
    priv.cell_edit = {
        table_id: kw.table_id,
        edited:   gobj_read_bool_attr(gobj, "edited"),
        changes:  gobj_read_bool_attr(gobj, "changes"),
        seq:      priv.change_seq
    };
    return 0;
}

/************************************************************
 *  A cell editor cancelled -- Escape, or a box left as it was:
 *  the value comes back, and so do the `edited` and `changes` the
 *  form had when it opened. Up to gobj-ui 7.26.46 what was typed
 *  in it still counted, and closing asked about a change that was
 *  gone. Nothing is given back when anything but that editor's
 *  own typing changed the form meanwhile: that change is real.
 ************************************************************/
function ac_cell_edit_cancelled(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let open = priv.cell_edit;
    priv.cell_edit = null;
    if(!open || open.table_id !== kw.table_id || open.seq !== priv.change_seq) {
        return 0;   // not the editor that opened, or the form changed meanwhile
    }
    if(gobj_read_bool_attr(gobj, "changes") !== open.changes) {
        set_changed_stated(gobj, open.changes);
    }
    gobj_write_bool_attr(gobj, "edited", open.edited);
    return 0;
}

/************************************************************
 *  From internal form button
 ************************************************************/
function ac_copy_record(gobj, event, kw, src)
{
    let $container = gobj_read_attr(gobj, "$container");
    let $form = $container.querySelector('form');
    if(validate_form(gobj, $form)) {
        let record = get_form_values(gobj, $form);
        let data = {
            record: record
        };
        navigator.clipboard.writeText(JSON.stringify(data));
    }
    return 0;
}

/************************************************************
 *  From internal form button
 ************************************************************/
function ac_paste_record(gobj, event, kw, src)
{
    let $container = gobj_read_attr(gobj, "$container");
    let $form = $container.querySelector('form');

    let record = kw.record;
    if(is_object(record)) {
        gobj_write_bool_attr(gobj, "initialized", true);
        set_form_values(gobj, gobj_read_attr(gobj, "template"), $form, record);
        set_edited_by_reader(gobj);
    }
    return 0;
}

/************************************************************
 *
 ************************************************************/
function ac_refresh(gobj, event, kw, src)
{
    return 0;
}

/************************************************************
 *
 ************************************************************/
function ac_show(gobj, event, kw, src)
{

    return 0;
}

/************************************************************
 *
 ************************************************************/
function ac_hide(gobj, event, kw, src)
{
    return 0;
}

/************************************************************
 *
 ************************************************************/
function ac_timeout(gobj, event, kw, src)
{
    return 0;
}

/************************************************************
 *  EV_NAME_JSON_EDITORS {} -- a menu of a json editor of this
 *  form was drawn, its menu or its context menu (posted by
 *  ask_json_editor_names): name its buttons. Every editor of the
 *  form: naming is idempotent, and a kw is plain json, which an
 *  editor is not.
 ************************************************************/
function ac_name_json_editors(gobj, event, kw, src)
{
    let priv = gobj.priv;
    priv.json_names_posted = false;

    let $container = gobj_read_attr(gobj, "$container");
    if(!$container) {
        log_error(`${gobj_short_name(gobj)}: ${event} without a container`);
        return -1;
    }
    for(let $editor of $container.querySelectorAll(".jsoneditor")) {
        name_json_editor_menu($editor);
    }
    return 0;
}

/************************************************************
 *  EV_LANGUAGE_CHANGED {} -- from the shell. A json editor draws
 *  its menu once: its titles and the text of its mode buttons stay
 *  in the old language until it draws it again, so each is told to
 *  (a new onRenderMenu), and the render names it again.
 ************************************************************/
function ac_language_changed(gobj, event, kw, src)
{
    let $container = gobj_read_attr(gobj, "$container");
    if(!$container) {
        return 0;   // a form between builds has no editor to tell
    }
    for(let $editor of $container.querySelectorAll(".jsoneditor")) {
        let editor = $editor.jsoneditor;
        if(editor && typeof editor.updateProps === "function") {
            editor.updateProps({onRenderMenu: json_editor_render_menu(gobj)});
        }
    }

    /*  The titles of the columns of every table, nested ones included:
     *  Tabulator draws them at build, so they stayed in the language the
     *  form was built in. Through the table's LOCALE, never by
     *  updateDefinition(): rebuilding a column re-renders every row, and
     *  a row's formatter builds its nested tables anew -- empty. A table
     *  not built yet is drawn in the current language when it is. The
     *  time cells write their month in the language too.  */
    for(let $table of $container.querySelectorAll(".yui-tabulator-table, .yui-tabulator-table-nested")) {
        let tabulator = $table.tabulator;
        if(tabulator && tabulator.initialized && $table.template) {
            yui_tabulator_relocalize(tabulator, t, table_column_titles($table.template));
            reformat_time_cells(tabulator);
        }
    }
    return 0;
}



                    /***************************
                     *          FSM
                     ***************************/




/************************************************************
 *      Framework Method command
 ************************************************************/
function mt_command_parser(gobj, command, kw, src)
{
    switch(command) {
        case "get_picked_files":
            return cmd_get_picked_files(gobj, command, kw, src);
        default:
            log_error(`${gobj_short_name(gobj)}: command not found: ${command}`);
            return {
                result: -1,
                comment: `Command not found: ${command}`,
                schema: null,
                data: null
            };
    }
}

/************************************************************
 *  The files a person picked and the record cannot carry.
 *
 *  A `File` is a host object and a kw is plain json -- the machine trace
 *  serialises it -- so the picked files never travel in an event. The
 *  form KEEPS them and the HOST asks for them here, at save, and turns
 *  them into the `__files__` manifest that rides beside the record.
 *
 *  Answers `data: {col: File}`, empty when nothing was picked, which is
 *  the ordinary case and not an error.
 ************************************************************/
function cmd_get_picked_files(gobj, cmd, kw, src)
{
    const files = {};
    const $container = gobj_read_attr(gobj, "$container");
    const $form = $container? $container.querySelector('form'): null;

    if(!$form) {
        log_error(`${gobj_short_name(gobj)}: no form to read the picked files from`);
        return {
            result: -1,
            comment: "no form",
            schema: null,
            data: null
        };
    }

    $form.querySelectorAll('.yui-form-data-input').forEach(($input) => {
        if($input.dataset.form_tag !== "file") {
            return;
        }
        if($input.yui_file) {
            files[$input.dataset.treedb_name] = $input.yui_file;
        }
    });

    return {
        result: 0,
        comment: "",
        schema: null,
        data: files
    };
}


/*---------------------------------------------*
 *          Global methods table
 *---------------------------------------------*/
const gmt = {
    mt_create:          mt_create,
    mt_writing:         mt_writing,
    mt_start:           mt_start,
    mt_stop:            mt_stop,
    mt_destroy:         mt_destroy,
    mt_command_parser:  mt_command_parser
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
            ["EV_LOAD_RECORD",          ac_load_record,         null],
            ["EV_SAVE_RECORD",          ac_save_record,         null],
            ["EV_UNDO_RECORD",          ac_undo_record,         null],
            ["EV_CLEAR_RECORD",         ac_clear_record,        null],
            ["EV_ADD_TABLE_ROW",        ac_add_table_row,       null],
            ["EV_LOAD_TABLE_ROWS",      ac_load_table_rows,     null],
            ["EV_RECORD_CHANGED",       ac_record_changed,      null],
            ["EV_CELL_EDIT_OPENED",     ac_cell_edit_opened,    null],
            ["EV_CELL_EDIT_CANCELLED",  ac_cell_edit_cancelled, null],
            ["EV_COPY_RECORD",          ac_copy_record,         null],
            ["EV_PASTE_RECORD",         ac_paste_record,        null],
            ["EV_SET_FILE_PREVIEW",     ac_set_file_preview,    null],

            ["EV_WINDOW_MOVED",         null,                   null],
            ["EV_WINDOW_RESIZED",       null,                   null],
            ["EV_WINDOW_TO_CLOSE",      ac_window_to_close,     null],
            ["EV_REFRESH",              ac_refresh,             null],
            ["EV_SHOW",                 ac_show,                null],
            ["EV_HIDE",                 ac_hide,                null],
            ["EV_TIMEOUT",              ac_timeout,             null],
            ["EV_NAME_JSON_EDITORS",    ac_name_json_editors,   null],
            ["EV_LANGUAGE_CHANGED",     ac_language_changed,    null]
        ]]
    ];

    /*---------------------------------------------*
     *          Events
     *---------------------------------------------*/
    const event_types = [
        ["EV_LOAD_RECORD",          0],
        ["EV_SAVE_RECORD",          event_flag_t.EVF_OUTPUT_EVENT],
        ["EV_UNDO_RECORD",          0],
        ["EV_CLEAR_RECORD",         0],
        ["EV_ADD_TABLE_ROW",        0],
        ["EV_LOAD_TABLE_ROWS",      0],
        ["EV_RECORD_CHANGED",       0],
        ["EV_CELL_EDIT_OPENED",     0],
        ["EV_CELL_EDIT_CANCELLED",  0],
        ["EV_COPY_RECORD",          0],
        ["EV_PASTE_RECORD",         0],
        ["EV_SET_FILE_PREVIEW",     0],

        ["EV_WINDOW_MOVED",         0],
        ["EV_WINDOW_RESIZED",       0],
        ["EV_WINDOW_TO_CLOSE",      0],
        ["EV_REFRESH",              0],
        ["EV_SHOW",                 0],
        ["EV_HIDE",                 0],
        ["EV_TIMEOUT",              0],
        ["EV_NAME_JSON_EDITORS",    0],
        ["EV_LANGUAGE_CHANGED",     0]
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
function register_c_yui_form()
{
    /*  Idempotent: C_YUI_TREEDB_TOPIC_WITH_FORM auto-registers this
     *  gclass for its hosted edit dialog, so an app that also registers
     *  it explicitly (order-independent) must not trip
     *  "GClass ALREADY created".  */
    if(gclass_find_by_name(GCLASS_NAME, false)) {
        return 0;
    }
    return create_gclass(GCLASS_NAME);
}

export { register_c_yui_form, svg_error_text };

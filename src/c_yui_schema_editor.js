/***********************************************************************
 *          c_yui_schema_editor.js
 *
 *      C_YUI_SCHEMA_EDITOR — a treedb's schema edited AS A SCHEMA.
 *
 *      WHAT IT IS FOR.  Every schema a yuno holds lives in its
 *      `treedb_system_schema`, stored as data in three flat topics
 *      linked by fkeys: `treedbs` -> `topics` -> `cols`. Opened with
 *      the ordinary topic editor — which is how it was edited until
 *      now — adding one column to one topic means finding it in a
 *      table holding every column of every topic of every treedb the
 *      yuno has, composing the parent fkey by hand, and remembering to
 *      raise a `topic_version` that nothing asks about. The storage is
 *      right; it is not a screen.
 *
 *      So this view puts the schema back together and edits THAT:
 *      treedb -> topics -> columns, each in its declared `order`,
 *      with the storage composed underneath — the qualified id, the
 *      fkey, the order of a new sibling, the version that publishes
 *      the change.
 *
 *      AN EDIT IS A DRAFT. A write here moves no version and reaches no
 *      treedb: the host SAVES it (C_TREEDB's save-schema raises the
 *      topic_version of what changed and the schema_version, once) and
 *      APPLIES it (apply-schema + a restart of the owning yuno). If a
 *      write here raised both versions, an edit half made would already
 *      be the schema of the next start. The topic list marks what this
 *      session wrote and has not saved (EV_REFRESH forgets it: the view's own
 *      Refresh button sends it, and a host may after a save -- the
 *      agent console's does not) and what the host says is not saved
 *      (EV_DRAFTS, replaced whole each time it is sent).
 *
 *      WHAT ELSE IS HERE, and why each is here and not somewhere else:
 *
 *        - the flags of a column as checkboxes with what they do
 *          (schema_flags.js): `flag` is the field that decides the most
 *          and explains the least.
 *        - the schema DRAWN (schema_descs.js + C_YUI_TREEDB_SCHEMA).
 *          The diagram of a treedb opened here is otherwise the META
 *          schema — treedbs/topics/cols, the same three cards on every
 *          yuno — never the schema the operator came to look at.
 *        - what the treedb would refuse, before the restart that finds
 *          out (schema_validate.js). Applying a schema is restarting the
 *          yuno that owns it.
 *        - the schema as its C literal (schema_to_c.js), because an
 *          edit made here works and lives nowhere the next build knows
 *          about; and the way back in, as a reviewed plan
 *          (schema_import.js).
 *
 *      STATES, because each is a different screen and a different set
 *      of legal actions — an action arriving in the wrong one fails
 *      loudly and names its sender, which is the whole point of
 *      routing a click through the machine:
 *          ST_IDLE       no transport yet, or hidden
 *          ST_LOADING    the three `nodes` requests in flight
 *          ST_EMPTY      the yuno's system schema holds no treedb
 *          ST_TREEDBS    the treedbs of this yuno
 *          ST_TOPICS     the topics of one treedb
 *          ST_DIAGRAM    that treedb drawn
 *          ST_COLUMNS    the columns of one topic
 *          ST_SAVING     a write, or a plan of them, in flight
 *
 *      THE URL CARRIES THE POSITION (ROUTING.md): the tail this view
 *      owns is `<treedb>[/<topic>]` or `<treedb>/diagram`. It is
 *      applied from the host's EV_SHOW and mirrored back with
 *      EV_POSITION_CHANGED; this gclass navigates nothing itself.
 *
 *      TRANSPORT: the `gobj_remote_yuno` every backend-talking view of
 *      this library declares. It answers `nodes` / `create-node` /
 *      `update-node` / `delete-node` on the treedb service, and it may
 *      be a routing adapter two hops away (the agent console's
 *      C_AGENT_TREEDB_LINK) — this view cannot tell, and must not.
 *      A DROP of it (the host's EV_TRANSPORT_STATE, or a failure that
 *      arrives while the transport is out of session) ends the load or
 *      the write it cut, and the model is asked again when the session
 *      is back. Every request carries its round (`round` for a load,
 *      `write` for a write) in `__md_command__`, so an answer of what
 *      was cut is ignored instead of counted in the next one.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {
    SDATA,
    SDATA_END,
    data_type_t,
    event_flag_t,
    gclass_create,
    gclass_find_by_name,
    log_error,
    log_warning,
    gobj_read_attr,
    gobj_read_str_attr,
    gobj_read_bool_attr,
    gobj_read_pointer_attr,
    gobj_write_attr,
    gobj_name,
    gobj_short_name,
    gobj_parent,
    gobj_command,
    gobj_create_pure_child,
    gobj_start,
    gobj_stop,
    gobj_destroy,
    gobj_is_running,
    gobj_is_destroying,
    gobj_send_event,
    gobj_post_event,
    gobj_publish_event,
    gobj_subscribe_event,
    gobj_unsubscribe_event,
    gobj_current_state,
    gobj_change_state,
    createElement2,
    refresh_language,
    clean_name,
    msg_iev_get_stack,
    kw_get_str,
    kw_get_int,
    kw_get_dict,
    is_object,
    json_deep_copy,
    is_array,
    empty_string,
} from "@yuneta/gobj-js";
import {yui_tint} from "./bulma_tint.js";
import {host_draft_ids} from "./host_drafts.js";
import {sent_by_transport} from "./sent_by_transport.js";

import "./c_yui_schema_editor.css";
import "./yui_toolbar.css";     /*  `selected_state`, the export's chosen view  */

import {
    build_schema_model,
    find_treedb,
    find_topic,
    find_col,
    col_flags,
    col_hook,
    col_enum,
    is_empty_value,
    fkey_ref,
    parse_fkey_ref,
    next_order,
    moved_orders,
    topic_name_breaks_the_rule,
    col_name_breaks_the_rule,
} from "./schema_model.js";
import {validate_schema, validate_model, has_errors} from "./schema_validate.js";
import {topic_descs} from "./schema_descs.js";
import {schema_to_json, schema_to_c} from "./schema_to_c.js";
import {plan_import, plan_deletes} from "./schema_import.js";
import {grouped_flags, toggle_flag} from "./schema_flags.js";
import {write_command, write_options} from "./schema_write_options.js";
import {COL_TYPES} from "./schema_validate.js";

import {yui_shell_of, yui_shell_navigate, yui_shell_previous_route} from "./c_yui_shell.js";
import {
    yui_shell_show_modal,
    yui_shell_show_error,
    yui_shell_show_info,
    yui_shell_confirm_danger,
} from "./shell_modals.js";

import {t} from "i18next";
import {text_node} from "./yui_text.js";
import {css_string} from "./yui_selector.js";


/***************************************************************
 *              Constants
 ***************************************************************/
const GCLASS_NAME = "C_YUI_SCHEMA_EDITOR";

/*  The keys this editor hands to t() as DATA, where no scan of the
 *  source reads them: the severity of a finding, which the checks of
 *  schema_validate.js write (`add("error", ...)`) and the report
 *  translates. Published for a consumer's validate-locales, which asks
 *  the app's locales for every key of an exported `*_I18N_KEYS` array;
 *  i18n_key_functions.test.js holds it to the severities those checks
 *  write. The flags' words are schema_flags.js's, the plan's ops
 *  schema_import.js's.  */
export const C_YUI_SCHEMA_EDITOR_I18N_KEYS = ["error", "warning"];

/*  The three topics a schema is stored in. Named once: everything
 *  below addresses them by these constants and nothing composes the
 *  strings again.  */
const T_TREEDBS = "treedbs";
const T_TOPICS  = "topics";
const T_COLS    = "cols";

/*  The hook each level is reached through, which is what a new child's
 *  fkey has to name. Getting it wrong links the record to nothing
 *  while the write still succeeds.  */
const HOOK_TOPICS = "topics";
const HOOK_COLS   = "cols";

/*  The tail segment that opens the drawing instead of a topic. Reserved:
 *  a topic with this name is not reachable by its own name, the same
 *  bargain the treedb views already make with `schema` and `graph`.  */
const DIAGRAM_SEG = "diagram";

/*  Marker of OUR requests: the transport may be shared with other
 *  panels (the agent console publishes every answer to every one of
 *  them), and each filters on its own purpose.  */
const PURPOSE = "schema_editor";

/*  The dialogs that show what they were opened with and send nothing a
 *  screen declares: a move sent by the host leaves them up (see
 *  close_dialog_left_behind()).  */
const DIALOGS_THAT_READ_NOTHING = ["SCHEMA_EXPORT_DIALOG", "SCHEMA_REPORT_DIALOG"];

/*  The read of a topic's records before one of its columns is deleted
 *  (start_column_check()): pages of this many records, this many pages at
 *  most. A column with data behind it is a legal schema and a data
 *  decision: the records keep the values, and no reader shows them any
 *  more. The operator is told so, not stopped.  */
const COLUMN_CHECK_PAGE = 500;
const COLUMN_CHECK_PAGES = 10;


/***************************************************************
 *              Attrs
 ***************************************************************/
const attrs_table = [
SDATA(data_type_t.DTP_POINTER,  "subscriber",       0,  null,   "Subscriber of output events"),
SDATA(data_type_t.DTP_POINTER,  "gobj_remote_yuno", 0,  null,   "Transport: the treedb's service, or an adapter that reaches it"),
SDATA(data_type_t.DTP_STRING,   "treedb_name",      0,  "",     "Service name of the system-schema treedb (the one holding the schemas as data)"),
SDATA(data_type_t.DTP_BOOLEAN,  "readonly",         0,  false,  "This yuno is not the MASTER of the treedb's tranger, so it refuses every write: mount without the write affordances instead of turning each click into an error"),
SDATA(data_type_t.DTP_STRING,   "base_route",       0,  "",     "This view's route: the position under it is <treedb>[/<topic>] (host-supplied; ROUTING.md)"),
SDATA(data_type_t.DTP_POINTER,  "$container",       0,  null,   "Root HTMLElement"),
SDATA_END()
];

let PRIVATE_DATA = {
    /*  The read of a column's records before its delete is confirmed:
     *  {seq, topic, col, from, pages, scanned}, or null  */
    column_check:       null,
    column_check_seq:   0,

    /*  What the store answered, and what it means  */
    records:        null,   /*  {treedbs, topics, cols} as they arrived  */
    records_before: null,   /*  the records of the model shown, while a load replaces them  */
    model:          null,   /*  build_schema_model() of the above  */
    model_gen:      0,      /*  which LOAD the model is: a dialog is stamped with it  */
    pending:        0,      /*  `nodes` requests still in flight  */
    load_error:     "",
    load_round:     0,      /*  which load an answer belongs to: echoed as `round`  */
    load_keeps_written: false,  /*  the load in flight is not the host's: `written` survives it  */

    /*  Where the operator is. The url carries it; these mirror it.  */
    treedb_id:      "",
    topic_name:     "",
    diagram:        false,

    /*  What this session changed, which is what decides whether a
     *  version still has to move.  */
    baseline:       null,   /*  {topic id: topic_version} at load time  */
    written:        null,   /*  {topic id: true}  */
    host_drafts:    null,   /*  {treedb: [topic names]}, the host's last EV_DRAFTS  */
    host_ids:       null,   /*  host_drafts resolved on the model, {topic id: true}  */
    order_undo:     null,   /*  {topic id: [{id, order}]} before the first drag  */

    /*  Children and overlays  */
    diagram_gobj:   null,
    retired_diagrams: null, /*  drawings left, destroyed on the next turn  */
    dialog:         null,
    dialog_gen:     0,      /*  the model_gen the open dialog was built on  */
    dialog_kind:    "",     /*  the logical class of the open dialog  */
    dialog_content: null,   /*  the content of the open dialog (its name field is marked)  */

    /*  A write, or a plan of them, in flight  */
    save_queue:     null,
    save_return:    "",
    save_wrote:     false,
    write_tag:      0,      /*  which write an answer belongs to: echoed as `write`  */
    connected:      false,
    reload_on_open: false,  /*  a drop cut a load or a write: ask the model again  */
    dropped_round:  0,      /*  the load a drop ended: its failures are the drop, said once  */
    dropped_write:  0,      /*  the same for the write a drop ended  */
    reload_after_write: false,  /*  a write given up turned out DONE while another was in flight  */
    refresh_after_write: false, /*  EV_REFRESH heard while writes were in flight: run at their end  */
    reopen_form:    null,   /*  the form whose Save ran the owed reload: opened again once it lands  */

    /*  A position that arrived while a load or a write was in flight  */
    pending_seg:    null,

    /*  The import dialog's plan and the two nodes it draws into  */
    import_plan:    null,
    import_pane:    null,
    import_run:     null,

    /*  The export dialog while it is up: its content and its two texts  */
    export_view:    null,
};

let __gclass__ = null;

/*  The ids that tie an opener to what describes it (aria-describedby):
 *  the counts of a card, the id of a topic row whose name is not unique.  */
let __described_seq__ = 0;




                    /******************************
                     *      Framework Methods
                     ******************************/




/***************************************************************
 *          Framework Method: Create
 ***************************************************************/
function mt_create(gobj)
{
    let priv = gobj.priv;

    priv.baseline = {};
    priv.written = {};
    priv.host_drafts = {};  /*  what the host says is a draft, {treedb: [topics]} (EV_DRAFTS)  */
    priv.host_ids = {};     /*  the same, as {topic id: true} of the model  */
    priv.save_queue = [];
    priv.retired_diagrams = [];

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
    let shell = yui_shell_of(gobj);

    /*  What a WIDGET draws is reachable by no i18n attribute, and this
     *  view draws all of its rows itself: it re-renders on the shell's
     *  language event rather than listening to i18next directly.  */
    if(shell) {
        gobj_subscribe_event(shell, "EV_LANGUAGE_CHANGED", {}, gobj);
    }
    request_model(gobj);
}

/***************************************************************
 *          Framework Method: Stop
 ***************************************************************/
function mt_stop(gobj)
{
    let shell = yui_shell_of(gobj);

    if(shell) {
        gobj_unsubscribe_event(shell, "EV_LANGUAGE_CHANGED", {}, gobj);
    }
    close_dialog(gobj);
    destroy_diagram(gobj);
    destroy_retired_diagrams(gobj);
}

/***************************************************************
 *          Framework Method: Destroy
 ***************************************************************/
function mt_destroy(gobj)
{
    destroy_ui(gobj);
}




                    /***************************
                     *      Local Methods
                     ***************************/




/************************************************************
 *  A name the treedb refuses (the two name rules of
 *  schema_model.js), said at once: the error carries its key as
 *  a LITERAL (so a consumer's validate-locales sees it), and the
 *  name field is marked aria-invalid for a reader.
 ************************************************************/
function refuse_bad_name(gobj, $message)
{
    mark_name_field(gobj, true);
    yui_shell_show_error(yui_shell_of(gobj), $message, {t: t});
    return -1;
}

/************************************************************
 *  The name field says whether the LAST save refused its name:
 *  set by every refusal of the name (empty, a rule, a duplicate),
 *  cleared by a save that gets past them.
 ************************************************************/
function mark_name_field(gobj, invalid)
{
    let priv = gobj.priv;
    let $value = priv.dialog_content?
        priv.dialog_content.querySelector('[data-name="value"]') : null;
    if(!$value) {
        return;
    }
    if(invalid) {
        $value.setAttribute("aria-invalid", "true");
    } else {
        $value.removeAttribute("aria-invalid");
    }
}

/***************************************************************
 *  The frame: a toolbar that never changes place, a notice line
 *  for what the whole view has to say, and one body the screens
 *  take turns in. The screens are re-rendered, the frame is not.
 ***************************************************************/
function build_ui(gobj)
{
    let $container = createElement2(
        ["div", {class: `${GCLASS_NAME} SCHEMA_CARD view-card`,
                 style: "height:100%; display:flex; flex-direction:column; min-height:0;"}, [
            ["div", {class: "SCHEMA_TOOLBAR is-flex is-align-items-center",
                     style: "gap:.25rem; padding:.25rem;"}, []],
            ["div", {class: "SCHEMA_NOTICE p-4 yui-text-quiet is-hidden"}, []],
            ["div", {class: "SCHEMA_BODY", style: "flex:1 1 auto; min-height:0; overflow:auto;"}, []]
        ]]
    );

    gobj_write_attr(gobj, "$container", $container);
    refresh_language($container, t);
}

/***************************************************************
 *   Destroy UI
 ***************************************************************/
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

/***************************************************************
 *  Attributes, minus the ones that are not there.
 *
 *  createElement2() sets every key it is given with
 *  setAttribute(), so a key whose value is `undefined` renders
 *  the STRING "undefined" — and `disabled="undefined"` is a
 *  disabled button, `checked="undefined"` a checked box. Every
 *  conditional attribute in this file goes through here.
 ***************************************************************/
function el_attrs(attrs)
{
    for(let key of Object.keys(attrs)) {
        if(attrs[key] === undefined) {
            delete attrs[key];
        }
    }
    return attrs;
}

/***************************************************************
 *  The body stops answering while a write is in flight. For the
 *  keyboard too: `pointer-events` stops the mouse alone, and the
 *  shell's focus trap puts the focus back on the row control that
 *  had it, where Enter or Delete sent an action ST_SAVING does
 *  not declare. `inert` takes the whole body out of reach.
 ***************************************************************/
function set_busy(gobj, busy)
{
    let $body = $of(gobj, ".SCHEMA_BODY");

    if($body) {
        $body.classList.toggle("SCHEMA_BUSY", !!busy);
        $body.toggleAttribute("inert", !!busy);
    }
}

/***************************************************************
 *  Shorthands for the three panes of the frame.
 ***************************************************************/
function $of(gobj, selector)
{
    let $container = gobj_read_attr(gobj, "$container");

    return $container ? $container.querySelector(selector) : null;
}

function clear($el)
{
    if(!$el) {
        return;
    }
    while($el.firstChild) {
        $el.removeChild($el.firstChild);
    }
}

/***************************************************************
 *  Is the store writable from here? A read-only mount is a
 *  property of the STORE (this yuno does not master the tranger),
 *  and it wins over every button.
 ***************************************************************/
function is_readonly(gobj)
{
    return gobj_read_bool_attr(gobj, "readonly");
}

/***************************************************************
 *  A write this view refuses to attempt. Called from the actions
 *  themselves and not from the code that draws the buttons: a
 *  hidden button is not a refused action, and an event arriving
 *  anyway — from a keyboard, from a stale screen — must be
 *  answered.
 ***************************************************************/
function refuse_if_readonly(gobj, event)
{
    if(!is_readonly(gobj)) {
        return false;
    }
    log_warning(`${gobj_short_name(gobj)}: ${event} refused, the treedb is read-only`);
    yui_shell_show_error(yui_shell_of(gobj), "the treedb is read-only", {t: t});
    return true;
}

/***************************************************************
 *  A decision taken on a model a load has since REPLACED: the Save
 *  of a form, a confirmation, an import. Each carries the
 *  `model_gen` it was built on (a number, not the model: a kw is
 *  dumped by the machine trace).
 *
 *  Refused, and said. A column form sends every field it shows, so
 *  its Save after a reload wrote the OLD record over the newer one;
 *  a form whose column the reload removed answered "names no column"
 *  for ever. end_load()
 *  closes such a dialog when the load lands; this is the same rule
 *  for whatever arrives anyway -- a stale screen, a confirmation
 *  that was up, a keyboard.
 *
 *  A kw with no stamp is not a dialog's and is not asked.
 ***************************************************************/
function built_on_a_replaced_model(gobj, event, kw)
{
    let priv = gobj.priv;

    if(!kw || kw.model_gen === undefined || kw.model_gen === priv.model_gen) {
        return false;
    }
    log_warning(`${gobj_short_name(gobj)}: ${event} refused, it was decided on ` +
        `the schemas a reload replaced`);
    yui_shell_show_error(yui_shell_of(gobj),
        "the schemas were read again: open the dialog again", {t: t});
    return true;
}

/***************************************************************
 *  The reload a load refused IN session left owed (a routing
 *  adapter's deadline on a slow `nodes`, ac_mt_command_answer()):
 *  the model shown is kept, and it may be older than the store.
 *  The session is up, so no reconnect will ask for it again -- it
 *  was owed for as long as the session lasted, and a form opened
 *  on that model wrote every field of it over the newer record.
 *
 *  So the operator's NEXT action asks it. An edit -- a form, a
 *  write, a confirmation, what reads the model whole (check,
 *  export) -- is refused and said: it would be computed on what
 *  the store may no longer hold, and the load that lands closes a
 *  dialog built on the old model anyway (end_load()). A move is
 *  not refused (reload_after_move()): it goes, and reads there --
 *  the editor's own moves and the host's alike (ac_show(): a url,
 *  the browser's Back).
 *
 *  Paid by ANY load that lands, whoever asked it
 *  (ac_mt_command_answer()): the store has just been read whole.
 *
 *  Not on a timer, and not at once: a load refused on a deadline
 *  asked again at once is refused the same way, and one asked on a
 *  clock is polling. Out of session nothing is asked; the reconnect
 *  does it (ac_transport_state()). The reload keeps this session's
 *  draft chips: the host did not ask for it.
 ***************************************************************/
function owes_reload(gobj)
{
    let state = gobj_current_state(gobj);

    return gobj.priv.reload_on_open && transport_in_session(gobj) &&
        state !== "ST_LOADING" && state !== "ST_SAVING";
}

function reload_first(gobj, event, reopen)
{
    let priv = gobj.priv;

    if(!owes_reload(gobj)) {
        return false;
    }
    priv.reload_on_open = false;

    /*  The Save of a FORM: what the operator typed is not thrown away
     *  with the model it was typed on. The load that lands closes the
     *  form (end_load()) and opens it again on the schemas it read,
     *  with the fields the operator CHANGED put back on top -- only
     *  those: a field left as it was shows what the store holds now,
     *  so the next Save does not write the old value over a newer
     *  one. Closed alone, the form took what was typed with it.  */
    if(reopen && priv.dialog) {
        priv.reopen_form = Object.assign(json_deep_copy(reopen), {
            dialog:    priv.dialog,
            treedb_id: priv.treedb_id
        });
        log_warning(`${gobj_short_name(gobj)}: ${event} refused, the schemas shown ` +
            `may be out of date: they are read again first, and the form opens again ` +
            `on them with its changes`);
        yui_shell_show_error(yui_shell_of(gobj),
            "the schemas shown may be out of date: they are read again, and the form opens again on them with your changes",
            {t: t});
        request_model(gobj, true);
        return true;
    }

    log_warning(`${gobj_short_name(gobj)}: ${event} refused, the schemas shown ` +
        `may be out of date: they are read again first`);
    yui_shell_show_error(yui_shell_of(gobj),
        "the schemas shown may be out of date: they are read again, try again when they are in",
        {t: t});
    request_model(gobj, true);
    return true;
}

/***************************************************************
 *  The form reload_first() took down, opened again on the model
 *  the load just made, with the operator's changes on top.
 *
 *  Only where it can mean the same thing: on the treedb it was
 *  opened on, on the screen whose Save it has, and on a record
 *  that is still there. Otherwise it is not opened, and that is
 *  said -- a form opened on another treedb, or on nothing, would
 *  save somewhere the operator never meant.
 ***************************************************************/
function reopen_form(gobj, r)
{
    let priv = gobj.priv;
    let state = gobj_current_state(gobj);
    let treedb = current_treedb(gobj);
    let topic = null;
    let col = null;
    let fits = false;

    if(treedb && r.treedb_id === priv.treedb_id) {
        if(r.form === "column" && state === "ST_COLUMNS") {
            topic = find_topic(priv.model, priv.treedb_id, r.topic);
            col = (topic && !r.creating) ?
                find_col(priv.model, priv.treedb_id, r.topic, r.col) : null;
            fits = !!topic && (r.creating || !!col);
        } else if(r.form === "topic" && state === "ST_TOPICS") {
            topic = r.creating ? null : find_topic(priv.model, priv.treedb_id, r.topic);
            fits = r.creating || !!topic;
        }
    }
    if(!fits) {
        log_warning(`${gobj_short_name(gobj)}: the ${r.form} form was not opened again: ` +
            `what it edited is not on the schemas the reload read ` +
            `(${r.treedb_id} ${r.topic}${r.col ? "." + r.col : ""}, now ${state})`);
        yui_shell_show_error(yui_shell_of(gobj),
            "the schemas were read again and what the form was editing is not there any more",
            {t: t});
        return -1;
    }
    if(r.form === "column") {
        open_column_form(gobj, topic, col, null, r.changed);
    } else {
        open_topic_form(gobj, treedb, topic, r.changed);
    }
    return 0;
}

function reload_after_move(gobj)
{
    if(!owes_reload(gobj)) {
        return 0;
    }
    gobj.priv.reload_on_open = false;
    return request_model(gobj, true);
}




                    /***************************
                     *      The model
                     ***************************/




/***************************************************************
 *  One request per meta-topic. Three round trips and the whole
 *  schema set of the yuno is here: everything below — the
 *  drawing, the validation, the export — is computed from these
 *  and asks the backend nothing more.
 *
 *  THE LOADING SCREEN IS DRAWN, not assumed. ST_LOADING declares
 *  none of the actions of a screen, so the screen it replaces goes
 *  and the toolbar stops answering: left up, a click on a card, on
 *  Back or on the drawing answered "Event NOT DEFINED in state
 *  ST_LOADING" and was lost. A dialog
 *  left open is answered in ST_LOADING instead (ac_wait_for_the_load),
 *  and a load that LANDS closes it (end_load()): it was built on the
 *  model the load replaced, and its Save sends every field it shows.
 *  An import plan is forgotten for the same reason, and at the same
 *  moment: when the load LANDS and the model it was computed on goes
 *  (ac_mt_command_answer()). A load that cannot leave, or that fails,
 *  replaces nothing, and the plan stays with the dialog showing it.
 *
 *  `keep_written`: a load nobody ASKED for -- the reconnect, a write
 *  that turned out done, the reload a refused load owed -- keeps what
 *  this session wrote. Only EV_REFRESH forgets it: the view's own
 *  Refresh button, or a host that sends it (after a Save, say; the
 *  agent console does not).
 *
 *  A load that cannot leave WHOLE did not happen (out of session it
 *  is not even asked): the records the model was built on are put
 *  back (emptied, the next write patched them into a model with no
 *  treedb), the round is spent so a request that did leave is
 *  stale, and the session back asks again. A load that left and
 *  FAILED keeps them the same way (`records_before`,
 *  ac_mt_command_answer()).
 ***************************************************************/
function request_model(gobj, keep_written)
{
    let priv = gobj.priv;
    let remote = gobj_read_pointer_attr(gobj, "gobj_remote_yuno");

    if(!remote) {
        return -1;      /*  not mounted on a transport yet: mt_start retries via EV_TRANSPORT_STATE  */
    }

    /*  A load asked while one is in flight (the host's EV_REFRESH is
     *  heard in ST_LOADING) keeps the records the model SHOWN was built
     *  on: `priv.records` is the half the first load got by then, and
     *  put back after a failure it was a model with no treedb.  */
    let previous = (gobj_current_state(gobj) === "ST_LOADING")?
        priv.records_before : priv.records;
    priv.records_before = previous;
    priv.records = {treedbs: [], topics: [], cols: []};
    priv.load_error = "";
    priv.pending = 0;
    priv.load_round++;
    priv.load_keeps_written = !!keep_written;
    gobj_change_state(gobj, "ST_LOADING");
    set_busy(gobj, false);
    render(gobj);

    /*  Out of session nothing is asked: each request would come back
     *  refused and logged as an ERROR, for a drop that is not one.  */
    let left = 0;
    if(transport_in_session(gobj)) {
        for(let topic_name of [T_TREEDBS, T_TOPICS, T_COLS]) {
            if(remote_command(gobj, "nodes", {
                topic_name: topic_name,
                options:    {list_dict: true}
            }, {round: priv.load_round}) === 0) {
                left++;
            }
        }
    }
    if(left < 3) {
        priv.records = previous;
        priv.records_before = null;
        priv.load_round++;
        priv.reload_on_open = true;
        priv.load_error = "cannot reach the treedb";   /*  a key: the notice translates it  */
        if(priv.model) {
            yui_shell_show_error(yui_shell_of(gobj), "cannot reach the treedb", {t: t});
        }
        end_load(gobj);
        return -1;
    }
    priv.pending = left;
    return 0;
}

/***************************************************************
 *  Every request this view makes goes through here, so the
 *  service name, the purpose marker and the echo of what was
 *  asked are written ONCE.
 *
 *  `__md_command__` travels out and comes back: it is how an
 *  answer says which topic it is about, since the command is
 *  `nodes` for all three.
 ***************************************************************/
function remote_command(gobj, command, kw, tag)
{
    let remote = gobj_read_pointer_attr(gobj, "gobj_remote_yuno");
    let treedb_name = gobj_read_str_attr(gobj, "treedb_name");

    if(!remote) {
        log_error(`${gobj_short_name(gobj)}: no transport for '${command}'`);
        return -1;
    }

    let full_kw = Object.assign({
        service:     treedb_name,
        treedb_name: treedb_name
    }, kw || {});

    /*  What has to come BACK with the answer.
     *
     *  Its keys repeat the ones the command already carries, on purpose:
     *  the transport may be a direct C_IEVENT_CLI, which echoes the whole
     *  request as the command_stack frame, or a routing adapter, which
     *  echoes `__md_command__` AS that frame (c_agent_treedb_link.js).
     *  Same names in both places is what makes the answer readable
     *  whichever one is under this view — and `record_id` is here and
     *  NOT at the top level because a parameter the treedb does not know
     *  has no business travelling. It is echoed at all because an answer
     *  does not always name its record: a delete answers the node deleted,
     *  but a REFUSED write answers none, and the view still has to know
     *  which record it was.  */
    full_kw.__md_command__ = Object.assign({
        purpose:    PURPOSE,
        topic_name: (kw && kw.topic_name) || "",
        record_id:  (kw && kw.record_id) || ""
    }, tag || {});
    delete full_kw.record_id;

    let ret = gobj_command(remote, command, full_kw, gobj);
    if(ret) {
        log_error(ret);
        return -1;
    }
    return 0;
}

/***************************************************************
 *  The three answers are in: build the schema.
 *
 *  IT DOES NOT TOUCH THE BASELINE, and that is the whole point.
 *  This runs again on the patch after EVERY write, so a baseline
 *  taken here was re-taken as the version the write had just
 *  raised -- and "written, and its version has not moved" then
 *  read TRUE for a topic whose version had just moved.
 *
 *  The banner that says so offers a Raise button, which wrote
 *  another version, which was measured against itself again: the
 *  banner came back, every time, and could not be dismissed. One
 *  operator pressed it thirty-three times on one column delete.
 *  It is why schema versions climbed by tens with the schema
 *  unchanged.
 *
 *  See start_measuring(): the baseline belongs to the LOAD, the
 *  same reason `order_undo` was moved out of here before it.
 ***************************************************************/
function build_model(gobj)
{
    let priv = gobj.priv;

    priv.model = build_schema_model(priv.records);
}

/***************************************************************
 *  From here on, "did this session change it?" has an answer.
 *
 *  Called ONLY when records arrive from the store: that is what a
 *  measurement of "changed since" can be measured against.
 *
 *  `written` is forgotten only by an EV_REFRESH (the view's own
 *  Refresh button, or a host that sends one). Since 7.23.196 a write moves no
 *  version, so `written` is the draft chip of what this session
 *  wrote and no longer half of a version measurement: a reload of
 *  the reconnect, or of a write that turned out done, forgot the
 *  chips of writes the host had not been told about.
 ***************************************************************/
function start_measuring(gobj)
{
    let priv = gobj.priv;

    priv.baseline = {};
    if(!priv.load_keeps_written) {
        priv.written = {};
    }
    priv.host_ids = {};

    if(!priv.model) {
        return;
    }
    for(let treedb of priv.model.treedbs) {
        for(let topic of treedb.topics) {
            priv.baseline[topic.id] = topic.topic_version;
        }
    }
    /*  A draft is a draft after a reload too: what the host said last
     *  is resolved against the new model (host_drafts.js), apart from
     *  what this session writes, until the host says otherwise.  */
    priv.host_ids = host_draft_ids(priv.model, priv.host_drafts);
}

/***************************************************************
 *  "This topic holds an edit that is not saved."
 *
 *  An edit is a DRAFT: it moves no version and reaches no treedb
 *  until the host saves it (C_TREEDB's save-schema, which raises the
 *  versions of what changed). Two sources say a topic is one, and
 *  they are kept APART because they are forgotten differently:
 *    - `written`: what THIS session wrote. Only EV_REFRESH forgets
 *      it -- the view's own Refresh button sends it (in the agent
 *      console that is the only sender), and a host may after a
 *      Save; the reconnect's reload, the one owed after a write, a
 *      refused load's and a late write's keep it (start_measuring(),
 *      request_model());
 *    - `host_ids`: what the host said last (EV_DRAFTS), replaced WHOLE
 *      by the next EV_DRAFTS. Folded into `written`, a topic the host
 *      named once stayed a draft after the Save that published it.
 *
 *  ONE predicate, because it is asked in three places -- the topic
 *  list draws a chip with it, the column view a banner, the export
 *  a warning -- and copies of a rule are how they drift.
 ***************************************************************/
function topic_is_draft(priv, topic)
{
    if(!topic || !priv) {
        return false;
    }
    if(priv.written && priv.written[topic.id]) {
        return true;
    }
    return (priv.host_ids && priv.host_ids[topic.id])? true: false;
}

/***************************************************************
 *  Say what the whole store would be refused for.
 *
 *  Not for this view — it has a button for that — but for
 *  WHOEVER APPLIES. Applying a schema is restarting the yuno that
 *  owns it, and the restart is driven from a tab above this one
 *  that has no way to know what was edited. So the count travels
 *  up on every settle, and the confirmation up there can say what
 *  it is about to restart onto.
 ***************************************************************/
function publish_check(gobj)
{
    let priv = gobj.priv;

    if(!priv.model) {
        return;
    }
    let findings = validate_model(priv.model, {
        written_topics: Object.keys(priv.written),
        baseline:       priv.baseline
    });
    gobj_publish_event(gobj, "EV_SCHEMA_CHECKED", {
        treedb_name: gobj_read_str_attr(gobj, "treedb_name"),
        errors:      findings.filter(f => f.severity === "error").length,
        warnings:    findings.filter(f => f.severity === "warning").length,
        /*  Plain JSON, and capped: the kw of an event is dumped by the
         *  machine trace, and a schema with two hundred findings would
         *  put all of them in it.  */
        first:       findings.slice(0, 5).map((f) => {
            return {severity: f.severity, code: f.code, topic: f.topic,
                    col: f.col, detail: f.detail};
        })
    });
}

/***************************************************************
 *  What the store has to be asked again for. A write answers
 *  with the record it wrote, so the model is patched in place
 *  rather than reloaded: reloading three topics after every
 *  keystroke of an edit is three round trips per column.
 ***************************************************************/
function patch_record(gobj, topic_name, record)
{
    let priv = gobj.priv;

    if(!priv.records || !record || typeof record.id !== "string") {
        return;
    }
    let list = priv.records[topic_name];
    if(!Array.isArray(list)) {
        return;
    }
    let at = -1;
    for(let i = 0; i < list.length; i++) {
        if(list[i] && list[i].id === record.id) {
            at = i;
            break;
        }
    }
    if(at >= 0) {
        list[at] = Object.assign({}, list[at], record);
    } else {
        list.push(record);
    }
    build_model(gobj);
}

function forget_record(gobj, topic_name, id)
{
    let priv = gobj.priv;

    if(!priv.records || !Array.isArray(priv.records[topic_name])) {
        return;
    }
    priv.records[topic_name] = priv.records[topic_name].filter((r) => {
        return !r || r.id !== id;
    });
    build_model(gobj);
}

/***************************************************************
 *  Where the operator is, resolved against the model that is
 *  actually loaded. A deep link to a treedb or a topic that is
 *  no longer there lands one level up instead of on an empty
 *  screen.
 ***************************************************************/
function current_treedb(gobj)
{
    let priv = gobj.priv;

    return priv.model ? find_treedb(priv.model, priv.treedb_id) : null;
}

function current_topic(gobj)
{
    let priv = gobj.priv;

    return priv.model ? find_topic(priv.model, priv.treedb_id, priv.topic_name) : null;
}




                    /***************************
                     *      The screens
                     ***************************/




/***************************************************************
 *  One line for what the whole view has to say: loading, empty,
 *  or the reason nothing loaded. Carries its i18n key, so it
 *  follows a language change like any other text.
 *
 *  `detail` is a NAME (a treedb, a topic) shown as it is, unless
 *  `detail_is_key` says it is a key: a name is not text to
 *  translate, and a topic called `nodes` is not "Nodos".
 ***************************************************************/
function show_notice(gobj, key, detail, detail_is_key)
{
    let $notice = $of(gobj, ".SCHEMA_NOTICE");

    if(!$notice) {
        return;
    }
    clear($notice);
    if(!key) {
        $notice.classList.add("is-hidden");
        return;
    }
    $notice.classList.remove("is-hidden");
    $notice.appendChild(createElement2(
        ["span", {class: "SCHEMA_NOTICE_TEXT", i18n: key}, t(key)]
    ));
    /*  A detail that is a KEY (the load error: ours, or the backend's
     *  words, which translate to themselves when no locale has them)
     *  changes language with the rest. One that repeats the title
     *  says nothing.  */
    if(detail && detail !== key) {
        let attrs = {class: "SCHEMA_NOTICE_DETAIL yui-text-quiet ml-2"};
        if(detail_is_key) {
            attrs.i18n = `${detail}`;
        }
        $notice.appendChild(createElement2(
            ["span", attrs, text_node(detail_is_key ? t(`${detail}`) : `${detail}`)]
        ));
    }
}

/***************************************************************
 *  A button of the toolbar. Every one carries an icon and a
 *  label; the label hides on a phone because this toolbar holds
 *  more than two buttons at its widest.
 ***************************************************************/
function toolbar_button(logical, icon, key, event, disabled)
{
    return ["button", el_attrs({class: `${logical} button`,
                       type: "button",
                       disabled: disabled ? "disabled" : undefined,
                       title: t(key), "aria-label": t(key),
                       "data-i18n-title": key, "data-i18n-aria-label": key}), [
        ["span", {class: "icon"}, [["i", {class: icon}]]],
        ["span", {class: "is-hidden-mobile", i18n: key}, t(key)]
    ], {
        click: (evt) => {
            evt.stopPropagation();
            gobj_send_event(evt.currentTarget.__gobj__, event, {}, evt.currentTarget.__gobj__);
        }
    }];
}

/***************************************************************
 *  The toolbar: where you are on the left, what you can do on
 *  the right. Rebuilt with the screen, because both halves
 *  depend on it.
 ***************************************************************/
function render_toolbar(gobj)
{
    let priv = gobj.priv;
    let $toolbar = $of(gobj, ".SCHEMA_TOOLBAR");

    if(!$toolbar) {
        return;
    }
    clear($toolbar);

    let state = gobj_current_state(gobj);
    let readonly = is_readonly(gobj);
    let has_model = !!priv.model;
    /*  The position can outlive its screen (a load that failed keeps the
     *  url's; ST_EMPTY has a treedb in the url and none in the model),
     *  and a button there sends what only a treedb screen declares.  */
    let on_a_treedb = state !== "ST_IDLE" && state !== "ST_EMPTY";
    /*  ...and the screen can outlive the treedb or the topic it is ON: a
     *  reload that no longer has them keeps the position (it says so,
     *  and Back is the way out). Asked of the MODEL, not of the state:
     *  gated on the state, Diagram, Check, Export, Import and New topic
     *  stayed up there and each logged "with no treedb open".  */
    let treedb_here = on_a_treedb && !!current_treedb(gobj);
    let topic_here = treedb_here && !!current_topic(gobj);
    /*  Nothing is legal while the model is in the air: every action is
     *  computed against it.  */
    let in_flight = state === "ST_SAVING" || state === "ST_LOADING";

    /*----------------------------------------------*
     *  Left: back, then the position as a trail.
     *----------------------------------------------*/
    let $left = [];
    if(priv.treedb_id && on_a_treedb) {
        $left.push(["button", {class: "SCHEMA_BACK button",
                               type: "button",
                               title: t("back"), "aria-label": t("back"),
                               "data-i18n-title": "back", "data-i18n-aria-label": "back"}, [
            ["span", {class: "icon"}, [["i", {class: "yi-arrow-left"}]]]
        ], {
            click: (evt) => {
                evt.stopPropagation();
                gobj_send_event(gobj, "EV_BACK", {}, gobj);
            }
        }]);
    }

    let $trail = [
        ["span", {class: "SCHEMA_CRUMB_ROOT", i18n: "schemas"}, t("schemas")]
    ];
    if(priv.treedb_id) {
        $trail.push(["span", {class: "SCHEMA_CRUMB_SEP"}, "/"]);
        $trail.push(["span", {class: "SCHEMA_CRUMB_TREEDB"}, text_node(priv.treedb_id)]);
    }
    if(priv.topic_name) {
        $trail.push(["span", {class: "SCHEMA_CRUMB_SEP"}, "/"]);
        $trail.push(["span", {class: "SCHEMA_CRUMB_TOPIC"}, text_node(priv.topic_name)]);
    }
    if(priv.diagram) {
        $trail.push(["span", {class: "SCHEMA_CRUMB_SEP"}, "/"]);
        $trail.push(["span", {class: "SCHEMA_CRUMB_DIAGRAM", i18n: "diagram"}, t("diagram")]);
    }
    $left.push(["nav", {class: "SCHEMA_CRUMBS is-size-7 yui-text-quiet ml-1"}, $trail]);

    /*----------------------------------------------*
     *  Right: what is legal HERE. A button that is not
     *  legal is left out; a button that is legal and
     *  refused says why when it is pressed.
     *----------------------------------------------*/
    let $right = [];
    if(priv.treedb_id && has_model && treedb_here) {
        /*  The compass, like every other door to a SCHEMA: the
         *  `hexagon-nodes` it wore is the graph of the DATA.  */
        $right.push(toolbar_button("SCHEMA_DIAGRAM_BTN", "yi-compass-drafting",
            priv.diagram ? "topics" : "diagram", "EV_TOGGLE_DIAGRAM", false));
        $right.push(toolbar_button("SCHEMA_VALIDATE_BTN", "yi-check",
            "check", "EV_VALIDATE", false));
        $right.push(toolbar_button("SCHEMA_EXPORT_BTN", "yi-file-code",
            "export", "EV_EXPORT", false));
        if(!readonly) {
            $right.push(toolbar_button("SCHEMA_IMPORT_BTN", "yi-upload",
                "import", "EV_IMPORT", false));
        }
    }
    if(priv.topic_name && !readonly && !priv.diagram && topic_here) {
        /*  Only while there IS somewhere to go back to: a drag is a write,
         *  and this is the way back from one. */
        if(undo_order_writes(gobj, current_topic(gobj)).length > 0) {
            $right.push(toolbar_button("SCHEMA_UNDO_ORDER_BTN", "yi-arrow-rotate-left",
                "undo the order", "EV_UNDO_ORDER", false));
        }
        $right.push(toolbar_button("SCHEMA_ADD_COL_BTN", "yi-plus",
            "new column", "EV_ADD_COLUMN", false));
    }
    if(priv.treedb_id && !priv.topic_name && !readonly && !priv.diagram && treedb_here) {
        $right.push(toolbar_button("SCHEMA_ADD_TOPIC_BTN", "yi-plus",
            "new topic", "EV_ADD_TOPIC", false));
    }
    $right.push(toolbar_button("SCHEMA_REFRESH_BTN", "yi-arrows-rotate",
        "refresh", "EV_REFRESH", state === "ST_LOADING"));

    let $bar = createElement2(
        ["div", {class: "SCHEMA_TOOLBAR_INNER is-flex is-align-items-center",
                 style: "gap:.25rem; width:100%;"}, [
            ["div", {class: "SCHEMA_TOOLBAR_START is-flex is-align-items-center",
                     style: "gap:.25rem; min-width:0;"}, $left],
            ["div", {class: "SCHEMA_TOOLBAR_END is-flex is-align-items-center",
                     style: "gap:.25rem; margin-left:auto;"}, $right]
        ]]
    );

    /*  The click handlers above reach the gobj through the button they
     *  are on: a kw may not carry one (the machine trace dumps it), and
     *  a closure per button would keep this gclass alive after it is
     *  destroyed.  */
    for(let $button of $bar.querySelectorAll("button")) {
        $button.__gobj__ = gobj;
        if(in_flight) {
            $button.disabled = true;
        }
    }
    $toolbar.appendChild($bar);
    refresh_language($toolbar, t);
}

/***************************************************************
 *  Draw whatever the current state says. One place decides which
 *  screen is on, so a state change and a re-render cannot
 *  disagree.
 ***************************************************************/
function render(gobj)
{
    let priv = gobj.priv;
    let state = gobj_current_state(gobj);
    let $body = $of(gobj, ".SCHEMA_BODY");

    if(!$body) {
        return;
    }
    render_toolbar(gobj);

    /*  A screen with nothing to draw takes the drawing down too: left
     *  alive, it was only re-shown on the way back -- into a body that
     *  no longer held it.  */
    if(state === "ST_LOADING") {
        show_notice(gobj, "loading the schemas");
        destroy_diagram(gobj);
        clear($body);
        return;
    }
    if(state === "ST_IDLE") {
        show_notice(gobj, priv.load_error ? "cannot load the schemas" : "not connected",
            /* i18n: data */ priv.load_error, true);
        destroy_diagram(gobj);
        clear($body);
        return;
    }
    if(state === "ST_EMPTY") {
        show_notice(gobj, "this yuno stores no schema");
        destroy_diagram(gobj);
        clear($body);
        return;
    }
    if(state === "ST_SAVING") {
        return;     /*  the screen under it stays; end_writes redraws it  */
    }

    show_notice(gobj, "");
    if(state === "ST_DIAGRAM") {
        render_diagram(gobj);
        return;
    }
    destroy_diagram(gobj);
    clear($body);
    if(state === "ST_COLUMNS") {
        render_columns(gobj, $body);
        return;
    }
    if(state === "ST_TOPICS") {
        render_topics(gobj, $body);
        return;
    }
    render_treedbs(gobj, $body);
}

/***************************************************************
 *  A card that opens something, with its own logical name. The
 *  cards grid is the shell's, so a schema card and a nav card
 *  look alike on purpose.
 *
 *  `title` is the card's name: `{i18n: key}`, or `{text: data}` for
 *  a name no locale holds (a treedb's id). The card is a control --
 *  a role=button that Enter and Space press -- and a control is
 *  NAMED: a title and an aria-label, with their keys when the name
 *  is one, and its tags (the counts) as its description, which an
 *  aria-label alone would hide from a reader. Up to 7.26.41 it had
 *  neither, and the orphans card was handed its name translated,
 *  in the language it was drawn in for good.
 ***************************************************************/
function open_card(gobj, logical, title, icon, tags, event, kw)
{
    let $tags = tags.map((tag) => {
        /*
         *  `is-light` ALONE IS NOT A NEUTRAL CHIP, IT IS AN UNREADABLE ONE.
         *
         *  'light' is one of Bulma's colours, so `is-light` is both the
         *  colour and the modifier -- and `.tag.is-light.is-light` matches
         *  an element carrying the class ONCE (a compound selector may
         *  match the same class twice). That rule sets the text to
         *  var(--bulma-light-light-invert-l), WHICH BULMA NEVER DEFINES:
         *  used four times in its stylesheet, declared zero. The colour
         *  declaration is then invalid, the background still resolves, and
         *  what is left is a pill with no readable label.
         *
         *  A bare `.tag` is the neutral chip: it takes --bulma-background-l
         *  and --bulma-text-l, so it follows the theme and stays legible in
         *  both. `is-light` goes on only NEXT TO a real colour, where the
         *  variable it needs does exist.
         */
        return ["span", {class: `${logical}_TAG tag ${tag.style || ""}`.trimEnd()},
            tag.i18n
                ? [["span", {i18n: tag.i18n}, t(tag.i18n)],
                   ["span", {class: "ml-1"}, text_node(tag.text)]]
                : `${tag.text}`];
    });

    let tags_id = `yui-schema-described-${++__described_seq__}`;
    let card_attrs = {class: `${logical} yui-nav-card card`, role: "button", tabindex: "0",
                      "aria-describedby": tags_id};
    let $name;
    if(title.i18n) {
        Object.assign(card_attrs, name_attrs(title.i18n, {}));
        $name = ["span", {class: `${logical}_NAME has-text-weight-semibold`, i18n: title.i18n},
                 t(title.i18n)];
    } else {
        card_attrs.title = String(title.text);
        card_attrs["aria-label"] = String(title.text);
        $name = ["span", {class: `${logical}_NAME has-text-weight-semibold`},
                 text_node(title.text)];
    }

    return ["div", card_attrs, [
        ["div", {class: `${logical}_BODY card-content p-3`}, [
            ["p", {class: `${logical}_TITLE is-flex is-align-items-center`,
                   style: "gap:.4rem;"}, [
                ["span", {class: "icon"}, [["i", {class: icon, "aria-hidden": "true"}]]],
                $name
            ]],
            ["div", {class: `${logical}_TAGS tags mt-2`, id: tags_id, style: "gap:.25rem;"}, $tags]
        ]]
    ], {
        click: (evt) => {
            evt.stopPropagation();
            gobj_send_event(gobj, event, kw, gobj);
        },
        keydown: (evt) => {
            if(evt.key !== "Enter" && evt.key !== " ") {
                return;
            }
            evt.preventDefault();
            gobj_send_event(gobj, event, kw, gobj);
        }
    }];
}

/***************************************************************
 *  ST_TREEDBS — the treedbs this yuno keeps a schema for.
 *
 *  The badge that matters is the version pair: `schema_version`
 *  above `c_schema_version` is the shape of an operator edit AND
 *  the shape of a plain re-projection, so it is shown and not
 *  interpreted — `diff-schema`, in the tab above this view, is
 *  what tells the two apart.
 ***************************************************************/
function render_treedbs(gobj, $body)
{
    let priv = gobj.priv;
    let $cards = [];

    for(let treedb of priv.model.treedbs) {
        const from_c = treedb.c_schema_version !== undefined &&
            String(treedb.c_schema_version) !== String(treedb.schema_version);
        const tags = [
            {i18n: "topics", text: treedb.topics.length},
            {i18n: "version", text: treedb.schema_version === undefined
                ? "?" : treedb.schema_version},
            ...(from_c
                ? [{i18n: "from c", text: treedb.c_schema_version, style: "is-warning is-light"}]
                : [])
        ];
        $cards.push(open_card(gobj, "SCHEMA_TREEDB_CARD", {text: treedb.id}, "yi-database",
            tags, "EV_SELECT_TREEDB", {treedb: treedb.id}));
    }

    if(priv.model.orphan_topics.length > 0 || priv.model.orphan_cols.length > 0) {
        /*  A leftover of a deletion belongs to no treedb and would be
         *  invisible in a screen that only draws the tree. Saying it
         *  here is the only place it can be said.  */
        $cards.push(open_card(gobj, "SCHEMA_ORPHAN_CARD", {i18n: "orphans"}, "yi-triangle-exclamation",
            [{i18n: "topics", text: priv.model.orphan_topics.length},
             {i18n: "columns", text: priv.model.orphan_cols.length}],
            "EV_SHOW_ORPHANS", {}));
    }

    let $grid = createElement2(
        ["div", {class: "SCHEMA_TREEDBS yui-nav-cards p-3"}, $cards]
    );
    $body.appendChild($grid);
    refresh_language($grid, t);
}

/***************************************************************
 *  ST_TOPICS — the topics of one treedb, in schema order.
 *
 *  A row per topic rather than a card: the operator is comparing
 *  versions and column counts down a column, which a grid of
 *  cards makes them read across.
 ***************************************************************/
function render_topics(gobj, $body)
{
    let priv = gobj.priv;
    let treedb = current_treedb(gobj);

    if(!treedb) {
        show_notice(gobj, "that treedb is not here any more", /* i18n: data */ priv.treedb_id);
        return;
    }

    let readonly = is_readonly(gobj);
    let twice = repeated_names(treedb.topics);
    let $rows = [];
    for(let topic of treedb.topics) {
        let pending = topic_is_draft(priv, topic);
        /*  Two topics of one name: the id is what tells them apart, and
         *  it is what the url has to carry — addressing by name would
         *  open the first one whichever row was clicked.  */
        let ambiguous = !!twice[topic.name];
        let address = ambiguous ? topic.id : topic.name;

        let $actions = [];
        if(!readonly) {
            $actions.push(row_icon(gobj, "SCHEMA_TOPIC_EDIT", "yi-pen", "edit topic",
                "EV_EDIT_TOPIC", {topic: address}));
            $actions.push(row_icon(gobj, "SCHEMA_TOPIC_DELETE", "yi-trash", "delete topic",
                "EV_DELETE_TOPIC", {topic: address}));
        }

        /*  The row stays a ROW: a `<tr role=button>` -- what it was up to
         *  7.26.41 -- is a button to a reader, with no cells, and it had
         *  no name. The opener is a real button in the name cell, named
         *  by the topic: a key presses it with no handler of ours, and a
         *  reader reads the rest of the row as cells of a table. Two
         *  topics of one name are told apart by the id under the name,
         *  which describes the opener. The pointer opens the topic from
         *  anywhere in the row, as before.  */
        let open_attrs = {class: "SCHEMA_TOPIC_OPEN has-text-weight-semibold", type: "button",
                          title: topic.name, "aria-label": topic.name};
        let id_attrs = {class: "SCHEMA_TOPIC_ID is-size-7 yui-text-quiet"};
        if(ambiguous) {
            id_attrs.id = `yui-schema-described-${++__described_seq__}`;
            open_attrs["aria-describedby"] = id_attrs.id;
        }

        $rows.push(["tr", {class: "SCHEMA_TOPIC_ROW"}, [
            ["td", {class: "SCHEMA_TOPIC_NAME"}, [
                ["button", open_attrs, text_node(topic.name), {
                    click: (evt) => {
                        evt.stopPropagation();
                        gobj_send_event(gobj, "EV_SELECT_TOPIC", {topic: address}, gobj);
                    }
                }],
                topic.system_topic
                    ? ["span", {class: "SCHEMA_TOPIC_SYSTEM tag ml-2",
                                i18n: "system"}, t("system")]
                    : ["span", {}, ""],
                /*  The schema's mark of the topic the tree hangs from: the
                 *  same gold star the treedb graph's legend wears.  */
                topic.main_topic
                    ? ["span", {class: "SCHEMA_TOPIC_MAIN ml-2",
                                style: "color:#d4a017;",
                                title: t("main topic"), "data-i18n-title": "main topic"}, "★"]
                    : ["span", {}, ""],
                topic.history
                    ? ["span", {class: "SCHEMA_TOPIC_HISTORY tag ml-2",
                                i18n: "history topic"}, t("history topic")]
                    : ["span", {}, ""],
                ambiguous
                    ? ["div", id_attrs, [["code", {}, text_node(topic.id)]]]
                    : ["span", {}, ""]
            ]],
            ["td", {class: "SCHEMA_TOPIC_PKEY"}, [["code", {}, text_node(topic.pkey || "id")]]],
            ["td", {class: "SCHEMA_TOPIC_COLS has-text-right"}, text_node(topic.cols.length)],
            ["td", {class: "SCHEMA_TOPIC_VERSION"}, [
                ["span", {class: `tag ${pending ? "is-warning" : "is-info"} is-light`},
                    text_node(topic.topic_version === undefined ? "?" : topic.topic_version)]
            ]],
            ["td", {class: "SCHEMA_TOPIC_ACTIONS has-text-right"}, $actions]
        ], {
            /*  The pointer's way in. The keyboard's is the opener: the
             *  row's own keydown also took an Enter meant for a row
             *  action, which then opened the topic instead.  */
            click: (evt) => {
                if(evt.target.closest(".SCHEMA_TOPIC_ACTIONS")) {
                    return;     /*  a row action, not the row  */
                }
                gobj_send_event(gobj, "EV_SELECT_TOPIC", {topic: address}, gobj);
            }
        }]);
    }

    let $table = createElement2(
        ["div", {class: "SCHEMA_TOPICS p-3", style: "overflow-x:auto;"}, [
            ["table", {class: "SCHEMA_TOPICS_TABLE table is-fullwidth is-narrow is-hoverable"}, [
                ["thead", {}, [
                    ["tr", {}, [
                        ["th", {i18n: "topic"}, t("topic")],
                        ["th", {i18n: "pkey"}, t("pkey")],
                        ["th", {class: "has-text-right", i18n: "columns"}, t("columns")],
                        ["th", {i18n: "version"}, t("version")],
                        ["th", {}, ""]
                    ]]
                ]],
                ["tbody", {}, $rows]
            ]]
        ]]
    );
    $body.appendChild($table);
    refresh_language($table, t);
}

/***************************************************************
 *  A small icon button inside a row. Icon only, with the label
 *  in `title`/`aria-label`: a row is the one place where the
 *  labels do not fit at 360px.
 ***************************************************************/
function row_icon(gobj, logical, icon, key, event, kw)
{
    return ["button", {class: `${logical} button is-ghost`,
                       type: "button",
                       title: t(key), "aria-label": t(key),
                       "data-i18n-title": key, "data-i18n-aria-label": key}, [
        ["span", {class: "icon"}, [["i", {class: icon}]]]
    ], {
        click: (evt) => {
            evt.stopPropagation();
            gobj_send_event(gobj, event, kw, gobj);
        }
    }];
}

/***************************************************************
 *  Which names appear more than once.
 *
 *  A store can hold TWO GENERATIONS of the same schema: the
 *  projector never deletes, so a treedb re-keyed by a newer SDK
 *  keeps its old rowid-keyed rows next to the qualified ones, and
 *  both are children of the same treedb with the same name. Drawn
 *  as two identical rows that behave differently, that reads as a
 *  bug in the editor; drawn with what tells them apart, it reads
 *  as what it is.
 ***************************************************************/
function repeated_names(list)
{
    let seen = {};
    let twice = {};

    for(let entry of list) {
        if(seen[entry.name]) {
            twice[entry.name] = true;
        }
        seen[entry.name] = true;
    }
    return twice;
}

/***************************************************************
 *  ST_COLUMNS — the columns of one topic, in schema order.
 *
 *  The order is a FIELD (`order`), so the rows are draggable and
 *  a drop writes the rows whose place actually changed — a drag
 *  in a forty-column topic is two or three writes, not forty.
 *
 *  What each row shows is what a schema is read for: the name,
 *  what it holds, and what it links to. The rest of a column
 *  definition is one click away, in the form.
 ***************************************************************/
function render_columns(gobj, $body)
{
    let priv = gobj.priv;
    let topic = current_topic(gobj);

    if(!topic) {
        show_notice(gobj, "that topic is not here any more", /* i18n: data */ priv.topic_name);
        return;
    }

    let readonly = is_readonly(gobj);
    let $wrap = createElement2(["div", {class: "SCHEMA_COLUMNS p-3"}, []]);

    /*----------------------------------------------*
     *  The version banner: the one thing that makes
     *  an edit succeed and change nothing.
     *----------------------------------------------*/
    let $banner = draft_banner(gobj, topic);
    if($banner) {
        $wrap.appendChild($banner);
    }

    let twice = repeated_names(topic.cols);
    let $rows = [];
    for(let i = 0; i < topic.cols.length; i++) {
        $rows.push(column_row(gobj, topic, topic.cols[i], i, readonly, twice));
    }

    let $table = createElement2(
        ["div", {class: "SCHEMA_COLUMNS_WRAP", style: "overflow-x:auto;"}, [
            ["table", {class: "SCHEMA_COLUMNS_TABLE table is-fullwidth is-narrow is-hoverable"}, [
                ["thead", {}, [
                    ["tr", {}, [
                        ["th", {class: "SCHEMA_COL_HANDLE_TH"}, ""],
                        ["th", {i18n: "column"}, t("column")],
                        ["th", {i18n: "header"}, t("header")],
                        ["th", {i18n: "type"}, t("type")],
                        ["th", {i18n: "flags"}, t("flags")],
                        ["th", {i18n: "link"}, t("link")],
                        ["th", {}, ""]
                    ]]
                ]],
                ["tbody", {class: "SCHEMA_COLUMNS_BODY"}, $rows]
            ]]
        ]]
    );
    $wrap.appendChild($table);

    if(topic.cols.length === 0) {
        $wrap.appendChild(createElement2(
            ["p", {class: "SCHEMA_COLUMNS_EMPTY yui-text-quiet p-3",
                   i18n: "this topic has no column"}, t("this topic has no column")]
        ));
    }

    $body.appendChild($wrap);
    refresh_language($wrap, t);
}

/***************************************************************
 *  "This topic has changes that are not saved."
 *
 *  A draft, not an error: the edit is in __system__ and moves no
 *  version, so the treedb does not see it until the host saves it
 *  (and applies it). The banner says so and offers nothing -- the
 *  save is the host's, one level up, because it publishes the whole
 *  treedb and not one topic.
 ***************************************************************/
function draft_banner(gobj, topic)
{
    let priv = gobj.priv;

    if(!topic_is_draft(priv, topic)) {
        return null;
    }
    if(is_readonly(gobj)) {
        return null;
    }

    return createElement2(
        ["div", {class: "SCHEMA_DRAFT_BANNER notification is-warning is-light p-3 mb-3 " +
                        "is-flex is-align-items-center", style: "gap:.5rem;"}, [
            ["span", {class: "icon"}, [["i", {class: "yi-triangle-exclamation"}]]],
            ["span", {class: "SCHEMA_DRAFT_TEXT is-size-7",
                      i18n: "unsaved schema changes: save to publish them"},
                t("unsaved schema changes: save to publish them")]
        ]]
    );
}

/***************************************************************
 *  One column, as a row. The drag events carry INDEXES in the
 *  dataset and the drop turns them into an event: the kw of a
 *  Yuneta event is plain JSON, so a DOM node never travels in
 *  one.
 ***************************************************************/
function column_row(gobj, topic, col, index, readonly, twice)
{
    let record = col.record || {};
    /*  Same two generations as the topics above: when a name is not
     *  unique the id is what addresses the row.  */
    let ambiguous = !!(twice && twice[col.name]);
    let address = ambiguous ? col.id : col.name;
    let flags = col_flags(record);
    let hook = col_hook(record);
    let is_pkey = (col.name === (topic.pkey || "id"));

    let $flags = flags.map((flag) => {
        /*  The colour carries the meaning, and `is-light` softens it. With
         *  no colour there is nothing to soften: a bare tag is the neutral
         *  one, and `is-light` on its own would erase the label -- see
         *  open_card(). It is why 'writable', 'image', 'wild' and every
         *  other unstyled flag rendered as an empty pill.  */
        return ["span", {class: `SCHEMA_COL_FLAG tag ${yui_tint(flag_style(flag))}`.trimEnd()},
            text_node(flag)];
    });

    /*  An unset `blob` column comes back as `{}`, which is an object and
     *  is not a hook: read as one, every column in the topic draws an
     *  arrow pointing at nothing.  */
    let link = "";
    if(hook && !is_empty_value(hook)) {
        link = "→ " + Object.keys(hook).join(", ");
    } else if(flags.indexOf("fkey") >= 0) {
        link = "↖";
    }

    let $actions = [];
    if(!readonly) {
        $actions.push(row_icon(gobj, "SCHEMA_COL_EDIT", "yi-pen", "edit column",
            "EV_EDIT_COLUMN", {col: address}));
        $actions.push(row_icon(gobj, "SCHEMA_COL_DUPLICATE", "yi-copy", "duplicate column",
            "EV_DUPLICATE_COLUMN", {col: address}));
        $actions.push(row_icon(gobj, "SCHEMA_COL_DELETE", "yi-trash", "delete column",
            "EV_DELETE_COLUMN", {col: address}));
    }

    let $row = createElement2(
        ["tr", {class: "SCHEMA_COL_ROW", "data-index": `${index}`,
                draggable: readonly ? "false" : "true"}, [
            ["td", {class: "SCHEMA_COL_HANDLE"},
                readonly ? [] : [["span", {class: "icon yui-text-quiet"},
                    [["i", {class: "yi-grip-vertical"}]]]]],
            ["td", {class: "SCHEMA_COL_NAME"}, [
                ["code", {}, text_node(col.name)],
                ambiguous
                    ? ["span", {class: "SCHEMA_COL_ID is-size-7 yui-text-quiet ml-2"},
                        [["code", {}, text_node(col.id)]]]
                    : ["span", {}, ""],
                is_pkey
                    ? ["span", {class: "SCHEMA_COL_PKEY tag is-info is-light ml-2",
                                i18n: "pkey"}, t("pkey")]
                    : ["span", {}, ""]
            ]],
            ["td", {class: "SCHEMA_COL_HEADER"}, text_node(record.header || "")],
            ["td", {class: "SCHEMA_COL_TYPE"}, [["code", {}, text_node(record.type || "")]]],
            ["td", {class: "SCHEMA_COL_FLAGS"}, [
                ["div", {class: "tags", style: "gap:.2rem;"}, $flags]
            ]],
            ["td", {class: "SCHEMA_COL_LINK"}, text_node(link)],
            ["td", {class: "SCHEMA_COL_ACTIONS has-text-right"}, $actions]
        ]]
    );

    if(!readonly) {
        wire_row_drag(gobj, $row);
    }
    $row.addEventListener("dblclick", (evt) => {
        if(readonly || evt.target.closest(".SCHEMA_COL_ACTIONS")) {
            return;
        }
        gobj_send_event(gobj, "EV_EDIT_COLUMN", {col: address}, gobj);
    });
    return $row;
}

/***************************************************************
 *  Which flags are worth a colour: the ones that change what
 *  the record IS, rather than how it is drawn.
 ***************************************************************/
function flag_style(flag)
{
    if(flag === "hook" || flag === "fkey") {
        return "is-link";
    }
    if(flag === "required" || flag === "notnull") {
        return "is-danger";
    }
    if(flag === "persistent") {
        return "is-success";
    }
    return "";
}

/***************************************************************
 *  Dragging a row to a new place. The DOM events are the
 *  browser's — an operating system as far as this app is
 *  concerned — so their only job is to turn a drop into
 *  EV_MOVE_COLUMN, which is where the work happens.
 ***************************************************************/
function wire_row_drag(gobj, $row)
{
    $row.addEventListener("dragstart", (evt) => {
        evt.dataTransfer.effectAllowed = "move";
        evt.dataTransfer.setData("text/plain", $row.dataset.index);
        $row.classList.add("SCHEMA_COL_DRAGGING");
    });
    $row.addEventListener("dragend", () => {
        $row.classList.remove("SCHEMA_COL_DRAGGING");
        let $body = $row.parentNode;
        if($body) {
            for(let $other of $body.querySelectorAll(".SCHEMA_COL_DROP_BEFORE, .SCHEMA_COL_DROP_AFTER")) {
                $other.classList.remove("SCHEMA_COL_DROP_BEFORE", "SCHEMA_COL_DROP_AFTER");
            }
        }
    });
    $row.addEventListener("dragover", (evt) => {
        evt.preventDefault();
        evt.dataTransfer.dropEffect = "move";
        let rect = $row.getBoundingClientRect();
        let before = (evt.clientY - rect.top) < (rect.height / 2);
        $row.classList.toggle("SCHEMA_COL_DROP_BEFORE", before);
        $row.classList.toggle("SCHEMA_COL_DROP_AFTER", !before);
    });
    $row.addEventListener("dragleave", () => {
        $row.classList.remove("SCHEMA_COL_DROP_BEFORE", "SCHEMA_COL_DROP_AFTER");
    });
    $row.addEventListener("drop", (evt) => {
        evt.preventDefault();
        evt.stopPropagation();
        let from = parseInt(evt.dataTransfer.getData("text/plain"), 10);
        let to = parseInt($row.dataset.index, 10);
        let rect = $row.getBoundingClientRect();
        if((evt.clientY - rect.top) >= (rect.height / 2)) {
            to = to + 1;
        }
        $row.classList.remove("SCHEMA_COL_DROP_BEFORE", "SCHEMA_COL_DROP_AFTER");
        if(!isFinite(from) || !isFinite(to)) {
            log_error(`${gobj_short_name(gobj)}: drop with no row index`);
            return;
        }
        gobj_send_event(gobj, "EV_MOVE_COLUMN", {from: from, to: to}, gobj);
    });
}

/***************************************************************
 *  ST_DIAGRAM — the treedb drawn from the records being edited.
 *
 *  Built lazily and shown, never created hidden: G6 measures its
 *  canvas the first time it is painted and would size it to a
 *  zero rect.
 ***************************************************************/
function render_diagram(gobj)
{
    let priv = gobj.priv;
    let $body = $of(gobj, ".SCHEMA_BODY");
    let treedb = current_treedb(gobj);

    if(!$body) {
        return;
    }
    /*  Said on an EMPTY body, as the topics and the columns say it:
     *  render() clears the body for every screen but this one, and the
     *  screen before stayed up under the notice, clickable.  */
    if(!treedb) {
        destroy_diagram(gobj);
        clear($body);
        show_notice(gobj, "that treedb is not here any more", /* i18n: data */ priv.treedb_id);
        return;
    }
    if(!gclass_find_by_name("C_YUI_TREEDB_SCHEMA")) {
        log_error(`${gobj_short_name(gobj)}: C_YUI_TREEDB_SCHEMA not registered by the app`);
        clear($body);
        show_notice(gobj, "the schema drawing is not available");
        return;
    }

    let descs = topic_descs(treedb);
    if(priv.diagram_gobj) {
        gobj_write_attr(priv.diagram_gobj, "descs", descs);
        gobj_send_event(priv.diagram_gobj, "EV_SHOW", {}, gobj);
        return;
    }

    clear($body);
    let $pane = createElement2(
        ["div", {class: "SCHEMA_DIAGRAM", style: "height:100%; min-height:0; overflow:hidden;"}, []]
    );
    $body.appendChild($pane);

    let diagram = gobj_create_pure_child(
        "diagram_" + clean_name(gobj_name(gobj)),
        "C_YUI_TREEDB_SCHEMA",
        {
            subscriber: gobj,
            descs:      descs,
            /*  No `node_route`: this diagram lives inside the editor and
             *  a node click is answered HERE, not by a hash the shell
             *  would have to own — which is what `with_node_click` asks
             *  for, and why EV_NODE_CLICK is declared in this FSM.  */
            node_route:      "",
            with_node_click: true,
            system:     true
        },
        gobj
    );
    if(!diagram) {
        log_error(`${gobj_short_name(gobj)}: cannot create the schema drawing`);
        return;
    }
    priv.diagram_gobj = diagram;
    let $d = gobj_read_attr(diagram, "$container");
    if($d) {
        $pane.appendChild($d);
    }
    gobj_start(diagram);
    gobj_send_event(diagram, "EV_SHOW", {}, gobj);
}

/***************************************************************
 *  The drawing leaves the screen at once and is destroyed on the
 *  next turn (EV_DESTROY_DIAGRAMS). It can be leaving because of
 *  its own node click, which it publishes from inside G6's dispatch
 *  of that click: stopped there, the gobj went from under its own
 *  publication and the G6 graph from under its own event.
 *  It is not heard from the moment it leaves: what it published in
 *  that turn reached the editor as the current drawing's.
 ***************************************************************/
function destroy_diagram(gobj)
{
    let priv = gobj.priv;

    if(!priv.diagram_gobj) {
        return;
    }
    let diagram = priv.diagram_gobj;
    priv.diagram_gobj = null;

    let $d = gobj_read_attr(diagram, "$container");
    if($d && $d.parentNode) {
        $d.parentNode.removeChild($d);
    }
    gobj_unsubscribe_event(diagram, null, {}, gobj);
    priv.retired_diagrams.push(diagram);
    if(priv.retired_diagrams.length === 1) {
        gobj_post_event(gobj, "EV_DESTROY_DIAGRAMS", {}, gobj);
    }
}

function destroy_retired_diagrams(gobj)
{
    let priv = gobj.priv;

    for(let diagram of priv.retired_diagrams.splice(0)) {
        if(gobj_is_running(diagram)) {
            gobj_stop(diagram);
        }
        gobj_destroy(diagram);
    }
}




                    /***************************
                     *      The forms
                     ***************************/




/***************************************************************
 *  One overlay at a time, closed from one place: a dialog left
 *  behind by a re-render is a screen the operator can still type
 *  into and nothing will read.
 ***************************************************************/
function close_dialog(gobj)
{
    let priv = gobj.priv;

    if(!priv.dialog) {
        return;
    }
    let dialog = priv.dialog;
    priv.dialog = null;
    priv.dialog_kind = "";
    priv.dialog_content = null;
    priv.export_view = null;
    try {
        dialog.close();
    } catch(e) {
        log_warning(`${gobj_short_name(gobj)}: closing a dialog threw: ${e}`);
    }
}

function open_dialog(gobj, $content, title, logical, title_prefix)
{
    let priv = gobj.priv;

    close_dialog(gobj);
    priv.dialog_gen = priv.model_gen;
    priv.dialog_kind = logical;
    priv.dialog_content = $content;
    priv.dialog = yui_shell_show_modal(yui_shell_of(gobj), $content, {
        dialog:        true,
        title:         title,
        title_prefix:  title_prefix || "",
        logical_class: logical,
        t:             t,
        on_close:      () => {
            priv.dialog = null;
            priv.dialog_kind = "";
            priv.dialog_content = null;
            priv.export_view = null;
        }
    });
    refresh_language($content, t);
}

/***************************************************************
 *  A labelled field. The label carries its key and the input
 *  carries its name, so reading the form back is one query and
 *  a language change does not have to know the form exists.
 ***************************************************************/
/***************************************************************
 *  Put a NAME on the control of a field, from the label's key.
 *
 *  It DESCENDS: `select_input()` hands back Bulma's wrapper
 *  (`<div class="select"><select>`), so a check on the outer tag
 *  named the div -- which names nothing -- and every select of
 *  the two forms stayed anonymous while the inputs beside them
 *  were fixed. Measured on a deployed schema: `SELECT[type]` with
 *  no `aria-label` while `INPUT[header]` had one.
 *
 *  The first control found is the one named: a field has one, and
 *  where it has two (the hook's topic and column) they are named
 *  where they are built, because "hook" would not tell them apart.
 ***************************************************************/
function named($spec, label)
{
    name_control($spec, label);
    return $spec;
}

function name_control($spec, label)
{
    if(!is_array($spec) || !is_object($spec[1])) {
        return false;
    }
    if(["input", "select", "textarea"].includes($spec[0])) {
        if(!$spec[1]["aria-label"]) {
            $spec[1]["aria-label"] = t(label);
            $spec[1]["data-i18n-aria-label"] = label;
        }
        if(!$spec[1].title) {
            $spec[1].title = t(label);
            $spec[1]["data-i18n-title"] = label;
        }
        return true;
    }
    for(let child of ($spec[2] || [])) {
        if(name_control(child, label)) {
            return true;
        }
    }
    return false;
}

/***************************************************************
 *  The four attributes that NAME a control -- a title and an
 *  aria-label, each with the key a language change re-translates
 *  it by. A visible label is not a name (CLAUDE.md).
 ***************************************************************/
function name_attrs(key, attrs)
{
    return Object.assign({
        title: t(key), "data-i18n-title": key,
        "aria-label": t(key), "data-i18n-aria-label": key
    }, attrs);
}

function field(logical, name, label, $control, help)
{
    /*  The label is a SIBLING of the control -- Bulma's `field` shape --
     *  so it names it for the eye and for nothing else: no `for`, no
     *  wrapping, and a reader announces the box as unlabelled. The name
     *  is put on the control itself, from the label's own key, so the
     *  two cannot drift and a language change reaches both.  */
    name_control($control, label);
    return ["div", {class: `${logical} field mb-3`}, [
        ["label", {class: "label", i18n: label}, t(label)],
        ["div", {class: "control"}, [$control]],
        help
            ? ["p", {class: "help", i18n: help}, t(help)]
            : ["span", {}, ""]
    ]];
}

function text_input(name, value, placeholder, disabled)
{
    return ["input", el_attrs({class: "input", type: "text",
                      "data-name": name,
                      value: value === undefined || value === null ? "" : `${value}`,
                      placeholder: placeholder || "",
                      disabled: disabled ? "disabled" : undefined})];
}

function number_input(name, value)
{
    return ["input", {class: "input", type: "number",
                      "data-name": name,
                      value: (value === undefined || value === null || value === "")
                          ? "" : `${value}`}];
}

function select_input(name, value, options)
{
    let $options = options.map((option) => {
        return ["option", el_attrs({value: `${option}`,
                           selected: `${option}` === `${value}` ? "selected" : undefined}),
            text_node(`${option}`)];    // names from the schema: data
    });

    return ["div", {class: "select is-fullwidth"}, [
        ["select", {"data-name": name}, $options]
    ]];
}

function textarea_input(name, value, rows, placeholder)
{
    return ["textarea", {class: "textarea", "data-name": name,
                         rows: `${rows || 3}`,
                         placeholder: placeholder || ""},
        text_node(value === undefined || value === null ? "" : `${value}`)];
}

/***************************************************************
 *  Read a form back: every control carries its own name, so
 *  this walks the dialog once and never knows which form it is.
 ***************************************************************/
function read_form($root)
{
    let out = {};

    for(let $control of $root.querySelectorAll("[data-name]")) {
        let name = $control.dataset.name;
        if($control.type === "checkbox") {
            out[name] = $control.checked;
            continue;
        }
        out[name] = $control.value;
    }
    return out;
}

/***************************************************************
 *  A column form as its Save sends it: the fields and the flags.
 ***************************************************************/
function column_form_state($form)
{
    let values = read_form($form);
    values.flag = read_flags($form);
    return values;
}

/***************************************************************
 *  The fields the operator CHANGED: those whose value is not the
 *  one the form was opened with.
 ***************************************************************/
function form_changes(initial, values)
{
    let changed = {};

    for(let name of Object.keys(values)) {
        if(JSON.stringify(values[name]) !== JSON.stringify(initial[name])) {
            changed[name] = values[name];
        }
    }
    return changed;
}

/***************************************************************
 *  Put changes back into a form just built (reopen_form()). The
 *  flags are drawn again for the type the changes leave, holding
 *  the flags they name, so none of them is hidden by the type.
 ***************************************************************/
function apply_form_changes(gobj, $form, changes)
{
    for(let name of Object.keys(changes)) {
        if(name === "flag") {
            continue;
        }
        let $control = $form.querySelector(`[data-name="${css_string(name)}"]`);
        if(!$control) {
            log_warning(`${gobj_short_name(gobj)}: a change of '${name}' has no field ` +
                `in the form opened again: not put back`);
            continue;
        }
        if($control.type === "checkbox") {
            $control.checked = !!changes[name];
        } else {
            $control.value = changes[name];
        }
    }

    let $type = $form.querySelector('[data-name="type"]');
    if($type && $form.querySelector(".SCHEMA_FLAGS")) {
        let flags = Array.isArray(changes.flag) ? changes.flag : read_flags($form);
        redraw_flags(gobj, $form, $type.value, flags);
    }
}

/***************************************************************
 *  Draw the flags of a column form again, for `type`, with
 *  `current` checked.
 ***************************************************************/
function redraw_flags(gobj, $form, type, current)
{
    let $holder = $form.querySelector(".SCHEMA_FLAGS");
    let $new = createElement2(flags_field(gobj, type, current));
    $holder.parentNode.replaceChild($new, $holder);
    refresh_language($new, t);
}

/***************************************************************
 *  The flags of a column, as checkboxes that say what they do.
 *
 *  Grouped the way they act, greyed when they are meaningless on
 *  the chosen type, and never filtered: a flag already set on a
 *  column of another type has to stay visible or the next save
 *  drops it silently. Turning one on may turn another off —
 *  `hook` and `fkey` are the two ends of one link — and
 *  toggle_flag() is what knows that.
 ***************************************************************/
function flags_field(gobj, type, current)
{
    let $groups = [];

    for(let group of grouped_flags(type, current)) {
        let $boxes = group.flags.map((flag) => {
            return ["label", el_attrs({class: "SCHEMA_FLAG checkbox " +
                                     (flag.meaningful ? "" : "SCHEMA_FLAG_DIM yui-text-quiet-light"),
                              title: flag.desc ? t(flag.desc) : "",
                              "data-i18n-title": flag.desc || undefined}), [
                ["input", el_attrs({type: "checkbox", class: "SCHEMA_FLAG_BOX",
                           "data-flag": flag.name,
                           checked: flag.on ? "checked" : undefined})],
                ["span", {class: "SCHEMA_FLAG_NAME ml-1"}, text_node(flag.name)]
            ]];
        });

        $groups.push(["div", {class: "SCHEMA_FLAG_GROUP mb-2"}, [
            ["p", {class: "SCHEMA_FLAG_GROUP_NAME has-text-weight-semibold yui-text-quiet",
                   i18n: group.group}, t(group.group)],
            ["div", {class: "SCHEMA_FLAG_LIST"}, $boxes]
        ]]);
    }

    return ["div", {class: "SCHEMA_FLAGS"}, $groups];
}

/***************************************************************
 *  The flags a dialog currently holds, in the order they were
 *  drawn.
 ***************************************************************/
function read_flags($root)
{
    let flags = [];

    for(let $box of $root.querySelectorAll(".SCHEMA_FLAG_BOX")) {
        if($box.checked) {
            flags.push($box.dataset.flag);
        }
    }
    return flags;
}

/***************************************************************
 *  The column form, for a new column and for an existing one.
 *
 *  A NAME IS NOT EDITABLE HERE, and the form says why: the store
 *  keys a column by its qualified id — treedb, topic and name —
 *  so renaming one is creating another and deleting this one.
 *  Offering a field that silently does something else is worse
 *  than not offering it.
 ***************************************************************/
function open_column_form(gobj, topic, col, prefill, changes)
{
    let priv = gobj.priv;
    /*  A DUPLICATE is a creation whose fields start filled: the name must
     *  be typed (the store keys a column by its whole path) and everything
     *  else is the column it was copied from.  */
    let record = prefill || (col && col.record) || {};
    let creating = !col;
    let type = record.type || "string";
    let hook = col_hook(record);
    if(is_empty_value(hook)) {
        hook = {};
    }
    let hook_topic = Object.keys(hook)[0] || "";
    let hook_col = hook_topic ? hook[hook_topic] : "";
    let treedb = current_treedb(gobj);
    let sibling_topics = treedb ? treedb.topics.map(x => x.name) : [];
    let model_gen = priv.model_gen;

    let $form = createElement2(
        ["div", {class: "SCHEMA_COL_FORM box"}, [
            field("SCHEMA_COL_FORM_NAME", "value", "column",
                text_input("value", creating ? (prefill ? prefill.__name__ || "" : "") : col.name,
                    t("column name"), !creating),
                creating ? "" : "a column is keyed by its whole path: renaming it is creating another one"),
            field("SCHEMA_COL_FORM_HEADER", "header", "header",
                text_input("header", record.header, "")),
            field("SCHEMA_COL_FORM_TYPE", "type", "type",
                select_input("type", type, COL_TYPES)),
            field("SCHEMA_COL_FORM_FILLSPACE", "fillspace", "fillspace",
                number_input("fillspace", record.fillspace)),
            ["div", {class: "SCHEMA_COL_FORM_FLAGS field mb-3"}, [
                ["label", {class: "label", i18n: "flags"}, t("flags")],
                flags_field(gobj, type, col_flags(record))
            ]],
            ["div", {class: "SCHEMA_COL_FORM_HOOK field mb-3"}, [
                ["label", {class: "label", i18n: "hook"}, t("hook")],
                /*  TWO controls in one field, so each says which half it
                 *  is: `hook` alone would name them both the same.  */
                ["div", {class: "is-flex", style: "gap:.4rem;"}, [
                    named(select_input("hook_topic", hook_topic,
                                       [""].concat(sibling_topics)), "hook topic"),
                    named(text_input("hook_col", hook_col,
                                     t("the fkey column of the child")), "hook column")
                ]],
                ["p", {class: "help", i18n: "a hook names the child topic and the column of the child that points back"},
                    t("a hook names the child topic and the column of the child that points back")]
            ]],
            field("SCHEMA_COL_FORM_ENUM", "enum", "enum",
                textarea_input("enum", col_enum(record).join("\n"), 3, t("one value per line")),
                "only read when the column is flagged enum"),
            field("SCHEMA_COL_FORM_DEFAULT", "default", "default",
                text_input("default", stringify_field(record.default), "")),
            field("SCHEMA_COL_FORM_PLACEHOLDER", "placeholder", "placeholder",
                text_input("placeholder", record.placeholder, "")),
            field("SCHEMA_COL_FORM_DESCRIPTION", "description", "description",
                text_input("description", record.description, "")),
            ["div", {class: "SCHEMA_COL_FORM_ACTIONS is-flex mt-4",
                     style: "gap:.5rem; justify-content:flex-end;"}, [
                ["button", name_attrs("cancel", {class: "SCHEMA_COL_FORM_CANCEL button", type: "button"}),
                    [["span", {i18n: "cancel"}, t("cancel")]]],
                ["button", name_attrs("save", {class: "SCHEMA_COL_FORM_SAVE button is-primary",
                                               type: "button"}),
                    [["span", {class: "icon"}, [["i", {class: "yi-floppy-disk"}]]],
                     ["span", {i18n: "save"}, t("save")]]]
            ]]
        ]]
    );

    /*  The type decides which flags are meaningful, so changing it
     *  redraws them — keeping whatever is checked, including a flag the
     *  new type does not use.  */
    let $type = $form.querySelector('[data-name="type"]');
    $type.addEventListener("change", () => {
        redraw_flags(gobj, $form, $type.value, read_flags($form));
    });

    /*  A flag that excludes another is answered here and not on save,
     *  so the form never shows a state the store would refuse.  */
    $form.addEventListener("change", (evt) => {
        let $box = evt.target.closest(".SCHEMA_FLAG_BOX");
        if(!$box) {
            return;
        }
        let wanted = toggle_flag(read_flags($form), $box.dataset.flag, $box.checked);
        for(let $other of $form.querySelectorAll(".SCHEMA_FLAG_BOX")) {
            $other.checked = wanted.indexOf($other.dataset.flag) >= 0;
        }
    });

    $form.querySelector(".SCHEMA_COL_FORM_CANCEL").addEventListener("click", (evt) => {
        evt.stopPropagation();
        close_dialog(gobj);
    });
    /*  What the form showed before the operator touched it: what
     *  was CHANGED is measured against it (form_changes()).  */
    let initial = column_form_state($form);
    if(changes) {
        apply_form_changes(gobj, $form, changes);
    }

    $form.querySelector(".SCHEMA_COL_FORM_SAVE").addEventListener("click", (evt) => {
        evt.stopPropagation();
        let values = column_form_state($form);
        gobj_send_event(gobj, "EV_SAVE_COLUMN", {
            topic:     topic.name,
            col:       creating ? "" : col.name,
            creating:  creating,
            values:    values,
            changed:   creating ? values : form_changes(initial, values),
            model_gen: model_gen
        }, gobj);
    });

    open_dialog(gobj, $form, creating ? "new column" : "edit column",
        "SCHEMA_COL_FORM_DIALOG", creating ? topic.name : `${topic.name}.${col.name}`);
}

/***************************************************************
 *  A field whose stored form may be the JSON text of a value,
 *  shown as text either way.
 ***************************************************************/
function stringify_field(value)
{
    if(value === undefined || value === null) {
        return "";
    }
    if(typeof value === "object") {
        return JSON.stringify(value);
    }
    return `${value}`;
}

/***************************************************************
 *  The topic form. `pkey` is a SELECT of the columns the topic
 *  actually has: a pkey naming no column is a topic that does
 *  not open, and it is the first thing the validator looks for.
 ***************************************************************/
function open_topic_form(gobj, treedb, topic, changes)
{
    let record = (topic && topic.record) || {};
    let creating = !topic;
    let col_names = topic ? topic.cols.map(c => c.name) : [];
    let model_gen = gobj.priv.model_gen;

    let $form = createElement2(
        ["div", {class: "SCHEMA_TOPIC_FORM box"}, [
            field("SCHEMA_TOPIC_FORM_NAME", "value", "topic",
                text_input("value", creating ? "" : topic.name, t("topic name"), !creating),
                creating ? "" : "a topic is keyed by its whole path: renaming it is creating another one"),
            field("SCHEMA_TOPIC_FORM_PKEY", "pkey", "pkey",
                creating
                    ? text_input("pkey", "id", "id")
                    : select_input("pkey", record.pkey || "id",
                        col_names.length > 0 ? col_names : [record.pkey || "id"])),
            field("SCHEMA_TOPIC_FORM_PKEY2S", "pkey2s", "secondary keys",
                text_input("pkey2s", stringify_field(record.pkey2s), ""),
                "the column a record is known by when its key is composed"),
            field("SCHEMA_TOPIC_FORM_SYSTEM_FLAG", "system_flag", "system flag",
                text_input("system_flag", record.system_flag || "sf_string_key", "")),
            field("SCHEMA_TOPIC_FORM_TKEY", "tkey", "time key",
                text_input("tkey", record.tkey, "")),
            field("SCHEMA_TOPIC_FORM_VERSION", "topic_version", "version",
                number_input("topic_version",
                    record.topic_version === undefined ? 1 : record.topic_version),
                "raising it is what publishes a change of the columns"),
            ["div", {class: "SCHEMA_TOPIC_FORM_SYSTEM field mb-3"}, [
                ["label", {class: "checkbox"}, [
                    ["input", el_attrs({type: "checkbox", "data-name": "system_topic",
                               checked: record.system_topic ? "checked" : undefined})],
                    ["span", {class: "ml-1", i18n: "system topic"}, t("system topic")]
                ]]
            ]],
            /*  A LABEL that wraps its control names it: no aria-label.  */
            ["div", {class: "SCHEMA_TOPIC_FORM_MAIN field mb-3"}, [
                ["label", {class: "checkbox"}, [
                    ["input", el_attrs({type: "checkbox", "data-name": "main_topic",
                               checked: record.main_topic ? "checked" : undefined})],
                    ["span", {class: "ml-1", i18n: "main topic"}, t("main topic")]
                ]]
            ]],
            /*  Its old files can be deleted (keep_periods of C_TRANGER)  */
            ["div", {class: "SCHEMA_TOPIC_FORM_HISTORY field mb-3"}, [
                ["label", {class: "checkbox"}, [
                    ["input", el_attrs({type: "checkbox", "data-name": "history",
                               checked: record.history ? "checked" : undefined})],
                    ["span", {class: "ml-1", i18n: "history topic"}, t("history topic")]
                ]]
            ]],
            ["div", {class: "SCHEMA_TOPIC_FORM_ACTIONS is-flex mt-4",
                     style: "gap:.5rem; justify-content:flex-end;"}, [
                ["button", name_attrs("cancel", {class: "SCHEMA_TOPIC_FORM_CANCEL button", type: "button"}),
                    [["span", {i18n: "cancel"}, t("cancel")]]],
                ["button", name_attrs("save", {class: "SCHEMA_TOPIC_FORM_SAVE button is-primary",
                                               type: "button"}),
                    [["span", {class: "icon"}, [["i", {class: "yi-floppy-disk"}]]],
                     ["span", {i18n: "save"}, t("save")]]]
            ]]
        ]]
    );

    $form.querySelector(".SCHEMA_TOPIC_FORM_CANCEL").addEventListener("click", (evt) => {
        evt.stopPropagation();
        close_dialog(gobj);
    });
    let initial = read_form($form);
    if(changes) {
        apply_form_changes(gobj, $form, changes);
    }

    $form.querySelector(".SCHEMA_TOPIC_FORM_SAVE").addEventListener("click", (evt) => {
        evt.stopPropagation();
        let values = read_form($form);
        gobj_send_event(gobj, "EV_SAVE_TOPIC", {
            topic:     creating ? "" : topic.name,
            creating:  creating,
            values:    values,
            changed:   creating ? values : form_changes(initial, values),
            model_gen: model_gen
        }, gobj);
    });

    open_dialog(gobj, $form, creating ? "new topic" : "edit topic",
        "SCHEMA_TOPIC_FORM_DIALOG", creating ? treedb.id : `${treedb.id}.${topic.name}`);
}

/***************************************************************
 *  What the treedb would refuse, as a table.
 *
 *  Every `code` is an i18n key and carries it, so the report
 *  follows a language change; the detail beside it is DATA (a
 *  column name, a type) and never goes through t().
 ***************************************************************/
function open_report(gobj, findings, treedb_id)
{
    let $rows = findings.map((finding) => {
        return ["tr", {class: `SCHEMA_REPORT_ROW SCHEMA_REPORT_${finding.severity.toUpperCase()}`}, [
            ["td", {class: "SCHEMA_REPORT_SEVERITY"}, [
                ["span", {class: `tag ${finding.severity === "error" ? "is-danger" : "is-warning"}` +
                                 " is-light", i18n: finding.severity},
                    t(finding.severity)]
            ]],
            ["td", {class: "SCHEMA_REPORT_WHAT", i18n: finding.code}, t(finding.code)],
            ["td", {class: "SCHEMA_REPORT_TOPIC"}, text_node(finding.topic || "")],
            ["td", {class: "SCHEMA_REPORT_COL"}, text_node(finding.col || "")],
            ["td", {class: "SCHEMA_REPORT_DETAIL"}, [["code", {}, text_node(finding.detail || "")]]]
        ]];
    });

    let $content = createElement2(
        ["div", {class: "SCHEMA_REPORT box"}, [
            findings.length === 0
                ? ["p", {class: "SCHEMA_REPORT_CLEAN", i18n: "nothing to report"},
                    t("nothing to report")]
                : ["div", {class: "SCHEMA_REPORT_TABLE_WRAP", style: "overflow-x:auto;"}, [
                    ["table", {class: "SCHEMA_REPORT_TABLE table is-narrow is-fullwidth is-size-7"}, [
                        ["thead", {}, [
                            ["tr", {}, [
                                ["th", {i18n: "severity"}, t("severity")],
                                ["th", {i18n: "finding"}, t("finding")],
                                ["th", {i18n: "topic"}, t("topic")],
                                ["th", {i18n: "column"}, t("column")],
                                ["th", {i18n: "detail"}, t("detail")]
                            ]]
                        ]],
                        ["tbody", {}, $rows]
                    ]]
                ]]
        ]]
    );

    open_dialog(gobj, $content, "check", "SCHEMA_REPORT_DIALOG", treedb_id);
}

/***************************************************************
 *  The schema as its C literal, and as JSON.
 *
 *  This is the half `diff-schema` cannot give: it says the two
 *  halves drifted, and this is the edit in the form the SOURCE
 *  can hold. The text is selectable and copyable — never offered
 *  as a download, which a published page cannot start anyway.
 ***************************************************************/
function open_export(gobj, treedb)
{
    let priv = gobj.priv;
    let drafts = treedb.topics.some((topic) => topic_is_draft(priv, topic));
    let c_text = schema_to_c(treedb);
    let json_text = JSON.stringify(schema_to_json(treedb), null, 4);

    let $content = createElement2(
        ["div", {class: "SCHEMA_EXPORT box"}, [
            /*  Two BUTTONS, not Bulma tabs: a tab's <a> with no href is
             *  reached by no keyboard and named by nothing but its "C".
             *  The one shown is the selected segment (`selected_state`,
             *  yui_toolbar.css) and says so with aria-pressed.  */
            ["div", {class: "SCHEMA_EXPORT_TABS buttons has-addons mb-2"}, [
                ["button", {class: "SCHEMA_EXPORT_TAB button selected_state", type: "button",
                            "data-pane": "c", "aria-pressed": "true",
                            title: t("schema as c source"), "data-i18n-title": "schema as c source",
                            "aria-label": t("schema as c source"), "data-i18n-aria-label": "schema as c source"},
                    [["span", {}, "C"]]],
                ["button", {class: "SCHEMA_EXPORT_TAB button", type: "button",
                            "data-pane": "json", "aria-pressed": "false",
                            title: t("schema as json"), "data-i18n-title": "schema as json",
                            "aria-label": t("schema as json"), "data-i18n-aria-label": "schema as json"},
                    [["span", {}, "JSON"]]]
            ]],
            ["p", {class: "SCHEMA_EXPORT_HELP help mb-2",
                   i18n: "an edit made here works and lives in no source: this is what to paste back"},
                t("an edit made here works and lives in no source: this is what to paste back")],
            drafts
                ? ["p", {class: "SCHEMA_EXPORT_DRAFTS notification is-warning is-light p-2 mb-2 is-size-7",
                         i18n: "unsaved changes: save first, so the literal carries the versions that publish it"},
                    t("unsaved changes: save first, so the literal carries the versions that publish it")]
                : ["span", {}, ""],
            ["textarea", {class: "SCHEMA_EXPORT_TEXT textarea is-small is-family-monospace",
                          rows: "18", readonly: "readonly", spellcheck: "false",
                          title: t("schema"), "data-i18n-title": "schema",
                          "aria-label": t("schema"), "data-i18n-aria-label": "schema"}, c_text],
            ["div", {class: "SCHEMA_EXPORT_ACTIONS is-flex mt-3",
                     style: "gap:.5rem; justify-content:flex-end;"}, [
                ["button", {class: "SCHEMA_EXPORT_COPY button", type: "button",
                            title: t("copy"), "data-i18n-title": "copy",
                            "aria-label": t("copy"), "data-i18n-aria-label": "copy"}, [
                    ["span", {class: "icon"}, [["i", {class: "yi-copy"}]]],
                    ["span", {i18n: "copy"}, t("copy")]
                ]]
            ]]
        ]]
    );

    let $text = $content.querySelector(".SCHEMA_EXPORT_TEXT");
    for(let $tab of $content.querySelectorAll(".SCHEMA_EXPORT_TAB")) {
        $tab.addEventListener("click", (evt) => {
            evt.stopPropagation();
            gobj_send_event(gobj, "EV_EXPORT_VIEW", {pane: $tab.dataset.pane}, gobj);
        });
    }
    $content.querySelector(".SCHEMA_EXPORT_COPY").addEventListener("click", (evt) => {
        evt.stopPropagation();
        copy_text(gobj, $text);
    });

    open_dialog(gobj, $content, "export", "SCHEMA_EXPORT_DIALOG", treedb.id);
    /*  After open_dialog(): it closes the dialog before, and that forgets
     *  the view of the one it closes.  */
    priv.export_view = {$content: $content, texts: {c: c_text, json: json_text}};
}

/***************************************************************
 *  Show one of the export's two texts, and say which one is shown
 *  (`selected_state` + aria-pressed). Reached only through
 *  EV_EXPORT_VIEW: a click is an action like any other.
 ***************************************************************/
function show_export_view(gobj, pane)
{
    let view = gobj.priv.export_view;

    if(!view) {
        log_error(`${gobj_short_name(gobj)}: export view '${pane}' asked with no export open`);
        return -1;
    }
    if(!Object.prototype.hasOwnProperty.call(view.texts, pane)) {
        log_error(`${gobj_short_name(gobj)}: the export has no view '${pane}'`);
        return -1;
    }
    for(let $tab of view.$content.querySelectorAll(".SCHEMA_EXPORT_TAB")) {
        let shown = ($tab.dataset.pane === pane);
        $tab.classList.toggle("selected_state", shown);
        $tab.setAttribute("aria-pressed", shown ? "true" : "false");
    }
    view.$content.querySelector(".SCHEMA_EXPORT_TEXT").value = view.texts[pane];
    return 0;
}

/***************************************************************
 *  Copy through the clipboard when the page is allowed one, and
 *  through a selection when it is not: an artifact or an http
 *  origin has no navigator.clipboard, and a copy button that
 *  does nothing is worse than one that selects the text.
 ***************************************************************/
function copy_text(gobj, $text)
{
    let ok = () => {
        yui_shell_show_info(yui_shell_of(gobj), "copied", {t: t});
    };

    $text.select();
    if(navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText($text.value).then(ok, (e) => {
            log_warning(`${gobj_short_name(gobj)}: clipboard refused: ${e}`);
        });
        return;
    }
    log_warning(`${gobj_short_name(gobj)}: no clipboard here, the text is selected instead`);
}

/***************************************************************
 *  Import: paste a schema, see the plan, then run it.
 *
 *  Two steps and not one, because this is the only operation in
 *  the editor that can DELETE a column. What is shown is the
 *  plan itself, so what is confirmed is what runs.
 ***************************************************************/
function open_import(gobj, treedb)
{
    let model_gen = gobj.priv.model_gen;
    let $content = createElement2(
        ["div", {class: "SCHEMA_IMPORT box"}, [
            ["p", {class: "SCHEMA_IMPORT_HELP help mb-2",
                   i18n: "paste a schema as json: the plan is shown before anything is written"},
                t("paste a schema as json: the plan is shown before anything is written")],
            ["textarea", name_attrs("schema", {class: "SCHEMA_IMPORT_TEXT textarea is-small is-family-monospace",
                          rows: "12", spellcheck: "false",
                          placeholder: '{"id": "...", "schema_version": "1", "topics": []}'}), ""],
            ["label", {class: "SCHEMA_IMPORT_PRUNE checkbox mt-2"}, [
                ["input", {type: "checkbox", class: "SCHEMA_IMPORT_PRUNE_BOX", checked: "checked"}],
                ["span", {class: "ml-1", i18n: "delete what the pasted schema does not declare"},
                    t("delete what the pasted schema does not declare")]
            ]],
            ["div", {class: "SCHEMA_IMPORT_PLAN mt-3"}, []],
            ["div", {class: "SCHEMA_IMPORT_ACTIONS is-flex mt-3",
                     style: "gap:.5rem; justify-content:flex-end;"}, [
                ["button", name_attrs("cancel", {class: "SCHEMA_IMPORT_CANCEL button", type: "button"}),
                    [["span", {i18n: "cancel"}, t("cancel")]]],
                ["button", name_attrs("preview", {class: "SCHEMA_IMPORT_PREVIEW button", type: "button"}),
                    [["span", {class: "icon"}, [["i", {class: "yi-eye"}]]],
                     ["span", {i18n: "preview"}, t("preview")]]],
                ["button", name_attrs("import", {class: "SCHEMA_IMPORT_RUN button is-warning",
                                                 type: "button", disabled: "disabled"}),
                    [["span", {class: "icon"}, [["i", {class: "yi-upload"}]]],
                     ["span", {i18n: "import"}, t("import")]]]
            ]]
        ]]
    );

    let $text = $content.querySelector(".SCHEMA_IMPORT_TEXT");
    let $prune = $content.querySelector(".SCHEMA_IMPORT_PRUNE_BOX");
    let $plan_pane = $content.querySelector(".SCHEMA_IMPORT_PLAN");
    let $run = $content.querySelector(".SCHEMA_IMPORT_RUN");

    $content.querySelector(".SCHEMA_IMPORT_CANCEL").addEventListener("click", (evt) => {
        evt.stopPropagation();
        close_dialog(gobj);
    });
    $content.querySelector(".SCHEMA_IMPORT_PREVIEW").addEventListener("click", (evt) => {
        evt.stopPropagation();
        gobj_send_event(gobj, "EV_PREVIEW_IMPORT", {
            text:      $text.value,
            prune:     $prune.checked,
            model_gen: model_gen
        }, gobj);
    });
    $run.addEventListener("click", (evt) => {
        evt.stopPropagation();
        gobj_send_event(gobj, "EV_APPLY_IMPORT", {model_gen: model_gen}, gobj);
    });

    gobj.priv.import_pane = $plan_pane;
    gobj.priv.import_run = $run;
    open_dialog(gobj, $content, "import", "SCHEMA_IMPORT_DIALOG", treedb.id);
}

/***************************************************************
 *  The plan is a list of writes computed against the model shown:
 *  a load that LANDS replaces the model, so the plan goes with it
 *  (and end_load() closes the dialog built on that model). A load
 *  that fails or never leaves keeps the model, and the plan.
 ***************************************************************/
function forget_import_plan(gobj)
{
    let priv = gobj.priv;

    priv.import_plan = null;
    clear(priv.import_pane);
    if(priv.import_run) {
        priv.import_run.disabled = true;
    }
}

/***************************************************************
 *  The plan, drawn where the paste is: one line per write, the
 *  deletions apart and counted, because they are what the
 *  operator is being asked about.
 ***************************************************************/
function render_import_plan(gobj, plan)
{
    let priv = gobj.priv;
    let $pane = priv.import_pane;

    if(!$pane) {
        return;
    }
    clear($pane);

    if(plan.conflicts.length > 0) {
        $pane.appendChild(createElement2(
            ["div", {class: "SCHEMA_IMPORT_CONFLICTS notification is-danger is-light p-3"},
                plan.conflicts.map((conflict) => {
                    /*  What the conflict is about, said: two bad entries of
                     *  one hook map were two identical lines.  */
                    let where = conflict.col
                        ? `${conflict.topic}.${conflict.col}`
                        : conflict.topic;
                    /*  ...and, for a name of a hook map, the hook column it
                     *  is written in: where to fix it.  */
                    return ["p", {class: "SCHEMA_IMPORT_CONFLICT is-size-7"}, [
                        ["span", {i18n: conflict.code}, t(conflict.code)],
                        where ? ["code", {class: "SCHEMA_IMPORT_CONFLICT_NAME ml-2"}, text_node(where)] : null,
                        conflict.hook ? ["span", {class: "SCHEMA_IMPORT_CONFLICT_HOOK ml-2",
                                                  i18n: "in the hook map of"}, t("in the hook map of")] : null,
                        conflict.hook ? ["code", {class: "SCHEMA_IMPORT_CONFLICT_HOOK_NAME ml-1"},
                                         text_node(conflict.hook)] : null
                    ].filter(Boolean)];
                })]
        ));
        if(priv.import_run) {
            priv.import_run.disabled = true;
        }
        refresh_language($pane, t);
        return;
    }

    let deletes = plan_deletes(plan);
    let $lines = plan.writes.map((write) => {
        let what = write.what.col
            ? `${write.what.topic}.${write.what.col}`
            : (write.what.topic || write.topic_name);
        return ["li", {class: `SCHEMA_IMPORT_LINE SCHEMA_IMPORT_${write.op.toUpperCase()}`}, [
            ["span", {class: `tag is-light ${write.op === "delete" ? "is-danger" : "is-info"}`,
                      i18n: write.op}, t(write.op)],
            ["code", {class: "ml-2"}, text_node(what)]
        ]];
    });

    $pane.appendChild(createElement2(
        ["div", {class: "SCHEMA_IMPORT_SUMMARY"}, [
            ["p", {class: "SCHEMA_IMPORT_COUNT is-size-7 yui-text-quiet mb-2"}, [
                ["span", {i18n: "writes"}, t("writes")],
                ["span", {class: "ml-1"}, text_node(plan.writes.length)],
                ["span", {class: "ml-3", i18n: "deletions"}, t("deletions")],
                ["span", {class: "ml-1 has-text-weight-bold"}, text_node(deletes.length)]
            ]],
            ["ul", {class: "SCHEMA_IMPORT_LINES is-size-7",
                    style: "max-height:14rem; overflow:auto;"}, $lines]
        ]]
    ));
    if(priv.import_run) {
        priv.import_run.disabled = (plan.writes.length === 0);
    }
    refresh_language($pane, t);
}

/***************************************************************
 *  What belongs to nothing: a topic whose treedb is gone, a
 *  column whose topic is gone. Leftovers of a deletion, and the
 *  only screen they can be seen on.
 ***************************************************************/
function open_orphans(gobj)
{
    let priv = gobj.priv;
    let readonly = is_readonly(gobj);

    let row = (kind, entry) => {
        return ["tr", {class: "SCHEMA_ORPHAN_ROW"}, [
            ["td", {class: "SCHEMA_ORPHAN_KIND", i18n: kind}, t(kind)],
            ["td", {class: "SCHEMA_ORPHAN_ID"}, [["code", {}, text_node(entry.id)]]],
            ["td", {class: "SCHEMA_ORPHAN_ACTIONS has-text-right"},
                readonly ? [] : [row_icon(gobj, "SCHEMA_ORPHAN_DELETE", "yi-trash", "delete",
                    "EV_DELETE_ORPHAN", {kind: kind, id: entry.id, model_gen: priv.model_gen})]]
        ]];
    };

    let $rows = priv.model.orphan_topics.map(x => row("topic", x))
        .concat(priv.model.orphan_cols.map(x => row("column", x)));

    let $content = createElement2(
        ["div", {class: "SCHEMA_ORPHANS box"}, [
            ["p", {class: "SCHEMA_ORPHANS_HELP help mb-2",
                   i18n: "these belong to no treedb or to no topic: leftovers of a deletion"},
                t("these belong to no treedb or to no topic: leftovers of a deletion")],
            ["table", {class: "SCHEMA_ORPHANS_TABLE table is-narrow is-fullwidth is-size-7"}, [
                ["tbody", {}, $rows]
            ]]
        ]]
    );

    open_dialog(gobj, $content, "orphans", "SCHEMA_ORPHANS_DIALOG");
}




                    /***************************
                     *      Writing
                     ***************************/




/***************************************************************
 *  WHERE THE COLUMNS WERE before this session started moving them.
 *
 *  A drag is a WRITE: the order is a field of the column, so the drop
 *  lands in the store the moment you let go, and the only way back used
 *  to be dragging every row to where you thought it was. The order is
 *  remembered once per topic -- before the FIRST drag, not before each
 *  one -- because the operator who tries three arrangements wants the
 *  one they started from, not the third.
 *
 *  A reload drops it (see build_model): what it names is what was on
 *  screen, and a reload brings the stored order instead.
 ***************************************************************/
function remember_order(gobj, topic)
{
    let priv = gobj.priv;

    if(!priv.order_undo) {
        priv.order_undo = {};
    }
    if(!topic || priv.order_undo[topic.id]) {
        return;     /*  the first drag already said where we started  */
    }
    priv.order_undo[topic.id] = topic.cols.map((col) => {
        return {id: col.id, order: col.order};
    });
}

/***************************************************************
 *  The writes that would put the remembered order back, or an
 *  empty list when there is nothing to undo (no snapshot, or the
 *  columns are already where they were).
 ***************************************************************/
function undo_order_writes(gobj, topic)
{
    let priv = gobj.priv;
    let snapshot = (topic && priv.order_undo) ? priv.order_undo[topic.id] : null;

    if(!snapshot) {
        return [];
    }
    let writes = [];
    for(let was of snapshot) {
        let col = topic.cols.find((c) => c && c.id === was.id);
        if(!col || col.order === was.order) {
            continue;
        }
        writes.push({op: "update", topic_name: T_COLS,
                     record: {id: was.id, order: was.order}});
    }
    return writes;
}

/***************************************************************
 *  Run a list of writes, one at a time, and say so while it
 *  runs. One at a time because each answer patches the model the
 *  next one is computed against, and because a treedb that
 *  refuses the third of five must not be left having done two
 *  and been asked for two more.
 ***************************************************************/
function queue_writes(gobj, writes)
{
    let priv = gobj.priv;

    if(!Array.isArray(writes) || writes.length === 0) {
        return 0;
    }
    if(gobj_current_state(gobj) === "ST_SAVING") {
        log_warning(`${gobj_short_name(gobj)}: a write is already in flight`);
        return -1;
    }
    priv.save_queue = writes.slice();
    priv.save_return = gobj_current_state(gobj);
    priv.save_wrote = false;
    gobj_change_state(gobj, "ST_SAVING");
    show_notice(gobj, "saving");
    /*  The screen stays up and stops answering. Not to be tidy: every
     *  action of a screen is computed against the model, and the answer
     *  still in the air is about to change it — so a click during a save
     *  would be an action decided on a schema that no longer exists.  */
    set_busy(gobj, true);
    render_toolbar(gobj);
    return run_next_write(gobj);
}

function run_next_write(gobj)
{
    let priv = gobj.priv;

    if(priv.save_queue.length === 0) {
        return end_writes(gobj, "");
    }
    let write = priv.save_queue[0];

    /*  Which command and which options: three words that decide whether
     *  a write does what it says, and each one wrong in a way that
     *  succeeds. They live in schema_write_options.js, with the reasons
     *  and the tests.  */
    let command = write_command(write.op);
    let options = write_options(write.op);

    /*  Out of session a write is not sent, and ends here. A direct
     *  C_IEVENT_CLI answers a command out of session with null -- the
     *  answer of a request that LEFT -- so without this the editor
     *  waited in ST_SAVING, inert, for an answer that never comes
     *  (before gobj-ui 7.25.20). What the queue wrote before is not
     *  known to the next session: it reads the model again.  */
    if(!transport_in_session(gobj)) {
        log_warning(`${gobj_short_name(gobj)}: no session, '${command}' ` +
            `of '${write.topic_name}' was not sent`);
        priv.reload_on_open = true;
        return end_writes(gobj, "cannot reach the treedb");
    }

    priv.write_tag++;
    if(remote_command(gobj, command, {
        topic_name: write.topic_name,
        record:     write.record,
        options:    options,
        record_id:  write.record.id || ""
    }, {write: priv.write_tag}) < 0) {
        return end_writes(gobj, "cannot reach the treedb");  /*  a key: the toast translates it  */
    }
    return 0;
}

/***************************************************************
 *  Does the transport say it is in session? The state the library
 *  reads off every transport (C_IEVENT_CLI and the routing adapters
 *  name it the same).
 ***************************************************************/
function transport_in_session(gobj)
{
    let remote = gobj_read_pointer_attr(gobj, "gobj_remote_yuno");

    return !!remote && gobj_current_state(remote) === "ST_SESSION";
}

/***************************************************************
 *  Is this answer of the load in flight, or of the write in
 *  flight? Each request carries its round in `__md_command__`, and
 *  one the drop abandoned (or a deadline settled) can still come
 *  back: counted, it ended the next load with the old data or
 *  moved the next write's queue.
 *
 *  The state is part of the question, and that is only true
 *  because NOTHING moves the editor out of ST_LOADING or ST_SAVING
 *  but the end of what is in flight: a position the host sends
 *  meanwhile waits in `pending_seg` (ac_show()). If EV_SHOW moved a
 *  RELOAD out of ST_LOADING, every answer of it would be "for a load
 *  that is over": the records it had emptied would stay empty, and
 *  the next write would patch them into a model with no treedb at
 *  all.
 ***************************************************************/
function is_current_load(gobj, md)
{
    return gobj_current_state(gobj) === "ST_LOADING" &&
        kw_get_int(gobj, md, "round", 0, 0) === gobj.priv.load_round;
}

function is_current_write(gobj, md)
{
    return gobj_current_state(gobj) === "ST_SAVING" &&
        kw_get_int(gobj, md, "write", 0, 0) === gobj.priv.write_tag;
}

/***************************************************************
 *  The transport dropped under a load or a write: its answers
 *  will never come. The load goes back to the screen it replaced
 *  (or to "not connected" when there was none), the write ends
 *  with the drop said -- whether it landed is unknown -- and both
 *  mark the model to be asked again when the session is back.
 *  Bumping the round makes an answer of what was cut stale.
 ***************************************************************/
function transport_dropped(gobj)
{
    let priv = gobj.priv;
    let state = gobj_current_state(gobj);

    priv.reload_on_open = true;
    if(state === "ST_SAVING") {
        log_warning(`${gobj_short_name(gobj)}: the transport dropped during a write: ` +
            `the model is read again on the reconnect`);
        priv.dropped_write = priv.write_tag;
        priv.write_tag++;
        return end_writes(gobj, "the connection dropped during the write");
    }
    if(state === "ST_LOADING") {
        /*  Said HERE, once: the transport settles every request the drop
         *  cut, and those failures are this one event (see
         *  ac_mt_command_answer()).  */
        log_warning(`${gobj_short_name(gobj)}: the transport dropped during the load: ` +
            `the model is read again on the reconnect`);
        priv.dropped_round = priv.load_round;
        priv.load_round++;
        priv.pending = 0;
        priv.load_error = "";
        if(priv.records_before) {
            /*  The records of the model kept, not the half the load got.  */
            priv.records = priv.records_before;
            priv.records_before = null;
        }
        return end_load(gobj);
    }
    return 0;
}

/***************************************************************
 *  A load is over -- landed, failed or cut -- and the editor goes
 *  where the operator is: the position the host sent while it was
 *  in flight (ac_show() kept it), or the one it had. Without a
 *  model there is no screen to go to: the position is kept for the
 *  next load, and the editor says why it is empty.
 *
 *  A dialog built on the model this load REPLACED is closed, and the
 *  operator told to open it again: it shows the old record, and its
 *  Save would write every field of it over the newer one. A load
 *  that failed or never left replaced nothing (`model_gen` did not
 *  move), and the dialog stays with what was typed.
 ***************************************************************/
function end_load(gobj)
{
    let priv = gobj.priv;
    let seg = priv.pending_seg;
    let reopen = priv.reopen_form;

    priv.pending_seg = null;
    priv.reopen_form = null;
    if(priv.dialog && priv.dialog_gen !== priv.model_gen) {
        /*  The form whose Save asked for this load is opened again,
         *  below, once the screen is there (reload_first()). Any other
         *  dialog is closed, and that is said.  */
        if(!reopen || reopen.dialog !== priv.dialog) {
            reopen = null;
            log_warning(`${gobj_short_name(gobj)}: a dialog was open on the schemas ` +
                `the load replaced: closed`);
            yui_shell_show_error(yui_shell_of(gobj),
                "the schemas were read again: open the dialog again", {t: t});
        }
        close_dialog(gobj);
    } else {
        /*  Closed meanwhile by the operator, or a load that replaced
         *  nothing: the form is where it was, or where it was left.  */
        reopen = null;
    }

    let ret = 0;
    if(priv.model) {
        if(seg !== null) {
            ret = apply_seg(gobj, seg);
        } else {
            ret = go(gobj, priv.treedb_id, priv.topic_name, priv.diagram, false);
        }
    } else {
        if(seg !== null) {
            adopt_seg(gobj, seg);
        }
        gobj_change_state(gobj, "ST_IDLE");
        render(gobj);
    }
    if(reopen) {
        reopen_form(gobj, reopen);
    }
    return ret;
}

/***************************************************************
 *  The queue is done, or gave up. Either way the model is what
 *  the answers made it, so the screen is redrawn from it and the
 *  host is told once — the tab above owns the pending flag and
 *  the Apply button, and a write per event would blink it.
 ***************************************************************/
function end_writes(gobj, error)
{
    let priv = gobj.priv;

    let seg = priv.pending_seg;

    priv.save_queue = [];
    priv.pending_seg = null;
    gobj_change_state(gobj, priv.save_return || "ST_TREEDBS");
    priv.save_return = "";
    show_notice(gobj, "");
    set_busy(gobj, false);

    if(error) {
        yui_shell_show_error(yui_shell_of(gobj), error, {t: t});
    }
    if(priv.save_wrote) {
        gobj_publish_event(gobj, "EV_RECORD_WRITTEN", {
            treedb_name: gobj_read_str_attr(gobj, "treedb_name")
        });
    }
    priv.save_wrote = false;

    /*  A position that arrived while the write was in flight: applied
     *  now, so a Back pressed mid-save is not simply lost -- with an
     *  error too. The host's url already says it, and a load cut by a
     *  drop applies it (end_load()): the write kept the old screen, and
     *  the url and the view disagreed.  */
    if(seg !== null) {
        apply_seg(gobj, seg);
    } else {
        render(gobj);
        publish_check(gobj);
    }
    if(priv.refresh_after_write) {
        /*  The EV_REFRESH heard while the writes were in flight
         *  (ac_refresh_after_the_writes()), run now that none is. It
         *  reads the store whole, so it also pays a reload a late
         *  write owed.  */
        priv.refresh_after_write = false;
        priv.reload_after_write = false;
        request_model(gobj, false);
    } else {
        reload_if_owed(gobj);
    }
    return error ? -1 : 0;
}

/***************************************************************
 *  A write given up earlier turned out DONE while another one was
 *  in flight (see ac_mt_command_answer()): the model is read again
 *  now that nothing is.
 ***************************************************************/
function reload_if_owed(gobj)
{
    let priv = gobj.priv;

    if(!priv.reload_after_write) {
        return 0;
    }
    priv.reload_after_write = false;
    if(!transport_in_session(gobj)) {
        priv.reload_on_open = true;
        return 0;
    }
    return request_model(gobj, true);
}

/***************************************************************
 *  The record a column form produces.
 *
 *  Everything the store needs and the operator did not type is
 *  composed here: the fkey to the parent topic, the place among
 *  its siblings, and the fields that are only meaningful when a
 *  flag says so.
 ***************************************************************/
function column_record(gobj, topic, col, values)
{
    let creating = !col;
    let flags = Array.isArray(values.flag) ? values.flag : [];
    let record = {};

    if(creating) {
        record.value = String(values.value || "").trim();
        record.topics = [fkey_ref(T_TOPICS, topic.id, HOOK_COLS)];
        record.order = next_order(topic.cols);
    } else {
        record.id = col.id;
    }

    record.header = values.header || "";
    record.type = values.type || "string";
    record.flag = flags;
    /*  An empty number field is ABSENT, not zero: sending "" stored a
     *  fillspace of 0 and the column's schema default (10) never
     *  applied.  */
    if(String(values.fillspace).trim() !== "") {
        record.fillspace = Number(values.fillspace);
    } else if(!creating) {
        record.fillspace = "";      /*  cleared on purpose  */
    }
    record.placeholder = values.placeholder || "";
    record.description = values.description || "";
    record.default = values.default || "";

    /*  A hook is a mapping and the form asks for its two halves; an
     *  incomplete pair is no mapping, not half of one.  */
    if(values.hook_topic && values.hook_col) {
        record.hook = {[values.hook_topic]: values.hook_col};
    } else {
        record.hook = "";
    }

    let enum_lines = String(values.enum || "")
        .split("\n").map(x => x.trim()).filter(x => x.length > 0);
    record.enum = enum_lines.length > 0 ? enum_lines : "";

    return record;
}

/***************************************************************
 *  The record a topic form produces.
 ***************************************************************/
function topic_record(gobj, treedb, topic, values)
{
    let creating = !topic;
    let record = {};

    if(creating) {
        record.value = String(values.value || "").trim();
        record.treedbs = [fkey_ref(T_TREEDBS, treedb.id, HOOK_TOPICS)];
        record.order = next_order(treedb.topics);
    } else {
        record.id = topic.id;
    }

    record.pkey = values.pkey || "id";
    record.pkey2s = values.pkey2s || "";
    record.system_flag = values.system_flag || "sf_string_key";
    record.tkey = values.tkey || "";
    record.topic_version = values.topic_version === "" ? 1 : Number(values.topic_version);
    record.system_topic = !!values.system_topic;
    record.main_topic = !!values.main_topic;
    record.history = !!values.history;

    return record;
}




                    /***************************
                     *      Positions
                     ***************************/




/***************************************************************
 *  Put the position in the model's terms and in the url's.
 *
 *  The state IS the screen, so moving is a state change and
 *  nothing else decides what is drawn. The url is mirrored
 *  outwards — this view navigates nothing itself, the host owns
 *  the route it hangs from (ROUTING.md).
 ***************************************************************/
function go(gobj, treedb_id, topic_name, diagram, mirror)
{
    let priv = gobj.priv;

    /*  Moving IS the answer to a position that waited: one left behind
     *  sent a later load back to it.  */
    priv.pending_seg = null;
    priv.treedb_id = treedb_id || "";
    priv.topic_name = topic_name || "";
    priv.diagram = !!diagram;

    /*  No model and no load (a load in flight never gets here: ac_show()
     *  keeps the position for it): nothing to draw, and ST_LOADING would
     *  claim a load that nobody asked for -- the reconnect skipped the one
     *  it owed BECAUSE the state said a load was running.  */
    let state = "ST_TREEDBS";
    if(!priv.model) {
        state = "ST_IDLE";
    } else if(priv.model.treedbs.length === 0) {
        state = "ST_EMPTY";
    } else if(priv.treedb_id && priv.diagram) {
        state = "ST_DIAGRAM";
    } else if(priv.treedb_id && priv.topic_name) {
        state = "ST_COLUMNS";
    } else if(priv.treedb_id) {
        state = "ST_TOPICS";
    }

    gobj_change_state(gobj, state);
    render(gobj);
    publish_check(gobj);

    if(mirror !== false) {
        gobj_publish_event(gobj, "EV_POSITION_CHANGED", {subpath: position_seg(gobj)});
    }
    return 0;
}

/***************************************************************
 *  The tail of the url this view owns.
 ***************************************************************/
function position_seg(gobj)
{
    let priv = gobj.priv;

    if(!priv.treedb_id) {
        return "";
    }
    if(priv.diagram) {
        return `${priv.treedb_id}/${DIAGRAM_SEG}`;
    }
    if(priv.topic_name) {
        return `${priv.treedb_id}/${priv.topic_name}`;
    }
    return priv.treedb_id;
}

/***************************************************************
 *  ...and the same in reverse. A tail naming a treedb or a topic
 *  the store does not have lands one level up rather than on an
 *  empty screen: a shared link outlives the schema it points at.
 *
 *  Every position the HOST sends comes through here, at once
 *  (ac_show()) or when what was in flight ends (end_load(),
 *  end_writes()). A move to another position closes the dialog of
 *  the screen the editor left (close_dialog_left_behind()).
 ***************************************************************/
function apply_seg(gobj, seg)
{
    let before = position_seg(gobj);
    let pos = seg_position(seg);

    let ret = go(gobj, pos.treedb_id, pos.topic_name, pos.diagram, false);
    if(position_seg(gobj) !== before) {
        close_dialog_left_behind(gobj);
    }
    return ret;
}

/***************************************************************
 *  The host moved the editor while a dialog was up. C_YUI_SHELL
 *  keeps the overlays open on a move that changes only the subpath
 *  (a url typed in, a link), so the dialog outlives its screen.
 *
 *  A form, the import and the orphans send events that only the
 *  screen they were opened from declares, and they name their
 *  topic under the treedb open at the time. Left up on another
 *  screen, their Save answered "Event NOT DEFINED" and the edit was
 *  lost with no word. So the dialog is closed and the operator told.
 *  The import plan goes with its dialog: it was computed for the
 *  treedb the editor left.
 *
 *  The export and the check stay: they show the texts they were
 *  opened with, and what they send is legal in every state.
 ***************************************************************/
function close_dialog_left_behind(gobj)
{
    let priv = gobj.priv;

    if(!priv.dialog || DIALOGS_THAT_READ_NOTHING.includes(priv.dialog_kind)) {
        return;
    }
    log_warning(`${gobj_short_name(gobj)}: the host moved the view while the dialog ` +
        `${priv.dialog_kind} was open: closed`);
    close_dialog(gobj);
    forget_import_plan(gobj);
    yui_shell_show_error(yui_shell_of(gobj), "the view moved: open the dialog again", {t: t});
}

/***************************************************************
 *  A confirmation answered on another screen than the one it was
 *  asked from. A confirmation is a shell modal, so a move sent by
 *  the host does not close it. It names its topic and column, and
 *  the actions look them up under the treedb open NOW: a Yes after
 *  a move to another treedb deleted the topic or column of the same
 *  name THERE.
 *
 *  Refused, and said. A kw with no `seg` stamp is not a
 *  confirmation's and is not asked.
 ***************************************************************/
function asked_on_another_screen(gobj, event, kw)
{
    if(!kw || kw.seg === undefined || kw.seg === position_seg(gobj)) {
        return false;
    }
    log_warning(`${gobj_short_name(gobj)}: ${event} refused, it was asked on ` +
        `'${kw.seg}' and the view is on '${position_seg(gobj)}'`);
    yui_shell_show_error(yui_shell_of(gobj), "the view moved: open the dialog again", {t: t});
    return true;
}

function seg_position(seg)
{
    let parts = String(seg || "").split("/").filter(x => x.length > 0);
    let treedb_id = parts[0] || "";
    let tail = parts[1] || "";

    if(!treedb_id) {
        return {treedb_id: "", topic_name: "", diagram: false};
    }
    if(tail === DIAGRAM_SEG) {
        return {treedb_id: treedb_id, topic_name: "", diagram: true};
    }
    return {treedb_id: treedb_id, topic_name: tail, diagram: false};
}

/***************************************************************
 *  Where the operator is, taken WITHOUT a screen: there is no model
 *  to draw it on yet, and the load that brings one goes there.
 ***************************************************************/
function adopt_seg(gobj, seg)
{
    let priv = gobj.priv;
    let pos = seg_position(seg);

    priv.treedb_id = pos.treedb_id;
    priv.topic_name = pos.topic_name;
    priv.diagram = pos.diagram;
}




                    /***************************
                     *      Actions
                     ***************************/




/***************************************************************
 *  An answer from the treedb.
 *
 *  Which request it answers is read from the command stack, not
 *  guessed: three of them are `nodes` and only the echoed
 *  `topic_name` tells them apart.
 ***************************************************************/
function ac_mt_command_answer(gobj, event, kw, src)
{
    if(!sent_by_transport(gobj, event, src)) {
        return -1;      // Warning already logged, once a minute
    }

    let priv = gobj.priv;
    let result = kw.result;
    let comment = kw.comment;
    let data = kw.data;

    let __command__ = msg_iev_get_stack(gobj, kw, "command_stack", true);
    let command = kw_get_str(gobj, __command__, "command", "", 0);
    let kw_command = kw_get_dict(gobj, __command__, "kw", {}, 0);

    /*  The frame carries either the whole request (a direct transport)
     *  or the `__md_command__` this view sent (a routing adapter). Both
     *  answer the same questions under the same names, so unwrap one
     *  level when it is there and read from whichever it is.  */
    /*  Not kw_get_dict with a null default: it answers Object(null), which
     *  is `{}` and truthy, so the fallback would never run.  */
    let md = is_object(kw_command.__md_command__) ? kw_command.__md_command__ : kw_command;

    if(kw_get_str(gobj, md, "purpose", "", 0) !== PURPOSE) {
        return 0;       /*  another panel's answer on a shared transport  */
    }

    if(command === "nodes" && kw_get_int(gobj, md, "column_check", 0, 0)) {
        return column_check_answered(gobj, md, result, comment, data);
    }

    /*  A failure while the transport is not in session is the DROP, not a
     *  refusal: a routing adapter settles what it had in flight when its
     *  session closes, and that can arrive before the host's
     *  EV_TRANSPORT_STATE. Read as a refusal, the write it ended looked
     *  refused, and the reconnect did not reload a model it may have
     *  changed.  */
    if(result < 0 && !transport_in_session(gobj) &&
            (gobj_current_state(gobj) === "ST_LOADING" ||
             gobj_current_state(gobj) === "ST_SAVING")) {
        if((command === "nodes" && is_current_load(gobj, md)) ||
                (command !== "nodes" && is_current_write(gobj, md))) {
            return transport_dropped(gobj);
        }
    }

    if(command === "nodes") {
        let topic_name = kw_get_str(gobj, md, "topic_name", "", 0);
        if(!is_current_load(gobj, md)) {
            if(result < 0 && kw_get_int(gobj, md, "round", 0, 0) === priv.dropped_round) {
                return 0;   /*  the drop that ended this load failed it: said once, in transport_dropped()  */
            }
            log_warning(`${gobj_short_name(gobj)}: 'nodes' of '${topic_name}' answered ` +
                `for a load that is over: ignored`);
            return 0;
        }
        priv.pending--;
        if(result < 0) {
            priv.load_error = comment || "cannot load the schemas";   /*  a key  */
        } else if(priv.records && Array.isArray(priv.records[topic_name])) {
            priv.records[topic_name] = Array.isArray(data) ? data : [];
        }
        if(priv.pending > 0) {
            return 0;
        }
        if(priv.load_error) {
            /*  Refused IN session (a deadline of a routing adapter on a
             *  slow `nodes`): the model shown is what the store held a
             *  moment ago, and blanking it took the screen and every open
             *  form with it -- a form's Save then answered "Event NOT
             *  DEFINED in state ST_IDLE". It
             *  stays, as it does when the load cannot leave, and the
             *  reload is owed: the operator's next action asks it
             *  (reload_first()).  */
            if(priv.model) {
                log_warning(`${gobj_short_name(gobj)}: the schemas could not be read ` +
                    `again (${priv.load_error}): the previous ones stay`);
                priv.records = priv.records_before;
                priv.records_before = null;
                priv.reload_on_open = true;
                yui_shell_show_error(yui_shell_of(gobj),
                    "cannot read the schemas again: the ones shown may be out of date, your next change reads them first",
                    {t: t});
                return end_load(gobj);
            }
            priv.model = null;
            return end_load(gobj);
        }
        /*  Records straight from the store: what an undo would name is the
         *  order that was ON SCREEN, and this is the stored one arriving.
         *  (NOT in build_model(): that also runs on the patch after every
         *  write, which is exactly when the undo has to survive.)  */
        priv.order_undo = {};
        priv.records_before = null;
        priv.model_gen++;
        /*  The store was read whole: whatever reload was owed is paid,
         *  whoever asked for this one -- the operator's Refresh, a late
         *  write, the reconnect. Left owed, the next edit was refused
         *  and read the store AGAIN.  */
        priv.reload_on_open = false;
        /*  The plan was a list of writes computed on the model this load
         *  replaces. Forgotten HERE, where the model goes, and not when
         *  the requests leave: a load that fails replaces nothing, and
         *  forgetting early left its dialog up with no plan and Import
         *  disabled.  */
        forget_import_plan(gobj);
        build_model(gobj);
        /*  Same reason as order_undo above: this is the LOAD, and the
         *  baseline is what a later "the version did not move" is measured
         *  against. Taken on the write patches instead, it measured every
         *  version against itself.  */
        start_measuring(gobj);
        /*  Back to where the operator was, or went while it loaded: the
         *  load may be a refresh, or the answer to a deep link that
         *  arrived before the model.  */
        return end_load(gobj);
    }

    if(command === "update-node" || command === "delete-node") {
        let topic_name = kw_get_str(gobj, md, "topic_name", "", 0);
        if(!is_current_write(gobj, md)) {
            if(result < 0 && kw_get_int(gobj, md, "write", 0, 0) === priv.dropped_write) {
                return 0;   /*  the drop that ended this write failed it: said once, in transport_dropped()  */
            }
            if(result < 0) {
                log_warning(`${gobj_short_name(gobj)}: '${command}' of '${topic_name}' answered ` +
                    `for a write that is over (result ${result}): ignored`);
                return 0;
            }
            return late_write_done(gobj, command, topic_name, data);
        }
        if(result < 0) {
            return end_writes(gobj, /* i18n: data */ comment || "the treedb refused the write");
        }
        priv.save_wrote = true;
        let record = null;
        if(command === "delete-node") {
            forget_record(gobj, topic_name, kw_get_str(gobj, md, "record_id", "", 0));
        } else {
            record = is_object(data) ? data
                : (Array.isArray(data) && is_object(data[0]) ? data[0] : null);
            if(record) {
                patch_record(gobj, topic_name, record);
            } else {
                /*  The treedb wrote it and did not describe it back: ask
                 *  again rather than draw a model that has drifted. What
                 *  was queued after it is not sent -- it was computed on
                 *  the model that drifted -- and that is SAID: dropped in
                 *  silence, a drag of five columns stopped at the first.
                 *  The reload is also the one a late write may have owed
                 *  (reload_after_write): left set, the next write loaded
                 *  the whole model once more.  */
                let not_sent = priv.save_queue.length - 1;
                log_warning(`${gobj_short_name(gobj)}: '${command}' answered no record` +
                    (not_sent > 0 ? `: ${not_sent} write(s) after it were not sent` : ""));
                if(not_sent > 0) {
                    yui_shell_show_error(yui_shell_of(gobj),
                        "the treedb did not describe a write back: the writes after it were not sent",
                        {t: t});
                }
                if(topic_name === T_TOPICS || topic_name === T_COLS) {
                    let write = priv.save_queue[0];
                    mark_written(gobj, topic_name, null, write ? write.record : null);
                }
                priv.reload_after_write = false;
                priv.save_queue = [];
                priv.save_return = "";
                priv.save_wrote = false;
                gobj_publish_event(gobj, "EV_RECORD_WRITTEN", {
                    treedb_name: gobj_read_str_attr(gobj, "treedb_name")
                });
                /*  An EV_REFRESH heard during the writes is paid by this
                 *  load: it forgets the drafts, as the refresh would.  */
                let refresh = priv.refresh_after_write;
                priv.refresh_after_write = false;
                request_model(gobj, !refresh);
                return 0;
            }
        }
        if(topic_name === T_TOPICS || topic_name === T_COLS) {
            /*  Which record it was: the one the store answered, else the
             *  one in the QUEUE -- an adapter echoes only what it was
             *  asked to echo, and the record is not small enough to be
             *  worth echoing.  */
            let write = priv.save_queue[0];
            mark_written(gobj, topic_name, record, write ? write.record : null);
        }
        priv.save_queue.shift();
        return run_next_write(gobj);
    }

    log_error(`${gobj_short_name(gobj)}: unknown command answered: ${command}`);
    return 0;
}

/***************************************************************
 *  A write this view gave up on (a drop, a deadline) answers that
 *  it was DONE: the store holds a change the model does not show.
 *  The model is read again -- now, or when what is in flight ends,
 *  or on the reconnect. A load in flight needs nothing: it was
 *  asked after the write, on the same transport, and reads it.
 *
 *  Only when the answer reaches this view. A routing adapter that
 *  settled the write on its own deadline (gui_agent's
 *  C_AGENT_TREEDB_LINK) does not deliver its late answer again --
 *  the view was answered once, as failed -- and echoes the node
 *  event instead, which this view does not hear: there, Refresh is
 *  what reads the store.
 *
 *  It is a WRITE like any other for the host (EV_RECORD_WRITTEN):
 *  the host was told nothing when it was given up, and it owns the
 *  Save that publishes it. The reload keeps what this session wrote
 *  (request_model()), and the record it answered marks its topic.
 ***************************************************************/
function late_write_done(gobj, command, topic_name, data)
{
    let priv = gobj.priv;
    let state = gobj_current_state(gobj);

    log_warning(`${gobj_short_name(gobj)}: '${command}' of '${topic_name}' was given up, ` +
        `and it was DONE: the model is read again`);
    mark_written_record(gobj, topic_name, is_object(data) ? data
        : (Array.isArray(data) && is_object(data[0]) ? data[0] : null));
    gobj_publish_event(gobj, "EV_RECORD_WRITTEN", {
        treedb_name: gobj_read_str_attr(gobj, "treedb_name")
    });
    if(state === "ST_LOADING") {
        return 0;
    }
    if(state === "ST_SAVING") {
        priv.reload_after_write = true;
        return 0;
    }
    if(!transport_in_session(gobj)) {
        priv.reload_on_open = true;
        return 0;
    }
    return request_model(gobj, true);
}

/***************************************************************
 *  The topic a record written belongs to, read off the RECORD and
 *  not off the screen: a write answered late may be about a topic
 *  the operator has left. A column names its topic in its fkey; a
 *  topic is its own id.
 *
 *  The fkey is read with parse_fkey_ref(), because the store answers
 *  in list_dict -- `[{topic_name, id, hook_name}]` -- and not in the
 *  `topics^<topic id>^cols` strings this view writes. Split as a
 *  string, every production answer marked nothing.
 ***************************************************************/
function mark_written_record(gobj, topic_name, record)
{
    let priv = gobj.priv;
    let marked = 0;

    if(!record) {
        return 0;
    }
    if(topic_name === T_TOPICS && typeof record.id === "string" && record.id) {
        priv.written[record.id] = true;
        return 1;
    }
    if(topic_name !== T_COLS) {
        return 0;
    }
    for(let ref of parse_fkey_ref(record.topics)) {
        priv.written[ref.id] = true;
        marked++;
    }
    return marked;
}

/***************************************************************
 *  Remember which topic this write belongs to, which is what
 *  "its version still has to move" is asked about.
 *
 *  Asked of the RECORD first: the one the store answered (a new
 *  topic has its id only there), then the one queued (a column
 *  names its topic in its fkey). The screen is the last resort,
 *  and a poor one: an import writes topics the operator is not
 *  on, and from the topics screen there is no topic on it at all.
 ***************************************************************/
function mark_written(gobj, topic_name, answered, queued)
{
    let priv = gobj.priv;

    if(mark_written_record(gobj, topic_name, answered) > 0) {
        return;
    }
    if(mark_written_record(gobj, topic_name, queued) > 0) {
        return;
    }
    let topic = current_topic(gobj);
    if(topic) {
        priv.written[topic.id] = true;
    }
}

/***************************************************************
 *  The host says where we are (ROUTING.md §5): everything under
 *  this view's route is ours.
 ***************************************************************/
function ac_show(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let seg = (kw && kw.subpath) || "";
    let state = gobj_current_state(gobj);

    /*  Nothing but the end of what is in flight moves the editor out of
     *  these two (see is_current_load()): the position waits, and the
     *  last one sent wins.  */
    if(state === "ST_SAVING" || state === "ST_LOADING") {
        priv.pending_seg = seg;
        return 0;       /*  applied when the write lands (end_writes) or the load (end_load)  */
    }
    /*  A move like the editor's own (ac_back() and the rest): it goes,
     *  and pays the reload a refused load owes there. Without it a url
     *  or the browser's Back left it owed on a screen that asked for
     *  nothing.  */
    apply_seg(gobj, seg);
    return reload_after_move(gobj);
}

/***************************************************************
 *  Hidden by the host: drop the overlays. A dialog outlives the
 *  screen it was opened from otherwise, and answers into it land
 *  nowhere.
 ***************************************************************/
function ac_hide(gobj, event, kw, src)
{
    close_dialog(gobj);
    return 0;
}

/***************************************************************
 *  The session came up or went down. The model stays -- a schema
 *  does not change under you -- unless the drop cut a load or a
 *  write (transport_dropped()): then it is asked again on the way
 *  back, as it is when a first load had no transport to run on.
 *
 *  Nothing else ends a load or a write the drop cut: their answers
 *  will never come, and waiting in ST_LOADING skipped the reload
 *  itself.
 ***************************************************************/
function ac_transport_state(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let state = gobj_current_state(gobj);

    priv.connected = !!(kw && kw.connected);
    if(!priv.connected) {
        if(state === "ST_LOADING" || state === "ST_SAVING") {
            return transport_dropped(gobj);
        }
        render_toolbar(gobj);
        return 0;
    }
    if((!priv.model || priv.reload_on_open) &&
            state !== "ST_LOADING" && state !== "ST_SAVING") {
        priv.reload_on_open = false;
        return request_model(gobj, true);
    }
    render_toolbar(gobj);
    return 0;
}

/***************************************************************
 *  The shell switched language. What this view draws is drawn by
 *  itself, so it redraws: an i18n attribute reaches the chrome,
 *  never a row this gclass built.
 ***************************************************************/
function ac_language_changed(gobj, event, kw, src)
{
    render(gobj);
    return 0;
}

function ac_refresh(gobj, event, kw, src)
{
    return request_model(gobj, false);
}

/***************************************************************
 *  EV_REFRESH while writes are in flight: the view's own Refresh
 *  is busy then, so it is a host's (after a Save, say).
 *
 *  Run when the writes END (end_writes()), not now. Run now, the
 *  load replaced ST_SAVING and what was still queued was never
 *  sent, with no word: nothing but the end of what is in flight
 *  moves this view out of ST_LOADING or ST_SAVING.
 ***************************************************************/
function ac_refresh_after_the_writes(gobj, event, kw, src)
{
    let priv = gobj.priv;

    log_warning(`${gobj_short_name(gobj)}: ${event} while writes are in flight: ` +
        `the schemas are read again when the writes end`);
    priv.refresh_after_write = true;
    return 0;
}

/***************************************************************
 *  What a DIALOG sends while the model is being read again: the
 *  Save of a form left open when the reload started, a
 *  confirmation, an import. The loading screen took the rest of
 *  the view away (request_model()); a dialog is the one thing the
 *  operator can still reach, and what it asks is computed against
 *  a model the answers in the air are about to replace.
 *
 *  Refused, and SAID. Undeclared, it answered "Event NOT DEFINED
 *  in state ST_LOADING" and the edit was gone with no word.
 *
 *  And NOT "try again": the same Save, once the load was in, sent
 *  the form built on the old model -- every field of the old record
 *  over the newer one. The load that
 *  lands closes such a dialog (end_load()); one that fails leaves it
 *  up, on the model it was built on.
 ***************************************************************/
function ac_wait_for_the_load(gobj, event, kw, src)
{
    log_warning(`${gobj_short_name(gobj)}: ${event} refused, the schemas are loading`);
    yui_shell_show_error(yui_shell_of(gobj),
        "the schemas are loading: wait for them", {t: t});
    return -1;
}

/***************************************************************
 *  A confirmation answered where no treedb is open: ST_EMPTY (a
 *  reload landed on zero treedbs while it was up) or ST_IDLE (no
 *  model). A confirmation is a shell modal, not this view's dialog,
 *  so the load that lands does not close it, and its Yes arrives
 *  anyway. Undeclared, it answered "Event NOT DEFINED".
 *
 *  Refused with the stamp's own words: whatever it was decided on
 *  is not on screen any more.
 ***************************************************************/
function ac_confirmed_on_nothing(gobj, event, kw, src)
{
    if(built_on_a_replaced_model(gobj, event, kw)) {
        return -1;
    }
    log_warning(`${gobj_short_name(gobj)}: ${event} refused, no treedb is open`);
    yui_shell_show_error(yui_shell_of(gobj),
        "the schemas were read again: open the dialog again", {t: t});
    return -1;
}

/***************************************************************
 *  {drafts: {treedb_name: [topic names]}} -- the host says which
 *  topics hold a draft in __system__ that is not saved (C_TREEDB's
 *  saved-schema, `draft_changed`). The mark of a write lived in this
 *  session's memory only, so a reload of the page, a reconnect or a
 *  refresh showed no draft while __system__ still differed.
 *
 *  REPLACES what the host said before -- the host is the truth after
 *  a reload, and a Save is exactly the host saying "none any more".
 *  It only ever added, and a topic stayed a draft after the Save that
 *  published it. What this session wrote
 *  stays marked: it is kept apart (see topic_is_draft()).
 ***************************************************************/
function ac_drafts(gobj, event, kw, src)
{
    let priv = gobj.priv;

    priv.host_drafts = (kw && kw.drafts && typeof kw.drafts === "object")? kw.drafts: {};
    priv.host_ids = host_draft_ids(priv.model, priv.host_drafts);
    if(priv.model) {
        render(gobj);
    }
    return 0;
}

/***************************************************************
 *  Moving about.
 ***************************************************************/
function ac_select_treedb(gobj, event, kw, src)
{
    go(gobj, kw.treedb, "", false, true);
    return reload_after_move(gobj);
}

function ac_select_topic(gobj, event, kw, src)
{
    go(gobj, gobj.priv.treedb_id, kw.topic, false, true);
    return reload_after_move(gobj);
}

/***************************************************************
 *  «←»: where browser Back goes, the route before this one.
 *
 *  It went UP a level (columns -> topics -> treedbs) whatever came
 *  before, and Back undoes the last move: after two topics opened from
 *  the diagram, Back returned to the first one and the arrow to the
 *  treedb (2026-10-10). The rule is that both land on the same place.
 *
 *  The exception to "this view navigates nothing itself" is this one
 *  control, like the topics view's arrow: it asks the shell, which is
 *  what remembers. Only with a route of its own: mounted without one
 *  (in a window), the route before is the APP's, behind the editor, and
 *  the arrow keeps going up a level. Up a level too when the page has
 *  not moved.
 ***************************************************************/
function ac_back(gobj, event, kw, src)
{
    let priv = gobj.priv;

    let shell = gobj_read_attr(gobj, "base_route") ? yui_shell_of(gobj) : null;
    let came_from = shell ? yui_shell_previous_route(shell) : "";
    if(came_from) {
        yui_shell_navigate(shell, came_from, {push: true});
        return 0;
    }

    if(priv.diagram || priv.topic_name) {
        go(gobj, priv.treedb_id, "", false, true);
    } else {
        go(gobj, "", "", false, true);
    }
    return reload_after_move(gobj);
}

function ac_toggle_diagram(gobj, event, kw, src)
{
    let priv = gobj.priv;

    go(gobj, priv.treedb_id, priv.topic_name, !priv.diagram, true);
    return reload_after_move(gobj);
}

/***************************************************************
 *  A topic clicked in the drawing. The diagram is a CHILD here
 *  and publishes to us, so the event is declared in this FSM —
 *  and it means the same thing a click on a row means.
 ***************************************************************/
function ac_node_click(gobj, event, kw, src)
{
    let topic = kw && kw.topic;

    if(!topic) {
        return 0;
    }
    go(gobj, gobj.priv.treedb_id, topic, false, true);
    return reload_after_move(gobj);
}

/***************************************************************
 *  The drawings left on the previous turn (destroy_diagram()).
 ***************************************************************/
function ac_destroy_diagrams(gobj, event, kw, src)
{
    destroy_retired_diagrams(gobj);
    return 0;
}

function ac_show_orphans(gobj, event, kw, src)
{
    if(reload_first(gobj, event)) {
        return -1;
    }
    open_orphans(gobj);
    return 0;
}

/***************************************************************
 *  Ask, and turn the answer into an event.
 *
 *  `kw` carries an IDENTITY and never an object: the machine
 *  trace dumps it, and a gobj or a DOM node in there is a
 *  circular structure that breaks the very trace the FSM exists
 *  to feed.
 ***************************************************************/
function confirm_then(gobj, message, detail, kw)
{
    kw = Object.assign({model_gen: gobj.priv.model_gen, seg: position_seg(gobj)}, kw);
    /*  The answers are i18n KEYS: shell_modals names each button by its
     *  label, and its defaults ("Delete", "Cancel") are not lower-case, so
     *  no validated locale holds them -- they read English in every
     *  language, text, title and aria-label alike.  */
    yui_shell_confirm_danger(yui_shell_of(gobj), message, {
        t:              t,
        detail:         detail,
        confirm_label:  "delete",
        cancel_label:   "cancel"
    }).then((yes) => {
        if(!yes || gobj_is_destroying(gobj)) {
            return;
        }
        gobj_send_event(gobj, "EV_CONFIRMED", kw, gobj);
    });
}

/***************************************************************
 *  Editing a column.
 ***************************************************************/
function ac_add_column(gobj, event, kw, src)
{
    let topic = current_topic(gobj);

    if(refuse_if_readonly(gobj, event)) {
        return -1;
    }
    if(reload_first(gobj, event)) {
        return -1;
    }
    if(!topic) {
        log_error(`${gobj_short_name(gobj)}: ${event} with no topic open`);
        return -1;
    }
    open_column_form(gobj, topic, null);
    return 0;
}

function ac_edit_column(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let topic = current_topic(gobj);
    let col = topic ? find_col(priv.model, priv.treedb_id, topic.name, kw.col) : null;

    if(refuse_if_readonly(gobj, event)) {
        return -1;
    }
    if(reload_first(gobj, event)) {
        return -1;
    }
    if(!col) {
        log_error(`${gobj_short_name(gobj)}: ${event} names no column: ${kw.col}`);
        return -1;
    }
    open_column_form(gobj, topic, col);
    return 0;
}

/***************************************************************
 *  Duplicating a column: the whole definition, a name that says
 *  it is a copy, and the form open on it. A schema is written by
 *  variations on a column far more often than from nothing.
 ***************************************************************/
function ac_duplicate_column(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let topic = current_topic(gobj);
    let col = topic ? find_col(priv.model, priv.treedb_id, topic.name, kw.col) : null;

    if(refuse_if_readonly(gobj, event)) {
        return -1;
    }
    if(reload_first(gobj, event)) {
        return -1;
    }
    if(!col) {
        log_error(`${gobj_short_name(gobj)}: ${event} names no column: ${kw.col}`);
        return -1;
    }

    let prefill = Object.assign({}, col.record);
    delete prefill.id;
    delete prefill.value;
    delete prefill.order;
    delete prefill.topics;
    prefill.__name__ = `${col.name}_copy`;

    open_column_form(gobj, topic, null, prefill);
    return 0;
}

function ac_save_column(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let topic = find_topic(priv.model, priv.treedb_id, kw.topic);
    let col = kw.creating ? null : find_col(priv.model, priv.treedb_id, kw.topic, kw.col);

    if(refuse_if_readonly(gobj, event)) {
        return -1;
    }
    if(reload_first(gobj, event, {form: "column", topic: kw.topic, col: kw.col,
                                  creating: !!kw.creating, changed: kw.changed || {}})) {
        return -1;
    }
    if(built_on_a_replaced_model(gobj, event, kw)) {
        return -1;
    }
    if(!topic || (!kw.creating && !col)) {
        log_error(`${gobj_short_name(gobj)}: ${event} names no column: ${kw.topic}.${kw.col}`);
        return -1;
    }

    let values = kw.values || {};
    if(kw.creating && empty_string(String(values.value || "").trim())) {
        mark_name_field(gobj, true);
        yui_shell_show_error(yui_shell_of(gobj), "a column needs a name", {t: t});
        return -1;
    }
    if(kw.creating && col_name_breaks_the_rule(String(values.value).trim())) {
        return refuse_bad_name(gobj, createElement2(
            ["span", {i18n: "invalid column name"}, t("invalid column name")]));
    }
    if(kw.creating && find_col(priv.model, priv.treedb_id, kw.topic, String(values.value).trim())) {
        mark_name_field(gobj, true);
        yui_shell_show_error(yui_shell_of(gobj), "that column is already there", {t: t});
        return -1;
    }
    mark_name_field(gobj, false);

    close_dialog(gobj);
    return queue_writes(gobj, [{
        op:         kw.creating ? "create" : "update",
        topic_name: T_COLS,
        record:     column_record(gobj, topic, col, values)
    }]);
}

function ac_delete_column(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let topic = current_topic(gobj);
    let col = topic ? find_col(priv.model, priv.treedb_id, topic.name, kw.col) : null;

    if(refuse_if_readonly(gobj, event)) {
        return -1;
    }
    if(reload_first(gobj, event)) {
        return -1;
    }
    if(!col) {
        log_error(`${gobj_short_name(gobj)}: ${event} names no column: ${kw.col}`);
        return -1;
    }

    return start_column_check(gobj, topic.name, col.name);
}

/***************************************************************
 *  A column deleted with values behind it: the records keep them, and
 *  no reader shows them any more. Before the confirmation, the
 *  topic's records are read (of the treedb whose schema this is, not
 *  of the system schema), a page at a time, until one holds a value in
 *  the column, the topic ends, or COLUMN_CHECK_PAGES are read; the
 *  confirmation then says which. A check that cannot be made does not
 *  stop the delete: the confirmation says so. Up to 7.25.24 the
 *  confirmation was the same with data or without.
 ***************************************************************/
function start_column_check(gobj, topic_name, col_name)
{
    let priv = gobj.priv;
    priv.column_check_seq++;
    priv.column_check = {
        seq: priv.column_check_seq, topic: topic_name, col: col_name,
        from: 1, pages: 0, scanned: 0
    };
    if(ask_column_page(gobj) < 0) {
        return confirm_column_delete(gobj, "unknown");  // Error already logged
    }
    return 0;
}

function ask_column_page(gobj)
{
    let priv = gobj.priv;
    let c = priv.column_check;
    return remote_command(gobj, "nodes", {
        service:     priv.treedb_id,
        treedb_name: priv.treedb_id,
        topic_name:  c.topic,
        from:        c.from,
        limit:       COLUMN_CHECK_PAGE
    }, {column_check: c.seq});
}

function value_is_empty(v)
{
    if(v === undefined || v === null || v === "") {
        return true;
    }
    if(Array.isArray(v)) {
        return v.length === 0;
    }
    if(is_object(v)) {
        return Object.keys(v).length === 0;
    }
    return false;
}

/*  An answer of the read: the EV_MT_COMMAND_ANSWER that carried it is
 *  the event; this decides the next page or the confirmation.  */
function column_check_answered(gobj, md, result, comment, data)
{
    let priv = gobj.priv;
    let c = priv.column_check;
    if(!c || kw_get_int(gobj, md, "column_check", 0, 0) !== c.seq) {
        log_warning(`${gobj_short_name(gobj)}: 'nodes' of a column check that is over: ignored`);
        return 0;
    }
    if(gobj_current_state(gobj) !== "ST_COLUMNS") {
        priv.column_check = null;
        log_warning(`${gobj_short_name(gobj)}: the check of column '${c.topic}.${c.col}' ` +
            `answered after the view left the columns: no delete asked`);
        return 0;
    }
    if(result < 0) {
        log_warning(`${gobj_short_name(gobj)}: cannot read '${c.topic}' to check column ` +
            `'${c.col}': ${comment}`);
        return confirm_column_delete(gobj, "unknown");
    }
    let page = is_object(data) && Array.isArray(data.data) ? data.data : null;
    if(!page) {
        log_error(`${gobj_short_name(gobj)}: 'nodes' of '${c.topic}' answered no page ` +
            `to the check of column '${c.col}'`);
        return confirm_column_delete(gobj, "unknown");
    }
    for(const record of page) {
        if(is_object(record) && !value_is_empty(record[c.col])) {
            return confirm_column_delete(gobj, "found");
        }
    }
    c.pages++;
    c.scanned += page.length;
    c.from += page.length;
    if(page.length === 0 || c.scanned >= kw_get_int(gobj, data, "total_rows", 0, 0)) {
        return confirm_column_delete(gobj, "empty");
    }
    if(c.pages >= COLUMN_CHECK_PAGES) {
        return confirm_column_delete(gobj, "capped");
    }
    if(ask_column_page(gobj) < 0) {
        return confirm_column_delete(gobj, "unknown");  // Error already logged
    }
    return 0;
}

/*  The confirmation, with what the read found: "empty" asks as always;
 *  "found", "capped" and "unknown" say what becomes of the values.  */
function confirm_column_delete(gobj, verdict)
{
    let priv = gobj.priv;
    let c = priv.column_check;
    priv.column_check = null;

    const NOTES = {
        found:   "records of this topic hold values in this column: they keep them, but no reader shows them any more",
        capped:  "the records read hold no value in this column, but not all were read: the rest may hold values that no reader will show any more",
        unknown: "the records of this topic could not be read: if they hold values in this column, they keep them, but no reader shows them any more"
    };
    const message = "delete this column?";
    let $warning = null;
    if(NOTES[verdict]) {
        let children = [
            ["p", {class: "CONFIRM_MSG yui-confirm-msg", i18n: message}, t(message)],
            ["p", {class: "SCHEMA_COLUMN_DATA_NOTE has-text-danger", i18n: NOTES[verdict]},
                t(NOTES[verdict])]
        ];
        if(verdict === "capped") {
            children.push(["p", {class: "SCHEMA_COLUMN_DATA_READ"}, [
                ["span", {i18n: "records read"}, t("records read")],
                ["span", {class: "ml-1"}, String(c.scanned)]
            ]]);
        }
        $warning = createElement2(["div", {class: "SCHEMA_COLUMN_DATA_WARNING"}, children]);
    }
    confirm_then(gobj, $warning? $warning : message, `${c.topic}.${c.col}`,
        {what: "column", topic: c.topic, col: c.col});
    return 0;
}

/***************************************************************
 *  Reordering. `order` is a field, so a drag is a write — of the
 *  rows whose place actually changed, which in a forty-column
 *  topic is two or three of them.
 ***************************************************************/
function ac_move_column(gobj, event, kw, src)
{
    let topic = current_topic(gobj);

    if(refuse_if_readonly(gobj, event)) {
        return -1;
    }
    if(reload_first(gobj, event)) {
        return -1;
    }
    if(!topic) {
        log_error(`${gobj_short_name(gobj)}: ${event} with no topic open`);
        return -1;
    }

    remember_order(gobj, topic);

    let from = kw.from;
    let to = kw.to;
    let list = topic.cols.slice();
    if(from < 0 || from >= list.length || to < 0 || to > list.length) {
        log_error(`${gobj_short_name(gobj)}: ${event} out of range: ${from} -> ${to}`);
        return -1;
    }
    let moved = list.splice(from, 1)[0];
    list.splice(from < to ? to - 1 : to, 0, moved);

    let writes = moved_orders(list).map((order) => {
        return {op: "update", topic_name: T_COLS,
                record: {id: order.id, order: order.order}};
    });
    if(writes.length === 0) {
        return 0;       /*  dropped where it already was  */
    }
    return queue_writes(gobj, writes);
}

/***************************************************************
 *  Put the columns back where they were before the dragging
 *  started. Another write, because the drag was one.
 ***************************************************************/
function ac_undo_order(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let topic = current_topic(gobj);

    if(refuse_if_readonly(gobj, event)) {
        return -1;
    }
    if(reload_first(gobj, event)) {
        return -1;
    }
    if(!topic) {
        log_error(`${gobj_short_name(gobj)}: ${event} with no topic open`);
        return -1;
    }

    let writes = undo_order_writes(gobj, topic);
    if(writes.length === 0) {
        /*  The button is not there in this case; the event can still
         *  arrive from a keyboard path. */
        log_warning(`${gobj_short_name(gobj)}: nothing to undo in ${topic.name}`);
        return 0;
    }
    /*  Spent: what it named is where the columns are about to be. */
    delete priv.order_undo[topic.id];
    return queue_writes(gobj, writes);
}

/***************************************************************
 *  Editing a topic.
 ***************************************************************/
function ac_add_topic(gobj, event, kw, src)
{
    let treedb = current_treedb(gobj);

    if(refuse_if_readonly(gobj, event)) {
        return -1;
    }
    if(reload_first(gobj, event)) {
        return -1;
    }
    if(!treedb) {
        log_error(`${gobj_short_name(gobj)}: ${event} with no treedb open`);
        return -1;
    }
    open_topic_form(gobj, treedb, null);
    return 0;
}

function ac_edit_topic(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let treedb = current_treedb(gobj);
    let topic = treedb ? find_topic(priv.model, priv.treedb_id, kw.topic) : null;

    if(refuse_if_readonly(gobj, event)) {
        return -1;
    }
    if(reload_first(gobj, event)) {
        return -1;
    }
    if(!topic) {
        log_error(`${gobj_short_name(gobj)}: ${event} names no topic: ${kw.topic}`);
        return -1;
    }
    open_topic_form(gobj, treedb, topic);
    return 0;
}

function ac_save_topic(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let treedb = current_treedb(gobj);
    let topic = kw.creating ? null : find_topic(priv.model, priv.treedb_id, kw.topic);

    if(refuse_if_readonly(gobj, event)) {
        return -1;
    }
    if(reload_first(gobj, event, {form: "topic", topic: kw.topic, col: "",
                                  creating: !!kw.creating, changed: kw.changed || {}})) {
        return -1;
    }
    if(built_on_a_replaced_model(gobj, event, kw)) {
        return -1;
    }
    if(!treedb || (!kw.creating && !topic)) {
        log_error(`${gobj_short_name(gobj)}: ${event} names no topic: ${kw.topic}`);
        return -1;
    }

    let values = kw.values || {};
    if(kw.creating) {
        let name = String(values.value || "").trim();
        if(empty_string(name)) {
            mark_name_field(gobj, true);
            yui_shell_show_error(yui_shell_of(gobj), "a topic needs a name", {t: t});
            return -1;
        }
        if(topic_name_breaks_the_rule(name)) {
            return refuse_bad_name(gobj, createElement2(
                ["span", {i18n: "invalid topic name"}, t("invalid topic name")]));
        }
        if(find_topic(priv.model, priv.treedb_id, name)) {
            mark_name_field(gobj, true);
            yui_shell_show_error(yui_shell_of(gobj), "that topic is already there", {t: t});
            return -1;
        }
        mark_name_field(gobj, false);
    }

    close_dialog(gobj);
    /*  The topic record carries the version the form asked for, so it is
     *  not raised again here — only the treedb's.  */
    return queue_writes(gobj, [{
        op:         kw.creating ? "create" : "update",
        topic_name: T_TOPICS,
        record:     topic_record(gobj, treedb, topic, values)
    }]);
}

function ac_delete_topic(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let topic = find_topic(priv.model, priv.treedb_id, kw.topic);

    if(refuse_if_readonly(gobj, event)) {
        return -1;
    }
    if(reload_first(gobj, event)) {
        return -1;
    }
    if(!topic) {
        log_error(`${gobj_short_name(gobj)}: ${event} names no topic: ${kw.topic}`);
        return -1;
    }

    confirm_then(gobj, "delete this topic and its columns?",
        `${topic.name} (${topic.cols.length})`, {what: "topic", topic: topic.name});
    return 0;
}

/***************************************************************
 *  Deleting a leftover.
 ***************************************************************/
function ac_delete_orphan(gobj, event, kw, src)
{
    if(refuse_if_readonly(gobj, event)) {
        return -1;
    }
    if(reload_first(gobj, event)) {
        return -1;
    }
    if(built_on_a_replaced_model(gobj, event, kw)) {
        return -1;
    }
    if(empty_string(kw.id)) {
        log_error(`${gobj_short_name(gobj)}: ${event} names nothing`);
        return -1;
    }
    close_dialog(gobj);
    return queue_writes(gobj, [{
        op:         "delete",
        topic_name: kw.kind === "topic" ? T_TOPICS : T_COLS,
        record:     {id: kw.id}
    }]);
}

/***************************************************************
 *  Checking, exporting, importing.
 ***************************************************************/
function ac_validate(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let treedb = current_treedb(gobj);

    if(reload_first(gobj, event)) {
        return -1;
    }

    if(!treedb) {
        log_error(`${gobj_short_name(gobj)}: ${event} with no treedb open`);
        return -1;
    }
    let findings = validate_schema(treedb, {
        written_topics: Object.keys(priv.written),
        baseline:       priv.baseline
    });
    /*  The severities are C_YUI_SCHEMA_EDITOR_I18N_KEYS; the codes are the
     *  checks' own keys, read where schema_validate.js writes them.  */
    open_report(gobj, /* i18n: C_YUI_SCHEMA_EDITOR_I18N_KEYS */ findings, treedb.id);
    if(has_errors(findings)) {
        log_warning(`${gobj_short_name(gobj)}: ${treedb.id} would be refused as it is`);
    }
    return 0;
}

function ac_export(gobj, event, kw, src)
{
    let treedb = current_treedb(gobj);

    if(reload_first(gobj, event)) {
        return -1;
    }

    if(!treedb) {
        log_error(`${gobj_short_name(gobj)}: ${event} with no treedb open`);
        return -1;
    }
    open_export(gobj, treedb);
    return 0;
}

/***************************************************************
 *  The export dialog's C / JSON switch. Its texts were composed
 *  when it opened, so it reads nothing of the model and is
 *  answered in every state: the dialog stays up through a load
 *  that fails and through a move sent by the host.
 ***************************************************************/
function ac_export_view(gobj, event, kw, src)
{
    return show_export_view(gobj, kw && kw.pane);
}

function ac_import(gobj, event, kw, src)
{
    let treedb = current_treedb(gobj);

    if(refuse_if_readonly(gobj, event)) {
        return -1;
    }
    if(reload_first(gobj, event)) {
        return -1;
    }
    if(!treedb) {
        log_error(`${gobj_short_name(gobj)}: ${event} with no treedb open`);
        return -1;
    }
    open_import(gobj, treedb);
    return 0;
}

/***************************************************************
 *  The paste, read and planned. Nothing is written here: what is
 *  shown is the plan, and the plan is what the next event runs.
 ***************************************************************/
function ac_preview_import(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let treedb = current_treedb(gobj);
    let incoming = null;

    if(reload_first(gobj, event)) {
        return -1;
    }

    if(built_on_a_replaced_model(gobj, event, kw)) {
        return -1;
    }
    if(!treedb) {
        log_error(`${gobj_short_name(gobj)}: ${event} with no treedb open`);
        return -1;
    }
    try {
        incoming = JSON.parse(String(kw.text || ""));
    } catch(e) {
        priv.import_plan = null;
        render_import_plan(gobj, {writes: [], summary: {},
            conflicts: [{code: "that is not json", topic: "", col: ""}]});
        return -1;
    }

    let plan = plan_import(treedb, incoming, {prune: !!kw.prune});
    priv.import_plan = plan;
    /*  Its writes are SCHEMA_IMPORT_I18N_KEYS; its conflicts are keys of
     *  their own, read where schema_import.js writes them.  */
    render_import_plan(gobj, /* i18n: SCHEMA_IMPORT_I18N_KEYS */ plan);
    return 0;
}

function ac_apply_import(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let plan = priv.import_plan;

    if(refuse_if_readonly(gobj, event)) {
        return -1;
    }
    if(reload_first(gobj, event)) {
        return -1;
    }
    if(built_on_a_replaced_model(gobj, event, kw)) {
        return -1;
    }
    if(!plan || plan.writes.length === 0) {
        log_error(`${gobj_short_name(gobj)}: ${event} with no plan to run`);
        return -1;
    }

    let deletes = plan_deletes(plan);
    if(deletes.length === 0) {
        return run_import(gobj);
    }
    confirm_then(gobj, "this import deletes part of the schema", `${deletes.length}`,
        {what: "import"});
    return 0;
}

/***************************************************************
 *  Run the plan the dialog showed. Reached only through
 *  EV_CONFIRMED or from an import with nothing to delete.
 ***************************************************************/
function run_import(gobj)
{
    let priv = gobj.priv;
    let plan = priv.import_plan;

    /*  Not an ERROR: a load that lands forgets the plan
     *  (ac_mt_command_answer()), and the confirmation of it may still be
     *  up. The operator's Yes
     *  is answered, not lost in the log.  */
    if(!plan) {
        log_warning(`${gobj_short_name(gobj)}: the import plan is gone`);
        yui_shell_show_error(yui_shell_of(gobj), "the import plan is gone: preview it again", {t: t});
        return -1;
    }
    close_dialog(gobj);
    priv.import_plan = null;
    return queue_writes(gobj, plan.writes.map((write) => {
        return {op: write.op, topic_name: write.topic_name, record: write.record};
    }));
}

/***************************************************************
 *  A confirmation the operator gave.
 *
 *  The dialog's answer comes back as an EVENT and not as a
 *  continuation: a deletion decided in a modal is an action like
 *  any other, and an action that never crosses the machine
 *  leaves the `machine` trace saying nothing about the one thing
 *  in this view that destroys something.
 ***************************************************************/
function ac_confirmed(gobj, event, kw, src)
{
    let priv = gobj.priv;

    if(refuse_if_readonly(gobj, event)) {
        return -1;
    }
    if(reload_first(gobj, event)) {
        return -1;
    }
    if(built_on_a_replaced_model(gobj, event, kw)) {
        return -1;
    }
    if(asked_on_another_screen(gobj, event, kw)) {
        return -1;
    }
    if(kw.what === "import") {
        return run_import(gobj);
    }
    if(kw.what === "topic") {
        let topic = find_topic(priv.model, priv.treedb_id, kw.topic);
        if(!topic) {
            log_error(`${gobj_short_name(gobj)}: ${event} names no topic: ${kw.topic}`);
            return -1;
        }
        /*  The columns first: a topic deleted with children behind it
         *  leaves them belonging to nothing.  */
        let writes = topic.cols.map((col) => {
            return {op: "delete", topic_name: T_COLS, record: {id: col.id}};
        });
        writes.push({op: "delete", topic_name: T_TOPICS, record: {id: topic.id}});
        return queue_writes(gobj, writes);
    }
    if(kw.what === "column") {
        let topic = find_topic(priv.model, priv.treedb_id, kw.topic);
        let col = topic ? find_col(priv.model, priv.treedb_id, kw.topic, kw.col) : null;
        if(!col) {
            log_error(`${gobj_short_name(gobj)}: ${event} names no column: ${kw.col}`);
            return -1;
        }
        return queue_writes(gobj, [{
            op: "delete", topic_name: T_COLS, record: {id: col.id}
        }]);
    }

    log_error(`${gobj_short_name(gobj)}: ${event} of nothing this view asked about: ${kw.what}`);
    return -1;
}




/***************************************************************
 *              FSM
 ***************************************************************/
/*---------------------------------------------*
 *          Global methods table
 *---------------------------------------------*/
const gmt = {
    mt_create:  mt_create,
    mt_start:   mt_start,
    mt_stop:    mt_stop,
    mt_destroy: mt_destroy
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

    /*  What every screen answers: where the host says we are, whether
     *  the session is up, the language, and the treedb's answers.  */
    const COMMON = [
        ["EV_MT_COMMAND_ANSWER",    ac_mt_command_answer,   null],
        ["EV_SHOW",                 ac_show,                null],
        ["EV_HIDE",                 ac_hide,                null],
        ["EV_TRANSPORT_STATE",      ac_transport_state,     null],
        ["EV_LANGUAGE_CHANGED",     ac_language_changed,    null],
        ["EV_REFRESH",              ac_refresh,             null],
        ["EV_DRAFTS",               ac_drafts,              null],
        /*  The export dialog outlives the screen it was opened from.  */
        ["EV_EXPORT_VIEW",          ac_export_view,         null],
        /*  Posted to itself: a drawing left on any screen goes a turn later.  */
        ["EV_DESTROY_DIAGRAMS",     ac_destroy_diagrams,    null]
    ];

    /*  What a treedb is open for: reading it whole, and writing it
     *  back. Legal wherever a treedb is open, which is every screen
     *  below the first one.  */
    const TREEDB_WIDE = [
        ["EV_BACK",                 ac_back,                null],
        ["EV_TOGGLE_DIAGRAM",       ac_toggle_diagram,      null],
        ["EV_VALIDATE",             ac_validate,            null],
        ["EV_EXPORT",               ac_export,              null],
        ["EV_IMPORT",               ac_import,              null],
        ["EV_PREVIEW_IMPORT",       ac_preview_import,      null],
        ["EV_APPLY_IMPORT",         ac_apply_import,        null],
        ["EV_CONFIRMED",            ac_confirmed,           null]
    ];

    /*---------------------------------------------*
     *          States
     *
     *  Each is a screen and a set of legal actions. An
     *  event arriving in the wrong one is NOT swallowed
     *  by a no-op action: the framework says so, loudly,
     *  and names the sender — which is the only reason
     *  a click is worth routing through a machine.
     *---------------------------------------------*/
    const states = [
        ["ST_IDLE", COMMON.concat([
            ["EV_CONFIRMED",        ac_confirmed_on_nothing, null]
        ])],

        ["ST_LOADING", COMMON.concat([
            ["EV_SAVE_COLUMN",      ac_wait_for_the_load,   null],
            ["EV_SAVE_TOPIC",       ac_wait_for_the_load,   null],
            ["EV_DELETE_ORPHAN",    ac_wait_for_the_load,   null],
            ["EV_PREVIEW_IMPORT",   ac_wait_for_the_load,   null],
            ["EV_APPLY_IMPORT",     ac_wait_for_the_load,   null],
            ["EV_CONFIRMED",        ac_wait_for_the_load,   null]
        ])],

        ["ST_EMPTY", COMMON.concat([
            ["EV_CONFIRMED",        ac_confirmed_on_nothing, null]
        ])],

        ["ST_TREEDBS", COMMON.concat([
            ["EV_SELECT_TREEDB",    ac_select_treedb,       null],
            ["EV_SHOW_ORPHANS",     ac_show_orphans,        null],
            ["EV_DELETE_ORPHAN",    ac_delete_orphan,       null],
            ["EV_CONFIRMED",        ac_confirmed,           null]
        ])],

        ["ST_TOPICS", COMMON.concat(TREEDB_WIDE).concat([
            ["EV_SELECT_TOPIC",     ac_select_topic,        null],
            ["EV_ADD_TOPIC",        ac_add_topic,           null],
            ["EV_EDIT_TOPIC",       ac_edit_topic,          null],
            ["EV_DELETE_TOPIC",     ac_delete_topic,        null],
            ["EV_SAVE_TOPIC",       ac_save_topic,          null]
        ])],

        ["ST_DIAGRAM", COMMON.concat(TREEDB_WIDE).concat([
            ["EV_NODE_CLICK",       ac_node_click,          null]
        ])],

        ["ST_COLUMNS", COMMON.concat(TREEDB_WIDE).concat([
            ["EV_ADD_COLUMN",       ac_add_column,          null],
            ["EV_EDIT_COLUMN",      ac_edit_column,         null],
            ["EV_DUPLICATE_COLUMN", ac_duplicate_column,    null],
            ["EV_DELETE_COLUMN",    ac_delete_column,       null],
            ["EV_SAVE_COLUMN",      ac_save_column,         null],
            ["EV_MOVE_COLUMN",      ac_move_column,         null],
            ["EV_UNDO_ORDER",       ac_undo_order,          null]
        ])],

        /*  A write, or a plan of them, in flight. Only the answers and
         *  the host are heard: every other action would be computed
         *  against a model the answer still in the air is about to
         *  change.  */
        ["ST_SAVING", COMMON.filter((a) => a[0] !== "EV_REFRESH").concat([
            ["EV_REFRESH",          ac_refresh_after_the_writes, null]
        ])]
    ];

    /*---------------------------------------------*
     *          Events
     *---------------------------------------------*/
    const event_types = [
        /*  From the backend. PUBLIC, or the ievent drops it before this
         *  gclass is reached.  */
        ["EV_MT_COMMAND_ANSWER",    event_flag_t.EVF_PUBLIC_EVENT],

        /*  From the host.  */
        ["EV_SHOW",                 0],
        ["EV_HIDE",                 0],
        ["EV_TRANSPORT_STATE",      0],
        ["EV_LANGUAGE_CHANGED",     0],
        ["EV_REFRESH",              0],
        ["EV_DRAFTS",               0],

        /*  From this view's own screens.  */
        ["EV_SELECT_TREEDB",        0],
        ["EV_SELECT_TOPIC",         0],
        ["EV_BACK",                 0],
        ["EV_TOGGLE_DIAGRAM",       0],
        ["EV_SHOW_ORPHANS",         0],
        ["EV_DELETE_ORPHAN",        0],
        ["EV_ADD_TOPIC",            0],
        ["EV_EDIT_TOPIC",           0],
        ["EV_DELETE_TOPIC",         0],
        ["EV_SAVE_TOPIC",           0],
        ["EV_ADD_COLUMN",           0],
        ["EV_EDIT_COLUMN",          0],
        ["EV_DUPLICATE_COLUMN",     0],
        ["EV_DELETE_COLUMN",        0],
        ["EV_SAVE_COLUMN",          0],
        ["EV_MOVE_COLUMN",          0],
        ["EV_UNDO_ORDER",           0],
        ["EV_VALIDATE",             0],
        ["EV_EXPORT",               0],
        ["EV_EXPORT_VIEW",          0],
        ["EV_IMPORT",               0],
        ["EV_PREVIEW_IMPORT",       0],
        ["EV_APPLY_IMPORT",         0],
        ["EV_CONFIRMED",            0],

        /*  From the drawing, which is a child of this gobj.  */
        ["EV_NODE_CLICK",           0],

        /*  To itself: the drawings left, destroyed a turn later.  */
        ["EV_DESTROY_DIAGRAMS",     0],

        /*  Outwards. The host mirrors the position into the url and
         *  carries the write up to whoever owns the Apply — both are
         *  optional, so neither warns when nobody listens.  */
        ["EV_POSITION_CHANGED",     event_flag_t.EVF_OUTPUT_EVENT|
                                    event_flag_t.EVF_NO_WARN_SUBS],
        ["EV_RECORD_WRITTEN",       event_flag_t.EVF_OUTPUT_EVENT|
                                    event_flag_t.EVF_NO_WARN_SUBS],
        ["EV_SCHEMA_CHECKED",       event_flag_t.EVF_OUTPUT_EVENT|
                                    event_flag_t.EVF_NO_WARN_SUBS]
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
function register_c_yui_schema_editor()
{
    return create_gclass(GCLASS_NAME);
}

export {
    register_c_yui_schema_editor,
    /*  Exported for its test: the rule that decides whether a topic still
     *  owes a version bump, which is asked in two places.  */
    topic_is_draft,
    /*  Exported for their test: the options and the value of a form
     *  control are names from the schema, data, never markup.  */
    select_input,
    textarea_input,
};

/***********************************************************************
 *          c_yui_shell.js
 *
 *      C_YUI_SHELL — Declarative app shell.
 *
 *      Parses a JSON config to build:
 *          - Layers (z-stacked): base, overlay, popup, modal, notification, loading
 *            (the overlay holds the WINDOW layer, where the windows live,
 *            under the drawer: yui_shell_window_layer())
 *          - Zones (inside base layer): top, top-sub, left, center, right,
 *            bottom-sub, bottom
 *          - Menus (primary + submenus) rendered via C_YUI_NAV — one nav
 *            instance per zone hosting the menu
 *          - Stages: zones declared to host routed view gobjs (typ. center)
 *
 *      Each menu item's `target` declares which gclass to instantiate (or
 *      gobj to reuse) in which stage. Navigating = show the target gobj's
 *      $container in its stage, hide the previous one. Lifecycle per item
 *      decides when the gobj is created/destroyed.
 *
 *      A primary item with `submenu.index` gets a section-index landing:
 *      its own route mounts the submenu as a "cards" C_YUI_NAV in the
 *      stage instead of redirecting to the default child (see
 *      shell_section_index.js for the contract).
 *
 *      Hash-based 2-level routing (#/primary/secondary). No dependency on
 *      C_YUI_ROUTING.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
/* global window, document */

import {
    SDATA, SDATA_END, data_type_t, event_flag_t, gclass_flag_t,
    gclass_create, log_error, log_warning,
    gobj_create, gobj_destroy,
    gobj_start, gobj_stop, gobj_stop_children, gobj_stop_tree,
    gobj_parent,
    gobj_gclass_name,
    gobj_publish_event,
    gobj_send_event,
    gobj_subscribe_event,
    gobj_read_attr, gobj_read_pointer_attr, gobj_write_attr,
    createElement2, empty_string, is_object, is_array, is_string,
    refresh_language,
    is_gobj,
    gobj_has_event,
    gobj_has_attr,
    gobj_short_name,
    gobj_is_destroying,
    gobj_post_event,
    kw_get_local_storage_value,
    kw_set_local_storage_value,
} from "@yuneta/gobj-js";

import {NAV_MODES, is_nav_mode} from "./node_tree_model.js";

import {
    BULMA_BP_ORDER,
    breakpoints_from_expr,
    bulma_hidden_class,
} from "./shell_show_on.js";

import {
    activate_focus_trap_on,
    focus_trap_panel,
} from "./shell_focus_trap.js";
import {escape_is_taken} from "./escape_taken.js";

import {
    classify_toolbar_item,
    validate_toolbar_item,
    shown_dropdown_items,
} from "./shell_toolbar_helpers.js";

import { resolve_route, normalize_route } from "./route_resolver.js";
import {
    checked_nav_back,
    nav_back_of_state,
    same_nav_back,
    state_with_nav_back,
} from "./nav_back.js";
import { text_node } from "./yui_text.js";
import {
    badge_node, badge_tone, badge_text, paint_badge, name_control_with_badge,
} from "./yui_badge.js";
import { build_nav_map } from "./route_map_model.js";
import { css_string } from "./yui_selector.js";
import {
    section_index_target,
    secondary_nav_renders,
} from "./shell_section_index.js";

/***************************************************************
 *              Constants
 ***************************************************************/
const GCLASS_NAME = "C_YUI_SHELL";

/*  The shells alive on the page, in the order they were built. The
 *  LAST one is the fallback of yui_shell_of() when the caller is not
 *  a shell descendant (e.g. a floating C_YUI_WINDOW parented to the
 *  app gobj). Real apps have exactly one shell; tests that create
 *  several get the most recent. A list, not one pointer: with two
 *  alive, destroying the last left the fallback EMPTY, and the
 *  windows it held went to the body -- above the dialogs of the shell
 *  that remained -- up to 7.26.41. They go to that shell now. */
let __live_shells__ = [];

/*  The shell whose overlays are being closed because it stops, while
 *  they close: their close paths run inside it (yui_shell_unpark_route
 *  reads it).  */
let __retiring_shell__ = null;

/*  The session-history entries a stopped shell left behind, by their
 *  navigation key (the Navigation API's, which a replaceState keeps):
 *  the markers of its overlays and the action entries of its `stay`
 *  routes. They are dead -- nothing closes or opens on them any more --
 *  and the next shell takes them off with ONE history.go(-n) at its
 *  start, heard by its own expected_pops, and goes on over them when a
 *  Back or Forward of the reader's lands on them (retire_dead_entries()).
 *  A key stays here while its entry exists, and leaves when a live shell
 *  makes the entry its own again. A stopped shell moves no history: it
 *  would not hear the landing.  */
let __dead_entries__ = new Set();

/*  A history.back() of a shell that stopped before it landed. Nothing
 *  hears it but a passive count; a shell started meanwhile adopts it,
 *  so its own markers wait for that landing (adopt_orphan_back()).  */
let __orphan_back__ = null;

/*  The gobjs that keep DOM in a shell's layers without being its
 *  children: a C_YUI_WINDOW parented to the app, the dock of
 *  C_YUI_WINDOW_MANAGER. Each is sent EV_SHELL_CHANGED when a shell is
 *  built or destroyed (yui_shell_watch_changes()), because the place
 *  it lives in belongs to a shell that it outlives. A list of the
 *  module, not of a shell: the gobj is there BEFORE the next shell
 *  exists, and it has to be told when that one is built.  */
let __shell_watchers__ = [];

/*  The z-order of the windows (yui_shell_raise_window()): ONE counter
 *  for every window of the page, docked or not.  */
let __window_z__ = 10;

/*  Zones rendered inside the base layer. */
const ZONE_IDS = ["top", "top-sub", "left", "center", "right", "bottom-sub", "bottom"];

/*  Global stacking layers. */
const LAYER_DEFS = [
    ["base",         1  ],
    ["overlay",      15 ],
    ["popup",        20 ],
    ["modal",        99 ],
    ["notification", 120],
    ["loading",      150]
];

/***************************************************************
 *              Attrs
 ***************************************************************/
const attrs_table = [
SDATA(data_type_t.DTP_POINTER,  "subscriber",     0,  null,  "Subscriber of output events"),

SDATA(data_type_t.DTP_JSON,     "config",         0,  null,  "Shell declarative config (zones, menu, stages, toolbar)"),
SDATA(data_type_t.DTP_STRING,   "default_route",  0,  "",    "Fallback route if hash is empty"),
SDATA(data_type_t.DTP_STRING,   "current_route",  0,  "",    "Current active route"),
SDATA(data_type_t.DTP_BOOLEAN,  "remember_section_position", 0, false, "A menu click returns to the last position visited inside that section"),
SDATA(data_type_t.DTP_BOOLEAN,  "use_hash",       0,  true,  "Bind navigation to window.location.hash"),
SDATA(data_type_t.DTP_POINTER,  "mount_element",  0,  null,  "HTMLElement to mount shell into (default: document.body)"),

SDATA(data_type_t.DTP_POINTER,  "$container",     0,  null,  "Root HTMLElement of the shell"),
SDATA_END()
];

let PRIVATE_DATA = {
    zones:           {},
    layers:          {},
    /*  The windows' stacking context, inside the overlay layer: see
     *  build_ui() and yui_shell_window_layer().  */
    window_layer:    null,
    stages:          {},
    navs:            [],
    item_index:      {},
    /*  Menu item id -> {badge, badge_tone}: what yui_shell_set_nav_item_badge()
     *  said last for that id.  It wins over the item's own `badge`, and
     *  every nav the shell creates is handed it (`badges`), so a nav built
     *  or rebuilt after the call draws it too.  */
    nav_badges:      {},
    /*  The live region a changed badge is said in (announce_badge()).  */
    badge_status:    null,
    /*  What this turn of the loop said in it: [{source, message}], in
     *  the order the changes came, and whether the EV_CLOSE_BADGE_NEWS
     *  that ends the turn is posted (announce_badge()).  */
    badge_news:      [],
    badge_news_closing: false,
    /*  Parent item id -> the items yui_shell_set_submenu() put in place:
     *  menu items as much as the declared ones (nav_item_of).  */
    dynamic_items:   {},
    /*  Section route -> last position visited inside it.  Mirrors the
     *  url for the duration of the page; see remember_position(). */
    section_pos:     {},
    /*  The routes visited, newest last, bounded -- for "where did the
     *  reader leave this subtree" (yui_shell_last_route_under). Same
     *  nature as section_pos: a mirror of the url, for the page.  */
    route_mru:       [],
    /*  Sub-route contributor registry (ROUTING.md): a mounted view
     *  declares the deep, view-owned children of its base route
     *  (topics, /info, /schema, focus topics — subpaths that are NOT
     *  declared routes) so the site map can show the full tree. Keyed
     *  by base route → ordered [{route,label,icon,children?}]. */
    sub_routes:      {},
    /*  Event → handler GClass(es) registry (ROUTING.md): a gclass that
     *  handles a toolbar/account action event self-declares so the site
     *  map can show WHERE the action is implemented. Keyed by event name
     *  → array of gclass names. */
    event_handlers:  {},
    hash_handler:    null,
    keydown_handler: null,
    /*  Escape priority chain: array of { layer, handler, teardown }.  Each
     *  interactive overlay (drawer today, modal/popup tomorrow)
     *  pushes its close handler when it opens and pops it when
     *  it closes.  Escape calls the top handler only — LIFO. */
    escape_stack:    [],
    /*  The order of the last entry pushed: every entry carries its
     *  own (`seq`), so a window can tell an overlay opened after it
     *  (yui_shell_escape_order). */
    escape_seq:      0,
    /*  Overlay history integration (Back button ↔ modals/windows).
     *  Each history-participating overlay (modal, floating window)
     *  pushes a { id, close } record here when it opens, plus a
     *  synthetic browser-history entry (pushState).  The browser Back
     *  button then closes the TOP overlay instead of navigating; and
     *  an overlay dismissed by any other path (X, Escape, backdrop,
     *  code) retires its history entry via history.back().  Gated on
     *  `use_hash` — see push_overlay_history / overlay_dismissed. */
    overlay_stack:   [],
    /*  Count of history.back() calls WE issued to retire a dismissed
     *  overlay; the popstate they trigger is expected and ignored. */
    expected_pops:   0,
    /*  The hash those history.back() calls were issued on: a back() of
     *  ours steps off a marker and lands on the SAME hash. A landing on
     *  another hash means the browser dropped ours (a navigation in the
     *  same turn cancels a queued traversal), see drop_expected_pops(). */
    expected_pop_hash: "",
    /*  Overlays registered while one of those history.back() calls is
     *  still in flight: their marker is pushed once it has landed.  */
    pending_markers: [],
    /*  The hash the shell last saw, to tell a traversal that moved it
     *  (a hashchange is queued behind its popstate) from one that did
     *  not.  */
    last_hash:       "",
    /*  The waiting markers are pushed by the queued hashchange, after
     *  its navigation, not by the popstate that dropped our back().  */
    markers_after_hashchange: false,
    /*  A position (hash) to put back when our back() lands under a
     *  marker a replace navigation had moved, and the hashchange of
     *  that landing, which must not navigate.  */
    restore_hash:    "",
    skip_hash:       "",
    /*  A route pushed (yui_shell_navigate) while a back() of ours was in
     *  flight: it is navigated once the back() is over, or the traversal
     *  would run from it and undo it.  */
    deferred_route:  "",
    /*  The way back that route declares (nav_back.js), null for none.  */
    deferred_back:   null,
    /*  Bounds the wait for that back(): one that never lands must not
     *  hold every later navigation for ever.  */
    deferred_timer:  null,
    /*  The overlays whose back() is in flight, and -- once the wait for
     *  them is given up -- what to say if one lands after all.  */
    expected_pop_ids: [],
    given_up:        null,
    /*  The navigation keys of the entries this shell made: its overlay
     *  markers and the action entries of its `stay` routes. Dead once
     *  it stops (__dead_entries__).  */
    own_entries:     [],
    /*  The index of the entry a traversal comes FROM, told by the
     *  Navigation API's currententrychange before its popstate: which
     *  way a reader's traversal goes over dead entries.  */
    traverse_from:   -1,
    /*  The hash a traversal of the session history (Back, Forward)
     *  landed on, until the hashchange that follows it navigates:
     *  that route is a place the reader saw (`from_history`).  */
    history_hash:    "",
    /*  The route being navigated is an entry of the session history:
     *  set by the traversal's hashchange and by the first route of a
     *  reloaded page, taken by navigate_to() at its entry for the
     *  EV_ROUTE_CHANGED of that route alone (a redirect gives false).  */
    route_from_history: false,
    /*  The way back declared by the navigation that brought the reader
     *  to `current_route` (nav_back.js), null for none: a mirror of the
     *  state of its entry, for an entry of the same page made later.  */
    nav_back:        null,
    entry_change_handler: null,
    popstate_handler: null,
    /*  Avatar item support — every toolbar item with type:"avatar"
     *  registers its <span> here so refresh_avatars() can repaint
     *  the initials when the host (the app) calls
     *  yui_shell_set_avatar_provider() / yui_shell_refresh_avatars().
     *  The provider is a () => string callback owned by the host. */
    avatar_provider: null,
    avatar_nodes:    [],
    /*  Optional i18n translator (t-function) the host registers via
     *  yui_shell_set_translator().  The host translates the static
     *  shell tree by calling refresh_language($container, t) once,
     *  but LAZILY-built DOM (the toolbar dropdown panel) is mounted
     *  on the popup layer, OUTSIDE $container, AFTER that call — so
     *  it would never be translated.  When a translator is set the
     *  shell re-applies it to each freshly built panel. */
    translator:      null,
    /*  Connection-indicator support — every toolbar item with
     *  type:"connection" registers its dot <span> here so
     *  yui_shell_set_connection_state(shell, bool) can repaint the
     *  backend-connected state.  State is host/event-driven (unlike
     *  the avatar provider it is a setter, not a pull callback). */
    conn_nodes:      [],
    /*  The last state yui_shell_set_connection_state() was told, null
     *  while nobody told it anything: EV_CONNECTION_STATE goes out on an
     *  EDGE, not on every call.  */
    connected:       null,
    /*  The entries of the toolbar's dropdowns that the app hid: a Map,
     *  id of the toolbar item -> Set of ids of entries
     *  (yui_shell_set_dropdown_entry_shown).  */
    hidden_entries:  null,
    /*  Currently open toolbar dropdown panel, if any.  Tracked here
     *  so a second click on any trigger (or programmatic close) can
     *  tear down the previous one through the same code path. */
    active_dropdown: null
};

let __gclass__ = null;




                    /******************************
                     *      Framework Methods
                     ******************************/




/***************************************************************
 *          Framework Method: Create
 ***************************************************************/
function mt_create(gobj)
{
    /*
     *  SERVICE subscription model
     */
    const subscriber = gobj_read_pointer_attr(gobj, "subscriber");
    if(subscriber) {
        gobj_subscribe_event(gobj, null, {}, subscriber);
    }

    __live_shells__.push(gobj);
    gobj.priv.hidden_entries = new Map();

    build_ui(gobj);

    /*  A window left in the body by a shell that went (a logout), or
     *  created while there was none, lives in THIS shell from now on:
     *  in its window layer, under its dialogs and toasts again.  */
    tell_shell_watchers(gobj);
}

/***************************************************************
 *          Framework Method: Start
 ***************************************************************/
function mt_start(gobj)
{
    let config = gobj_read_attr(gobj, "config") || {};
    let priv = gobj.priv;

    /*  Validate the declarative config before anything reads it. This is a
     *  system boundary (app-supplied JSON); validation makes shape errors
     *  visible loudly instead of producing a half-built shell. */
    if(!validate_config(config)) {
        let $base = priv.layers && priv.layers.base;
        if($base) {
            $base.appendChild(createElement2(
                ["div", {class: "notification is-danger m-4"},
                    ["p", {}, "C_YUI_SHELL: invalid config — see browser console for details"]
                ]
            ));
        }
        return -1;
    }

    /*  Declarative sugar over the attr, which stays the runtime truth:
     *  an app can flip it later without rebuilding the shell. */
    let shell_cfg = config.shell || {};
    if(typeof shell_cfg.remember_section_position === "boolean") {
        gobj_write_attr(gobj, "remember_section_position",
            shell_cfg.remember_section_position);
    }

    build_item_index(gobj, config);
    instantiate_menus(gobj, config);
    /*  The app's shell declaration: its toolbar's keys are read there  */
    build_toolbar(gobj, /* i18n: data */ config);

    /*  lifecycle: "eager" — preinstantiate views that must exist from boot. */
    preinstantiate_eager_views(gobj);

    if(gobj_read_attr(gobj, "use_hash")) {
        priv.last_hash = window.location.hash;
        priv.hash_handler = () => {
            let p = gobj.priv;
            if(!p) {
                return;
            }
            let markers_now = p.markers_after_hashchange;
            p.markers_after_hashchange = false;
            if(p.skip_hash && window.location.hash === p.skip_hash) {
                /*  The hashchange of an expected landing whose position
                 *  was put back (see on_traversal): the route did not
                 *  change, there is nothing to navigate to.  */
                p.skip_hash = "";
                p.history_hash = "";
                p.last_hash = window.location.hash;
                if(markers_now) {
                    push_pending_markers(gobj);
                }
                return;
            }
            p.skip_hash = "";
            if(p.expected_pops > 0 &&
                    window.location.hash !== p.expected_pop_hash) {
                drop_expected_pops(gobj);   // a back() of ours never landed
                markers_now = true;
            }
            let from_history = !empty_string(p.history_hash) &&
                p.history_hash === window.location.hash;
            p.history_hash = "";
            let route = hash_to_route(window.location.hash);
            if(!empty_string(route)) {
                navigate_browser_route(gobj, route, from_history);
            }
            p.last_hash = window.location.hash;
            if(markers_now) {
                /*  After the navigation: an overlay it drained gets no
                 *  marker, a kept one gets it on the hash it now lives on. */
                push_pending_markers(gobj);
            }
        };
        window.addEventListener("hashchange", priv.hash_handler);

        /*  Back button ↔ overlays.  A synthetic overlay history entry
         *  keeps the same hash, so Back over it fires popstate WITHOUT a
         *  hashchange: close the top overlay and consume the event.  A
         *  real route Back changes the hash and is handled by hash_handler
         *  above. */
        priv.popstate_handler = (ev) => {
            let p = gobj.priv;
            if(!p) {
                return;
            }
            note_late_landing(gobj, ev);
            let from = p.traverse_from;
            p.traverse_from = -1;
            /*  Only a traversal lands on an entry that exists: a push
             *  (a link) fires popstate too, on a new one.  */
            p.history_hash = (from >= 0)? window.location.hash : "";
            /*  A traversal that moved the hash is followed by a
             *  hashchange, QUEUED: it runs after this handler, and it is
             *  the one that navigates (and drains).  */
            let hash_moved = window.location.hash !== p.last_hash;
            if(p.expected_pops === 0 && from >= 0 &&
                    retire_dead_entries(gobj, from, hash_moved)) {
                /*  A Back or Forward of the reader's onto dead entries
                 *  goes on over them: what it lands on is not this one.  */
                if(!p.skip_hash) {
                    p.last_hash = window.location.hash;
                }
                return;
            }
            if(p.expected_pops > 0 &&
                    window.location.hash !== p.expected_pop_hash) {
                /*  Not the landing of ours: it was dropped. Whatever
                 *  this traversal is, it is handled as any other, and
                 *  the overlays that waited get their markers AFTER it:
                 *  pushed first, the waiting top had a marker the
                 *  traversal then took as "stepped off" -- it was closed
                 *  and its marker left orphaned. When the hash moved,
                 *  "after it" is after the hashchange's navigation: a
                 *  marker pushed here for an overlay that navigation then
                 *  drains is left orphaned too.  */
                drop_expected_pops(gobj);
                on_traversal(ev);
                if(hash_moved) {
                    p.markers_after_hashchange = true;
                } else {
                    push_pending_markers(gobj);
                }
                p.last_hash = window.location.hash;
                return;
            }
            on_traversal(ev);
            if(!p.skip_hash) {
                p.last_hash = window.location.hash;
            }
        };
        let on_traversal = (ev) => {
            let p = gobj.priv;
            if(p.expected_pops > 0) {
                /*  A history.back() we issued to retire a dismissed
                 *  overlay — the teardown already happened. */
                p.expected_pops--;
                if(p.expected_pops === 0) {
                    if(p.restore_hash && p.restore_hash !== window.location.hash) {
                        /*  The marker had moved to another hash (a replace
                         *  navigation wrote the view's position on it) and
                         *  the back() landed on the entry under it, on the
                         *  old one: put the position back, and let its
                         *  hashchange pass -- re-navigating would lose it. */
                        try {
                            window.history.replaceState(window.history.state, "", p.restore_hash);
                            p.skip_hash = p.restore_hash;
                            p.last_hash = p.restore_hash;
                        } catch(e) {
                            log_warning(`C_YUI_SHELL: restoring '${p.restore_hash}' failed: ${e}`);
                        }
                    }
                    p.restore_hash = "";
                    if(retire_dead_entries(gobj)) {
                        return;     // the markers wait for that landing too
                    }
                    push_pending_markers(gobj);
                }
                return;
            }
            if(p.overlay_stack.length === 0) {
                return;
            }
            let top = p.overlay_stack[p.overlay_stack.length - 1];
            if(top.marker_pending || top.no_marker) {
                /*  It has no marker (yet): no traversal can step off it.  */
                return;
            }
            /*  Did this traversal step OFF the top overlay's marker?
             *  That is the only landing that closes it, and the marker's
             *  OWN hash is what says so: pushState() with no URL keeps
             *  the current one, so stepping off a marker always lands on
             *  the marker's hash.  A landing on any OTHER hash is a route
             *  traversal (fragment pushes fire popstate too) and belongs
             *  to the hashchange handler — navigate_to() closes the
             *  transient overlays when the RESTING route changes, so a
             *  subpath move keeps them open.
             *
             *  Compare against the MARKER's hash, never against the
             *  resting route's: an action route (ROUTING.md §7.1) is
             *  transient — `current_route` stays on the underlying
             *  resting view while the URL sits on the action route — so
             *  a `stay` modal's marker legitimately lives on a hash that
             *  is NOT the resting one, and matching on the resting route
             *  left Back unable to close it. */
            if(window.location.hash !== top.hash &&
                    window.location.hash !== top.below_hash) {
                /*  Neither the marker's own hash nor the hash of the
                 *  entry under it: a route traversal. (Under it: a
                 *  replace navigation moved the marker's hash after it
                 *  was pushed, and stepping off it lands on the entry
                 *  below, on the hash it had.)  */
                return;
            }
            /*  Which entry did it land ON? Only the entry the top's marker
             *  was pushed over steps off it, and push_overlay_marker()
             *  stamped that one with the top's id ({__yui_below__: id}).
             *  Any other landing keeps the overlay open:
             *    - a fresh entry, no state: a push (a link,
             *      `location.hash = ...`) fires popstate too;
             *    - the top's OWN marker (a Back from an entry pushed above
             *      it);
             *    - a dead marker (Forward onto an overlay closed by its
             *      button, a Back onto one a navigation drained), or a
             *      marker of another page load;
             *    - an entry stamped for ANOTHER overlay: stamps stay on
             *      their entries, and a stale one is not this marker's
             *      floor.  */
            let st = ev && ev.state;
            if(!st || st.__yui_below__ !== top.id) {
                return;
            }
            p.overlay_stack.pop();
            forget_overlay_escape(gobj, top);
            try {
                top.close();
            } catch(e) {
                log_warning(`C_YUI_SHELL: overlay close on Back failed: ${e}`);
            }
            if(typeof top.below_hash === "string" && top.hash !== top.below_hash &&
                    window.location.hash === top.below_hash) {
                /*  A replace navigation had written the view's position
                 *  on the marker, and stepping off it landed on the entry
                 *  under it, on the old hash: put the position back, and
                 *  let the hashchange of this landing pass -- Back closed
                 *  the panel, it did not move the view.  */
                try {
                    window.history.replaceState(window.history.state, "", top.hash);
                    p.skip_hash = top.hash;
                    p.last_hash = top.hash;
                } catch(e) {
                    log_warning(`C_YUI_SHELL: restoring '${top.hash}' failed: ${e}`);
                }
            }
        };
        window.addEventListener("popstate", priv.popstate_handler);
        let nav = window.navigation;
        if(nav && typeof nav.addEventListener === "function") {
            priv.entry_change_handler = (ev) => {
                let p = gobj.priv;
                if(!p) {
                    return;
                }
                p.traverse_from = (ev && ev.navigationType === "traverse" && ev.from &&
                    typeof ev.from.index === "number")? ev.from.index : -1;
            };
            nav.addEventListener("currententrychange", priv.entry_change_handler);
        }
        keep_dead_entries_across_reload();
        adopt_orphan_back(gobj);
    }

    /*  Global Escape: route to the top handler of the escape stack,
     *  not to a hardcoded "close all drawers".  Modals and popups
     *  push themselves on top of drawers, so Escape closes them
     *  first; second Escape closes the drawer underneath; etc.
     *  An Escape that what it was typed in took first is not the
     *  overlay's (escape_is_taken()): up to 7.26.42 one typed in a
     *  table cell being edited closed the whole dialog.  */
    priv.keydown_handler = ev => {
        if(ev.key !== "Escape" && ev.keyCode !== 27) {
            return;
        }
        if(priv.escape_stack.length === 0) {
            return;
        }
        if(escape_is_taken(ev)) {
            take_back_focus(ev);
            return;
        }
        let top = priv.escape_stack[priv.escape_stack.length - 1];
        ev.preventDefault();
        ev.stopPropagation();
        top.handler();
    };
    window.addEventListener("keydown", priv.keydown_handler);

    let initial = hash_to_route(window.location.hash);
    /*  Only a route that the entry holds is a place the reader saw: the
     *  default route of an entry with no hash is one that code chose.  */
    let from_hash = !empty_string(initial);
    if(empty_string(initial)) {
        initial = gobj_read_attr(gobj, "default_route") ||
                  (config.shell && config.shell.stages && config.shell.stages.main &&
                      config.shell.stages.main.default_route) || "";
    }
    if(!empty_string(initial)) {
        navigate_browser_route(gobj, initial, from_hash && reloaded_on_this_entry());
    } else {
        /*  No hash, no default_route, no stage default: tell the user loudly. */
        show_stage_placeholder(
            gobj, "main",
            "C_YUI_SHELL: no route to display (empty hash, no default_route, " +
            "no stages.main.default_route)"
        );
        log_error(
            "C_YUI_SHELL: no initial route — set default_route, " +
            "shell.stages.<name>.default_route, or navigate via hash"
        );
    }

    /*  After the first route, which reads the URL now (a stop rewrote
     *  it in place, yui_shell_unpark_route): the traversal is
     *  asynchronous, and the position is put back where it lands.  */
    if(priv.popstate_handler) {
        retire_dead_entries(gobj);
    }
}

/***************************************************************
 *          Framework Method: Stop
 ***************************************************************/
function mt_stop(gobj)
{
    let priv = gobj.priv;
    if(!priv) {
        return 0;
    }

    /*  Tear down every overlay that was open at stop time -- drawers,
     *  modals, questions, the toolbar dropdown -- so no focus trap,
     *  document-level listener or escape-stack entry outlives the
     *  shell. */
    retire_overlays(gobj);
    close_toolbar_dropdown(gobj);
    if(priv.popstate_handler) {
        hand_over_history(gobj);
    }

    if(priv.hash_handler) {
        window.removeEventListener("hashchange", priv.hash_handler);
        priv.hash_handler = null;
    }
    if(priv.popstate_handler) {
        window.removeEventListener("popstate", priv.popstate_handler);
        priv.popstate_handler = null;
    }
    if(priv.entry_change_handler) {
        let nav = window.navigation;
        if(nav && typeof nav.removeEventListener === "function") {
            nav.removeEventListener("currententrychange", priv.entry_change_handler);
        }
        priv.entry_change_handler = null;
    }
    priv.traverse_from = -1;
    priv.history_hash = "";
    priv.route_from_history = false;
    /*  Nothing listens for the landings any more. An overlay that
     *  waited for one gets no marker: it says so, so neither a later
     *  dismissal retires one nor a traversal waits for it.  */
    for(let entry of priv.pending_markers) {
        entry.marker_pending = false;
        entry.no_marker = true;
    }
    priv.expected_pops = 0;
    priv.expected_pop_hash = "";
    priv.pending_markers = [];
    priv.markers_after_hashchange = false;
    priv.restore_hash = "";
    priv.skip_hash = "";
    priv.deferred_route = "";
    priv.deferred_back = null;
    priv.nav_back = null;
    clear_deferred_timer(gobj);
    priv.expected_pop_ids = [];
    priv.given_up = null;
    if(priv.keydown_handler) {
        window.removeEventListener("keydown", priv.keydown_handler);
        priv.keydown_handler = null;
    }

    for(let nav of priv.navs) {
        try {
            gobj_stop(nav);
            gobj_destroy(nav);
        } catch(e) {
            log_warning(`C_YUI_SHELL: stop/destroy nav failed: ${e}`);
        }
    }
    priv.navs = [];

    for(let name in priv.stages) {
        let st = priv.stages[name];
        for(let route in st.items) {
            let g = st.items[route];
            try {
                gobj_stop_tree(g);  // with what the view left open: a window
                gobj_destroy(g);
            } catch(e) {
                log_warning(`C_YUI_SHELL: stop/destroy view '${route}' failed: ${e}`);
            }
        }
        st.items = {};
        st.active_route = null;
    }

    /*  Whatever else the shell hosts — the site map window — stops
     *  with it, or destroying the shell destroys a RUNNING gobj.  */
    gobj_stop_children(gobj);
}

/***************************************************************
 *          Framework Method: Destroy
 ***************************************************************/
function mt_destroy(gobj)
{
    /*  Defensive: tests sometimes call gobj_destroy without a prior
     *  gobj_stop.  In normal lifecycle mt_stop already closed the
     *  dropdown; calling close_toolbar_dropdown here is idempotent
     *  (it returns early when nothing is open) and prevents a
     *  dangling document mousedown listener / escape-stack entry
     *  when stop is skipped. The other overlays the same way.  */
    retire_overlays(gobj);
    close_toolbar_dropdown(gobj);

    let live_idx = __live_shells__.indexOf(gobj);
    if(live_idx >= 0) {
        __live_shells__.splice(live_idx, 1);
    }

    let $container = gobj_read_attr(gobj, "$container");
    if($container && $container.parentNode) {
        $container.parentNode.removeChild($container);
    }

    /*  Its layers go with it, and what lives there without being its
     *  child does not: the developer window, a window of the app, the
     *  dock. Since 7.26.31 a window with no `$parent` lives in this
     *  shell, so a logout that destroyed the shell left such a window
     *  alive with its DOM detached, and the next shell never placed it
     *  again -- invisible, and the first click on its menu entry closed
     *  the invisible one. Told now -- with this shell out of
     *  `__live_shells__`, so the place they find is the shell that
     *  remains (the body when none does), and with the $container
     *  still readable, so each can tell whether it was inside.  */
    tell_shell_watchers(gobj);

    gobj_write_attr(gobj, "$container", null);
}




                    /***************************
                     *      Local Methods
                     ***************************/




/************************************************************
 *  Validate the declarative config (system boundary: app JSON).
 *
 *  Reports every missing/wrong field via log_error so a malformed
 *  config fails loudly instead of producing an empty/broken shell.
 *  Returns true iff the config is structurally usable.
 ************************************************************/
function validate_config(config)
{
    let ok = true;

    if(!is_object(config)) {
        log_error("C_YUI_SHELL: config must be a JSON object");
        return false;
    }
    if(!is_object(config.shell)) {
        log_error("C_YUI_SHELL: config.shell is missing or not an object");
        return false;
    }

    let shell_cfg = config.shell;
    if(shell_cfg.zones !== undefined && !is_object(shell_cfg.zones)) {
        log_error("C_YUI_SHELL: config.shell.zones must be an object");
        ok = false;
    }
    if(shell_cfg.stages !== undefined && !is_object(shell_cfg.stages)) {
        log_error("C_YUI_SHELL: config.shell.stages must be an object");
        ok = false;
    }

    let zones_cfg = is_object(shell_cfg.zones) ? shell_cfg.zones : {};
    /*  host syntax: must be one of "toolbar", "menu.<id>", "stage.<id>". */
    let HOST_RE = /^(?:toolbar|menu\.\S+|stage\.\S+)$/;
    for(let zid in zones_cfg) {
        if(ZONE_IDS.indexOf(zid) < 0) {
            log_error(
                `C_YUI_SHELL: unknown zone '${zid}' in config.shell.zones; ` +
                `valid zones: ${ZONE_IDS.join(", ")}`
            );
            ok = false;
            continue;
        }
        let z = zones_cfg[zid];
        if(z && typeof z.host === "string" && z.host.length > 0 &&
                !HOST_RE.test(z.host))
        {
            log_error(
                `C_YUI_SHELL: zone '${zid}' has invalid host '${z.host}'; ` +
                `must match 'toolbar', 'menu.<id>' or 'stage.<id>'`
            );
            ok = false;
        }
    }

    let stages_cfg = is_object(shell_cfg.stages) ? shell_cfg.stages : {};
    for(let sname in stages_cfg) {
        let st = stages_cfg[sname];
        if(!is_object(st)) {
            log_error(`C_YUI_SHELL: config.shell.stages.${sname} must be an object`);
            ok = false;
            continue;
        }
        let zone = st.zone || "center";
        if(ZONE_IDS.indexOf(zone) < 0) {
            log_error(
                `C_YUI_SHELL: stage '${sname}' references unknown zone '${zone}'`
            );
            ok = false;
            continue;
        }
        /*  zone must actually be declared in shell.zones — catches typos
         *  like stages.main.zone = "centre" that pass the ZONE_IDS test
         *  by accident. */
        if(!Object.prototype.hasOwnProperty.call(zones_cfg, zone)) {
            log_warning(
                `C_YUI_SHELL: stage '${sname}' references zone '${zone}' ` +
                `which is not declared in config.shell.zones — it will be ` +
                `created with default attributes`
            );
        }
    }

    if(config.menu !== undefined && !is_object(config.menu)) {
        log_error("C_YUI_SHELL: config.menu must be an object");
        ok = false;
    }
    if(config.toolbar !== undefined) {
        /*  toolbar = { zone?, aria_label?, items[] } — see SHELL.md §3.4. */
        if(!is_object(config.toolbar)) {
            log_error("C_YUI_SHELL: config.toolbar must be an object");
            ok = false;
        } else if(config.toolbar.items !== undefined &&
                  !is_array(config.toolbar.items)) {
            log_error("C_YUI_SHELL: config.toolbar.items must be an array");
            ok = false;
        } else if(is_array(config.toolbar.items)) {
            /*  Per-item shape check: brand needs logo+wordmark, dropdown
             *  needs items[], action.type must be one of the known set,
             *  etc.  Surfaced as warnings (additive contract: legacy
             *  configs without `type` keep working as type:"action"). */
            for(let it of config.toolbar.items) {
                let r = validate_toolbar_item(it);
                if(!r.ok) {
                    for(let w of r.warnings) {
                        log_warning(`C_YUI_SHELL: ${w}`);
                    }
                }
            }
        }
    }

    /*  Route uniqueness: a route declared in two different menus is a
     *  source of subtle bugs (build_item_index has a "first wins"
     *  rule, so the second declaration is silently shadowed).  Warn
     *  loudly. */
    if(is_object(config.menu)) {
        let route_owner = {};
        for(let menu_id in config.menu) {
            let m = config.menu[menu_id];
            if(!m || !is_array(m.items)) {
                continue;
            }
            for(let it of m.items) {
                check_route_unique(route_owner, it, menu_id);
                if(it.submenu && is_array(it.submenu.items)) {
                    for(let sub of it.submenu.items) {
                        check_route_unique(route_owner, sub, menu_id);
                    }
                }
            }
        }
    }

    return ok;
}

/************************************************************
 *  Helper for validate_config — only warn when TWO different
 *  menus both declare a `target` for the same route.  Items
 *  without a `target` are just navigators (they delegate to
 *  whichever menu owns the route) and do not compete, so the
 *  legitimate "menu A navigates / menu B owns" pattern stays
 *  silent.
 ************************************************************/
function check_route_unique(route_owner, item, menu_id)
{
    if(!item || empty_string(item.route)) {
        return;
    }
    if(!item.target) {
        return;
    }
    let route = item.route;
    if(route_owner[route] !== undefined && route_owner[route] !== menu_id) {
        log_warning(
            `C_YUI_SHELL: route '${route}' has a target in menu ` +
            `'${menu_id}' AND in menu '${route_owner[route]}' — the ` +
            `second target is shadowed (build_item_index keeps the ` +
            `first entry that owns a target)`
        );
        return;
    }
    route_owner[route] = menu_id;
}

/************************************************************
 *  Build the DOM: layers → base → zones
 ************************************************************/
function build_ui(gobj)
{
    let priv = gobj.priv;
    let config = gobj_read_attr(gobj, "config") || {};
    let shell_cfg = config.shell || {};

    /*  Root */
    let $container = createElement2(
        ["div", {class: "C_YUI_SHELL yui-shell"}]
    );

    /*  Build layers */
    for(let [id, z] of LAYER_DEFS) {
        let $layer = createElement2(
            ["div", {class: `yui-layer yui-layer-${id}`, style: `z-index:${z};`}]
        );
        $container.appendChild($layer);
        priv.layers[id] = $layer;
    }

    /*  The windows' own stacking context, inside the overlay layer
     *  (yui_shell_window_layer()). A window takes its z-index from the
     *  dock -- a counter that grows on every focus -- or 3, and in the
     *  overlay layer itself that number competed with the drawer (18):
     *  after a few focus changes a drawer opened UNDER the windows.
     *  Here no number a window takes reaches the drawer, nor the
     *  layers above.  */
    let $windows = createElement2(
        ["div", {class: "SHELL_WINDOW_LAYER yui-window-layer"}]
    );
    priv.layers.overlay.appendChild($windows);
    priv.window_layer = $windows;

    /*  Where the shell SAYS that a badge changed (announce_badge()): one
     *  live region, always in the tree -- never hidden, never inside a
     *  control -- so the first count is said as well as the next, and
     *  with the name of what it counts.  */
    let $status = createElement2(
        ["div", {class: "SHELL_BADGE_STATUS is-sr-only", role: "status",
                 "aria-live": "polite", "aria-atomic": "true"}]
    );
    $container.appendChild($status);
    priv.badge_status = $status;

    /*  Base layer holds the grid of zones */
    let $base = priv.layers.base;
    $base.classList.add("yui-base-grid");

    let zones_cfg = shell_cfg.zones || {};

    for(let id of ZONE_IDS) {
        let $z = createElement2(
            ["div", {class: `yui-zone yui-zone-${id}`,
                     "data-zone": id,
                     style: `grid-area: ${zone_grid_area(id)};`}]
        );
        apply_show_on($z, (zones_cfg[id] && zones_cfg[id].show_on) || "");
        priv.zones[id] = $z;
        $base.appendChild($z);
    }

    /*  Register stages: zones hosting routed gobjs.
     *  Declared via zones[zone].host === "stage.<name>" or shell.stages.<name>.zone === <zone>.
     */
    let stages_cfg = shell_cfg.stages || {};
    for(let stage_name in stages_cfg) {
        let zone = stages_cfg[stage_name].zone || "center";
        priv.stages[stage_name] = {
            el: priv.zones[zone],
            items: {},
            shown: {},      /*  routes whose view has been on screen  */
            active_route: null
        };
        if(priv.zones[zone]) {
            priv.zones[zone].classList.add("yui-stage", `yui-stage-${stage_name}`);
        }
    }
    /*  Infer main stage from center zone host if not explicitly declared. */
    for(let id in zones_cfg) {
        let host = zones_cfg[id].host || "";
        let m = /^stage\.(.+)$/.exec(host);
        if(m) {
            let name = m[1];
            if(!priv.stages[name]) {
                priv.stages[name] = { el: priv.zones[id], items: {}, shown: {}, active_route: null };
                if(priv.zones[id]) {
                    priv.zones[id].classList.add("yui-stage", `yui-stage-${name}`);
                }
            }
        }
    }
    if(!priv.stages.main && priv.zones.center) {
        priv.stages.main = { el: priv.zones.center, items: {}, shown: {}, active_route: null };
        priv.zones.center.classList.add("yui-stage", "yui-stage-main");
    }

    /*  Mount */
    let $mount = gobj_read_attr(gobj, "mount_element") || document.body;
    $mount.appendChild($container);

    gobj_write_attr(gobj, "$container", $container);
}

/************************************************************
 *  Translate zone id to grid-area name
 ************************************************************/
function zone_grid_area(zone_id)
{
    switch(zone_id) {
        case "top":        return "top";
        case "top-sub":    return "topsub";
        case "left":       return "left";
        case "center":     return "center";
        case "right":      return "right";
        case "bottom-sub": return "botsub";
        case "bottom":     return "bottom";
    }
    return "";
}

/************************************************************
 *  Translate "show_on" expression to Bulma is-hidden-* classes.
 *      ">=desktop"   → hide on touch
 *      "<desktop"    → hide on desktop+
 *      ">=tablet"    → hide on mobile
 *      "<tablet"     → hide on tablet+
 *      "mobile|tablet" → list form (OR of breakpoints)
 *      ""            → always visible
 ************************************************************/
function apply_show_on($el, expr)
{
    if(empty_string(expr)) {
        return;
    }
    let visible = breakpoints_from_expr(expr);
    for(let bp of BULMA_BP_ORDER) {
        if(!visible[bp]) {
            $el.classList.add(bulma_hidden_class(bp));
        }
    }
    $el.setAttribute("data-show-on", expr);
}

/************************************************************
 *  Precompute: route → { item, parent_item, stage, target }
 ************************************************************/
function build_item_index(gobj, config)
{
    let priv = gobj.priv;
    priv.item_index = {};

    let menus = (config.menu) || {};
    for(let menu_id in menus) {
        let menu = menus[menu_id];
        let items = (menu && menu.items) || [];
        for(let item of items) {
            if(item.route) {
                /*  Index by the CANONICAL form: requests are normalized
                 *  (hash_to_route / navigate_to), so a key declared with
                 *  a trailing or doubled slash would never match its own
                 *  clicks otherwise. */
                let item_route = normalize_route(item.route);
                /*  Section-index landing (submenu.index): the section
                 *  route gets a synthesized target — the submenu itself
                 *  rendered as a "cards" C_YUI_NAV in the stage — so it
                 *  becomes a real resting, deep-linkable route instead
                 *  of redirecting to the default child (navigate_to()
                 *  only redirects while the entry has NO target).
                 *  Explicit inline targets keep precedence (the helper
                 *  returns null then). */
                let target = item.target || section_index_target(menu_id, item);

                /*  A later menu must NOT clobber an earlier entry that
                 *  has a valid target with one that has none.  This is
                 *  the common case where a `quick` drawer just reuses
                 *  routes declared (with target) in `primary.submenu`.
                 *  Rule: prefer the first entry with a target. */
                let prev = priv.item_index[item_route];
                if(!prev || (!prev.target && target)) {
                    priv.item_index[item_route] = {
                        item: item,
                        parent_item: null,
                        stage: target && target.stage || null,
                        target: target,
                        menu_id: menu_id
                    };
                }
            }
            let sub = item.submenu;
            if(sub && is_array(sub.items)) {
                for(let sub_item of sub.items) {
                    if(sub_item.route) {
                        let sub_route = normalize_route(sub_item.route);
                        let prev = priv.item_index[sub_route];
                        if(!prev || (!prev.target && sub_item.target)) {
                            priv.item_index[sub_route] = {
                                item: sub_item,
                                parent_item: item,
                                stage: sub_item.target && sub_item.target.stage || null,
                                target: sub_item.target || null,
                                menu_id: menu_id
                            };
                        }
                    }
                }
            }
        }
    }

    /*  Explicit route table: authoritative source for routes that are
     *  not a left-menu item — action routes (kind:"action"), forms
     *  reachable only from the toolbar/dropdown, and the root "/".
     *  Toolbar/dropdown items just carry action:{type:"navigate",
     *  route}; their TARGET (view gclass, or kind:"action" event +
     *  redirect) lives here so the route resolves by URL on reload /
     *  deep-link.  Same precedence as menus: only fill or upgrade an
     *  entry without a target — never clobber a menu's own target.
     *
     *  A route IS a path, so only "/…" keys are indexed.  JSON has no
     *  comments and these configs annotate themselves with sibling
     *  `_name_comment` string keys (the established idiom — see
     *  app_config.json); indexing one built a route entry whose target
     *  was the comment TEXT, which the site map then rendered as a
     *  clickable row leading nowhere, and which resolve_route would
     *  happily match.  Anything else under a "/…" key is malformed and
     *  says so.                                                        */
    let routes = (config.shell && config.shell.routes) || {};
    for(let route in routes) {
        if(route.charAt(0) !== "/") {
            /*  String values are the comment idiom and stay silent;
             *  an OBJECT under a slash-less key can only be a route
             *  target whose key lost its "/" — dropping it silently
             *  left the app with a menu entry that "doesn't work". */
            if(routes[route] !== null && typeof routes[route] === "object") {
                log_error(
                    `C_YUI_SHELL: route key '${route}' holds a route ` +
                    `target but does not start with '/' — ignored ` +
                    `(a route key is a path)`
                );
            }
            continue;
        }
        let route_key = normalize_route(route);
        let t = routes[route] || null;
        if(t !== null && typeof t !== "object") {
            log_error(
                `C_YUI_SHELL: route '${route}' target is not an object ` +
                `(${typeof t}) — ignored`
            );
            continue;
        }
        let prev = priv.item_index[route_key];
        if(!prev || (!prev.target && t)) {
            priv.item_index[route_key] = {
                item: (prev && prev.item) || null,
                parent_item: (prev && prev.parent_item) || null,
                stage: (t && t.stage) || null,
                target: t,
                menu_id: (prev && prev.menu_id) || ""
            };
        }
    }

    index_node_tree(gobj, config);
}

/************************************************************
 *  config.shell.tree — the navigation is a TREE OF NODES and
 *  its root is where the shell's own root used to be.
 *
 *  The shell keeps what it is good at, the SPACE: zones, layers,
 *  stages, toolbar, overlays, theme, breakpoints.  It stops being
 *  the owner of the menu: the root C_YUI_NODE holds the primary
 *  options as its children and projects them into zones (a left
 *  rail, a bottom bar) exactly as `menu.primary.render` used to
 *  say — a per-zone projection is still a projection.
 *
 *  All this does is synthesize ONE route entry.  `owns_subtree`
 *  lets it match as the ancestor of everything (route_resolver),
 *  so the whole url space below it is the tree's `subpath` and no
 *  route table grows.  The unknown-route diagnostic is not lost:
 *  it moves to the node that knows the names of its children.
 *
 *  `menu` and `tree` are not exclusive — an app may declare both
 *  while it migrates — but a tree at "/" owns every route no
 *  other entry claims, which is the point.
 ************************************************************/
function index_node_tree(gobj, config)
{
    let priv = gobj.priv;
    let tree = (config.shell && config.shell.tree) || null;

    if(!tree) {
        return;
    }
    if(!is_object(tree)) {
        log_error("C_YUI_SHELL: config.shell.tree must be an object");
        return;
    }

    let base_route = normalize_route(tree.base_route || "/");

    /*  JSON has no comments and these configs annotate themselves with
     *  sibling `_name_comment` keys (the established idiom — see
     *  app_config.json).  They are documentation, not attrs: handing
     *  them to gobj_create is an "Attribute NOT FOUND" per comment. */
    let kw = {};
    for(let key of Object.keys(tree)) {
        if(key.charAt(0) === "_" || key === "stage") {
            continue;
        }
        kw[key] = tree[key];
    }
    kw.base_route = base_route;
    if(!kw.node_id) {
        kw.node_id = "root";
    }

    let prev = priv.item_index[base_route];
    priv.item_index[base_route] = {
        item:        (prev && prev.item) || null,
        parent_item: (prev && prev.parent_item) || null,
        stage:       tree.stage || "main",
        menu_id:     (prev && prev.menu_id) || "",
        target: {
            stage:        tree.stage || "main",
            gclass:       "C_YUI_NODE",
            lifecycle:    "keep_alive",
            owns_subtree: true,
            kw:           kw
        }
    };
}

/************************************************************
 *  For each menu declared: for each zone hosting it, create
 *  a C_YUI_NAV that renders it with that zone's style.
 ************************************************************/
function instantiate_menus(gobj, config)
{
    let priv = gobj.priv;
    let zones_cfg = (config.shell && config.shell.zones) || {};
    let menus = config.menu || {};

    /*  Invert zones_cfg: which zones host "menu.<id>" */
    let zones_for_menu = {};
    for(let zone_id in zones_cfg) {
        let host = zones_cfg[zone_id].host || "";
        let m = /^menu\.(.+)$/.exec(host);
        if(m) {
            let menu_id = m[1];
            (zones_for_menu[menu_id] = zones_for_menu[menu_id] || []).push(zone_id);
        }
    }

    /*  Drawer menus are overlays: they don't need a host in the zone grid.
     *  Any menu with render[zone].layout === "drawer" is instantiated too;
     *  instantiate_nav_in_zone() will mount it on the overlay layer.       */
    for(let menu_id in menus) {
        let r = (menus[menu_id] && menus[menu_id].render) || {};
        for(let zone_id in r) {
            let cfg = r[zone_id];
            let layout = is_string(cfg) ? cfg : (cfg && cfg.layout);
            if(layout === "drawer") {
                let list = (zones_for_menu[menu_id] = zones_for_menu[menu_id] || []);
                if(list.indexOf(zone_id) < 0) {
                    list.push(zone_id);
                }
            }
        }
    }

    for(let menu_id in zones_for_menu) {
        let menu = menus[menu_id];
        if(!menu) {
            continue;
        }
        for(let zone_id of zones_for_menu[menu_id]) {
            instantiate_nav_in_zone(gobj, menu, menu_id, zone_id, "primary");
        }
    }

    /*  Secondary navs: create one per primary-style menu item that
     *  declares a submenu with its own render block, for every zone
     *  listed in `submenu.render`.  Initially hidden, shown when the
     *  owning primary item becomes active.
     *
     *  We walk every menu mounted via a zone host of the form
     *  "menu.<id>" — not just menus.primary.  The synthesized
     *  sub_menu_id is `secondary.<menu_id>.<item.id>` so two
     *  menus can have items with the same id without colliding. */
    for(let menu_id in zones_for_menu) {
        let menu = menus[menu_id];
        if(!menu || !is_array(menu.items)) {
            continue;
        }
        for(let item of menu.items) {
            let sub = item.submenu;
            if(!sub || !is_array(sub.items)) {
                continue;
            }
            let render_by_zone = sub.render || {};
            for(let zone_id in render_by_zone) {
                if(zone_id === "*") {
                    continue;
                }
                let layout = render_by_zone[zone_id];
                if(!priv.zones[zone_id]) {
                    log_warning(
                        `C_YUI_SHELL: submenu of '${menu_id}.${item.id}' ` +
                        `renders in unknown zone '${zone_id}'`
                    );
                    continue;
                }
                /*  Index sections (submenu.index) get a render PLAN:
                 *  the declared nav constrained to ">=tablet" plus a
                 *  mobile "backbar" (← <section>) — tabs and cards
                 *  never coexist, and a child view on mobile offers
                 *  the way back instead of a duplicated tab strip. */
                let renders = secondary_nav_renders(item, render_to_obj(layout));
                let sub_menu_id = `secondary.${menu_id}.${item.id}`;
                for(let render_cfg of renders) {
                    let submenu_def = {
                        items: sub.items,
                        render: { [zone_id]: render_cfg }
                    };
                    /*  Named by the entry that opens it, as the nav names
                     *  the entry (`name`, else `aria_label`, else id): a
                     *  parent with only an `aria_label` gave a navigation
                     *  called "navigation" up to 7.26.41.  */
                    let nav = instantiate_nav_in_zone(
                        gobj, submenu_def, sub_menu_id, zone_id, "secondary",
                        item.name || item.aria_label || item.id || ""
                    );
                    /*  Hidden until owning primary is active. */
                    let $c = gobj_read_attr(nav, "$container");
                    if($c) {
                        $c.classList.add("is-hidden");
                    }
                }
            }
        }
    }
}

/*  Accept shorthand "tabs"|"vertical"|... as well as object form */
function render_to_obj(layout)
{
    if(is_string(layout)) {
        return { layout: layout };
    }
    if(is_object(layout)) {
        return layout;
    }
    return { layout: "vertical" };
}

function instantiate_nav_in_zone(gobj, menu, menu_id, zone_id, level, nav_label)
{
    let priv = gobj.priv;
    let render_cfg = (menu.render && (menu.render[zone_id] || menu.render["*"])) ||
                     { layout: "vertical" };
    if(is_string(render_cfg)) {
        render_cfg = { layout: render_cfg };
    }

    let layout = render_cfg.layout || "vertical";
    /*  A backbar shares menu_id and zone with the nav it complements —
     *  suffix the gobj name to avoid a sibling-name collision. */
    let nav_name = `nav_${menu_id.replace(/\./g, "_")}_${zone_id}` +
                   (layout === "backbar" ? "_backbar" : "");
    let nav = gobj_create(
        nav_name,
        "C_YUI_NAV",
        {
            menu_id:     menu_id,
            nav_label:   nav_label || "",
            menu_items:  menu.items || [],
            zone:        zone_id,
            layout:      layout,
            icon_pos:    render_cfg.icon_pos || default_icon_pos(zone_id),
            show_label:  render_cfg.show_label !== false,
            level:       level,
            show_on:     render_cfg.show_on || "",
            back_route:  render_cfg.back_route || "",
            badges:      Object.assign({}, priv.nav_badges),
            shell:       gobj
        },
        gobj
    );

    /*  Drawers are position:fixed full-screen overlays: mount them on the
     *  overlay layer, not inside the zone grid cell (which may be display:
     *  none at some breakpoints and would hide the drawer).  The zone still
     *  serves as a declarative anchor in the config. */
    let $c = gobj_read_attr(nav, "$container");
    if($c) {
        if(layout === "drawer" && priv.layers.overlay) {
            priv.layers.overlay.appendChild($c);
        } else if(priv.zones[zone_id]) {
            priv.zones[zone_id].appendChild($c);
        }
    }

    /*  The CHILD subscription model in C_YUI_NAV.mt_create already
     *  subscribes the parent (us) to EV_NAV_CLICKED, so no explicit
     *  call is needed here. */

    gobj_start(nav);
    priv.navs.push(nav);
    return nav;
}

function default_icon_pos(zone_id)
{
    if(zone_id === "bottom" || zone_id === "top") {
        return "top";
    }
    if(zone_id === "left" || zone_id === "right") {
        return "left";
    }
    if(zone_id === "top-sub" || zone_id === "bottom-sub") {
        return "left";
    }
    return "left";
}

/************************************************************
 *  Hash <-> route
 ************************************************************/
function hash_to_route(hash)
{
    if(!hash) {
        return "";
    }
    /*  Hashes come from the outside world (typed URLs, shared links):
     *  normalize so "#/a/b/" hits the same index entry as "#/a/b". */
    return normalize_route(String(hash).replace(/^#/, ""));
}

function route_to_hash(route)
{
    if(!route) {
        return "";
    }
    let s = route.charAt(0) === "/" ? route : "/" + route;
    return "#" + s;
}

/************************************************************
 *  Navigate to a route the browser gave: `from_history` when it
 *  is an entry of the session history the reader came back to (a
 *  Back, a Forward, the page reloaded on it). Its EV_ROUTE_CHANGED
 *  says so, so a view that redirects a route it is entered by
 *  (C_YUI_NODE's `default_child`) shows the place the reader saw.
 ************************************************************/
function navigate_browser_route(gobj, route, from_history)
{
    let priv = gobj.priv;

    priv.route_from_history = !!from_history;
    navigate_to(gobj, route);
    priv.route_from_history = false;
}

/************************************************************
 *  The page was loaded again on the entry it is on now: a reload
 *  (F5), or a Back or Forward that loaded the page again. Its
 *  first route is then a place the reader saw. With the
 *  Navigation API, the entry must still be the one the page was
 *  loaded on: a shell started later (after a login), when the
 *  reader has followed a link since, is on a new entry.
 ************************************************************/
function reloaded_on_this_entry()
{
    let type = "";
    try {
        let perf = window.performance;
        let entries = (perf && typeof perf.getEntriesByType === "function")?
            perf.getEntriesByType("navigation") : null;
        type = (entries && entries.length > 0 && entries[0].type) || "";
    } catch(e) {
        log_warning(`C_YUI_SHELL: the type of the page load cannot be read: ${e}`);
        return false;
    }
    if(type !== "reload" && type !== "back_forward") {
        return false;
    }
    let nav = window.navigation;
    if(nav && nav.activation && nav.activation.entry && nav.currentEntry) {
        return nav.activation.entry.key === nav.currentEntry.key;
    }
    return true;
}

/************************************************************
 *  The way back that the entry of `route` declares (nav_back.js), or
 *  null. Asked before `current_route` is written.
 *
 *  A new entry of the page the reader is already on has none in its
 *  state: an action route that returned to it (a theme button), the
 *  route applied again over a dialog. The reader did not leave the
 *  page, so its way back goes on, and that entry gets it. An entry
 *  the reader came BACK to says what it holds, and nothing else.
 ************************************************************/
function nav_back_of_entry(gobj, route, from_history)
{
    let priv = gobj.priv;

    if(!gobj_read_attr(gobj, "use_hash")) {
        return null;
    }
    let held = nav_back_of_state(window.history.state);
    if(held.error) {
        log_warning(`C_YUI_SHELL: the way back in the entry of '${route}' is ignored: ${held.error}`);
    }
    if(held.back) {
        /*  A redirect can end on the page it returns to: there the "←"
         *  would go nowhere.  */
        return (normalize_route(held.back.route) === route) ? null : held.back;
    }
    if(!priv.nav_back || from_history ||
            route !== gobj_read_attr(gobj, "current_route")) {
        return null;
    }
    write_nav_back(route, priv.nav_back);
    return priv.nav_back;
}

/************************************************************
 *  Write a way back in the state of the current entry.
 ************************************************************/
function write_nav_back(route, back)
{
    let state = state_with_nav_back(window.history.state, back);
    if(!state) {
        log_warning(
            `C_YUI_SHELL: the entry of '${route}' holds a history state that is ` +
            `not a plain object: its way back to '${back.route}' is not kept`
        );
        return;
    }
    try {
        window.history.replaceState(state, "");
    } catch(e) {
        log_warning(`C_YUI_SHELL: keeping the way back of '${route}' failed: ${e}`);
    }
}

/************************************************************
 *  Navigate: make `route` active.  Both trailing args are internal;
 *  external callers omit them.
 *      depth    — the redirect-recursion counter (submenu default,
 *                 unknown-route default, action redirects).
 *      no_drain — this hop continues an action route whose event has
 *                 ALREADY fired, so an overlay on the stack may be the
 *                 one that event just opened, meant to float above the
 *                 route we are moving to.  Draining would kill it.
 ************************************************************/
const MAX_REDIRECT_DEPTH = 8;

function navigate_to(gobj, route, depth, no_drain)
{
    let priv = gobj.priv;
    depth = depth || 0;
    route = normalize_route(route);

    /*  Taken at the entry, by the route the browser gave only: every
     *  redirect below (a submenu default, the default route, the mount
     *  under a `stay`, an action that moves on) is a route that code
     *  chose, and a navigation that a subscriber starts meanwhile is a
     *  new one.  */
    let from_history = false;
    if(depth === 0) {
        from_history = priv.route_from_history === true;
        priv.route_from_history = false;
    }

    /*  A redirect cycle (submenu default → unknown → default → …) is a
     *  config error; without a cap it recurses to a stack overflow that
     *  kills the app with a mute RangeError.  Fail loudly instead. */
    if(depth > MAX_REDIRECT_DEPTH) {
        log_error(
            `C_YUI_SHELL: redirect loop navigating to '${route}' ` +
            `(depth > ${MAX_REDIRECT_DEPTH}) — check submenu defaults, ` +
            `default_route and action redirects for a cycle`
        );
        show_stage_placeholder(
            gobj, "main",
            `C_YUI_SHELL: redirect loop at route '${route}'`
        );
        return;
    }

    /*  Audit witness: publish the navigation intent FIRST, before any
     *  validation or DOM work. This guarantees that the FSM trace and
     *  any subscribed auditor see every requested route — including
     *  rerouted submenu defaults and routes that ultimately fail. */
    gobj_publish_event(gobj, "EV_ROUTE_REQUESTED", {
        route: route,
        from:  gobj_read_attr(gobj, "current_route") || ""
    });

    if(empty_string(route)) {
        log_error("C_YUI_SHELL: navigate_to called with empty route");
        return;
    }
    let entry = priv.item_index[route];

    /*  Route level 1 only: if it has a submenu, navigate to its default subitem.
     *  Skip decorative items (`type:"header"`, `type:"divider"`) — they have
     *  no `route`, so the first *navigable* child is used as the fallback.
     *  Done on the EXACT entry, BEFORE the ancestor walk, so a submenu
     *  parent (e.g. `/system`) is never swallowed by the root `/`.       */
    if(entry && !entry.target && entry.item && entry.item.submenu) {
        let sub = entry.item.submenu;
        let first_routable = sub.items && sub.items.find(it => it && it.route);
        let default_sub = sub.default || (first_routable && first_routable.route);
        if(default_sub) {
            return navigate_to(gobj, default_sub, depth + 1);
        }
    }

    /*  Pure resolution: exact target, or nearest declared ancestor
     *  (`/a/b/c` under declared `/a/b`) + the trailing `subpath`.
     *  See resolve_route() for the contract (root `/` only matches
     *  exactly, never as an ancestor catch-all).                       */
    let r = resolve_route(priv.item_index, route);
    entry = r.entry;
    let matched_route = r.matched_route;
    let subpath = r.subpath;

    if(!entry || !entry.target) {
        /*  Unknown route → fall back to the default route (standard
         *  SPA behaviour).  Resilient to stale/foreign hashes:
         *  bookmarks, old deep links, or a legacy component that
         *  wrote `#<gobj>?<sub>` into the URL before navigation was
         *  made self-contained.  Only dead-end in a placeholder when
         *  the default is itself unresolvable (a real misconfig).   */
        let config = gobj_read_attr(gobj, "config") || {};
        let def = gobj_read_attr(gobj, "default_route") ||
                  (config.shell && config.shell.stages &&
                   config.shell.stages.main &&
                   config.shell.stages.main.default_route) || "";
        if(!empty_string(def) && def !== route) {
            log_warning(
                `C_YUI_SHELL: unknown route '${route}', ` +
                `redirecting to default '${def}'`
            );
            return navigate_to(gobj, def, depth + 1);
        }
        log_error(`C_YUI_SHELL: no target for route '${route}'`);
        show_stage_placeholder(
            gobj, "main",
            `C_YUI_SHELL: route '${route}' is not declared in any menu item`
        );
        return;
    }

    /*  Action route (target.kind:"action") — fires an event.  Most
     *  flavours are TRANSIENT (no view mounted, current_route not set
     *  to it).
     *  redirect:
     *    "<route>" → go there afterwards (e.g. logout → "/").
     *    "back"    → return to the previous resting view route.
     *    "none"/"" → no navigation; just restore the URL to the
     *                previous resting route (the app takes over —
     *                e.g. logout tears the shell down itself).
     *    "stay"    → OVERLAY action: fire the event (the app opens a
     *                modal/overlay) and KEEP the URL on this route so
     *                it is deep-linkable / bookmarkable.  The URL is
     *                NOT restored; no view is mounted and
     *                current_route stays on the underlying resting
     *                view (the overlay floats above it).  The app's
     *                overlay close path is responsible for
     *                history.back() so leaving it returns to that
     *                resting route.  A direct deep-link / reload onto
     *                this route has no resting view yet: mount the
     *                default underneath first (that replaceState's the
     *                URL to the default), then re-push this hash so a
     *                later close → back lands on the default instead
     *                of exiting the app.
     *  EV_ROUTE_REQUESTED was already published above, so an auditor
     *  sees the action route intent too.
     *
     *  ORDER of event vs URL work: whenever URL work happens, it happens
     *  BEFORE the event — the overlay a handler opens must register its
     *  synthetic history entry over the hash it will live on:
     *    "stay"          → no URL work on a click (the URL stays where
     *                      the click pushed it; the marker lands on this
     *                      same hash).  The DEEP-LINK fix-up does do URL
     *                      work (mount underneath + re-push), so there
     *                      it runs first and the event fires after.
     *    "back"/"none"   → restore the URL FIRST, event after.  The old
     *                      event-first order left the overlay marker on
     *                      the ACTION hash and the restore rewrote it,
     *                      stranding the action's own route entry below:
     *                      closing the overlay then history.back()ed
     *                      onto that entry and RE-FIRED the action — the
     *                      "site-map window won't close" loop.
     *    "<route>"       → event first (logout-style: the handler may
     *                      tear the shell down; navigate afterwards).   */
    if(entry.target.kind === "action") {
        let t = entry.target;
        let publish_action = () => {
            if(!empty_string(t.event)) {
                gobj_publish_event(gobj, t.event, t.kw || {});
            }
        };
        let config = gobj_read_attr(gobj, "config") || {};
        /*  Where the user actually WAS, which is the url and not the
         *  mount.
         *
         *  `stages.main.active_route` is the DECLARED route the view is
         *  mounted at, and under a `C_YUI_NODE` tree everything below it
         *  is subpath the node owns -- so restoring THAT restores the
         *  tree's root and throws the position away. Switching the theme
         *  from a graph five levels down answered with the workspace
         *  landing, and so would every other action route: preferences,
         *  the site map, the dev tools.
         *
         *  `current_route` is the same route WITH its subpath, and it is
         *  only ever written for a RESTING route (an action returns
         *  before that line), so it cannot be an action route itself.
         *  It is what a deep link resolves, and therefore what can be
         *  restored.  */
        let prev = gobj_read_attr(gobj, "current_route") ||
                   (priv.stages && priv.stages.main &&
                    priv.stages.main.active_route) ||
                   gobj_read_attr(gobj, "default_route") ||
                   (config.shell && config.shell.stages &&
                    config.shell.stages.main &&
                    config.shell.stages.main.default_route) || "/";
        let redirect = t.redirect;
        if(redirect === "stay") {
            if(gobj_read_attr(gobj, "use_hash")) {
                let has_resting = !!(priv.stages && priv.stages.main &&
                                     priv.stages.main.active_route);
                if(!has_resting && prev && prev !== route) {
                    /*  Deep-link / reload straight onto the overlay
                     *  route: bring up the default view underneath
                     *  (rewriting this initial entry), push this hash
                     *  back on top, and only THEN fire the event — the
                     *  same restore-then-event rule as `back`/`none`,
                     *  for the same reason: the overlay the handler
                     *  opens must register its synthetic entry ABOVE
                     *  the action hash, giving the history the exact
                     *  shape of the click path ([resting, action,
                     *  marker]) so ONE Back closes it.  Event-first
                     *  here buried the marker (rewritten to the resting
                     *  hash) UNDER the re-pushed action hash: Back #1
                     *  landed ON the marker — own-entry check, overlay
                     *  kept open — while the URL flipped underneath,
                     *  and Back #2 re-fired the action off the initial
                     *  entry.  no_drain: internal fix-up hop, not a
                     *  resting navigation. */
                    navigate_to(gobj, prev, depth + 1, true);
                    /*  The entry rewritten is a resting one now, whatever
                     *  it was in an earlier load (a reload on a marker).  */
                    let key = current_entry_key();
                    if(key) {
                        __dead_entries__.delete(key);
                    }
                    let h = route_to_hash(route);
                    try {
                        window.history.pushState(null, "", h);
                    } catch(e) {
                        window.location.hash = h;
                    }
                }
                /*  else: reached via a click that already pushed this
                 *  hash — the URL stays where the user sees it, and
                 *  nothing was restored, so there is no ordering to
                 *  keep: the event just fires. */
                /*  The action entry, when the URL sits on it: dead
                 *  once a stop closes the overlay (hand_over_history).  */
                if(window.location.hash === route_to_hash(route)) {
                    note_own_entry(gobj);
                }
            }
            publish_action();
            return;
        }
        if(empty_string(redirect) || redirect === "none") {
            if(gobj_read_attr(gobj, "use_hash")) {
                let h = route_to_hash(prev);
                try {
                    /*  Keep the current entry's state: if it is an
                     *  overlay's synthetic entry, nulling the marker
                     *  would break its Back/dismiss bookkeeping. And it
                     *  shows the page the reader was on, so it takes
                     *  the way back of that page too. */
                    window.history.replaceState(
                        state_with_nav_back(window.history.state, priv.nav_back) ||
                            window.history.state, "", h);
                } catch(e) {
                    window.location.hash = h;
                }
            }
            publish_action();
            return;
        }
        if(redirect === "back") {
            /*  Full restore of the previous resting view + its URL (the
             *  replaceState inside rewrites the action's pushed entry),
             *  THEN the event: an overlay opened by the handler floats
             *  above the restored view and its synthetic entry shares
             *  the restored hash — Back/dismiss stay invisible. */
            if(prev !== route) {
                navigate_to(gobj, prev, depth + 1);
            }
            publish_action();
            return;
        }
        publish_action();
        if(redirect === route) {
            log_error(
                `C_YUI_SHELL: action route '${route}' redirects to itself`
            );
            return;
        }
        /*  Event-first (logout-style: the handler may tear the shell down),
         *  so anything the handler just put on the overlay stack belongs to
         *  the route we are about to mount, not to the one we are leaving —
         *  no_drain. */
        return navigate_to(gobj, redirect, depth + 1, true);
    }

    /*  A fresh navigation clears any placeholder shown earlier. */
    clear_stage_placeholder(gobj, entry.stage || "main");

    let stage_name = entry.stage || "main";
    let stage = priv.stages[stage_name];
    if(!stage) {
        log_error(`C_YUI_SHELL: stage '${stage_name}' not declared`);
        return;
    }

    /*  View instances are keyed by the BASE (declared) route so a
     *  subpath-only change reuses the same view (no rebuild). */
    let prev_route = stage.active_route;

    /*  A change of RESTING route closes every Back-dismissable overlay:
     *  they are transient (§3) and do not outlive the view they float
     *  above.  (An action route or a subpath-only move never reaches
     *  here with a different matched_route, so they keep them open.)
     *  Their synthetic entries are NOT retired — they are buried under
     *  the new route's entry; popped BEFORE close, so each close's
     *  overlay_dismissed finds its entry gone and leaves it inert for a
     *  later Back to absorb.
     *
     *  This holds at EVERY redirect depth — a submenu default, an
     *  unknown-route default and an action's `"<route>"` redirect all
     *  land the user on a different resting view, and gating the drain
     *  on depth 0 made the very same click drain or not depending on
     *  whether the target redirected.  `no_drain` is the one exception,
     *  and it is about ORDER, not depth: see the `"<route>"` hop. */
    if(!no_drain && prev_route && prev_route !== matched_route) {
        drain_overlays(gobj);
    }

    if(prev_route && prev_route !== matched_route) {
        let prev_gobj = stage.items[prev_route];
        let $prev = null;
        if(prev_gobj) {
            $prev = gobj_read_attr(prev_gobj, "$container");
            if($prev) {
                $prev.classList.add("is-hidden");
            }
        }
        /*  lazy_destroy: drop previous on exit */
        let prev_entry = priv.item_index[prev_route];
        if(prev_entry && prev_entry.target && prev_entry.target.lifecycle === "lazy_destroy") {
            try {
                gobj_stop_tree(prev_gobj);
                gobj_destroy(prev_gobj);
            } catch(e) {
                log_warning(`C_YUI_SHELL: lazy_destroy of '${prev_route}' failed: ${e}`);
            }
            /*  The shell appended $container on mount (build_view_gobj), so
             *  remove it symmetrically here: a view that doesn't remove its
             *  own container in mt_destroy would otherwise leak a hidden
             *  copy in the stage on every revisit — and any fixed DOM id
             *  inside it then shadows the fresh instance's.  */
            if($prev && $prev.parentNode) {
                $prev.parentNode.removeChild($prev);
            }
            delete stage.items[prev_route];
            delete stage.shown[prev_route];
        }
    }

    /*  Show or create current (keyed by base route) */
    let cur = stage.items[matched_route];
    /*  Shown before, hidden since, and on screen again: what EV_VIEW_SHOWN
     *  tells it, below. A move inside the view (a subpath) is not one.  */
    let reshown = !!cur && !!stage.shown[matched_route] &&
        prev_route !== matched_route;
    if(!cur) {
        cur = build_view_gobj(gobj, entry, matched_route, stage);
        if(!cur) {
            return;
        }
        stage.items[matched_route] = cur;
    }
    let $c = gobj_read_attr(cur, "$container");
    if($c) {
        $c.classList.remove("is-hidden");
    }

    stage.active_route = matched_route;
    stage.shown[matched_route] = true;
    priv.nav_back = nav_back_of_entry(gobj, route, from_history);
    gobj_write_attr(gobj, "current_route", route);
    remember_position(gobj, route);
    remember_route(gobj, route);

    /*  Show/hide secondary navs according to parent item */
    update_secondary_nav_visibility(gobj, entry);

    /*  Any drawer that triggered (or merely sits open during) the navigation
     *  is a transient overlay — closing it after the route change avoids it
     *  sitting on top of the new view. */
    close_all_drawers(gobj);

    /*  Same logic for an open toolbar dropdown — once the navigation lands
     *  on a new view, the panel is stale.  No-op when nothing is open. */
    close_toolbar_dropdown(gobj);

    /*  Update hash silently */
    if(gobj_read_attr(gobj, "use_hash")) {
        let target_hash = route_to_hash(route);
        if(window.location.hash !== target_hash) {
            /*  Using history.replaceState avoids extra hashchange fire.
             *  The current entry's state is preserved: if it is an
             *  overlay's synthetic entry, nulling the marker would break
             *  its Back/dismiss bookkeeping. */
            try {
                window.history.replaceState(window.history.state, "", target_hash);
                priv.last_hash = target_hash;
                /*  This rewrote the hash of the CURRENT entry.  When that
                 *  entry is a live marker (a replace-navigation issued
                 *  with an overlay open), its recorded hash just went
                 *  stale — and a stale hash makes the popstate handler
                 *  miss the Back that steps off it. */
                retag_overlay_hash(gobj, window.history.state, target_hash);
            } catch(e) {
                window.location.hash = target_hash;
            }
        }
    }

    /*  Broadcast.  `menu_id` carries the owning primary menu so
     *  primary navs can short-circuit when the route belongs to a
     *  different menu — without it, two primary-style menus that
     *  share an item id (legitimate per TODO #5) cross-highlight
     *  each other. */
    gobj_publish_event(gobj, "EV_ROUTE_CHANGED", {
        route: route,
        base: matched_route,
        subpath: subpath,
        item: entry.item,
        parent_item: entry.parent_item,
        stage: stage_name,
        menu_id: entry.menu_id || "",
        from_history: from_history,
        back: priv.nav_back
    });

    /*  The view that left the screen, if it is still alive  */
    let hidden = (prev_route && prev_route !== matched_route && stage.active_route !== prev_route) ?
        stage.items[prev_route] : null;
    if(hidden && gobj_has_event(hidden, "EV_VIEW_HIDDEN")) {
        gobj_send_event(hidden, "EV_VIEW_HIDDEN", {route: prev_route, base: prev_route}, gobj);
    }

    /*  A `keep_alive` (or `eager`) view is hidden on exit, not destroyed,
     *  so it keeps what it had -- a camera, a scroll, a half-filled form --
     *  and also the data it read when it was created. A view that reads
     *  its data only then and gets no events from the backend declares
     *  EV_VIEW_SHOWN and reads it again here, keeping the rest. Sent after
     *  EV_ROUTE_CHANGED, so the view is already at its position. A view
     *  that does not declare it is not told.  */
    if(reshown && gobj_has_event(cur, "EV_VIEW_SHOWN")) {
        gobj_send_event(cur, "EV_VIEW_SHOWN", {
            route: route,
            base: matched_route,
            subpath: subpath
        }, gobj);
    }
}

function build_view_gobj(gobj, entry, route, stage)
{
    let priv = gobj.priv;
    let target = entry.target;
    /*  The deep-link tail is NOT injected into kw: gobj_create2
     *  validates kw against the view's SDATA strictly, so an extra
     *  key breaks every view that doesn't declare it.  The shell
     *  already broadcasts `subpath` in EV_ROUTE_CHANGED right after
     *  mount (and on every later subpath-only change) — that single
     *  mechanism is how a view owns its dynamic 3rd level.           */
    let kw = target.kw || {};
    if(target.gclass === "C_YUI_NAV") {
        /*  A section-index landing is a nav of the shell, mounted when
         *  the user first walks into it: it draws the badges set before. */
        kw = Object.assign({}, kw, {badges: Object.assign({}, priv.nav_badges)});
    }
    let name = target.name || `view_${safe_id(route)}`;

    let view;
    try {
        view = gobj_create(name, target.gclass, kw, gobj);
    } catch(e) {
        log_error(`C_YUI_SHELL: gobj_create failed for ${target.gclass}: ${e}`);
        return null;
    }

    /*  Hard contract: every view gclass MUST expose a $container
     *  HTMLElement by the time mt_create returns.  If not, the shell
     *  cannot mount or hide it — abort cleanly.  */
    let $view = gobj_read_attr(view, "$container");
    if(!$view) {
        log_error(
            `C_YUI_SHELL: gclass '${target.gclass}' does not expose $container; ` +
            `the view is unusable — check its mt_create`
        );
        try {
            gobj_destroy(view);
        } catch(e) {
            log_warning(`C_YUI_SHELL: cleanup gobj_destroy failed for ${target.gclass}: ${e}`);
        }
        return null;
    }
    stage.el.appendChild($view);
    gobj_start(view);

    /*  App view gclasses translate their own DOM; a section-index view
     *  (synthesized "cards" C_YUI_NAV) is SHELL-owned DOM built after
     *  the host's one-shot refresh_language — apply the registered
     *  translator, same policy as lazily-built dropdown panels. */
    if(target.gclass === "C_YUI_NAV") {
        yui_shell_translate(gobj, $view);
    }
    return view;
}

function safe_id(s)
{
    return String(s).replace(/[^a-zA-Z0-9_]/g, "_").replace(/^_+|_+$/g, "");
}

/************************************************************
 *  Toolbar — a small declarative bar mounted in whichever zone
 *  declares `host: "toolbar"`.
 *
 *  Item kinds (`type`):
 *      "brand"  — logo (img) + wordmark (text); typically anchors a
 *                 navigate action to the home route.
 *      "avatar" — circular initials populated by an app-registered
 *                 provider callback (yui_shell_set_avatar_provider).
 *      "action" — default; icon and/or label that triggers an action.
 *
 *  Action types (item.action.type):
 *      navigate { type:"navigate", route }
 *      drawer   { type:"drawer",   op:"toggle"|"open"|"close", menu_id? }
 *      event    { type:"event",    event, kw? }
 *      dropdown { type:"dropdown", items[] }    (toolbar-only)
 *      link     { type:"link",     url, target? }
 *
 *  `link` leaves the application, so on a toolbar item and on the brand
 *  it is rendered as a real <a href> rather than a <button>:
 *  middle-click, open-in-new-tab and the url in the status bar are what
 *  make a link recognisable as one, and a button that assigns
 *  location.href has none of them.  It is also why it does not become
 *  an FSM event -- there is no state of this application to transition;
 *  the page is being left.  A target of "_blank" gets
 *  rel="noopener noreferrer" for free.
 *
 *  INSIDE A DROPDOWN it stays a <button>, deliberately: those rows are
 *  role="menuitemradio" in a menu, and a link is not a choice among
 *  options.  There the dispatcher navigates.
 *
 *  Per-item `show_on` is honoured: each rendered item is wrapped with
 *  the same Bulma-helper logic as zones.
 ************************************************************/
function build_toolbar(gobj, config)
{
    const tb = config && config.toolbar;
    if(!tb || !is_array(tb.items)) {
        return;
    }

    let priv = gobj.priv;
    let zone_id = tb.zone || find_toolbar_zone(config);
    let $zone = priv.zones[zone_id];
    if(!$zone) {
        log_warning(`C_YUI_SHELL: toolbar target zone '${zone_id}' not found`);
        return;
    }

    /*  Drop any avatar-node references from a previous build.  Today
     *  build_toolbar runs once per shell, but resetting here keeps
     *  avatar_nodes in sync if a future rebuild path is added (mt_start
     *  is the only caller now; a hot-reload helper would stale-leak
     *  every span without this). */
    priv.avatar_nodes = [];
    priv.conn_nodes = [];

    /*  Toolbar labels follow the same i18n contract as nav labels:
     *  every translatable text node carries `i18n: <canonical key>`,
     *  which createElement2 maps to `data-i18n` on the rendered
     *  element.  Apps swap languages by calling
     *  refresh_language(shell.$container, t) — no DOM rebuild here. */
    const toolbar_aria = tb.aria_label || "toolbar";
    let $bar = createElement2(
        ["nav", {class: "yui-toolbar navbar",
                 role: "navigation",
                 "aria-label": toolbar_aria,
                 "data-i18n-aria-label": toolbar_aria},
            [
                ["div", {class: "navbar-brand yui-toolbar-start"}],
                ["div", {class: "navbar-end   yui-toolbar-end"}]
            ]
        ]
    );
    let $start = $bar.querySelector(".yui-toolbar-start");
    let $end   = $bar.querySelector(".yui-toolbar-end");

    for(let it of tb.items) {
        let parent = (it.align === "end") ? $end : $start;
        let kind = classify_toolbar_item(it);

        let $item;
        if(kind === "brand") {
            $item = build_toolbar_brand_item(gobj, it);
        } else if(kind === "avatar") {
            $item = build_toolbar_avatar_item(gobj, it);
        } else if(kind === "connection") {
            $item = build_toolbar_connection_item(gobj, it);
        } else {
            $item = build_toolbar_action_item(gobj, it);
        }
        if(!$item) {
            continue;
        }
        /*  Per-item visibility: same syntax/parser as zones. */
        apply_show_on($item, it.show_on || "");
        parent.appendChild($item);
    }

    $zone.appendChild($bar);
}

/************************************************************
 *  The attributes that turn a toolbar item into a real link, or
 *  null when this item is not one.  Answering null is what keeps
 *  every caller's default (a <button> that dispatches an action)
 *  exactly as it was.
 ************************************************************/
function toolbar_link_attrs(it)
{
    let action = (it && it.action) || {};
    if(action.type !== "link") {
        return null;
    }
    if(empty_string(action.url)) {
        log_warning(
            `C_YUI_SHELL: toolbar item '${it.id||"?"}' has action.type "link" ` +
            `without a url`
        );
        return null;
    }
    let attrs = {href: action.url};
    if(!empty_string(action.target)) {
        attrs.target = action.target;
        if(action.target === "_blank") {
            attrs.rel = "noopener noreferrer";
        }
    }
    return attrs;
}

/************************************************************
 *  Renderer for the default ("action") item kind.
 ************************************************************/
function build_toolbar_action_item(gobj, it)
{
    let children = [];
    let badge = null;
    if(!empty_string(it.icon)) {
        /*  The badge is anchored to the ICON, not to the button: with a
         *  label on (desktop) the button is wide, and a badge pinned to
         *  its corner would float far from the glyph it counts.  The
         *  count, its tone and their rules: yui_badge.js. */
        badge = badge_node(it.badge, it.badge_tone,
            "TOOLBAR_ITEM_BADGE yui-badge yui-toolbar-badge",
            `C_YUI_SHELL: toolbar item '${it.id || "?"}'`);
        children.push(["span", {class: "icon yui-toolbar-icon"},
            [
                ["i", {class: it.icon, "aria-hidden": "true"}],
                badge
            ]
        ]);
    }
    if(!empty_string(it.name)) {
        children.push(["span", {class: "yui-toolbar-item-label", i18n: it.name},
            text_node(it.name)]);
    }

    /*  The name of an item: its `aria_label` -- the toolbar's explicit
     *  name, which wins over a visible `name` that is often a symbol
     *  ("ES/EN") --, else its `name`, else its id: a KEY in every case,
     *  translated by the pass that translates the labels and reached by
     *  a language switch, with a title. Up to 7.26.41 an item with
     *  neither was named by its raw id, with no key and no title.  */
    let name_key = it.aria_label || it.name || it.id || "";
    let btn_attrs = {
        class: "navbar-item yui-toolbar-item is-unselectable",
        type: "button",
        "data-toolbar-item-id": it.id || "",
        "aria-label": name_key
    };
    if(name_key) {
        btn_attrs["data-i18n-aria-label"] = name_key;
    }
    let action_type = (it.action && it.action.type) || "";
    if(action_type === "dropdown") {
        btn_attrs["aria-haspopup"] = "menu";
        btn_attrs["aria-expanded"] = "false";
    }
    /*  Hover tooltip: prefer explicit `tooltip`, then `aria_label`
     *  (usually the same intent — e.g. "Search (Ctrl+F)"), then the
     *  name, then the id: every control carries a title. Skip only
     *  when all are empty, so we don't emit `title=""` noise.
     *  Mirror the value in `data-i18n-title` so refresh_language()
     *  can re-translate the tooltip on language switch. */
    let tip = it.tooltip || name_key;
    if(tip) {
        btn_attrs.title = tip;
        btn_attrs["data-i18n-title"] = tip;
    }
    if(badge && !empty_string(name_key)) {
        /*  The count is part of its name: inside a <button> the badge is
         *  no node of its own for a reader (yui_badge.js).  */
        name_control_with_badge(btn_attrs, badge);
    }
    let link = toolbar_link_attrs(it);
    if(link) {
        delete btn_attrs.type;      /*  meaningless, and invalid, on an <a>  */
        Object.assign(btn_attrs, link);
    }
    let $item = createElement2(
        [link? "a": "button", btn_attrs, children]
    );
    if(!link) {
        $item.addEventListener("click", ev => {
            ev.preventDefault();
            handle_toolbar_action(gobj, it, $item);
        });
    }
    attach_context_action(gobj, $item, it);
    return $item;
}

/************************************************************
 *  Renderer for type:"brand".  Always logo (img) + wordmark
 *  (text).  Action defaults to navigate to the host's home
 *  route; if missing, the brand is a passive label.
 ************************************************************/
function build_toolbar_brand_item(gobj, it)
{
    if(empty_string(it.logo) || empty_string(it.wordmark)) {
        log_warning(
            `C_YUI_SHELL: toolbar brand item '${it.id||"?"}' missing ` +
            `logo and/or wordmark — skipped`
        );
        return null;
    }
    let alt = it.alt || it.wordmark || "";
    let aria_key = it.aria_label || it.wordmark || it.id || "";
    let i18n_aria = it.aria_label || it.wordmark;
    let attrs = {
        class: "navbar-item yui-toolbar-item yui-toolbar-brand is-unselectable",
        "data-toolbar-item-id": it.id || "",
        "aria-label": aria_key
    };
    if(i18n_aria) {
        attrs["data-i18n-aria-label"] = i18n_aria;
    }
    let action_type = (it.action && it.action.type) || "";
    let tag = "button";
    if(action_type === "dropdown") {
        attrs["aria-haspopup"] = "menu";
        attrs["aria-expanded"] = "false";
    }
    let link = toolbar_link_attrs(it);
    if(link) {
        tag = "a";
        Object.assign(attrs, link);
    } else if(action_type === "") {
        /*  Passive brand: no action — render a div so it is not
         *  keyboard-focused and screen readers don't announce a
         *  pressable control. */
        tag = "div";
    } else {
        attrs.type = "button";
    }
    let tip = it.tooltip || i18n_aria;
    if(tag !== "div" && tip) {
        attrs.title = tip;
        attrs["data-i18n-title"] = tip;
    }
    let $item = createElement2([tag, attrs, [
        ["img", {class: "yui-toolbar-brand-logo",
                 src: it.logo, alt: alt}],
        ["span", {class: "yui-toolbar-brand-wordmark", i18n: it.wordmark},
            it.wordmark]
    ]]);
    if(action_type !== "" && !link) {
        $item.addEventListener("click", ev => {
            ev.preventDefault();
            handle_toolbar_action(gobj, it, $item);
        });
    }
    return $item;
}

/************************************************************
 *  Renderer for type:"avatar".  The <span> that holds the
 *  initials is registered in priv.avatar_nodes so a single
 *  refresh_avatars() call repaints every avatar after the host
 *  swaps the provider.
 ************************************************************/
function build_toolbar_avatar_item(gobj, it)
{
    let priv = gobj.priv;
    /*  Named by its `aria_label`, else its `name`, else the library's
     *  own "user menu" -- the KEY its aria-label shows from the start.
     *  Up to 7.26.41 an avatar with neither showed its raw id until a
     *  pass of translation replaced it with that key.  */
    const name_key = it.aria_label || it.name || "user menu";
    let action_type = (it.action && it.action.type) || "";
    let attrs = {
        class: "navbar-item yui-toolbar-item yui-toolbar-avatar is-unselectable",
        type: "button",
        "data-toolbar-item-id": it.id || "",
        "aria-label": name_key,
        "data-i18n-aria-label": name_key
    };
    if(action_type === "dropdown") {
        attrs["aria-haspopup"] = "menu";
        attrs["aria-expanded"] = "false";
    }
    let tip = it.tooltip || name_key;
    if(tip) {
        attrs.title = tip;
        attrs["data-i18n-title"] = tip;
    }
    let $initials = createElement2(["span", {class: "yui-avatar"}, ""]);
    let $item = createElement2(["button", attrs, [$initials]]);
    if(action_type !== "") {
        $item.addEventListener("click", ev => {
            ev.preventDefault();
            handle_toolbar_action(gobj, it, $item);
        });
    }
    /*  Register and paint once with whatever provider exists today
     *  (host may register it later via yui_shell_set_avatar_provider). */
    priv.avatar_nodes.push($initials);
    paint_avatar(priv, $initials);
    return $item;
}

/*  Read initials from the registered provider (if any) and write them
 *  into a single avatar node.  The provider is a host-supplied callback
 *  () => string; gobj-ui never reaches into localStorage or app attrs. */
function paint_avatar(priv, $node)
{
    let provider = priv && priv.avatar_provider;
    let s = "";
    if(typeof provider === "function") {
        try {
            s = String(provider() || "");
        } catch(e) {
            log_warning(`C_YUI_SHELL: avatar provider threw: ${e}`);
            s = "";
        }
    }
    $node.textContent = s;
}

function refresh_avatars(gobj)
{
    let priv = gobj.priv;
    if(!priv || !is_array(priv.avatar_nodes)) {
        return;
    }
    for(let $n of priv.avatar_nodes) {
        paint_avatar(priv, $n);
    }
}

/************************************************************
 *  Wire an optional secondary (right-click) action on a
 *  toolbar item.  Same action shape as `action`; used e.g. by
 *  the connection indicator to open a dev panel on right-click.
 *  The item goes along whole, with the secondary action in place
 *  of its own: a menu it opens is named as its trigger is (up to
 *  7.26.42 it went as `{id, action}`, and the menu was named by
 *  the raw id whatever the item declared).
 ************************************************************/
function attach_context_action(gobj, $item, it)
{
    if(!it || !it.context_action) {
        return;
    }
    $item.addEventListener("contextmenu", ev => {
        ev.preventDefault();
        handle_toolbar_action(
            gobj, {...it, action: it.context_action}, $item
        );
    });
}

/************************************************************
 *  Renderer for type:"connection" — a small status dot that
 *  reflects the backend connection.  The host drives the state
 *  via yui_shell_set_connection_state(shell, bool); the dot
 *  <span> is registered in priv.conn_nodes.  Optional `action`
 *  (left-click) and `context_action` (right-click) are honored.
 ************************************************************/
function build_toolbar_connection_item(gobj, it)
{
    let priv = gobj.priv;
    /*  Named as the avatar is: its `aria_label`, else its `name`, else
     *  the library's own "backend connection", the key its aria-label
     *  shows from the start (it was the raw id until a pass).  */
    const name_key = it.aria_label || it.name || "backend connection";
    let attrs = {
        class: "navbar-item yui-toolbar-item yui-toolbar-conn " +
               "is-unselectable is-disconnected",
        type: "button",
        "data-toolbar-item-id": it.id || "",
        "aria-label": name_key,
        "data-i18n-aria-label": name_key
    };
    let tip = it.tooltip || name_key;
    if(tip) {
        attrs.title = tip;
        attrs["data-i18n-title"] = tip;
    }
    let $dot  = createElement2(["span", {class: "yui-conn-dot"}, ""]);
    let $item = createElement2(["button", attrs, [$dot]]);
    let action_type = (it.action && it.action.type) || "";
    if(action_type !== "") {
        $item.addEventListener("click", ev => {
            ev.preventDefault();
            handle_toolbar_action(gobj, it, $item);
        });
    }
    attach_context_action(gobj, $item, it);
    priv.conn_nodes.push($item);
    return $item;
}

function find_toolbar_zone(config)
{
    let zones = (config && config.shell && config.shell.zones) || {};
    for(let z in zones) {
        if(zones[z].host === "toolbar") {
            return z;
        }
    }
    return "top";
}

/************************************************************
 *  True when a click on `route` resolves to an action route whose
 *  flavour RESTORES the previous resting URL by rewriting the
 *  current history entry ("back", "none"/"").  Pushing the action
 *  hash first would leave that rewritten entry as an exact
 *  duplicate of the resting entry below it — one dead Back press
 *  per click.  The click entry points navigate those directly
 *  instead of going through the hash.  ("stay" and "<route>" keep
 *  the push: their URL genuinely moves.)
 ************************************************************/
function route_restores_url(gobj, route)
{
    let priv = gobj.priv;
    if(!priv || !priv.item_index) {
        return false;
    }
    let r = resolve_route(priv.item_index, normalize_route(route));
    let target = r && r.entry && r.entry.target;
    if(!target || target.kind !== "action") {
        return false;
    }
    return target.redirect === "back" ||
           target.redirect === "none" ||
           empty_string(target.redirect);
}

function handle_toolbar_action(gobj, item, $trigger)
{
    let action = (item && item.action) || {};
    switch(action.type) {
        case "navigate":
            if(!empty_string(action.route)) {
                if(gobj_read_attr(gobj, "use_hash") &&
                        !route_restores_url(gobj, action.route)) {
                    let h = route_to_hash(action.route);
                    if(window.location.hash !== h) {
                        window.location.hash = h;   /*  fires hashchange  */
                    } else {
                        /*  Same hash: hashchange won't fire — navigate
                         *  explicitly so a re-click still acts (e.g.
                         *  toggling a redirect:"stay" overlay whose URL
                         *  is already this route).  Mirrors
                         *  ac_nav_clicked. */
                        navigate_to(gobj, action.route);
                    }
                } else {
                    navigate_to(gobj, action.route);
                }
            }
            break;
        case "drawer": {
            let op = action.op || "toggle";
            let menu_id = action.menu_id || null;
            if(op === "open") {
                open_drawer(gobj, menu_id);
            }
            else if(op === "close") {
                close_drawer(gobj, menu_id);
            }
            else {
                toggle_drawer(gobj, menu_id);
            }
            break;
        }
        case "event":
            /*  Publish whatever event name the JSON requested.  The shell
             *  is created with gcflag_no_check_output_events so it acts as
             *  an intermediate that forwards arbitrary user-defined events
             *  without each app having to extend our event_types table. */
            if(!empty_string(action.event)) {
                gobj_publish_event(gobj, action.event, action.kw || {});
            }
            break;
        case "dropdown":
            toggle_toolbar_dropdown(gobj, item, action, $trigger);
            break;
        case "link":
            /*  Reached only from the renderers that stay buttons (avatar,
             *  and the entries inside a dropdown panel). The anchor
             *  renderers never come through here. */
            if(!empty_string(action.url)) {
                if(action.target === "_blank") {
                    window.open(action.url, "_blank", "noopener,noreferrer");
                } else {
                    window.location.assign(action.url);
                }
            } else {
                log_warning(
                    `C_YUI_SHELL: toolbar item '${item.id||"?"}' has action.type ` +
                    `"link" without a url`
                );
            }
            break;
        default:
            log_warning(
                `C_YUI_SHELL: toolbar item '${item.id||"?"}' has no/unknown action.type`
            );
    }
}

/************************************************************
 *  Toolbar dropdown — open/close a panel anchored to the
 *  trigger button.  One dropdown at a time: a second click on
 *  any trigger first closes whatever was open, even if the
 *  trigger differs.
 ************************************************************/
function toggle_toolbar_dropdown(gobj, item, action, $trigger)
{
    let priv = gobj.priv;
    if(!priv) {
        return;
    }
    let already_open = priv.active_dropdown &&
                       priv.active_dropdown.__yui_trigger__ === $trigger;
    close_toolbar_dropdown(gobj);
    if(already_open) {
        return;
    }
    open_toolbar_dropdown(gobj, item, action, $trigger);
}

function open_toolbar_dropdown(gobj, item, action, $trigger)
{
    let priv = gobj.priv;
    if(!priv || !priv.layers || !priv.layers.popup) {
        return;
    }

    /*  The panel mounts on priv.layers.popup, a sibling of the shell's
     *  $container, and is (re)built lazily on every open — AFTER the
     *  host's one-time refresh_language($container, t).  So its i18n
     *  text nodes (item names, aria) would never be translated: fine
     *  in English where key == text, broken in any other locale.
     *  The fix is below: when the host has registered a translator
     *  (yui_shell_set_translator), re-apply it to the freshly built
     *  $panel.  Rebuilt per open ⇒ a later language switch is picked
     *  up the next time the dropdown opens.
     *
     *  The menu is named as its trigger is (build_toolbar_*): its
     *  `aria_label`, else its `name`, else -- an avatar -- the library's
     *  "user menu", else its id; a KEY in every case. Up to 7.26.41 a
     *  menu whose trigger had neither `aria_label` nor `name` was named
     *  by the raw id, and an avatar's said "user" where its button said
     *  "user menu". (A brand that opens a menu, which no app has, names
     *  it by its `aria_label` or its id, not by its wordmark.)  */
    const name_key = (item && (item.aria_label || item.name ||
        (classify_toolbar_item(item) === "avatar" ? "user menu" : item.id))) || "menu";
    let $panel = createElement2(["div", {
        class: "yui-toolbar-dropdown-panel",
        role: "menu",
        "aria-label": name_key,
        "data-i18n-aria-label": name_key,
        "data-toolbar-dropdown-for": (item && item.id) || ""
    }]);

    let rows = shown_dropdown_items(
        is_array(action.items) ? action.items : [],
        priv.hidden_entries.get(item && item.id)
    );
    for(let i = 0; i < rows.length; i++) {
        let sub = rows[i];
        let $row = build_dropdown_row(gobj, /* i18n: data */ sub, i);    // the app's shell declaration
        if(!$row) {
            continue;
        }
        apply_show_on($row, (sub && sub.show_on) || "");
        $panel.appendChild($row);
    }

    /*  Position fixed-anchored to the trigger.  Right-aligned when the
     *  trigger sits in the navbar-end half of the bar (heuristic:
     *  .navbar-end ancestor); otherwise left-aligned.  This keeps the
     *  panel inside the viewport for both burger-side and user-side
     *  triggers without app-level CSS hacks. */
    let rect = $trigger.getBoundingClientRect();
    let style_parts = ["position:fixed",
                       `top:${Math.round(rect.bottom)}px`];
    let in_end = !!$trigger.closest(".navbar-end");
    if(in_end) {
        let right = window.innerWidth - rect.right;
        style_parts.push(`right:${Math.max(0, Math.round(right))}px`);
    } else {
        style_parts.push(`left:${Math.max(0, Math.round(rect.left))}px`);
    }
    $panel.setAttribute("style", style_parts.join(";"));

    priv.layers.popup.appendChild($panel);

    /*  Now that it HAS a width, keep it inside the viewport on both
     *  edges.  The anchoring above guards only the edge it aligns to,
     *  so a right-aligned panel whose trigger sits near the LEFT of the
     *  bar hangs off the left side — which is what every navbar-end
     *  trigger does under dir="rtl": in Arabic the language menu opened
     *  at left:-60px with its first characters unreachable.  Measure,
     *  clamp, and pin with `left` so there is one source of truth. */
    let margin = 8;
    let pw = $panel.offsetWidth;
    let pos = $panel.getBoundingClientRect();
    let left = pos.left;
    if(left + pw > window.innerWidth - margin) {
        left = window.innerWidth - pw - margin;
    }
    if(left < margin) {
        left = margin;
    }
    if(Math.round(left) !== Math.round(pos.left)) {
        $panel.style.right = "auto";
        $panel.style.left = `${Math.round(left)}px`;
    }
    /*  And inside it vertically: on a short phone screen a long menu
     *  (one row per language) ran off the bottom, out of reach. It
     *  scrolls inside itself instead (see `dismiss` below).  */
    let max_h = window.innerHeight - Math.max(0, pos.top) - margin;
    if(max_h > 0) {
        $panel.style.maxHeight = `${Math.round(max_h)}px`;
        $panel.style.overflowY = "auto";
    }

    /*  Translate the lazily-built panel (see the note above). */
    yui_shell_translate(gobj, $panel);

    /*  Click-outside (capture-phase mousedown) closes the dropdown.
     *  Capture phase so a click on a sibling toolbar trigger lands
     *  here BEFORE that trigger's own handler runs and reopens us. */
    let backdrop = ev => {
        if($panel.contains(ev.target)) {
            return;
        }
        if($trigger && $trigger.contains(ev.target)) {
            return;     /*  trigger click toggles via its own handler  */
        }
        close_toolbar_dropdown(gobj);
    };
    document.addEventListener("mousedown", backdrop, true);

    /*  Scroll/resize: the panel anchor was frozen at open time from
     *  getBoundingClientRect(); any layout shift drifts it from the
     *  trigger.  Match native <select> UX and dismiss on either.
     *  Capture-phase + passive scroll so we hear all scrollers (any
     *  ancestor, not just window) without blocking them. */
    let dismiss = (ev) => {
        /*  The panel's own scroll is the reader reaching its last rows,
         *  not a layout shift.  */
        if(ev && ev.type === "scroll" && ev.target && ev.target !== document &&
                $panel.contains(ev.target)) {
            return;
        }
        close_toolbar_dropdown(gobj);
    };
    document.addEventListener("scroll", dismiss, {capture: true, passive: true});
    window.addEventListener("resize", dismiss);

    let close_fn = () => close_toolbar_dropdown(gobj);
    $panel.__yui_close_handler__   = close_fn;
    $panel.__yui_backdrop_handler__ = backdrop;
    $panel.__yui_dismiss_handler__  = dismiss;
    $panel.__yui_trigger__          = $trigger || null;
    push_escape(gobj, "popup", close_fn, close_fn);

    /*  Focus trap inside the panel — same module modals/drawers use. */
    $panel.__yui_focus_release__ = activate_focus_trap_on($panel);

    if($trigger) {
        $trigger.setAttribute("aria-expanded", "true");
    }
    priv.active_dropdown = $panel;
}

function close_toolbar_dropdown(gobj)
{
    let priv = gobj.priv;
    if(!priv) {
        return;
    }
    let $panel = priv.active_dropdown;
    if(!$panel) {
        return;
    }
    if($panel.__yui_focus_release__) {
        $panel.__yui_focus_release__();
        $panel.__yui_focus_release__ = null;
    }
    if($panel.__yui_close_handler__) {
        pop_escape(gobj, $panel.__yui_close_handler__);
        $panel.__yui_close_handler__ = null;
    }
    if($panel.__yui_backdrop_handler__) {
        document.removeEventListener("mousedown",
                                     $panel.__yui_backdrop_handler__, true);
        $panel.__yui_backdrop_handler__ = null;
    }
    if($panel.__yui_dismiss_handler__) {
        document.removeEventListener("scroll",
                                     $panel.__yui_dismiss_handler__,
                                     {capture: true});
        window.removeEventListener("resize", $panel.__yui_dismiss_handler__);
        $panel.__yui_dismiss_handler__ = null;
    }
    if($panel.__yui_trigger__) {
        $panel.__yui_trigger__.setAttribute("aria-expanded", "false");
        $panel.__yui_trigger__ = null;
    }
    if($panel.parentNode) {
        $panel.parentNode.removeChild($panel);
    }
    priv.active_dropdown = null;
}

function build_dropdown_row(gobj, sub, idx)
{
    if(!sub || typeof sub !== "object") {
        return null;
    }
    if(sub.type === "divider") {
        return createElement2(["div", {
            class: "yui-toolbar-dropdown-divider",
            role: "separator"
        }]);
    }
    if(!sub.action || typeof sub.action !== "object") {
        log_warning(
            `C_YUI_SHELL: dropdown item [${idx}] '${sub.id||"?"}' has no action — skipped`
        );
        return null;
    }
    let children = [];
    /*  Leading glyph: either an icon CLASS or an IMAGE.
     *
     *  `image` (a URL or a data: URI) exists for what the icon set
     *  cannot express: the icons are CSS masks, so they are strictly
     *  MONOCHROME, and a flag per language — the motivating case — is
     *  not.  It is deliberately an <img src> and NOT raw markup: an
     *  SVG loaded through <img> cannot run script, so this stays safe
     *  even if a caller ever feeds it a value that came from a
     *  backend.  An API that took markup would be one refactor away
     *  from an XSS. */
    if(!empty_string(sub.image)) {
        children.push(["span", {class: "yui-toolbar-dropdown-glyph"},
            ["img", {src: sub.image, alt: "", "aria-hidden": "true"}]]);
    } else if(!empty_string(sub.icon)) {
        children.push(["span", {class: "icon"},
            ["i", {class: sub.icon, "aria-hidden": "true"}]]);
    }
    if(!empty_string(sub.name)) {
        children.push(["span", {class: "yui-toolbar-dropdown-label",
                                i18n: sub.name}, text_node(sub.name)]);
    }
    /*  Trailing check for the ACTIVE option.  The element is always
     *  rendered and hidden by CSS when not selected, so every row keeps
     *  the same width and the list does not jump as the choice moves. */
    children.push(["span", {class: "yui-toolbar-dropdown-check"},
        ["i", {class: "yi-check", "aria-hidden": "true"}]]);

    /*  Named as a toolbar item is: its `aria_label`, else its `name`,
     *  else its id -- a KEY in every case, with a title (an icon row
     *  without a name was named by its raw id up to 7.26.41).  */
    let name_key = sub.aria_label || sub.name || sub.id || "";
    let attrs = {
        class: "yui-toolbar-dropdown-item" + (sub.selected ? " is-selected" : ""),
        type: "button",
        role: "menuitemradio",
        "aria-checked": sub.selected ? "true" : "false",
        "data-dropdown-item-id": sub.id || "",
        "aria-label": name_key
    };
    if(name_key) {
        attrs["data-i18n-aria-label"] = name_key;
        attrs.title = name_key;
        attrs["data-i18n-title"] = name_key;
    }
    let $btn = createElement2(["button", attrs, children]);
    $btn.addEventListener("click", ev => {
        ev.preventDefault();
        /*  Close BEFORE dispatching: navigate may rebuild stage,
         *  event may open a modal — either way the dropdown should
         *  not linger on top.  Nested dropdowns are rejected by
         *  validate_dropdown_action so we don't recurse here. */
        close_toolbar_dropdown(gobj);
        handle_toolbar_action(gobj, sub, $btn);
    });
    return $btn;
}

/************************************************************
 *  Create all views whose item declares lifecycle:"eager".
 *  They are mounted hidden; navigate_to() will reveal them.
 ************************************************************/
function preinstantiate_eager_views(gobj)
{
    let priv = gobj.priv;
    for(let route in priv.item_index) {
        let entry = priv.item_index[route];
        let t = entry.target;
        if(!t || t.lifecycle !== "eager") {
            continue;
        }
        let stage_name = entry.stage || "main";
        let stage = priv.stages[stage_name];
        if(!stage) {
            log_warning(`C_YUI_SHELL: eager view ${route} has no stage '${stage_name}'`);
            continue;
        }
        if(stage.items[route]) {
            continue;          /*  already built */
        }
        let view = build_view_gobj(gobj, entry, route, stage);
        if(!view) {
            continue;
        }
        stage.items[route] = view;
        let $c = gobj_read_attr(view, "$container");
        if($c) {
            $c.classList.add("is-hidden");
        }
    }
}

/************************************************************
 *  Drawer API — toggle/open/close a nav rendered with
 *  layout:"drawer".  menu_id is optional; if omitted, acts on
 *  the first drawer found.
 ************************************************************/
function drawers(gobj, menu_id)
{
    let priv = gobj.priv;
    let out = [];
    for(let nav of priv.navs) {
        if(gobj_read_attr(nav, "layout") !== "drawer") {
            continue;
        }
        if(menu_id && gobj_read_attr(nav, "menu_id") !== menu_id) {
            continue;
        }
        let $c = gobj_read_attr(nav, "$container");
        if($c) {
            out.push($c);
        }
    }
    return out;
}

/************************************************************
 *  An Escape that closed an inline editor (a table cell) took the
 *  focus with it, to <body>: the overlay that holds the focus (the
 *  top trap: a dialog, a drawer) takes it back, as a window does --
 *  a reader was left on the page, outside the dialog it was in.
 ************************************************************/
function take_back_focus(ev)
{
    if(!ev.target || ev.target.isConnected !== false) {
        return;
    }
    let active = document.activeElement;
    if(active && active !== document.body) {
        return;
    }
    let $panel = focus_trap_panel();
    if(!$panel || $panel.isConnected === false) {
        return;
    }
    if(!$panel.hasAttribute("tabindex")) {
        $panel.setAttribute("tabindex", "-1");     /*  focusable, not in the Tab order  */
    }
    $panel.focus();
}

/************************************************************
 *  Escape priority chain helpers — push/pop a {layer, handler}
 *  record on `priv.escape_stack`.  Escape calls the top entry
 *  only and consumes the event; LIFO ordering naturally matches
 *  the z-index layering most apps use (drawer at the bottom,
 *  modal on top, popup on top of that).
 *
 *  `teardown` is the overlay's UNCONDITIONAL close, what the shell
 *  runs when it stops with the overlay still up (close_overlays);
 *  `handler` may be a guarded one (a modal's before_close).
 ************************************************************/
function push_escape(gobj, layer, handler, teardown)
{
    let priv = gobj.priv;
    if(!priv || !priv.escape_stack) {
        log_warning(`C_YUI_SHELL: push_escape('${layer}') on a shell that is gone: Escape will not close it`);
        return;
    }
    priv.escape_seq += 1;
    priv.escape_stack.push({
        layer: layer,
        handler: handler,
        teardown: (typeof teardown === "function") ? teardown : null,
        seq: priv.escape_seq
    });
}

/************************************************************
 *  Close every overlay still up, the top first, as if each had
 *  been dismissed: a shell that stops -- a logout, a session cut
 *  -- with a drawer, a modal or a question open. Up to gobj-ui
 *  7.26.45 only the toolbar dropdown was closed: the others kept
 *  their focus trap, and every window opened afterwards believed
 *  itself under an overlay and took no focus; a question never
 *  answered. Run before the views stop, so what an overlay's
 *  on_close calls is still alive. An overlay pushed with no
 *  teardown is left to its owner.
 ************************************************************/
function close_overlays(gobj)
{
    let priv = gobj.priv;
    if(!priv || !priv.escape_stack) {
        return;
    }
    let entries = priv.escape_stack.slice().reverse();
    for(let entry of entries) {
        if(!entry.teardown) {
            continue;
        }
        try {
            entry.teardown();
        } catch(e) {
            log_warning(`C_YUI_SHELL: closing the '${entry.layer}' overlay at stop failed: ${e}`);
        }
    }
}

/************************************************************
 *  What a shell that stops does with its overlays: their
 *  history markers are left where they are, and then they are
 *  closed (close_overlays). The overlay stack is emptied FIRST,
 *  so no close -- of an overlay closed here, or of a window
 *  closed later -- retires its marker with a history.back().
 *  Such a back() is asynchronous and a stopped shell no longer
 *  hears where it lands: up to gobj-ui 7.26.46 a logout followed
 *  by a new shell in the same turn had it taken by the new
 *  shell's first window (Chromium stepped back off that window's
 *  marker, Firefox dropped the back()), and the next Back left
 *  the page. A marker left in place is inert, as a drained one
 *  is: a later Back lands on it and is absorbed.
 ************************************************************/
function retire_overlays(gobj)
{
    let priv = gobj.priv;
    if(priv && priv.overlay_stack) {
        priv.overlay_stack.splice(0);
    }
    let outer = __retiring_shell__;
    __retiring_shell__ = gobj;
    try {
        close_overlays(gobj);
    } finally {
        __retiring_shell__ = outer;
    }
}

/************************************************************
 *  The history a shell that stops leaves to the next one.
 *
 *  Its markers and the action entries of its `stay` routes
 *  are dead now: a Back onto one closes nothing (up to gobj-ui
 *  7.26.48 they stayed, one more dead Back per overlay and per
 *  logout, accumulating). It cannot take them off itself: a
 *  back() is asynchronous and it no longer hears where it
 *  lands. They go to __dead_entries__, and the next shell takes
 *  them off at its start (retire_dead_entries()). A back() of
 *  its own still in flight goes to __orphan_back__, which a
 *  shell started before it lands adopts.
 *
 *  A page with no next shell keeps them: with no router on the
 *  page, a Back over the app's own entries changes nothing on
 *  screen anyway, and the next shell retires them all the same --
 *  at its start, or when a traversal of the reader's lands on them
 *  if the reader moved meanwhile.
 ************************************************************/
function hand_over_history(gobj)
{
    let priv = gobj.priv;
    for(let key of priv.own_entries) {
        __dead_entries__.add(key);
    }
    priv.own_entries = [];

    if(priv.expected_pops > 0) {
        if(__orphan_back__) {
            drop_orphan_back("another shell stopped with a back() in flight");
        }
        let orphan = {
            pops:         priv.expected_pops,
            hash:         priv.expected_pop_hash,
            restore_hash: priv.restore_hash,
            ids:          priv.expected_pop_ids.slice(),
            /*  A monotonic clock, as given_up's.  */
            since:        performance.now(),
            listener:     null
        };
        /*  Only counts the landing: with no shell to restore a
         *  position on screen, the URL is put back as a shell would.  */
        orphan.listener = () => {
            orphan.pops--;
            if(orphan.pops > 0) {
                return;
            }
            if(orphan.restore_hash && window.location.hash !== orphan.restore_hash) {
                try {
                    window.history.replaceState(window.history.state, "", orphan.restore_hash);
                } catch(e) {
                    log_warning(`C_YUI_SHELL: restoring '${orphan.restore_hash}' failed: ${e}`);
                }
            }
            drop_orphan_back(null);
        };
        window.addEventListener("popstate", orphan.listener);
        __orphan_back__ = orphan;
    }
}

function drop_orphan_back(reason)
{
    let orphan = __orphan_back__;
    if(!orphan) {
        return;
    }
    __orphan_back__ = null;
    window.removeEventListener("popstate", orphan.listener);
    if(reason) {
        log_warning(`C_YUI_SHELL: a back() of a stopped shell is no longer waited for: ${reason}`);
    }
}

/************************************************************
 *  A shell that starts while a back() of a stopped one is in
 *  flight waits for it as for one of its own: an overlay it
 *  opens meanwhile gets its marker after the landing, and a
 *  route it pushes runs after it. Pushed before, Chromium runs
 *  the traversal from the new entry and Firefox drops it.
 ************************************************************/
function adopt_orphan_back(gobj)
{
    let orphan = __orphan_back__;
    if(!orphan) {
        return;
    }
    if(performance.now() - orphan.since > DEFERRED_ROUTE_WAIT_MS) {
        drop_orphan_back(`it did not land in ${DEFERRED_ROUTE_WAIT_MS} ms`);
        return;
    }
    __orphan_back__ = null;
    window.removeEventListener("popstate", orphan.listener);
    let priv = gobj.priv;
    priv.expected_pops = orphan.pops;
    priv.expected_pop_hash = orphan.hash;
    priv.restore_hash = orphan.restore_hash;
    priv.expected_pop_ids = orphan.ids;
    arm_back_wait(gobj);
}

/************************************************************
 *  A reload is a shell going away with its overlays up, and
 *  no stop: the entries it made stay in the session history,
 *  and they are entries of the new document too (a Back onto
 *  one is a popstate, not a load). Their keys are kept in the
 *  tab's sessionStorage when the page goes, and the first
 *  shell of the new document takes them off as a stop's.
 ************************************************************/
const DEAD_ENTRIES_STORAGE_KEY = "yui_shell_dead_entries";
let __dead_entries_kept__ = false;

function keep_dead_entries_across_reload()
{
    if(__dead_entries_kept__) {
        return;
    }
    __dead_entries_kept__ = true;
    let storage = null;
    try {
        storage = window.sessionStorage;
    } catch(e) {
        log_warning(`C_YUI_SHELL: no sessionStorage, a reload keeps its dead history entries: ${e}`);
        return;
    }
    if(!storage) {
        return;
    }
    let raw = null;
    try {
        raw = storage.getItem(DEAD_ENTRIES_STORAGE_KEY);
        storage.removeItem(DEAD_ENTRIES_STORAGE_KEY);
    } catch(e) {
        log_warning(`C_YUI_SHELL: reading the dead history entries of the last load failed: ${e}`);
    }
    if(raw) {
        let keys = null;
        try {
            keys = JSON.parse(raw);
        } catch(e) {
            log_warning(`C_YUI_SHELL: the dead history entries of the last load are not json: ${e}`);
        }
        if(Array.isArray(keys)) {
            for(let key of keys) {
                if(typeof key === "string") {
                    __dead_entries__.add(key);
                }
            }
        }
    }
    window.addEventListener("pagehide", () => {
        let keys = new Set(__dead_entries__);
        for(let shell of __live_shells__) {
            for(let key of (shell.priv && shell.priv.own_entries) || []) {
                keys.add(key);
            }
        }
        try {
            if(keys.size > 0) {
                storage.setItem(DEAD_ENTRIES_STORAGE_KEY, JSON.stringify([...keys]));
            } else {
                storage.removeItem(DEAD_ENTRIES_STORAGE_KEY);
            }
        } catch(e) {
            log_warning(`C_YUI_SHELL: keeping the dead history entries for the next load failed: ${e}`);
        }
    });
}

/*  The key of the current session-history entry, or null without the
 *  Navigation API (then nothing is retired: the dead entries stay, as
 *  up to gobj-ui 7.26.48).  */
function current_entry_key()
{
    let nav = window.navigation;
    if(!nav || !nav.currentEntry || typeof nav.entries !== "function") {
        return null;
    }
    return nav.currentEntry.key || null;
}

/*  The current entry is this shell's: a marker it pushed, or the entry
 *  of a `stay` route it parked an overlay on.  */
const OWN_ENTRIES_PRUNE_AT = 64;

function note_own_entry(gobj)
{
    let priv = gobj.priv;
    let key = current_entry_key();
    if(!key || priv.own_entries.includes(key)) {
        return;
    }
    __dead_entries__.delete(key);
    priv.own_entries.push(key);
    if(priv.own_entries.length > OWN_ENTRIES_PRUNE_AT) {
        /*  Entries cut off by a push are gone for good.  */
        let alive = new Set(window.navigation.entries().map(e => e.key));
        priv.own_entries = priv.own_entries.filter(k => alive.has(k));
    }
}

/************************************************************
 *  Take off, with ONE history.go(-n), the dead entries a
 *  stopped shell left under the current one (hand_over_history).
 *  The walk stops at the first entry that is not dead, so it
 *  never goes past an entry of the reader's, and at the first
 *  entry of the current document: a navigation to another page
 *  with replace keeps the entry's key, so a later document can
 *  sit on the key of a dead marker, over the entries of the one
 *  before it (up to gobj-ui 7.26.50 the walk went into them and
 *  that document was loaded again). After a reload every entry
 *  is the new document's, and its dead ones go.
 *
 *  With `from` (the index a traversal of the reader's came
 *  from), it goes on over the dead entries that traversal landed
 *  on, the way it was going: down to the first live one under
 *  them, or up to the first live one over them -- there is none
 *  when they are the newest, and nothing moves. Dead entries
 *  under an entry of the reader's are taken off that way: the
 *  start of a shell never goes past one.
 *
 *  The traversal is this shell's own (expected_pops): its
 *  overlays' markers and the routes it pushes wait for the
 *  landing. At the start, a position the URL holds is put back
 *  on the entry it lands on, as for any back() of ours
 *  (restore_hash). The keys stay dead while their entries
 *  exist: a later Back or Forward onto them goes over them too.
 *  Returns true when it went.
 ************************************************************/
function retire_dead_entries(gobj, from, hash_moved)
{
    let priv = gobj.priv;
    let reader = (typeof from === "number");
    if(__dead_entries__.size === 0 || priv.expected_pops > 0 ||
            !priv.popstate_handler || !current_entry_key()) {
        return false;
    }
    let nav = window.navigation;
    let entries = nav.entries();
    let index = nav.currentEntry.index;
    let alive = new Set(entries.map(e => e.key));
    for(let key of __dead_entries__) {
        if(!alive.has(key)) {
            __dead_entries__.delete(key);
        }
    }
    if(reader && (from === index || !__dead_entries__.has(entries[index].key))) {
        return false;
    }
    let step = (reader && from < index)? 1 : -1;
    let landing = index;
    while(__dead_entries__.has(entries[landing].key)) {
        let next = landing + step;
        if(next < 0 || next >= entries.length || !entries[next].sameDocument) {
            break;
        }
        landing = next;
    }
    if(step > 0 && __dead_entries__.has(entries[landing].key)) {
        return false;
    }
    let steps = landing - index;
    if(steps === 0) {
        return false;
    }
    let landing_hash = "";
    try {
        landing_hash = new URL(entries[landing].url).hash;
    } catch(e) {
        log_warning(`C_YUI_SHELL: the entry past the dead ones has no url: ${e}`);
        return false;
    }
    priv.expected_pops++;
    priv.expected_pop_hash = landing_hash;
    if(reader) {
        priv.restore_hash = "";
        /*  The hashchange of the landing on the dead entry is queued
         *  before ours lands, and is not the reader's destination.  */
        if(hash_moved && window.location.hash !== landing_hash) {
            priv.skip_hash = window.location.hash;
        }
    } else {
        priv.restore_hash = (window.location.hash !== landing_hash)? window.location.hash : "";
    }
    try {
        window.history.go(steps);
    } catch(e) {
        priv.expected_pops--;
        priv.restore_hash = "";
        priv.skip_hash = "";
        log_warning(`C_YUI_SHELL: going over ${Math.abs(steps)} dead history entries failed: ${e}`);
        return false;
    }
    clear_deferred_timer(gobj);     // a wait that just ended goes on: bound it again
    arm_back_wait(gobj);
    return true;
}

function pop_escape(gobj, handler)
{
    let priv = gobj.priv;
    if(!priv || !priv.escape_stack) {
        return;     /*  not an error: an overlay closing after its shell was torn down  */
    }
    let idx = priv.escape_stack.findIndex(e => e.handler === handler);
    if(idx >= 0) {
        priv.escape_stack.splice(idx, 1);
    }
}

/************************************************************
 *  Overlay history integration — Back button ↔ modals/windows.
 *
 *  An overlay that wants the browser Back button to close it (modal,
 *  floating window) registers on open with push_overlay_history and
 *  calls overlay_dismissed when it closes by ANY other path.
 *
 *  On open we push a synthetic history entry that keeps the current
 *  hash, so routing is untouched.  The two close paths converge on the
 *  same overlay_stack, and membership in it disambiguates which one ran:
 *
 *    - Back pressed  → popstate pops the entry and calls entry.close();
 *      the browser already dropped the history entry, so the later
 *      overlay_dismissed finds the entry gone and does nothing.
 *    - X/Escape/code → the overlay's close runs first (entry still on
 *      the stack), overlay_dismissed removes it and history.back()s to
 *      retire the still-present browser entry (that popstate is counted
 *      in expected_pops and ignored).
 *
 *  The synthetic entry carries a state marker ({__yui_overlay__: id})
 *  recording which overlay it belongs to.  Route navigation interplay:
 *    - fragment navigations fire popstate too (all engines), so the
 *      popstate handler treats only SAME-HASH landings as overlay pops;
 *      a hash-changing landing is a route move owned by hashchange.
 *    - navigate_to() drains (closes) every registered overlay when the
 *      RESTING route changes — overlays are transient and do not
 *      outlive the view they float above.  An action route or a
 *      subpath-only move keeps them open.  An overlay registered with
 *      `keep_on_navigate` opts OUT of the drain: it is a NAVIGATION
 *      PANEL, not a thing floating above one view — the site map is
 *      the reference case, where every row click is meant to move the
 *      user with the panel still up.
 *    - a drained/buried entry is left INERT: overlay_dismissed only
 *      history.back()s when the marker is the CURRENT history entry
 *      (adjacent, so the back() is invisible) — never over real route
 *      entries (that teleported the user).  A later Back absorbs an
 *      inert entry as a same-hash no-op.
 *
 *  Gated on `use_hash`: an app that manages its own routing gets no
 *  synthetic entries — a stray history.back() there could exit it.
 ************************************************************/
/*  Close every registered overlay because the resting route changed.
 *  Pop-then-close (the popstate handler's pattern): the overlay's own
 *  close path then finds its entry gone in overlay_dismissed and does
 *  NOT history.back() — the buried synthetic entries stay inert. */
function drain_overlays(gobj)
{
    let priv = gobj.priv;
    if(!priv || !priv.overlay_stack) {
        return;
    }
    /*  Survivors keep their relative order: the stack is a LIFO and a
     *  panel that outlives the drain must stay where it was, or Escape
     *  would start closing overlays in an order the user never built. */
    /*  The stack is taken whole BEFORE any close runs: an overlay that
     *  vetoes its close registers again (C_YUI_WINDOW), and popping
     *  the live stack would pop that new entry and close it again,
     *  for ever. Such an entry is newer than every survivor, so it
     *  goes above them.  */
    let entries = priv.overlay_stack.splice(0);
    let kept = [];
    while(entries.length > 0) {
        let entry = entries.pop();
        if(entry.dismissed) {
            continue;   // its owner went with an earlier close of this drain
        }
        if(entry.keep_on_navigate) {
            kept.unshift(entry);
            continue;
        }
        forget_overlay_escape(gobj, entry);
        try {
            entry.close();
        } catch(e) {
            log_warning(`C_YUI_SHELL: overlay close on navigation failed: ${e}`);
        }
    }
    priv.overlay_stack.unshift(...kept);
}

/*  A URL rewrite moved the entry `st` tags to `hash`.  When `st` is a live
 *  overlay marker, follow it: its entry's recorded hash is the popstate
 *  handler's authority and must not drift from the entry it describes. */
function retag_overlay_hash(gobj, st, hash)
{
    let priv = gobj.priv;
    if(!priv || !priv.overlay_stack || !st || !st.__yui_overlay__) {
        return;
    }
    let entry = priv.overlay_stack.find(e => e.id === st.__yui_overlay__);
    if(entry) {
        entry.hash = hash;
    }
}

/*  Overlay ids are unique across page LOADS, not only within one: the
 *  session history keeps the markers and stamps of a load after an F5,
 *  and an id that starts again from 1 matched them (a Back onto an old
 *  marker taken for the new overlay's own, and lost). Started from the
 *  clock, they are above every id of an earlier load.  */
let __overlay_seq__ = Date.now() * 1000;

function push_overlay_history(gobj, close, opts)
{
    let priv = gobj.priv;
    if(!priv || !priv.overlay_stack) {
        return null;
    }
    let with_escape = !(opts && opts.escape === false);
    if(!gobj_read_attr(gobj, "use_hash")) {
        if(!with_escape) {
            return null;
        }
        /*  No history: Escape alone closes it, and the entry is only what
         *  overlay_dismissed() takes back.  */
        let entry = { id: ++__overlay_seq__, close: close, no_marker: true };
        take_overlay_escape(gobj, entry);
        return entry;
    }
    /*  `hash` = the hash the marker entry lives on (pushState with no URL
     *  keeps the current one).  The popstate handler needs it to tell a
     *  step OFF this marker from a route traversal; it is NOT the resting
     *  route (a `stay` action route parks the URL off it).  Kept in sync
     *  by the silent replaceState fix-up in navigate_to(). */
    let entry = { id: ++__overlay_seq__, close: close,
                  hash: window.location.hash,
                  /*  Read by drain_overlays: a navigation PANEL survives a
                   *  resting-route change.  Dropping it here left the whole
                   *  opt-out dead for overlays — invisible while the only
                   *  app exercising it had a window manager, because a
                   *  dock-managed window registers no overlay at all. */
                  keep_on_navigate: !!(opts && opts.keep_on_navigate) };
    priv.overlay_stack.push(entry);
    if(with_escape) {
        take_overlay_escape(gobj, entry);
    }

    /*  A history.back() of ours still in flight (an overlay closed by a
     *  button, and this one opened in the same turn: a window that takes
     *  its entry back when its question is answered, a dialog that opens
     *  another). back() is ASYNCHRONOUS and pushState is not, so a marker
     *  pushed now lands BEFORE the traversal, which then runs from it:
     *  the marker is left orphaned ahead of the old one, and the pop we
     *  counted is the user's next Back. The marker waits for the landing.  */
    if(priv.expected_pops > 0) {
        entry.marker_pending = true;
        priv.pending_markers.push(entry);
        return entry;
    }
    if(!push_overlay_marker(gobj, entry) && !with_escape) {
        return null;    // Error already logged
    }
    return entry;
}

/************************************************************
 *  Escape closes a registered overlay as Back does: its marker
 *  is retired first, so `close` finds its entry gone, as after
 *  a Back. An owner that pushed an Escape handler of its own
 *  after registering is above this one in the chain, and its
 *  handler is the one that runs.
 ************************************************************/
function take_overlay_escape(gobj, entry)
{
    entry.escape = () => {
        overlay_dismissed(gobj, entry);
        entry.close();
    };
    push_escape(gobj, "overlay", entry.escape);
}

function forget_overlay_escape(gobj, entry)
{
    if(entry.escape) {
        pop_escape(gobj, entry.escape);
        entry.escape = null;
    }
}

function push_overlay_marker(gobj, entry)
{
    let priv = gobj.priv;
    /*  The entry UNDER the marker is on this hash, and a back() off the
     *  marker lands there -- even after a replace-navigation rewrote the
     *  marker's own hash (retag_overlay_hash()).  */
    entry.below_hash = window.location.hash;
    /*  Stamp the entry under the marker with this overlay's id: a step
     *  off the marker lands on it, and nothing else does -- a push (a
     *  link, `location.hash = ...`) lands on a fresh entry with no
     *  state, and both fire popstate, on the same hash when the link
     *  points where the overlay was opened. A state already there (a
     *  lower overlay's marker, an app's own) keeps its keys; the stamp
     *  is added to them, and replaces an older stamp.  */
    let below = window.history.state;
    /*  A PLAIN object only: a Map or a Date is an object too (the state
     *  is a structured clone, so a plain object comes back with
     *  Object.prototype), and Object.assign() copies none of it.  */
    let plain = below !== null && typeof below === "object" &&
        Object.getPrototypeOf(below) === Object.prototype;
    let stamped = false;
    if(below === null || plain) {
        try {
            window.history.replaceState(
                Object.assign({}, below, { __yui_below__: entry.id }), "");
            stamped = true;
            /*  A Back onto it closes this overlay now.  */
            let key = current_entry_key();
            if(key) {
                __dead_entries__.delete(key);
            }
        } catch(e) {
            log_warning(`C_YUI_SHELL: stamping the entry under an overlay failed: ${e}`);
        }
    } else {
        log_warning(
            `C_YUI_SHELL: the entry under an overlay holds a history state that ` +
            `is not a plain object, it cannot be stamped: the overlay gets no ` +
            `history marker, Back will not close it (its own controls do)`
        );
    }
    if(!stamped) {
        /*  With no stamp under it, no Back can step off its marker: a
         *  marker would only swallow one Back of the reader's. The overlay
         *  goes without one, and closes by its own controls.  */
        entry.no_marker = true;
        return true;
    }
    try {
        /*  The marker is an entry of the same page: a position written on
         *  it, or a reload on it, finds the way back of the page.  */
        window.history.pushState(state_with_nav_back(
            { __yui_overlay__: entry.id }, nav_back_of_state(below).back), "");
        note_own_entry(gobj);
    } catch(e) {
        /*  pushState failed (rare): drop the entry so overlay_dismissed
         *  won't later history.back() past a real route. */
        let idx = priv.overlay_stack.indexOf(entry);
        if(idx >= 0) {
            priv.overlay_stack.splice(idx, 1);
        }
        log_warning(`C_YUI_SHELL: overlay pushState failed: ${e}`);
        return false;
    }
    return true;
}

/*  A history.back() of ours that the browser dropped: nothing will land
 *  for it, so it must not wait for a landing and swallow the reader's
 *  next Back. The overlays that waited for it get their markers from the
 *  caller (push_pending_markers()), after the traversal is handled.  */
function drop_expected_pops(gobj)
{
    let priv = gobj.priv;
    if(!priv || priv.expected_pops === 0) {
        return;
    }
    log_warning(
        `C_YUI_SHELL: ${priv.expected_pops} history.back() of ours did ` +
        `not land on '${priv.expected_pop_hash}' (now '${window.location.hash}'), dropped`
    );
    priv.expected_pops = 0;
    priv.expected_pop_hash = "";
    priv.expected_pop_ids = [];
    clear_deferred_timer(gobj);
    if(priv.deferred_route) {
        /*  The history moved on under it (a link, a Back): that move is
         *  the newer one, and running the route after it would undo it.  */
        log_warning(
            `C_YUI_SHELL: route '${priv.deferred_route}' waited for that ` +
            `back() and is dropped: the history moved on to '${window.location.hash}'`
        );
        priv.deferred_route = "";
        priv.deferred_back = null;
    }
    /*  The caller pushes the waiting markers, once it has handled the
     *  traversal that told it.  */
}

/*  A route pushed while a back() of ours is in flight waits for it to
 *  land (push_pending_markers() navigates it), and a newer one takes
 *  its place, said out loud. The wait is bounded: a back() that never
 *  lands, with nothing else moving the history to say so, would hold
 *  every later navigation.  */
const DEFERRED_ROUTE_WAIT_MS = 1000;

/*  How long after giving up a landing on one of those markers is still
 *  said to be, perhaps, the late back(): after that it is a Back of the
 *  reader's, and saying otherwise is a false alarm.  */
const LATE_LANDING_WINDOW_MS = 5000;

function defer_route(gobj, route, back)
{
    let priv = gobj.priv;
    if(priv.deferred_route && priv.deferred_route !== route) {
        log_warning(
            `C_YUI_SHELL: route '${priv.deferred_route}' waiting for a back() ` +
            `of ours is replaced by '${route}'`
        );
    }
    priv.deferred_route = route;
    priv.deferred_back = back || null;
    arm_back_wait(gobj);
}

/*  Bound the wait for a traversal of ours that may never land.  */
function arm_back_wait(gobj)
{
    let priv = gobj.priv;
    if(!priv.deferred_timer) {
        /*  The timer only says that the time is up: the giving up is
         *  an action of the FSM (ac_back_wait_timeout).  */
        priv.deferred_timer = window.setTimeout(() => {
            if(!gobj.priv) {
                return;
            }
            gobj.priv.deferred_timer = null;
            gobj_send_event(gobj, "EV_BACK_WAIT_TIMEOUT", {}, gobj);
        }, DEFERRED_ROUTE_WAIT_MS);
    }
}

/*  A back() of ours given up on can still land, late: on the dead marker
 *  of the overlay it was retiring, after the route that waited for it
 *  was pushed -- and its hashchange then moves the reader back off that
 *  route. A Back of the reader's own lands on the same entry, so the
 *  shell cannot tell the two apart; it says so instead of staying quiet.  */
function note_late_landing(gobj, ev)
{
    let priv = gobj.priv;
    let given_up = priv.given_up;
    let st = ev && ev.state;
    if(given_up && performance.now() > given_up.until) {
        priv.given_up = null;   // too late to be that back(): a Back of the reader's
        return;
    }
    if(!given_up || !st) {
        return;     // a push (the waiting route's own) lands on a fresh entry
    }
    priv.given_up = null;   // only the first traversal can be that back()
    if(given_up.ids.includes(st.__yui_overlay__)) {
        log_warning(
            `C_YUI_SHELL: a traversal landed on the marker of an overlay whose ` +
            `history.back() was given up on: if it is that back(), arriving late, ` +
            `it undoes route '${given_up.route}'`
        );
    }
}

function clear_deferred_timer(gobj)
{
    let priv = gobj.priv;
    if(priv.deferred_timer) {
        window.clearTimeout(priv.deferred_timer);
        priv.deferred_timer = null;
    }
}

/*  The history.back() calls of ours have all landed: push the markers of
 *  the overlays registered meanwhile, in their order. One closed in the
 *  meantime (dismissed, drained, or no longer on the stack) has none.  */
function push_pending_markers(gobj)
{
    let priv = gobj.priv;
    let pending = priv.pending_markers.splice(0);
    let pushed = [];
    for(let entry of pending) {
        entry.marker_pending = false;
        if(entry.dismissed || priv.overlay_stack.indexOf(entry) < 0) {
            continue;
        }
        /*  The traversal was same-hash, but a route may have moved
         *  meanwhile: the marker lives on the hash it is pushed on.  */
        entry.hash = window.location.hash;
        if(push_overlay_marker(gobj, entry) && !entry.no_marker) {
            pushed.push(entry.id);
        }
        // else: Error already logged
    }
    clear_deferred_timer(gobj);
    if(priv.expected_pops === 0) {
        priv.expected_pop_ids = [];
    }
    if(priv.deferred_route) {
        let route = priv.deferred_route;
        let back = priv.deferred_back;
        priv.deferred_route = "";
        priv.deferred_back = null;
        yui_shell_navigate(gobj, route, {back: back});
    }
    return pushed;      // the ids of the markers it pushed, in order
}

function overlay_dismissed(gobj, entry)
{
    let priv = gobj.priv;
    if(!priv || !priv.overlay_stack || !entry) {
        return;
    }
    /*  Marked even when it is no longer on the stack: drain_overlays()
     *  works on a COPY, and an entry whose owner an earlier close of the
     *  same drain already took down must not be closed a second time. */
    entry.dismissed = true;
    forget_overlay_escape(gobj, entry);
    let idx = priv.overlay_stack.indexOf(entry);
    if(idx < 0) {
        /*  Already removed by the popstate handler (closed via Back). */
        return;
    }
    priv.overlay_stack.splice(idx, 1);
    if(entry.marker_pending || entry.no_marker) {
        /*  Its marker was never pushed: there is nothing to retire.  */
        return;
    }
    /*  Retire the synthetic browser entry ONLY when it is the CURRENT
     *  one — its state marker is live — so history.back() steps off it
     *  invisibly (same hash, no route change).  In every other case the
     *  entry is NOT adjacent and a back() would traverse REAL entries:
     *    - the user route-navigated after opening the overlay (the
     *      marker sits buried under newer route entries) — a back()
     *      here would teleport them to the pre-overlay route;
     *    - a non-LIFO dismissal (a lower overlay closed under a higher
     *      one) — a back() would pop past the higher overlay's entry.
     *  Leave the entry inert instead: a later Back lands on it with the
     *  same hash and is absorbed harmlessly. */
    let st = window.history.state;
    if(st && st.__yui_overlay__ === entry.id) {
        priv.expected_pops++;
        priv.expected_pop_ids.push(entry.id);
        priv.expected_pop_hash = (typeof entry.below_hash === "string")?
            entry.below_hash : window.location.hash;
        /*  A position written on the marker by a replace navigation is
         *  put back once the back() lands under it (on_traversal).  */
        priv.restore_hash = (window.location.hash !== priv.expected_pop_hash)?
            window.location.hash : "";
        try {
            window.history.back();
        } catch(e) {
            priv.expected_pops--;
            priv.expected_pop_ids.pop();
            log_warning(`C_YUI_SHELL: overlay history.back() failed: ${e}`);
        }
    }
}

/*  Per-drawer open/close.  The escape-stack entry and the focus-
 *  trap release function are parked on the $drawer DOM element so
 *  any close path (Escape, backdrop click, toolbar action, public
 *  yui_shell_close_drawer) tears them down through the same code.
 *
 *  The actual focus-trap is the generic helper from
 *  shell_focus_trap.js — same module modals/popups use. */
function open_drawer_one(gobj, $c)
{
    if($c.classList.contains("is-active")) {
        return;
    }
    let close_fn = () => close_drawer_one(gobj, $c);
    $c.__yui_close_handler__ = close_fn;
    push_escape(gobj, "overlay", close_fn, close_fn);
    $c.classList.add("is-active");
    let panel = $c.querySelector(".yui-drawer-panel") || $c;
    $c.__yui_focus_release__ = activate_focus_trap_on(panel);
}

function close_drawer_one(gobj, $c)
{
    if(!$c.classList.contains("is-active")) {
        return;
    }
    $c.classList.remove("is-active");
    if($c.__yui_focus_release__) {
        $c.__yui_focus_release__();
        $c.__yui_focus_release__ = null;
    }
    if($c.__yui_close_handler__) {
        pop_escape(gobj, $c.__yui_close_handler__);
        $c.__yui_close_handler__ = null;
    }
}

function open_drawer(gobj, menu_id)
{
    for(let $c of drawers(gobj, menu_id)) {
        open_drawer_one(gobj, $c);
    }
}

function close_drawer(gobj, menu_id)
{
    for(let $c of drawers(gobj, menu_id)) {
        close_drawer_one(gobj, $c);
    }
}

function toggle_drawer(gobj, menu_id)
{
    for(let $c of drawers(gobj, menu_id)) {
        if($c.classList.contains("is-active")) {
            close_drawer_one(gobj, $c);
        } else {
            open_drawer_one(gobj, $c);
        }
    }
}

function close_all_drawers(gobj)
{
    let priv = gobj.priv;
    if(!priv) {
        return;
    }
    for(let nav of priv.navs) {
        if(gobj_read_attr(nav, "layout") !== "drawer") {
            continue;
        }
        let $c = gobj_read_attr(nav, "$container");
        if(!$c) {
            continue;
        }
        close_drawer_one(gobj, $c);
    }
}

/************************************************************
 *  Render a visible placeholder in a stage (used when we have
 *  nothing to show, e.g. no default route configured).
 ************************************************************/
function show_stage_placeholder(gobj, stage_name, message)
{
    let priv = gobj.priv;
    let stage = priv.stages[stage_name];
    if(!stage || !stage.el) {
        return;
    }
    clear_stage_placeholder(gobj, stage_name);
    let $msg = createElement2(
        ["div", {class: "yui-shell-placeholder notification is-warning is-light m-4"},
            ["p", {class: "is-size-6"}, message]
        ]
    );
    stage.el.appendChild($msg);
}

function clear_stage_placeholder(gobj, stage_name)
{
    let priv = gobj.priv;
    let stage = priv.stages[stage_name];
    if(!stage || !stage.el) {
        return;
    }
    let $old = stage.el.querySelector(":scope > .yui-shell-placeholder");
    if($old) {
        $old.parentNode.removeChild($old);
    }
}

function update_secondary_nav_visibility(gobj, entry)
{
    let priv = gobj.priv;
    /*  shell.routes entries (root, forms, action routes) have no menu
     *  item — entry.item / entry.parent_item are null.  No active
     *  primary then: the secondary zone collapses (has_secondary
     *  below is false), which is correct for a standalone route. */
    let active_primary_id = (entry.parent_item && entry.parent_item.id)
        || (entry.item && entry.item.id)
        || "";
    let owning_menu_id = entry.menu_id || "";
    let target_secondary_id = `secondary.${owning_menu_id}.${active_primary_id}`;

    /*  Does the ACTIVE primary actually have a submenu?  Decided from
     *  the config (the item tree), NOT from whether a secondary nav
     *  gobj has been instantiated — those are created lazily, so on a
     *  route with no submenu (e.g. Monitor) there may be zero
     *  secondary navs and a nav-derived check would never collapse
     *  the zone (empty white strip under the toolbar). */
    let active_primary = entry.parent_item || entry.item || null;

    /*  At the section-index route itself (a level-1 item with
     *  submenu.index) the cards ARE the navigation: showing the tab
     *  strip too would duplicate it (confusing — either tabs or
     *  cards, never both).  Collapse the secondary zone there. */
    let at_section_index = !!(
        !entry.parent_item &&
        active_primary &&
        active_primary.submenu &&
        active_primary.submenu.index
    );

    let has_secondary = !at_section_index && !!(
        active_primary &&
        active_primary.submenu &&
        Array.isArray(active_primary.submenu.items) &&
        active_primary.submenu.items.some(it => it && it.route)
    );

    /*  Collapse every zone that hosts menu.secondary when the active
     *  route has no submenu; reveal them otherwise.  Zone set comes
     *  from the declared config, so it works before any secondary
     *  nav exists. */
    let config = gobj_read_attr(gobj, "config") || {};
    let zones_cfg = (config.shell && config.shell.zones) || {};
    for(let z in zones_cfg) {
        if(zones_cfg[z] && zones_cfg[z].host === "menu.secondary") {
            let $z = priv.zones[z];
            if($z) {
                $z.classList.toggle("is-hidden", !has_secondary);
            }
        }
    }

    for(let nav of priv.navs) {
        let level = gobj_read_attr(nav, "level");
        if(level !== "secondary") {
            continue;
        }
        let nav_menu_id = gobj_read_attr(nav, "menu_id") || "";
        if(!nav_menu_id.startsWith("secondary.")) {
            continue;
        }
        let $c = gobj_read_attr(nav, "$container");
        if(!$c) {
            continue;
        }
        if(nav_menu_id === target_secondary_id && has_secondary) {
            $c.classList.remove("is-hidden");
        } else {
            $c.classList.add("is-hidden");
        }
    }
}

/************************************************************
 *  The item `item_id` a menu of this shell declares, null when
 *  none does: an item of a menu of app_config.json, of one of
 *  their submenus, or one given to yui_shell_set_submenu() since
 *  -- which comes first, because it replaced what the submenu
 *  declared and is what the navs draw.
 ************************************************************/
function nav_item_of(gobj, item_id)
{
    let priv = gobj.priv;
    let config = gobj_read_attr(gobj, "config") || {};
    let menus = is_object(config.menu) ? config.menu : {};
    let find = (items) => (is_array(items) &&
        items.find((it) => it && it.id === item_id)) || null;

    for(let parent_item_id in priv.dynamic_items) {
        let it = find(priv.dynamic_items[parent_item_id]);
        if(it) {
            return it;
        }
    }
    for(let menu_id in menus) {
        let items = menus[menu_id] && menus[menu_id].items;
        if(!is_array(items)) {
            continue;
        }
        let it = find(items);
        if(it) {
            return it;
        }
        for(let parent of items) {
            let sub = parent && parent.submenu && find(parent.submenu.items);
            if(sub) {
                return sub;
            }
        }
    }
    return null;
}

/************************************************************
 *  Every C_YUI_NAV of this shell: the navs of its menus, and the
 *  section-index landings mounted in a stage.
 ************************************************************/
function shell_navs(gobj)
{
    let priv = gobj.priv;
    let navs = priv.navs.slice();
    for(let stage_name in priv.stages) {
        let views = priv.stages[stage_name].items || {};
        for(let route in views) {
            let view = views[route];
            if(view && gobj_gclass_name(view) === "C_YUI_NAV") {
                navs.push(view);
            }
        }
    }
    return navs;
}

/************************************************************
 *  Say a badge that changed, with the name of what it counts:
 *  "Alarms, 3", in the shell's live region (build_ui()).
 *
 *  The badge itself is no live region (yui_badge.js): its number
 *  alone said nothing, hidden while empty it missed the first
 *  count, and inside a <button> it was not there at all. The
 *  setters call this only when the text a reader would see
 *  changes and is not empty: a count going away is not news, and
 *  the same count again is not either.
 *
 *  `name_key` is the key of the control's name; the phrase is a
 *  key of its own, so a language orders and punctuates it its
 *  way. Said once: a live region needs no re-translation.
 *
 *  `source` names the badge ("toolbar:<id>", "nav:<id>"). Every
 *  change of ONE turn of the loop is said in ONE message, a line
 *  of the region each, in the order they came; a badge that moves
 *  twice in the turn says its last count. Up to 7.26.41 each
 *  change replaced the region's text, and a reader hears the
 *  region as it is when the turn is over: of two changes in one
 *  action (a feed that updates the toolbar's count and the menu
 *  entry's, which is what a count is for) only the second was
 *  ever said. The turn is closed by EV_CLOSE_BADGE_NEWS, posted to
 *  the shell by its first change: gobj_post_event() delivers it on
 *  the next turn, through the machine -- a deferral, not a time.
 ************************************************************/
function announce_badge(gobj, name_key, text, source)
{
    let priv = gobj.priv;
    if(gobj_is_destroying(gobj)) {
        return;     /*  its live region goes with it: nobody is left to tell  */
    }
    if(!priv.badge_status) {
        log_error(`C_YUI_SHELL: no live region to say badge '${name_key}': ${text}`);
        return;
    }
    let message;
    if(typeof priv.translator === "function") {
        const tr = priv.translator;
        /*  Not escaped: i18next escapes an interpolated value for HTML
         *  by default, and the message is a text node -- a name such as
         *  "Événements d'alarme" was read "d&#39;alarme".  */
        message = tr("{{name}}, {{n}}", {
            name: tr(name_key), n: text, interpolation: {escapeValue: false}
        });
    } else {
        message = `${name_key}, ${text}`;
    }

    let news = priv.badge_news.find((n) => n.source === source);
    if(news) {
        news.message = message;
    } else {
        priv.badge_news.push({source: source, message: message});
    }
    write_badge_news(gobj);

    if(priv.badge_news_closing) {
        return;
    }
    if(gobj_post_event(gobj, "EV_CLOSE_BADGE_NEWS", {}, gobj) < 0) {
        /*  Error already logged. Nothing will close this turn's message:
         *  it is closed now, and the next change is said on its own.  */
        priv.badge_news = [];
        return;
    }
    priv.badge_news_closing = true;
}

/************************************************************
 *  A badge whose count went away in the turn it changed: what
 *  this turn said of it is no news any more -- the badge shows
 *  nothing -- and is taken out of the message.
 ************************************************************/
function forget_badge_news(gobj, source)
{
    let priv = gobj.priv;
    let idx = priv.badge_news.findIndex((n) => n.source === source);
    if(idx < 0) {
        return;
    }
    priv.badge_news.splice(idx, 1);
    write_badge_news(gobj);
}

/************************************************************
 *  The live region holds the message of this turn: a line per
 *  change, so a reader separates them without a punctuation of
 *  ours, and two controls of one name with one count say it once.
 *
 *  Written whole, and with new nodes, even when it reads the same:
 *  the callers filter what is no news, and a count that went away
 *  and came back IS news -- a new text node is a change a reader
 *  announces.
 ************************************************************/
function write_badge_news(gobj)
{
    let priv = gobj.priv;
    let said = [];
    let $lines = [];
    for(let news of priv.badge_news) {
        if(said.includes(news.message)) {
            continue;
        }
        said.push(news.message);
        $lines.push(createElement2(
            ["div", {class: "SHELL_BADGE_NEWS"}, text_node(news.message)]
        ));
    }
    priv.badge_status.replaceChildren(...$lines);
}

/************************************************************
 *  A shell was built (mt_create) or is being destroyed
 *  (mt_destroy): tell every gobj that keeps DOM in a shell's
 *  layers without being its child (yui_shell_watch_changes()).
 *  Each one decides in its own action what it means for it --
 *  the trace shows EV_SHELL_CHANGED arriving, from a `!!` shell
 *  when it is the one going.
 *
 *  An event, not a call into the window's module: the shell does
 *  not import its watchers, and the move is work, so it crosses
 *  their FSM.  A watcher that is being destroyed is one whose
 *  mt_destroy did not unwatch: it is dropped, and said.
 ************************************************************/
function tell_shell_watchers(gobj)
{
    for(let watcher of __shell_watchers__.slice()) {
        if(gobj_is_destroying(watcher)) {
            log_error(
                `C_YUI_SHELL: a destroyed gobj still watches the shell ` +
                `(${gobj_short_name(watcher)}): it must call ` +
                `yui_shell_unwatch_changes() in its mt_destroy`
            );
            yui_shell_unwatch_changes(watcher);
            continue;
        }
        gobj_send_event(watcher, "EV_SHELL_CHANGED", {}, gobj);
    }
}




                    /***************************
                     *      Actions
                     ***************************/




/************************************************************
 *  Click-through from a C_YUI_NAV child: we own routing here.
 ************************************************************/
function ac_nav_clicked(gobj, event, kw, src)
{
    let route = (kw && kw.route) || "";
    if(empty_string(route)) {
        /*  C_YUI_NAV publishes no click for an item without a route:
         *  whoever sent this one is broken.  */
        log_warning(`C_YUI_SHELL: ${event} with no route, from ${gobj_short_name(src)}`);
        return -1;
    }

    /*  A click on a section returns to where the user was inside it.
     *  It stays a PUSH: they chose to go there, so Back must bring them
     *  back — only WHICH spot inside was decided for them. */
    route = remembered_position(gobj, route);

    /*  When hash routing is on, let the hash drive navigate_to() — that
     *  way back/forward buttons and programmatic hash changes all flow
     *  through the same code path.  Otherwise call navigate_to directly.
     *  Exception: URL-restoring action routes skip the push — see
     *  route_restores_url. */
    if(gobj_read_attr(gobj, "use_hash") && !route_restores_url(gobj, route)) {
        if(gobj.priv.expected_pops > 0) {
            /*  A back() of ours is in flight (an overlay closed in this
             *  same turn): a push now would be undone by it, as in
             *  yui_shell_navigate().  */
            defer_route(gobj, route);
            return 0;
        }
        let target_hash = route_to_hash(route);
        if(window.location.hash !== target_hash) {
            window.location.hash = target_hash;  /*  fires hashchange */
        } else {
            /*  Same hash: hashchange won't fire — navigate explicitly. */
            navigate_to(gobj, route);
        }
    } else {
        navigate_to(gobj, route);
    }
    return 0;
}

/************************************************************
 *  The wait for a back() of ours is over and it has not landed
 *  (defer_route()): give it up, and run the route that waited for it.
 *  If it lands after all, note_late_landing() says so.
 ************************************************************/
function ac_back_wait_timeout(gobj, event, kw, src)
{
    let priv = gobj.priv;
    if(priv.expected_pops === 0) {
        return 0;   // it landed meanwhile: push_pending_markers() ran the route
    }
    log_warning(
        `C_YUI_SHELL: ${priv.expected_pops} history.back() of ours did not ` +
        `land in ${DEFERRED_ROUTE_WAIT_MS} ms, given up`
    );
    let given_up = {
        ids:   priv.expected_pop_ids.slice(),
        route: priv.deferred_route,
        /*  A monotonic clock: a wall clock set back holds the window
         *  open, set forward closes it early.  */
        until: performance.now() + LATE_LANDING_WINDOW_MS
    };
    priv.expected_pops = 0;
    priv.expected_pop_hash = "";
    priv.expected_pop_ids = [];
    priv.restore_hash = "";
    /*  The markers of the overlays opened during the wait go on top of
     *  the dead one, before the route: a late back() steps back one entry
     *  from the route and lands on the highest of them, not on the dead
     *  marker -- they are its landing too.  */
    let pushed = push_pending_markers(gobj);    // and navigates the deferred route
    given_up.ids.push(...pushed);
    priv.given_up = given_up;
    return 0;
}

/************************************************************
 *  The turn in which badges changed is over (posted by the first
 *  change, announce_badge()): the message in the live region is
 *  complete, and a reader hears it as it stands. The next change
 *  starts a message of its own -- added to this one, it would say
 *  again what was already said.
 ************************************************************/
function ac_close_badge_news(gobj, event, kw, src)
{
    let priv = gobj.priv;
    priv.badge_news = [];
    priv.badge_news_closing = false;
    return 0;
}

/************************************************************
 *  Drawer backdrop click on a C_YUI_NAV child: the nav publishes
 *  this so the shell can close the drawer through the canonical
 *  flow (DOM + focus-trap + escape-stack pop) instead of mutating
 *  the DOM directly from the nav.
 ************************************************************/
function ac_drawer_close_requested(gobj, event, kw, src)
{
    let menu_id = (kw && kw.menu_id) || "";
    close_drawer(gobj, menu_id);
    return 0;
}

/************************************************************
 *  Close 'x' on a closable tab (from a C_YUI_NAV child).  The
 *  shell does not own the item set — re-publish so the app (which
 *  owns the underlying data, e.g. the selected-nodes list) removes
 *  the item and calls yui_shell_set_submenu() with the new list.
 ************************************************************/
function ac_nav_item_close(gobj, event, kw, src)
{
    gobj_publish_event(gobj, "EV_NAV_ITEM_CLOSE", {
        item_id: (kw && kw.item_id) || "",
        route:   (kw && kw.route) || "",
        menu_id: (kw && kw.menu_id) || "",
        zone:    (kw && kw.zone) || ""
    });
    return 0;
}

/************************************************************
 *  Runtime nav API (Yuneta philosophy: the app_config path is the
 *  first, startup caller of the very same machinery — build_item_index
 *  + instantiate + set items; this is its dynamic counterpart).
 *
 *  yui_shell_set_submenu(shell, parent_item_id, items) replaces the
 *  items of a primary item's submenu (its secondary nav) at runtime
 *  and re-registers their routes so navigation resolves.  Item
 *  descriptors may carry { id, name, icon, route, class, closable,
 *  badge, badge_tone, target:{stage,gclass,kw,lifecycle} }.  Routes
 *  present before but absent now are pruned (index entry removed,
 *  mounted view destroyed).  A badge set with
 *  yui_shell_set_nav_item_badge() for an id stays on that id here too:
 *  the rebuilt nav draws it, whatever the descriptor's own `badge`.
 ************************************************************/
function find_secondary_nav(priv, parent_item_id)
{
    let suffix = "." + parent_item_id;
    for(let nav of priv.navs) {
        let menu_id = gobj_read_attr(nav, "menu_id") || "";
        if(menu_id.startsWith("secondary.") && menu_id.endsWith(suffix)) {
            /*  A backbar shares the menu_id but renders no items —
             *  EV_SET_ITEMS must reach the item-based nav. */
            if(gobj_read_attr(nav, "layout") === "backbar") {
                continue;
            }
            return nav;
        }
    }
    return null;
}

function find_primary_item(shell_gobj, menu_id, item_id)
{
    let config = gobj_read_attr(shell_gobj, "config") || {};
    let menu = (config.menu && config.menu[menu_id]) || null;
    if(menu && is_array(menu.items)) {
        for(let it of menu.items) {
            if(it && it.id === item_id) {
                return it;
            }
        }
    }
    return null;
}

/*  Drop a route from the index and destroy any mounted view for it. */
function prune_route(shell_gobj, route)
{
    let priv = shell_gobj.priv;
    delete priv.item_index[route];
    for(let stage_name in priv.stages) {
        let stage = priv.stages[stage_name];
        let view = stage.items && stage.items[route];
        if(!view) {
            continue;
        }
        let $c = gobj_read_attr(view, "$container");
        if($c) {
            $c.classList.add("is-hidden");
        }
        try {
            gobj_stop_tree(view);
            gobj_destroy(view);
        } catch(e) {
            log_warning(`C_YUI_SHELL: prune_route destroy '${route}' failed: ${e}`);
        }
        delete stage.items[route];
        delete stage.shown[route];
        if(stage.active_route === route) {
            stage.active_route = "";
        }
    }
}

function yui_shell_set_submenu(shell_gobj, parent_item_id, items)
{
    let priv = shell_gobj && shell_gobj.priv;
    if(!priv) {
        log_error(`C_YUI_SHELL: yui_shell_set_submenu('${parent_item_id}') — no shell`);
        return -1;
    }
    let nav = find_secondary_nav(priv, parent_item_id);
    if(!nav) {
        log_warning(
            `C_YUI_SHELL: yui_shell_set_submenu — no secondary nav for '${parent_item_id}'`
        );
        return -1;
    }
    items = is_array(items) ? items : [];

    /*  Resolve owning menu_id + primary item from the nav's synthesized
     *  id "secondary.<menu_id>.<parent_item_id>", so registered routes
     *  highlight correctly and keep this secondary nav visible. */
    let nav_menu_id = gobj_read_attr(nav, "menu_id") || "";
    let m = /^secondary\.(.+)\.([^.]+)$/.exec(nav_menu_id);
    let owning_menu_id = m ? m[1] : "";
    let parent_item = find_primary_item(shell_gobj, owning_menu_id, parent_item_id);

    /*  Track the routes THIS submenu owns dynamically, so we only prune
     *  our own previous routes — never the static config routes (e.g. a
     *  base "/console/agent" landing declared in app_config).  */
    priv.dynamic_routes = priv.dynamic_routes || {};
    let prev_routes = priv.dynamic_routes[parent_item_id] || [];
    let new_routes = [];
    let new_set = {};
    for(let it of items) {
        if(it && it.route) {
            /*  Same canonical form as build_item_index: requests are
             *  normalized, so raw keys would never match their clicks. */
            let it_route = normalize_route(it.route);
            new_routes.push(it_route);
            new_set[it_route] = true;
        }
    }
    for(let route of prev_routes) {
        if(!new_set[route]) {
            prune_route(shell_gobj, route);
        }
    }

    /*  Register / refresh routes for the new items. */
    for(let it of items) {
        if(!it || !it.route) {
            continue;
        }
        priv.item_index[normalize_route(it.route)] = {
            item: it,
            parent_item: parent_item,
            stage: (it.target && it.target.stage) || null,
            target: it.target || null,
            menu_id: owning_menu_id
        };
    }
    priv.dynamic_routes[parent_item_id] = new_routes;
    priv.dynamic_items[parent_item_id] = items;

    /*  Push the new items into the nav (rebuilds its DOM in place), and
     *  re-apply the translator: the rebuilt labels carry their keys as
     *  raw text until somebody translates them (the same policy as the
     *  index view below, and as C_YUI_NODE's projections).  */
    gobj_send_event(nav, "EV_SET_ITEMS", {items: items}, shell_gobj);
    yui_shell_translate(shell_gobj, gobj_read_attr(nav, "$container"));

    /*  Section-index landing (submenu.index): keep the synthesized
     *  target and any mounted index view (a "cards" C_YUI_NAV in the
     *  stage) in sync with the new items — otherwise a later mount,
     *  or the already mounted view, would render the stale set. */
    if(parent_item && parent_item.route &&
            parent_item.submenu && parent_item.submenu.index) {
        let entry = priv.item_index[parent_item.route];
        if(entry && entry.target &&
                entry.target.gclass === "C_YUI_NAV" && entry.target.kw) {
            entry.target.kw.menu_items = items;
        }
        for(let stage_name in priv.stages) {
            let stage = priv.stages[stage_name];
            let view = stage.items && stage.items[parent_item.route];
            if(view) {
                gobj_send_event(view, "EV_SET_ITEMS", {items: items}, shell_gobj);
                /*  EV_SET_ITEMS rebuilt the DOM: re-apply the translator
                 *  (shell-owned DOM, same policy as build_view_gobj). */
                yui_shell_translate(shell_gobj, gobj_read_attr(view, "$container"));
            }
        }
    }
    return 0;
}

/***************************************************************
 *              FSM
 ***************************************************************/
/*---------------------------------------------*
 *          Global methods table
 *---------------------------------------------*/
/***************************************************************
 *  EV_CONNECTION_STATE and EV_ICONS_CHANGED are OPTIONAL facts: a
 *  view that needs one subscribes to it by name. An app that
 *  subscribed to EVERY event of its shell with one attr
 *  (`subscriber`) did not ask for them and does not declare them --
 *  published to it anyway, each would be an FSM error in the app
 *  every time it fires, and adding one to the shell a breaking
 *  change for every such app (7.26.6 did exactly that with
 *  EV_ICONS_CHANGED). So they reach only the subscribers that
 *  declare them. Every other event of the shell goes out as before.
 ***************************************************************/
const OPTIONAL_EVENTS = new Set(["EV_CONNECTION_STATE", "EV_ICONS_CHANGED", "EV_NAV_MODE_CHANGED"]);

function mt_publication_pre_filter(gobj, subs, event, kw)
{
    if(!OPTIONAL_EVENTS.has(event)) {
        return 1;
    }
    let subscriber = subs && subs.subscriber;
    if(!subscriber || !gobj_has_event(subscriber, event, 0)) {
        return 0;
    }
    return 1;
}

const gmt = {
    mt_create:                  mt_create,
    mt_start:                   mt_start,
    mt_stop:                    mt_stop,
    mt_destroy:                 mt_destroy,
    mt_publication_pre_filter:  mt_publication_pre_filter
};

function create_gclass(gclass_name)
{
    if(__gclass__) {
        log_error(`GClass ALREADY created: ${gclass_name}`);
        return -1;
    }

    const states = [
        ["ST_IDLE", [
            /*  Navigation requests flow through EV_NAV_CLICKED (emitted
             *  by child C_YUI_NAVs) and through the window.hashchange
             *  listener (see mt_start).  The shell is the sole router.  */
            ["EV_NAV_CLICKED",            ac_nav_clicked,            null],
            /*  Drawer backdrop close (from a C_YUI_NAV child whose
             *  layout is "drawer"). */
            ["EV_DRAWER_CLOSE_REQUESTED", ac_drawer_close_requested, null],
            /*  Close 'x' on a closable tab (from a child C_YUI_NAV);
             *  re-published for the app. */
            ["EV_NAV_ITEM_CLOSE",         ac_nav_item_close,         null],
            /*  The wait for a history.back() of the shell is over: the
             *  timer of defer_route() says so.  */
            ["EV_BACK_WAIT_TIMEOUT",      ac_back_wait_timeout,      null],
            /*  The turn in which badges changed is over: posted to itself
             *  by announce_badge().  */
            ["EV_CLOSE_BADGE_NEWS",       ac_close_badge_news,       null]
        ]]
    ];

    const event_types = [
        ["EV_NAV_CLICKED",            0],
        ["EV_DRAWER_CLOSE_REQUESTED", 0],
        ["EV_BACK_WAIT_TIMEOUT",      0],
        ["EV_CLOSE_BADGE_NEWS",       0],
        ["EV_NAV_ITEM_CLOSE",         event_flag_t.EVF_OUTPUT_EVENT
                                     |event_flag_t.EVF_PUBLIC_EVENT
                                     |event_flag_t.EVF_NO_WARN_SUBS],
        /*  Audit witness: every navigation attempt publishes this BEFORE
         *  any work is done, so the FSM trace records intent regardless
         *  of whether the route resolves successfully.  Pairs with
         *  EV_ROUTE_CHANGED (the corresponding fact event). */
        ["EV_ROUTE_REQUESTED",        event_flag_t.EVF_OUTPUT_EVENT
                                     |event_flag_t.EVF_PUBLIC_EVENT
                                     |event_flag_t.EVF_NO_WARN_SUBS],
        ["EV_ROUTE_CHANGED",          event_flag_t.EVF_OUTPUT_EVENT
                                     |event_flag_t.EVF_PUBLIC_EVENT
                                     |event_flag_t.EVF_NO_WARN_SUBS],

        /*  The language changed (the app switched it and called
         *  yui_shell_language_changed).  refresh_language() re-translates
         *  every node that CARRIES its key, but a view that COMPOSED a string
         *  with t() at render time — a title, a row counter, a Tabulator
         *  header or paginator — holds no key and cannot be reached that way.
         *  So the fact is published: such a view subscribes to its shell and
         *  re-renders its own translated parts.  */
        ["EV_LANGUAGE_CHANGED",       event_flag_t.EVF_OUTPUT_EVENT
                                     |event_flag_t.EVF_PUBLIC_EVENT
                                     |event_flag_t.EVF_NO_WARN_SUBS],

        /*  The user icons changed (a view loaded `__icons__`, or a node of
         *  it was written, and called yui_shell_icons_changed). A class name
         *  picks its icon up by itself once the rule exists, but a view that
         *  DECIDED, at render time, whether a name is an icon at all -- the
         *  icon cell of a table -- has to decide again. Delivered only to
         *  the subscribers that declare it: see
         *  mt_publication_pre_filter().  */
        /*  The reader chose another way in for the trees of nodes
         *  (yui_shell_set_nav_mode, the Navigation row of Preferences).
         *  Every C_YUI_NODE root that has no mode of its own follows it.
         *  Delivered only to the subscribers that declare it: see
         *  mt_publication_pre_filter().  */
        ["EV_NAV_MODE_CHANGED",       event_flag_t.EVF_OUTPUT_EVENT
                                     |event_flag_t.EVF_PUBLIC_EVENT
                                     |event_flag_t.EVF_NO_WARN_SUBS],

        ["EV_ICONS_CHANGED",          event_flag_t.EVF_OUTPUT_EVENT
                                     |event_flag_t.EVF_PUBLIC_EVENT
                                     |event_flag_t.EVF_NO_WARN_SUBS],

        /*  The app's backend connection went up or down
         *  (yui_shell_set_connection_state), {connected}. Delivered only
         *  to the subscribers that declare it: see
         *  mt_publication_pre_filter().  */
        ["EV_CONNECTION_STATE",       event_flag_t.EVF_OUTPUT_EVENT
                                     |event_flag_t.EVF_NO_WARN_SUBS]
    ];

    __gclass__ = gclass_create(
        gclass_name,
        event_types,
        states,
        gmt,
        0,                          /* lmt */
        attrs_table,
        PRIVATE_DATA,
        0,                          /* authz_table */
        0,                          /* command_table */
        0,                          /* s_user_trace_level */
        gclass_flag_t.gcflag_no_check_output_events
    );
    if(!__gclass__) {
        return -1;
    }
    return 0;
}

function register_c_yui_shell()
{
    return create_gclass(GCLASS_NAME);
}

/***************************************************************
 *  Public helpers — exported alongside register_c_yui_shell().
 *  Not gclass methods, no banner needed; left grouped at the
 *  bottom of the file to keep the skeleton layout intact.
 ***************************************************************/

/************************************************************
 *  Last position inside each section — the routes a MENU CLICK
 *  returns to (`remember_section_position`).
 *
 *  A section is a menu item's route; anything under it is a
 *  position inside it.  The memory MIRRORS the url and is never
 *  the authority for it (ROUTING.md §3): it lives for the page,
 *  not on disk, and only a click on the section's own menu item
 *  consults it.  Typing the url, a deep link, Back/Forward and
 *  programmatic navigation all land exactly where they say —
 *  which is the property that would be lost if this were stored
 *  and applied everywhere.
 ************************************************************/
function remember_position(gobj, route)
{
    let priv = gobj.priv;

    if(!gobj_read_attr(gobj, "remember_section_position")) {
        return;
    }
    for(let section of Object.keys(priv.item_index)) {
        if(section === "/") {
            continue;
        }
        /*  The section's own root IS a position inside it.  Recording it
         *  is what keeps the memory a MIRROR: after deliberately resting
         *  at /cards, a click on Cards must land there, not teleport
         *  back into the deep spot visited before. */
        if(route === section || route.indexOf(section + "/") === 0) {
            priv.section_pos[section] = route;
        }
    }
}

/************************************************************
 *  Where a click on `route` should actually land: the last
 *  position inside it, when there is one and it still resolves.
 *  A remembered route whose node has since disappeared is
 *  dropped rather than followed — the tree is allowed to change
 *  under a memory.
 ************************************************************/
function remembered_position(gobj, route)
{
    let priv = gobj.priv;

    if(!gobj_read_attr(gobj, "remember_section_position")) {
        return route;
    }

    /*  Only a click that ENTERS the section from outside it restores a
     *  position.  From INSIDE — a backbar going up to the index, a tab
     *  strip, the rail item of the section you are already in — the
     *  click means the route it names and nothing else.  Without this,
     *  "← Section index" put the user back on the leaf they were
     *  leaving and the control looked dead. */
    let current = gobj_read_attr(gobj, "current_route") || "";
    if(current === route || current.indexOf(route + "/") === 0) {
        return route;
    }
    let last = priv.section_pos[route];
    if(!last || last === route) {
        return route;
    }
    let r = resolve_route(priv.item_index, last);
    if(!r || !r.entry || !r.entry.target) {
        delete priv.section_pos[route];
        return route;
    }
    return last;
}

/************************************************************
 *  Every route the shell lands on, newest last, a route once.
 *  Bounded: it answers "where was the reader last under X", and
 *  a page that has been open all day has no business growing it.
 ************************************************************/
const ROUTE_MRU_MAX = 64;

function remember_route(gobj, route)
{
    let priv = gobj.priv;
    let mru = priv.route_mru;
    let i = mru.indexOf(route);
    if(i >= 0) {
        mru.splice(i, 1);
    }
    mru.push(route);
    if(mru.length > ROUTE_MRU_MAX) {
        mru.splice(0, mru.length - ROUTE_MRU_MAX);
    }
}

/************************************************************
 *  Where the reader last was UNDER `route`: the most recent
 *  visited route that is `route` itself or lies below it, or
 *  `route` when none does. A mirror of the url for the page, like
 *  the section memory -- never stored, never applied on its own:
 *  a control that wants to go back to a view AS IT WAS LEFT asks,
 *  and navigates there itself.
 *
 *  What it is for: a treedb graph's focus lives in the url
 *  (`<graph>/<topic>`), so a button that opened the bare route
 *  took the focus away every time it was used.
 ************************************************************/
function yui_shell_last_route_under(shell_gobj, route)
{
    let priv = shell_gobj && shell_gobj.priv;
    if(!priv || !is_array(priv.route_mru) || !route) {
        return route;
    }
    for(let i = priv.route_mru.length - 1; i >= 0; i--) {
        let r = priv.route_mru[i];
        if(r === route || r.indexOf(route + "/") === 0) {
            return r;
        }
    }
    return route;
}

/************************************************************
 *  Where the reader last was OUTSIDE `route`: the most recent
 *  visited route that is neither `route` nor below it, or "" when
 *  there is none (the page landed there and never left).
 *
 *  It is the other half of yui_shell_last_route_under(), and it is
 *  what a "back" button of a view means: the view the reader CAME
 *  FROM, wherever that was.  Browser Back already does that; a
 *  button that names one fixed route instead only agrees with it
 *  when the reader happened to come from there.  Excluding the
 *  whole subtree is the point -- going from one record of a detail
 *  view to the next must not make "back" step through them.
 *
 *  Like the other memories, a mirror of the url for the page: the
 *  caller decides what to do with "" (a fixed fallback, usually).
 ************************************************************/
function yui_shell_last_route_outside(shell_gobj, route)
{
    let priv = shell_gobj && shell_gobj.priv;
    if(!priv || !is_array(priv.route_mru) || !route) {
        return "";
    }
    for(let i = priv.route_mru.length - 1; i >= 0; i--) {
        let r = priv.route_mru[i];
        if(r !== route && r.indexOf(route + "/") !== 0) {
            return r;
        }
    }
    return "";
}

/************************************************************
 *  The route the reader was on BEFORE this one: the most recent
 *  visited route that is not the current one, or "" when there is
 *  none (the page landed here and has not moved).
 *
 *  It is what a view's own "←" must use, because the rule is that it
 *  lands where browser Back lands (2026-10-10): two controls that say
 *  "back" and go to different places leave the reader not knowing
 *  which one to trust. A button that names a fixed route (the landing,
 *  a summary) agrees with Back only when the reader came from there;
 *  one that skips a subtree (yui_shell_last_route_outside()) disagrees
 *  as soon as the reader moved inside it -- from one record to the
 *  next, or up a breadcrumb.
 *
 *  The caller navigates there itself, as a push, and falls back to a
 *  fixed route of its own on "".
 ************************************************************/
function yui_shell_previous_route(shell_gobj)
{
    let priv = shell_gobj && shell_gobj.priv;
    if(!priv || !is_array(priv.route_mru)) {
        return "";
    }
    let here = gobj_read_attr(shell_gobj, "current_route") || "";
    for(let i = priv.route_mru.length - 1; i >= 0; i--) {
        let r = priv.route_mru[i];
        if(r !== here) {
            return r;
        }
    }
    return "";
}

/************************************************************
 *  Resolve the shell that governs `gobj`: the nearest
 *  C_YUI_SHELL ancestor, else the last shell created on the
 *  page that is still alive (apps have exactly one).  Null when
 *  no shell exists — callers must degrade loudly (shell_modals
 *  logs a warning and resolves the safe default).
 ************************************************************/
function yui_shell_of(gobj)
{
    let g = gobj;
    while(g) {
        if(gobj_gclass_name(g) === GCLASS_NAME) {
            return g;
        }
        g = gobj_parent(g);
    }
    return __live_shells__.length > 0 ? __live_shells__[__live_shells__.length - 1] : null;
}

/************************************************************
 *  Is the view of `gobj` on the screen of the shell? `gobj` is
 *  the view, or a gobj inside it: the first `$container` up the
 *  tree answers. A view that is hidden (`keep_alive`), that a
 *  node took out of its body, or that is not mounted yet, is
 *  not. A view that is fed while hidden asks it before it draws:
 *
 *      if(!yui_shell_view_is_shown(gobj)) {
 *          return 0;       // EV_VIEW_SHOWN draws it
 *      }
 ************************************************************/
function yui_shell_view_is_shown(gobj)
{
    let $c = null;
    for(let g = gobj; g && !$c; g = gobj_parent(g)) {
        $c = gobj_has_attr(g, "$container") ? gobj_read_attr(g, "$container") : null;
    }
    return !!$c && $c.isConnected && !$c.closest(".is-hidden");
}

/************************************************************
 *  The DOM of a zone, for whoever projects into the space.
 *
 *  The shell owns the space; a root C_YUI_NODE that projects its
 *  children into a left rail or a bottom bar needs the element to
 *  mount them in.  Null (and a warning) for an unknown zone —
 *  silently projecting into nowhere is how a menu disappears with
 *  no explanation.
 ************************************************************/
function yui_shell_zone(shell_gobj, zone_id)
{
    if(!shell_gobj || !shell_gobj.priv || !shell_gobj.priv.zones) {
        log_warning(`C_YUI_SHELL: yui_shell_zone — no shell`);
        return null;
    }
    let $zone = shell_gobj.priv.zones[zone_id];
    if(!$zone) {
        log_warning(`C_YUI_SHELL: yui_shell_zone — unknown zone '${zone_id}'`);
        return null;
    }
    return $zone;
}

/************************************************************
 *  The DOM where a C_YUI_WINDOW lives when its host names no
 *  `$parent`: the WINDOW layer, a stacking context of its own
 *  inside the overlay layer -- above the content, below the
 *  drawer, the toolbar's dropdowns, the dialogs and the toasts,
 *  whatever z-index a window takes there. Null with no shell (the
 *  window then lives in document.body).
 ************************************************************/
function yui_shell_window_layer(shell_gobj)
{
    if(!shell_gobj || !shell_gobj.priv) {
        return null;
    }
    let priv = shell_gobj.priv;
    return priv.window_layer || (priv.layers && priv.layers.overlay) || null;
}

/************************************************************
 *  The DOM where a MODAL C_YUI_WINDOW lives when its host names
 *  no `$parent`: the shell's dialog layer, with the dialogs of
 *  shell_modals.js -- above the drawer, the dock and every other
 *  window, below the toasts. Null with no shell.
 ************************************************************/
function yui_shell_modal_layer(shell_gobj)
{
    if(!shell_gobj || !shell_gobj.priv || !shell_gobj.priv.layers) {
        return null;
    }
    return shell_gobj.priv.layers.modal || null;
}

/************************************************************
 *  Put a window on top of the others: the next number of ONE
 *  counter, the same for a window of the dock and for a floating
 *  one.
 *
 *  Up to 7.26.34 there were two orders: the dock raised its windows
 *  to a counter of its own (11, 12, ...), and a window without a
 *  dock sat at 3 and was raised by being moved to the end of its
 *  parent -- so a window opened LATER without a dock (a treedb's
 *  raw json) opened UNDER any docked one, and no click could bring
 *  it up. They share the window layer, and this one number orders
 *  them all. It grows for ever, and it can: nothing else lives in
 *  the window layer's stacking context.
 *
 *  A number, not a move in the DOM: moving an element takes its
 *  focus, its scroll positions and the pointer press that started
 *  on it.
 ************************************************************/
function yui_shell_raise_window($el)
{
    if(!$el || !$el.style) {
        log_error("C_YUI_SHELL: yui_shell_raise_window() needs an element");
        return;
    }
    __window_z__ += 1;
    $el.style.zIndex = String(__window_z__);
}

/************************************************************
 *  Ask to be told (EV_SHELL_CHANGED, an INPUT event the gclass of
 *  `gobj` must take in its FSM) when a shell is built or
 *  destroyed.
 *
 *  For a gobj that keeps DOM in a shell's layers without being
 *  its child -- a window parented to the app, the dock. A shell's
 *  children are destroyed with it; such a gobj is not, and its
 *  place goes with the shell: a logout destroys the shell, the
 *  login builds another. Told, it takes its place again in the
 *  action.
 *
 *  Idempotent. Pair it with yui_shell_unwatch_changes() in
 *  mt_destroy, or the next shell sends the event to a destroyed
 *  gobj.
 *
 *      function mt_create(gobj) {
 *          ...
 *          yui_shell_watch_changes(gobj);
 *      }
 *      function mt_destroy(gobj) {
 *          yui_shell_unwatch_changes(gobj);
 *          ...
 *      }
 ************************************************************/
function yui_shell_watch_changes(gobj)
{
    if(!is_gobj(gobj)) {
        log_error("C_YUI_SHELL: yui_shell_watch_changes() needs a gobj");
        return;
    }
    if(__shell_watchers__.indexOf(gobj) < 0) {
        __shell_watchers__.push(gobj);
    }
}

function yui_shell_unwatch_changes(gobj)
{
    let idx = __shell_watchers__.indexOf(gobj);
    if(idx >= 0) {
        __shell_watchers__.splice(idx, 1);
    }
}

/************************************************************
 *  The `back` of yui_shell_navigate(), checked, or null. One that
 *  cannot be kept does not stop the navigation: the "←" goes up.
 ************************************************************/
function nav_back_option(gobj, route, opts)
{
    if(!opts || opts.back === undefined || opts.back === null) {
        return null;
    }
    if(opts.replace || !gobj_read_attr(gobj, "use_hash")) {
        log_error(
            `C_YUI_SHELL: the navigation to '${route}' declares a 'back' and makes ` +
            `no history entry to keep it (${opts.replace ? "a replace" : "use_hash is off"}): ignored`
        );
        return null;
    }
    let checked = checked_nav_back(opts.back);
    if(checked.error) {
        log_error(`C_YUI_SHELL: the 'back' of the navigation to '${route}' is ignored: ${checked.error}`);
    }
    return checked.back;
}

/************************************************************
 *  Programmatic navigation.
 *
 *  Default — PUSH: the user MOVED somewhere new, so change the URL via
 *  the hash and let the browser record a Back entry (routed through the
 *  same hashchange path as a nav click). This is the common case and the
 *  safe default: a human deliberately chose to go there, so Back must
 *  return them.
 *
 *  `opts.replace:true` — REPLACE: sync the URL WITHOUT a Back entry. Use
 *  when CODE decided the move for the user: redirects, normalizations,
 *  submenu-parent → default child, F5-restores (see ROUTING.md §2/§7).
 *
 *  `opts.push:true` is redundant now (it IS the default) but stays valid,
 *  so migrated call sites keep documenting their intent explicitly.
 *
 *  `opts.back:{route, label|text}` — the "←" of the page this navigation
 *  opens (the backbar of a C_YUI_NODE, or of a `submenu.index` section)
 *  returns to that route, and not up one level. For a control that takes
 *  the reader to another place of the same section, where browser Back
 *  returns to the page they left and a "← section" does not. `label` is an
 *  i18n key and `text` is data. It lives in the entry this push makes
 *  (nav_back.js, ROUTING.md §7), so a replace takes none.
 ************************************************************/
function yui_shell_navigate(shell_gobj, route, opts)
{
    let back = nav_back_option(shell_gobj, route, opts);

    if(!(opts && opts.replace) && gobj_read_attr(shell_gobj, "use_hash")) {
        let priv = shell_gobj.priv;
        if(priv && priv.expected_pops > 0) {
            /*  A back() of ours is in flight (an overlay closed in this
             *  same turn, e.g. a dialog's action that closes it and then
             *  navigates): a push now lands BEFORE the traversal, which
             *  then runs from it and undoes it (and in Firefox lands on
             *  the closed overlay's marker). Navigate once it is over.  */
            defer_route(shell_gobj, route, back);
            return;
        }
        let target_hash = route_to_hash(route);
        if(window.location.hash !== target_hash) {
            /*  Push a real history entry; the hashchange handler mounts. */
            window.location.hash = target_hash;
            if(back) {
                /*  The push is done and its hashchange is queued: the
                 *  entry is this one, and the mount reads it.  */
                write_nav_back(route, back);
            }
            return;
        }
        /*  Same hash — hashchange won't fire; fall through to mount. */
        if(back && !same_nav_back(back, nav_back_of_state(window.history.state).back)) {
            log_error(
                `C_YUI_SHELL: the navigation to '${route}' declares a 'back' and makes ` +
                `no history entry to keep it (the page is on the screen already): ignored`
            );
        }
    }
    navigate_to(shell_gobj, route);
}

/************************************************************
 *  Nav map — the WHOLE navigation surface as an ordered tree, for
 *  the "site map" / documentation viewer.  The heavy lifting is the
 *  pure builder in route_map_model.js (unit-tested there): toolbar
 *  (incl. the account dropdown), every declared menu (incl. live
 *  dynamic tabs), each view's contributed sub-routes, the routes
 *  declared only in the route table (`other`), and the "you are
 *  here" marker.  Returns {brand, toolbar, nav, other}.  An entry that
 *  the app hid is not in it.
 ************************************************************/
function yui_shell_nav_map(shell_gobj)
{
    let priv = shell_gobj.priv;
    return build_nav_map({
        config:         config_with_shown_entries(shell_gobj),
        item_index:     (priv && priv.item_index) || {},
        sub_routes:     (priv && priv.sub_routes) || {},
        event_handlers: (priv && priv.event_handlers) || {},
        current_route:  gobj_read_attr(shell_gobj, "current_route") || ""
    });
}

/************************************************************
 *  Sub-route contributor protocol (ROUTING.md): a mounted view
 *  declares the deep, view-owned children of its base route for the
 *  site map. `nodes` is an ordered array of
 *  {route, label, icon?, children?} (full hashless routes); pass
 *  null/[] to clear (call on the view's stop/teardown so the map
 *  never shows a torn-down view's children).
 ************************************************************/
function yui_shell_set_sub_routes(shell_gobj, base_route, nodes)
{
    let priv = shell_gobj.priv;
    if(!priv || !priv.sub_routes || empty_string(base_route)) {
        return;
    }
    if(nodes && nodes.length) {
        priv.sub_routes[base_route] = nodes;
    } else {
        delete priv.sub_routes[base_route];
    }
}

/************************************************************
 *  Event-handler registry (ROUTING.md): a gclass that HANDLES a
 *  toolbar/account action event self-declares, so the site map can
 *  show where the action is implemented. Call once (e.g. in mt_start,
 *  next to the matching `gobj_subscribe_event`). Idempotent per
 *  (event, gclass); several gclasses may handle the same event.
 ************************************************************/
function yui_shell_register_event_handler(shell_gobj, event, gclass)
{
    let priv = shell_gobj.priv;
    if(!priv || !priv.event_handlers || empty_string(event) || empty_string(gclass)) {
        return;
    }
    let list = priv.event_handlers[event] || (priv.event_handlers[event] = []);
    if(list.indexOf(gclass) < 0) {
        list.push(gclass);
    }
}

/*  Drawer helpers — toggle the off-canvas nav from the outside
 *  (e.g. a hamburger button in the toolbar).  menu_id is optional. */
function yui_shell_open_drawer(shell_gobj, menu_id)
{
    open_drawer(shell_gobj, menu_id);
}

function yui_shell_close_drawer(shell_gobj, menu_id)
{
    close_drawer(shell_gobj, menu_id);
}

function yui_shell_toggle_drawer(shell_gobj, menu_id)
{
    toggle_drawer(shell_gobj, menu_id);
}

/*  Escape priority chain — public API used by overlays that the
 *  shell does not own (modals from #4, future popups, custom
 *  app-level overlays).  Drawer integration is built in.
 *
 *      let close_fn = () => my_modal.close();
 *      yui_shell_push_escape(shell, "modal", close_fn);
 *      // ... when the modal closes by any path, also call:
 *      yui_shell_pop_escape(shell, close_fn);
 *
 *  `layer` is a free-form tag (e.g. "modal", "popup", "overlay").
 *  Today it is informational; the LIFO ordering of the stack is
 *  what determines Escape priority — and naturally matches the
 *  z-index layering most apps use (drawer < popup < modal).
 *
 *  `teardown` (optional): the overlay's unconditional close, which
 *  the shell runs if it stops with the overlay still up (a logout
 *  with a modal open). Give it whenever `handler` may refuse to
 *  close, or the overlay outlives its shell with its focus trap. */
function yui_shell_push_escape(shell_gobj, layer, handler, teardown)
{
    push_escape(shell_gobj, layer, handler, teardown);
}
function yui_shell_pop_escape(shell_gobj, handler)
{
    pop_escape(shell_gobj, handler);
}

/*  The order of the overlay Escape closes first (the top of the
 *  stack), 0 when there is none.  The orders only grow, so a window
 *  that kept the answer when it opened knows, at its own Escape,
 *  whether an overlay was opened after it -- and yields the key to
 *  the shell, which closes that overlay first:
 *
 *      priv.escape_order = yui_shell_escape_order(shell);   // opened
 *      ...
 *      if(yui_shell_escape_order(shell) > priv.escape_order) {
 *          return;     // not mine: the shell's
 *      }
 */
function yui_shell_escape_order(shell_gobj)
{
    let priv = shell_gobj && shell_gobj.priv;
    if(!priv || !priv.escape_stack || priv.escape_stack.length === 0) {
        return 0;
    }
    return priv.escape_stack[priv.escape_stack.length - 1].seq;
}

/*  Back and Escape — public API for overlays the shell does not own
 *  (modals from shell_modals.js, floating C_YUI_WINDOW popups).
 *
 *      let overlay = yui_shell_register_overlay(shell, close_fn);
 *      // ... when the overlay closes by any other path, also call:
 *      yui_shell_overlay_dismissed(shell, overlay);
 *
 *  `close_fn` is what the Back button and Escape invoke to tear the
 *  overlay down. An overlay that closes by Escape in its own way says
 *  `{escape: false}` and hears the key itself, or pushes its handler with
 *  yui_shell_push_escape() after this call. Up to gobj-ui 7.44.0 this call
 *  took only Back, and an overlay that did not push a handler stayed open
 *  at every Escape, with nothing said.
 *  Returns null when there is no shell, and with `escape: false` when the
 *  shell keeps no history (use_hash off): callers just skip the paired
 *  yui_shell_overlay_dismissed then. */
/*  `opts.keep_on_navigate` — this overlay is a navigation PANEL and
 *  survives a resting-route change (see drain_overlays).  Default off:
 *  an overlay is transient, and outliving the view it floats above is
 *  the exception that has to be asked for. */
function yui_shell_register_overlay(shell_gobj, close_fn, opts)
{
    return push_overlay_history(shell_gobj, close_fn, opts);
}
function yui_shell_overlay_dismissed(shell_gobj, overlay)
{
    overlay_dismissed(shell_gobj, overlay);
}

/************************************************************
 *  Take the URL back off an action route the app parked it on
 *  (`redirect:"stay"`), from the overlay's close path — the
 *  reference `stay` wiring (ROUTING.md §7.1).
 *
 *  Guarded on purpose: when the close came from the shell's
 *  overlay drain (the user navigated to another resting route
 *  while the overlay was open), the URL has ALREADY moved off
 *  the route — a blind history.back() there lands on the
 *  stranded action entries and RE-FIRES the action, reopening
 *  the overlay and hijacking the navigation the user asked
 *  for.  Only back() while the URL still sits on the route.
 *
 *  A close that comes from a shell that STOPS (a logout with the
 *  overlay up) does not go back: the URL is rewritten in place,
 *  to the resting route under the overlay. A back() is
 *  asynchronous and the stopped shell would never hear where it
 *  lands -- the overlay's own marker is left in place, so a
 *  single back() landed on the action entry, the URL stayed on
 *  the action route, and a new shell built in the same turn read
 *  it and opened the overlay again (up to gobj-ui 7.26.47).
 ************************************************************/
function yui_shell_unpark_route(route)
{
    let hash = route_to_hash(normalize_route(route));
    if(window.location.hash !== hash) {
        return;
    }
    let shell = __retiring_shell__;
    if(shell) {
        let resting = resting_route_of(shell);
        try {
            window.history.replaceState(window.history.state, "", route_to_hash(resting));
        } catch(e) {
            log_warning(`C_YUI_SHELL: unparking '${route}' at stop failed: ${e}`);
        }
        return;
    }
    window.history.back();
}

/************************************************************
 *  The resting route a shell shows under its overlays: the
 *  current one (only ever written for a RESTING route), else
 *  the main stage's, else the default.
 ************************************************************/
function resting_route_of(gobj)
{
    let priv = gobj.priv || {};
    return gobj_read_attr(gobj, "current_route") ||
           (priv.stages && priv.stages.main && priv.stages.main.active_route) ||
           gobj_read_attr(gobj, "default_route") ||
           "/";
}

/************************************************************
 *  Avatar provider — toolbar items with type:"avatar" call the
 *  registered provider whenever the shell paints initials.  The
 *  provider is a free-form () => string callback owned by the
 *  host (the app), so gobj-ui never
 *  reaches into localStorage or app-specific attrs.  Setting the
 *  provider repaints existing avatars in-place; calling
 *  yui_shell_refresh_avatars() repaints without changing the
 *  provider (e.g. after the user updates their profile name).
 ************************************************************/
function yui_shell_set_avatar_provider(shell_gobj, provider)
{
    let priv = shell_gobj.priv;
    if(!priv) {
        return;
    }
    priv.avatar_provider = (typeof provider === "function") ? provider : null;
    refresh_avatars(shell_gobj);
}

function yui_shell_refresh_avatars(shell_gobj)
{
    refresh_avatars(shell_gobj);
}

/************************************************************
 *  Register the host's i18n translator (a t-function:
 *  key => translated string).  The host still translates the
 *  static shell tree itself via refresh_language($container, t);
 *  this is only so the shell — and the library components that
 *  build DOM under it — can translate DOM built LAZILY, after
 *  that one-shot pass and often outside $container.
 *  Optional: with no translator such DOM renders raw keys
 *  (the previous behaviour).
 ************************************************************/
function yui_shell_set_translator(shell_gobj, t)
{
    let priv = shell_gobj.priv;
    if(!priv) {
        return;
    }
    priv.translator = (typeof t === "function") ? t : null;
}

/************************************************************
 *  Apply the registered translator to a FRESHLY BUILT subtree.
 *
 *  Carrying the `i18n` key on a node is not enough for it to
 *  render translated: the node is born holding the raw English
 *  key, and the host's refresh_language() passes walk what
 *  ALREADY exists — the shell tree at start up, document.body on
 *  a language switch.  Anything built after that (a dropdown
 *  panel, a nav a node renders when you walk into it) is reached
 *  by neither, so it renders the key: lower-case English that
 *  never changes language, i.e. exactly what a MISSING key looks
 *  like.
 *
 *  The division of labour, unchanged: LIBRARY-built DOM is
 *  translated through here; APP view gclasses translate their own
 *  DOM (they own a `t` — see build_view_gobj).
 *
 *  Silent no-op with no shell or no translator: an app that never
 *  registered one keeps the previous behaviour instead of losing
 *  its chrome.
 ************************************************************/
function yui_shell_translate(shell_gobj, $el)
{
    if(!$el || !shell_gobj || !is_gobj(shell_gobj)) {
        return;
    }
    let priv = shell_gobj.priv;
    if(!priv || typeof priv.translator !== "function") {
        return;
    }
    refresh_language($el, priv.translator);
}

/************************************************************
 *  The app switched the language: re-translate the whole document (every
 *  node carrying data-i18n / data-i18n-title / data-i18n-aria-label) and
 *  PUBLISH the fact, so the views that build DOM imperatively — Tabulator
 *  headers and paginators, composed titles, row counters — can re-render
 *  what no attribute can reach.
 *
 *  The app remains the owner of the locales: it switches its i18next and
 *  calls this. The shell only fans the fact out.
 ************************************************************/
function yui_shell_language_changed(shell_gobj)
{
    if(!shell_gobj || !is_gobj(shell_gobj)) {
        return;
    }
    let priv = shell_gobj.priv;
    if(priv && typeof priv.translator === "function") {
        refresh_language(document.body, priv.translator);
    }
    gobj_publish_event(shell_gobj, "EV_LANGUAGE_CHANGED", {});
}

/************************************************************
 *  How the trees of nodes show the way in: the reader's choice
 *  for the whole app, one of NAV_MODES (C_YUI_NODE):
 *
 *      "stack"   a strip of tabs per level, stacked (the default)
 *      "back"    one "back to parent" link
 *      "path"    a breadcrumb
 *
 *  Kept in this browser (localStorage), like the theme and the
 *  language. Every C_YUI_NODE root that has no `nav_mode` of its
 *  own reads it, and follows a change: yui_shell_set_nav_mode()
 *  publishes EV_NAV_MODE_CHANGED. Up to gobj-ui 7.32.10 each app
 *  kept its own (one for the app, or one per tree) and handed
 *  it to its trees.
 ************************************************************/
const NAV_MODE_KEY = "yui_nav_mode";

function yui_shell_nav_mode(shell_gobj)
{
    let mode = kw_get_local_storage_value(NAV_MODE_KEY, NAV_MODES[0], false);
    return is_nav_mode(mode) ? mode : NAV_MODES[0];
}

function yui_shell_set_nav_mode(shell_gobj, mode)
{
    if(!shell_gobj || !is_gobj(shell_gobj)) {
        log_error(`yui_shell_set_nav_mode(): no shell`);
        return -1;
    }
    if(!is_nav_mode(mode)) {
        log_error(`yui_shell_set_nav_mode(): unknown nav_mode '${mode}' — ` +
                  `expected one of ${NAV_MODES.join("|")}`);
        return -1;
    }
    if(kw_set_local_storage_value(NAV_MODE_KEY, mode) < 0) {
        return -1;  // Error already logged
    }
    gobj_publish_event(shell_gobj, "EV_NAV_MODE_CHANGED", {nav_mode: mode});
    return 0;
}

/************************************************************
 *  The user icons changed (lib_icons.js: yui_icons_set_user,
 *  yui_icons_put_user, yui_icons_remove_user): PUBLISH it, so
 *  the views that decided at render time whether a name is an
 *  icon draw it again.
 *
 *  The registry is a module and knows no shell; the view that
 *  fed it calls this.
 ************************************************************/
function yui_shell_icons_changed(shell_gobj)
{
    if(!shell_gobj || !is_gobj(shell_gobj)) {
        log_error("yui_shell_icons_changed(): no shell");
        return;
    }
    gobj_publish_event(shell_gobj, "EV_ICONS_CHANGED", {});
}

/************************************************************
 *  Set the backend-connection state painted by every
 *  type:"connection" toolbar item.  Host/event-driven: the
 *  app calls this from its transport handlers (EV_ON_OPEN →
 *  true, EV_ON_CLOSE / errors → false).  Toggles the
 *  is-connected / is-disconnected classes; CSS owns the look.
 ************************************************************/
function yui_shell_set_connection_state(shell_gobj, connected)
{
    if(!shell_gobj || !is_gobj(shell_gobj) || gobj_is_destroying(shell_gobj)) {
        return;
    }
    let priv = shell_gobj.priv;
    if(!priv) {
        return;
    }
    let on = !!connected;
    let changed = (priv.connected !== on);
    priv.connected = on;
    if(is_array(priv.conn_nodes)) {
        for(let $n of priv.conn_nodes) {
            $n.classList.toggle("is-connected", on);
            $n.classList.toggle("is-disconnected", !on);
        }
    }
    /*  The fact goes out as well, for the views: a write a view sent
     *  before the backend dropped is never answered, and the view that
     *  waits for it (a topic form's Save) learns the drop from HERE --
     *  it holds no subscription of its own to the transport, because
     *  subscribing to a C_IEVENT_CLI forwards the subscription to the
     *  backend. Only an EDGE is published: the app calls this on every
     *  reconnect attempt too.  */
    if(changed) {
        gobj_publish_event(shell_gobj, "EV_CONNECTION_STATE", {connected: on});
    }
}

/************************************************************
 *  Swap the icon of a toolbar item at runtime (host-driven,
 *  like the avatar/connection helpers).  Used e.g. for a
 *  theme toggle that shows a sun in light / moon in dark.
 *  `icon_class` fully replaces the <i> class.
 ************************************************************/
function yui_shell_set_toolbar_item_icon(shell_gobj, item_id, icon_class)
{
    let $container = gobj_read_attr(shell_gobj, "$container");
    if(!$container || empty_string(item_id) || empty_string(icon_class)) {
        return;
    }
    let $i = $container.querySelector(
        `[data-toolbar-item-id="${css_string(item_id)}"] .icon i`
    );
    if($i) {
        $i.className = icon_class;
    }
}

/************************************************************
 *  Set (or clear) a toolbar item's badge — the count pinned to
 *  its icon.
 *
 *      yui_shell_set_toolbar_item_badge(shell, "alarms", 3);
 *      yui_shell_set_toolbar_item_badge(shell, "alarms", 3, "warning");
 *      yui_shell_set_toolbar_item_badge(shell, "alarms", 0);   // hidden
 *
 *  This is the API that matters: a count is a RUNTIME fact.  The
 *  `badge` / `badge_tone` fields of a toolbar item only seed the
 *  first paint, and an app whose number never changes did not need
 *  a badge.
 *
 *  0 / "" / null / false all clear it, and a number over 99 renders
 *  "99+" — see yui_badge.js.  Accepts a string for the states that
 *  are not counts ("!", "…").  `tone`, optional, is one of
 *  BADGE_TONES ("danger" | "warning" | "info" | "success" |
 *  "primary" | "link"): Bulma's is-<tone> on the badge.  Each call
 *  states the WHOLE badge: no tone is the default look, not the
 *  tone it had.  The twin of yui_shell_set_nav_item_badge().
 *
 *  Silent no-op on an unknown item id: a toolbar that does not
 *  declare the item (an app without alarms) must not be an error
 *  at every tick of whatever feeds the number.  An unknown TONE is
 *  the caller's error: logged, and drawn with the default look.
 ************************************************************/
function yui_shell_set_toolbar_item_badge(shell_gobj, item_id, value, tone)
{
    tone = badge_tone(tone, `C_YUI_SHELL: yui_shell_set_toolbar_item_badge('${item_id}')`);

    if(!shell_gobj || !is_gobj(shell_gobj) || empty_string(item_id)) {
        return;
    }
    let $container = gobj_read_attr(shell_gobj, "$container");
    if(!$container) {
        return;
    }
    let $badge = $container.querySelector(
        `[data-toolbar-item-id="${css_string(item_id)}"] .yui-toolbar-badge`
    );
    if(!$badge) {
        return;
    }
    let before = $badge.hasAttribute("hidden") ? "" : $badge.textContent;
    paint_badge($badge, value, tone);

    /*  Said with the item's name when what a reader sees changed: the
     *  badge is in the button's name, but nobody is told it moved.  */
    let now = badge_text(value);
    if(now && now !== before) {
        let $item = $badge.closest("[data-toolbar-item-id]");
        const name_key = ($item && $item.getAttribute("data-i18n-aria-label")) || item_id;
        announce_badge(shell_gobj, /* i18n: data */ name_key, now, `toolbar:${item_id}`);
    } else if(!now) {
        forget_badge_news(shell_gobj, `toolbar:${item_id}`);
    }
}

/************************************************************
 *  Set (or clear) the badge of a MENU item — the twin of
 *  yui_shell_set_toolbar_item_badge(), for an entry of a menu of
 *  app_config.json, of one of their submenus, or one given to
 *  yui_shell_set_submenu().
 *
 *      yui_shell_set_nav_item_badge(shell, "alarms", 3);
 *      yui_shell_set_nav_item_badge(shell, "alarms", 3, "warning");
 *      yui_shell_set_nav_item_badge(shell, "alarms", 0);   // hidden
 *
 *  The same value, tone and rules as the toolbar's (yui_badge.js),
 *  each call stating the whole badge.
 *
 *  EVERY instance of the item gets it: the same entry is drawn by
 *  as many navs as there are zones hosting its menu (a rail on
 *  desktop, an icon bar on a phone), and by a drawer that repeats
 *  it.  Each nav repaints it in place (EV_SET_ITEM_BADGE), and
 *  KEEPS it: a rebuild of the nav (a yui_shell_set_submenu()) draws
 *  it again.  The shell keeps it too, for the navs it creates
 *  afterwards (a section-index landing, mounted when the user walks
 *  into it).  From then on it is the badge of that id: the `badge`
 *  field of an item only seeds the paint until this is called.
 *
 *  Silent no-op on an id no menu declares, as the toolbar's: a menu
 *  without the entry (an app without alarms) must not be an error
 *  at every tick of whatever feeds the number.  An unknown TONE is
 *  the caller's error: logged, and drawn with the default look.
 ************************************************************/
function yui_shell_set_nav_item_badge(shell_gobj, item_id, value, tone)
{
    tone = badge_tone(tone, `C_YUI_SHELL: yui_shell_set_nav_item_badge('${item_id}')`);

    /*  Silent, as the toolbar's: whatever feeds the number may tick
     *  before the shell exists, after it is gone, and in an app whose
     *  menus have no such entry.  */
    if(!shell_gobj || !is_gobj(shell_gobj) || gobj_is_destroying(shell_gobj) ||
            empty_string(item_id)) {
        return;
    }
    let priv = shell_gobj.priv;
    let item = priv ? nav_item_of(shell_gobj, item_id) : null;
    if(!item) {
        return;
    }
    let badge = (value === undefined) ? null : value;
    /*  What a reader saw before: the last value set for the id, or the
     *  badge its declaration seeds.  */
    let was = priv.nav_badges[item_id];
    let before = badge_text(was ? was.badge : item.badge);
    priv.nav_badges[item_id] = {badge: badge, badge_tone: tone};

    for(let nav of shell_navs(shell_gobj)) {
        gobj_send_event(nav, "EV_SET_ITEM_BADGE",
            {item_id: item_id, badge: badge, badge_tone: tone}, shell_gobj);
    }

    /*  Said ONCE, here, with the item's name -- not by each nav that
     *  draws the item (a rail, an icon bar, a drawer) -- and by the name
     *  the nav gives it: its `name`, else its `aria_label`, else its id
     *  (c_yui_nav.js item_li). Up to 7.26.41 an entry that declares only
     *  an `aria_label` was said by its id.  */
    let now = badge_text(badge);
    if(now && now !== before) {
        announce_badge(shell_gobj, /* i18n: data */ item.name || item.aria_label || item_id,
            now, `nav:${item_id}`);
    } else if(!now) {
        forget_badge_news(shell_gobj, `nav:${item_id}`);
    }
}

/************************************************************
 *  The dropdowns of a toolbar item: the one of its click and the one
 *  of its right click.
 ************************************************************/
function dropdowns_of(item)
{
    return [item.action, item.context_action].filter(
        (action) => action && action.type === "dropdown" && is_array(action.items));
}

/************************************************************
 *  The config of the shell with the dropdowns as they open now.
 ************************************************************/
function config_with_shown_entries(shell_gobj)
{
    const config = gobj_read_attr(shell_gobj, "config") || {};
    const hidden_entries = shell_gobj.priv.hidden_entries;
    if(hidden_entries.size === 0) {
        return config;
    }
    const items = config.toolbar.items.map((item) => {
        const hidden = hidden_entries.get(item.id);
        const {action} = item;
        if(!hidden || !action || !is_array(action.items)) {
            return item;
        }
        return {...item, action: {...action, items: shown_dropdown_items(action.items, hidden)}};
    });
    return {...config, toolbar: {...config.toolbar, items: items}};
}

/************************************************************
 *  Show or hide an entry of a dropdown of the toolbar, for an entry
 *  that depends on a choice of the reader:
 *
 *      yui_shell_set_dropdown_entry_shown(shell, "user", "developer", false);
 *
 *  `item_id` is the toolbar item that opens the dropdown, `entry_id`
 *  the entry. Every entry of the config is shown until this is called.
 *  A hidden one is not in the site map either. A dropdown that is open
 *  stays as it is until it opens again.
 *
 *  Returns 0, or -1 (logged) when the config has no such entry.
 ************************************************************/
function yui_shell_set_dropdown_entry_shown(shell_gobj, item_id, entry_id, shown)
{
    const config = gobj_read_attr(shell_gobj, "config") || {};
    const items = (config.toolbar && is_array(config.toolbar.items)) ? config.toolbar.items : [];
    const is_declared = items.some((item) => item && item.id === item_id &&
        dropdowns_of(item).some((action) => action.items.some((it) => it && it.id === entry_id)));
    if(!is_declared) {
        log_error(`C_YUI_SHELL: yui_shell_set_dropdown_entry_shown(): ` +
            `no entry '${entry_id}' in a dropdown of the toolbar item '${item_id}'`);
        return -1;
    }

    const hidden_entries = shell_gobj.priv.hidden_entries;
    const hidden = hidden_entries.get(item_id) || new Set();
    if(shown) {
        hidden.delete(entry_id);
    } else {
        hidden.add(entry_id);
    }
    hidden_entries.set(item_id, hidden);
    return 0;
}

/************************************************************
 *  Programmatic close of any open toolbar dropdown.  Useful for
 *  external triggers (e.g. EV_LOGOUT firing from elsewhere) that
 *  want to dismiss whatever menu is on screen.
 ************************************************************/
function yui_shell_close_dropdown(shell_gobj)
{
    close_toolbar_dropdown(shell_gobj);
}

/*  Note: there is no shell-level language switch helper.  Every
 *  translatable text node rendered by the shell and its navs is
 *  tagged with `data-i18n` (the canonical English key).  Apps swap
 *  language by calling
 *      refresh_language(shell_$container, t)
 *  from `@yuneta/gobj-js`, exactly like `c_yui_main.js` does in
 *  `change_language()`.  The shell does not own that flow — with
 *  one exception: DOM the shell builds LAZILY and OUTSIDE
 *  $container (the toolbar dropdown panel) is unreachable by that
 *  call, so the app registers its translator via
 *  yui_shell_set_translator() and the shell re-applies it per
 *  panel build. */

export {
    register_c_yui_shell,
    yui_shell_of,
    yui_shell_view_is_shown,
    yui_shell_zone,
    yui_shell_window_layer,
    yui_shell_modal_layer,
    yui_shell_raise_window,
    yui_shell_watch_changes,
    yui_shell_unwatch_changes,
    yui_shell_navigate,
    yui_shell_last_route_under,
    yui_shell_last_route_outside,
    yui_shell_previous_route,
    yui_shell_nav_map,
    yui_shell_set_sub_routes,
    yui_shell_register_event_handler,
    yui_shell_open_drawer,
    yui_shell_close_drawer,
    yui_shell_toggle_drawer,
    yui_shell_push_escape,
    yui_shell_pop_escape,
    yui_shell_escape_order,
    yui_shell_register_overlay,
    yui_shell_overlay_dismissed,
    yui_shell_unpark_route,
    yui_shell_set_avatar_provider,
    yui_shell_refresh_avatars,
    yui_shell_set_translator,
    yui_shell_translate,
    yui_shell_language_changed,
    yui_shell_nav_mode,
    yui_shell_set_nav_mode,
    yui_shell_icons_changed,
    yui_shell_set_connection_state,
    yui_shell_set_toolbar_item_icon,
    yui_shell_set_toolbar_item_badge,
    yui_shell_set_nav_item_badge,
    yui_shell_set_dropdown_entry_shown,
    yui_shell_close_dropdown,
    yui_shell_set_submenu
};

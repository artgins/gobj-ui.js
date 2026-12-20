/***********************************************************************
 *          main.js
 *
 *      gobj-ui declarative-shell demo — entry point.
 *
 *      Wires the gobj-js kernel + the v2 shell/nav stack, registers the
 *      single demo view, and starts a yuno whose default service (C_DEMO)
 *      hosts the shell. All navigation structure lives in app_config.json.
 *
 *      Import policy: pull the specific gobj-ui modules (shell + nav),
 *      NOT the @yuneta/gobj-ui/index.js barrel — the barrel transitively
 *      loads chart/map components whose module-top-level code touches
 *      Intl/navigator and is irrelevant here. Same pattern as the yunos.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {
    gobj_start_up,
    gobj_create_yuno,
    gobj_create_default_service,
    gobj_create_service,
    gobj_start,
    gobj_play,
    register_c_yuno,
    register_c_timer,
    set_strings_are_text,
} from "@yuneta/gobj-js";

import {register_c_yui_shell}        from "@yuneta/gobj-ui/src/c_yui_shell.js";
import {register_c_yui_nav}          from "@yuneta/gobj-ui/src/c_yui_nav.js";
import {register_c_yui_node}         from "@yuneta/gobj-ui/src/c_yui_node.js";
import {register_c_yui_form}         from "@yuneta/gobj-ui/src/c_yui_form.js";
import {register_c_yui_uplot}        from "@yuneta/gobj-ui/src/c_yui_uplot.js";
import {register_c_yui_chart}        from "@yuneta/gobj-ui/src/c_yui_chart.js";
import {register_c_yui_gobj_tree_js} from "@yuneta/gobj-ui/src/c_yui_gobj_tree_js.js";
import {register_c_yui_json_graph}   from "@yuneta/gobj-ui/src/c_yui_json_graph.js";
import {register_c_yui_treedb_graph}
    from "@yuneta/gobj-ui/src/c_yui_treedb_graph.js";
import {register_c_yui_wizard}       from "@yuneta/gobj-ui/src/c_yui_wizard.js";
import {register_c_yui_pager}        from "@yuneta/gobj-ui/src/c_yui_pager.js";
import {register_c_yui_period}       from "@yuneta/gobj-ui/src/c_yui_period.js";
import {register_c_yui_map}          from "@yuneta/gobj-ui/src/c_yui_map.js";
import {register_c_yui_window}       from "@yuneta/gobj-ui/src/c_yui_window.js";
import {register_c_yui_window_manager}
                                     from "@yuneta/gobj-ui/src/c_yui_window_manager.js";
import {register_c_yui_preferences}  from "@yuneta/gobj-ui/src/c_yui_preferences.js";
import {register_c_yui_treedb_topic_with_form}
    from "@yuneta/gobj-ui/src/c_yui_treedb_topic_with_form.js";

import {register_c_demo}        from "./c_demo.js";
import {register_c_test_view}   from "./c_test_view.js";
import {register_c_demo_form}   from "./c_demo_form.js";
import {register_c_demo_table}  from "./c_demo_table.js";
import {register_c_demo_treedb} from "./c_demo_treedb.js";
import {register_c_demo_chart}  from "./c_demo_chart.js";
import {register_c_demo_charts} from "./c_demo_charts.js";
import {register_c_demo_tree}   from "./c_demo_tree.js";
import {register_c_demo_backend} from "./c_demo_backend.js";
import {register_c_demo_treedb_graph} from "./c_demo_treedb_graph.js";
import {register_c_demo_json}   from "./c_demo_json.js";
import {register_c_demo_jsontree} from "./c_demo_jsontree.js";
import {register_c_demo_wizard} from "./c_demo_wizard.js";
import {register_c_demo_pager}  from "./c_demo_pager.js";
import {register_c_demo_period} from "./c_demo_period.js";
import {register_c_demo_map}    from "./c_demo_map.js";
import {register_c_demo_modals} from "./c_demo_modals.js";
import {register_c_demo_windows} from "./c_demo_windows.js";
import {register_c_demo_history} from "./c_demo_history.js";
import {register_c_demo_node_lab} from "./c_demo_node_lab.js";
import {register_c_demo_tranger_link} from "./c_demo_tranger_link.js";

import {setup_locale} from "./locales.js";

import * as maplibregl from "maplibre-gl";

import "bulma/css/bulma.css";
import "@yuneta/gobj-ui/src/c_yui_shell.css";
import "@yuneta/gobj-ui/src/yui_icons.css";
import "./demo.css";

import app_config from "./app_config.json";


/***************************************************************
 *          main()
 ***************************************************************/
function main()
{
    /*  maplibre-gl 6: in the production bundle the worker + its shared chunk
     *  are emitted as assets/maplibre-gl-worker-<version>.js (see vite.config
     *  maplibre_worker_assets — .js so the static host serves a JS MIME type,
     *  and the version in the name because /assets/ is cached for a year and
     *  worker and main thread must be the SAME maplibre).
     *  maplibre's built-in resolver would request the .mjs name, so point it at
     *  the emitted .js explicitly. setWorkerUrl() resolves its value against
     *  location.href (the page, e.g. /#/map), NOT the bundle, so pass an
     *  absolute URL built from import.meta.url — the entry chunk in /assets/,
     *  right where the worker sits. In dev the map has NO worker: vite
     *  pre-bundles maplibre into node_modules/.vite/deps/, maplibre's
     *  resolver asks for maplibre-gl-worker.mjs beside it, and vite answers
     *  504 ("Worker failed to load"). The /map chapter works in the build. */
    if(import.meta.env.PROD) {
        maplibregl.setWorkerUrl(
            new URL(/* @vite-ignore */ __MAPLIBRE_WORKER_FILE__, import.meta.url).href
        );
    }

    /*  Register gclasses  */
    register_c_yuno();
    register_c_timer();

    register_c_yui_shell();
    register_c_yui_nav();
    register_c_yui_form();
    register_c_yui_treedb_topic_with_form();
    register_c_yui_uplot();
    register_c_yui_chart();
    register_c_yui_gobj_tree_js();
    register_c_yui_json_graph();
    register_c_yui_treedb_graph();  // brings C_G6_NODES_TREE, the graph engine
    register_c_yui_wizard();
    register_c_yui_pager();
    register_c_yui_period();
    register_c_yui_map();
    register_c_yui_window();     // host for the developer window (account menu)
    register_c_yui_window_manager(); // dock/taskbar for windows (Windows chapter)
    register_c_yui_preferences();   // the /preferences page
    register_c_yui_node();       // node tree: the Cards chapter is a tree of these

    register_c_demo();
    register_c_test_view();
    register_c_demo_form();
    register_c_demo_table();
    register_c_demo_treedb();
    register_c_demo_chart();
    register_c_demo_charts();
    register_c_demo_tree();
    register_c_demo_backend();      // the fake remote yuno the treedb graph asks
    register_c_demo_treedb_graph();
    register_c_demo_json();
    register_c_demo_jsontree();
    register_c_demo_wizard();
    register_c_demo_pager();
    register_c_demo_period();
    register_c_demo_map();
    register_c_demo_modals();
    register_c_demo_windows();
    register_c_demo_history();
    register_c_demo_node_lab();
    register_c_demo_tranger_link();

    /*  i18n (en/es). C_YUI_FORM, the shell and the views translate their
     *  DOM through i18next's module-level t(); this inits the shared
     *  instance (single copy via vite.config.js dedupe). English is the
     *  source (keys = English strings), so t() returns labels verbatim in
     *  en and the es bundle translates them. */
    setup_locale("en");

    /*
     *  A plain string given to createElement2() is TEXT, never markup:
     *  markup must come in html_markup(). This app is the reference
     *  consumer of gobj-ui, so it runs in the mode every app is meant to
     *  end in -- a string that starts with '<' is logged once here, and
     *  that log is an unmigrated site of the library.
     */
    set_strings_are_text(true);

    /*  Start yuneta (no persistence backend: this demo keeps no state) */
    gobj_start_up(
        null,   // jn_global_settings
        null,   // load_persistent_attrs
        null,   // save_persistent_attrs
        null,   // remove_persistent_attrs
        null,   // list_persistent_attrs
        null,   // global_command_parser_fn
        null    // global_stats_parser_fn
    );

    let yuno = gobj_create_yuno(
        "demo_yuno",
        "C_YUNO",
        {
            yuno_name:    "gobj-ui nav layouts demo",
            yuno_role:    "gobj_ui_demo",
            yuno_version: "1.0.0"
        }
    );

    gobj_create_default_service(
        "demo",
        "C_DEMO",
        {
            config:   app_config,
            use_hash: true
        },
        yuno
    );

    /*  Window manager (dock/taskbar). A named service so C_YUI_WINDOW
     *  hosts (the Windows chapter, the Developer window) opt in via
     *  gobj_find_service("__window_manager__"). The dock mounts INLINE
     *  into the Windows chapter's DEMO_WINDOWS_DOCK strip; while that
     *  strip is not in the DOM it falls back to a floating bar
     *  (bottom-left) by the manager's own contract. */
    /*  Started here on purpose: c_yuno's mt_play only starts the DEFAULT
     *  service, so every other service is the creator's to start — an
     *  unstarted one shows up in every trace line as `!!<gclass>^<name>`. */
    gobj_start(gobj_create_service(
        "__window_manager__",
        "C_YUI_WINDOW_MANAGER",
        {
            dock_mode:       "inline",
            inline_selector: ".DEMO_WINDOWS_DOCK"
        },
        yuno
    ));

    gobj_start(yuno);
    gobj_play(yuno);
}


/***************************************************************
 *          Bootstrap on window load
 ***************************************************************/
window.addEventListener("load", function() {
    main();
});

/***********************************************************************
 *          yui_uplot_frame.js
 *
 *      The frame of a chart: its head over its plot. Every chart of
 *      every app wears the same one, whether C_YUI_UPLOT draws it or the
 *      app makes its own uPlot, so all of them look and work the same.
 *
 *          UPLOT_CHART                     the chart
 *              UPLOT_CHART_HEAD
 *                  UPLOT_CHART_TITLE       its title (a key) and its unit
 *                      UPLOT_CHART_NAME
 *                      UPLOT_CHART_UNIT
 *                  UPLOT_SERIES_TOGGLE     "series", how many, a chevron
 *              UPLOT_CHART_PLOT            where uPlot draws
 *
 *      The button of the series opens or folds the legend of uPlot (the
 *      names of the lines, their values at the cursor; a click on a name
 *      hides its line). It is folded at first. The values of the point
 *      under the cursor are in one place at a time: in the legend when it
 *      is open, in the box beside the pointer (yui_uplot_tooltip.js) when
 *      it is folded. So a reader who wants to drag a span to zoom with
 *      nothing over the plot opens the legend.
 *
 *      With `persist_id` the browser remembers the choice, per chart
 *      (localStorage, `yui_uplot_series_open:<persist_id>`), as a table
 *      remembers its rows per page. Only a choice is written: a chart
 *      that was never toggled follows the default.
 *
 *      A click on the button is an event: EV_TOGGLE_SERIES {chart: name}
 *      to the gobj of the frame, whose action calls frame.toggle().
 *      C_YUI_UPLOT does it itself (attribute `frame`). An app that makes
 *      its own uPlot gives its gobj and a name, and declares the event:
 *
 *          import {yui_uplot_frame} from "@yuneta/gobj-ui/src/yui_uplot_frame.js";
 *
 *          let frame = yui_uplot_frame({
 *              gobj:       gobj,
 *              name:       "day",
 *              title:      "consumption by day",       // a key
 *              unit:       "kWh",
 *              persist_id: "consumption-day",
 *          });
 *          $parent.appendChild(frame.$chart);
 *          new uPlot({..., plugins: [frame.plugin()]}, data, frame.$plot);
 *
 *          // its FSM: ["EV_TOGGLE_SERIES", ac_toggle_series, null]
 *          function ac_toggle_series(gobj, event, kw, src)
 *          {
 *              gobj.priv.frames[kw.chart].toggle();
 *              return 0;
 *          }
 *
 *      frame.plugin() is the box of yui_uplot_tooltip.js, shown only while
 *      the legend is folded, and the count of the series on the button,
 *      kept as uPlot adds and deletes them.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {
    createElement2,
    gobj_send_event,
    gobj_is_destroying,
    gobj_short_name,
    is_string,
    log_error,
    log_warning,
    kw_get_local_storage_value,
    kw_set_local_storage_value,
} from "@yuneta/gobj-js";
import {t} from "i18next";
import {text_node} from "./yui_text.js";
import {yui_uplot_tooltip} from "./yui_uplot_tooltip.js";
import "./yui_uplot_frame.css";

/*  Where the browser keeps whether the legend of a chart is open.  */
const OPEN_STORE_PREFIX = "yui_uplot_series_open:";

/************************************************************
 *  Whether the legend of the chart `persist_id` was left
 *  open, or null when the browser holds no choice.
 ************************************************************/
function stored_open(persist_id)
{
    if(!persist_id) {
        return null;
    }
    let key = OPEN_STORE_PREFIX + persist_id;
    let open = kw_get_local_storage_value(key, null, false);
    if(open === null) {
        return null;
    }
    if(typeof open !== "boolean") {
        log_warning(`yui_uplot_frame(): localStorage key "${key}" holds no boolean ` +
                    `(${JSON.stringify(open)}): the legend opens folded`);
        return null;
    }
    return open;
}

/************************************************************
 *  The frame of a chart.
 *
 *      opts: {
 *          title       a key, or "": a chart with no title
 *                      (its card says what it is)
 *          unit        the unit of its values, as it is
 *                      written ("kWh", "%"): no key
 *          persist_id  the name under which the browser
 *                      remembers the legend open or folded;
 *                      "" remembers nothing
 *          gobj        who gets EV_TOGGLE_SERIES; C_YUI_UPLOT
 *                      sets itself
 *          name        `chart` of EV_TOGGLE_SERIES: which frame
 *                      of the gobj
 *      }
 *
 *  Returns {$chart, $plot, plugin(), toggle(), set_open(),
 *  is_open(), bind()}.
 ************************************************************/
function yui_uplot_frame(opts)
{
    let o = opts || {};
    let title = is_string(o.title)? o.title : "";
    let unit = is_string(o.unit)? o.unit : "";

    let frame = {
        gobj:       o.gobj || null,
        name:       is_string(o.name)? o.name : "",
        persist_id: is_string(o.persist_id)? o.persist_id : "",
        open:       false,
        $chart:     null,
        $plot:      null,
        $toggle:    null,
        $count:     null,
        $chevron:   null,
    };

    let $title = null;
    if(title || unit) {
        $title = createElement2(['h4', {class: 'UPLOT_CHART_TITLE'}, []]);
        if(title) {
            /*  One line, cut with "…" on a narrow chart: the whole name is
             *  in its title  */
            $title.setAttribute("title", t(/* i18n: data */ title));
            $title.setAttribute("data-i18n-title", title);
            $title.appendChild(createElement2(
                ['span', {class: 'UPLOT_CHART_NAME', i18n: title}, text_node(t(/* i18n: data */ title))]
            ));
        }
        if(unit) {
            $title.appendChild(createElement2(
                ['span', {class: 'UPLOT_CHART_UNIT'}, text_node(`(${unit})`)]
            ));
        }
    }

    frame.$count = createElement2(['span', {class: 'UPLOT_SERIES_COUNT tag is-rounded'}, text_node("0")]);
    frame.$chevron = createElement2(['i', {class: 'yi-chevron-down', 'aria-hidden': 'true'}]);
    frame.$toggle = createElement2(
        ['button', {
            class: 'UPLOT_SERIES_TOGGLE button is-small',
            type: 'button',
            'aria-expanded': 'false',
            title: t("show or hide the series under the chart"),
            'data-i18n-title': "show or hide the series under the chart",
            'aria-label': t("show or hide the series under the chart"),
            'data-i18n-aria-label': "show or hide the series under the chart",
        }, [
            ['span', {class: 'UPLOT_SERIES_WORD', i18n: "series"}, t("series")],
            frame.$count,
            ['span', {class: 'icon is-small'}, [frame.$chevron]]
        ]]
    );
    frame.$toggle.addEventListener("click", function() {
        let gobj = frame.gobj;
        if(!gobj) {
            log_error(`yui_uplot_frame(): the button of the series of '${frame.name}' has no gobj`);
            return;
        }
        if(!gobj_is_destroying(gobj)) {
            gobj_send_event(gobj, "EV_TOGGLE_SERIES", {chart: frame.name}, gobj);
        }
    });

    frame.$plot = createElement2(['div', {class: 'UPLOT_CHART_PLOT'}, []]);
    let $head = createElement2(['div', {class: 'UPLOT_CHART_HEAD'}, []]);
    if($title) {
        $head.appendChild($title);
    }
    $head.appendChild(frame.$toggle);
    frame.$chart = createElement2(['div', {class: 'UPLOT_CHART'}, [$head, frame.$plot]]);

    /*----------------------------------------------*
     *  The legend open, or folded
     *----------------------------------------------*/
    frame.is_open = function() {
        return frame.open;
    };

    frame.set_open = function(open, remember) {
        frame.open = !!open;
        frame.$chart.classList.toggle("is-series-open", frame.open);
        frame.$toggle.setAttribute("aria-expanded", frame.open? "true" : "false");
        frame.$chevron.className = frame.open? "yi-chevron-up" : "yi-chevron-down";
        if(remember && frame.persist_id) {
            // An error is logged by it
            kw_set_local_storage_value(OPEN_STORE_PREFIX + frame.persist_id, frame.open);
        }
    };

    /*  The reader's choice: remembered  */
    frame.toggle = function() {
        frame.set_open(!frame.open, true);
    };

    /*  Who gets EV_TOGGLE_SERIES, and as which chart  */
    frame.bind = function(gobj, name) {
        frame.gobj = gobj || null;
        if(is_string(name)) {
            frame.name = name;
        }
    };

    /*----------------------------------------------*
     *  What uPlot is given
     *----------------------------------------------*/
    frame.set_count = function(n) {
        frame.$count.textContent = String(n);
    };

    /*  The box of the values beside the pointer (only while the legend
     *  is folded; none with {tooltip: false}) and the count of the
     *  series on the button  */
    frame.plugin = function(popts) {
        let tooltip = !(popts && popts.tooltip === false);
        let plugin = tooltip?
            yui_uplot_tooltip({shown: () => !frame.open}) : {hooks: {}};
        let count = function(u) {
            frame.set_count(Array.isArray(u.series)? Math.max(0, u.series.length - 1) : 0);
        };
        plugin.hooks.init = [count];
        plugin.hooks.addSeries = [count];
        plugin.hooks.delSeries = [count];
        return plugin;
    };

    let open = stored_open(frame.persist_id);
    frame.set_open(open === null? false : open, false);

    if(frame.gobj && !frame.name) {
        log_warning(`yui_uplot_frame(): a frame of ${gobj_short_name(frame.gobj)} with no name: ` +
                    `its EV_TOGGLE_SERIES does not say which chart`);
    }
    return frame;
}

export {
    yui_uplot_frame,
};

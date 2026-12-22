/***********************************************************************
 *          yui_uplot_tooltip.js
 *
 *      The values of the point under the cursor, in a box beside the
 *      pointer, over the chart. uPlot writes them only in its legend,
 *      under the chart, and a reader who follows a line with the mouse
 *      has to look away from the line to read it.
 *
 *      It is a uPlot PLUGIN. C_YUI_UPLOT adds it (attribute `tooltip`,
 *      default true), and a uPlot built by the app adds it to its own
 *      `plugins`:
 *
 *          import {yui_uplot_tooltip} from "@yuneta/gobj-ui/src/yui_uplot_tooltip.js";
 *
 *          new uPlot({..., plugins: [yui_uplot_tooltip()]}, data, $el);
 *
 *      What the box shows, for the index under the cursor:
 *
 *          - the X value, written by the X series' `value`, as the
 *            legend writes it (a time chart that has
 *            yui_uplot_fmt_date() reads "14 oct 2026, 15:05:09");
 *          - one line for each series that is shown (a series hidden
 *            from the legend is not in the box): its colour, its label
 *            and its value, written by the series' own `value`, as the
 *            legend writes it. A series that formats its values (a `%`,
 *            a unit) gives that `value` to uPlot, and the box and the
 *            legend read the same. No value is "–";
 *          - the line nearest to the pointer, in bold.
 *
 *      Charts that sync their cursors (uPlot's `cursor.sync`) show the
 *      box only in the chart under the pointer: in the others the cursor
 *      line moves and the legend reads, as before.
 *
 *      No box while a button of the mouse is pressed (7.34.5): a drag
 *      selects a span to zoom, and the box was over the selection, just
 *      where it grows. It shows again when the button is released.
 *
 *      The option `shown` is a function (u) -> boolean asked each time
 *      the box is drawn: false, no box. The frame of a chart
 *      (yui_uplot_frame.js) gives one that is false while the legend is
 *      open, so the values are in one place at a time:
 *
 *          yui_uplot_tooltip({shown: (u) => !legend_open})
 *
 *      Where it goes: beside the pointer, below and to the right of it,
 *      and on the other side when it does not fit. It never leaves the
 *      plot. When the lines do not fit in the height of the plot, the
 *      box shows the ones that fit, keeps the nearest one among them,
 *      and the last line says how many are left out ("+3"). The legend
 *      keeps all of them.
 *
 *      The box is a VIEW of uPlot's cursor, as the legend is: it is
 *      drawn in uPlot's `setCursor` hook and changes no state of any
 *      gobj, so the moves of the mouse do not go through an FSM.
 *      `pointer-events: none`: the mouse goes through it to the chart,
 *      and a click on the chart is still the chart's.
 *
 *      Its ink is the theme's (yui_uplot_tooltip_ink of
 *      yui_uplot_ink.js), read each time the box is drawn: the text
 *      clears 4.5:1 on both schemes. No transition.
 *
 *      The box is written and measured only when what it says changes:
 *      a move of the mouse over one point changes only its place.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {yui_uplot_tooltip_ink} from "./yui_uplot_ink.js";
import {yui_is_dark} from "./yui_theme.js";

/*  Pixels between the pointer and the box.  */
const GAP = 12;

/*  The text of no value.  */
const NO_VALUE = "–";

/*  The box of each chart, with what it shows (box_of). A plugin object
 *  can be given to more than one chart.  */
const __boxes__ = new WeakMap();

/************************************************************
 *  The colour of a series, as uPlot's legend takes it for
 *  its marker: the stroke of the line, or of its points when
 *  the line has no width, or its fill. A colour that is not
 *  a text (a gradient) gives "currentColor".
 ************************************************************/
function series_color(u, s, i)
{
    let pick = function(v) {
        return (typeof v === "function")? v(u, i) : v;
    };
    let color = null;
    if(s.width !== 0) {
        color = pick(s.stroke);
    } else if(s.points && s.points.width) {
        color = pick(s.points.stroke);
    }
    if(!color) {
        color = pick(s.fill);
    }
    if(typeof color !== "string" || !color) {
        color = (typeof s._stroke === "string" && s._stroke)? s._stroke : "currentColor";
    }
    return color;
}

/************************************************************
 *  The text of a value, written by the series' `value` (the
 *  writer of the legend).
 ************************************************************/
function value_text(u, s, i, raw, idx)
{
    let text = (typeof s.value === "function")? s.value(u, raw, i, idx) : raw;
    if(text === null || text === undefined || text === "") {
        return NO_VALUE;
    }
    return String(text);
}

/************************************************************
 *  The label of a series, as a text.
 ************************************************************/
function label_text(s)
{
    let label = s.label;
    if(label === null || label === undefined) {
        return "";
    }
    if(typeof label === "string") {
        return label;
    }
    if(typeof label === "object" && typeof label.textContent === "string") {
        return label.textContent;
    }
    return String(label);
}

/************************************************************
 *  What the box shows for the cursor of `u`, or null when
 *  the cursor is not on a point:
 *
 *      {
 *          head: "14 oct 2026, 15:05:09",
 *          rows: [{label, value, color, nearest}, ...]
 *      }
 *
 *  The rows are the shown series, in the order of the
 *  legend.
 ************************************************************/
function yui_uplot_tooltip_rows(u)
{
    let cursor = u.cursor || {};
    let idx = cursor.idx;
    if(idx === null || idx === undefined || !(cursor.left >= 0) || !(cursor.top >= 0)) {
        return null;
    }
    /*  Moved by another chart (cursor.sync): uPlot leaves no event. The
     *  box is the pointer's, and the pointer is over the other chart.  */
    if(cursor.event === null) {
        return null;
    }
    /*  A button pressed: a drag that selects a span to zoom  */
    if(cursor.event && cursor.event.buttons) {
        return null;
    }
    let data = u.data || [];
    let series = u.series || [];
    if(!Array.isArray(data[0]) || idx >= data[0].length) {
        return null;
    }

    let s0 = series[0] || {};
    let head = value_text(u, s0, 0, data[0][idx], idx);

    let rows = [];
    let nearest = -1;
    let nearest_dist = Infinity;
    for(let i = 1; i < series.length; i++) {
        let s = series[i];
        if(!s || s.show === false) {
            continue;
        }
        let di = idx;
        if(Array.isArray(cursor.idxs) && cursor.idxs[i] !== undefined) {
            di = cursor.idxs[i];
        }
        let column = data[i];
        let raw = (di === null || di === undefined || !Array.isArray(column))? null : column[di];
        if(raw === undefined) {
            raw = null;
        }
        rows.push({
            label: label_text(s),
            value: value_text(u, s, i, raw, di),
            color: series_color(u, s, i),
            nearest: false,
        });
        if(typeof raw === "number" && Number.isFinite(raw) && typeof u.valToPos === "function") {
            let dist = Math.abs(u.valToPos(raw, s.scale || "y") - cursor.top);
            if(dist < nearest_dist) {
                nearest_dist = dist;
                nearest = rows.length - 1;
            }
        }
    }
    if(nearest >= 0 && rows.length > 1) {
        rows[nearest].nearest = true;
    }
    return {head, rows};
}

/************************************************************
 *  Where the box goes: (x, y) is the pointer, (w, h) the
 *  box, (area_w, area_h) the plot. Below and to the right of
 *  the pointer, on the other side when it does not fit, and
 *  never out of the plot.
 ************************************************************/
function yui_uplot_tooltip_place(x, y, w, h, area_w, area_h, gap = GAP)
{
    let left = x + gap;
    if(left + w > area_w) {
        left = x - gap - w;
    }
    left = Math.max(0, Math.min(left, area_w - w));

    let top = y + gap;
    if(top + h > area_h) {
        top = y - gap - h;
    }
    top = Math.max(0, Math.min(top, area_h - h));

    return {left, top};
}

/************************************************************
 *  The rows that go in a box with room for `fits` lines of
 *  rows: all of them when they fit. When they do not, the
 *  last line is the "+N" of the ones left out, the first
 *  rows take the other lines, and the nearest row takes the
 *  last of them if it was not among them.
 *
 *      {rows: [...], more: N}
 ************************************************************/
function yui_uplot_tooltip_keep(rows, fits)
{
    if(!(fits < rows.length)) {
        return {rows: rows, more: 0};
    }
    let keep = Math.max(1, fits - 1);
    let kept = rows.slice(0, keep);
    let nearest = rows.findIndex((r) => r.nearest);
    if(nearest >= keep) {
        kept[keep - 1] = rows[nearest];
    }
    return {rows: kept, more: rows.length - kept.length};
}

/************************************************************
 *  The box of `u`, made the first time, with what it shows:
 *
 *      {
 *          box, $head, $more,
 *          rows: [{$row, $mark, $label, $value, ...}, ...]
 *          says    what the box says, and in what room: the same,
 *                  and only its place changes
 *          w, h    its size, measured when `says` changed
 *          fit     {of, fits}: the rows that fit, for the same rows
 *                  in the same room
 *      }
 *
 *  The cursor moves with each pixel of the mouse, and the box
 *  was made again and measured at each move.
 ************************************************************/
function box_of(u)
{
    let tip = __boxes__.get(u);
    if(tip) {
        return tip;
    }
    let box = document.createElement("div");
    box.className = "UPLOT_TOOLTIP yui-uplot-tooltip";
    box.setAttribute("aria-hidden", "true");
    let st = box.style;
    st.position = "absolute";
    st.zIndex = "10";
    st.pointerEvents = "none";
    st.display = "none";
    st.boxSizing = "border-box";
    st.padding = "4px 8px";
    st.borderRadius = "4px";
    st.fontSize = "12px";
    st.lineHeight = "1.4";
    st.whiteSpace = "nowrap";
    st.fontVariantNumeric = "tabular-nums";
    st.overflow = "hidden";
    st.transition = "none";

    let $head = document.createElement("div");
    $head.className = "UPLOT_TOOLTIP_HEAD";
    box.appendChild($head);

    let $more = document.createElement("div");
    $more.className = "UPLOT_TOOLTIP_MORE";

    u.over.appendChild(box);
    tip = {box: box, $head: $head, $more: $more, rows: [], says: "", w: 0, h: 0, fit: null};
    __boxes__.set(u, tip);
    return tip;
}

/************************************************************
 *  A line of the box, empty.
 ************************************************************/
function row_element()
{
    let $row = document.createElement("div");
    $row.className = "UPLOT_TOOLTIP_ROW";
    $row.style.display = "flex";
    $row.style.alignItems = "center";

    let $mark = document.createElement("span");
    $mark.className = "UPLOT_TOOLTIP_MARK";
    $mark.style.flex = "none";
    $mark.style.width = "10px";
    $mark.style.height = "10px";
    $mark.style.marginRight = "6px";
    $mark.style.borderRadius = "2px";

    let $label = document.createElement("span");
    $label.className = "UPLOT_TOOLTIP_LABEL";
    $label.style.flex = "1 1 auto";
    $label.style.minWidth = "0";
    $label.style.overflow = "hidden";
    $label.style.textOverflow = "ellipsis";

    let $value = document.createElement("span");
    $value.className = "UPLOT_TOOLTIP_VALUE";
    $value.style.flex = "none";
    $value.style.marginLeft = "12px";
    $value.style.textAlign = "right";

    $row.appendChild($mark);
    $row.appendChild($label);
    $row.appendChild($value);
    return {$row: $row, $mark: $mark, $label: $label, $value: $value,
            label: "", value: "", color: "", nearest: false};
}

/************************************************************
 *  Write a line: only what is not what it says already.
 ************************************************************/
function write_row(line, row)
{
    if(line.label !== row.label) {
        line.label = row.label;
        line.$label.textContent = row.label;
    }
    if(line.value !== row.value) {
        line.value = row.value;
        line.$value.textContent = row.value;
    }
    if(line.color !== row.color) {
        line.color = row.color;
        line.$mark.style.background = row.color;
    }
    if(line.nearest !== row.nearest) {
        line.nearest = row.nearest;
        line.$row.className = "UPLOT_TOOLTIP_ROW" + (row.nearest? " UPLOT_TOOLTIP_NEAREST" : "");
        line.$row.style.fontWeight = row.nearest? "600" : "";
    }
}

/************************************************************
 *  Write the box: its head, its rows, and the "+N" line. The
 *  lines it has are written over.
 ************************************************************/
function fill_box(tip, head, rows, more)
{
    tip.$head.textContent = head;

    while(tip.rows.length > rows.length) {
        tip.box.removeChild(tip.rows.pop().$row);
    }
    for(let i = 0; i < rows.length; i++) {
        if(i === tip.rows.length) {
            let line = row_element();
            tip.rows.push(line);
            tip.box.insertBefore(line.$row, tip.$more.parentNode? tip.$more : null);
        }
        write_row(tip.rows[i], rows[i]);
    }

    if(more > 0) {
        tip.$more.textContent = `+${more}`;
        if(!tip.$more.parentNode) {
            tip.box.appendChild(tip.$more);
        }
    } else if(tip.$more.parentNode) {
        tip.box.removeChild(tip.$more);
    }
}

/************************************************************
 *  The size of the plot, in CSS pixels. uPlot writes it in
 *  the style: reading it there makes the browser lay out
 *  nothing.
 ************************************************************/
function area_of(u)
{
    let over = u.over;
    let w = parseFloat(over.style.width) || over.clientWidth || 0;
    let h = parseFloat(over.style.height) || over.clientHeight || 0;
    return {w, h};
}

/************************************************************
 *  Write what the box says and measure it.
 ************************************************************/
function draw_box(tip, what, area)
{
    let ink = yui_uplot_tooltip_ink();
    let box = tip.box;
    let st = box.style;
    st.background = ink.background;
    st.color = ink.text;
    st.border = `1px solid ${ink.border}`;
    st.boxShadow = ink.shadow;
    st.maxWidth = area.w > 0? `${area.w}px` : "";
    tip.$head.style.color = ink.muted;
    tip.$more.style.color = ink.muted;

    let of = JSON.stringify([area.h, what.rows.map((r) => r.label)]);
    let fit = (tip.fit && tip.fit.of === of)? tip.fit : null;
    if(!fit) {
        /*  Too many lines for the height of the plot: the ones that fit,
         *  measured on the box drawn whole.  */
        fill_box(tip, what.head, what.rows, 0);
        fit = {of: of, fits: what.rows.length};
        let row_h = tip.rows[0].$row.offsetHeight || 0;
        if(row_h > 0 && area.h > 0 && box.offsetHeight > area.h) {
            let fixed = box.offsetHeight - row_h * what.rows.length;
            fit.fits = Math.max(1, Math.floor((area.h - fixed) / row_h));
        }
        tip.fit = fit;
    }
    let cut = yui_uplot_tooltip_keep(what.rows, fit.fits);
    fill_box(tip, what.head, cut.rows, cut.more);
    tip.w = box.offsetWidth;
    tip.h = box.offsetHeight;
}

/************************************************************
 *  uPlot's cursor moved, or the data under it changed.
 ************************************************************/
function update_box(u, shown)
{
    if(!u.over) {
        return;
    }
    let tip = box_of(u);
    let st = tip.box.style;
    let what = (shown && !shown(u))? null : yui_uplot_tooltip_rows(u);
    if(!what || !what.rows.length) {
        st.display = "none";
        return;
    }

    let area = area_of(u);
    st.display = "block";
    let says = JSON.stringify([what.head, what.rows, area.w, area.h, yui_is_dark()]);
    if(tip.says !== says) {
        draw_box(tip, what, area);
        tip.says = says;
    }

    let at = yui_uplot_tooltip_place(
        u.cursor.left, u.cursor.top,
        tip.w, tip.h,
        area.w, area.h
    );
    st.left = `${at.left}px`;
    st.top = `${at.top}px`;
}

/************************************************************
 *  The plugin.
 *
 *      opts: {
 *          shown   optional, (u) -> boolean: false, no box
 *      }
 ************************************************************/
function yui_uplot_tooltip(opts)
{
    let shown = (opts && typeof opts.shown === "function")? opts.shown : null;
    return {
        hooks: {
            setCursor: [
                function(u) {
                    update_box(u, shown);
                }
            ],
            destroy: [
                function(u) {
                    let tip = __boxes__.get(u);
                    if(tip) {
                        tip.box.remove();
                        __boxes__.delete(u);
                    }
                }
            ],
        }
    };
}

export {
    yui_uplot_tooltip,
    yui_uplot_tooltip_rows,
    yui_uplot_tooltip_place,
    yui_uplot_tooltip_keep,
};

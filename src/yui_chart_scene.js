/***********************************************************************
 *          yui_chart_scene.js
 *
 *      The scene of a chart, and what paints it.
 *
 *      A kind of chart (yui_chart_kinds.js) does not draw: it answers a
 *      SCENE, a flat list of marks in the pixels of its box. Two
 *      painters draw a scene, and the chart picks one by the size of
 *      the scene (yui_scene_count()):
 *
 *          yui_scene_paint_svg()       few marks: sharp at any zoom,
 *                                      and the page can be printed
 *          yui_scene_paint_canvas()    many marks: one bitmap, no DOM
 *                                      node per mark
 *
 *      So a kind is a pure function of its data, tested with no DOM,
 *      and every kind gets both painters, the hit test and the focus
 *      for free.
 *
 *      The marks:
 *
 *          {t: "rect",   x, y, w, h, rx, fill, stroke, sw, o}
 *          {t: "line",   x1, y1, x2, y2, stroke, sw, dash, o}
 *          {t: "path",   pts, n, closed, fill, stroke, sw, o}
 *                        pts: x0, y0, x1, y1... (an array or a
 *                        Float32Array); n: how many points, when
 *                        it is not the whole of pts
 *          {t: "circle", cx, cy, r, fill, stroke, sw, o}
 *          {t: "arc",    cx, cy, r, a0, a1, stroke, sw, o}
 *                        a stroked arc, radians, clockwise from
 *                        the right as a canvas counts them
 *          {t: "text",   x, y, s, size, fill, anchor, weight, rot}
 *                        y is the baseline; anchor: "start",
 *                        "middle", "end"
 *
 *      And the marks that are MANY in one, which is where the speed
 *      comes from: nothing is allocated per item, and past RASTER_OVER
 *      items a canvas does not draw them one by one: their pixels are
 *      written in a buffer that is put on the canvas once.
 *
 *          {t: "rects",  n, g, fi, fills, rx, o}
 *                        g: Float32Array x, y, w, h per item;
 *                        fi: the index in `fills` of each item
 *          {t: "dots",   n, g, r, fi, fills, o}
 *                        g: Float32Array cx, cy per item
 *          {t: "xhit",   x0, y0, x1, y1, n, xv, xmin, xmax}
 *                        nothing painted: the nearest of n sorted
 *                        x values under the pointer
 *
 *      A mark the reader can point at carries `d`: its datum, plain
 *      json ({label, text, rows, ...}; see yui_chart_kinds.js). In a
 *      mark of many it is a function of the index, called only for the
 *      item under the pointer.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/

const SVG_NS = "http://www.w3.org/2000/svg";
const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const TWO_PI = Math.PI * 2;

/*  A mark of this many items is not drawn item by item: its pixels are
 *  written in a buffer, and the buffer is put on the canvas once. A
 *  path of a hundred thousand rectangles took 100ms to fill; their
 *  pixels take 2.  */
const RASTER_OVER = 5000;

/*  The canvas the buffer goes through, and the colours already read  */
let $raster = null;
const raster_colors = new Map();

/************************************************************
 *  How many things a scene paints: a mark of many counts
 *  its items.
 ************************************************************/
function yui_scene_count(marks)
{
    let count = 0;
    for(let i = 0; i < marks.length; i++) {
        let m = marks[i];
        if(m.t === "rects" || m.t === "dots") {
            count += m.n;
        } else if(m.t === "path") {
            count += 1 + (path_len(m) >> 6);
        } else if(m.t !== "xhit") {
            count++;
        }
    }
    return count;
}

/************************************************************
 *  The points of a path mark.
 ************************************************************/
function path_len(m)
{
    return (m.n !== undefined)? m.n : (m.pts.length >> 1);
}




                    /***************************
                     *      SVG
                     ***************************/




/************************************************************
 *  A number as an svg attribute: two decimals are below
 *  what a screen shows, and the markup is a third shorter.
 ************************************************************/
function num(v)
{
    return Math.round(v * 100) / 100;
}

function svg_el(tag, attrs)
{
    let $el = document.createElementNS(SVG_NS, tag);
    for(let k in attrs) {
        let v = attrs[k];
        if(v !== undefined && v !== null) {
            $el.setAttribute(k, v);
        }
    }
    return $el;
}

function svg_paint_attrs(m, attrs)
{
    attrs.fill = m.fill || "none";
    if(m.stroke) {
        attrs.stroke = m.stroke;
        attrs["stroke-width"] = m.sw || 1;
        if(m.dash) {
            attrs["stroke-dasharray"] = m.dash.join(" ");
        }
    }
    if(m.o !== undefined && m.o !== 1) {
        attrs.opacity = m.o;
    }
    return attrs;
}

function svg_arc_d(m)
{
    let x0 = m.cx + m.r * Math.cos(m.a0);
    let y0 = m.cy + m.r * Math.sin(m.a0);
    let x1 = m.cx + m.r * Math.cos(m.a1);
    let y1 = m.cy + m.r * Math.sin(m.a1);
    let large = (m.a1 - m.a0) > Math.PI? 1 : 0;
    return `M${num(x0)},${num(y0)} A${num(m.r)},${num(m.r)} 0 ${large} 1 ${num(x1)},${num(y1)}`;
}

function svg_mark(m, $parent)
{
    switch(m.t) {
        case "rect":
            $parent.appendChild(svg_el("rect", svg_paint_attrs(m, {
                x: num(m.x), y: num(m.y),
                width: num(Math.max(0, m.w)), height: num(Math.max(0, m.h)),
                rx: m.rx || undefined,
            })));
            break;

        case "line":
            $parent.appendChild(svg_el("line", svg_paint_attrs(m, {
                x1: num(m.x1), y1: num(m.y1), x2: num(m.x2), y2: num(m.y2),
                "stroke-linecap": m.cap || undefined,
            })));
            break;

        case "path": {
            let n = path_len(m);
            let pts = m.pts;
            let parts = new Array(n);
            for(let i = 0; i < n; i++) {
                parts[i] = num(pts[2 * i]) + "," + num(pts[2 * i + 1]);
            }
            let attrs = svg_paint_attrs(m, {points: parts.join(" ")});
            attrs["stroke-linejoin"] = "round";
            $parent.appendChild(svg_el(m.closed? "polygon" : "polyline", attrs));
            break;
        }

        case "circle":
            $parent.appendChild(svg_el("circle", svg_paint_attrs(m, {
                cx: num(m.cx), cy: num(m.cy), r: num(m.r),
            })));
            break;

        case "arc":
            if(m.a1 - m.a0 >= TWO_PI - 1e-6) {
                $parent.appendChild(svg_el("circle", svg_paint_attrs(
                    {stroke: m.stroke, sw: m.sw, o: m.o},
                    {cx: num(m.cx), cy: num(m.cy), r: num(m.r)}
                )));
            } else if(m.a1 > m.a0) {
                $parent.appendChild(svg_el("path", svg_paint_attrs(
                    {stroke: m.stroke, sw: m.sw, o: m.o},
                    {d: svg_arc_d(m), "stroke-linecap": m.cap || undefined}
                )));
            }
            break;

        case "text": {
            let attrs = {
                x: num(m.x), y: num(m.y),
                fill: m.fill,
                "font-size": m.size,
                "font-weight": m.weight || undefined,
                "text-anchor": (m.anchor && m.anchor !== "start")? m.anchor : undefined,
            };
            if(m.rot) {
                attrs.transform = `rotate(${m.rot} ${num(m.x)} ${num(m.y)})`;
            }
            let $text = svg_el("text", attrs);
            $text.textContent = m.s;
            $parent.appendChild($text);
            break;
        }

        case "rects": {
            /*  One group per colour: the fill is written once  */
            let groups = m.fills.map((fill) => svg_el("g", {fill: fill, opacity: m.o}));
            for(let i = 0; i < m.n; i++) {
                groups[m.fi[i]].appendChild(svg_el("rect", {
                    x: num(m.g[4 * i]), y: num(m.g[4 * i + 1]),
                    width: num(m.g[4 * i + 2]), height: num(m.g[4 * i + 3]),
                    rx: m.rx || undefined,
                }));
            }
            groups.forEach(($g) => {
                if($g.firstChild) {
                    $parent.appendChild($g);
                }
            });
            break;
        }

        case "dots": {
            let groups = m.fills.map((fill) => svg_el("g", {fill: fill, opacity: m.o}));
            for(let i = 0; i < m.n; i++) {
                groups[m.fi[i]].appendChild(svg_el("circle", {
                    cx: num(m.g[2 * i]), cy: num(m.g[2 * i + 1]), r: m.r,
                }));
            }
            groups.forEach(($g) => {
                if($g.firstChild) {
                    $parent.appendChild($g);
                }
            });
            break;
        }

        default:
            break;
    }
}

/************************************************************
 *  Paint a scene in an <svg>: what it held goes.
 ************************************************************/
function yui_scene_paint_svg($svg, marks, w, h)
{
    $svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    $svg.setAttribute("width", w);
    $svg.setAttribute("height", h);
    let $g = svg_el("g", {"font-family": FONT});
    for(let i = 0; i < marks.length; i++) {
        svg_mark(marks[i], $g);
    }
    $svg.textContent = "";
    $svg.appendChild($g);
}




                    /***************************
                     *      Canvas
                     ***************************/




function canvas_round_rect(ctx, x, y, w, h, rx)
{
    if(rx && typeof ctx.roundRect === "function") {
        ctx.roundRect(x, y, w, h, Math.min(rx, w / 2, h / 2));
    } else {
        ctx.rect(x, y, w, h);
    }
}

function canvas_stroke(ctx, m)
{
    ctx.strokeStyle = m.stroke;
    ctx.lineWidth = m.sw || 1;
    if(m.dash) {
        ctx.setLineDash(m.dash);
    }
    ctx.stroke();
    if(m.dash) {
        ctx.setLineDash([]);
    }
}

function canvas_mark(ctx, m)
{
    let alpha = (m.o !== undefined)? m.o : 1;
    if(ctx.globalAlpha !== alpha) {
        ctx.globalAlpha = alpha;
    }

    switch(m.t) {
        case "rect":
            if(m.w <= 0 || m.h <= 0) {
                break;
            }
            if(m.fill && !m.rx && !m.stroke) {
                ctx.fillStyle = m.fill;
                ctx.fillRect(m.x, m.y, m.w, m.h);
                break;
            }
            ctx.beginPath();
            canvas_round_rect(ctx, m.x, m.y, m.w, m.h, m.rx);
            if(m.fill) {
                ctx.fillStyle = m.fill;
                ctx.fill();
            }
            if(m.stroke) {
                canvas_stroke(ctx, m);
            }
            break;

        case "line":
            ctx.beginPath();
            ctx.moveTo(m.x1, m.y1);
            ctx.lineTo(m.x2, m.y2);
            ctx.lineCap = m.cap || "butt";
            canvas_stroke(ctx, m);
            break;

        case "path": {
            let n = path_len(m);
            if(n < 2) {
                break;
            }
            let pts = m.pts;
            ctx.beginPath();
            ctx.moveTo(pts[0], pts[1]);
            for(let i = 1; i < n; i++) {
                ctx.lineTo(pts[2 * i], pts[2 * i + 1]);
            }
            if(m.closed) {
                ctx.closePath();
            }
            if(m.fill) {
                ctx.fillStyle = m.fill;
                ctx.fill();
            }
            if(m.stroke) {
                ctx.lineJoin = "round";
                canvas_stroke(ctx, m);
            }
            break;
        }

        case "circle":
            ctx.beginPath();
            ctx.arc(m.cx, m.cy, m.r, 0, TWO_PI);
            if(m.fill) {
                ctx.fillStyle = m.fill;
                ctx.fill();
            }
            if(m.stroke) {
                canvas_stroke(ctx, m);
            }
            break;

        case "arc":
            if(m.a1 > m.a0) {
                ctx.beginPath();
                ctx.arc(m.cx, m.cy, m.r, m.a0, m.a1);
                ctx.lineCap = m.cap || "butt";
                canvas_stroke(ctx, m);
            }
            break;

        case "text":
            ctx.fillStyle = m.fill;
            ctx.font = `${m.weight || 400} ${m.size}px ${FONT}`;
            ctx.textAlign = (m.anchor === "middle")? "center" : (m.anchor === "end"? "right" : "left");
            ctx.textBaseline = "alphabetic";
            if(m.rot) {
                ctx.save();
                ctx.translate(m.x, m.y);
                ctx.rotate(m.rot * Math.PI / 180);
                ctx.fillText(m.s, 0, 0);
                ctx.restore();
            } else {
                ctx.fillText(m.s, m.x, m.y);
            }
            break;

        case "rects": {
            if(m.n >= RASTER_OVER && raster_many(ctx, m, 4)) {
                break;
            }
            let g = m.g;
            let fi = m.fi;
            for(let f = 0; f < m.fills.length; f++) {
                ctx.fillStyle = m.fills[f];
                if(m.rx) {
                    let any = false;
                    ctx.beginPath();
                    for(let i = 0; i < m.n; i++) {
                        if(fi[i] === f) {
                            canvas_round_rect(ctx, g[4 * i], g[4 * i + 1], g[4 * i + 2], g[4 * i + 3], m.rx);
                            any = true;
                        }
                    }
                    if(any) {
                        ctx.fill();
                    }
                } else {
                    for(let i = 0; i < m.n; i++) {
                        if(fi[i] === f) {
                            ctx.fillRect(g[4 * i], g[4 * i + 1], g[4 * i + 2], g[4 * i + 3]);
                        }
                    }
                }
            }
            break;
        }

        case "dots": {
            if(m.n >= RASTER_OVER && raster_many(ctx, m, 2)) {
                break;
            }
            let g = m.g;
            let fi = m.fi;
            let r = m.r;
            for(let f = 0; f < m.fills.length; f++) {
                let any = false;
                ctx.beginPath();
                for(let i = 0; i < m.n; i++) {
                    if(fi[i] === f) {
                        ctx.moveTo(g[2 * i] + r, g[2 * i + 1]);
                        ctx.arc(g[2 * i], g[2 * i + 1], r, 0, TWO_PI);
                        any = true;
                    }
                }
                if(any) {
                    ctx.fillStyle = m.fills[f];
                    ctx.fill();
                }
            }
            break;
        }

        default:
            break;
    }
}

/************************************************************
 *  A css colour as the 32 bits of a pixel of an ImageData
 *  (little endian: a, b, g, r), read through the canvas so
 *  every form of colour is taken. Kept: a chart has a few.
 ************************************************************/
function pixel_of(octx, color)
{
    let pixel = raster_colors.get(color);
    if(pixel !== undefined) {
        return pixel;
    }
    octx.clearRect(0, 0, 1, 1);
    octx.fillStyle = color;
    octx.fillRect(0, 0, 1, 1);
    let px = octx.getImageData(0, 0, 1, 1).data;
    pixel = ((px[3] << 24) | (px[2] << 16) | (px[1] << 8) | px[0]) >>> 0;
    if(raster_colors.size > 512) {
        raster_colors.clear();
    }
    raster_colors.set(color, pixel);
    return pixel;
}

/************************************************************
 *  The items of a mark of many as pixels: each one fills its
 *  box of device pixels in a buffer (at least one pixel, so
 *  a cell thinner than a pixel is still seen), and the buffer
 *  goes to the canvas in one draw, over what is there, with
 *  the opacity of the mark.
 *
 *      stride  4: x, y, w, h (rects); 2: cx, cy (dots, a
 *              square of side 2r)
 *
 *  Answers false where there is no buffer to write (no
 *  ImageData): the caller draws them one by one.
 ************************************************************/
function raster_many(ctx, m, stride)
{
    let canvas = ctx.canvas;
    if(!canvas || typeof ctx.getTransform !== "function" || typeof document === "undefined") {
        return false;
    }
    let W = canvas.width;
    let H = canvas.height;
    if(!$raster) {
        $raster = document.createElement("canvas");
    }
    if($raster.width !== W || $raster.height !== H) {
        $raster.width = W;
        $raster.height = H;
    }
    let octx = $raster.getContext("2d", {willReadFrequently: true});
    if(!octx || typeof octx.createImageData !== "function") {
        return false;
    }
    let ratio = ctx.getTransform().a;
    let pixels = m.fills.map((fill) => pixel_of(octx, fill));
    let img = octx.createImageData(W, H);
    let buf = new Uint32Array(img.data.buffer);
    let g = m.g;
    let fi = m.fi;
    let side = (stride === 2)? Math.max(1, Math.round(2 * m.r * ratio)) : 0;
    let half = (stride === 2)? m.r * ratio : 0;

    for(let i = 0; i < m.n; i++) {
        let x0;
        let y0;
        let x1;
        let y1;
        if(stride === 4) {
            /*  A start rounds down past the quarter and an end rounds
             *  up past it: two cells that touch never leave a line of
             *  pixels between them, whatever a float32 did to the edge
             *  they share  */
            x0 = Math.floor(g[4 * i] * ratio + 0.25);
            y0 = Math.floor(g[4 * i + 1] * ratio + 0.25);
            x1 = Math.max(x0 + 1, Math.ceil((g[4 * i] + g[4 * i + 2]) * ratio - 0.25));
            y1 = Math.max(y0 + 1, Math.ceil((g[4 * i + 1] + g[4 * i + 3]) * ratio - 0.25));
        } else {
            x0 = Math.round(g[2 * i] * ratio - half);
            y0 = Math.round(g[2 * i + 1] * ratio - half);
            x1 = x0 + side;
            y1 = y0 + side;
        }
        if(x0 < 0) {
            x0 = 0;
        }
        if(y0 < 0) {
            y0 = 0;
        }
        if(x1 > W) {
            x1 = W;
        }
        if(y1 > H) {
            y1 = H;
        }
        let pixel = pixels[fi[i]];
        for(let y = y0; y < y1; y++) {
            let row = y * W;
            for(let x = x0; x < x1; x++) {
                buf[row + x] = pixel;
            }
        }
    }
    octx.putImageData(img, 0, 0);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage($raster, 0, 0);
    ctx.restore();
    return true;
}

/************************************************************
 *  Paint a scene in a <canvas>, sharp on a dense screen.
 ************************************************************/
function yui_scene_paint_canvas($canvas, marks, w, h, dpr)
{
    /*  A document with no canvas (a test): the caller paints SVG  */
    if(typeof $canvas.getContext !== "function") {
        return false;
    }
    let ratio = (dpr > 0)? dpr : 1;
    let pw = Math.max(1, Math.round(w * ratio));
    let ph = Math.max(1, Math.round(h * ratio));
    /*  Writing the size of a canvas clears it AND allocates its
     *  bitmap again: only when the size is another  */
    if($canvas.width !== pw || $canvas.height !== ph) {
        $canvas.width = pw;
        $canvas.height = ph;
    }
    let ctx = $canvas.getContext("2d");
    if(!ctx) {
        return false;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, pw, ph);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    for(let i = 0; i < marks.length; i++) {
        canvas_mark(ctx, marks[i]);
    }
    ctx.globalAlpha = 1;
    return true;
}




                    /***************************
                     *      Hit test
                     ***************************/




function point_in_polygon(pts, n, x, y)
{
    let inside = false;
    for(let i = 0, j = n - 1; i < n; j = i++) {
        let xi = pts[2 * i];
        let yi = pts[2 * i + 1];
        let xj = pts[2 * j];
        let yj = pts[2 * j + 1];
        if(((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) {
            inside = !inside;
        }
    }
    return inside;
}

/************************************************************
 *  The index of the value of a sorted column nearest to v.
 ************************************************************/
function nearest_sorted(xv, n, v)
{
    let lo = 0;
    let hi = n - 1;
    while(hi - lo > 1) {
        let mid = (lo + hi) >> 1;
        if(xv[mid] < v) {
            lo = mid;
        } else {
            hi = mid;
        }
    }
    return (Math.abs(xv[hi] - v) < Math.abs(v - xv[lo]))? hi : lo;
}

/************************************************************
 *  The mark under a point, the last painted first. Answers
 *  {mark, index, d, focus} or null; `focus` is the scene that
 *  shows which one it is.
 ************************************************************/
function yui_scene_hit(marks, x, y, ink)
{
    for(let k = marks.length - 1; k >= 0; k--) {
        let m = marks[k];
        if(m.d === undefined) {
            continue;
        }
        switch(m.t) {
            case "rect":
                if(x >= m.x && x <= m.x + m.w && y >= m.y && y <= m.y + m.h) {
                    return {mark: m, index: -1, d: m.d, focus: [{
                        t: "rect", x: m.x, y: m.y, w: m.w, h: m.h, rx: m.rx,
                        stroke: ink.text, sw: 1.5,
                    }]};
                }
                break;

            case "circle": {
                let reach = m.r + 3;
                let dx = x - m.cx;
                let dy = y - m.cy;
                if(dx * dx + dy * dy <= reach * reach) {
                    return {mark: m, index: -1, d: m.d, focus: [{
                        t: "circle", cx: m.cx, cy: m.cy, r: m.r + 2,
                        stroke: ink.text, sw: 1.5,
                    }]};
                }
                break;
            }

            case "arc": {
                let dx = x - m.cx;
                let dy = y - m.cy;
                let dist = Math.sqrt(dx * dx + dy * dy);
                let half = (m.sw || 1) / 2;
                if(dist < m.r - half || dist > m.r + half) {
                    break;
                }
                let a = Math.atan2(dy, dx);
                while(a < m.a0) {
                    a += TWO_PI;
                }
                if(a <= m.a1) {
                    return {mark: m, index: -1, d: m.d, focus: [{
                        t: "arc", cx: m.cx, cy: m.cy, r: m.r + half + 2, a0: m.a0, a1: m.a1,
                        stroke: ink.text, sw: 1.5,
                    }]};
                }
                break;
            }

            case "path":
                if(m.closed && point_in_polygon(m.pts, path_len(m), x, y)) {
                    return {mark: m, index: -1, d: m.d, focus: [{
                        t: "path", pts: m.pts, n: m.n, closed: true,
                        stroke: ink.text, sw: 1.5,
                    }]};
                }
                break;

            case "rects": {
                let g = m.g;
                for(let i = m.n - 1; i >= 0; i--) {
                    let rx = g[4 * i];
                    let ry = g[4 * i + 1];
                    if(x >= rx && y >= ry && x <= rx + g[4 * i + 2] && y <= ry + g[4 * i + 3]) {
                        return {mark: m, index: i, d: m.d(i), focus: [{
                            t: "rect", x: rx, y: ry, w: g[4 * i + 2], h: g[4 * i + 3],
                            stroke: ink.text, sw: 1.5,
                        }]};
                    }
                }
                break;
            }

            case "dots": {
                let g = m.g;
                let reach = (m.r + 3) * (m.r + 3);
                let best = -1;
                let best_d2 = reach;
                for(let i = 0; i < m.n; i++) {
                    let dx = x - g[2 * i];
                    let dy = y - g[2 * i + 1];
                    let d2 = dx * dx + dy * dy;
                    if(d2 <= best_d2) {
                        best_d2 = d2;
                        best = i;
                    }
                }
                if(best >= 0) {
                    return {mark: m, index: best, d: m.d(best), focus: [{
                        t: "circle", cx: g[2 * best], cy: g[2 * best + 1], r: m.r + 2,
                        stroke: ink.text, sw: 1.5,
                    }]};
                }
                break;
            }

            case "xhit": {
                if(x < m.x0 || x > m.x1 || y < m.y0 || y > m.y1 || m.n < 1) {
                    break;
                }
                let span = m.xmax - m.xmin;
                let width = m.x1 - m.x0;
                let i = 0;
                let cx = (m.x0 + m.x1) / 2;
                if(span > 0 && width > 0) {
                    i = nearest_sorted(m.xv, m.n, m.xmin + (x - m.x0) / width * span);
                    cx = m.x0 + (m.xv[i] - m.xmin) / span * width;
                }
                let focus = [{
                    t: "line", x1: cx, y1: m.y0, x2: cx, y2: m.y1,
                    stroke: ink.muted, sw: 1,
                }];
                let dots = m.dots? m.dots(i) : [];
                for(let j = 0; j < dots.length; j++) {
                    focus.push({
                        t: "circle", cx: cx, cy: dots[j][0], r: 3.5,
                        fill: dots[j][1], stroke: ink.surface, sw: 1.5,
                    });
                }
                return {mark: m, index: i, d: m.d(i), focus: focus};
            }

            default:
                break;
        }
    }
    return null;
}

export {
    yui_scene_count,
    yui_scene_paint_svg,
    yui_scene_paint_canvas,
    yui_scene_hit,
};

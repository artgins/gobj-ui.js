# Changelog

`@yuneta/gobj-ui` — Yuneta UI library (v2 declarative shell on the GObject-JS
runtime). This file tracks the **v2 line** (`main`); the frozen v1 GClass GUI
stack is maintenance-only and versioned separately (`1.x`, npm dist-tag
`legacy`).

## 7.48.0 (2027-01-02)

It needs gobj-js 7.45.1. The number is the one of the SDK: there is no 7.46 and no 7.47.

- **An app can hide an entry of its account menu, and show it again.** The new function
  `yui_shell_set_dropdown_entry_shown()` does it for any dropdown of the toolbar. The site map
  does not have the hidden entry. Before, an app wrote in the config that the shell reads.

  ```js
  yui_shell_set_dropdown_entry_shown(shell, "user", "developer", false);
  ```

- **`stop_dev()`: the developer window can be a choice of the reader.** It closes the window, turns
  off every trace that the window can turn on, gives the console back and clears the log. An app
  that hides its entry "Developer" calls it. Without it, a trace of a visit before stays on.
- **`close_dev_window()`: a window that the account menu closes stays closed.** The apps destroyed the
  window, and the next reload opened it again. Only its close button kept the change.

Tests: `shell_dropdown_entry_shown.wiring.test.js`, `yui_dev_stop.test.js`. See
[the README](README.md#the-developer-window-as-a-choice-of-the-reader--stop_dev).

## 7.45.3 (2027-01-02)

It needs gobj-js 7.45.1.

- **`clear_developer_log()` forgets also the lines that gobj-js keeps.** An app that prepares the
  developer window only when it opens it gets then the last 600 lines of gobj-js. With a
  trace of the events on, the lines of the user before were there, after a
  `clear_developer_log()` too.

## 7.45.2 (2027-01-02)

- **`clear_developer_log()`: an app with private data forgets what its developer window
  kept.** With a trace on, the window and the console of the browser have the last messages with
  their content, and they stayed after a logout: the next user of the same page could read
  them. An app calls this function when the session ends. Test: `yui_dev_clear_log.test.js`.

  ```js
  import {clear_developer_log} from "@yuneta/gobj-ui/src/yui_dev.js";
  ```

## 7.45.1 (2026-12-31)

- **A view that goes away stops everything that it left open.** `C_YUI_SHELL` stopped
  the view and then destroyed it, and `C_YUI_NODE` did the same with the content of
  a node. A window that the view opened (`yui_window_open()`) was still running, and the
  log said `Destroying a RUNNING gobj`. A logout with a window open was enough. Now the
  two stop the whole tree of the view first (`gobj_stop_tree()`). This applies when the
  shell stops, when the user leaves a `lazy_destroy` view, when
  `yui_shell_set_submenu()` takes out a route, and when a node of a `C_YUI_NODE` tree
  gets another content or is removed.

## 7.45.0 (2026-12-31)

It needs gobj-js 7.45.0. An app that mounts the schema editor needs two new
keys in its locales: `history topic` and `history with secondary keys`.

- **The schema editor writes the mark of a history.** A topic with `history: true`
  lets its old files go (`keep_periods` of `C_TRANGER`, SDK 7.45.0). The form of a
  topic has the mark, and the list shows it. The C literal and the graph of the
  schema carry it. The validation refuses it on a topic with secondary keys.
- **Escape closes every registered overlay.** `yui_shell_register_overlay()` takes
  the Escape key too, and not only Back. Before, Escape was another stack, and an
  overlay that did not push a handler there stayed open, with nothing said. An
  overlay that pushes its own handler after the call keeps it. One that hears the
  key itself, or that pushes its handler before the call, says `{escape: false}`:
  if it does not, the one of the shell is on top of its own. With `use_hash` off, the call now returns an
  overlay, so that Escape closes it. Test: `shell_overlay_escape.wiring.test.js`.
- **A view knows when it leaves the screen.** `EV_VIEW_HIDDEN` goes to a view that
  the shell or a `C_YUI_NODE` hides, if the view declares it. And
  `yui_shell_view_is_shown(gobj)` says at any moment if a view is on the screen, so
  that a hidden view that gets its data does not draw. Test:
  `shell_view_shown.wiring.test.js`.

  ```js
  if(yui_shell_view_is_shown(gobj)) {
      draw(gobj);         // hidden: EV_VIEW_SHOWN draws it
  }
  ```
- **A table keeps the focus of the keyboard.** `yui_table_set_data()` draws the
  rows again, and the focus in a row, or in a button of a cell, went to the page.
  Now the same control of the same row takes it back, also when the table takes a
  new size. Test: `yui_table.wiring.test.js`.
- **The title of a dialog is whole on a phone.** A long title of
  `yui_shell_show_modal()` ended in an ellipsis. Now it takes the lines that it
  needs, as the title of a window does.
- **A counted word changes language in place.** "3 instances" of the gclass window,
  and the two lines of the question that deletes a record, carry their number in
  `data-i18n-count`, which gobj-js reads.
- **The developer window has the traces of the app.** Each gclass that declares
  trace levels of its own (`s_user_trace_level`) has a row with a button for each
  level. The button uses the yuno's `set-gclass-trace`, so the level stays after a
  reload. An app that drew these buttons in a view of its own can delete them.
  Test: `yui_dev_gclass_traces.test.js`.
- **`validate-locales` follows the functions of an app that take a key.** The app
  names them in its `package.json`, with the positions where a key goes. A call
  is then held to the rule of the functions of the library, and a wrong name or a
  wrong position fails.
  The script exports `app_key_functions()`, for a test of an app that asks the same
  reader.

  ```json
  "validate-locales": {
      "key_functions": {"src/named.js": {"named": ["0"], "named_for": ["1"]}}
  }
  ```
- The README says which browsers show everything as designed.
- **A `back` for the page that is on the screen is said in the log.** The `back`
  of `yui_shell_navigate()` lives in the entry of the browser history that the
  navigation makes. A navigation to the page that is on the screen makes no
  entry, and the shell ignored its `back` with no message. Now it logs an ERROR,
  as it does for a `replace`. A second click on the same control logs nothing,
  because the entry holds that `back` already.

  ```js
  // the reader is in "/store/settings" already: the "←" still goes up
  yui_shell_navigate(shell, "/store/settings", {
      back: {route: "/store/map/north", text: "North store"}
  });
  ```

## 7.44.0 (2026-12-29)

The title of a window on a phone. The library needs nothing new of gobj-js, and
the locales of an app need no new key.

- **The title of a `C_YUI_WINDOW` is whole on a phone.** The title was one line
  that scrolled sideways, and the end of a long name was off the screen. Now a
  window that fills the screen (`is-mobile-sheet`) shows its `title_prefix` in
  as many lines as it needs, and its `title` below it, smaller. A short title
  keeps the height of the header. A window with its own `header` does not
  change, and neither does a window on a larger screen.

  ```js
  yui_window_open(gobj, $box, {
      title_prefix: `${realm} → ${node}`,   // the first lines
      title:        "update yunos"          // the line below
  });
  ```

## 7.42.3 (2026-12-27)

A number in the title and in the buttons of a confirmation, and a correction of
the tables. The library needs nothing new of gobj-js, and the locales of an app
need no new key.

- **A confirmation can say "Update 273" in its title and in its button.** Each
  key of `yui_shell_confirm_*()` takes its parameters in an option with its name
  and `_params`: `title_params`, `message_params`, `yes_label_params`,
  `confirm_label_params` and the others. The keys stay where they are, and a
  confirmation with no parameters does not change.

  ```js
  yui_shell_confirm_yesno(shell, "the nodes restart", {
      t:         t,
      title:     "update nodes",  title_params: {count: 273},
      yes_label: "update n",      yes_label_params: {count: 273}
  });
  ```

- **A table destroyed before it is built is not built after.** Tabulator builds a
  table on the next turn, and its `destroy()` does not cancel that. When the
  reader changed view very fast, the old table was drawn again in its place. The
  console then showed *"yui_table_set_data(): not a table of yui_table_create(),
  or a destroyed one"*, or *"no table to filter"* in the table of a treedb topic.
  This corrects the tables of `yui_table_create()`, of
  `C_YUI_TREEDB_TOPIC_WITH_FORM` and of `C_YUI_FORM`.

## 7.42.2 (2026-12-27)

A correction of the tables. The library needs nothing new of gobj-js, and the
locales of an app need no new key.

- **A long text in a table of `yui_table_create()` shows its ellipsis.** The
  text stopped at the border of the cell, with no mark that there was more. The
  table set `vertAlign: "middle"` in every column. Tabulator then makes each
  cell a flex box, where `text-overflow` has no effect. The style of the library
  now centers the cells, in a table with the class `yui-table`. The height of
  the rows does not change.
- A tag with only a text, and wider than its cell, shows its ellipsis too.
- For an app: a formatter that returns a `display: flex` box now fills the cell.
  In a column with `hozAlign: "right"` or `"center"`, give the box its own
  `justify-content`.
- The treedb table: the name of an unknown icon, and the error of a drawing that
  is not valid, show their ellipsis.

## 7.42.1 (2026-12-26)

Where the "←" of a backbar goes. With no use of the two new options, every "←"
goes to the same place as before. The library needs nothing new of gobj-js, and
the locales of an app need no new key.

- **`yui_shell_navigate(shell, route, {back: {route, label | text}})`: the
  navigation declares the way back.** A control on the page of a record can
  open another place of the same section. There the backbar went up to the
  index of the section, and the Back of the browser went to the record. With
  `back`, the "←" goes to the record too. `label` is an i18n key and `text` is
  data. It belongs to the entry of the browser history, so Back, Forward and F5
  find it again, and a menu or a link to the same page has none. It works for
  the backbar of a `C_YUI_NODE` tree and of a `submenu.index` section. See the
  README (*Where the "←" of a backbar goes*) and ROUTING.md §7.
- **`tail_is_page` in a `C_YUI_NODE` with a `link`.** On a page below the link
  (`/store/map/north`), the backbar went to the index over the link (`/store`)
  and skipped a level. With `"tail_is_page": true` it goes to the link
  (`/store/map`), with the name of the link. It is off by default, because a
  viewer can have a "←" of its own.
- `EV_ROUTE_CHANGED` of the shell carries `back`: `{route, label, text}` or
  `null`.
- `C_YUI_NAV`: the text of a backbar is drawn translated. Before, it was the
  raw key until the translator of the shell ran over it.
- The demo shows both options on a phone: Cards > Energy > North building >
  Meter 1. `scripts/qa-history.mjs` has the case (o) in Chromium and Firefox,
  and it runs the two browsers at the same time.

## 7.42.0 (2026-12-26)

One correction of the tables, with SDK 7.42.0. The library needs nothing new of gobj-js.

- A table of `yui_table_create()` with a column of `variableHeight`: the cells
  of a row that a filter or another page drew for the first time had different
  heights, so the lines between the rows were broken. Tabulator 6.7.1 takes the
  rows of the other pages as measured before they have cells. The table now
  measures them when it draws them. The Table page of the demo has such a
  column.

## 7.36.0 (2026-12-23)

The column flag `e2e`, with SDK 7.36.0 and gobj-js 7.36.0.

- The schema editor knows the column flag `e2e` (SDK 7.36.0 or later): a value
  that the client encrypts with the key of the end user and the server cannot
  read (`e2e.js` of gobj-js). It is in the group `access`, meaningful on a
  `string`, and it excludes the flags that the engine reads (`hook`, `fkey`,
  `enum`, `template`, `file`, `rowid`, `time`, `now`, `inherit`), as the C
  side refuses them. The validation also says, before the publish, what the C
  side refuses of such a column: another type, a `default`, one of those
  flags, or a column that is the `id`, a `pkey2s` or the `tkey`. **Two new keys for the
  locales of every app that mounts the schema editor**: *"encrypted by the
  client with the key of the end user; the server cannot read it"*
  (`SCHEMA_FLAGS_I18N_KEYS`) and *"an e2e column is a plain string with no
  default, and no key"*.
- `C_YUI_TREEDB_TOPIC_WITH_FORM` has no key of the end user, so it never
  shows nor writes an `e2e` column. Its table draws a mask (`••••••`) when
  the column holds a value and nothing when it does not, with no header
  filter, no sort and no inline editor on it. The search box does not look at
  the stored text (a short term matched it by chance), and the CSV of the
  table holds the mask. The popover of a node in the graph shows the mask
  too. Its form does not have the
  field, so nothing typed there goes to the server in clear, and an update
  leaves the value as it is. A copied row takes the value along only when
  the copy keeps its id: the value is bound to it. An app reads and writes such a column in its
  own view, with `e2e_encrypt()` and `e2e_decrypt()` of gobj-js. So the
  generic form does not create a node whose `e2e` column is `required`: its
  create goes without the value and the server refuses it. The README says
  it (*A column of the end user: the flag `e2e`*). Test:
  `treedb_e2e_cell.wiring.test.js`.

## 7.35.5 (2026-12-23)

- New: `src/yui_page_checks.js`, checks for the tests of an app that drive its
  page in a real browser. They find the texts that do not read, the borders that
  do not show, the buttons and the soft colors that shine, and what does not fit
  in a window. The checks of color measure the light and the dark theme. See the
  README ("What the eye sees").

## 7.35.4 (2026-12-23)

- New: `yui_table_create()` (`src/yui_table.js`), a whole table of a view on the
  standard table. New rows keep the filters, the page and the scroll. The table
  takes the size of its box, also in a window that the reader resizes and in a
  tab that was hidden. A tag filters its column, and a row opens its record in a
  window. See the README ("A table of a view").
- New: `yui_summary_chip()`, a chip of a summary that filters the table below it.
- The README says how to test an app that imports modules of this package with
  vitest.

## 7.35.3 (2026-12-23)

- New: `yui_window_open()` (`src/yui_window_open.js`) opens a box of the app in
  a `C_YUI_WINDOW` with the norms of a window of a view. It opens one window of
  a name at a time, as tall as its content or as the rows of its table, and
  where the reader left it. With `fills`, a table or a list takes the height of
  the window. See the README ("A window of a view").
- New attributes of `C_YUI_WINDOW`, both off by default. `natural_height` opens
  the window as tall as its content, and the handle can then change that
  height. `remember_maximized` keeps whether the reader left the window
  maximized.
- A maximized window does not move by its title bar or by its handle. Up to
  7.35.2 a drag saved the size of the screen as the size of the window.
- A window that opens maximized on a phone goes back to its own size when the
  screen grows. Up to 7.35.2 it went back to the size of the phone.
- **`validate-locales` reads the `title` of a `C_YUI_WINDOW` as an i18n key**,
  when the call that creates the window contains it. An app with a title that is
  not in its locales, or with `title: t("...")`, now fails its build. For a
  title that is data, use `title_prefix`.

## 7.35.2 (2026-12-23)

- **`validate-locales` accepts the paragraphs `{key, cls}` and the lines of a
  legend of `yui_help_spec()`.** In 7.35.0 and 7.35.1 it refused the example of
  the README ("which the reader cannot follow"), and the build of the app
  stopped. An app that put `/* i18n: data */` before the list can remove it. An
  object with none of the properties that the function reads still fails.
- New: `yui_popover_events()`, the listeners that place a popover of the app next
  to the button that opens it. See the README ("The help of a view").
- The guard of the library against an unreadable `is-light` no longer takes
  `is-dark`, `is-black` and `is-white` as colors that can be soft. `yui_tint()`
  already refused them. No code of the library had one.

## 7.35.1 (2026-12-23)

- The help of a view (`yui_help_spec()`): the button has the normal size of a
  button, and the text has the size of the page. In 7.35.0 they were smaller.

## 7.35.0 (2026-12-23)

- New: `yui_help_spec()` (`src/yui_help.js`), the help of a view: an (i) button
  next to the title, and the text in a popover of the browser. The popover
  stays inside the screen. It takes one text, several paragraphs, or the lines
  of a legend. An app that uses it adds the key `"how this view works"` to its
  locales. The class `yui-title-line` keeps a title and its (i) in one line.
  See the README ("The help of a view").
- **The soft colors (`is-<color> is-light`) are dark in the dark theme**, in
  every tag, button and notification of every app. Up to 7.34.9 they had the
  pale background of Bulma, with a contrast of up to 16:1 with the card. Now
  the background is 20% of the color over the page, and the contrast of the
  text is 6.1:1 or more. The light theme and the solid colors do not change. An
  app can remove its own rules for this. See the README ("Soft colors").
- An Escape that closes a popover of the browser does not also close the
  window or the dialog that contains it.
- The first two numbers of the version are the ones of the SDK, 7.35.

## 7.34.9 (2026-12-22)

- **`C_YUI_CHART`: a calendar takes 3,700 days at most, and a heatmap
  4,000,000 cells.** Over the limit the chart shows "no data" and logs why. In
  7.34.8, one date with a digit too many (`20226-12-20`) made 6.6 million days
  at each layout.
- `C_YUI_CHART`: a chart that cannot draw its data logs the cause once. In
  7.34.8 it wrote an ERROR at each frame while the bad row stayed in the window.
- `C_YUI_CHART`: a state, a color or an id with the name of a property of every
  object (`constructor`) is a name like any other. A heatmap row that is not a
  list is a row with no value.
- `C_YUI_CHART`: the formatters of numbers and moments are made once for each
  language. They took 156 us of each layout, and take less than 1 us now.
- `C_YUI_UPLOT`: a series with texts in place of numbers logs one ERROR with
  the count. Up to 7.34.8 it logged one for each value.
- The box beside the pointer of a uPlot chart writes its lines again only when
  the text changes. A move of the mouse took 118 to 687 us, and takes 10 to
  45 us now.
- `C_YUI_CHART`: a histogram takes 10,000 classes (`bins`) at most. Over the
  limit the chart shows "no data" and logs why.
- The CommonJS bundle is `dist/gobj-ui.cjs`. The package is `"type": "module"`,
  so node read `gobj-ui.cjs.js` as an ES module, and a `require()` of the
  package threw *"exports is not defined in ES module scope"*. The `import` of
  the package does not change.
- The tables of a treedb order a text pkey 20 times faster (10,000 ids: 472 ms
  became 23 ms). They were slow since 7.34.0. The order is the same.
- Development dependencies: gobj-js 7.34.2 and vite 8.4.5.

## 7.34.8 (2026-12-20)

- New: `C_YUI_CHART`, one gclass for the charts of a dashboard, the ones that
  are not a time series a person zooms (`C_YUI_UPLOT`) nor a graph a person
  explores (G6). Its attribute `kind` says which chart, and the data comes by
  event (`EV_LOAD_DATA`, `EV_APPEND_DATA`, `EV_SET_OPTIONS`, `EV_CLEAR`). The 24
  kinds: `line`, `area`, `band`, `stacked_bars`, `bars`, `histogram`, `donut`
  (a pie with `inner: 0`), `treemap`, `funnel`, `waterfall`, `topn`,
  `status_grid`, `boxplot`, `scatter`, `state_timeline`, `calendar`, `kpi`,
  `sparkline`, `gauge`, `bullet`, `heatmap`, `radar`, `topology` and `sankey`.
  An app adds its own with `yui_chart_register_kind()`. With `with_click` a
  click on a mark publishes `EV_MARK_CLICKED {kind, datum}`. It is off when
  omitted. The README has an example of the data of each kind ("Charts —
  `C_YUI_CHART`").
- A kind draws nothing: it is a pure function that answers a scene of marks
  (`yui_chart_kinds.js`, `yui_chart_scene.js`). The chart paints a small scene
  as SVG and a large one on a canvas, finds the mark under the pointer, and
  follows the theme and the language (`yui_chart_ink.js`: a datum says its
  `state`, and a state has one color in every chart).
- Speed. A line of more points than pixels is cut to the lowest and the
  highest of each pixel. Many items are one mark, and past 5,000 their pixels
  are written in a buffer. The paint is done once per frame of the browser, and
  not at all for a chart out of the screen. The mark under the pointer is in a
  layer of its own. Measured in Chromium, a plot of 600x300: a line of
  1,000,000 rows lays out again in 8.6 ms and paints in 9.5 ms, 100,000 dots
  paint in 4.1 ms, a heatmap of 1,000,000 cells in 26.4 ms. The table is in
  the README.
- New keys for an app that mounts `c_yui_chart.js`: `maximum`, `minimum`,
  `median`, `first quartile`, `third quartile`, `target` (and `no data` and
  `value`, which the library already asked for). An app that does not mount it
  needs no new key.
- Demo: the chapter `/charts`, a tile per kind, and five charts that show the
  cost (one fed twenty times a second, 200,000 rows, 100,000 dots, 40,000 cells,
  10,000 nodes).
- A line leaves out a row with no X, as it leaves out a row with no Y. Rows not
  sorted by X are drawn in their order. In the first draft of this release,
  such rows in a long line gave a count of points larger than the buffer that
  held them, and the painter read past its end.
- The plot is an image (`role="img"`) only when it has a title, which is its
  name. A chart with no title has no role and no `aria-label`.
- Dependencies: `acorn` ^8.19.2. For development: `jsdom` ^31.3.0 and `vite`
  ^8.4.4. The demo: `i18next` ^27.2.16, `playwright` ^1.66.1, `vite` ^8.4.4.
- Test: `src/yui_chart_kinds.test.js` and `src/c_yui_chart.wiring.test.js`.
  Every kind lays out its sample in three sizes of box. A line of a million
  rows is cut to the pixels of its plot and keeps its lowest and its highest. A
  row with no X, and rows not sorted by X, give only real points. Many items
  are one mark. A datum is plain json. The gclass is driven through its FSM, and
  a chart with no title has no role.
  Checked in Chromium on the demo, on both schemes and at pixel ratios of 1,
  1.5 and 2: no error in the console.

## 7.34.7 (2026-12-19)

- Fixed: on a touch screen a tap on a chart shows the values of the point, in the
  box beside the pointer or in the legend, and they stay. After a tap a browser
  sends a mouse to the point, so uPlot showed the values there. Then the browser
  sends `mouseleave` at once, and uPlot hid them in the same moment. The plugin
  `yui_uplot_zoom()` wraps uPlot's `mouseleave` (`cursor.bind.mouseleave`, in
  its `opts`) and skips the one that comes right after a tap. A `mouseleave`
  that the app binds is kept, and skipped the same way. The values stay until
  the next tap: on the chart they move to the new point, and off the chart they
  go (the plugin takes them away at that touch, because the browser sends no
  `mouseleave` then). With a mouse nothing changes.
- Test: `src/uplot_zoom.test.js`, four new cases with the real uPlot, one of them
  without the plugin (the values go). Checked in Chromium on the demo with an
  emulated touch screen: a tap shows the values and they stay, another tap moves
  them, and a tap off the chart takes them away. With a mouse, the box shows over
  the plot and hides out of it. The zoom checks of 7.34.6 pass again.

## 7.34.6 (2026-12-19)

- Fixed: a chart whose X has a `range` that returns its own window zooms. uPlot
  passes the span of a drag through that `range`, and the function answered the
  window, so the chart never zoomed. The charts of the scenarios of the deploy
  center had this defect. `C_YUI_UPLOT` now wraps a `range` of `scales.x` with
  `yui_uplot_zoomable_range()`: the chart's `range` gets the span of the data
  (at the start, at a load, at a double click), and any other span is a zoom.
- Fixed: a zoom stays when new data comes. `EV_LOAD_DATA` and `EV_APPEND_DATA`
  called `setData()`, which fits the X to the data again, so a live chart lost
  the zoom at its next reading. They now load the data with
  `yui_uplot_set_data()`, which sets the zoom again in the same draw.
- New: the zoom on a touch screen. Two fingers zoom (apart to zoom in, together
  to zoom out) and pan, and the values under them stay under them. A double tap,
  or a pinch wider than all the data, shows all the data again. One finger
  scrolls the page as before: the plot has `touch-action: pan-x pan-y`.
- New: `yui_uplot_zoom.js`, for a uPlot built by the app too:
  `yui_uplot_zoom()` (the plugin), `yui_uplot_zoomable_range(range)`,
  `yui_uplot_set_data(u, data)` and `yui_uplot_zoomed(u)`. No key of i18n, no
  CSS. `C_YUI_UPLOT` adds the plugin unless its new attribute `zoom` is
  `false`.
- A change for the hosts of `C_YUI_UPLOT`: its uPlot has one more plugin, and a
  zoom of the reader now survives the data. A host that wants the old behavior
  gives `zoom: false`.
- Test: `src/uplot_zoom.test.js`, with the real uPlot in jsdom. Checked in
  Chromium on the demo, with a mouse and with an emulated touch screen: a drag
  and a pinch zoom, a double click and a double tap go back, one finger still
  scrolls the page, and the console has no error. The text of the demo's chart
  names the new gestures.

## 7.34.5 (2026-12-18)

- Fixed: the box of the point under the cursor hides while a button of the mouse
  is pressed. A drag selects a span to zoom, and up to 7.34.4 the box covered the
  selection where it grows, so the reader did not see where to release. The box
  shows again when the button is released. Test: `src/uplot_frame.test.js`.
- New: the frame of every chart, `yui_uplot_frame.js`. It puts a head over the
  plot: the title (an i18n key), the unit, and a button of the series that opens
  or folds the legend of uPlot. The legend is folded at first. The box beside the
  pointer shows only while the legend is folded, so the values are in one place at
  a time. With `persist_id`, the browser remembers the choice for each chart
  (localStorage, `yui_uplot_series_open:<persist_id>`). A click on the button is
  `EV_TOGGLE_SERIES {chart}` to the gobj of the frame. The logical classes are
  `UPLOT_CHART`, `UPLOT_CHART_HEAD`, `UPLOT_CHART_TITLE`, `UPLOT_CHART_NAME`,
  `UPLOT_CHART_UNIT`, `UPLOT_SERIES_TOGGLE` and `UPLOT_CHART_PLOT`.
- New: `C_YUI_UPLOT` takes a frame in its attribute `frame`. It puts the frame in
  its `$container`, draws uPlot in the plot of the frame, and handles
  `EV_TOGGLE_SERIES` itself. A chart with no frame does not change.
- New: `yui_uplot_tooltip({shown})`. The function `shown(u)` is asked each time the
  box is drawn, and `false` means no box. The frame uses it.
- An app that uses the frame needs two keys of the library in its locales: `series`
  and `show or hide the series under the chart`. `C_YUI_UPLOT` does not import the
  frame, so an app that does not use it needs no new key.
- The demo's chart wears the frame. Checked in Chromium on the demo: the box hides
  during a drag, the open legend hides the box, the choice stays after a reload, and
  the head fits at 390 px.

## 7.34.4 (2026-12-18)

- Fixed: the whole header of a column carries the title of its `description`, not only
  its name. Up to 7.34.3 a pointer that rested beside the name, or on the sort arrow,
  found no title: a user saw no tooltip in Firefox. The filter box of the header keeps
  its own title. Test: `src/treedb_column_title.wiring.test.js`.
- Docs: the text of a description is its i18n key, so it is written in lower case, as
  every key. The `validate-locales` of the apps refuses a key with capitals, and the
  advice of 7.34.3 (a sentence with capitals as the key) failed it. The `en` locale of
  the app gives the description its capitals. The demo's schema follows the rule.

## 7.34.3 (2026-12-18)

- New: the `description` of a column of the schema shows in the treedb editor. The
  table writes it as the title of the header of the column, and a dotted line under
  the header says that there is one. The form of a record writes it in a line under the
  field (`FORM_FIELD_DESCRIPTION`), named by the field's `aria-describedby`, so a reader
  on a phone reads it too. The line is not the field's `.help` line, which stays for the
  validation, and its text clears 4.5:1 on light and dark backgrounds. A column with no
  description shows nothing new. Up to 7.34.2 the editor did not show it anywhere,
  although the schema editor edits it and the treedb stores it.
- The text of the description is its own i18n key, as the `placeholder` of a column:
  an app translates it in its locale, and a language change writes it again
  (`data-i18n`, `data-i18n-title`). There is no new key of the library.
- A description added to a column of a topic that exists reaches the GUI only after the
  `topic_version` of the topic goes up, as every change of its columns.
- The demo's treedb page gives two columns a description, with their Spanish text.
- Tests: `src/treedb_column_title.wiring.test.js`, `src/form_label_i18n.wiring.test.js`.
  Checked in Chromium on the demo's treedb page, light at 1300 px and dark at 390 px.

## 7.34.2 (2026-12-18)

- The box of the point under the cursor shows only in the chart under the pointer.
  Charts that sync their cursors (uPlot's `cursor.sync`) move the cursor of each other,
  and 7.34.1 drew a box in each of them, at a height that came from the other chart. Now
  the other charts move their cursor line and their legend, as before 7.34.1, and show
  no box. `C_YUI_UPLOT` does not sync its cursor, so its charts do not change. A uPlot
  that an app builds with `cursor.sync` and the plugin takes this version. Test:
  `src/uplot_tooltip.test.js`. Checked in Chromium on two synced charts, also with new
  data under a mouse that does not move.

## 7.34.1 (2026-12-18)

- New: the values of the point under the cursor are in a box beside the pointer,
  over the chart (`src/yui_uplot_tooltip.js`, a uPlot plugin). Up to 7.34.0 they were
  only in the legend, under the chart. The box shows the X value, then a row for each
  series that the legend shows: its color, its label and its value. The box writes a
  value with the `value` function of the series, as the legend does, so a unit or a `%`
  shows in both. A point with no value shows `–`. The row of the series nearest to the
  pointer is in bold. The box goes beside the pointer, goes to the other side when it
  does not fit, and never goes out of the plot. When the rows do not fit in the height
  of the plot, its last row gives the number of rows left out (`+3`). The mouse goes
  through the box. Its ink is the theme's (`yui_uplot_tooltip_ink()`, new in
  `yui_uplot_ink.js`), and its text clears 4.5:1 on both schemes.
- `C_YUI_UPLOT` adds the box by default, because the user asked for it in every SPA:
  an app that draws its charts with `C_YUI_UPLOT` shows the box when it takes this
  version. The new attribute `tooltip: false` turns it off. The legend does not change.
  An app that builds a uPlot of its own adds `plugins: [yui_uplot_tooltip()]`. There is
  no new i18n key and no new CSS file.
- Test: `src/uplot_tooltip.test.js`. Checked in Chromium on the chart of the demo
  (light and dark, at the edges of the plot) and on a chart of 15 series in a plot
  133 px high.
- New rule in the README ("Conventions" -> *A tab does not repeat its name, and a row
  of controls stays still*, the user, 2026-12-16). The content of a tab does not show
  the name of the tab again as a title. The controls of a row do not move when the
  reader changes tab, so nothing with a width that changes goes before them. No code
  changes: the rule is for every view of an app.
- New in the README: "Conventions" -> *The principles of a view* (the user, 2026-12-16).
  Five principles that the rules are cases of: use the little space for what the reader
  needs, easy and clear at once on any device, the attention on what is important, no
  filler on the first level, and the detail behind a link or a button. When no rule
  covers a case, they decide it.

## 7.34.0 (2026-12-13)

The number of SDK 7.34. It needs `@yuneta/gobj-js` ^7.34.1 (peer range raised from
^7.30.0), for `version_cmp`.

- A column flagged `version` sorts part by part in the treedb table, with `version_cmp`
  of gobj-js: `7.32.4-1` comes before `7.32.11-1`. As text, a deploy center's packages
  table put it after. The column has a header filter, an editor in the cell when it is
  `writable`, and a text box in the form. The schema editor offers the flag in its
  "format" group, with a new i18n key ("a version, sorted part by part (7.32.4 before
  7.32.11)"): an app that mounts the schema editor adds it to its locales. The treedb
  accepts the flag from SDK 7.34.20. Test: `src/treedb_column_sorters.wiring.test.js`.
- Fixed: a topic table sorts its pkey in natural order, as the README said since
  7.23.143. The code asked for a column with no sorter, and every column has one (the
  default is `"string"`), so the id was sorted as text and `d10` came before `d2`. Now a
  pkey with the default sorter takes a natural one (`localeCompare` with
  `numeric: true`). It is not Tabulator's `"alphanum"`, which compares `"1.10"` and
  `"1.9"` as decimals. A pkey flagged `rowid` or `version` keeps the sorter of its type.
- Dev dependencies: `@yuneta/gobj-js` ^7.34.1.

## 7.33.3 (2026-12-09)

- The standard table remembers its rows per page, per table and per browser. Give
  `yui_table_paging({persist_id})` and `yui_table_wire(table, t, {persist_id})` the same
  name: the table opens at the size the reader picked last time, kept in localStorage under
  `yui_table_page_size:<persist_id>`. A table with no `persist_id` remembers nothing, as
  before. A kept size that the selector does not offer opens the table at its default.
  Tabulator also sends `pageSizeChanged` when it builds a table, with the size it opens at;
  that one is not written, so a later change of a default still reaches every browser. A
  table that pages from the backend uses the two halves itself:
  `yui_table_restore_page_size(settings, persist_id)` and
  `yui_table_keep_page_size(table, persist_id)` (new exports). The treedb editor kept its
  size already, per topic, since 7.23.51, and does not change.
- Dev dependencies: `@yuneta/gobj-js` ^7.33.0, `vite` ^8.4.2.

## 7.33.2 (2026-12-05)

The first release after 7.33.0: it carries the entries of 7.33.1 below, which
was never published.

- `yui_tint()` answers nothing for `black`, `dark` and `white`, as for any colour it cannot
  vouch for: the chip is the neutral one. In the dark theme `tag is-dark is-light` wrote its
  text rgb(214,217,224) on rgb(243,244,246), a contrast of 1.28:1 (4.5:1 is the floor).
  No view of gobj-ui passes those three, so none changes. An app that did gets the neutral
  chip; to keep the colour, pass the plain class (`is-dark`). `text` and `ghost` are not
  measured yet.

Performance, measured in Chromium (headless, one core, alternated runs of 7.33.1 and this
version, 8 rounds, mean and range). The figures of the graph are of the real
`C_YUI_TREEDB_GRAPH` and G6 on a treedb of 3,000 records (133 cards on screen), fed with 100
events of the backend queued at once, as the frames of a WebSocket that came while the
thread was busy.

- Performance: `C_G6_NODES_TREE` reconciles ONCE for a burst of changes of the data. Each
  `EV_NODE_CREATED` / `EV_NODE_UPDATED` / `EV_NODE_DELETED` queued a reconcile of its own
  -- a pass over everything on screen and two draws of G6 -- one behind the other, so a
  hundred events drew the same picture a hundred times. Now a change asks for the reconcile
  with an event the gobj posts to itself (`EV_RECONCILE_FOLD`, a new INTERNAL input event;
  no output event is added): it runs on the next turn, reads the model as every change
  before it left it, and a change that comes while one runs asks for the next. The
  reconciles a reader asks for (a pill, the fold level, a refresh) are as before. 100
  records created: 23.6 s (18.6-28.9) of a frozen tab became 1.8 s (1.6-2.3), 100
  reconciles became 2; 100 records moved to another parent: 3.2 s (2.6-4.7) became 1.5 s
  (1.1-2.9). With the events one by one, each after the page finished with the one before,
  it is one reconcile per event as it was (4.8 s (4.4-5.5) and 3.7 s (3.4-4.2) for 100).
  What a host sees: `EV_LEGEND_STATE` and `EV_FIND_RESULT` arrive once per reconcile, so
  fewer times, and one turn after the change instead of in its turn.
- Performance: an update that moves no fkey does not build the tree of the fold again. The
  model is a pass over every record of every topic and it was built for each update of a
  field: with the same fkeys (compared in order) the node of the model takes the new record.
  And an update of a folded record whose links did not move draws nothing by itself. 100
  updates of a field: 1.5 s (1.3-2.1) became 0.53 s (0.47-0.68), the time inside the events
  464 ms became 22 ms. A created, a deleted and a moved record still build it (some 4 ms
  each with 3,000 records): that is what is left of a burst now.
- Performance: the reconcile reads the edges of G6 once, not the whole graph once per link.
  `get_edge_by_link()` asked `graph.getData()` -- a new list of every node, every edge and
  every combo -- for each link of each card on screen, to see whether the link was drawn:
  13,300 copies of the graph for 100 updates, 2 now. The reconcile builds the set of the
  links on screen once per pass (`links_on_screen()`), and outside it the question reads
  the edges alone.
- Performance: `C_YUI_TREEDB_GRAPH` answers a link (or an unlink) with one read. The
  treedb says a link with the `EV_TREEDB_NODE_UPDATED` of the child it saved and the
  `EV_TREEDB_NODE_LINKED` of the relationship, and the view answered the second by reading
  BOTH nodes again: the child, which it had just received, and the parent -- three updates
  of the engine and two reads per link. The child is not read again (its own update moves
  the edge), and the parent is read with one read in flight per parent, the mechanism of
  `C_YUI_TREEDB_TOPICS` whole: a link that comes while it is out marks it, its answer reads
  once more, only the answer of the read in flight is taken, a whole read of the topic or
  a drop of the session settles what is out. A re-read that fails is now a WARNING and not
  the app's error dialog: a force-delete of a parent publishes UNLINKED per child, and the
  read reaches the backend after the delete ("Node not found"). 100 links to 11 parents:
  200 reads became 23, and with the three changes above 19.9 s (18.6-20.9) became 1.6 s
  (1.4-1.8). Tests: `treedb_graph_link_reread.wiring.test.js`.
- `C_YUI_UPLOT` takes `EV_APPEND_DATA {rows, drop}`: rows added to the chart that
  `EV_LOAD_DATA` filled, the oldest `drop` points taken off, the values put through the
  same rule. A chart that follows a window of time had only `EV_LOAD_DATA`, and each new
  row was the whole history turned into columns again: in gui_agent's Monitor (4 charts, 40
  series, 900 rows) that was 11.2 ms (9.7-12.4) of the 25.3 ms of a period, and 24.7 ms of
  38.7 ms with 3,600 rows. An append the chart cannot take (not loaded, a series added
  since, more points to drop than it holds) is refused with an ERROR and changes nothing.
  A new input event: no host has to change. README ("Charts"). Tests:
  `uplot_append_data.test.js`.
- Tests: `g6_reconcile_burst.wiring.test.js` (the real engine on a G6 double that holds
  the data and counts what it is asked; 5 of its 7 tests are red on 7.33.1).

## 7.33.1 (2026-12-05, not published: released as 7.33.2)

- Security: the Content-Security-Policy that `yunetaHtmlPlugin` writes into `index.html`
  carries `object-src 'none'`, `base-uri 'self'` and `form-action 'self'`. Up to 7.33.0 it
  had none of them, and `base-uri` and `form-action` do not fall back to `default-src`: with
  markup injected in the page (no script needed), a `<base href>` moved every relative url of
  the page to another origin and a `<form action>` sent there what the user typed in it. An
  app whose page posts a form to another origin, or has a `<base>` to one, is refused by the
  browser from this version on: gui_agent, gui_treedb, the demo and the project template do
  neither (their forms have no `action`). `frame-ancestors`, `sandbox` and `report-uri` are ignored by a browser
  in a `<meta>` policy and are not written: the README ("index.html") says the header the
  web server must send (`Content-Security-Policy: frame-ancestors 'self'`). An app gets the
  new policy with its next build on this version. Tests: `vite_plugin_yuneta_html.test.js`.
- Security: the CSV that `C_YUI_TREEDB_TOPIC_WITH_FORM` exports (`with_export_button`) is
  written by the new `yui_csv_downloader` (`src/yui_csv.js`) and not by Tabulator's own
  `"csv"`, which writes every value as it is. A spreadsheet reads a cell that starts with
  `=`, `+`, `-` or `@` as a formula, also inside the quotes of the CSV, so a value of a node
  that somebody else wrote ran in the spreadsheet of whoever opened the export
  (`=HYPERLINK(...)`, a DDE `=cmd|...`). Now a text that starts with one of them, or with a
  tab, a carriage return or a line feed, gets a single quote in front (the rule of OWASP), in
  the cells and in the column titles. A text that is a plain number (`"-5"`, `"+3.2"`) and a
  value that is a number are left as they are. What a user sees: `'-pending` and
  `'+34 600 123 456` in the spreadsheet, quote included, and the same quote in a program that
  reads the CSV back. The rest of the file is byte for byte the one Tabulator wrote. The
  module has no key and no CSS; an app that exports a table of its own imports it (README,
  "Conventions"). Tests: `yui_csv.test.js`.

## 7.33.0 (2026-12-03)

- SHELL.md: the example of an integration in an app creates the shell as a pure child and
  starts it with `gobj_start_tree()`, never as a service. Up to 7.32.17 it showed the default
  service `shell`, and the shell has public events: in an app that talks to a backend, a frame
  of a peer with `dst_service: "shell"` reached them. Docs only.
- **The treedb views take what the backend says from their own transport only.**
  `C_YUI_TREEDB_TOPICS`, `C_YUI_TREEDB_GRAPH` and `C_YUI_SCHEMA_EDITOR` take
  `EV_MT_COMMAND_ANSWER` and the `EV_TREEDB_NODE_*` events only when their `src` is the
  `gobj_remote_yuno` of the view. Any other is dropped with a WARNING, one a minute per view,
  with the count of the drops. Up to 7.32.17 they took these events from any gobj.
  `C_IEVENT_CLI` gives a frame to the service that the frame names, whatever transport it
  came by, and the peer writes the name. So a node behind a control center, or the second
  backend of an app, painted its schema or its records in the view of another node, and an
  operator who edited over them wrote into that other node. A host whose transport hands
  answers to the view sends them as itself, as a `C_IEVENT_CLI` and the adapter of gui_agent
  do. `treedb_view_frame_source.wiring.test.js` holds it. README (C_YUI_SERVICE_VIEW).
- **Three new icons** (FontAwesome Free 7.3.1), asked by the SPA of a deploy center, whose
  controls shared a shape with another meaning:
    - `yi-cubes`, several cubes: a group of yunos such as a realm. The yuno is `yi-cube`,
      so the group speaks the same visual language, and `yi-sitemap` stays with the site
      map that it draws.
    - `yi-hammer`: build (a project, a package, the SDK). The cube is the yuno.
    - `yi-laptop-code`: a source node, a machine that holds the source code and builds
      it. `yi-diagram-project` is the elbow edges of the treedb graph.

  The last two are 1.25em wide (a viewBox of 640).
- **C_YUI_NODE: `default_child`** (opt-in). A node spec, or the `kw` of a root, can name one
  of the children of the node: `"default_child": "published"`. A route that enters the node
  and ends there opens that child, and the url is replaced, so Back does not return to an
  index that the operator never saw. The position that the parent remembers for the node
  (`remember_position`) wins, at any depth (`repos/x`). A route from inside the node (its
  backbar, its crumb) still shows the index. So do Back, Forward and a reload (F5) onto it:
  they land on an entry of the browser history, which holds a place that the operator saw,
  and they change no entry. A name that is not a child is refused with an ERROR. Without the
  option nothing changes. `node_default_child.wiring.test.js` holds it. README, ROUTING.md
  §2 and §5, SHELL.md.
- **C_YUI_SHELL: `EV_ROUTE_CHANGED` says `from_history`.** It is `true` when the route is an
  entry of the session history that the reader came back to: a Back or a Forward (the
  Navigation API's `currententrychange` of type `traverse`), or the first route of a page
  that was reloaded (F5) on that entry. A link, `yui_shell_navigate()` and a redirect give
  `false`. Only the route that the entry holds is `true`. Where the shell goes from it is a
  redirect: the default child of a submenu, the default route of an unknown route or of a
  page with no hash, the route under a `stay` action, and the route that an action moves on
  to. Without the Navigation API a Back gives `false`, as before. A view that redirects
  the route that enters it reads it, so Back, Forward and F5 show the place that the reader
  saw (ROUTING.md §2). An app test that compares the whole kw of the event sees one more
  key.
- **C_YUI_NODE: `remember_position` declared in a child spec reaches the node.** Up to
  7.32.17 the check of the spec dropped it, so only a root could turn it on, although the
  README has said since 7.23.140 that a child spec takes it. An app that declares it on a
  child spec now gets what it declared: the tab points at the position that the operator
  left.
- The README and the header comment of `yui_text_filter()` no longer use it as the example
  for a column of states. A state whose word holds another one ("Habilitado" /
  "Deshabilitado") needs a match from the start of each word, or a list. The example is now
  a time column: the cell and the filter take their text from one function, which makes a
  `Date` of the epoch for `fmt_date_time()`. `yui_table_standard.test.js` runs the example as
  the README writes it. Docs and a test only.
- **The row count of the standard table counts the rows that the table holds**
  (`yui_table_paging()`). A tree table (`dataTree`) counts its top rows, so the count
  stays the same when a row opens or closes. Up to 7.32.17 the number counted the rows
  on display, with the children of each open row, and the word went with the top rows:
  a node open with its 12 children said "13 fila". This came in 7.32.1 (the standard
  table) and 7.32.4 (the "12 / 27" count). `table_count.wiring.test.js` holds it on a
  real Tabulator.
- **The row count keeps one language binding per table.** Up to 7.32.17 each draw of
  the count (a page, a sort, a key typed in a filter, a data change) added one more
  binding for the life of the table, and each one held a span that was no longer on the
  page. This came in 7.32.1.
- **The scroll arrows of `yui_toolbar()` move the row at once** (`behavior:
  'instant'`). Up to 7.32.17 they slid it with a smooth scroll, against the rule of no
  animations. `yui_toolbar_scroll.test.js` holds it.
- **`validate-locales`: a marker of several lists can take more than one line.** Up to
  7.32.17 a marker such as `/* i18n: A_I18N_KEYS,` and `B_I18N_KEYS */` on the next
  line made the script stop on a TypeError, and the build of the app stopped with it.
- The header comment of `c_yui_preferences.js` shows the form of the route that the
  shell takes. Up to 7.32.17 it showed `{"target": {...}}`, which mounts nothing.
- The QA scripts of `test-app` add `Playwright` to the user agent of their browser, so
  that webstats does not count a test run as a visitor. They open a local server only.
- The demo (`test-app`) takes i18next ^27.2.10, vite ^8.4.1, vitest ^5.1.2 and playwright
  ^1.65.2. The package itself has no newer dependency, and `npm audit` finds nothing.

- **A mark of work in progress always moves** (the user, 2026-12-02): a spinner
  (`.loader`), a button with `is-loading` and a `progress` with no value, also under
  `prefers-reduced-motion: reduce`. A still mark says nothing. The schema editor stopped
  every animation in its view and its dialogs with `animation: none !important` on `*`,
  which stopped a `progress` with no value and a `.loader` there. The rule now excludes
  them (`*:not(progress):not(.loader)`), and every other animation of the view stays off.
  The editor shows none of them today: its busy state is `SCHEMA_BUSY`, an opacity. No
  stylesheet of the library has a `prefers-reduced-motion` rule. Measured in Chromium
  with reduced motion: in the editor, the three marks move and a Bulma skeleton stays
  still. `progress_marks_move.test.js` reads every stylesheet of the library and holds
  the rule. README: the convention.

## 7.32.17 (2026-12-02)

- **A dialog wider than `wide`: `opts.max_width` of `yui_shell_show_modal`** (a CSS
  length, `max_width: "1200px"`). A dialog is 640px at most on a desktop, and `wide`
  raises that to 1000px. A document that 1000px does not hold, such as a table whose
  columns need 1130px, scrolled sideways, and an app that needed more widened the
  dialog with a CSS rule of its own over gobj-ui's. `max_width` sets the desktop cap
  and wins over `wide`. On a phone the dialog stays the full-screen sheet. A value
  that is not a CSS length (`CSS.supports`), a number, or a modal without
  `dialog: true` is ignored with a warning. A bad value leaves the dialog with no
  cap.
- How: the option sets the custom property `--yui-dialog-max-width` on the modal.
  The CSS of the dialog reads it (`max-width: var(--yui-dialog-max-width, 640px)`),
  and `.yui-dialog-wide` sets it to 1000px. The mobile sheet still sets
  `max-width: 100%`. Measured in Chromium at 1400px, the dialog is 640px, 1000px with
  `wide` and 1200px with `max_width: "1200px"`. At 1100px it takes the 1100px. At
  360px every form is the full screen. An app rule that widened
  `.yui-dialog-wide .yui-dialog-content` still works, because its selector is more
  specific. `dialog_max_width.wiring.test.js` holds the option and the CSS. Asked
  for the deploy and SDK histories of the SPA of a deploy center.

## 7.32.16 (2026-12-02)

- **The answers of a confirm dialog have a space between them** (`yui_shell_confirm_ok`,
  `_yesno`, `_danger`, `_yesnocancel`). Bulma 1.0 puts no space between the buttons of a
  `.modal-card-foot`: its own markup wraps them in `.buttons`, which has the gap. So the
  answers touched. The foot of the confirm dialog now has the gap and the wrap of Bulma's
  `.buttons` (`gap: 0.75rem`, `flex-wrap: wrap`). Measured in Chromium at 360 px: 12 px
  between the answers, and `[no] [cancelar] [sí]` stays on one line with 18 px to spare.
  The DOM did not change, so a test or a QA script that picks an answer sees no
  difference. `confirm_buttons_gap.test.js` holds the rule.

## 7.32.15 (2026-12-02)

- **The delete question of a treedb topic is the red one**
  (`C_YUI_TREEDB_TOPIC_WITH_FORM`, the editor of every app's treedb). A delete of a row,
  or of the selected rows, asks with `yui_shell_confirm_danger`: `[cancel] [delete]`,
  the delete button red, and the focus on cancel, so Enter deletes nothing. Up to
  7.32.14 it asked with `yui_shell_confirm_yesnocancel`, and its blue "yes" had the
  focus, so Enter deleted the records. The question says the same as before (what goes,
  and what is unlinked or detached with it). The question about unsaved changes, when a
  form closes, did not change. The keys are `delete` and `cancel`, which every app that
  mounts the editor already defines. `treedb_delete_question.wiring.test.js` holds it:
  only the red button publishes `EV_DELETE_RECORD`.

## 7.32.14 (2026-12-02)

- **The answers of a confirm dialog have the order of Android, iOS, macOS and GNOME:
  the answer that changes nothing on the left, the action on the right**
  (`yui_shell_confirm_yesno`, `_danger`, `_yesnocancel`). Up to 7.32.13 the action was
  the first button, on the left, and an operator asked on a phone why "accept" was not
  on the right. The order is now `[no] [yes]`, `[cancel] [delete]` and
  `[no] [cancel] [yes]`. With three answers, the order is the one of macOS, GNOME and
  Android: the other answer, then cancel beside the action. The DOM has the same order,
  so Tab follows what the eye sees. The other dialogs of gobj-ui (the forms of the
  schema editor, the popovers of the graphs) already had cancel on the left.
- **Escape gives the safe answer by name, not by place.** The button flagged `dismiss`
  is the safe answer (no, cancel, ok). Escape, the X, the backdrop, the browser's Back,
  a stop of the shell and a shell with no modal layer resolve with it. Up to 7.32.13
  they resolved with the last button. With the new order, the last button is the
  action, so the flag is what keeps Escape safe. The answers that each way gives did
  not change.
- **The red question opens with the focus on cancel** (`yui_shell_confirm_danger`). The
  focus went to the first button, which was the red one, so Enter deleted. The focus
  now goes to the primary (blue) answer. A dialog with no primary, the red one, puts the
  focus on the safe answer, so Enter never does the damage. In the other questions the
  focus stays on the action, as before.
- An app has nothing to do, unless a test or a QA script picks an answer by its
  position. Pick it by `data-modal-button-value`. The QA scripts of the applications and
  the tests of the SPA of a deploy center already do. `shell_confirm_order.wiring.test.js`
  holds the order, the answer of each way to close, and the focus. Reported from
  the SPA of a deploy center.
- Dependencies. The floors of `@antv/g` (^6.3.4), `@antv/g-canvas` (^2.2.3) and
  `@antv/g-plugin-dragndrop` (^2.1.4) bring `@antv/g-lite` 2.7.3 to the apps: the
  Canvas renderer restores the stroke width of a path after it draws text, and it
  releases the event paths of a destroyed canvas. Development: vite 8.4.1, vitest
  5.1.2, gobj-js 7.32.0. The lockfile has i18next 27.2.10 and terser 5.51.4
  (GHSA-6jpm-p5cq-9q44, a dependency of the build only). The peer floors did not move.

## 7.32.13 (2026-11-30)

- **The title of a confirm dialog keeps the case of its translation**
  (`yui_shell_confirm_ok`, `_yesno`, `_yesnocancel`, `_danger`). `.yui-confirm-title`
  had `text-transform: capitalize`, so every word started with a capital letter: "¿Ejecutar
  el paso del SDK en este nodo?" showed as "¿Ejecutar El Paso Del SDK En Este Nodo?". A
  title is a sentence in Spanish, and the English texts of the apps are sentences too
  ("Run the SDK step on this node?"). The rule is gone, and the translation decides the
  case. The text of the title did not change, so a test that reads it sees no difference.
  An app with a title key that has no translation now shows the key as it is written.
  `confirm_title_case.test.js` holds the rule. Reported from the SPA of a
  deploy center.

## 7.32.12 (2026-11-26)

- **The Preferences page marks a theme chosen on the toolbar** (`C_YUI_PREFERENCES`).
  With the page open, a theme changed on the toolbar left the Theme row marking the old
  one until the page was drawn again: the page followed `EV_LANGUAGE_CHANGED` only, and
  the shell has no event for the theme. It now watches `data-theme` with
  `yui_watch_theme()` and draws itself again on `EV_THEME`. Reported when the
  SPA of a deploy center moved to the page.

## 7.32.11 (2026-11-26)

- **A Preferences page for every app** (`C_YUI_PREFERENCES`, `yui_preferences.js`). It
  shows three rows in one box headed "Appearance": Theme (light, dark), Language (the
  app's languages, each in its own words, with its `lang`) and Navigation (stacked
  strips, back to parent, breadcrumb). The app registers how it reads and changes its
  theme and its language with `yui_preferences_setup()`, and mounts the page at
  `/preferences`. An app with fields of its own draws the same rows with the parts
  (`yui_pref_header`, `yui_pref_box`, `yui_pref_field`, `yui_pref_segment`,
  `yui_pref_appearance_fields`, `yui_pref_apply`). It is the page of gui_agent, made
  common: up to 7.32.10 each app had its own, with other rows or none.
- **The navigation mode is the reader's, for the whole app**: `yui_shell_nav_mode()` and
  `yui_shell_set_nav_mode()`, kept in this browser. The second publishes
  `EV_NAV_MODE_CHANGED`, an optional event of the shell (delivered only to a subscriber
  that declares it). A `C_YUI_NODE` root with no `nav_mode` of its own follows it, and
  draws its path again when it changes. The default of the attr is now `""` (follow).
  It was `"stack"`, which is also the default of the preference, so a tree that
  declares nothing draws as before until the reader chooses. `yui_node_set_nav_mode(root,
  "")` makes a root follow again, and `yui_node_nav_mode()` answers the mode the tree
  draws in. Up to 7.32.10 each app kept its own mode and handed it to its trees.

## 7.32.10 (2026-11-26)

- **The json viewer folds its tree one level at a time** (`C_YUI_JSON`). Two buttons
  stand beside "expand loaded" and "collapse all", with the tree-box icons of the icon
  rule. `+` (`EV_EXPAND_LEVEL`, `yi-square-plus`) opens every loaded container of the
  shallowest level that still has one closed. `-` (`EV_COLLAPSE_LEVEL`, `yi-square-minus`)
  closes every container at the deepest level open in sight, and every container under
  it. From a closed document, one press of `+` shows the fields of each entry, with their
  own containers closed. Up to 7.32.9 the reader opened everything or one row at a
  time. The keys are `expand one level` and `collapse one level`, the keys of the treedb
  graph's stepper: every app of the deploy round defines them. Asked for on the json
  popup of a treedb cell.

## 7.32.9 (2026-11-26)

- **The icons of a window's title bar and of a dialog's header are the size of the
  toolbar's icons**: `YUI_TOOLBAR_ICON_SIZE` (1.25rem). In `C_YUI_WINDOW` this is the
  title icon, and the minimize, maximize and close glyphs, which are drawn in a box of
  that size. In a dialog of the shell (`yui_shell_show_modal()` with `dialog: true`) this
  is the back arrow and the close. A json cell of a treedb table opens in a window on a
  desktop and in such a dialog on a phone, and the 20px toolbar of the json viewer sits
  right under either header. Up to 7.32.8 the title icon and the dialog's glyphs took the
  16px of the title. The window's glyphs were drawn in a 15px box: close 7.5px, maximize
  8.8px, minimize 9.4px. Now they are 10, 11.7 and 12.5px. No header changes its height:
  the title bar is still 35px and the dialog header 49px, measured in the demo against
  7.32.8. On a phone the window glyphs were 18px, and they are now 20px like on a
  desktop. The dock of windows keeps its compact chips.

## 7.32.8 (2026-11-26)

- **`C_YUI_NAV` no longer imports the toolbar.** `yui_toolbar_icon()` and
  `YUI_TOOLBAR_ICON_SIZE` live in `yui_toolbar_icon.js`, a module with no
  i18n key and no CSS. `yui_toolbar.js` exports them too, so an existing
  import keeps working. In 7.32.7 the nav imported them from
  `yui_toolbar.js`. Then `validate-locales` asked every app that mounts a
  nav for the keys of the toolbar's scroll arrows ("scroll left", "scroll
  right"). The build of two apps and of the project template failed on
  them.

## 7.32.7 (2026-11-26)

- **The icons of the tabs and of the menu entries are the size of the
  toolbar's icons**: `YUI_TOOLBAR_ICON_SIZE` (1.25rem). This applies to
  the tabs, the menu entries and the back arrow of `C_YUI_NAV` (vertical,
  drawer, submenu, accordion, tabs, backbar), and to the topic tabs of
  `C_YUI_TREEDB_TOPICS`. Up to 7.32.6 they took the size of their text,
  16px. Right under a toolbar of 20px, their icons looked smaller. No row
  changes its height: a tab is still 42px and a menu entry 40px. The icon
  bar and the cards keep their own sizes, and the close mark of a tab
  keeps the size of its text. Reported on the treedb editor of
  `gui_treedb`.
- **`yui_toolbar_icon()` marks its glyph `aria-hidden`**. The glyph is
  decoration, and the control around it carries the name.

## 7.32.6 (2026-11-25)

- **The paginator takes one line on a phone** (`tabulator.css`). At the
  mobile width of Bulma (768 px and less), First, Prev, Next and Last show
  the icons of the period navigator (`|<  <  >  >|`), the label "Rows per
  page" is hidden, and only the current page of the numbered pages shows.
  Each button keeps its name as `title` and `aria-label`. Up to 7.32.5 the
  words took three lines of the footer on a 390 px phone. Every table of an
  app that imports `tabulator.css` gets it.
- **Every icon is 1em tall** (`yui_icons.css`). A glyph that is wider than
  tall gets a box as wide as it is: 1.125em for a viewBox of 576 x 512,
  1.25em for 640 x 512. Up to 7.32.5 every box was a 1em square, and such a
  glyph was drawn smaller to fit: `yi-code` at 80% of the height of the
  others, `yi-file-csv` at 89%. A row of tool buttons showed icons of three
  sizes. A Bulma `.icon` grows to hold the wider glyph, and a user icon
  (`yi-u-*`) gets the box of its viewBox, up to 1.25em
  (`svg_icon_width()`).
- **The paginator's icons are the size of the toolbar's**:
  `YUI_TOOLBAR_ICON_SIZE` (1.25rem), in a 2rem button. Their masks are
  custom properties of `yui_icons.css` (`--yi-backward-step`,
  `--yi-chevron-left`, `--yi-chevron-right`, `--yi-forward-step`), which
  the classes of the same icons read too.

## 7.32.5 (2026-11-25)

- **The row count takes the plural of its number**: "1 fila", "13 filas",
  "12 / 27 filas". The standard table (`yui_table_paging()`) and the treedb
  topic table ask i18next for `"rows"` with the count. An app that defines
  `"rows_one"` gets the singular. One that does not gets `"rows"` for every
  number, as before. Up to 7.32.4 one row read "1 filas". Reported when the
  GUI of a deploy center moved to the table rule: its own counter had a
  plural.

## 7.32.4 (2026-11-25)

- **The treedb topic table has a header filter on every column of data**
  (`C_YUI_TREEDB_TOPIC_WITH_FORM`). Up to 7.32.3 a document (`dict`, `list`,
  `blob`, `coordinates` and the other JSON types), a hook, a file reference
  and a time had none. A document, a hook and a file are searched as their
  JSON text. A time is searched as the date that the cell shows, in the
  language of the app. An image, a color and an icon are searched as their
  name. A drawn user icon (`svg`) still has no filter.
- **With a filter on, the row count says both numbers**: the rows that the
  filter leaves and the rows that the table holds ("12 / 27 rows"), in the
  standard table (`yui_table_paging()`) and in the treedb topic table. The
  apps kept a status line under some tables for that, and the count of the
  table now replaces it.

## 7.32.3 (2026-11-25)

- **`yui_text_filter(text_of)`** (`yui_table_standard.js`): the header filter
  of a column whose cell shows something else than its value, for example a
  boolean drawn as "enabled" or a time drawn as a date. It compares the text
  that the row shows. A plain text filter compares the value, so "enabled"
  found nothing in a column of `false`.

## 7.32.2 (2026-11-25)

- **`yui_tree_filter(text_of)`** (`yui_table_standard.js`): the header filter
  of a column of a tree table (`dataTree`). A row passes when its own text
  holds the term, or when the text of one of its descendants does. Tabulator
  filters a tree from its roots, and with a plain filter a parent that fails
  hides the children that match.
- **The table rule says more about its exception** (README, "Conventions"):
  the filters of the timeranger2 tables are the ones that the backend can
  apply, or they filter the page that is loaded. The live view of a topic
  has no pages.

## 7.32.1 (2026-11-25)

- **A rule for the tables of the admin views, and a module that applies it**
  (README, "Conventions": *A table: a filter on every column, the paginator
  always, the toolbar in one row*). Each column of data has a header filter.
  The footer shows the paginator at all times. The table holds every row in
  the browser. Each toolbar above it is one row that scrolls sideways. The
  records of a timeranger2 topic are the one exception to "every row": they
  page from the backend.
- **New module `yui_table_standard.js`**: `yui_table_paging()` (local
  pagination, 25 rows to a page, the sizes 25, 50, 100 and All, and the row
  count in the footer), `yui_table_filters(columns)` (a text box or a
  three-state tick on each column of data, `headerFilter: false` to leave a
  column out) and `yui_table_wire(table, t)` (the name and the ✕ of each
  filter box, on each build of the columns).
- **The treedb topic table shows its paginator also when all the rows fit
  in one page** (`C_YUI_TREEDB_TOPIC_WITH_FORM`). Up to 7.32.0 it hid the
  page buttons when all the rows fit, and the whole paginator when the topic
  was smaller than the smallest page size. The classes `yui-single-page` and
  `yui-no-paginator` are gone.
- **The toolbar of the treedb topic table is one row** that scrolls
  sideways with arrows (`yui_toolbar()`). Up to 7.32.0 it wrapped into two
  rows on a phone: the record buttons, then the search with the tools. The
  search box now has a fixed width (12rem).
- **The Tabulator locale of `yui_tabulator_lang()` carries
  `pagination.counter.rows`**, from the key `"rows"`. An app that mounts
  `yui_tabulator_i18n.js` must define the key. Every app that shows a treedb
  table has it already.

## 7.32.0 (2026-11-24)

- **`C_YUI_TREEDB_TOPICS` shows the topics in alphabetical order**: the
  cards, the tabs and the routes it gives to the site map. Up to 7.31.8 it
  used the order of the `descs` answer, and the backend does not send the
  topics in the same order on each load. The system topics (`__*__`) come
  first, because `_` sorts before the letters. The version number follows
  the SDK, 7.32.

## 7.31.8 (2026-11-21)

- **`fmt_date_time()` builds one formatter for each language and time zone**,
  and keeps it. Up to 7.31.7 each call built a new `Intl.DateTimeFormat`. A
  filter over a time column calls it once for each row on each key: over
  10 000 rows a key took 350 ms, and takes 16 ms now (node 24). The text is the
  same. A new language or a new time zone gets a new formatter at once.
- **A click on an edge of the JSON graph (`C_YUI_JSON_GRAPH`) draws only that
  edge and its two cards**, as the schema graph and the treedb graph do. The
  edge gets the G6 state `lit`, and the two cards get new html. Up to 7.31.7
  each click, and each click that put the edge out, built the whole drawing
  again and ran the layout again. A fold, a find or a theme change still
  builds it again, and the edge stays lit. A card edge now has an id of its
  own (`je-<child card id>`).

## 7.31.7 (2026-11-20)

- **Icon `yi-qrcode`** (FontAwesome Free 7.3.1, solid `qrcode`): a QR code,
  for a control that prints or reads one -- the label of a box, which carries
  its identity for a reader to scan. An application had to define it in its
  own stylesheet.

## 7.31.6 (2026-11-17)

- **The treedb views show a topic by its own name, untranslated**
  (`C_YUI_TREEDB_TOPICS`: the tab, the card, the info panel's title;
  `C_YUI_TREEDB_TOPIC_WITH_FORM`: the dialog that asks which linked topic to
  open, and the parent-filter chip). Those five places passed the name through
  `t()` while the card's relations, the window titles and the graph showed it
  raw, so an app with `places: "sitios"` in its locale showed a tab `sitios`
  next to a topic called `sites`, and a card `sitios` whose children were
  listed as `places`. A topic name is the schema's identifier: an admin view
  shows it as it is. The five functions leave `I18N_KEY_FUNCTIONS`.
- **`deploy-round`: `insecure_urls`** in a consumer of the manifest, read back
  like `urls` but with `curl -k`: a box served by IP with a self-signed pair of
  its own cannot be read back with the certificate checked, so it was left out
  of the round, and its SPA stayed behind unnoticed.

## 7.31.5 (2026-11-16)

- **The JSON graph (`C_YUI_JSON_GRAPH`) lights an edge on a click**, as the
  schema and treedb graphs do: the line in amber with a halo, its two cards
  ringed, and the row of the parent's key it leaves from washed. A second
  click, a canvas click, a fold that takes its child card away or a new
  document puts it out. Its edges are drawn 1.6px (1 before) and take a click
  7px either side of the line.
- **It has a minimap** from `minimap_min_nodes` cards on (new attribute,
  default `10`), the library's, its blocks in each card's colour.
- **It zooms out to 2%** (the floor was 10%): a document of a few hundred cards
  did not fit, and *Fit* stopped with most of it off screen.

## 7.31.4 (2026-11-16)

- **The treedb graph (`C_G6_NODES_TREE`) draws its edges as before 7.31.3**:
  1.6px, 2px for a tree link, 3px lit. Only its wider click area stays
  (`increasedLineWidthForHitTesting: 14`, not drawn). Its lines had the right
  width; the thin ones were the schema graph's, which keeps its 2px.

## 7.31.3 (2026-11-16)

- **An edge is easier to click**, in the schema graph (`C_YUI_TREEDB_SCHEMA`)
  and in the treedb graph (`C_G6_NODES_TREE`). It answers a click some 7px
  either side of its line (`increasedLineWidthForHitTesting: 14`; G6's default
  adds 2px), and it is drawn wider: 2px in the schema graph (1.2 before), 2px
  and 2.5px for a tree link in the treedb graph (1.6 and 2 before); a lit edge
  4px (3 before). A width a user chose for an edge in the treedb graph is kept.

## 7.31.2 (2026-11-16)

- **A click on an edge lights it, with its two ends**, in the schema graph
  (`C_YUI_TREEDB_SCHEMA`) and in the treedb graph (`C_G6_NODES_TREE`). The line
  takes a `lit` state in the amber of the find (one per scheme, `#f0a020` dark,
  `#b45309` light) and its two cards are painted with it; in the schema graph
  the hook row and the fkey row the line joins are washed too, so a line says
  which two fields it ties. A second click on the same edge, or a click on the
  canvas, puts it out; a theme switch keeps it lit. In the treedb graph a lit
  edge and a find are kept apart (one does not erase the other), and in
  `edition` a click still SELECTS the edge, with its own ring and buttons, and
  lights nothing (entering edition puts a lit edge out). `EV_EDGE_CLICKED` is
  still published to the host as before.
- **The schema graph has a minimap**, always: a schema of more cards than the
  screen holds is the usual case. The library's (`yui_graph_minimap.js`), its
  blocks in each topic's colour.
- **The treedb graph shows its minimap from 10 nodes** (`minimap_min_nodes`,
  of `C_G6_NODES_TREE` and `C_YUI_TREEDB_GRAPH`), not 30: a row of 26 cards
  already ran off both sides of the screen with no minimap to say where the
  rest were. A host that set the attribute keeps its own number.

## 7.31.1 (2026-11-15)

- **A table's footer wraps when it does not fit** (`tabulator.css`). Tabulator
  keeps its footer on one line (`white-space: nowrap`), so on a 412px phone the
  paginator of a treedb topic (552px: page size, First, Prev, the pages, Next,
  Last) ran off the screen and its buttons on the right could not be reached.
  The row count and the paginator may now take two lines, and the paginator's
  pieces wrap between them, each one whole. A wide screen still shows one line.

## 7.31.0 (2026-11-13)

The number of SDK 7.31, and the peer floors raised to what is published today. No
change of code in `src/`.

- **BREAKING (a consumer on i18next 26): the peer floor of `i18next` rises to
  `^27.1.1`.** i18next 27 changes defaults this library does not rely on:
  `fallbackLng` is `false` instead of `['dev']` (nobody here had a `dev`
  catalog, so a missing key still shows the key), an empty translation falls
  back instead of rendering empty (no catalog of the library or of its apps
  holds a `""`), codes without a region get canonical casing (`en`, `es`
  already are), and a language code that looks like markup or a path is
  refused unless it is listed. The library reads only `i18next.t`,
  `i18next.language` and `i18next.options.debug`. `initImmediate`, which the
  apps pass, was already ignored by i18next 26 (`initAsync` replaced it in 24);
  with the catalogs in `resources` the init is synchronous on both. Raise
  i18next to `^27.1.1` in the same change as this version, and keep it in the
  `resolve.dedupe` list.
- **The other peer floors**: `@yuneta/gobj-js` `^7.30.0`, `@antv/g6`
  `^5.1.1`, `maplibre-gl` `^6.18.0`, `tabulator-tables` `^6.7.1`,
  `tom-select` `^2.7.0`, `vanilla-jsoneditor` `^3.13.1` (its own dependencies
  only; the lockfile takes `fast-uri` 3.1.9, out of its advisory).
- Development tooling: vite ^8.3.8, vitest ^5.1.0, jsdom ^31.0.1;
  `serialize-javascript` out of its low advisory. The test-app takes the same
  ranges. 1979 tests pass.

- **The lockfile and the test-app on `maplibre-gl` 6.18.0.** No release: the
  peer floor stays `^6.14.0`. 6.18.0 lists no breaking change: it adds
  layer-blend properties, changes the rotation inertia to match
  maplibre-native, and fixes a map that jumped when dragged or zoomed past
  the identity projection, `setMaxBounds` not firing move/zoom events, and an
  icon fitted to its text that grew its padding. `map._locale` is still the
  map's table (`relocalize_maplibre`); the cooperative-gesture handler now
  keeps the table the map was BUILT with, which changes nothing here: it
  writes its notice once, at construction, and `relocalize_maplibre`
  rewrites that DOM itself. The worker loading and the file names in
  `dist/` are unchanged. The test-app emits `maplibre-gl-worker-6.18.0.js`
  alone (519 KB). 1979 tests pass.

- **The lockfile and the test-app on `maplibre-gl` 6.17.0.** No release: the
  peer floor stays `^6.14.0`. 6.17.0 lists no breaking change for this
  library: the camera internals it removes (`_moving`, `_easeId`, a writable
  `map.transform`) are not used here, and `map._locale` (read by
  `relocalize_maplibre`) is still there. It fixes camera movements started
  inside other movements, a layer added with `addLayer` that drew nothing
  beyond its source's `maxzoom`, and symbol text on iOS 15. The worker is
  started as before on an https page with `setWorkerUrl`; only a page with an
  opaque origin (`file://`, a sandboxed iframe) now starts it from a `data:`
  URL. The test-app emits `maplibre-gl-worker-6.17.0.js` alone (520 KB).
  1979 tests pass.

## 7.30.0 (2026-10-31)

The number of SDK 7.30: no change of code over 7.29.8. `fast-uri` raised in the lockfile.

## 7.29.8

- **Tests: four rules of the treedb fold model are tested, each with a
  mutant that the tests of 7.29.7 let pass and these fail.**
  - **A record whose only parent is an `extended` topic is a root:** the
    test record named a `group` that `devices` had no fkey column for, so
    the ref was never read. `devices` now has the column, and a model that
    takes the `extended` parent fails the case.
  - **A tie between hierarchical topics goes to the first in schema
    order**, and **of two topics marked `main_topic`, the first wins**.
  - **A multivalued fkey names a parent in every element**, not only in
    the first.
  - A hook that holds the children of two topics gets a case of its own.
    A fkey column answers to one hook of one topic (the treedb refuses a
    second), so a record that can hang from two topics has a column for
    each; the comment of `parents_of()` says so.
  - "Hiding a topic in the middle" hides `devices`, between `sites` and
    `notes`: a note on a device alone becomes loose, a note on a device and
    a site stays under the site. The cases that hide `owners` and `sites`
    are a test of their own.
- **README:** the parent-filter chip of the example reads "filtered by
  sites north". The dev-panel copy test uses `sites`, `owners` and
  `devices`. The 7.29.7 section says that the layout tests keep short ids of
  their own.
- Published files: the comment of `parents_of()` in
  `src/treedb_fold_model.js` and the README; no code change.

## 7.29.7

- **The treedb example is an inventory on two axes.** `sites` (where a
  thing is) and `owners` (who owns it) are two self-referent trees, and a
  device hangs from its site AND its owner; `notes` hang from a site or a
  device, and `groups` is a lookup with hooks and no fkeys. The fold-model
  tests keep every case they had: the two-parent record, the second
  hierarchical topic, loose records and the records that follow them, the
  shallowest level of a record reached twice, the hook order of the pills.
  The README and the comments of `treedb_fold_model.js` and
  `treedb_layout.js` use the same names; the layout tests keep short ids of
  their own. No code change.
- **README: the hierarchical topics of the SDK's treedbs** are `roles`,
  `realms` and `client_groups` (the MQTT broker's); the controlcenter's
  treedb has none.
- **Comments and examples without figures or app vocabulary.** The comment of
  the treedb graph's first layout gives no figure; `yi-bolt` and
  `yi-droplet` are for electricity and water; the `validate-locales`
  example key is `app_title: "dashboard"`.
- **CHANGELOG:** the sections of earlier versions describe their examples
  without ids those versions did not carry.

## 7.29.6

- **The treedb examples are an inventory of sites and devices.** The
  fold-model tests, the README and the comments of `treedb_fold_model.js` and
  `treedb_layout.js` use generic topic names, with `sites` as the
  self-referent tree and `models` and `groups` as lookups; the window-title
  example names a generic topic; the comment of `yi-server` says what the
  icon stands for. No code change.

## 7.29.5

- **Example ids.** The README, the comments and the tests use
  `db_history^7301`/`7302` and `gate_probe^7701`, and the untranslated strip
  example reads `main database`. No code change.

## 7.29.4

- **The CHANGELOG states each rule, and the demo calls its buildings
  `building1`/`b1`.** No library code change.

## 7.29.3

- **Example wording.** The folded-graph pill reads `▸ devices 200` /
  `▾ devices 24/200`, like the site with two hundred devices it illustrates,
  and the landing-page note gives no record count; the level under a site is
  a `building` everywhere, and the test-app tree says *North
  building* / *South building* and *Meter N* in English and *Edificio norte* /
  *Edificio sur* and *Medidor N* in Spanish; the tests and examples use
  generic yuno ids and ports; and a dead commented-out device image in
  `c_yui_map.js` is gone. No library code change; the test-app labels change.

## 7.29.2

- **Examples and wording.** The CHANGELOG, the README, the comments and the
  tests say what each version changed; the example yuno of
  `open_gobj_tree_view()` has a generic id, the shared package of the
  `validate-locales` example is `../shared-gui`, the folded-graph example is a
  site with two hundred devices, and the trees and figures of the tests are
  generic (`region -> north/south -> site`). No code change.
- Development install on `@yuneta/gobj-js` 7.29.1 (the range is unchanged).

## 7.29.1

- **Source comments, tests and the CHANGELOG name what was fixed.** No code
  change.

## 7.29.0

- **The README, the package description, the source comments, the tests,
  the docs (`ROUTING.md`, `SHELL.md`) and the demo name the applications
  built on the library by their role.** `test-app/deploy.sh` takes its host
  from `DEMO_SSH_HOST` (it exits 2 without it); one i18n key of the demo
  changed in every locale. No code change. The number follows the SDK's
  minor (7.29).
- Development install on `@yuneta/gobj-js` 7.29.0 and i18next 26.5.11 (the
  ranges are unchanged).

## 7.28.3

- **`yi-file-excel`** (FontAwesome Free 7.3.1, solid): a table exported as
  a spreadsheet workbook, beside `yi-file-csv` and `yi-file-code` -- the
  three exports of app B's summary of devices, one icon per format.

## 7.28.2

- **Two icons for two more export formats: `yi-file-image` and
  `yi-file-pdf`** (FontAwesome Free 7.3.1, solid), beside `yi-file-csv` and
  `yi-file-code`. A window that exports its charts as an image and as a
  document needs one icon per format: three downloads drawn with the same
  arrow are three equal buttons once the labels hide on a phone.

## 7.28.1

- **A vertical axis of a chart is as wide as its labels**
  (`yui_uplot_axis_size()`, set by `yui_uplot_axes()` on every Y axis the
  host did not size). uPlot gives a Y axis a fixed 50px, so any value past
  five digits was cut at the left edge: `150,000` read `,0,000` in the
  live charts of gui_agent at 35,000 msg/s. The size is the longest label
  measured in the axis's own font plus its ticks and gap, never under
  50px, and settles after uPlot's first cycle. An axis the host sized
  (`size`) and the X axis are left as they were.

## 7.28.0

The number follows SDK 7.28 (rule: when the SDK's minor moves, the next
release takes it). Every app takes the licenses plugin with it.

- **dev:** `@yuneta/gobj-js ^7.28.0` (the peer floor stays `^7.26.3`).
- **`vite-plugin-yuneta-licenses.js`: an app's bundle goes out with the
  licenses of what it carries.** `yunetaLicensesPlugin()` writes
  `dist/licenses.txt` at build time: every package with code in the bundle,
  its version, declared license and source url, and the text of its
  `LICENSE` / `NOTICE` / `THIRD-PARTY-NOTICES` files -- so the attribution of
  the Font Awesome icons of `yui_icons.css`, which no minifier kept (Vite 8
  drops even `/*!` comments), reaches every app. Exported as
  `@yuneta/gobj-ui/vite-plugin-yuneta-licenses.js` and shipped in the
  tarball. Tried on app A's build: 63 packages listed.
- **`LICENSE`, `THIRD-PARTY-NOTICES` and `CONTRIBUTING.md`.** The package
  was published with no license (`npm view @yuneta/gobj-ui license`
  answered nothing): `package.json` says MIT and `LICENSE` carries it
  (Niyamaka 2020-2021, ArtGins 2024-2026). Most icons of
  `src/yui_icons.css` are paths of Font Awesome Free, under CC BY 4.0,
  which asks for attribution: it is in the header of the file and in
  `THIRD-PARTY-NOTICES`, which the package now ships. `CONTRIBUTING.md`
  says how to contribute and asks for the CLA of the Yuneta projects.
- **The lockfile and the test-app on `maplibre-gl` 6.16.0.** No release: the
  peer floor stays `^6.14.0`. 6.16.0 lists no breaking change; it adds
  `setMaxBounds` on one axis and `transformStyle` in the `Map` constructor
  (neither used here), and fixes a map that shrinks to one stretched pixel
  when it resizes after the WebGL context is lost (a mobile browser coming
  back from the background), and maps that stop loading after iOS shuts down
  their workers. The test-app emits `maplibre-gl-worker-6.16.0.js` alone
  (519 KB). 1957 tests pass.
- Development dependencies refreshed within their majors: the peers installed
  for the tests, i18next 26.5.6 and tabulator-tables 6.7.1, and the test-app's
  ranges with them (plus `@rollup/plugin-terser` `^1.0.2`). Nothing in them
  changes how the library works: i18next 26.5.5/26.5.6 deep-copies the store
  of `cloneInstance({forkResourceStore: true})` and keeps literal a
  `{{placeholder}}` inside an unescaped `{{- var}}` value (neither is used
  here); Tabulator 6.7.1 fixes Enter moving two rows with `selectableRange`
  (not used). The peer floors stay where they are. No published code changes,
  so there is no release. 1957 tests pass.

## 7.27.34

- **A gclass viewer no longer stays locked when a newer set overtakes the
  read it waits for.** 7.27.33 unlocked the viewer only with the answer of
  the set it waited for, and gui_agent replaces the pending read of a gclass
  with the read of a newer set of that gclass: with the viewer of `C_TCP`
  waiting for the yuno's read of a set of the yuno's scope, a gobj set on
  the root's card before that read took its place, and the viewer stayed
  disabled until reopened. A newer set of the gclass the viewer waits for
  now moves its wait to the newer number.
- README: a code block of the remote tree section was closed on the line of
  the next paragraph, so CommonMark read three paragraphs and the
  `open_gobj_tree_view()` entry as code.

## 7.27.33

- **A gobj tree named with a `~`, a `%` or a `.` finds its canvas again.**
  `C_YUI_GOBJ_TREE_JS` named its canvas mount after the gobj and found it
  with `querySelector("#" + id)`. gui_agent 0.29.106 names its tree window
  `<node>~<key>`, percent-encoded: the `~` is a CSS combinator, so the
  lookup answered null -- every open logged *"no canvas mount, the graph
  will never resize"* and the canvas never followed the window -- and a `^`
  in the node or the key (`%5E`) made the selector INVALID, so
  `querySelector()` threw out of `mt_start` and out of the host's action,
  leaving the window behind: every later open of that card was *"service
  ALREADY registered"*. A `.` (allowed in a node or a key) already broke it
  before. The same lookup in `C_YUI_JSON_GRAPH` (which threw from
  `mt_create`), `C_YUI_FSM_GRAPH`, `C_YUI_TREEDB_GRAPH` and
  `C_YUI_TREEDB_TOPIC_WITH_FORM` goes by id now, with no selector. New
  module `src/yui_selector.js`: `find_by_id($root, id)` and `css_string(v)`
  (a value quoted for an attribute selector). Every attribute selector built
  from data uses it: `C_YUI_FORM` (the pkey, a nested table's field),
  `C_YUI_SCHEMA_EDITOR` (a change put back), `C_YUI_SHELL` (a toolbar
  item's icon and badge), `C_YUI_TREEDB_TOPICS` (a topic's tab and card),
  `C_YUI_NAV` (its own escaper, which missed a newline, is gone) and the
  card anchors of the gobj tree and the json graph (`CSS.escape()`, which
  does not exist in node). README, Conventions: *Data never goes into a CSS
  selector as it is.*
- **The schema graph pans under a finger when it is the first graph of the
  page.** `C_YUI_TREEDB_SCHEMA` has `drag-canvas` in its behaviors but
  applied only the pinch patch, so as the first graph of a page it kept
  G6's own `drag-canvas` (which reads `movementX`, 0 on a touch screen). It
  applies both now, as the other four graphs do; a test mounts each graph
  alone on a fresh page and checks both.
- **Remote gobj tree: an answer says which set it follows (`set_id`).**
  Every `EV_SET_TRACE_LEVEL` carries a new `set_id`. A host that echoes it
  -- in the tree and trace info it reads after the set, and in the answer of
  an `EV_TRACE_INFO_WANTED` that carried one (the viewer's own read after a
  set of the yuno's scope), with `set_id: null` in every other answer --
  makes a read asked BEFORE a set, answered after it, unable to unlock what
  the set locked. Before, the card's own read answered after a tick
  unlocked the block, the gclass viewer and the set in flight, and showed
  the levels from before the set, enabled, for one round trip. A host that
  leaves `set_id` out of its answers is matched by gclass, as before: no
  host has to change (gui_agent echoes it from its next version). README,
  the remote table.
- **Development dependency:** `jsdom` `^30.1.3`, for the test that mounts
  the views in a DOM whose `querySelector()` throws on an invalid selector,
  as a browser's does (the suite's document double does not).

## 7.27.32

- **No more "has been registered before" warnings in the console.** gobj-ui
  replaces G6's built-in `drag-canvas` and `zoom-canvas` on purpose (the
  touch support of 7.23.9), and G6's `register()` warns whenever a type is
  registered again -- twice on every page load, in every app that draws a
  graph, and the gui_agent QA failed on them every run. The replacement is
  now written into the live registry G6 hands out (`getExtensions()`), and
  checked with `getExtension()`: if a later G6 handed out a copy, the
  replacement would go through `register()` and its warning instead of
  being lost. New module `src/g6_replace_behavior.js`.

## 7.27.31

**Fixes of 7.27.30.**

- **A gclass viewer reopened while a set of its gclass is in flight opens
  locked again.** 7.27.30 cleared the viewer's lock when a viewer was
  opened, and the lock no longer came from the tree-wide "a set is in
  flight" flag, so the card's gclass button pressed during a set of that
  gclass opened a viewer with its boxes enabled and the levels from before
  the set, until the answer came (up to 7.27.29 it opened locked). The tree
  now remembers the last set in flight (the host answers only the last one)
  and a viewer opened before its answer is locked by the same rule as an
  open one: a set of its own gclass, or of the yuno's scope (then it waits
  for the yuno's answer and then for its own). Only that answer unlocks it.
- **A `C_YUI_NODE` tree stays on its path when a route of another stage
  changes.** The root compared only the `base` of the shell's
  `EV_ROUTE_CHANGED`, so with a second stage (SHELL.md §3, `right` as a
  secondary stage) a route of that stage sent the main stage's tree to
  `ST_OFF` and emptied it, while the shell kept it on screen. The root now
  remembers the stage of its own route and ignores the routes of another
  stage. A route of its own stage takes it off the path as before, and the
  showing that follows tells the content `EV_VIEW_SHOWN` once.
- **README "Releasing":** the demo paragraph is together again, and it says
  that the demo is the one app without a lockfile in git, on purpose (its
  gobj-ui and gobj-js are `file:` links to the working trees).

## 7.27.30

**Fixes of 7.27.21-7.27.29.**

- **Development dependency:** `@rollup/plugin-terser` `^1.0.2`.

- **A `keep_alive` `C_YUI_NODE` tree tells its content once, not twice.** When
  the shell showed such a tree again, every node on the path came back from
  `ST_OFF` with the shell's `EV_ROUTE_CHANGED` and told the content on screen
  (`EV_VIEW_SHOWN {route}`), and then the shell sent its own `EV_VIEW_SHOWN` to
  the root, which handed it down to the same content. A view that asks for its
  data when shown took the second one as an action in progress (app B's
  accounts view: "action in progress, wait" during the whole load).
  `C_YUI_NODE` no longer declares `EV_VIEW_SHOWN`, so the shell skips it, and
  the node's own route change is the one delivery: the tip's content, a
  content deeper down, and a `C_YUI_SERVICE_VIEW` content (which hands it on)
  are each told once per showing, with kw `{route}`. Nothing sends
  `EV_VIEW_SHOWN` to a node any more; a host that did would now get *"Event
  NOT DEFINED"* (none of the known apps does).
- **The gclass viewer is no longer left locked by another gclass's set.**
  The remote gobj tree locked an open gclass viewer for every trace set, of
  any gclass, and only the answer for the viewer's gclass unlocked it: with
  the viewer of `C_TCP` open, a level ticked on the card of `C_YUNO` left its
  boxes and its remove button disabled until it was opened again. With a set
  of the yuno's scope, an answer for a third gclass that arrived first also
  dropped the viewer's request for its own levels. Now the viewer is locked
  only by a set that moves what it shows (its own gclass, or the yuno's
  scope), the tree remembers which answer it waits for, and only that one
  unlocks it (after a yuno set: the root's answer, then its own, asked for
  then).
- **The gobj tree's saved camera comes back where it was, at any zoom.** It
  saves G6's `getPosition()` and gave it back to `translateTo()` as it came,
  but in G6 5.x the two are each other's inverse only at zoom 1
  (`getPosition()` = C/Z − P, and `translateTo(T)` leaves P = C − T/Z). At
  0.8 the view came back shifted, more on every close and open; at 0.3 the
  check that refuses a camera showing no card made the same mistake, refused
  a good camera ("the saved view shows none of the N gobjs") and framed the
  tree again at 1:1. The restore now translates to T = (S + C)·Z − C, and the
  check puts a card at (n + S)·Z. The stored format does not change, so a
  camera saved by an earlier version comes back right too.
- **The gclass viewer's counted words change language.** 7.27.27 took the
  key off "N instances", the machine's "N states · N events" and "show all
  N" (with its `title` and `aria-label`) so that `refresh_language()` would
  not write the bare word over the count; only a re-render changes them, and
  nobody sent `C_YUI_GCLASS` the language switch (`open_gclass_view()`
  creates it with no subscriber, and the gobj tree does not forward it). It
  now subscribes to the shell's `EV_LANGUAGE_CHANGED` in `mt_start` and drops
  it in `mt_stop`, as `C_YUI_JSON` does, and hands it on to the machine's
  graph when that is built.
- **`yui_update_watch_language_changed()`: the update bar on the login
  changes language.** `C_YUI_UPDATE_WATCH` re-translated its bar only with
  the live shell's `EV_LANGUAGE_CHANGED`, and on the login there is no shell,
  so the language buttons of the login screens never reached it (7.27.29 said
  the bar covers the login; its language did not). The new export, from
  `src/c_yui_update_watch.js` and the package index, sends
  `EV_LANGUAGE_CHANGED` to every live watch, through its FSM. An app calls it
  from its login language switch, after switching its i18next:
  `yui_update_watch_language_changed()` (or `(gobj)`, the gobj that switched).
  Calling it with a shell up too is harmless. `EV_LANGUAGE_CHANGED` is now
  listed as an input event of the watch.
- Tests: the update watch's "offline asks nothing" was claimed and never
  run (vitest has no `navigator.onLine`, so the guard was never reached).
  `navigator.onLine` is stubbed now, and two cases pin it: offline asks
  nothing, not even forced, and the `online` event asks at once, inside
  `min_interval_ms`.

## 7.27.29

- **`C_YUI_UPDATE_WATCH`: "a new version is available".** Every route of the
  SPAs is a hash, and neither a login nor a logout reloads the page, so a tab
  opened before a deploy ran the old bundle until somebody reloaded it by
  hand. A fix seemed not to work, and an old page broke the first time it
  opened a lazy chunk that the deploy had removed. The new service compares
  the page's build with the one the server hands out (the page fetched again,
  `no-store`) and shows a bar with the new version, a reload button and a ✕.
  It asks at start, when the tab comes back or the window gets the focus
  (60 s minimum), when the browser is online again, when a lazy chunk fails
  (`vite:preloadError`), every hour (a user-approved exception to *no
  polling*, for screens that never get the focus), and when the app sends
  `EV_CHECK_BUILD`, which every app does on its backend's `EV_ON_OPEN`. A
  rollback takes the bar away again, and the ✕ hides it for that build only.
  `before_reload` lets a host veto the reload, and `EV_NEW_BUILD` /
  `EV_BUILD_CURRENT` are published to optional subscribers. It is created
  outside the shell, so it also covers the login, and its bar follows the
  shell across a logout. New consumer i18n keys: `new version available`,
  `reload`.
- **`yunetaHtmlPlugin` writes a build stamp** into the emitted `index.html`,
  at build time only: `<meta name="yuneta-build" content="<stamp>"
  data-version="<version>">`. The stamp is a hash of the names of the
  bundle's files, which carry the hash of their content, so the same code
  built twice has the same stamp, and the deploy round's rebuilds announce
  nothing. `src/yui_build_stamp.js` reads it back.
- `yui_shell_notification_layer(shell)` (`shell_modals.js`): the toasts'
  layer, for a notice that stays until it is answered.
- Development dependencies refreshed within their majors: vite 8.3.5, and the
  peers installed for the tests, i18next 26.5.4 and tabulator-tables 6.7.0
  (the test-app's ranges with them). Nothing in them changes how the library
  works: Tabulator 6.7.0 only touches `selectableRange` keyboard navigation
  (not used here), and i18next 26.5.4 keeps a `{{placeholder}}` that arrives
  inside an interpolated VALUE literal. The peer floors stay where they are.

## 7.27.28

- **The trace notes say what the C runtime keeps.** The card of a gobj said
  "gobj traces end with the yuno" for every gobj; since SDK 7.27.3 the traces
  of a named service are saved under its service name and re-applied at start
  up, and only any other gobj's end with the yuno. The card now says which of
  the two its gobj is (`the traces of a service survive a restart` /
  `the traces of a gobj that is not a service end with the yuno`), and the
  gclass viewer `the traces of a gclass survive a restart`. Three new consumer
  i18n keys; the old combined one is no longer used.

## 7.27.27

**Traces, and the gclass viewer.** The remote gobj tree mixed the
two families of trace levels with the three scopes, and the gclass viewer laid
itself out by the width of the screen.

- **Each trace scope where it belongs.** The kernel's levels (`machine`,
  `create_delete`, `ev_kw`...) are valid for one gobj, for a gclass and for
  the whole yuno; a gclass' own levels for the first two. The popover of a
  card now sets **this gobj** only (`set-gobj-trace`); **every gobj of the
  gclass** is set from the gclass viewer's *trace levels* zone
  (`set-gclass-trace`); **the whole yuno** from the toolbar's new *traces of
  the yuno* (`set-global-trace`), which could be set nowhere before. A level
  a wider scope holds is locked in a narrower one, saying which (`C_TCP` /
  `yuno`). The kernel's levels are grouped as *kernel levels*: they were
  under *Global*, the word that also meant "on for the whole yuno".
- **Remote hosts:** `EV_SET_TRACE_LEVEL` takes `scope: "global"`; the yuno's
  levels are read with `EV_TRACE_INFO_WANTED` of the root's gclass. No new
  output event of the tree. `C_YUI_GCLASS` publishes `EV_SET_GCLASS_TRACE`
  to its host when it is handed `traces` (the gobj tree declares it) and
  takes `EV_SET_TRACES`, `EV_SHOW_ALL` and the attrs `traces` and
  `instance_name`.
- **The gclass viewer's layout follows the VIEWER's width**, a container
  query: a media query on the screen gave a 720px window two columns of
  330px, and the attributes table scrolled its defaults and descriptions
  out of sight (rows grew tall around descriptions nobody could see). The
  short zones come first (machine and trace levels, side by side from
  70rem), then the attributes and commands across the whole width, each
  showing 20 entries and a *show all N* button (a search shows every
  match). C_YUNO's methods and trace levels were 7000px down.
- **Smaller, in the same viewer:** the methods are chips in the head; the
  state lit in the machine says whose it is (`<instance>: ST_IDLE`);
  `1 instance` / `4 instances`; the machine's count says `1 state · 2
  events` instead of `1 · 2`; the legend draws the mark of an action the
  backend does not name, and the hatch only when an empty cell is drawn;
  *publishes* is one event a row, its flags in a quieter type; an
  attribute's flags stay on one line.
- New consumer i18n keys: `traces of this gobj`, `kernel levels`,
  `the whole yuno`, `on for the whole yuno`, `on for all of the gclass`,
  `traces of the yuno`, `remove the traces of the yuno`,
  `the yuno's traces survive a restart`, `machine states` and
  `machine events` (plurals), `instances_one`, `show all {{n}}`,
  `action, its name not given by the backend`.

## 7.27.26

- **The gobj tree has a minimap**, from `minimap_min_nodes` cards on
  (default 20, 0 = never), in a local tree and a remote one. Its frame,
  anchor and viewport rectangle are the treedb graph's, moved to
  `yui_graph_minimap.js` so the two graphs draw the same minimap (the
  treedb graph's values did not change); its blocks wear the card's role
  colour.
- **A running gobj with nothing to play is no longer called paused.** A gobj
  whose gclass has neither `mt_play` nor `mt_pause` (a C_TCP, a C_TIMER, a
  C_NODE: most of them) and that runs reads `● running`, green, instead of
  `‖ running (paused)`, amber -- which painted almost every card of a
  backend yuno the colour of something to look at (15 of the 18 gclasses
  of a db_history). The descriptor carries `play_methods`: read from
  the gclass in a local tree, and from the new `play_methods` field of the
  C SDK's `gobj2json()` in a remote one. A backend built before that field
  does not answer it, and its gobjs keep reading paused.

### Also in this release (development only)

- **Development tooling on vitest 5** (`vitest` and `@vitest/coverage-v8`
  5.0.5) in gobj-ui and in the test-app. The development copies of the
  peers were refreshed within their majors (i18next 26.5.2,
  tabulator-tables 6.6.1). The test-app's dependencies were updated (vite
  8.3.4, playwright 1.64.1) and `npm audit fix` cleared its 4 advisories
  (`@vitest/mocker`, `source-map-js`: build and test tools, nothing in the
  bundle). No published code changes, so there is no release. 1866 tests
  pass.
- The ranges caught up with what was installed (`ncu -u`): the development
  `@yuneta/gobj-js` `^7.27.0`, and the test-app's i18next `^26.5.2`,
  tabulator-tables `^6.6.1` and playwright `^1.64.1`. `npm update` had
  moved the lockfiles and left `package.json` behind.

## 7.27.25

- The gobj tree **replaces a refused camera** with the one it frames the
  tree with. 7.27.24 refused a saved camera that showed no card, but left
  it saved until the reader moved the graph, so every opening refused it
  again and warned again. Now it warns once, on the opening that heals it
  (checked on the deployed page: one warning, then clean openings).

## 7.27.24

**The gobj tree opened on a blank canvas, and the graphs never centred their
root.** Three defects, found from a remote tree that showed nothing:

- **@antv/g-lite below 2.7.2 drops a camera coordinate of exactly 0.** Its
  `createVec3()` read `x[1] || y`, so a translate that had to land the
  camera on y = 0 (or x = 0) kept the old value. Centring a tree's root is
  always that case, because the layout puts the root at y = 0: the root
  ended up cut off at the top edge. And a camera far off could not be
  brought back in y. 2.7.2 reads `??`. `@antv/g`, `@antv/g-canvas` and
  `@antv/g-plugin-dragndrop` pin g-lite EXACTLY, so gobj-ui now declares
  their releases that pin 2.7.2 (`^6.3.3`, `^2.2.2`, `^2.1.3`), all inside
  G6's own ranges. An app that installs this version gets one g-lite 2.7.2
  (checked in gui_agent). It reaches every G6 graph of the library.
- **The opening never centred the root** (`C_YUI_GOBJ_TREE_JS`,
  `C_YUI_JSON_GRAPH`). `if(!yui_graph_center_on(...))` tested a PROMISE,
  always truthy, so the root fallback never ran. It is awaited now.
- **A camera saved from an empty graph showed nothing on every later
  opening.** A remote tree is empty until its host loads it, and a fit or a
  zoom pressed then saved a camera that framed no card. The camera of an
  empty graph is not saved any more, and a saved camera that would show
  none of the tree is refused from the numbers before it is applied (with a
  warning), so the opening frames the tree as a first one does.

## 7.27.23

**The gobj tree shows a BACKEND yuno, and turns its traces on and off.**
`C_YUI_GOBJ_TREE_JS` gets a `source` attr: `"local"` (the browser's yuno, as
before) or `"remote"`. A remote tree cannot fetch anything: it publishes what
it wants and its host answers with the data.

- The host loads the tree (`EV_LOAD_TREE {tree}`, the `view-gobj-tree`
  answer). Refresh publishes `EV_TREE_WANTED`.
- Opening a card publishes `EV_TRACE_INFO_WANTED {gclass}`. The host answers
  `EV_TRACE_INFO` with the gclass' levels and the global ones, and what is on
  for each.
- The popover then carries a **TRACES** block, one row per level, with a box
  for *this gobj* and one for *all of the gclass*. A level on for the gclass
  or globally is shown on and locked in the gobj column, with where it comes
  from. A box publishes `EV_SET_TRACE_LEVEL {scope, gobj, gclass, levels,
  set}` and the block stays locked until the host loads what the backend says
  next. Two buttons remove the traces the gobj, or the gclass, holds on its
  own. The card stays open across the reload.
- The gclass button publishes `EV_GCLASS_WANTED {gclass}`, and the host opens
  the backend's description with `EV_GCLASS_DESCRIPTION`. The browser's
  registry could hold a same-named gclass (`C_TIMER`) and describe the wrong
  one.
- A card whose gobj traces something wears a `traces` badge.
- The four output events are published **only** in `"remote"`, so the
  Frontend view and every existing host declare nothing new.

`yui_gobj_tree_view.js` (new): `open_gobj_tree_view(host, opts)` /
`close_gobj_tree_view(handle)` open such a tree in a window (a sheet on a
phone), with an optional status line of the host above it, and handle the ✕
the way the gclass viewer does. `gobj_tree_model.js` adds `trace_rows()` and
`own_trace_levels()`. The README has the contract, with an example.

New consumer i18n keys (every app that mounts the tree): `global`,
`this gobj`, `all of the gclass`, `remove the traces of this gobj`,
`remove the traces of the gclass`,
`gclass traces survive a restart, gobj traces end with the yuno`.

## 7.27.22

**The Developer window shows the traffic one line per message again.** The VIEW
group of the traffic gets a third mode, **`Line`**, before `Collapsed` and
`Expanded`: one row per message -- arrow, event, command, where it went
through, size and time -- and no payload. It is the old `Name only`, removed in
September because the selector then shaped the traces too; since the selector
is the traffic's alone, that reason is gone. Use it to see WHICH messages go
and come (a reading of a yuno is 3 requests and 3 answers), and switch to
`Collapsed` or `Expanded` to read one. The browser console and the Copy button
follow it: one line per message.

New consumer i18n keys: `one line` (the button) and
`traffic one line per message` (its title). `validate-locales` asks for them
in every app that mounts the window.

Also in this release: **the lockfile and the test-app on `maplibre-gl`
6.15.0.** The peer floor stays `^6.14.0`. 6.15.0 lists no breaking change and no change of
the worker protocol; it deprecates `dragRotate.aroundCenter`, which nothing
here uses, and fixes `load`/`idle` firing before the other tiles finish when
one tile fails (`C_YUI_MAP` waits on `load`). The test-app emits
`maplibre-gl-worker-6.15.0.js` alone.

## 7.27.21

**`EV_VIEW_SHOWN`: a view shown again after being hidden is told so.** The app B map lost its camera every time the app went to another option and back, because every view of the app was `lazy_destroy`. `keep_alive` keeps the view, but also the data it read when it was created, and the views that read their data only then (and get no events from the backend) would show the first visit's until a Reload. Now:

- **`C_YUI_SHELL`** sends `EV_VIEW_SHOWN {route, base, subpath}` to a view it shows again (`keep_alive` / `eager`), after `EV_ROUTE_CHANGED`, and only if the view declares it. A subpath move is not a new showing.
- **`C_YUI_SERVICE_VIEW`** hands it on to the view it hosts.
- **`C_YUI_NODE`** hands it down its path to the content on screen, and sends it itself when a node comes back to a content it already built.

A view that does not declare the event sees no change. SHELL.md §4 has the contract, with an example.

## 7.27.20

The topic table came back EMPTY on a node of app B after 7.27.19, at a deep scroll position. Two causes, one per layer:

- **`C_YUI_NODE` no longer takes a child that is on screen out of the document.** Every route change below a node re-activated it, and `render_child()` emptied its body and hung the child again: the subtree left the document and came back, and a browser drops the scroll of every element that does. A tab change of a treedb view is a route change, so the table's scroll went to 0 with its virtual rows still drawn for the bottom of the page, under 7896px of padding. The chrome (navs, path) is still rebuilt; the body is left alone when the active child already hangs in it.
- **`C_YUI_TREEDB_TOPIC_WITH_FORM` gives the scroll back when it is seen again**, before its redraw: a host that does take the table out of the document while it is hidden no longer brings it back blank. The position is kept from Tabulator's own `scrollVertical` / `scrollHorizontal`.

Verified against that real node (`npm run qa -- --local --check tabreturn`, new in app B), with `admin`, `topics`, `section`, `landing`, `navmode`, `schemaback`, `hooks` and `sitemap` still green.

## 7.27.19

`C_YUI_TREEDB_TOPIC_WITH_FORM`, three faults of the topic table found on a node of app B:

- **A table under a hidden tab keeps its place.** `C_YUI_TREEDB_TOPICS` hides the other topics with `display:none`, and Tabulator's `autoResize` took that 0x0 for a resize: it redrew a table with no layout, where every row reads `offsetTop` 0, so each visit to another tab and back moved the reader about a dozen rows up the page (and a column could be measured at its header's width). The table now watches its own size (`EV_TABLE_RESIZED`): a hidden table is left alone and is redrawn when it is seen again, with its scroll kept, or when its size really changes. `autoResize` is forced off.
- **A click on an fkey to several parents opens the record.** Such an fkey is an `array`: the row click asked the column's REAL type, found `array` among the cells with a viewer of their own, and gave way to a click the cell does not have. It asks the field type only, the one the cell's own click is chosen by.
- **Edition mode: rows keep their height, and leaving it clears the selection.** The Op column's buttons were Bulma's `2.5em`, so every row drawn while it was shown was 55px beside rows of 41px; they are a line of text tall now (`ROW_OP`). And a row left ticked stayed painted after edition, with no checkbox on screen to untick it.

## 7.27.18

- **`C_YUI_TREEDB_TOPIC_WITH_FORM`, from the final icon audit of every app:** the schema button and its window wear the compass, as every door to a schema does (they wore the graph of the data and a table); choosing the columns wears the columns, as in gui_treedb (it wore a table, which is the rows). Icons only.

## 7.27.17

- **`C_G6_NODES_TREE`, its context menu:** unlinking an edge wears the broken link (`g6-icon-unlink`, already in the sprite and unused): it removes a link, it deletes nothing, and the bin promised a delete. Expanding / collapsing ONE node wears the chevron down / up (two new symbols in the sprite), a chevron being what opens or closes one thing; the four corners it wore are full screen, which the toolbar above has too. Icons only.
- **test-app (not published):** the toolbar's theme icon follows the theme -- a sun in light, a moon in dark, as the apps draw it; it was always the moon.

## 7.27.16

- **Icon `yi-message`** (FontAwesome Free 7.3.1): a message to the user, a dialog -- the message box of every desktop.
- **test-app (not published):** the Modals entry wears it; it wore the checked square, which since 7.27.15 says selected only.

## 7.27.15

Icon review of the library, icons only:

- **Icon `yi-circle-check`** (FontAwesome Free 7.3.1): success, the check in a circle of every success notice (Bulma, Bootstrap, Material's `check_circle`). The success dialog of `shell_modals` wears it, beside its circle-info and circle-exclamation; the checked square says selected.
- **The site map window wears the site map** (`shell_route_map`), as every app's user menu opens it: it wore the hamburger, which is the menu.
- **Raw JSON is the code**, as in `C_YUI_TREEDB_TOPICS` since 7.27.10: the raw json button and window of `C_YUI_TREEDB_TOPIC_WITH_FORM` and of `C_YUI_TREEDB_GRAPH` wore the eye (show / hide), and a JSON cell wore the eye and its window the JavaScript logo.
- **Exporting the table is the CSV file** (`C_YUI_TREEDB_TOPIC_WITH_FORM`), as in gui_treedb and app B; **the schema editor exports a code file** (`yi-file-code`, C or JSON) and **checks with the check** (the checked square says selected).
- One glyph, one name: the form's clear is `yi-broom` (`yi-broom-wide` is an alias of it), and `lib_icons.js` names `yi-floppy-disk` (`yi-save` is its alias).
- **test-app (not published):** the "confirm ok" demo button wears the circle check.

## 7.27.14

- **`C_YUI_JSON`: the tree view is the folder tree** (`yi-folder-tree`, the foldable tree of the VS Code or Windows explorer). It wore the site map, which every app's user menu now opens with that glyph -- the same menu that opens the JSON viewer. The text view stays the code (raw JSON) and the graph the graph. Icon only.
- **test-app (not published):** the "JSON tree" entry is the folder tree too; the code is the raw JSON.

## 7.27.13

- **Icon `yi-user-shield`** (FontAwesome Free 7.3.1): the roles and permissions of the users -- a treedb of authorizations -- as the shield of Microsoft Entra's "Roles and administrators" and Google Admin's admin roles. The app B GUIs wore the padlock, which says locked.

## 7.27.12

- **Icon `yi-folder-tree`** (FontAwesome Free 7.3.1): a hierarchy of groups to file things in -- the zones of a map, the group a device is filed in -- as the tree of folders of Windows Explorer, VS Code or Drive. The app B map wore the site map for its zones, in the same app whose user menu now opens the site map with it.

## 7.27.11

- **`C_YUI_TREEDB_GRAPH`: the default tab icon is the graph** (`yi-hexagon-nodes`, the icon `gui_treedb` gives its graphs workspace and every app its frontend view). It was the question mark, which is help.
- **test-app (not published):** each icon says what its control does. The site map is the site map (the hamburger is the button that opens the menu); About is the circle-info, the "About" of Google, Apple and Microsoft, and the question mark stays for help; the breadcrumb is the route, Tokens the key (GitHub, GitLab), Sessions the display (devices), Modals the checked square. The History demo had five equal arrows for five actions: open panel is a window, write position the link, log out and in the rotating arrows, log out and in later the sign-out, close and go to the table the table, close and click the menu the menu. Node lab: cycle projection is the cards grid, the navigation mode the route. Tranger link: series/time is the line chart, raw records plain text. `yi-cog` becomes `yi-gear` (one glyph, one name).

## 7.27.10

- **Icons `yi-bug`, `yi-display`, `yi-cube`, `yi-heart-pulse`, `yi-route`, `yi-code-compare` and `yi-align-left`** (FontAwesome Free 7.3.1): debugging (VS Code, IntelliJ, Xcode), the console screen of a yuno's TTY (vSphere and OpenStack's "Console"), a yuno as a deployable unit (the container or pod of Docker, Portainer and Kubernetes), a live feed, a breadcrumb, the differences between two versions (GitHub's compare) and plain text.
- **The developer window wears the bug.** Its `>_` was also the agent console's command line and the TTY of a yuno, three things with one shape in `gui_agent`; debugging is the bug in every IDE.
- **`C_YUI_TREEDB_TOPICS`: the backend is the server and the raw json is the code.** The url of the backend wore `yi-cloudversify`, a brand's logo that says nothing; a backend is a server, as a node is in the rest of the apps. The raw json button and its window wore the eye, which `gui_treedb` also gives the rows of a topic in the same row of buttons; a JSON document is the code, as the schema json already was.
- **test-app (not published):** the developer window takes the bug. Table is the list and Section index the site map: Cards' grid and Table's grid were two equal icons in the menu at its size (the app B map view settled the same clash the same way). The JSON graph takes the boxes joined by lines, so the menu does not show three equal graphs in a row.

## 7.27.9

- **Icons `yi-robot`, `yi-user-clock`, `yi-clipboard-list`, `yi-inbox`, `yi-user-plus`, `yi-headset`, `yi-wand-magic-sparkles`, `yi-layer-group`, `yi-window-maximize`, `yi-clock-rotate-left` and `yi-folder`** (FontAwesome Free 7.3.1): automations (Home Assistant's robot), shifts, a shift handover, an in-app inbox (the envelope is e-mail), add a user, the operations desk, a wizard, a stack of pages, ONE window (two overlapping frames say copy), history (the arrow turning back alone is undo) and a tab (Material's `tab`).
- **test-app (demo.yuneta.io, niyamaka.com): every icon says what its entry is**, with the icons the app B GUIs settled on: the alerts are the bell, preferences the sliders, the map the folded map, TreeDB the database, the chart a chart, the cards a grid, the windows one window, the JSON graph a tree and the JSON tree the code; the nodes of the demo tree take a place and a droplet. The eye, the cog, the copy, the plain square and the checked box had been standing in for entries that are none of those.

## 7.27.8

- **Icons `yi-microchip` and `yi-server`** (FontAwesome Free 7.3.1), for a devices section: the chip that IoT platforms (AWS IoT, Azure IoT Hub) draw for a device, and a server for a machine that serves others.

## 7.27.7

- **Icons `yi-house`, `yi-gauge-high`, `yi-gears`, `yi-sliders`, `yi-user-check`, `yi-user-slash` and `yi-key`** (FontAwesome Free 7.3.1), for the home, dashboards and administration of the app B GUIs: the house of "home", the speedometer of a dashboard (AdminLTE, CoreUI), two gears for system internals (one gear is the admin section), the sliders of personal preferences (Material's `tune`), a person checked or crossed out to enable or disable an account (the eye is show / hide), and the key of granting access.

## 7.27.6

- **Icons `yi-chart-simple`, `yi-chart-line` and `yi-chart-column`** (FontAwesome Free 7.3.1), for the reports of the app B GUIs: the bars of a reports section (Google Analytics, Shopify), the lines of a history of measures over time (Home Assistant's History) and the columns of a consumption compared year by year. They replace a table, which several other entries of those menus wear, and a calendar, which is the button of `C_YUI_PERIOD`.

## 7.27.5

- **Icons `yi-bell` and `yi-filter`** (FontAwesome Free 7.3.1), for the alarms of the app B GUIs: the bell is the icon of an alarms section and of its counter in Grafana, Prometheus Alertmanager, AWS CloudWatch and the SCADA HMIs, where the triangle is the STATE "warning" -- and the triangle is the icon of a warning dialog of this library (`shell_modals.js`). The funnel is the filter "only active".

## 7.27.4

- **Icon `yi-list-check`** (FontAwesome Free 7.3.1), for "go to the chosen ones" in the zone picker of the app B map: a list with its marks, the drawing of "show the selected" in a picker of checkboxes. The crosshairs it used mean "my location" in those apps (the map's geolocate button).

## 7.27.3

- **Icon `yi-arrow-up-right-from-square`** (FontAwesome Free 7.3.1), for "open in a window" in the app B GUIs: a box with an arrow leaving it, the "open in a new window" of Material (`open_in_new`), Gmail, Teams and Slack. Two overlapping frames, which the apps used, say COPY in the market.

## 7.27.2

- **Icons `yi-map`, `yi-list`, `yi-table-cells-large`, `yi-file-csv` and `yi-file-code`** (FontAwesome Free 7.3.1), for the toolbar of the app B map view: a view switch of map / list / grid, the trio of the market (a folded map for the map view, as Airbnb, Zillow and Idealista; lines and squares for list and grid, as Google Drive), and an export per FORMAT -- two download buttons side by side were two equal icons the moment the label hid on a phone.

## 7.27.1

- **Icons `yi-draw-polygon` and `yi-up-down-left-right`** (FontAwesome Free 7.3.1), for the map controls of the app B GUIs: draw a perimeter and move a marker. They are the drawings the map-editing libraries give those tools (Mapbox GL Draw, Leaflet-Geoman, Leaflet.draw), so a reader who has used one of them knows the button.

## 7.27.0

The number follows SDK 7.27.0 (its first two indexes are the SDK's). No change
of the library's code over 7.26.59:

- **test (scripts):** `deploy-round.test.js` made its "older version" by taking 1 from the third index, which at `x.y.0` gave `7.27.-1`; at `x.y.0` it takes the minor before.
- **fix (scripts, not published): the demo guard of 7.26.59 let a DELETED file behind a mark through.** It skipped every marked file missing from disk as if a sparse checkout had left it out, so a file deleted under `core.ignoreStat`, or marked assume-unchanged or skip-worktree with no sparse checkout, deployed the demo without it. A missing marked file is a change now, unless it is skip-worktree with `core.sparseCheckout` on. A marked symlink is compared by its target and a marked submodule by its `HEAD` (both were skipped), and the paths go to `git hash-object` as arguments (a path with a newline broke `--stdin-paths`, and a clean one was refused). Tests in `deploy-round.test.js`.

## 7.26.59

- **fix: 7.26.58 cancelled the cell editor of `C_YUI_TREEDB_TOPIC_WITH_FORM` on ANY update of its row**, so the backend echo of the reader's own write of the previous cell, arriving while Tab had opened the next one, closed it and lost what was being typed. Tabulator 6.6.0 redraws only the cells whose value changes and throws only when one of them is the cell in edition (the 7.26.58 entry overstated it): the editor is cancelled now only when the update changes ITS field, with a WARNING that says so.
- **fix: `yui_tabulator_keep_edit_on_redraw()`**: a wrapped call that THROWS (`setColumns(null)`) is said in a WARNING and thrown on (it cancelled the edit in silence); the same cell opened again by the code before a promise answered is left open with nothing said (it was reported as *"another cell ('a') was opened"*).
- **fix (scripts): the demo guard refused a MARK, not a change.** A clean file marked assume-unchanged or skip-worktree, every file under `core.ignoreStat`, and every sparse checkout were refused; now a marked file is refused only when its bytes on disk are not the blob of its index entry (hashed as `git add` would; a file not on disk is skipped), and the refusal names the files. `git status` runs with `core.fsmonitor=false`, so a hook that answers "nothing changed" is not believed. A filter that cleans a change away is still not seen (it is what `git add` would stage). A sibling `gobj-js` that is a file is said as such.
- **fix (scripts): `deploy-round` accepted a flag given twice** (`--check --check`); exit 2 now, as the 7.26.58 entry said.
- **test:** `qa-cell-editor` case (k) changes the edited field with the changed `name` after it in the record (where a half painted row shows), and the new case (l) is the echo that leaves the editor open; `treedb_topic_editor_guard.wiring.test.js` covers both. The tests of 7.26.58 (that vitest and the cases (j) and (k)) were not listed in its entry. The args test of `deploy-round` puts its `curl` stub on the PATH.

## 7.26.58

- **fix: `C_YUI_TREEDB_TOPIC_WITH_FORM` updated the edited row under an open cell editor.** The backend echo of the reader's own write (`EV_LOAD_NODE_UPDATED`, arriving while Tab had opened the next cell of the same row) made Tabulator throw (*"Update Error - Unable to update row"*, unhandled) and left the row half painted. The view now **cancels** the editor of that row first (the typed text is lost) and logs a refused `updateData` as an error.
- **fix: `yui_tabulator_keep_edit_on_redraw()` re-opened the edit when it should not**, and says why in a WARNING instead: the column lost its editor (it threw *"reading 'blocked'"*, or rejected a successful `updateColumnDefinition`), the row is out of the page (it said *"no column"*), the table was destroyed or another editor was opened before the promise answered (it took that edit back), or the wrapped call was refused (nothing was rebuilt; the rejection is passed on).
- The 7.26.57 entry of the topic table says "closes" an open cell editor; it **cancels** it (the typed text is lost).
- **fix (scripts): `deploy-round` ran the WHOLE round on an argument it did not understand.** It looked for exact strings, so `--only=test-app`, `--only` with no name, `--pkg=@yuneta/gobj-js` or a misspelt `--chek` were ignored and every target was deployed. Arguments are read strictly now: `--check`, `--no-wait`, `--only <name>`/`--only=<name>`, `--pkg <name>`/`--pkg=<name>`; anything else, a missing value or an option given twice is exit 2 before anything is done.
- **fix (scripts): the demo guard did not see a changed file marked `assume-unchanged` or `skip-worktree`** (`git status` does not look at them), in this repo or in the sibling `gobj-js`. It reads `git ls-files -v` too. A missing sibling `gobj-js` is said as such (it said *"spawnSync git ENOENT"*).
- **fix (scripts): `validate-locales` encoded its report with `Buffer.from()`, which on some node versions looks `Buffer.prototype.utf8Write` up when it runs**, so a locale that replaced it could rewrite the report, nonce included, and turn a missing key into `OK`. The report is encoded by a `TextEncoder` taken before the locales; the comment says the capture covers what the code names, not every lookup Node makes inside it.

## 7.26.57

- **fix (scripts): `deploy-round` deployed the demo from a dirty or unpushed sibling `gobj-js`.** `test-app/vite.config.js` bundles `../../gobj-js/src`, and the guard of 7.26.55 looked only at this repo. The same check now runs on both trees, and it is stricter: untracked files count even with `status.showUntrackedFiles=no` (`--untracked-files=all`), and a tree must be the top of its own git repo (a copy with no `.git`, ignored inside another clean repo at its `origin/main`, was deployed). Usage header says it.
- **fix (scripts): `validate-locales` called the global `String` after the locales ran**, so a locale that replaced it could rename a key in the report and turn a missing key into `OK` (exit code 0). It is taken before the locales now, as the rest of what the report calls BY NAME (not every lookup Node makes inside those calls: see 7.26.58).
- **fix (scripts): the `deploy-round` history cache refused entries it had written itself** -- a package.json of the history with no `"version"` of text was kept as `versions: [null]` and then said *"is not a list of states, read again from git"* on every round. `null` is a valid version there now (a non-string version is kept as `null`).
- fix (scripts): `deploy-round --only <name>` with no such target names the targets (the demo is `test-app`).
- test (scripts): `deploy-round.test.js` (the demo with a sibling `gobj-js` changed or ahead of its `origin/main`, with a new file under `status.showUntrackedFiles=no`, a copy ignored inside a clean repo: deployed with 7.26.56, `NOT DEPLOYED` now; a cache entry with no version of text read back with no warning; `--only demo`), `validate-locales.test.js` (`String` replaced by a locale: exit code 0 with 7.26.56, 1 now).
- **fix(`C_YUI_TREEDB_TOPIC_WITH_FORM`): a reload or a stop with a cell editor open in any row but the first threw.** `EV_LOAD_NODES` (`setData`) gave four page errors (`reading 'add'`) and left the old rows on screen; `gobj_stop()` threw `reading 'add'` out of `mt_stop`. It is the defect `C_YUI_FORM` had fixed in its tables, not carried over to this view. The guard moved to `yui_tabulator_edit.js` as `yui_tabulator_close_editor(tabulator, who)`, used by both: the view closes the editor before `setData`, before `replaceData` (the re-pull of a page) and before it destroys the table, and a destroy that still throws is a WARNING. Cases (i) and (j) in `scripts/qa-cell-editor.mjs` (test-app `/treedb`, editor open in row 2): failed in Chromium with 7.26.56, pass in Chromium and Firefox now.
- **fix: a cell editor open under `addColumn()`, `updateColumnDefinition()` or `moveColumn()` threw** (`reading 'remove'` in Chromium, `cell.getElement().classList is undefined` in Firefox, from `updateColumnDefinition`). They build the cells again like the calls 7.26.55 covered; `yui_tabulator_keep_edit_on_redraw()` now wraps them too, and for the two that answer a promise opens the edit again after it settles. Cases (f), (g), (h) in `scripts/qa-cell-editor.mjs`: 8 failures in Chromium with 7.26.56 (Firefox aborted on the throw), none in Chromium and Firefox now.
- fix: `yui_tabulator_keep_edit_on_redraw()` opened the edit again on a cell its call had left out of the page (a row the virtual DOM no longer renders). It now opens it only on a cell in the page; otherwise the edit stays closed and a WARNING says which case it was (no such column, or row not in the page). Tests in `yui_tabulator_edit.test.js`, red with 7.26.56.
- fix(`C_YUI_FORM`): a stored value the time box cannot show became `null` on save with no trace. Since 7.26.55 a save of the empty box writes `null`, and that is still the behaviour; the form now logs a WARNING when it loads such a value (`'<field>' holds "rubbish", which the time box cannot show: a save writes it as null`). Test in `form_time_field.wiring.test.js`, red with 7.26.56.
- docs: comments that said `fmt_date_time` is "of `yui_time.js`" name `yui_date_text.js`; the test-app's comment on the maplibre worker in dev was wrong (vite pre-bundles maplibre into `node_modules/.vite/deps/` and the worker it asks for there answers 504: the `/map` chapter works in the build only).

## 7.26.56

- **deps: peer floors raised to i18next `^26.4.5` and maplibre-gl `^6.14.0`; vite `^8.3.4` for the build.** What they bring, read against this library and its apps:
    - **i18next 26.4.4 is a security release**: an interpolated value holding an unclosed `$t(` made the nesting regexp backtrack exponentially (a ~25-character value hung `t()` for minutes), and a `$t(...)` arriving inside a variable was resolved by the outer nesting. Both are reachable here (the views interpolate names that come from devices and users). The second fix changes behaviour only for a `$t(` nested inside a variable, which no locale of the library or of the apps writes. 26.4.3/26.4.5: performance and a `hasLoadedNamespace()` fix for react-i18next, not used here.
    - **maplibre-gl 6.13/6.14**: bug fixes (`load`/`idle` that never fired when the last tile failed with a status other than 404, a crash removing feature state, `setStyle` with a lost WebGL context, camera fixes on terrain and globe); since 6.13.0 the worker is self-contained and `maplibre-gl-shared.mjs` is an empty file. The worker copy of the apps keeps working (app C already served 6.14.0, console clean).
    - **vite 8.3.4**: build and dev-server fixes (the preload helper waits for in-flight stylesheets; chunk preloads with a non-root base), no API change.
  No code change. Tests, build, `qa-history` and `qa-cell-editor` pass on the new versions.

## 7.26.55

- **fix(`C_YUI_FORM`): a time field could not clear a stored value the box cannot show.** A value that is not a time (`"rubbish"` in a time column) leaves the box empty, and since 7.26.51 the field kept `{value: stored, shown: ""}`, so a save with the box empty -- untouched, or a date typed and cleared again -- wrote the rubbish back (7.26.50 wrote `null`). An empty box now keeps nothing: it saves `null`. Test in `form_time_field.wiring.test.js`, red with 7.26.54.
- **fix: a cell editor open under `setColumns()`, `setHeight()`, `setMaxHeight()` or `setMinHeight()` still threw the page error of 7.26.54** (`reading 'remove'` in Chromium, `cell.getElement().classList is undefined` in Firefox). 7.26.54 wrapped only the forced `redraw`; those four build the cells again too, and `C_YUI_TREEDB_TOPIC_WITH_FORM` runs `setColumns()` on `EV_LANGUAGE_CHANGED`. `yui_tabulator_keep_edit_on_redraw()` now ends the open edit before each of them and opens it again after. New `yui_tabulator_edit.test.js` (the order of the calls, a redraw that is not forced, no edit open, a column that is gone), and cases (d) `setColumns()` and (e) `setHeight()` in `scripts/qa-cell-editor.mjs`: 12 failures in Chromium and Firefox with 7.26.54, none now.
- **fix: a locale Intl refuses (a malformed tag, `en_US`) fell back silently, and differently**: `fmt_date_time()` to `2026-10-14 15:05:09`, the ticks of a `C_YUI_UPLOT` time axis to English, the period labels of `yui_time.js` to `toDateString()`. All three go now through the new `date_time_format(locale, options)` (`yui_date_text.js`): the environment's language -- what Intl gives a well-formed locale it does not know (`xx`) -- and one WARNING per locale. Test in `fmt_date_time.test.js`, red with 7.26.54.
- docs(README, `api/gobj-ui/time.md`): the example of *Dates: a time shown as text* and the `yui_time.js` list imported `fmt_date_time` / `safe_locale` from `yui_time.js`, which makes an app's `validate-locales` ask for every key of the period picker (the break 7.26.53 fixed); they point to `yui_date_text.js` now. The section also says the text is in the browser's time zone with no zone shown, that both passes of the repeated autumn hour read the same, and how an unknown or refused locale falls back.
- **fix (scripts): `validate-locales` refuses a report a locale writes to the channel itself, and no `toJSON` of a locale reaches the report.** Since 7.26.51 the locales are imported in a process of their own that reports on fd 3; a locale that wrote its own report there and ended the process (`writeSync(3, ...)` then `process.reallyExit(0)`, at its top or in a timer), or put a `toJSON` on `Object.prototype` / `Array.prototype` that added a missing key, turned a run with a key defined in no locale into `validate-locales: OK`, exit code 0. The process now reads a nonce on its stdin before it imports any locale and puts it in its report; a report without it is refused (the run aborts). The report is written by hand from strings, so no `toJSON` is called. This stops accidents and these shapes, not deliberate malice: a locale is the app's own code, and that process is no sandbox (the README says so now; 7.26.51 said "nothing it does reaches the verdict"). The nine apps ask the same keys and say the same as with 7.26.54.
- **fix (scripts): a malformed entry of the `deploy-round` history cache refused the app on every round, naming no file.** An entry `[null]` in a `~/.yuneta/deploy-round-history.json` of the current format gave *"cannot tell ... (Cannot read properties of null (reading 'specs'))"* and was never written again. An entry that is not a list of `{specs: [string], versions: [string]}` is now said (naming the file), read again from git and written again.
- **change (scripts): `deploy-round` deploys the public demo only from a clean working tree whose HEAD is the commit `origin/main` holds on the remote** (`git ls-remote`). Otherwise the demo is `NOT DEPLOYED`, with the reason, and the round exits 1. Up to 7.26.54 a round without `--only`, from any copy of the repo on any commit and with any change, built and deployed demo.yuneta.io and niyamaka.com from that tree.
- test (scripts): `validate-locales.test.js` (a locale writes its own report at its top and in a timer, `Object.prototype.toJSON` and `Array.prototype.toJSON` add the missing key: exit code 0 with 7.26.54, 1 now); `deploy-round.test.js` (eight malformed cache entries: the app refused with 7.26.54; the demo on a copy of the repo with a changed file, a new file, an unpushed commit, no `origin`: deployed with 7.26.54, `NOT DEPLOYED` and exit code 1 now; deployed from a clean tree at `origin/main`).

## 7.26.54

- **fix: a cell editor of a `C_YUI_FORM` table closed under the reader in Chromium, with a page error** (`Cannot read properties of undefined (reading 'remove')`, in Tabulator's `Validate.editorClear`); in Firefox the editor stayed open and the NEXT edit threw. Tabulator redraws a table with `force` the first time a table built out of sight comes into view (ResizeTable's IntersectionObserver), and a forced redraw builds every row's cells again, the one being edited too, without ending the edit: it ends one before a data refresh, not before a redraw. A click on a cell of a table below the fold scrolls the table in and opens the editor in the same turn, so the redraw lands on the open editor. Chromium blurs the box it takes out, and the editor's blur ends the edit on the dead cell; Firefox does not blur, and Tabulator's edit is left pointing at the dead cell. Every editor did it, the time editor and Tabulator's own `input` alike, and so did `C_YUI_TREEDB_TOPIC_WITH_FORM`'s inline editors. Now a forced redraw of those tables ends the open edit first, while its cell is alive, and opens it again on the same row and column after it (new `yui_tabulator_edit.js`, `yui_tabulator_keep_edit_on_redraw(tabulator)`). What was typed in the box before the redraw is lost; the editor stays open. Checked with the new `scripts/qa-cell-editor.mjs` (test-app `/form`, table `visits`, columns `when` and `note`, Chromium and Firefox): 10 failures with 7.26.53, none now.

## 7.26.53

- **fix: 7.26.52 broke the build of every app that shows a time** (`validate-locales` in its `prebuild`: 27 keys "used in the source but defined in NO locale", the names of the period picker). The time text helper lived in `yui_time.js`, which publishes the period picker's keys (`YUI_TIME_I18N_KEYS`); the four views that show a time imported it, and the validator follows the modules an app mounts, so every app that mounts one owed those keys. `safe_locale()` and `fmt_date_time()` live now in `yui_date_text.js`, which carries no key; `yui_time.js` re-exports both, so no import changes for a consumer. 7.26.52 reached no app: the deploy round refused them all at the build (only the demo, which carries every key, went out). Checked with the `validate-locales` of app A and app C against these modules.

## 7.26.52

- **change (display, visible -- not BREAKING): a time a view shows as text is in the APP's language, with a clock of 24 hours, the same in every view, and it changes with the app's language button.** One function writes it, `fmt_date_time(date, locale)` (`yui_time.js`, exported by the barrel): day, short month, year, then `HH:mm:ss` with `hourCycle: "h23"` (never `hour12: false`, which some engines read as `h24`: midnight `24:00:00`). The views pass `i18next.language`, never `navigator.language`. es `14 oct 2026, 15:05:09`, en (and en-US) `Oct 14, 2026, 15:05:09`, midnight `00:00:00`. Up to 7.26.51, for the same moment:
    - `C_YUI_TREEDB_TOPIC_WITH_FORM`, a `time` / `now` cell: the BROWSER's language with `hour12: true` (`14 oct 2026, 03:05:09 p. m.` on a Spanish browser, `Oct 14, 2026, 03:05:09 PM` on an English one), so the app's language button changed nothing in it. A text column that holds something that is not a time now shows it as it is, as the form's cells do (it showed nothing).
    - `C_YUI_FORM`, a `time` / `now` cell of a table: `2026-10-14 15:05:09`. On `EV_LANGUAGE_CHANGED` the form now writes the time cells of every table again, cell by cell (a redraw of the rows would build their nested tables anew, empty); a cell whose editor is open is left to it, and Tabulator writes it in the new language when the editor closes.
    - `C_YUI_JSON`, the reading beside a time field (`JSON_TIME`): `toLocaleString()` -- the browser's language, 12 hours in English (`3/14/2026, 9:26:53 AM`).
    - `C_YUI_UPLOT`, a time axis and the legend: uPlot's own English templates, 12 hours (`3pm`, `3:05pm`, `10/14` month first; legend `2026-10-14 3:05pm`). It now gives uPlot `fmtDate: yui_uplot_fmt_date(() => i18next.language)` (new `yui_uplot_time.js`): ticks `15:00`, `15:05`, es `14/10` / en `10/14`, month names in the language, and the legend in `fmt_date_time()`'s text.

  Not BREAKING: no attribute, event or command changes its contract, and no host has to declare anything (the views subscribe themselves to the shell). The editors are untouched: the form's time field and the cell editor are `datetime-local` boxes, drawn by the browser. `time_value_to_text(value, real_type, locale)` (`form_time_value.js`) and `format_epoch(value, locale)` (`json_view_helpers.js`) take the language as a new last argument; without it they write in the fallback of `safe_locale()` (the browser's language) -- no app of the tree imports either. A test or QA driver that reads one of these texts reads the new one. Checked in Chromium and Firefox on the test-app with the browser in `es-ES` and the app switched between en and es (treedb, form, JSON tree, chart): red with 7.26.51 in both (the treedb cells stayed `03:05:09 p. m.` in English, the form cells `2026-10-14 15:05:09`, the JSON reading `29/7/2026, 10:00:00`, the legend `2024-07-03 6:46pm`).
- **fix(`C_YUI_JSON`): its `EV_LANGUAGE_CHANGED` action never ran.** The viewer declared it and no host forwarded it, so what the tree composes at render time stayed in the language it was drawn in. It now subscribes itself to the shell (`mt_start` / `mt_stop`, as `C_YUI_FORM`), and the action draws the TREE again -- not the graph, which would be loaded again and lose the reader's camera, and not the text view, whose texts carry their keys.
- **feat(`C_YUI_UPLOT`): it hears the shell's `EV_LANGUAGE_CHANGED`** (subscribed in `mt_start`), and redraws its axes and its legend (`redraw(true, true)` + `setLegend(null, false)`; checked on an empty chart too, in both browsers).
- test-app: the treedb demo has a `last_seen` time column, the form demo a `visits` table with a time column, and the JSON tree demo epochs under `t`, so the three show this on demo.yuneta.io.
- test: `fmt_date_time.test.js` (es and en, midnight, noon, 23:59:59, the repeated October hour reads `02:30:00` for both passes, no date, Firefox's `"undefined"`, a locale Intl refuses; `time_value_to_text`, `format_epoch`; uPlot's templates), `time_text.wiring.test.js` (the four views through the real gclasses and the real shell's `yui_shell_language_changed()`, an open editor left alone, a stopped viewer no longer hearing the shell) -- red with 7.26.51; and each part of the wiring removed in turn (the json subscription, its tree redraw, the form's cell rewrite, its open-editor guard, the chart's subscription, its legend redraw, `hourCycle` back to `hour12`) turns a test red.
- docs(README, `api/gobj-ui/time.md`, `gclasses.md`): *Dates: a time shown as text*, with the table of the four views, what is deliberately not written this way (the bounds `C_YUI_PERIOD` resolves, the developer window's traffic) and examples; the time cells, the JSON reading and the chart's ticks in their sections.

## 7.26.51

- **fix(`C_YUI_FORM`): saving a record wrote a time field in the hour that repeats in autumn one hour back, with the field untouched.** 7.26.49 fixed this in the cell editor of a table only; the form's own time field converted its box again on every save (`datetime_local_to_epoch($input.value)`), and a wall time is read as the FIRST pass of the repeated hour. Europe/Madrid, `{when: 1792891800, when_s: "2026-10-25T01:30:00.000Z"}`: the box shows `2026-10-25T02:30`, `edited` is false, and a save after typing in another field wrote `when: 1792888200` and `when_s: "…T00:30:00.000Z"` (-3600 s), a template field (`"time.writable"`) too (7.26.46 to 7.26.50 read the box the same way). The form now keeps the value it filled the box from and the text the box reads back (the browser drops `:00` seconds), and a box that still shows that text gives back that value; a box the reader changed is converted, as before. A load, an undo or a paste fills it again, a clear drops it. Red with 7.26.50 in the unit test and in Chromium and Firefox (`timezoneId: "Europe/Madrid"`); a wall time TYPED inside the repeated hour is still the first pass (README, "Known limit — the change of hour").
- **fix(`C_YUI_SHELL`): the dead-entry walk at the start of a shell could go into the entries of another page and load it again** (a regression of 7.26.49). A navigation with replace keeps the key of the entry it replaces, so after `location.replace("/other.html")` and `location.replace("/#/history")` with a panel up, the new load sat on the key of the panel's dead marker; its shell took the current entry for dead and went `go(-1)` (`go(-2)` with a question over the panel) into the entries of the first load, which the browser loaded again -- three loads instead of two. The walk now stops at the first entry of the current document (`sameDocument`); after a reload every entry is the new document's in both browsers, so a reload still takes its dead entries off (qa-history case h). Its keys are random per entry, so a tab opened from this one, which starts with a copy of its `sessionStorage`, names none of its own entries with them.
- **fix(`C_YUI_SHELL`): dead entries under an entry of the reader's were never taken off** (a limit of 7.26.49). The walk runs at the start of a shell and never goes past an entry of the reader's, so a logout, a move while the login page was up (`location.hash = ...`) and a login left the dead markers under the new entry: two dead Backs with a question over a panel. Now a Back of the reader's that lands on dead entries goes on over them to the first live entry under them, with one `history.go(-n)` through the shell's own landing bookkeeping (its hashchange is not navigated when it is not the destination, so a dead `/prefs` entry does not open the preferences again), and a Forward goes on up to the first live entry over them, or stays when there is none -- never back down, which would make the entries over them unreachable. The direction comes from the Navigation API's `currententrychange` (it fires before the `popstate`, with the entry it came from, in Chromium and Firefox). The keys stay dead while their entries exist (7.26.49 dropped them once walked, so a Forward onto them was dead), and leave when a live shell makes the entry its own again: an entry an overlay's marker is pushed over closes that overlay on a Back, and is not gone over.
- **BREAKING (behaviour): a shell moves the browser history by itself** -- at its start since 7.26.49 (`history.go(-n)` over the dead entries a stopped shell left), and after a Back or Forward of the reader's that lands on dead entries since 7.26.51 (`history.go(±n)`). An app with its own `popstate` or `hashchange` listener hears that traversal; 7.26.49 did not say so.
- **BREAKING (behaviour): writing `selectable: false` on a `C_YUI_FORM` deselects every selected row** (since 7.26.49, which did not mark it): a host that writes it loses the selection, and its own `rowSelectionChanged` / `rowDeselected` listeners on the table hear it (checked through the form in Chromium and Firefox: 2 selected, `[2, 0]` heard, a click refused, a click after `selectable: true` selects again). No app of the tree writes it after creating the form.
- docs(README, `shell_api.md`): the limits, said precisely. **Without a next shell** the dead entries stay (a login page that stays while the reader presses Back: two dead Backs with a question over a panel); the next shell takes them off. **Without the Navigation API** they stay as in 7.26.48: with a question over a panel and three logouts the history grows 5/7/9 (Chromium; Firefox 4/6/8) and leaves five dead Backs, and with the preferences up on `/prefs` each logout leaves the action entry under their marker -- `yui_shell_unpark_route()` (7.26.48) rewrites only the entry the URL is on -- so a Back over it opens the preferences again, once per logout (three logouts: three times; measured in both browsers with `window.navigation` taken away). The 7.26.49 line "keeps the entries, as 7.26.48" did not say the second. ROUTING.md no longer says the entries of an earlier load absorb one Back each after a reload (true up to 7.26.48).
- test: `shell_history_debt.wiring.test.js` models documents (`sameDocument`, a cross-document replace that keeps the key) and `currententrychange`, and queues a landing's hashchange before its popstate runs, as both browsers do; new cases red with 7.26.50 (the walk into the earlier document, the Back onto dead entries under the reader's, a Back onto a walked key, the dead `/prefs` entry). qa-history: case (m) a page replaced by another and back (red with 7.26.50: 3 loads, both browsers) and (n) a move in the login page (red: 4 Backs to leave, 2 dead, both browsers); all 14 cases green in Chromium and Firefox. `form_time_field.wiring.test.js`: the repeated hour with the browser's `:00`, a record loaded over another with the same wall time, a clear.
- **fix(`validate-locales`): a locale could still turn a failing run into exit code 0** (in every version; 7.26.49 closed only a timer's `process.exit(0)` and `process.exitCode = 0`). `process.on("exit", () => { process.exitCode = 0 })` with a key missing said *"1 violation(s)"* and exited 0; so did an exit handler calling `process.reallyExit(0)`, and `process.removeAllListeners("exit"); process.exit(0)`; a `process.reallyExit(0)` at the top of a locale exited 0 before anything was checked, saying nothing; and a passing run whose locale throws in an exit handler exited 0 too. (A `prependListener` alone did not: the run's own handler ran after it.) The locales are now imported in a PROCESS OF THEIR OWN, which reports what each one exports (its keys and its endonym, as JSON) and ends with `process.reallyExit(0)`: no exit handler of a locale runs, and no timer of one due after the report. The run executes no code of the app, so it ends with its own verdict. A locale that ends its process before the report -- `process.exit()` or `process.reallyExit()` at its top or in a timer of 0, a signal, a top-level await that never settles -- fails the run and says so; one that holds it more than 60 s fails it too. A promise rejected or an exception thrown with nothing to catch it, in a locale, fails the run with its stack (an exception in a locale's timer used to crash the run). The cost is a node started per run: +15 to +65 ms (median) on runs of 0.25-0.7 s on the nine apps, measured alternated against 7.26.50; they read exactly the same locales, keys and endonyms, and give the same output.
- **fix(`validate-locales`): a locale's timer that ended the process cut a long list written to a pipe, and the verdict with it** (exit code 1, the list cut: 515 of 3000 lines reached a reader that read late). Nothing a locale does runs in the run any more.
- **fix(`validate-locales`): reads of an array that read nothing, in silence.** A `let` given a `?:` of array literals (at its declaration or later, `null` on a branch, a const array), a `let` whose length is set (`L.length = 1`) or given literals by `Object.assign(L, {1: "k"})`, `const [b] = X.slice(1)`, `X.slice(1)[0]`, `for(const k of X.slice(1))`, `X.slice(1).map(...)`, a rest (`const [a, ...r] = X; t(r[0])`), `X[0].at(1)`, `X.at(0).at(1)`, `X.at()`, `X.at(-1, 0)`, `X.at(...i)`, an element of an element of a `let`, and an element destructured as an array in a `for...of` or a callback (`for(const [id, key] of ROWS)`, `ROWS.map(([id, key]) => ...)`) asked for no key. Each reads its element now, or every element where the index is not known or the array may hold others by then (a `.slice()` of an array written into). An array literal written inside another one, or as the value of a property, is read by its index, as a property of an object is (7.26.47 to 7.26.50 read every element of it). On the nine apps the reads found 16 keys more in app A (its `MEASURES` and `COLS` tables, `MEASURES.map(([key, label]) => ...)`, `COLS.map(([, label]) => ...)`) and 6 in each app B GUI (the home tiles, the census images), all of them defined; nothing else changes.
- **fix(`validate-locales`): the default of a destructuring was asked for wherever it was written** (since 7.26.32): `const [a = "d0", b = "d1"] = ["x0", "x1"]; t(b)` asked for "d1", and `const {n = "d"} = {n: null}` for "d", which no run of the code reaches. The default is a value only where what it reads can be undefined (past the end, a hole, a property not written, `undefined`, a value the reader cannot know); and a default in a `for...of` or a callback destructuring (`for(const {k = "d"} of ROWS)`), never read up to 7.26.50, is read the same way.
- **fix(`deploy-round`): the states kept between rounds were kept per commit, not per package** (7.26.49). A round of `@yuneta/gobj-js` after one of `@yuneta/gobj-ui` on the same HEAD read the library's states for a package.json born with both new ranges in a move git does not see: an app whose number had gone out with the runtime's old range said "already" and would have gone out again under that number, and one born with both new ranges was raised for nothing by the second round, in either order. They are kept per package in a file with a format number (`{format: 2, entries}`): a file kept by 7.26.49 or 7.26.50 is not read, and is written again. The 64 entries used last are kept (the file was never pruned; a key holds every state of the package the history had: 0.2 to 20 KB in the repositories of the tree).
- test: red with 7.26.50 -- every way above a locale had to turn the exit code, a locale's timer ending the process under a list on its way to a pipe, the reads of an array that read nothing, the default never reached, the round of the runtime after the library's (both orders, both cases), a file of the old format, and the pruning.

## 7.26.50

- **fix(`C_YUI_SHELL` CSS): the badge of a menu item is a pill again, with no ring, so its tone can be read.** 7.26.30 drew it as a dot of 0.86rem with a ring of the page's colour around it (`box-shadow`), meant to keep a badge apart from the glyph it overlaps. After a label there is no glyph under it, and on the colour of an active item, in the dark theme, the ring read as a dark circle that ate half of the dot: a red badge and a yellow one were hard to tell apart (app C's alarms count, whose tone is the worst state). A badge after a label is now the pill gobj-ui v1 drew (a Bulma tag: 2em high, 0.75em of padding, regular weight) and has no ring. A badge pinned on the corner of an icon (`.yui-nav-badge-pinned`, the toolbar's) keeps the small dot and its ring, where it overlaps the glyph. Checked on the deployed app C in both themes, with the three tones.

## 7.26.49

- **fix(`C_YUI_SHELL`): every logout with an overlay up left dead Back entries, and they accumulated** (a regression of 7.26.47). A shell that stops leaves the history markers of the overlays it closes, and the action entry of a `stay` route under one, in place (a stopped shell never hears where a `back()` lands); nothing took them off, so each logout and login with a question over a panel added two Backs that closed nothing -- five dead Backs after three cycles, `history.length` growing each time, in Chromium and Firefox. They are dead now, by their Navigation API key, and the NEXT shell takes them off at its start with ONE `history.go(-n)` through its own landing bookkeeping (`expected_pops`): an overlay it opens meanwhile gets its marker after the landing, a route it pushes runs after it, and the position the URL holds is put back where it lands. The walk stops at the first entry that is not dead, so it never goes past one of the reader's. A `history.back()` of the stopped shell still in flight (an overlay closed by its own control in the same turn as the stop) is adopted by a shell started before it lands; without that the two traversals ran together (qa-history case l, Firefox). A reload keeps the dead keys in the tab's `sessionStorage` for the first shell of the new load: a reload with a panel up left one dead Back too (case h). A browser without the Navigation API keeps the entries, as 7.26.48. qa-history counts every Back now -- a Back that changes nothing on screen fails the case -- and runs several cycles: cases (h) to (j) are strict, (k) a login page between and (l) the in-flight `back()` are new; red with 7.26.48 in both browsers (i: 5 dead Backs, j: a Back reopened the preferences, k: 3, l: 2 in Firefox), green in both now. New `shell_history_debt.wiring.test.js` on a model with keys.
- **fix(`shell_focus_trap`): a trap skipped because its panel is out of the document is said, once per trap** (7.26.47 dropped the warning of 7.26.46 with the drop): a panel whose owner is gone keeps its `keydown` listener until a `release()` that will never come, and twenty such panels were twenty silent listeners. The warning names the panel by its classes. A panel that only moves still keeps its trap (checked in Chromium and Firefox).
- **fix(`C_YUI_FORM`): Enter on a time cell left as it was wrote it one hour back in the hour that repeats in autumn.** Chromium and Firefox write a `datetime-local` value of :00 seconds back without them (`…T02:30:00` reads `…T02:30`), so the text never matched the one written and the edit fell to the epoch of the wall time, the earlier pass of the repeated hour: a value stored as `2026-10-25T01:30:00Z` became 1792888200 (-3600 s) and the form `edited`. The box is compared with what it reads back. Checked in both browsers.
- **fix(`C_YUI_FORM`): a time cell emptied part by part stayed `aria-invalid`** (7.26.47): the last part cleared changes no value (it was already `""`), and Chromium says no `input` then. It is checked on every key too.
- **fix(`C_YUI_FORM`): a template time field with no real type (`"time.writable"`) showed no time, and a save wrote `null` over it** (a regression of 7.26.47). The template grammar gives such a spec `string`, and 7.26.47 reads a `string` time column as an ISO text, so the test-app's appointment opened empty. Such a spec is an epoch now, as a treedb time column is; `"string.time.writable"` is the ISO text. Its table cells likewise.
- **fix(`C_YUI_FORM`): a field Save refused said so to the eye only.** It carries `aria-invalid` now, and the line under it is its `aria-describedby`; a date with a part cleared shows the browser's sentence there (Chromium: "Please enter a valid value. The field is incomplete or has an invalid date."). A geolocation error of a coordinates field likewise. A clear takes off the outline and `aria-invalid` of every field (a textarea and a json editor stayed red), and the key of the line too (a language change wrote the message back into it).
- **fix(`C_YUI_FORM`): writing `selectable: false` left the selected rows selected**, with no box to untick and no click that could take them off (the check refuses it; Chromium and Firefox, Tabulator 6.6.0). They are deselected in every table.
- **fix(`C_YUI_GOBJ_TREE_JS`): a camera G6 cannot tell yet (NaN before it paints) was saved as `null`s**, which gobj-js 7.26.27 refuses with an ERROR, and a saved `[null, null]` was restored with `translateTo()`. Only a zoom above 0 and a position of two finite numbers are written; a camera not readable keeps the one saved before.
- docs(`form_time_cell_editor.js`, README): Tab in a time cell is the table's: it leaves the cell and opens the editor of the next one; the Left and Right arrows move between the parts of the box (Chromium and Firefox). The comment said Tab moved between the parts.
- **fix(`validate-locales`): a locale can no longer turn a failing run into exit code 0** (a regression of 7.26.47; up to 7.26.45 too). 7.26.47 waits for a timer of 0 before it ends, so a locale's `setTimeout(() => process.exit(0), 0)` or `process.exitCode = 0` in a timer ran first: *"1 violation(s)"*, and exit code 0. The run now ends with the code of its own verdict: what a locale writes into `process.exitCode` changes nothing, and a `process.exit()` the script did not call fails the run and says so -- also one at the top of a locale, which in every version ended the run with 0 before anything was checked. A promise a locale rejects in a timer of more than 0 ms is still not seen: such a timer is not waited for (a `setInterval` would hold the build for ever).
- **fix(`validate-locales`): an element of a const array is read by its index only when every use of the array is a read.** 7.26.47 read by index any array it did not see written into, and saw only the writes it knew: `for(X[0] of ...)`, `Reflect.set(X, 0, k)`, `Array.prototype.reverse.call(X)`, `X["re" + "verse"]()`, `O.x.reverse()` with `O = {x: X}`, a `.forEach((v, i, arr) => arr[i] = ...)`, a write through an alias, an importer or a function it is handed to -- each read the element the source wrote there, not the one the array held; `Reflect.set(ARGS, 1, shell)` before `f.apply(x, ARGS)` passed the rule per call, which 7.26.46 failed. Now any use but a read the reader knows (an element or a property, a spread, the array of an `.apply()`, a destructuring, a `for...of`, a test or an operand, `Object.freeze()`, the methods that write nothing, a callback that cannot reach the array) reads every element at any index, as 7.26.46 did; a const alias of the array, and every module of the run that imports it, are held to the same. The question is asked only where an index is read, so it costs nothing elsewhere; 3000 arrays read by index in one module stay at 0.3 s. The nine apps ask the same keys (none reads a const array by index).
- **fix(`validate-locales`): an `Object.freeze([...])` was read by every element at every position** (7.26.47): `t(...F)` with `const F = Object.freeze(["save", "a default value"])` asked for the default value, and `f.apply(x, Object.freeze([shell, "k"]))` failed the rule per call. It is read by its index, as the array it freezes. (The 7.26.47 entry also said 7.26.46 asked for the default value of `t.apply(null, ["k", "a default value"])` written in the call; there it asked for "k" only -- the default value was asked of a CONST array.)
- **fix(`validate-locales`): the elements of a `let` were read as nothing**: `t(L[1])`, `t(...L)`, `L.at(1)`, `for(const k of L)` and `const [a, b] = L` with `let L = ["a", "b"]` asked for no key, in silence. A `let` (or `var`) only ever given array literals of literals, and elements that are literals (`L[0] = "k"`, `L.push("k")`), is read by every element, at any index. (The 7.26.47 entry said a `let` was "still read by every element"; it was read as nothing, in 7.26.46 too.)
- **fix(`validate-locales`): `const [a, b] = X; t(b)`, `const {1: b} = X`, `t(X.at(1))` and `t(...X.slice(1))` read nothing**; they read their element of a const array (`.at(-1)` from the end). A rest (`const [a, ...rest] = X; t(rest[0])`) and a `.slice()` whose bounds are not integers written out stay invisible (README).
- **fix(`deploy-round`): a nested `"version"` equal to the package's own was raised in its place.** The version was found by a pattern, which took the first `"version": "x.y.z"` of the text: with `"config": {"version": "1.0.0"}` (or `scripts.version`) before the top-level `"version": "1.0.0"`, the round said `version 1.0.0 -> 1.0.1`, raised `config.version`, and deployed the new range under 1.0.0. The top object's `"version"` is replaced, and the json is read back.
- **fix(`deploy-round`): a package.json that starts with a byte order mark was refused as not json**; npm reads it, and so does the round now (the mark is kept).
- **fix(`deploy-round`): a package.json born with the range in the ROOT of a history joined to another (`--allow-unrelated-histories`) was not asked of the other history**, so a version that went out there with the old range went out again with the new one. It is asked of every package.json of the other history, by version, as one born in a commit with parents is.
- **perf(`deploy-round`): the search for a package.json born with the range is kept between rounds** (`~/.yuneta/deploy-round-history.json`; a shallow clone is not kept, and a file that cannot be read is said and read again from git). 7.26.47 read every package.json of the history again on every round while that range was the current one: on a history of 30 000 commits, 1.2 s per round against 0.25 s for 7.26.46 (which did not search); the first round still pays it, the next ones take 0.25 s.
- test: new cases red with 7.26.48 -- the exit code a locale cannot turn, the shapes of use that read every element, an importer that writes, the frozen array and the hidden write before an `.apply()`, the elements of a `let`, the destructuring, `.at()` and `.slice()`, the nested version, the BOM, the joined history and the kept states.

## 7.26.48

- **fix(`yui_shell_unpark_route`): an action route parked under an overlay (`redirect: "stay"`) no longer opens the overlay again after a logout and a login in the same turn.** A shell that stops closes its overlays, and their `on_close` unparks the route; it did so with a `history.back()`, which is asynchronous. 7.26.47 left the overlay's own marker in place at stop (so the stopped shell moves no history), and that single `back()` landed on the action entry under the marker, on the same hash: the URL stayed on the action route, and the new shell read it at start and fired the action -- the test-app opened its preferences again instead of the view. When the close comes from a shell that stops, the URL is now rewritten in place to the resting route under the overlay (`history.replaceState()`), and nothing goes back. A close by the user unparks with a `back()` as before. New qa-history case (j), red with 7.26.47 in Chromium. Checked in Chromium and Firefox.

## 7.26.47

- **fix(`C_YUI_SHELL`): a shell that stops no longer moves the browser history.** 7.26.46 retired the markers of the overlays it closed at stop with `history.back()`, which is asynchronous, and a stopped shell no longer hears where it lands. With a logout and a new login in the same turn, Chromium took the new shell's first window marker (the window stayed up with no entry, and the next Back left the app); Firefox dropped the `back()`. The markers are now left in place, inert, as a drained overlay's are: a later Back lands on one and is absorbed. New qa-history case (i). Checked in Chromium and Firefox.
- **fix(`shell_focus_trap`): a panel that only moves keeps its trap.** 7.26.46 dropped a trap from the stack the first time it was read while its panel was out of the document, for good: a modal window whose `$parent` was taken out and put back let Tab out after 3 presses. A trap whose panel is out is now skipped when the top is chosen, and leaves the stack only by its `release()`; a stale trap still never blocks later windows or a live trap under it.
- **fix(`C_YUI_FORM`): an incomplete date no longer erases a stored time.** A `datetime-local` box with one part cleared answers `""`, as an empty box does: one Backspace and Enter (or leaving the cell) wrote `null`. Enter now keeps the editor open with `aria-invalid` and a red outline; leaving the cell cancels. To clear a time on purpose, clear every part of the box. Checked in Chromium and Firefox.
- **fix(`C_YUI_FORM`): Enter in a box of the form added an empty row, and in a form of one text box reloaded the page.** The table's "add" button had no `type`, so it was the form's submit button for the browser's implicit submission; with no such button and a single text box the form submitted itself. The button is `type="button"` and the form is never submitted. In every published version. Checked in Chromium and Firefox.
- **fix(`C_YUI_FORM`): a cancelled cell edit no longer counts as `edited`.** Escape (or a box left as it was) brought the value back, but `edited` and `changes` stayed on, and closing asked "all changes will be lost". They go back to what they were when that editor opened, unless something else changed the form meanwhile.
- **fix(`C_YUI_FORM`): the time field read and wrote a `string` column as an epoch, and showed no time as January 1970.** It read every column with `parseInt` (an ISO text became 2026 seconds) and a save wrote the year (`2025`, a number) into the string column; a column with no time was shown as 1970 and saved as `0`. The field converts as the cell editor does (`form_time_value.js`: ISO for a string column, an empty box for no time); `C_YUI_TREEDB_TOPIC_WITH_FORM`'s time cells read a string column the same way.
- **fix(`C_YUI_FORM`): a time cell showed the raw epoch**; it shows the local clock the editor opens on (`2026-03-14 09:26:53`).
- **fix(`C_YUI_FORM`): the checkbox column follows `selectable` written after the tables are built** (7.26.46 read it at the build): the column is kept and hidden or shown on every write (`mt_writing`), in every table, nested ones included.
- **fix(`yui_tabulator_i18n`): the header's checkbox (select all) is named `select all rows`**, not `select row`, and the boxes change language with `yui_tabulator_relocalize()` (`C_YUI_FORM`'s `EV_LANGUAGE_CHANGED`). **New consumer key `select all rows`.**
- **fix(`C_YUI_WINDOW`): a saved rect that is not json (or json `null`) is forgotten**, as the 7.26.46 entry said.
- **fix(`deploy-round`): one commit whose package.json was not json refused the app on every round, for ever** (7.26.46). The history read every state with `JSON.parse`, so a stray comma or conflict markers anywhere before HEAD made each run say *"FAILED … cannot tell whether its version was raised"*, and named no commit. Such a state is now read by its lines (every `"version"` it holds); it is not skipped -- npm cannot build from it, but the fix may have shipped before it was committed -- so at most it raises a version once more than needed. A HEAD that is not json and holds no version is refused, naming `HEAD (<sha>)`.
- **fix(`deploy-round`): a package.json that is not json in the working tree was refused without naming the file**; it says `<file>: not json (…)` now.
- **fix(`deploy-round`): a move git does not see as a rename deployed under the number that went out with the old range** (a `git mv` with many changes, a removal and an addition in two commits, a copy). Where a package.json is born with the range and the version of the working tree, every package.json the repository had before it is read, by version. In a repository of two apps, a new app born with the range beside one that once had its number with another range spends one number.
- **fix(`validate-locales`): an element of a const array was read as every element** (7.26.46 for a spread). `f.apply(x, ARGS)` with `const ARGS = [shell, "k"]` -- the README's own example -- failed the per-call rule with `shell`, and `t.apply(null, ["k", "a default value"])`, `t(...KEYS)` and `t.call(null, ...KEYS)` asked for the default value as a key; `X[1]` in the source asked for `X[0]` too. A literal index reads that element; a hole, or past the end, is nothing. An array its scope writes into (`X[0] = k`, `.push()`, `.reverse()`, `.sort()`, …) and a `let` are still read by every element. The test of 7.26.46 passed only because its regex could not match `main.js:10 (call at line 24):`; it and eight more assertions of that shape can fail now. The nine apps ask the same keys.
- **fix(`validate-locales`): a const alias of an array, an import of one, and an `Object.freeze([...])` were spreads of what the source does not write**: `const B = KEYS; t(...B)` asked nothing (and failed the per-call rule for a key function). They are read as the array.
- **fix(`validate-locales`): a promise a locale rejected with nothing to handle it passed the run** (7.26.46: rc 0, nothing said; 7.26.45 failed with the stack). The run waits one turn of the loop before it ends, and such a rejection fails it with its stack.
- test: the script tests (`deploy-round`, `validate-locales`) spawn node and git, and get a 30 s timeout: under a loaded machine the 5 s default failed them.

## 7.26.46

- **fix(`C_YUI_SHELL`): a shell stopped with the drawer, a modal or a question open left their focus traps behind**, and every window opened afterwards believed itself under an overlay and took no focus (a regression of 7.26.45's `focus_trap_panel()`; seen after a logout). The shell now closes every overlay of its Escape stack, the top first, before its views stop: a modal's `on_close` runs (its `before_close` is not asked), a question answers what Escape answers (it never settled). Closing them retired their history markers with `history.back()`, which a new shell in the same turn could lose; fixed in 7.26.47, a stop leaves them in place. An `ok` dialog resolves as on every close: code awaiting it runs after the stop. `yui_shell_push_escape(shell, layer, handler, teardown)` takes the overlay's unconditional close as an optional fourth argument; drawers, the dropdown and `shell_modals.js` pass theirs. Checked in Chromium.
- **fix(`shell_focus_trap`): a trap whose panel left the document without being released stayed the top of the stack**, so `focus_trap_panel()` named an overlay that was gone and a live trap under it no longer heard Tab. It is dropped with its listener the next time the stack is read, and said. (for good: a panel that only moved lost its trap; skipped instead since 7.26.47)
- **fix(`C_YUI_FORM`): the checkbox column lied with `selectable: false`.** Tabulator 6.6.0's row box ticks before its toggle is refused, and its header box selects every row without asking `selectableRowsCheck`; with the default `selectableRows` the boxes did not ask `selectable` at all. The column asks `selectable` and is not drawn when the form is not selectable. (read at the build; it follows later writes since 7.26.47) Checked in Chromium.
- **fix(`C_YUI_FORM`): a click in a nested table also toggled the row holding it** (the click bubbled to that row, where SelectRow listens), and a Shift+press started its range selection. Both stay in the nested table.
- **fix(`C_YUI_FORM`): a `time`/`now` column could not be edited.** Tabulator's `datetime` editor with a `format` needs luxon, which nothing gives gobj-ui: it logged *"'date' editor 'format' param is dependant on luxon.js"*, opened empty, and threw when committed (*"reading 'fromISO'"*). A `datetime-local` editor of the form's own reads and writes the column as the form's time field does (epoch seconds, or ISO for a string column), to the second, named after its column. (the field itself read a string column with parseInt and wrote an epoch into it, and an incomplete date committed `null`; both fixed in 7.26.47)
- **fix(`C_YUI_FORM`): a half-typed cell was not `edited`**, so a host that asks `edited` before reloading or closing the form by code dropped it without a question. Typing in a cell editor is `edited` at once, as typing in a field. (and a cancelled edit stayed `edited`; fixed in 7.26.47)
- **fix(`C_YUI_FORM`): the guard that closes a cell editor before a wipe (7.26.45) reads Tabulator internals (`modules.edit.currentCell`, `cancelEdit()`)**; a Tabulator without them is said in the log, and a test pins the names against the installed Tabulator.
- **fix(`C_YUI_WINDOW`): a saved rect with no size (0 x 0) was restored into the attributes** while the window showed the CSS minimum; it is said and forgotten, and the window opens where it would. An entry that is not a rect is forgotten too (it was said on every open). (text that is not json was not; fixed in 7.26.47) A rect only off screen is kept: the attributes are the desired place, clamped on every resize.
- test: the slowest scans of `i18n_key_functions.test.js` get a 30 s timeout.
- **fix(`deploy-round`): a merge could deploy a raised range under a number already out.** The history of an already raised range was asked of ONE commit, the newest whose parent had another range, and `git log -G` does not see a merge. So when `main` raised the app's version with the old range and a branch raised the range by hand, the merge (either way) was "already", and the new bundle went out under the version main had shipped; the same when a merge raised again a range lowered by hand. Every state of the package.json is read now, by its VALUE (every branch merged in, a merge combining two sides, MERGE_HEAD of a merge in progress); the version is raised when any of them carries it with another range.
- **fix(`deploy-round`): a package.json MOVED after its range was raised by hand was taken for one born with the range**, and went out under its old number. A rename is followed to the old name.
- **fix(`deploy-round`): a shallow clone is read as far as it goes.** 7.26.45 refused every shallow clone, also one of depth 2 that holds the commit before the raise, and did not say how to fix it. Refused only when cut where the range was already raised; the message says `git fetch --unshallow`.
- **fix(`validate-locales`): a locale that leaves a timer running no longer holds the build.** A locale is imported, so its code runs: a top-level `setInterval` held the process for ever (a passing run since the script existed, a failing one too since 7.26.45). The script exits once what it wrote has left, so a long list on its way to a pipe still arrives whole.
- **fix(`validate-locales`): the place a give-up names (`past X`) no longer depends on the order of the code.** A const read before and kept was named itself (`past K10` with `t(K10)` above the read, `past K2` without); each kept read now keeps the first node it reached at each step.
- **fix(`validate-locales`): a method named by a const or by a template, and a spread of an array the source writes out, are read**: `t[M](x, k)` with `const M = "call"`, ``t[`apply`](x, [k])``, `t[B](null, k)`, `i18next[T](k)`, `[…][MAP](t)`, `API[N](…)`, `t(...["k"])`, `t.call(x, ...["k"])`, `t(...KEYS)` and `t.apply(x, KEYS)` with `const KEYS = ["k"]`, and the same for a key function (a spread to a key function failed the per-call rule). The nine apps ask the same keys.
- **docs(README):** the "invisible" list said an `.apply()` of an array the source does not write out was invisible for a key function; it fails the per-call rule. The list now names what stays invisible: a computed name the reader does not follow to one string, and a spread of what is no written array.

## 7.26.45

- **fix(`C_YUI_FORM`): a click on a row did the opposite of what `selectable` says** (7.26.44). With `selectableRows` in `tabulator_settings`, Tabulator's SelectRow toggles the row on its own click, and the form's `rowClick` toggled it again: with `selectableRows: true` a click selected nothing, and with `selectable: false` it selected the row. `selectable` is now Tabulator's `selectableRowsCheck`, and the form toggles nothing; with the defaults nothing is selected, as before. Checked in Chromium with Tabulator 6.6.0. The test double now toggles a row on its click as Tabulator does: the test of 7.26.44 passed against a double that did not.
- **fix(`C_YUI_FORM`): a reload, Undo, Clear or close with a cell editor open in any row but the first broke the table.** Tabulator 6.6.0 closes the editor while it wipes its rows, and the redraw that follows walks rows already wiped (*"Cannot read properties of undefined (reading 'add')"*): a reload left the old rows beside the new ones (6 rows for 3) with uncaught errors, the form's destroy then threw, and a close logged *"cannot destroy table"*. The editor is closed first now, dropping what is typed in it. In every published version.
- **perf(`C_YUI_FORM`): a nested table is built with its rows**, not built empty and loaded after its build (a second layout and a redraw 30 ms later, per row). Chromium, Tabulator 6.6.0, one nested row each: 300 rows with a nested table each 3.2 s -> 2.4 s (7.26.42: 40 s), 7641 layouts instead of 12141. The growth is still more than linear (75 rows 0.4 s, 150 0.95 s): each nested table is a Tabulator, and each build forces layouts whose cost grows with the page.
- **fix(`C_YUI_WINDOW`): Escape closed the window under a toolbar menu opened after it.** The window stops Escape at its container, so the shell's Escape stack never saw it. Each entry of the stack carries an order, and a window yields the key when an overlay was pushed after it started (new `yui_shell_escape_order()`).
- **fix(`C_YUI_WINDOW`): a window opened under a modal took the focus where it could not be seen**, and Tab gave it back to the modal. A window that is not modal leaves the focus where it is while a focus trap that does not contain it is up (a modal window, a dialog, the drawer, a menu); it opens under the overlay and is there when it goes. New `focus_trap_panel()`.
- **fix(`C_YUI_SHELL`): an Escape that closed a cell editor in a shell dialog left the focus on `<body>`.** The dialog on top takes it back, as a window does since 7.26.43.
- **fix(`C_YUI_SCHEMA_EDITOR`, `C_YUI_NODE`): what they retire with `gobj_post_event()` (7.26.43) stayed subscribed until destroyed.** A click of the retired drawing with the editor in `ST_COLUMNS` was *"Event NOT DEFINED in state"*, and a click of a retired nav navigated. The host unsubscribes it when it takes it off the page.
- **fix(`C_YUI_WINDOW`): a saved position that is not a rect of four numbers was dropped without a word**; it is a warning now.
- **fix(`validate-locales`): the verdict on a deep read no longer depends on the order of the code.** A const kept the values of its FIRST read, cut at the depth that read had reached: with `J0 = K10` and J16 28 consts from the key, `t(J16); t(K10)` failed on `K2` and did not ask for K10's key, while `t(K10); t(J16)` passed. A const, a property, an element and the returns of a function are now read once and keep the steps they took (`kept_values()`). A read that goes past 24 steps is given up as a whole, and nothing read on the way is kept. A call is now a step: up to 7.26.44 it started the count again, so thirty nested calls were read through, although the README said "calls". The real apps read nothing deeper than 10 steps, and their key sets are unchanged.
- **fix(`validate-locales`): a give-up is said at the READ, with the place the count went past** (`` src/main.js:30: the reader gave up on `J16` (past `K2`, src/main.js:4) ``; in 7.26.45 the place depended on what was read before -- `past K10` when `t(K10)` came first; fixed in 7.26.46). The message says what a step is: each const, alias, call, property, element and branch of `?:` / `||` / `??`. Up to 7.26.44 twelve consts that branch were "more than 24 steps deep (a chain of consts, aliases or calls that long)", and the line was the deepest link's, possibly in another file.
- **fix(`validate-locales`): thirty aliases of any function failed the build** (`const f1 = f0; … f30(1)`: "gave up on `f5`"). A chain of aliases of a function is followed to its end; it is a give-up only when it can end in a translator or a function of gobj-ui. The same for aliases of an array written into, in a module that publishes a list (`list_mutations()`).
- **fix(`validate-locales`): `.bind`, `.call` and `.apply` written as computed members were not read**: `t["bind"](null, "k")`, `t["call"](x, "k")`, `t["apply"](x, ["k"])`, `yui_shell_show_info["call"](null, shell, "k")`.
- **perf(`validate-locales`): a module of many `let`s is no longer quadratic** (each read walked its whole scope for its writes): 3000 lets, 15 s -> 0.16 s (`write_sites()` indexes a scope's writes in one walk).
- **fix(`validate-locales`, `check-markup-strings`): a long list of violations is no longer cut short.** Both called `process.exit(1)` right after writing it, dropping what was still on its way to a pipe (an app with 6000 violations read through `| grep` printed 1261 to 6000 of them; a late reader got none). They set `process.exitCode`; a setup error throws `Abort` (exported). test-app's validator and deploy-round's final exit likewise.
- **fix(`I18N_KEY_FUNCTIONS`): the toolbar brand's id is the fallback of its `aria_label` AND its `name`** (where it reaches a key, `handle_toolbar_action()`); `build_toolbar`'s item id likewise. The fallbacks test checks both directions now.
- **fix(`deploy-round`): the history of a range is read by its VALUE, and a shallow clone is refused.** The commit that brought the range is the newest whose parent has ANOTHER range (a reformat of the line made a repeated round raise the version twice); a shallow clone whose HEAD raised the range by hand went out under its old number (`git rev-parse --is-shallow-repository` refuses it). A range found already raised logs `range  already ^x.y.z, version raised` (it said `range  raised`).

## 7.26.44

- **fix(`C_YUI_FORM`): a click on a row of a form's table WROTE the
  `selectable` attribute with no value instead of reading it**
  (`get_selectable_state()`, there since v1). gobj-js up to 7.26.21 wrote it
  `false` and answered 0, so a click never selected a row and silently
  switched `selectable` off; gobj-js 7.26.22 refuses a write with no value and
  answers -1, which read as "selectable", so a click on a row logged *"Attribute
  value of the wrong type"* and called `toggleSelect()` on a table that selects
  no rows (*"Cannot read properties of undefined (reading 'add')"*, found by
  the console check of app C's device settings after 7.26.22). A click now
  selects a row only when the form is `selectable` AND its table selects
  rows (`selectableRows` true or a number in `tabulator_settings`, off by
  default): with the defaults, nothing is selected, as before. Test `form_table_rows.wiring.test.js` ("a click on a
  row", red with gobj-js 7.26.22). (It did the opposite -- Tabulator toggles the row on
  its own click as well; fixed in 7.26.45.)
- **test:** the suite runs against gobj-js `^7.26.22` (its devDependency was
  `^7.26.3`, so the library's own tests did not see what the runtime of its
  consumers does; that is how the line above reached a deployed app).

## 7.26.43

- **fix(`C_YUI_FORM`): Undo gives the tables back the values the form was
  loaded with, and the record stays as loaded.** Tabulator keeps the objects
  it is given (`Row.setData()` copies nothing) and writes a cell edit into
  them. The form handed it the objects of its `record`, so an edit wrote into
  the record -- and into the host's own object -- and `ac_undo_record()`
  loaded that record again and cleared `changes` and `edited`: the tables kept
  the edit, the close did not ask, and a later save sent what the reader
  believed undone (app C's device settings: alarms and their
  triggers). Each table now gets its own copy of the rows, and what a save
  publishes is a copy too (`table_values()`): it was the table's own row
  objects, so an edit after the save wrote into what the host had been given.
  Checked with Tabulator 6.6.0 in Chromium. Test
  `form_table_rows.wiring.test.js` (red on 7.26.42).
- **fix(`C_YUI_FORM`): two loads before a table is built draw its rows once.**
  Each load hung its own `tableBuilt` listener and `clear_data()` skipped a
  table not built yet: a form started with a `record` and sent
  `EV_LOAD_RECORD` in the same turn drew `hot, wet, hot, wet`, and a Clear
  before the build was undone by the build. One load waits per table now; a
  later load replaces it and a clear drops it.
- **fix(`C_YUI_FORM`): a row's nested tables live as long as the row.** Nothing
  destroyed them: a reload, an Undo, a Clear, a deleted row and the form's own
  destroy left them in Tabulator's registry with their observers (five reloads
  of two rows: 3 -> 13 tables, 12 of them outliving the form). And a row drawn
  again (`redraw(true)`, a column rebuilt) built its nested tables anew, EMPTY,
  so a save then sent every nested table as `[]`. A row builds its nested
  tables once, from its own data, and puts them back when it is drawn again;
  reload, Undo, Clear, `rowDeleted` and the destroy destroy them. With three
  levels, `get_form_values` no longer puts the grandchildren in the outer row.
- **perf(`C_YUI_FORM`): a table loads its rows in one call and is redrawn
  once.** A row at a time (`addRow()`, a re-render plus a `dataChanged` that
  copied the whole table, and a redraw 30 ms later) was quadratic. Chromium,
  Tabulator 6.6.0: 150 flat rows 5.2 s -> 0.11 s, 300 flat 20.6 s -> 0.14 s,
  300 with a nested table each 38.9 s -> 3.0 s (dev machine; the
  growth is still more than linear: 75 rows 0.5 s, 150 1.3 s -- see 7.26.45). The form's own load is a new
  internal event, `EV_LOAD_TABLE_ROWS {table_id, rows}`; `EV_ADD_TABLE_ROW` is
  only the reader's new row now and lost its `loading` key. Both are internal:
  no host sends them.
- **fix(`C_YUI_WINDOW`): `focus`, `modal` and `keyboard` are implemented;
  they were declared and inert up to 7.26.42** (a window took no focus, did not
  close with Escape, kept nothing in and had no role). A window is
  `role="dialog"`, named by its title (`aria-labelledby` on the `title_prefix`
  / `title` halves, so the name changes language; an `is-sr-only` title under
  a caller's `header`). When it starts in answer to the reader (a press, a
  key: the browser's user activation) it takes the focus (`focus`: an element,
  a selector, the n-th control of the body; by default the window itself,
  `tabindex="-1"`) and gives it back to the opener when it goes, if the focus
  was in it; a window the app opens on its own (a Developer window restored at
  start up, a push of the backend) leaves the focus in the page, and a modal
  one always takes it. Escape closes it the way its ✕ does (`EV_CLOSE_WINDOW`,
  so `EV_WINDOW_TO_CLOSE` still vetoes or asks) unless what it was typed in
  took it (new `escape_is_taken()`, `src/escape_taken.js`: a handler that
  called `preventDefault`, an IME composition, an element that left the
  document with the key, a search box holding text, a `textarea`, a
  `contenteditable`). `modal: true` hangs it over a backdrop in the shell's
  dialog layer (new `yui_shell_modal_layer()`), `aria-modal`, Tab kept inside,
  never in the dock (`manager` ignored, with a warning). No API break, but a
  visible change: Escape now closes a focused window (`keyboard: false` keeps
  the old behaviour). Tests `window_dialog.wiring.test.js` (red on 7.26.42).
- **fix(`C_YUI_WINDOW`): a window's saved position and size are whole
  pixels** (`auto_save_size_and_position`): `getBoundingClientRect()` answers
  fractions of a pixel under a zoom or a device pixel ratio, and they were
  saved and written into the integer attrs `x`, `y`, `width` and `height` --
  which gobj-js 7.26.22 refuses, as the C kernel does. They are rounded on a
  move, a resize and a restore, so an entry saved before with fractions still
  restores. Test `window_rect_rounding.wiring.test.js`.
- **fix(`C_YUI_SCHEMA_EDITOR`): a topic clicked in the drawing destroyed the
  drawing inside its own click.** The drawing publishes `EV_NODE_CLICK` from
  inside G6's dispatch of that click, and the editor stopped and destroyed it
  there: the gobj under its own publication, its G6 graph under its own event
  (gobj-js 7.26.22 says it as an ERROR). The screen still changes at once; the
  drawing leaves the page at once and is destroyed on the next turn
  (`EV_DESTROY_DIAGRAMS`, posted to itself). Test
  `schema_editor_diagram_click.wiring.test.js`.
- **fix(`C_YUI_NODE`): the item a node is showing, clicked again, destroyed
  its nav inside the nav's publication.** The same hash navigates in the same
  turn, the node renders again inside `EV_NAV_CLICKED`, and the render
  destroyed the nav that published it. The navs a render leaves go off the
  page at once and are destroyed on the next turn (`EV_DESTROY_NAVS`). Test in
  `node_nav_events.wiring.test.js`.
- **fix(`C_YUI_WINDOW_MANAGER`, `C_YUI_WINDOW`): the floating dock covered a
  full-screen window** -- the foot of a phone sheet or of a maximized window
  at a bottom corner, the ✕ and minimize at a top corner (every `responsive`
  dock with no `inline_selector` floats on a phone). The dock publishes its
  band (`--yui-dock-inset-top` / `--yui-dock-inset-bottom` on the root
  element) and a full-screen window leaves it free: a maximized window is that
  band shorter while a floating dock shows. A window minimized with the focus
  in it gives the focus to its dock chip, and one brought back from its chip
  takes it (it dropped to `<body>`). A window destroyed after its dock no
  longer logs *"gobj dst DESTROYED"*. Test `window_dock_band.wiring.test.js`.
- **fix(`C_YUI_SHELL`, `shell_modals`): the shell's dialogs and questions had
  no name for a reader** (`role="dialog"` with no `aria-labelledby`: a reader
  said "dialog" and nothing else). A modal is named by the halves of its title
  (an `is-sr-only` title when it has no dialog chrome), or by its message; a
  question is named by its title and described by its message, or named by
  its message. A modal with neither logs a warning (no caller has one). The
  separator dot of a title, and of a dock chip's name, is decorative
  (`content: "·" / ""`): a reader read "#1 ·demo window". Test
  `shell_dialog_names.wiring.test.js`.
- **fix(`C_YUI_SHELL`): the shell's Escape closed the dialog on top for ANY
  Escape** -- one typed in a Tabulator cell being edited cancelled the edit
  and closed the dialog with it. It leaves what `escape_is_taken()` says was
  taken (above). Visible change: Escape in a `textarea` of a dialog no longer
  closes it. Test `shell_escape_taken.wiring.test.js`.
- **fix(`shell_focus_trap`): the focus trap gave the focus to controls that
  are not drawn.** The adaptive dialog's back arrow (`display:none` on a
  laptop) is the first control of every dialog, so the focus never entered it
  and every Tab was swallowed: no dialog could be reached from the keyboard.
  Only drawn controls count now.
- **fix(`C_YUI_SHELL`): the menu a right-click opens is named as its
  trigger.** `attach_context_action` handed the shell `{id, action}`, which
  dropped the item's `aria_label` and `name`, so a `context_action` dropdown
  was named by the raw id. It hands the whole item with the secondary action
  in its place. `SHELL.md` said `context_action` works on "any item kind"; it
  says what the code does now (an action item and the connection).
- **fix(`C_YUI_NODE`): the path a node draws is named `label || node_id`,
  like its other navs.** With no `label`, a path drawn as a `"submenu"` was
  headed by its menu id (`node.path./tree`), a key no locale can hold, and its
  `aria-label` was "navigation".
- **fix(`yui_shell_show_modal`): an `async` `before_close` that ends in
  `return;` and asked nothing is said in the log.** It settles with
  `undefined`, which is a veto (a `.then()` that returns nothing on "no" is
  the documented idiom, and it stays one), so the modal did not close and
  nothing said why. When the guard opened nothing through the shell, the shell
  logs *"before_close settled with undefined and asked nothing"*; a guard that
  asked logs nothing.
- **fix(`yui_tabulator_relocalize`): a column group without a `field` is
  said.** Tabulator binds a title to the locale by `field`, and a group has
  none, so its title stayed in the build language with no word. Given
  `titles`, a group without a `field` is logged; a group given a `field` (no
  row reads it) is relocalized like any column. The README says how.
- **fix(`validate-locales`): the landing of a section index is named like its
  entry, and a menu drawn as a `submenu` is headed by its id.** The landing is
  labelled `name || aria_label || id` (`shell_section_index.js`), but 7.26.42
  asked for the id of every entry with no `name`, so `{"id": "m_index_aria",
  "aria_label": "index aria", "submenu": {"index": true, ...}}` asked for a key
  nothing draws (the 7.26.42 note that both are labelled `name || id` was
  wrong about the section index). A menu a zone draws as a `"submenu"` is
  headed by its id (`render_submenu`: `nav_label || menu_id`): that id is
  asked for now. The menu a right-click opens (`context_action`) is read like
  the one a click opens.
- **fix(`validate-locales`): what a `.bind()` binds is read where the bind is
  written.** `yui_shell_show_info.bind(null, shell, "k")` asks for "k" and is
  held to the per-call rule at the positions it binds; a parameter bound there
  failed nothing, though the same call without the bind fails. The forwarder
  search finds a function that hands its parameter on that way (before, the
  complete-table test passed with one in the library). `t.bind(null, "k")`
  asks for "k" too, where 7.26.42 listed it as invisible.
- **fix(`I18N_KEY_FUNCTIONS`, `validate-locales`): an item's id is a key only
  for an item with no name.** A table entry may declare positions as the
  `fallbacks` of another: `card_descriptor` / `cards_grid_descriptor`, the
  item renderers of `c_yui_nav.js` and the toolbar entries of the shell
  declare the id behind the name and the aria label (the brand behind its
  `aria_label`). `card_descriptor({id: "card_internal_id", name: "save"})`
  asked for "card_internal_id", and `{id: row.id, name: "ok"}` failed the
  per-call rule. The table test proves every `fallbacks` against the code, and
  credits a key function's `fallbacks` to a hand-off only when the names
  arrive with the id (`{...it}`, not `{id: it.id}`).
- **fix(`validate-locales`): a const is read once, and where the reader gives
  up, the build fails.** A chain of consts that doubles at every link (`const
  O1 = c()? O0 : {...O0, ...O0}`) was read again at every read: three times
  slower per link, and at twelve links a `RangeError` that named no file. A
  const's value, and the properties and elements of a literal reached from a
  declaration, are read once now. And the reader stopped in SILENCE at 24
  steps: a chain of 24 aliases, or of 12 consts that branch, asked for nothing
  at its far end and the build passed. Every place the reader gives up (a
  chain too deep, a const that leads back to itself, more than 10000 values)
  now fails with the file and the line. No consumer and no module of the
  library hits one, and a test holds the library to it.
- **fix(`validate-locales`): a `code` is a key only where the library makes
  one.** Every `code` property of every file was asked for (`{code: "en"}`
  asked for "en"), and so was every `add("error"|"warning", x)`,
  `classList.add("error", "has-text-danger")` included. A `code` is a key in
  the modules whose codes reach `t()` (`CODE_KEY_MODULES`: `schema_validate.js`,
  `schema_import.js`, `c_yui_schema_editor.js`, pinned by a test), or where an
  app lists it in `attr_keys`.
- **fix(`validate-locales`): `eval?.()` is an indirect eval.** It counted as a
  direct one, and the `let`s of its scope were no longer followed.
- All of the above: the nine consumer trees ask for exactly the same keys as
  with 7.26.42, in the same time.
- **fix(`deploy-round`): a refusal leaves the whole app as it was, a range is
  never lowered, and a range raised by hand raises the version.** Every
  `package.json` of a target is checked before any is written (with
  `range_dirs: [m1, m2-without-the-dependency]` m1 kept its raised range and
  went 2.0.0 -> 2.0.1 while the app was FAILED). A range ahead of the version
  is refused (with `--no-wait`, a stale sibling tree turned `^7.26.50` into
  `^7.26.42`), and a registry that serves a newer version than the tree stops
  the round at once and says the tree is behind (it waited 150 s and said "not
  serving this version yet"). A range found already raised raises the version
  unless the git history of the `package.json` shows the two moved together;
  the round run twice, or a `package.json` two apps share, is raised once; a
  history it cannot read, or a version that is not x.y.z, refuses the app.
  Tests `scripts/deploy-round.test.js` (new, six cases, red on 7.26.42).
- **docs(README):** the `EV_WINDOW_TO_CLOSE` example is back under its
  paragraph; the limits of `dataChanged` (`setData()` / `replaceData()`, and
  `history`'s undo of a cell edit or a row move); the badge "turn" (a socket
  message already queued joins it, and is said in the same announcement);
  why the json editor's search, repair messages, context-menu tip and
  sort/transform modals stay in English (vanilla-jsoneditor 3.13.0 has no i18n
  option; only a fork would change them); `keys["map"](t)` is read since
  7.26.42, not before. The i18n rule is written once, in the README: this
  repo's `CLAUDE.md` and the yunetas one point to it.
- **test:** one-line bodies with statements expanded across the wiring tests.

## 7.26.42

- **fix(`validate-locales`): an unmarked `let` is followed only when EVERY
  write to it is read, and 7.26.35's "exact, so it fails nothing new" is
  withdrawn.** Some writes did not count as writes: a destructuring loop head
  (`for([k, label] of rows)`, `for({k} of rows)`, `for([k] in obj)`, `for
  await`), a `var` declared again in a `for...of` / `for...in` head, and a
  module `var` declared again outside its top level (a block, a `for(;;)`
  init, a `switch` case, an array pattern). So `let key = "-"; for([key,
  label] of rows) el.setAttribute("data-i18n", key)` asked for the key `"-"`
  and failed the build, which 7.26.32 passed. Every write counts now, a direct
  `eval()` and a member written by a loop head or a destructuring too; a write
  the reader does not read leaves the `let` not followed, as a dynamic value
  always did. A marked `let` written that way no longer gets a false *"make it
  a const"*, and a `var` of a class `static {}` block is that block's own
  (before, it was not seen, and an outer `let` of the same name was read in
  its place). The rule stays flow-INSENSITIVE, by design: every literal the
  `let` is given in its scope is asked for, also one an `if` keeps from the
  read, so a sentinel that is no key fails -- the README says so, with the way
  out: write the sentinel `null`, or give the key its own `const`. Tests:
  `every write to an unmarked let counts` and
  its unit twins (red on 7.26.41).
- **fix(`validate-locales`): a TRANSLATED text where a key is read fails,
  marked or not.** A text given to `t()` (`t(t("k") + "!")`), to an `i18n` /
  `code` / `data-i18n*` value (`{i18n: t("k")}`, `el.dataset.i18nTitle =
  t("k")`) or to a `data-i18n*` attribute, and one held in a `const`: up to
  7.26.41 only a marked one failed there. No consumer had one, and no module
  of the library has (a test scans the 99 and proves itself on a mutated
  one). `scan_ast()` reports them in a new `translated_errors`.
- **fix(`validate-locales`): the callbacks it reads, exactly, and `.bind()`.**
  Read like `keys.map(t)` now: `.findIndex()`, `.findLastIndex()`, the
  `.call()` / `.apply()` of an iteration method (`Array.prototype.map.call(keys,
  t)`), `keys["map"](t)` and `Array.fromAsync(keys, t)`; in those forms, and in
  `Array.from(keys, cb)` (never read before), the first parameter of a function
  callback is an element. The README lists the forms; nothing else is read
  (`reduce`, `sort`, an alias of a method, `Reflect.apply()`). A `.bind()` with
  arguments is counted: what a call of `t.bind(null, k)` is handed is
  i18next's options and is no longer asked for as a key, and a key function
  bound with its first arguments (`yui_shell_show_info.bind(null, shell)`) is
  read at the right positions -- before, its key was not asked for, and a data
  argument passed the per-call rule unmarked. The consumers ask for the same
  keys as with 7.26.41, in the same time.
- **fix(`validate-locales`): the `id` a nameless menu or toolbar item is named
  by is a key it asks for.** Since this version `C_YUI_NAV` names a menu item
  with no `name` by its `aria_label`, else its `id`, and the shell names a
  toolbar item, the menu of its dropdown and an entry of that menu `aria_label
  || name || id` (below): each is a key, and the validator read only `name`,
  `aria_label` and `tooltip`. `keys_from_shell_config()` asks for the `id` where
  the library uses it: a menu item with neither a `name` nor an `aria_label`, in
  every layout; one with no `name` in a breadcrumb that shows its labels, or one
  that opens a section index (both are labelled `name || id`); and a toolbar
  action item, the menu of a dropdown (not an avatar's, which is "user menu")
  or a drawn entry of that menu, with neither. No consumer has such an item:
  the nine trees ask for the same keys. Tests: `a menu item with no name is
  named by its key…`, `a toolbar item with neither aria_label nor name…`.
- **fix(`C_YUI_SHELL`): every change of a badge is said, and said as text.** A
  reader hears the shell's live region as it stands when the turn of the loop
  is over, and each change REPLACED its text: of two changes in one action
  only the second was ever said -- the test-app's *alerts* button moves the
  toolbar's count and the Modals entry's in one action, so the control pressed
  was never announced. Every change of a turn is said now, in ONE message, a
  line of the region each (`.SHELL_BADGE_NEWS`): a badge that moves twice in
  the turn says its last count, one whose count goes away in the turn it came
  is not said, two controls of one name with one count say it once. The turn
  is closed by `EV_CLOSE_BADGE_NEWS`, an INPUT event the shell posts itself on
  the first change (`gobj_post_event()`: a deferral through the machine, not a
  time); no output event is added, so no host declares anything. And the
  message is TEXT: i18next escapes an interpolated value for HTML by default,
  so *"Événements d'alarme"* was read *"d&#39;alarme"*. Test:
  `src/nav_item_badge.wiring.test.js` (red before).
- **fix(`g6_canvas_tab_order`): the canvas of a graph is named.** Since 7.26.28
  the main canvas of every G6 graph is in the Tab order, and a reader landing
  on it heard nothing. It carries a `title` and an `aria-label` through `t()`
  with their keys, and `role="region"` (as maplibre names its canvas: ARIA
  forbids a name on an element with no role), and it changes language with the
  page. Each view says which graph it is: `json graph`, `gobj tree graph`,
  `treedb graph`, `fsm graph`, `schema graph`; `keep_canvas_tab_order(gobj,
  graph, name_key)` takes the key. **New consumer keys: `json graph`, `gobj
  tree graph`, `treedb graph`, `fsm graph`** (an app that mounts a graph fails
  its prebuild without them). Test:
  `src/g6_canvas_tab_order.wiring.test.js` (red before).
- **fix(`C_YUI_NAV`): an item without a `name` is named by a key.** Its raw id
  was its `aria-label`, with no key and no title; an accordion head without one
  was a button with no name at all; and a declared `aria_label` went only to the
  tooltip. The name is now its `name`, else its `aria_label`, else its id, a KEY
  in every layout, with a title. Test:
  `src/named_controls.wiring.test.js`.
- **fix(`C_YUI_SCHEMA_EDITOR`): what opens a treedb or a topic is a named
  control, and the topics table is a table.** A card had no `title` nor
  `aria-label`; it has both now (the orphans card by its key, which it used to
  be handed translated, for good), and its counts are its description. A topic
  row was a `<tr role=button>` with no name, which a reader hears as a button
  with no cells: the row is a row again, and the topic's name in it is a real
  `<button>`, while the pointer still opens the topic from anywhere in the row.
  Two topics of one name are told apart by the id that describes each opener.
  The row's own keydown went too: it also took an Enter pressed on the row's
  edit or delete button, and opened the topic instead. Test:
  `src/schema_editor_openers.wiring.test.js` (red before).
- **fix(`yui_gclass_view`): a gclass viewer goes where the window it was opened
  from goes.** It was given the element its opener hung from as a `$parent`
  (the body, between a logout and the next login), and a named parent is the
  host's choice, which no shell moves: after the login it stayed in the body,
  above the new shell's dialogs, while its opener moved into the shell. Opened
  from a window in the place the shell gives every window, it takes that place
  with no `$parent` now, and follows the shell with it. Test:
  `src/window_layer.wiring.test.js` (red before).
- **fix(`C_YUI_SHELL`): with two shells alive, destroying the last one gives its
  windows to the other.** `yui_shell_of()` fell back to the last shell CREATED,
  and that fallback went empty when it was destroyed: its windows and the dock
  went to the body, above the remaining shell's dialogs. It falls back to the
  last shell still alive now. Test: `src/window_layer.wiring.test.js` (red
  before).
- **fix(`yui_shell_show_modal`): what a guard's promise settles with is the
  answer.** Since 7.26.38 any promise from `before_close` was a veto, so an
  `async () => true` left a modal nobody could close. `true` closes the modal
  now, as a `true` answered at once does. Anything else is the veto it was:
  `undefined` (what the library's guard and app C's settle with: their
  "yes" closes the modal itself, through an event), `false`, or a rejection
  (now logged). A Back that asked gets its entry back when the promise settles.
  Test: `src/modal_guard_back.wiring.test.js` (red before).
- **fix(`C_YUI_SHELL`): a toolbar item, a row of its menu and the menu itself
  are named by a key, with a title.** The rule is `aria_label`, else `name`,
  else the id (the toolbar keeps `aria_label` first: its `name` is often a
  symbol, `ES/EN`); the avatar and the connection dot fall back to the
  library's `user menu` / `backend connection` from the start. Up to 7.26.41 an
  item with neither was named by its raw id, with no key and no title, and an
  avatar's menu said "user" while its button said "user menu". Test:
  `src/named_controls.wiring.test.js` (red before).
- **fix(`g6_canvas_tab_order`): the focused canvas of a graph can be seen.** G6
  writes `outline: none` on its canvases inline, so the canvas the Tab order
  reaches showed nothing. The main canvas takes `G6_MAIN_CANVAS`, and
  `src/g6_canvas_tab_order.css`, imported by the module, draws the focus ring at
  `:focus-visible` in the link colour's readable form, inset, with no
  transition. Test: `src/g6_canvas_tab_order.wiring.test.js` (red before);
  checked in Chromium on both schemes.
- **fix: one rule names a menu entry everywhere** -- its badge announcement,
  its row in the site map, and the tab strip or section-index landing it
  opens: `name`, else `aria_label`, else the id. A toolbar row in the site map
  follows the toolbar rule. In the site map a route is no longer a label (it
  stays in its column), another menu's group shows its id as plain data, and
  the root row keeps the brand's wordmark. Tests:
  `src/nav_item_badge.wiring.test.js`, `src/route_map_model.test.js`,
  `src/named_controls.wiring.test.js` (red before).
- **fix(`validate-locales`): the `id` a `C_YUI_NODE` node with no `label` is
  named by is a key it asks for, and so is every row the site map labels.** The
  library names a node `label || id` as a key -- in its parent's navs, as the
  label of its own navs, as its crumb and in the site map -- and the validator
  read the `label` only. It asks for the `node_id` of a root that draws a label
  (it has children or a path) and the `id` of every child spec without one,
  down the whole tree; and, mirroring the site map, the id of a nameless row of
  a menu entry's dropdown action and of every nameless row under a toolbar item
  that is not the brand, at every level. No consumer has such a node or row: the
  nine trees ask for the same keys.
- **test-app / docs:** a demo window takes its number as `title_prefix` and
  its kind as the key `demo window`, so its bar and its dock chip change
  language. `C_YUI_WINDOW_MANAGER` no longer says the site map and the json
  windows live in the popup layer.

## 7.26.41

- **fix(`C_YUI_FORM`): what the reader does to a TABLE is `edited`, whatever
  the record the form opened with.** A form opens CHANGED when its record lacks
  a field the template fills with its default, and that also UNWIRED the
  tables' `dataChanged`: it was wired again only by a save, an undo or a load
  of what is stored, after a 200 ms timer. So in a form that opened changed,
  adding a row, editing a cell, deleting a row or editing a nested table marked
  nothing -- and since 7.26.39 the close asks only for `edited`: the window, or
  the sheet with its ← and the browser's Back, closed without a question and
  the edit was lost. In app C that is the settings of every device
  without its alarm colours, whose alarms and triggers are tables (and the
  same after a refused save, which loads what is stored). Each table is wired
  ONCE now, when it is built -- a nested one too, which its row builds whenever
  the row is drawn -- and never switched off; the rows the form loads itself
  are muted where Tabulator says it, inside `addRow()`, so a table built after
  the load returned (`tableBuilt`) does not count either. No timer is left.
  Test:
  `src/form_table_edits_ask.wiring.test.js` (its six cases of the defect red
  before the fix; the three that are not, a form with a complete record among
  them, pass on both).
- **fix(`text_title_formatter`): a change of language no longer adds a copy of
  every column title.** Tabulator APPENDS the Node a title formatter returns to
  the title's holder, never emptying it, and runs the formatter again on every
  `setLocale()` -- which `yui_tabulator_relocalize()` calls: each change of
  language added one more copy (*"Id dispositivoId dispositivo"*, the alarms
  and the history of app C since its 2.0.1). The formatter empties the
  holder first. A title formatter of an app's own that returns a Node must do
  the same; the README says how. Test: `src/yui_text.test.js` (red before).
- **feat(`yui_tabulator_relocalize`): the column titles change language too.**
  A third argument, `{field: title}` in the new language, goes into the
  table's locale, where Tabulator binds each column's title: they are drawn
  again and no column is rebuilt (`updateDefinition()` re-renders every row,
  and a row formatter that builds a nested table builds it again, empty).
  `C_YUI_FORM` uses it: the titles of its tables were drawn at build and never
  again, so its labels changed language and its table headers did not.
  Tests: `src/yui_tabulator_i18n.test.js`, and the form's in
  `src/form_table_edits_ask.wiring.test.js` (red before).
- **fix(`deploy-round`): an app is tested before it is deployed, and every step
  shows what it says.** After its build, the app's `npm test` (or the command
  its manifest entry names in `test`, with `test_env`) runs, and a red test
  leaves it undeployed: app E went out six times with its catalogue check
  red. The output of install, build, test and deploy goes to the console as it
  comes: a warning of a step that exits 0 was swallowed, and of a failing step
  only its last three lines were shown. A range the round cannot raise safely
  -- not a caret range of the version's major (an exact one, a `~`, a `^1.x`
  that a v2 would rewrite) -- and an app version that is not x.y.z refuse the
  app, which used to be deployed unraised. And a TEMPLATE is a target: its
  `range_files` are raised without a version, nothing is installed, its
  `build` is the check that generates an app from it (app A's
  `templates/js_gui/generate.sh --check`), and it has no host to read back.

## 7.26.40

- **fix(`C_YUI_UPLOT`): the values of the Y axis can be read on the dark
  scheme.** uPlot always draws a Y axis -- its `setDefaults()` makes `axes[1]`
  whether it is given or not, with its own black -- and the chart inked only
  the axes the host handed it: by default ONE, the X. Every chart of the
  library had a Y axis black on near-black in the dark (a user's report, the
  cards of app C; app A and gui_agent alike). The ink of the axes
  and the palette move to a module of their own, `src/yui_uplot_ink.js`:
  `yui_uplot_axes(axes)` pads the axes to the X and the Y and gives each the
  ink of the theme, read when uPlot draws, keeping what the host gave -- so an
  app that builds a uPlot of its own gets the same axes (app C's
  history chart). Test: `src/uplot_ink.test.js` (the chart's half red before
  the fix).

## 7.26.39

- **fix(`C_YUI_FORM`): closing asks only for what the reader changed.** A
  record that lacks a field with a default opens CHANGED -- the default fills
  the field, and the save lights to store it -- and the close of its window or
  sheet asked *"all changes will be lost"* every time, about nothing the reader
  would lose: in app C, 16 of 19 devices (a save before 7.26.33 had
  wiped their alarm colours), on every close of their settings. A new attr,
  `edited`, says the READER changed the form since it was loaded, saved or
  undone, and it is what `EV_WINDOW_TO_CLOSE` asks about; `changes` keeps
  meaning that the form is not what is stored. Clearing and pasting are
  changes of the reader now: they wrote their values and marked nothing, so a
  form cleared or pasted into kept its save off. Test:
  `src/form_close_asks_for_edits.wiring.test.js` (red before the fix).

## 7.26.38

- **fix(`yui_shell_show_modal`): a guard that ASKS before a modal closes asks
  once.** The browser Back takes the modal's history entry before its
  `before_close` runs; a guard with unsaved changes opened its question and
  answered `false`, and the modal took its entry back at once -- ABOVE the
  question's own. The next Back, the one meant for the question, reached the
  modal instead, which asked again: every Back stacked one more question, and
  on a phone Back is a gesture. A guard that asks now answers the question's
  PROMISE: a veto, and the modal takes its entry back once the question is
  over (or not at all, when the answer closed it). Same contract as the
  `asking` close of `C_YUI_WINDOW`. `C_YUI_TREEDB_TOPIC_WITH_FORM`'s record
  form, the library's own sheet with an unsaved-changes guard, answers its
  confirm's promise. Found making app C's device views sheets on a
  phone. Test: `src/modal_guard_back.wiring.test.js` (red before the fix).

## 7.26.37

- **fix(`tabulator.css`): the editor of a boolean cell is a box to tick, not
  the whole cell.** The rule that makes a cell's editor fill it (`width` and
  `height` 100%, so a text box does not shrink when the cell enters edit
  mode) reached EVERY `input` of the cell -- the checkbox of Tabulator's
  `tickCross` editor too, drawn as a square the size of the cell: on a phone,
  validating an alarm in app C opened a huge empty box. Checkboxes and
  radios keep their own size now, and on a touch screen (`pointer: coarse`)
  take 1.5rem, a size a finger can hit. Header filters, the same. Test:
  `src/tabulator_css.test.js`.

## 7.26.36

- **fix(`C_YUI_WINDOW_MANAGER`): the title of a dock chip changes language.**
  A window whose title has a DATA half (`title_prefix`, a device id) gives
  its chip a COMPOSED title -- "BCM2835-… · Alarmas del dispositivo" -- and no
  key can carry a composed text: the chip's `title` and `aria-label` stayed in
  the language the window was opened in (a reader took the `aria-labelledby`
  of 7.26.35, which changed; the tooltip did not). The dock now hears the
  `EV_LANGUAGE_CHANGED` of the shell that holds it -- following the shells
  across a logout, as it follows them for its place -- and composes them
  again. Found by app C's QA, which switches the language and reads
  every name again. Test: `src/window_layer.wiring.test.js`.

## 7.26.35

The library half, the validator, and the deploy round.

- **fix(`C_YUI_WINDOW`, `C_YUI_SHELL`): a window outlives a logout again, and
  the next shell takes it in.** 7.26.31 put a window whose host names no
  `$parent` in the shell's overlay layer -- and the layer goes with the shell.
  A window that is not the shell's child (the developer window of gui_agent,
  gui_treedb and app A, parented to the app) stayed alive with its DOM
  detached, the shell of the next login never placed it again, and the first
  click on *Developer* closed the invisible one. A shell now tells, when it is
  built and when it is destroyed, every gobj that asked
  (`yui_shell_watch_changes()`, the input event `EV_SHELL_CHANGED`): a window
  takes its place again in its own action -- the body while there is no shell,
  the next shell's window layer once there is one -- and a window its host had
  placed inside the dying shell takes the window place from then on. A window
  created before the first shell is taken in by it. Its Back entry goes with
  the shell that held it. The inline dock moves to the next shell's zone the
  same way. A window parented to the app therefore stays on screen over the
  login after a logout, as before 7.26.31: an app that does not want it
  destroys its session windows at logout (app B and app C do).
  Test: `src/window_layer.wiring.test.js`.
- **fix(`C_YUI_SHELL`, `C_YUI_WINDOW`, `C_YUI_WINDOW_MANAGER`): every window
  of the library lives in a WINDOW layer under the drawer, in ONE z-order**
  (`yui_shell_window_layer()`, `yui_shell_raise_window()`, new). In the overlay
  layer itself a managed window's z-index -- a counter that grew on every focus
  -- passed the drawer's 18 after a few focus changes, and a drawer opened under
  the windows. The site map, the raw json of the treedb graph and topics, the
  gclass viewer opened from no window and the json of a treedb topic form named
  the POPUP layer: above the drawer, and in the way of the toolbar's dropdowns,
  which opened behind them where they met. And there were two orders: the dock
  raised its windows to a counter of its own, a window without a dock sat at 3
  and rose by being moved to the end of its parent -- so a window opened later
  without a dock opened UNDER any docked one, and no click brought it up. One
  number orders them all now: a window opens on top; a press brings it up, a
  docked one through the dock's `EV_FOCUS_WINDOW`, one without a dock through
  its own `EV_SHOW`, which raises by the number instead of moving the element
  (a move took its focus and the press that started on it). Tests:
  `src/window_layer.wiring.test.js`, `src/window_stacking.wiring.test.js`.
- **fix(`C_YUI_WINDOW_MANAGER`): the floating dock lives in the shell's popup
  layer**, at its top: above every window, below the dialogs and the toasts.
  It was `document.body` at z-index 1000000, above the whole shell -- clickable
  over a dialog's backdrop, over the toasts. **A chip of the dock is no control
  itself:** it was a `role="button"` holding the ✕ button -- one control inside
  another, whose name read the label and then "close". It holds two sibling
  buttons now: the toggle (minimise / bring back, named by the window's title,
  through the FSM: `EV_TOGGLE_WINDOW`, an input event), and its ✕ (`close`).
  QA scripts that clicked `.yui-dock-chip` click `.DOCK_CHIP_TOGGLE`. Tests:
  `src/named_controls.wiring.test.js`.
- **fix(`C_YUI_TREEDB_GRAPH`, `C_YUI_TREEDB_TOPICS`): "print-tranger failed"
  is drawn translated.** On a drill the fallback travelled as `error`, which
  the JSON viewer draws as it came: the raw key, in English, in every
  language. It travels as `i18n` now (`EV_SUBTREE_ERROR {path, i18n}`); the
  backend's own words stay `error`. Test: `src/treedb_json_drill.wiring.test.js`.
- **fix(`C_YUI_SHELL`, `C_YUI_NAV`): a badge is part of its item's name, and a
  change is said with it.** The badge of 7.26.30 was its own `role="status"`:
  it said "3" with no word of what has three, it was `hidden` while empty (the
  first count was most likely never said), and inside a `<button>` (the
  toolbar, an accordion head) it was not in the tree. The control is now
  labelled by itself and its badge (`aria-labelledby`,
  `name_control_with_badge()`): "Alarms 3". A change is said once, in one live
  region of the shell that is always there, with the item's name ("Alarms,
  3", new key `{{name}}, {{n}}`) -- the same count again, or a count going
  away, is no news. Tests: `src/nav_item_badge.wiring.test.js`,
  `src/yui_badge.test.js`.
- **fix: the controls the library drew without a name.** The find boxes of
  C_YUI_JSON, C_YUI_JSON_GRAPH, C_YUI_GOBJ_TREE_JS and C_YUI_GCLASS (no
  `title`); the dock's chip; a crumb and a card of C_YUI_NAV; a topic tab of
  C_YUI_TREEDB_TOPICS; a link of the site map (named by its label,
  `aria-current` on "you are here"); the buttons of a file field; the ✕ of a
  selected option of a Tom Select (English "Remove", out of the keyboard's
  reach: `remove this option`, pressed by Enter or Space); the box Tabulator
  draws in a cell being EDITED, named after its column at the moment of
  editing (`yui_tabulator_name_editor()`); the menu of the json editor of a
  form, translated and named after each render, and drawn again on a
  language change (`form_json_editor_names.js`); its CONTEXT menu too
  (`onRenderContextMenu`: its items carry no class, so each is known by the
  icon it is drawn with, the column it stands in, its place in a dropdown and
  the editor's mode -- never by its words --, an item the library does not
  know stays in English rather than mislabelled, and the arrow that opens a
  dropdown is `more options`); and the aria-label maplibre writes once on the
  map's canvas and its default markers, which stayed "Mapa" after a switch.
  What the json editor draws with no hook -- its search box, its repair
  messages, the tip of its context menu, its sort and transform modals --
  stays in its English. Tests: `src/named_controls.wiring.test.js`,
  `src/table_editor_name.wiring.test.js`,
  `src/form_json_editor_names.wiring.test.js`,
  `src/lib_maplibre_relocalize.test.js`.
- **fix(`C_YUI_FORM`, `C_YUI_TREEDB_TOPIC_WITH_FORM`): a field label and a
  column header change language by the key that translated them.** The label
  is translated by `'<topic>.<col>'`, then `'<col>'`, but the key it was
  re-translated by asked only `'<col>'`: a label translated by its topic's key
  alone carried its translated TEXT as the key and never changed language
  again; one translated by both switched to the bare column's text at the
  first change. The column header of a topic form had the same cascade and
  the same fault (the apps with a shell did not show it: the view rebuilds its
  columns on `EV_LANGUAGE_CHANGED`). Tests: `src/form_label_i18n.wiring.test.js`,
  `src/treedb_column_title.wiring.test.js`.
- **New keys every app must define** (its `validate-locales` asks for them):
  `{{name}}, {{n}}`, `remove this option`, `format json`, `compact json`,
  `sort`, `transform`, `open context menu`, `table view`, `text mode`,
  `tree mode`, `table mode`, `edit key`, `edit value`, `enforce string`,
  `cut`, `cut formatted`, `cut compacted`, `copy formatted`,
  `copy compacted`, `duplicate`, `extract`, `remove`, `convert to`, `insert`,
  `structure`, `object`, `array`, `value`, `insert before`, `insert after`,
  `table cell`, `table row`, `edit row`, `duplicate row`, `remove row`,
  `more options` (app E, which mounts no form: only the first).
- **`scripts/deploy-round.mjs`: raising the range raises the app's version
  too**, its third number, in the same edit of each package.json: a
  new range is a new bundle, and an "About" that showed one number for five
  bundles (app B, through four rounds) named none of them. A
  package.json whose range was already raised is not touched again, so a
  round run twice bumps once; a version that is not x.y.z is left, and said.
- Docs: the package description, `SHELL.md` and `TODO.md` said the v1 line
  serves app C too (only app D now); "six apps" are seven.
- **`validate-locales`: what the reader still did not see.**
  - **A translator handed as a CALLBACK.** `keys.map(t)`, `.forEach(t)` (and
    the other iteration methods), `Array.from(keys, t)` hand each element to
    t() as a key: the elements are read like any other key -- a const array,
    a published list, an import of one --, and an array the reader cannot
    follow fails the rule per call unless the call is marked
    (`/* i18n: data */ rows.map(t)`). What `promise.then(t)` / `.catch(t)`
    hands it is a key no source writes: marked, or it fails. A translator
    handed to a FUNCTION (`{t: t}`, `yui_tabulator_lang(t)`) is not one of
    these: it is how gobj-ui receives one.
  - **A destructured translator**: `const {t: tt} = i18next` and a parameter
    `{t: tt}` are the member `.t`, like `i18next.t`: `tt("k")` asks for "k",
    and `/* i18n: data */ tt("k")` at a key position fails as a translated
    text (it passed, and its key was not asked for).
  - **`setAttributeNS(ns, "data-i18n-title", k)`** is read like
    `setAttribute()`.
  - **A text BUILT from a translation is a translated text**: `t("k") + ":"`,
    `` `${t("k")}:` ``, `t("k").toUpperCase()`, `[t("a"), x].join(" ")`. At a
    key position it fails like `t("k")`, marked or not (unmarked it used to
    fail with *"cannot follow"*, whose advice -- the marker -- let it pass),
    and a marker standing on one anywhere else a key is read (`t()`, an
    `i18n` / `data-i18n*` value) fails too: *"hand the key, not t(key)"*. DOM
    built with one is DOM.
  - Left as documented limits (README, "What stays INVISIBLE"): a translator
    called through what is no name of it (`(0, t)(k)`, `[t][0](k)`,
    `Reflect.apply`, `Function.prototype.call.call`), a key bound with it
    (`t.bind(null, k)`), a parameter a closure returns (`const inner = () =>
    key; t(inner())`), and a translated text held in a marked `let`.
  Tests: `validate-locales.test.js` and `i18n_key_functions.test.js`.
- **A published list mutated through an ALIAS or a NAMESPACE fails**:
  `const a = X_I18N_KEYS; a.push(k)` (and a `let` given nothing but the
  list), `import * as M from "./m.js"; M.X_I18N_KEYS.push(k)`. A mutation
  through a function the list is handed to, or by
  `Array.prototype.push.call(X, k)`, stays a documented limit. Test in
  `validate-locales.test.js`.
- **A list marker over a template is checked against NARROWER templates**. The
  shape test let `` /* i18n: <the questions' list> */ `monitor ${control}` ``
  pass, because "monitor confirm start" matches `^monitor .*$`: swapping
  gui_agent's two monitor lists was caught at two of its sites. A key of the
  template's shape that a narrower marked template builds (one whose shape
  lies inside it, `monitor confirm ${control}`) is that template's now, so a
  template whose every key of its shape is a narrower one's fails, naming it
  -- a swap is caught at every site. Test in `validate-locales.test.js`.
- **An UNMARKED `let` that is only ever given literals is followed** where
  `t()`, an `i18n` / `code` value or a `data-i18n*` attribute reads a key.
  When every value a plain `let` / `var` is given in its scope -- its
  initializer, every `=`, `||=`, `??=`, `&&=` -- is WRITTEN as a string
  literal, a const bound to one, `null`, another such `let`, or a `?:` / `||`
  / `??` of those, it can only ever hold those literals, and each is asked of
  the locales: exact, so it fails nothing new (a missing key fails as any
  key does). A `let` given anything else -- a property of a table, a call, a
  parameter, data, a `+=` -- stays the documented invisible case; a marked
  `let` keeps its rules (*"make it a const"*), and at a key position of a key
  function a `let` still fails the rule per call. It is not the reader's
  general following, which reads a member of a table as ANY value of it:
  that would have asked gui_agent's terminal key bar for its control
  sequences (`let name = pair[2] || pair[0]`) and app A for "—". The
  consumers ask for 37 keys more, all defined: gui_agent 14, app A 9,
  app E 8, gui_treedb 4, test-app 2. Tests: `an UNMARKED let that
  only ever holds literals is followed` (and its unit twin).
- None of the other new forms is used by any consumer: apart from those 37
  keys, the keys every consumer's run asks for are unchanged (gui_agent,
  gui_treedb, app A, app B's two GUIs, app E,
  app C, test-app), and so is the time (gui_agent, median of 20
  alternated runs: 0.68 s without the `let` rule, 0.69 s with it).
- Docs: the 7.26.32 entry below said gui_agent's monitor named its list in
  "three calls": it publishes two lists, named in five calls.

## 7.26.34

- **fix(`C_YUI_FORM`): a table that does not validate refuses the save.**
  Tabulator's `validate()` answers `true`, or the LIST of the cells that
  failed, and `validate_form()` asked `!validate()` -- which a list never
  is: a cell left empty in a `required` column of a table field (an
  app C alarm without its id, a trigger without its measure) was
  saved as it was. It asks `validate() !== true` now, for every table and
  every table nested in its rows; Tabulator marks each bad cell, and the
  first one is brought into view. Test:
  `src/form_table_validator.wiring.test.js`.
- **feat(`C_YUI_FORM`): a template item may carry its own Tabulator
  validators.** What a host knows and a schema cannot say: an item of a
  table's template with `validator` (a validator's name, a function of
  `(cell, value, parameters)`, or a list of them) has its column run them
  besides `required`. A template that comes as json carries none; the host
  adds them to its copy before handing it on -- app C refuses a
  trigger whose value its measure can never match (a text for a number).
  Same test.
- **fix(`C_YUI_FORM`): filling a form with colour fields no longer warns on
  Chrome's console.** `clear_data()` -- which runs before every record is
  written into the form -- set every input to `null`, and a colour input
  refuses the `""` that `null` is written as: the browser keeps its black,
  and Chrome logs *"The specified value "" does not conform to the required
  format"*, one line per colour field each time the form is filled (three
  per opening of an app C device's settings). A colour input is
  cleared to `#000000` now -- what it showed anyway -- and the readout
  beside its swatch is told, so a Clear no longer leaves the old value
  written next to a black swatch. The test double reflects an element's
  `type` as a browser does (`test/dom_double.js`). Test:
  `src/form_template_field.wiring.test.js`.

## 7.26.33

- **fix(`C_YUI_FORM`): a template field saved in 'exec' mode is the dict its
  fields fill again, not `null`.** In 'exec' mode (the default) a `template`
  field is a sub-form, a `<fieldset>`: a NODE of the record, whose value is
  built by the fields inside it, which `get_form_values()` writes after it.
  7.26.8 sent that node through the json conversion like a field somebody
  typed, which handed its `null` on; `kw_set_dict_value()` then refused to
  write the fields below a `null` (*"segment 'alarm_colors' is not a dict or
  a list"*), and the save stored the node as `null`. Seen in app C:
  every save of a device's settings wiped its alarm colours. The node is now
  written as `{}` before its fields, as before 7.26.7, and skips the
  conversion. 'edit' mode (a jsoneditor, the treedb topic form) was not
  affected. Test: `src/form_template_field.wiring.test.js`.

## 7.26.32

On the i18n key validator.

- **fix(`validate-locales`): a recursive helper no longer hangs the build.**
  7.26.29's reader of a call (`t(pick())` reads what `pick` returns) read the
  function again at every call of it, recursively and with no cache: `MAX_DEPTH`
  bounded the depth, not the width. A helper that calls itself in two branches
  (`label_of(n)` walking up a tree, `return label_of(n.parent)`) took more than
  two minutes (7.26.28: 12 ms), and in three it never ended. What a function
  returns is now read ONCE and cached, its values kept unique (a value is its
  node), and a recursion is not followed: a call of a function being read is a
  value the reader cannot follow -- so `n.name` stays data, "cannot follow"
  unmarked at a key position and legal marked `/* i18n: data */`. The case
  that hung runs in ~40 ms (whole script), three branches in ~0.1 s, a chain
  of 200 helpers in 14 ms. Tests in both test files.
- **The search for forwarders sees how a function hands a parameter on, and
  FAILS on what no position can name** (`src/i18n_key_functions.test.js`).
  It followed `opts.title` and a destructured parameter; it now also follows
  `opts?.title`, `arguments[1]`, `rest[0]`, a destructuring in the BODY
  (`const {title} = opts`), a copy (`{...opts}`, `Object.assign({}, opts)`),
  and every translator below. A parameter handed on through what no position
  can name -- `t(k.toLowerCase())`, a concatenation, a template,
  `Object.entries(opts).forEach(([k, v]) => t(v))`, a rest parameter walked,
  `arguments[i]`, an array pattern -- fails, naming the function, the
  parameter and the line, until it is restructured or marked (new export of
  the reader: `param_flows()`). It found four in the library, all marked
  where they are handed: the column labels of a form's template
  (`build_html_form`, `template2columns`: the host's schema, data), a label's
  key read back from its DOM (`c_g6_nodes_tree.js` `name_form_control`), and
  `mark_field_validity`'s message (`C_YUI_FORM_I18N_KEYS`). A gobj's own
  state -- a `priv` anywhere on the path, what is read from a parameter
  `gobj` -- is no caller's key.
- **The table is CORRECT, not only complete.** The same search started from
  NO table must find every entry at every position, with the same
  `exported`; an entry nothing forwards to fails (up to 7.26.31 an extra entry
  passed all 34 tests). It found two: `create_floating_icon` is exported by
  its module and the table said `exported: false` (calls from another module
  were not read: fixed), and `yui_selection_bar`'s `1.actions[].label` was
  true but unprovable -- the label travelled through a DOM property
  (`$b._yui_label`) no reader follows. `yui_selection_bar()` now paints each
  action's label from the actions themselves through a `paint_label()`
  helper (new entry `yui_table_select.js paint_label [1]`), with the same
  behaviour. The rounds of the search are recomputed from the table of the
  round before, so a `tr` of the library is not read as a translator once it
  is in the table. Test: `the table is CORRECT`.
- **One notion of a TRANSLATOR, used everywhere.** Up to 7.26.31 a translator
  was a call NAMED `t` or `tr`. It is now also i18next's `t` imported under any
  name (`import {t as tt}`), a const alias (`const translate = t`), a
  `.bind()` (`i18next.t.bind(i18next)`), a re-export of a file the reader
  reads, called as `t?.(k)`, `t.call(x, k)`, `t.apply(x, [k])`. An ARRAY given
  to it is i18next's list of fallback keys, each one asked for
  (`t([k, "fallback"])`; every array counted as DOM). A translated text at a
  key position fails whatever the translator is called, MARKED too, with
  *"hand the key, not t(key)"*: a marked `tr("save")` passed, and an unmarked
  one failed with *"cannot follow"*, whose advice -- the marker -- then let it
  pass. Tests in `i18n_key_functions.test.js` and `validate-locales.test.js`.
- **A key function is read however a call reaches it**: an import under any
  name, a re-export from a file of the app (`export {yui_shell_show_info as
  say} from ...`), a const alias, a map in a const (local or imported:
  `API.info(...)`), `.call()`, `.apply()` (new exports: `call_kind()`,
  `is_translator_call()`). No consumer does it today; the call sets the
  validator finds in the library and in every consumer are identical to
  7.26.31's.
- **New places a key is read**: `el.dataset.i18nTitle = k` (`dataset.i18nX`
  IS the attribute `data-i18n-x`; it was not even a place), and an attribute
  or property NAMED by a const: `el.setAttribute(ATTR, k)`, `{[ATTR]: k}`,
  `x[ATTR] = k`.
- **The reader follows an IMPORT** of a const or a function into the module it
  names, when that module is one it reads (a file of the app, a module of the
  library), re-exports included; and a destructuring of a const
  (`const {title} = OPTS`). The consumers ask for keys they handed to `t()` and
  nobody read: app B's `NAV_MODES` (its shared GUI package, imported by
  its dialogs module: "stacked strips", "back to parent", "breadcrumb") and
  `VALID_THEMES` (that package and app A: "light", "dark"). All were defined;
  no other key set of any consumer changed.
- **A `data` marker hides no key.** It failed on a literal, a const or a call
  of the module returning literals; it now also fails on a call of an IMPORTED
  function (or an imported const) that is one -- the hole of 7.26.29 moved to
  another module --, on a call whose returns MIX keys with
  data (the reader does not read such a call, so the marker hid the key:
  *"split the branches"*), and on an array of string literals (no
  `createElement2` spec: its second slot is the attrs; it counted as DOM). The
  library had the mixed case twice: `refusal_text()` of `C_YUI_TREEDB_GRAPH`
  and `C_YUI_TREEDB_TOPICS` returned the backend's words or "print-tranger
  failed"; it returns the words only, and the call writes the fallback. Under
  a list marker such a call is checked instead: its keys are asked for and
  must be in the lists (it pins "this field is required" of
  `C_YUI_FORM_I18N_KEYS` now).
- **A marker attaches through a parenthesis** (`/* i18n: data */ (a || b)`
  marked nothing, and the error claimed it stood before no place a key is
  read), and one that attaches nowhere says what it stands before and why
  that is no place: *"the value a variable is DECLARED with"*, *"a value
  ASSIGNED"*, *"RETURNED"*, *"inside a concatenation"*.
- **A list marker on a template checks its shape**: `` /* i18n: X_I18N_KEYS */
  `monitor ${control}` `` (directly, or through the `let` it marks) needs a
  key of `X_I18N_KEYS` that matches `^monitor .*$`, or it fails. gui_agent
  marked as data the keys its monitor BUILDS, `monitor ${control}` and
  `monitor confirm ${control}`; it publishes them now, six in each of two
  lists (`C_AGENT_MONITOR_I18N_KEYS`, `C_AGENT_MONITOR_CONFIRM_I18N_KEYS`),
  and its five calls name those lists, so every one of the twelve is asked for
  (none was). Test in `validate-locales.test.js`.
- **A published list is an `export const`, and is never mutated.** A list
  declared with `let` or `var` fails (it was read, and a `.push()` on it hid
  keys: the 7.26.29 entry said a spread of a `let` failed, which was true only
  of an unpublished one), and so does a mutation of a published list --
  `.push()`, `.splice()`, `.unshift()`, `.fill()`, `X[i] = k`, `X.length = n`,
  `Object.assign(X, ...)`, `delete X[i]` -- in its module and wherever it is
  imported (new export: `list_mutations()`). Tests: `a
  published list is an export const, and one that is MUTATED fails`.
- Speed: the reader resolves every callee by what binds it (to find the
  aliases, the imports, the re-exports), and that costs: gui_agent, the
  largest consumer, runs in ~0.60 s (7.26.31: ~0.43 s). A file is parsed once,
  shared by the scan and by the reader that follows an import into it.
- Docs: the README ("Conventions → i18n") and `CLAUDE.md` say what the test
  and the validator find, and list what stays INVISIBLE (a key reaching a
  translator through an unmarked `let`, a translator or a key function
  reached through a parameter or a `let`, a key stored in a heap object and
  read back elsewhere, ...). The `CLAUDE.md` claim that the test *"FINDS
  every such function"* was more than it did.

## 7.26.31

From the migration of app C to v2, QA'd on the deployed page.

- **fix(`C_YUI_WINDOW`): a window lives in the shell's overlay layer.** With
  no `$parent`, a window mounted on `document.body`, and `.yui-shell` is
  `position: fixed` -- a stacking context of its own -- so a window at z-index
  11 covered the WHOLE shell, its modal layer (99) and its toasts (120)
  included. The confirmation a window's own close asks ("all changes will be
  lost", the settings form of a device) opened UNDER the window that asked
  it, where no click could reach it; any dialog, toast or toolbar dropdown
  opened with a window on screen, the same. It mounts in the shell's
  `overlay` layer now (above the content, below the dropdowns, the dialogs and
  the toasts), the dock still ordering the windows among themselves; on the
  body only when there is no shell, and a `$parent` the host names still wins.
  Test: `window_layer.wiring.test.js`.
- **fix: every control carries a `title` as well as its `aria-label`.** Three
  kinds had the name and no title, all drawn or named after the render:
  Tabulator's header filters and its row-selection boxes
  (`yui_tabulator_name_filters()`, `yui_tabulator_name_row_selects()`, test
  `yui_tabulator_i18n.test.js`), and the fields of `C_YUI_FORM` -- its
  inputs, selects and Tom Select boxes (`name_form_control()`), and the
  coordinates box. A filter box shows only its placeholder, which goes as
  soon as something is typed in it.

## 7.26.30

- **feat(`C_YUI_NAV`, `C_YUI_SHELL`): a menu entry can carry a badge.**
  `badge` on a nav item -- in `app_config.json`'s menus and submenus, and in
  the items given to `yui_shell_set_submenu()` -- draws a count (or a short
  text) with exactly the rules of the toolbar badge: `0` / `""` / `null` show
  none, over 99 reads `99+`, a `role="status"` live region that a write of
  the same value does not touch. The item contract had listed `badge` for a
  long time while nothing rendered it; app C's "alarms" entry, coming
  from v1, needs it.
  ```json
  { "id": "alarms", "name": "alarms", "icon": "yi-triangle-exclamation", "route": "/alarms",
    "badge": 0, "badge_tone": "warning" }
  ```
  - **`yui_shell_set_nav_item_badge(shell, item_id, value, tone?)`**, the twin
    of `yui_shell_set_toolbar_item_badge()`, moves it at runtime:
    `yui_shell_set_nav_item_badge(shell, "alarms", 3)`. It reaches EVERY
    instance of the id -- a menu hosted by two zones (a rail on desktop, an
    icon bar on a phone) draws the entry twice, and a drawer may repeat it --
    by sending the new input event `EV_SET_ITEM_BADGE {item_id, badge,
    badge_tone}` to every `C_YUI_NAV` of the shell, which repaints it in
    place. The value is KEPT: each nav holds it in its new `badges` attr, so
    a rebuild (`yui_shell_set_submenu()`) draws it again, and the shell holds
    it for the navs it creates later (a `submenu.index` landing mounted after
    the call). Once set, it wins over the `badge` of any item with that id:
    the field only seeds the paint. An id no menu declares is a silent no-op,
    as the toolbar's.
  - Where it sits: on the corner of the icon where the entry is an icon over
    its label (`icon-bar`, `cards`, a stacked item) or an icon alone; after
    the label in `vertical`, `drawer`, `submenu`, `tabs` (before a closable
    tab's ✕) and an `accordion` head or leaf. `breadcrumb` draws none,
    deliberately: a crumb names a step of the way in, and the count belongs
    to the entry that leads there. Logical class `NAV_ITEM_BADGE`.
- **feat: a badge takes a TONE.** `badge_tone` on a toolbar or menu item, and
  an optional fourth argument to both setters --
  `yui_shell_set_nav_item_badge(shell, "alarms", 3, "danger")` -- one of
  `"danger"` (the default look), `"warning"`, `"info"`, `"success"`,
  `"primary"`, `"link"`, drawn as Bulma's `is-<tone>` on the badge (the raw
  token as a fill, its `-invert` as the ink, in both themes). It says how bad
  the count is: app C's v1 badge was coloured by the worst state of
  the alarms. An unknown tone is logged (`log_error`, never silent) and drawn
  with the default look. Each call states the whole badge, so a call with
  three arguments draws the default look, as it always did, and the tone is
  kept across a nav's rebuilds like the value.
- **refactor: one badge, `src/yui_badge.js`.** `badge_text()` /
  `badge_node()` moved out of `c_yui_shell.js` into a module the toolbar and
  the nav share (with `badge_tone()`, `paint_badge()`, `BADGE_TONES`), and
  the stylesheet splits the toolbar badge's rule into the LOOK, `.yui-badge`,
  and where each one sits (`.yui-toolbar-badge`, `.yui-nav-badge`,
  `.yui-nav-badge-pinned`). The toolbar badge looks as it did and gains a
  logical class, `TOOLBAR_ITEM_BADGE`. Its first paint is a Text node now: a
  declared `badge` starting with `<` reached `createElement2()` as markup in
  an app without `set_strings_are_text(true)` (the setter always wrote text).
- `card_descriptor()` / `cards_grid_descriptor()` (`nav_cards_helpers.js`)
  take an optional `badge_of(it, pinned)`; without it a card is drawn as
  before.
- test-app: the alerts button moves the toolbar badge AND the Modals menu
  entry (rail, icon bar and drawer) through a count, `99+` and none, each in
  a tone; Tab B, the Beta card and Tokens (side submenu, accordion) show a
  declared badge in their layouts.

## 7.26.29

- **Every function that forwards a key is in `I18N_KEY_FUNCTIONS`, and a
  test finds them.** The table said a function that hands a parameter to
  `t()`, `i18n` or `data-i18n*` belongs in it, and nothing held it to that:
  17 were missing (`name_form_control`, `create_form_field`,
  `item_li`, the four `build_toolbar_*_item`, `col_title_formatter`,
  `add_topic_card`, `card_descriptor`, `render_node`...), so a literal handed
  to one would have gone unasked. `src/i18n_key_functions.test.js` now finds,
  with the validator's reader, every function that hands a parameter -- or
  what it reads from one: `opts.title`, a destructured `{label}`, each
  `items[].name`, through a `let` too -- to `t()`, an `i18n` / `code` /
  `data-i18n*` value or a key position of the table, to a fixpoint (a
  function handing its parameter to one it found is one too). A function
  called by name must be in the table with that position; one nothing calls
  by name (an FSM action, a callback) has no call to read and marks what it
  hands on (`ac_register_window`, the `ac_mt_command_answer`s, the treedb
  form's cell actions); a path through a gobj's `priv` is its own state, no
  position. The table grew from 61 entries to 100 (39 functions, 6 entries
  with new positions; `card_descriptor`, `cards_grid_descriptor` and
  `open_gclass_view` are exported). The markers moved to where the value
  ENTERS: the nav's items and the shell's toolbar where the library reads
  its config, a schema's columns and topics, the backend's answers.
- **A `data` marker is a claim too**: on what the reader follows to keys and
  nothing else -- a literal, a const or a `?:` branch that is one, a call of
  a function of the module that returns literals -- it fails (*"marked as
  data, but what it marks is the key ..."*), in the library and in an app.
  `yui_shell_show_info(shell, /* i18n: data */ pick())`, `pick()` returning a
  literal, passed and its key was never read.
- **The rule per call holds the APP's own code**: `validate-locales` fails a
  key position of a key function, in the app's source, given what the reader
  cannot follow and unmarked (a `let` with literals, an options variable, a
  concatenation, a parameter of a wrapper of the app's own), with the file
  and the line. Only the library was held to it, so those gave rc 0. A
  TRANSLATED text there fails even marked: `t("k")` handed to
  `yui_install_ask_once({message})` or `yui_shell_show_info()` is translated
  again and marked `data-i18n` with the translation, and never changes
  language -- hand it the key. DOM at a key position is no key: an array
  spec, `createElement2()` / `createOneHtml()` / `html_markup()` of gobj-js,
  `text_node()`, `document.createElement()`, a const or a `let` only ever
  given one -- known by where it comes from, never by a variable's name.
  Four consumers had violations to fix (gui_agent 13, gui_treedb 4,
  app A 4, app B's shared GUI package 3); app E and the js_gui scaffold had
  none.
- **The reader reads more**: a key written as a member (`attrs.i18n = k`,
  `attrs["data-i18n-title"] = k`); `String(x)` and a template that is only
  `${x}`, as `x`; the default of a parameter; what a destructuring reads
  from an element; a call of a function of the same module whose every
  return is known (`t(pick())` asks for what `pick` returns). A call of a key
  function of the table is read at its positions only: the `t` of
  `tr(t, key)` is no key.
- **A published list may spread an array of its module**:
  `export const X_I18N_KEYS = [...BASE_I18N_KEYS, "k"]`, the spread a
  top-level const or a list the module publishes, is read; a spread of an
  import or of a `let` still fails, loudly. (7.26.28 said a list was read
  "in any shape": a spread was refused.)
- **`acorn` is a dependency**, not a devDependency: the two published scripts
  import it at run time, so npm installs it with the package and an app need
  not declare it.
- Docs: the validator never RUNS a source, it parses it; a locale is parsed
  and then imported, so its top-level code runs (the script said it "never
  executes").
- 16 markers the reader no longer needs are gone (DOM it now sees, positions
  now forwarded); the schema editor's treedb cards build their tags as a
  const array (the same tags) instead of a `let` pushed into.

## 7.26.28

- **A key handed to a FUNCTION is read where it is handed.**
  `I18N_KEY_FUNCTIONS` (`src/i18n_key_functions.js`, exported) names every
  function of the library that receives a key, and at which argument or
  property (`yui_shell_show_error(…, 1)`, `icon_button(…, 3)`, the popover
  rows' `i18n:`…). `validate-locales` reads the key there, in the app and in
  every module it mounts: `expand loaded`, `click to load`, `please select
  some row`, `other routes`, `accept` and a dozen more reached the deployed
  apps raw, with the validator green. The rule is PER CALL, and a library
  test enforces it: a key position takes a literal, a `const` (followed, as
  is a const table, `t(LABELS[x])`, and the elements a `.map()` walks), a key
  position of the enclosing function handed on, or a call MARKED
  `/* i18n: <NAME>_I18N_KEYS */` (the module publishes those keys) or
  `/* i18n: data */` (no locale can list them). A marked `let` is followed,
  and one that only ever holds literals fails (*"make it a const"*). Every
  key of a published list is pinned: derived from the module's own tables by
  a coverage test (rows given by a const, or spread in, included), or caught
  by the marker check -- a key only its list holds fails.
- **`validate-locales` parses the source** (acorn) and never runs it: it
  reads every branch of `?:`, `||`, `??`; a `*_I18N_KEYS` list in any shape
  (`Object.freeze`, `export {X}`, `let`, templates, a `]` in a key), and
  FAILS on one it cannot read or that is not exported; a locale with a
  syntax error, or that fails to load while exporting its own language or a
  default, fails (it was skipped, and one language less was checked); a
  source it cannot parse fails. Plurals: a group is a plural only with its
  bare base or an `_other` form (`step_one`/`step_two` is an enumeration).
  It runs when invoked through a symlinked package under
  `--preserve-symlinks-main` (it did nothing, rc 0).
- **The shell's fallback names are keys**: `toolbar`, `user menu`, `menu`
  (they were `"Toolbar"`, `"User menu"`, `"Menu"`, a key no validated locale
  can hold, so English in every language). An app adds them to its locales;
  its `validate-locales` names them. `C_YUI_NAV`'s backbar says `back`
  through `t()`; the treedb views translate `cannot load treedb`.
- **`C_G6_NODES_TREE`, keyboard and names**:
  - the floating buttons (gear, trash, link, port gear) and the detail ✕ are
    buttons: `role`, `tabindex`, a translated `title`/`aria-label` with their
    `data-i18n-*` keys, Enter/Space; a pointer press does not take the focus,
    and closing whatever holds the focus gives it back to the canvas (in
    Firefox the graph stopped hearing the keyboard);
  - G6 gives its canvases `tabIndex = 1`, which sent Tab to the top of the
    page: the main canvas is `0` and the layers `-1`
    (`set_canvas_tab_order()`, also in `C_YUI_JSON_GRAPH`,
    `C_YUI_GOBJ_TREE_JS`, `C_YUI_FSM_GRAPH` and `C_YUI_TREEDB_SCHEMA`);
  - toolbar items are buttons too (Enter/Space reach G6's own handler); a
    disabled one carries `aria-disabled` and leaves the Tab order
    (`disableElements()` / `enableElements()`), a toggle `aria-pressed`, and
    an item keeps its state across a rebuild of the toolbar (zoom to
    selection, Save, Undo, Redo: G6 reads `getItems()` again on every plugin
    change); a clear or a refresh puts the Save out;
  - every click crosses the FSM: new INPUT events `EV_TOGGLE_NODE_POPOVER`,
    `EV_TOGGLE_EDGE_POPOVER`, `EV_TOGGLE_PORT_POPOVER`,
    `EV_TOGGLE_CREATE_POPOVER`, `EV_CLOSE_CREATE_POPOVER`,
    `EV_ENTER_LINKING_MODE`, `EV_START_LINK_DRAG`, `EV_LINK_DRAG_END`,
    `EV_LINK_DRAG_CANCEL`, `EV_CLOSE_NODE_DETAIL`, `EV_APPLY_*_POPOVER`,
    `EV_CANCEL_*_POPOVER`, `EV_CANCEL_CONFIRM` (each checks the identity it
    carries against what is open, and refuses a stale one with an error). No
    output event is new, so no host changes.
- `yui_dev.js`: its 9 text and glyph buttons carry an `aria-label` with its
  key. `G6_NODES_TREE_I18N_KEYS` gained the 7 keys that reach `t()` by
  variable.
- `test-app`'s own `validate-locales` (English is its source catalog) reads
  through the published reader, and the demo's catalog has the keys it
  lacked.

## 7.26.27

- **A module publishes the keys it hands to `t()` as data**: an exported
  `<NAME>_I18N_KEYS` array, which `validate-locales` reads in every module the
  app mounts. `yui_dev.js` publishes `YUI_DEV_I18N_KEYS` (the 51 keys of the
  Developer window: a comment to copy until now, and app E lacked 35);
  `c_g6_nodes_tree.js` publishes `G6_NODES_TREE_I18N_KEYS` (shapes, popover
  labels, the confirm button), checked against its shape tables by a test.
- **The 11 controls of the property popovers have a name**: the control
  built after a `create_form_label()` gets its `for`, and a `title` and an
  `aria-label` with the label's key; the label carries `data-i18n`, and every
  `<option>` its key (the tables take `i18n:` instead of a translated
  `label:`), so they change language. The create popover's `Id:` is the key
  `node id`.
- `validate-locales`:
  - a key that only ENDS like a plural form (`pick_one` alone) is a plain key
    again (7.26.26 read it as a plural and failed it); ordinals
    (`x_ordinal_one`) are checked with the ordinal categories;
  - an endonym is a literal only when it is the `name` of one of the app's
    locales: `"configuración"` in `app_config.json` is reported again;
  - an `attr_keys` / `array_keys` name no source uses fails (a typo turned
    its check off);
  - tests (`__tests__/`, `test/`, `*.spec.js`) and any `locales/` directory
    are not read, `.mjs` is; a locale file that cannot be loaded here is said
    and skipped; `pt-br.js` exporting `ptBR` is found.

## 7.26.26

- **`validate-locales` knows plurals, endonyms, and the app's own names**:
  - a plural (`songs_one`, `songs_few`, ...) is compared by its base, each
    locale with the categories of ITS language (`Intl.PluralRules`); the key
    with no suffix serves `other` and `many`. It is what let app E, with
    10 languages, run it at all (88 plural asymmetries before);
  - a value of the shell declaration that is not lower-case ASCII (an
    endonym in a language menu) is a literal, not a key;
  - the orchestrator attributes of app B (`app_title`, ...,
    `welcome_features`) were written in the published script; an app declares
    them now in its `package.json` (`"validate-locales": {"attr_keys": [...],
    "array_keys": [...]}`);
  - the source is read recursively, a dynamic `import()` of the library is
    followed, `` t(`literal`) `` and `setAttribute("data-i18n...", "key")`
    are read, a string is matched by its own quote (`"don't"` was cut at the
    apostrophe), a locale of a region (`pt-br.js`) is found, and a file with
    a locale's name and no translation is said and skipped.
- **Keys the scan could not see, now visible** -- new consumer i18n keys:
  - `node id required`: the create popover of the treedb node graph
    (`C_G6_NODES_TREE`) said `t('node id') + ' required'`, English fixed;
  - `apply`: the port, edge and node popovers handed it to
    `create_form_button_row()` as a VARIABLE; the rows take `i18n:` now, and
    every button carries its key, `title` and `aria-label`;
  - `not saved yet`: `yui_file_field.js` set it with `setAttribute`, and wrote
    the state text WITHOUT `t()` (it read English until a language switch);
    `no file` too.
- The create popover: `topic:` carries its key (the colon apart), and the
  topic select and the id input carry `title` and `aria-label`.

## 7.26.25

- **`scripts/validate-locales.mjs` is published here, and every app runs this
  one** (`node node_modules/@yuneta/gobj-ui/scripts/validate-locales.mjs`
  from its `prebuild`). Each app carried its own copy, and they had drifted
  into three families with different rules: only yunos-js read the codes of
  the schema editor (`code:`, `add("error", ...)`) and `data-i18n-placeholder`;
  only app A and app B resolved the barrel imports, skipped the keys
  built by concatenation and the interpolated ones. This one is their union,
  and it scans the library it ships in. `--src` / `--locales` / `--config`
  for code and catalogs shared by several apps. The concatenation guard of two
  of them looked at the RESULT of `t()`: `t('topic') + ':'`
  (`c_g6_nodes_tree.js`) was skipped as a built key, and the treedb node
  graph's (`C_G6_NODES_TREE`) *"topic:"* went untranslated in app A and
  app B. Test
  `scripts/validate-locales.test.js`.
- **an import conflict of a hook map names the hook column it is written
  in**: `` a/b.x`y `` was said, but not that it came from `p.kids`. The conflict
  carries `hook` and the panel prints it after the name.
  **New consumer i18n key**: `in the hook map of` (in a SPA that mounts
  `C_YUI_SCHEMA_EDITOR`). Tests: the plan, and the panel that paints
  `SCHEMA_IMPORT_CONFLICT_NAME` (none painted it).

## 7.26.24

- **an import conflict names the bad name**: the child topic or the fkey a
  hook map names (it recorded the hook column), and the import panel prints
  it next to the code -- two bad entries of one hook map were two identical
  lines. A dict column whose key is fine but whose own `id` breaks the rule
  is a conflict too (it was imported under the key).

## 7.26.23

- **`plan_import()` reads the hook map**: a hook that names a child topic or
  an fkey column the treedb refuses (`a/b`, ``x`y``) is a conflict even when
  no column declares that name; it planned the writes. Also a conflict now:
  a treedb id that breaks the rule (`treedb name breaks the name rule`), and
  a column with no id in an array of columns (`column has no name`), which
  was dropped in silence.
- **the name field's `aria-invalid` says the LAST save**: every refusal of
  the name sets it (empty, a rule, a duplicate) and a save that gets past
  them clears it. It was set by the rule only, and never cleared while the
  dialog stayed up.
- **Consumer i18n keys**: `treedb name breaks the name rule`, `column has no
  name`. The codes of `validate_schema()` and `plan_import()` are i18n keys
  rendered through `t(code)`: a consumer's `validate-locales` sees them when
  it scans `add("error", "…")` and `code: "…"` (gui_agent's does, from
  the yunos-js released with it).

## 7.26.22

- **TWO name rules, as the treedb of SDK 7.26.9 applies them**: a TOPIC name
  is a directory (not empty, not `.` or `..`, no `/`, no `` ` ``), a COLUMN
  name -- a column id, a hook, an fkey -- is only a key (not empty, no
  `` ` ``; a `/` is fine). New in `schema_model.js`:
  `topic_name_breaks_the_rule()` and `col_name_breaks_the_rule()`. 7.26.21
  refused a `/` in a column, which the treedb accepts.
- **The import is under the rules**: `plan_import()` stops with a conflict
  (`topic name breaks the name rule`, `column name breaks the name rule`)
  BEFORE any write; it planned them, and the backend refused them half way,
  with the writes before already done. `validate_schema()` reports both as
  errors, the fkey column a hook maps to included.
- The editor's refusal carries its key as a literal (`invalid topic name`,
  `invalid column name`), so a consumer's `validate-locales` sees it, and
  marks the name field `aria-invalid`. **Consumer i18n keys**:
  `invalid topic name`, `invalid column name`, `topic name breaks the name
  rule`, `column name breaks the name rule`; the key of 7.26.21 (``a name
  cannot be . or .., nor hold / or ` ``) is gone.

## 7.26.21

- **the schema editor refuses a topic or column name that breaks THE name
  rule of timeranger2 and treedb** (`tranger2_name_is_identifier()`, SDK
  7.26.9): `.`, `..`, or a name holding `/` or the path delimiter `` ` ``.
  Said at once, before the backend answers a generic refusal. New consumer
  i18n key ``a name cannot be . or .., nor hold / or ` `` (copy it into each
  app's locales).

## 7.26.20

- **the long press of the G6 graphs is measured on `performance.now()`**, a
  monotonic clock: a wall clock that stepped mid-press decided it wrong (the
  same class as the window of 7.26.19).

## 7.26.19

- **checker: a blank before the match hid the replacement's markup**:
  `(' a' + name).replace('ab', '<b>')` starts with `<b>` once
  `createElement2()` trims, and is `built` now. The doc above the
  `replace()` helpers says the regex and `$` rules too.
- **the window of the late `back()` warning runs on `performance.now()`**, a
  monotonic clock: a wall clock set back held it open.
- the warning of an unstampable state says the overlay gets no history marker;
  `ROUTING.md` says an overlay opened on top of such one gets none either, and
  that the dead entries of an earlier load each absorb one Back.

## 7.26.18

- **checker: a regex `replace()` on a receiver that carries data was not seen**
  (regression of 7.26.17): alternatives and lookaheads can make the data match
  before anything the known text says, so no position is computed there --
  markup in the replacement is taken as the head (the conservative reading),
  else the receiver's head stands. A `$` in a replacement (`$&`, `` $` ``,
  `$1`) ends what is known of it. A string pattern that cannot straddle the
  end of the known text no longer gives a false positive
  (`('z' + name).replace('abc', '<b>')`).
- **the warning of a late `back()` has a window of 5 s**: after that a landing
  on those markers is the reader's own Back, and saying otherwise was a false
  alarm with no end. `ROUTING.md` says what the warning covers and what it
  does not.
- **an overlay over a state that cannot be stamped gets no marker**: it would
  only swallow one Back of the reader's, since no Back can step off it. It
  closes by its own controls.
- docs: `SHELL.md` says the shell also publishes the app's own events of its
  config, and that `EV_CONNECTION_STATE` goes out only on a change. The
  test-app needs npm 11 to install (npm 10.9 fails on its `file:` deps).

## 7.26.17

- **checker: a false positive of 7.26.16 that could fail a consumer's
  `prebuild`.** It took the head of a `replace()` replacement as the head of
  the result wherever the pattern matched: `('z' + name).replace('a', '<b>')`
  (starts with `z`) and `'abc'.replace('x', '<i>' + y)` (no match: it is
  `'abc'`) were `built`. The head is now what is known to come before the
  FIRST match -- the receiver up to it, then the replacement -- and a static
  receiver with no match is the receiver as it is. A replacement that is a
  function and a pattern in a variable stay unseen (said in the header).
- **fix: a late `back()` that landed on the marker of an overlay opened during
  the wait undid the route in silence.** Those markers go on top of the dead
  one before the route, so a late `back()` lands on the highest of them; their
  ids are part of what the warning watches for now.
- **fix: a `Map` or a `Date` in `history.state` was replaced by the stamp.**
  Only a plain object takes the stamp; any other state is left as it is and
  logged (Back does not close that overlay), and `ROUTING.md` says so.
- docs: `SHELL.md` lists every event the shell publishes (it had two of six),
  and says which ones reach only a subscriber that declares them.
- tests: the stamp assertions check the stamp itself (`{__yui_below__: id}`),
  not only that no marker is left.

## 7.26.16

- **fix: the stamp under a marker was written and never compared.** 7.26.15
  stamped the entry under an overlay's marker but closed the top overlay on
  ANY landing with a state that was not a marker, so Forward onto an entry
  stamped for an earlier dialog -- or onto an entry the app pushed with a
  state of its own -- closed a panel the reader had not left. Only a landing
  on the entry stamped with the TOP overlay's id closes it now. The stamp is
  added to whatever state the entry already holds (a lower overlay's marker,
  an app's own), instead of skipping that entry; a state that is not an
  object cannot be stamped and is logged.
- **fix: overlay ids restarted from 1 after a reload**, and the session
  history keeps the markers of the earlier load: a Back onto an old marker was
  taken for the new overlay's own entry and lost. Ids start from the clock,
  above every id of an earlier load.
- **the wait for a back() of the shell goes through the FSM**: the timer only
  sends `EV_BACK_WAIT_TIMEOUT` to the shell, and giving up is an action. A
  back() given up on that lands after all, on its overlay's dead marker, has
  undone the route that ran -- the shell cannot tell it from a Back of the
  reader's, so it says so with a warning instead of staying quiet.
- **checker: markup brought by a `replace()` replacement is built markup**
  when data is anywhere in the expression (`'x'.replace('x', `<b>${y}</b>`)`,
  `('a' + name).replace('a', '<b>')`). Not a regression: no checker saw it.
- **qa: `qa-history` case h** -- an F5 on the panel's marker, the panel opened
  again, Back closes it. Fails on 7.26.15, 16/16 in Chromium and Firefox now.
  The history model gets the stale stamp, the app's own state, the reload
  and the late landing, each failing on 7.26.15.

## 7.26.15

Checked in a real browser.

- **fix: a link was taken for a Back** (regression of 7.26.13, worse in
  7.26.14). A fragment push -- a link, `location.hash = ...` -- fires
  `popstate` too, and a link to the hash a panel was opened on (or, after a
  replace navigation, to the hash of the entry under its marker) closed the
  panel; in 7.26.14 it also put the old position back in the URL while the
  view on screen stayed where the link left it. A push lands on a fresh entry
  with NO state, so the shell now stamps the entry under a marker when it
  pushes the marker (`{__yui_below__: id}`, an entry with a state of its own
  keeps it), and only a landing on a state -- that stamp, or a lower marker --
  can close the top overlay. A menu click back to the section (with its
  remembered position) is that same link.
- **fix: a route waiting for a `back()` of the shell had no way out.** A push
  made while the shell retires an overlay's marker waits for that traversal
  (7.26.14); one that never landed held every later navigation, a second
  route replaced the first in silence, and the next traversal ran the stale
  route after the user's own move. Now the wait is bounded (a second, then
  the route runs, with a warning), a newer route replaces a waiting one with
  a warning, and a traversal that tells the shell its `back()` was dropped
  drops the waiting route with a warning -- the user's move is the newer one.
- **fix: a menu click in the same turn as a close lost its navigation.**
  `EV_NAV_CLICKED` pushed at once, the road `yui_shell_navigate()` stopped
  taking in 7.26.14: it waits for the `back()` too.
- **checker: markup built with data stays `built` through `replace()`.**
  7.26.13 dropped the head of a `replace()`/`replaceAll()` receiver to stop a
  false reading on a static tag strip, and with it every built string that
  went through one (`('<b>' + name + '</b>').replaceAll(...)`,
  `'<b>NAME</b>'.replace('NAME', name)`). A static receiver with static
  arguments is now computed; anything else keeps its head.
- **qa: `qa-history` has the gestures of the sixth check** -- a link away and
  back to the panel's hash (d), the same after a position (e), a link from the
  position to the chapter's own hash and three Backs (f), and a close plus a
  menu click in one turn (g, a new "close and click the menu" action in the
  test-app's `/history` chapter) -- and **fails on a warning of the shell**
  (`C_YUI_SHELL: ...`): the false "did not land ... dropped" of 7.26.13 was
  one, and nothing failed on it. 14 of 14 in Chromium and Firefox; against the
  shell of 7.26.14, 8 of 14 fail. The history model of the unit tests gets the
  same cases, each failing on 7.26.14.
- **tests:** the G6 toolbar case reads what a browser would show (tags out,
  entities decoded) and each attribute's value, instead of an `innerHTML`
  that the DOM double never parsed; it fails when the read-out's text is not
  escaped.

## 7.26.14

Closing what earlier versions left open, and the shell's history checked in
a REAL browser.

- **BREAKING: the window manager refuses a window gobj in the kw.**
  `EV_REGISTER_WINDOW`, `EV_UNREGISTER_WINDOW`, `EV_MINIMIZE_WINDOW` and
  `EV_FOCUS_WINDOW` take `{window: gobj_full_name(window)}`, sent BY the window
  (it is the event's `src`). The gobj in the kw, accepted with a warning since
  7.26.10, is now an error and the event does nothing. Nobody outside the
  library sends these events (checked in yunos-js, app B, app A and
  app E); a sender must now pass the name and be the window.
- **fix: Back closed the panel but lost the view's position.** With a panel
  open (no dock, `keep_on_navigate`) and the view under it writing its
  position with a replace navigation, Back closed the panel (7.26.13) and then
  re-navigated to the hash under the marker, so `/history/pos-1` became
  `/history`. The shell puts the position back and lets that landing's
  hashchange pass, as the panel's x already did.
- **fix: a dialog action that closes an overlay and navigates in the same
  turn lost the navigation.** The close retires the overlay's marker with a
  `history.back()`; the push of `yui_shell_navigate()` landed before that
  traversal, which then ran from it and undid it -- and in Firefox landed on
  the closed overlay's marker, an orphan that swallowed the next Back. A push
  made while a back() of the shell's is in flight now waits for it to land.
- **qa: `npm run qa-history`** (`scripts/qa-history.mjs`), the shell's history
  in Chromium AND Firefox, on a new test-app chapter `/history`
  (`C_DEMO_HISTORY`: a panel with no dock and `keep_on_navigate`, a button
  that writes the position with a replace, and a "close and go" action). It
  found the two fixes above, which the history model of the unit tests did
  not show. Against the shell of 7.26.12 it fails 6 of 6 cases, against
  7.26.13 4 of 6, and passes 6 of 6 now. The model got an opt-in assignment
  of `location.hash` that behaves as a browser (new entry, popstate, queued
  hashchange), and both fixes have a model test that fails on 7.26.13.
- **tests: data as text, component level** (`data_as_text.wiring.test.js`,
  `gclass_head_text.wiring.test.js`): the icon cell, the schema editor's
  select and textarea, the JSON viewer's subtree error, the shell's toolbar
  and dropdown labels, the treedb graph legend, the G6 toolbar markup, the
  gclass method chips and the raw dump's error. Each one fails with its
  pre-fix line put back. To reach them, `icon_formatter`, `select_input` and
  `textarea_input` are exported, and the legend name and the G6 toolbar item
  are small exported helpers (`legend_name_item`, `toolbar_item_html`); no
  behaviour moved. The raw dump's error is markup only when a bare string is
  thrown (`String()` of an Error starts with "Error:"), and that is what the
  test throws.

## 7.26.13

All in the shell's Back/overlay bookkeeping, plus two false readings of the
markup check.

- **fix: after a replace navigation, Back no longer closed a panel.** A
  replace navigation (the view writing its position into the URL) moves the
  marker's hash; stepping off the marker with Back lands on the entry under
  it, on the OLD hash, and the shell took that as a route traversal. A
  `keep_on_navigate` panel (the site map, the Developer window) could not be
  closed with Back any more. A landing on the hash under the marker
  (`below_hash`) is a step off it now.
- **fix: closing such a panel with its button lost the position.** The
  shell's `back()` lands under the marker, on the old hash, and the hashchange
  that follows re-navigated there. The position is put back (`replaceState`)
  and that hashchange does not navigate.
- **fix: a marker left orphaned by a real link.** With a `back()` of ours
  dropped, the popstate of a link pushed the waiting overlay's marker, and the
  QUEUED hashchange then navigated and drained that overlay: the marker stayed
  current over an empty stack and swallowed the next Back. When the traversal
  moved the hash, the waiting markers are pushed by the hashchange, after its
  navigation.
- **fix: Forward onto a dead marker closed the overlay under it.** A marker
  newer than the top overlay that is not on the stack is one that its button
  closed; only Forward reaches it, and it is not a step off the top's marker.
- **fix: `mt_stop` left overlays waiting for a marker for ever.** They are
  marked as having none (`no_marker`), so a later dismissal retires nothing
  and a traversal does not wait for them.
- **check-markup-strings:** `.replace()` / `.replaceAll()` are no longer taken
  as keeping a markup head (`'<b>x</b>'.replace(/<[^>]+>/g, '')` is text), and
  a pure string method over a static string (`'<b>s</b>'.toUpperCase()`) is a
  `literal`, not `built`.
- tests: the history model of `overlay_marker_after_back.wiring.test.js` is a
  browser's now -- a hashchange is QUEUED after its popstate, a fragment link
  fires popstate then hashchange, and a test shell has a route table, so a
  navigation drains. Each test stops its shells and drains the queue. Two
  tests changed verdict on it, both by design of this release: the button
  close after a replace now keeps the position, and the markers of the go(-2)
  case arrive after the queued hashchange. No tests for the treedb graph
  legend or the G6 toolbar read-out: both are closures inside large gclasses
  that need the graph mounted.

## 7.26.12

- **fix (regression of 7.26.11): a dropped `back()` and a traversal to
  another hash closed the overlay that was waiting for its marker.** On the
  popstate path `drop_expected_pops()` pushed the waiting markers BEFORE the
  traversal was handled, so the waiting top overlay already had a marker on
  the landing hash, the traversal read as "stepped off its marker", and it
  was closed with its marker left orphaned (the next Back swallowed). The
  traversal is handled first now, and the markers are pushed after it, on
  both the popstate and the hashchange paths; a top overlay whose marker is
  still pending is never closed by a traversal (none can step off it).
- **fix: a close button after a replace-navigation logged a false "did not
  land, dropped".** The expected landing of the shell's `back()` was the
  CURRENT hash, which a replace-navigation had moved onto the marker
  (`retag_overlay_hash()`); the entry under the marker is on the hash the
  marker was pushed on. That hash is recorded with the marker and expected.
- **security: two data sinks left.** `C_YUI_GCLASS`'s header shows the
  gclass name and the instance's current state as text (they come from a
  remote description); the treedb graph legend shows the topic name as text;
  the G6 toolbar escapes the text, title, value and id of its read-out branch
  too (and its class names).
- **check-markup-strings: the gaps of 7.26.11.** It reads the static HEAD of
  an expression: `String.raw` templates, `[...].join()`, a template or a `+`
  chain whose head starts with empty pieces, and string methods (`.trim()` …)
  over built markup; a tag in upper case; a comma sequence (its last item).
  An absolute path argument works, and a path that does not exist exits 2
  with a message instead of a stack. The README lists what it cannot see.
- **The refused-colour log is not silent past its cap:** the 201st refused
  colour logs once that further ones are not logged (an LRU would relog on
  every repaint).
- tests: history model with a hash per entry (a traversal lands on its
  entry's hash and fires a hashchange); the two history cases and the gclass
  header fail on 7.26.11; the checker's new cases fail on its 7.26.11 script.

## 7.26.11

- **security: the data sinks the 7.26.9 sweep missed** (outside the strict
  mode, which app C, app D and app A do not turn on):
  - `icon_formatter` of the treedb topic table: a value of an icon column that
    is not a defined `yi-*` name was put in as content -- a stored XSS. It is
    text now.
  - The schema editor's `select_input` / `textarea_input` put `${option}` /
    `${value}` in raw (sibling topic names, pkey columns, the enum list). Text.
  - Tabulator `list` editors and header filters with `values: enum_list`
    (topic table, `C_YUI_FORM`): Tabulator does `el.innerHTML = item.label`
    unless an `itemFormatter` returns an HTMLElement. New
    `text_list_item_formatter()` (`yui_text.js`) returns a span with the label
    as text, and every such column carries it.
  - `C_YUI_GCLASS`: the method chips of a remote gclass and the raw dump's
    error; `C_YUI_JSON`: a stub's error text (the backend's words). Text.
  - Low risk, done for the rule: the shell's toolbar and dropdown labels go in
    as Text nodes (re-translated as before); the G6 toolbar text and the
    context-menu labels, which G6 puts in with innerHTML, are escaped.
- **fix: an inline-svg `icon` of `C_YUI_WINDOW` (header and dock chip) was a
  bare string**, so in strict mode it rendered as text. It is the app's own
  markup: `html_markup()`.
- **security: the window manager's transition branch took a gobj in the kw
  from ANY src**, so during 7.26.10 a third gobj could still minimise, focus
  or unregister any window. It now requires the gobj to be the src as well,
  like the name form. Tests cover register, focus, unregister and minimise.
- **fix: a `history.back()` of the shell that the browser drops** (a navigation
  in the same turn cancels a queued traversal) left `expected_pops` at 1 for
  ever: it swallowed the reader's next Back, and the overlays registered in
  between waited without a marker. The hash of the back() is recorded; a
  popstate or hashchange that lands on ANOTHER hash drops the expectation
  (logged) and pushes the waiting markers. `mt_stop` clears both.
- **`check-markup-strings.mjs` sees more and is published.** It checks a
  ternary or `||`/`&&` branch by branch, a `'<b>'.concat(x)`, a computed tag
  when the attrs slot is an object literal, and a list of children whose first
  item is a markup string (`list-head`: read as one description). It ships in
  the package (`files`), so a consumer runs
  `node node_modules/@yuneta/gobj-ui/scripts/check-markup-strings.mjs src`
  and declares `acorn` as its own devDependency. It has tests now; the README
  lists what it cannot see.
- A refused data colour of the G6 tree is logged once per (gobj, value), not
  on every repaint.
- Correction to 7.26.9: `map_stop_windows.wiring.test.js` PINS behaviour that
  7.26.8 already had (the map retired its windows); it does not fail on the
  old code, as that entry implied.

## 7.26.10

- **change: the window manager's events carry the window's NAME, not the
  gobj.** `EV_REGISTER_WINDOW`, `EV_UNREGISTER_WINDOW`, `EV_MINIMIZE_WINDOW`
  and `EV_FOCUS_WINDOW` sent `{window: gobj}`: a kw is plain json (the machine
  trace dumps it, and a log sink that serialises it fails on a gobj). The
  window sends `{window: gobj_full_name(window)}` and is the `src` of the
  event, which is where the manager takes the gobj from; a name that is not
  the src's is refused with an error. The old form (the gobj in the kw) is
  still taken for this release, with one warning.
- **security: every markup the library builds is said out loud.**
  `createElement2()` reads a plain string that starts with `<` as html, so
  whether a string runs depends on its content. Every deliberate markup that
  gobj-ui hands to `createElement2()` now goes in `html_markup()` (gobj-js
  7.26.3): the form toolbar and row icons (7 `<i class="yi-…">`), the
  window's maximize/minimize/close svgs (`WC_MIN`/`WC_MAX`/`WC_CLOSE` and the
  two header svgs) and the dock chip's ✕ (`WC_X`). So the library renders the
  same with `set_strings_are_text(true)`, the gobj-js mode in which a plain
  string is always text; the test-app runs in that mode. The markup that goes
  through `innerHTML` (G6 html nodes, Tom Select renders) is another sink and
  is not touched here.
- **build: `scripts/check-markup-strings.mjs`** (`npm run check-markup`, run
  by `prebuild` and `pretest`): a static check of a description's content
  and children list — a markup string literal, markup built with values, and
  a markup string in a children list (text since gobj-js 7.26.2). A consumer
  runs it on its own `src` (README, "Markup is said out loud"). `acorn` is a
  devDependency for it.
- **BREAKING (peer): `@yuneta/gobj-js` floor raised to `^7.26.3`**, because
  `html_markup()` first ships there (devDependency 7.26.3 too). A consumer
  whose lockfile holds gobj-js < 7.26.3 gets an `ERESOLVE` when it takes this
  gobj-ui, and with `--legacy-peer-deps` a build error (`html_markup` is not
  exported): loud, not silent. Raise `@yuneta/gobj-js` to `^7.26.3` in the
  same change that raises gobj-ui (app A is on `^7.22.2`). Marked here by
  7.26.11; the numbering follows the SDK, so no major can say it.

## 7.26.9

- **security: the data sinks 7.26.8 missed.** 7.26.8 said "anywhere in the
  library", and it was not. These now pass their data through `text_node()`:
  the record id in the delete confirmation (`C_YUI_TREEDB_TOPIC_WITH_FORM`);
  the heading of an accordion section and of a submenu (`C_YUI_NAV`: the items
  `yui_shell_set_submenu()` injects); the keys of the Developer window's traffic
  rows; the topic info panel and the topic cards of `C_YUI_TREEDB_TOPICS` (pkey2s,
  relations, column id, type and relation, title, version, column count); the
  schema editor's topic and column tables, flags, findings, orphans, import
  plan counts, cards and the detail of its notice (the backend's words); the
  column chooser of the topic table; `yui_asset`'s content type and detail; the
  event-flag chips of `C_YUI_GCLASS`; the file id of a file cell; and the
  `title` half of a window title and of a modal or confirm title (a host may
  pass a column id there).
- **security: a column title from a schema `header` is text.** Tabulator puts
  a string title in with `innerHTML`. The topic table's title formatter returns
  a Text node, and the nested tables of `C_YUI_FORM` get the new
  `text_title_formatter` (`yui_text.js`).
- **security: a node colour from `__graphs__` is checked before it goes into a
  card.** The treedb graph wrote it raw into the `style="..."` of the card's
  and the chip's html, so a stored fill like `red" onmouseover="...` ran. Only
  a css colour passes (`yui_data_color.js`: hex, rgb()/hsl(), a name, and
  `CSS.supports()` where there is one); another value is logged and the node
  wears its topic's colour.
- **security: `csp_connect_src` takes one CSP source per entry.** An entry
  with a `;`, a `,` or a space is refused with an error: `wss://a; base-uri *`
  added a directive of its own. The plugin and its policy are documented in
  the README.
- **fix: an overlay registered while a `history.back()` of the shell is still
  in flight waits for it to land.** The common case is a window that asks
  about unsaved changes on Back, answered with a BUTTON: the question's close
  calls `history.back()` (asynchronous), and in the same turn the window
  pushed its marker again (synchronous). Checked in Chromium and in Firefox
  against 7.26.8: in Chromium the user's next Back LEFT THE APP; in Firefox it
  was swallowed, and the window stayed open. The marker is pushed once the
  pop has landed, and an overlay closed before that has none. Wiring-tested
  with a model of session history.
- **fix: a form redraws the table that took the rows.** 7.26.8 made the 30 ms
  redraw always redraw the OUTER table; rows loaded into a nested table
  redraw the nested one again, as before 7.26.8. A row added by hand to a
  nested table still redraws the outer one, which is what grew.
- **fix: the table registry of `C_YUI_FORM` is pruned** on destroy, when its
  widgets are destroyed, and of collected entries when a new table registers.
- **a11y: Tom Select's ✕ is reachable with the keyboard** (`tabindex="0"`,
  Enter/Space click it).
- **fix, small:** the seven silent one-line `catch(e) {}` of the treedb graph
  and the gobj tree log a warning; a wiring test for the map destroying its
  marker windows in `mt_stop`; the last Spanish comment
  (`form_toolbar_plan.js`).
- **build:** the suite runs against `@yuneta/gobj-js` 7.26.2 (devDependency;
  it ran against 7.25.8). The peer floor is unchanged.

## 7.26.8

Two regressions of 7.26.7, and what it left half done.

- **fix: a form with a table, destroyed right after a save or an undo, threw
  an uncaught TypeError** (regression of 7.26.7). `set_changed_stated(false)`
  re-wires the tables from a 200 ms timer, and 7.26.7's `destroy_widgets()`
  nulls `$table.tabulator` -- a dialog closes the moment its record is saved.
  The timer is kept and cancelled in `destroy_ui()`, and skips a table that is
  gone. Wiring-tested.
- **fix: Back on a window that ASKS before closing (unsaved changes) stacked a
  dialog per press** (regression of 7.26.7). The window put its Back entry back
  at once, ABOVE the question it had just opened, so Back no longer closed the
  question. `close_window()` says what happened (`closed` / `vetoed` /
  `asking`), and an asking window takes its entry back only once the question
  is over. Wiring-tested.
- **security: data no longer goes into `createElement2()` as a bare string**
  anywhere in the library: a string that starts with `<` is parsed as markup
  there. New `text_node()` (`yui_text.js`). It covers the nav labels (what
  `yui_shell_set_submenu()` injects at run time: gui_agent's hosts, gui_treedb's
  services), the JSON viewer's keys and values, every row of the remote gclass
  view, the Developer window's traffic, the site map, treedb cells and topic
  cards, schema-editor crumbs, form labels (schema headers) and options, toast
  and confirm messages, modal title prefixes.
- **fix: the marker window of the map comes back on a second click.**
  `C_YUI_WINDOW`'s `EV_SHOW` was an empty stub: it now brings the window out of
  the dock and to the front (`EV_FOCUS_WINDOW` to its manager), or, without a
  dock, shows it and puts it on top of its layer. The map destroys its marker
  windows in `mt_stop` (a window has no `mt_stop`: stopping one left it on
  screen holding its service name).
- **fix: a json field.** A value that is no json of its shape is logged and
  handed on AS IT IS, never replaced by an empty `{}`/`[]` nobody wrote (a copy
  put it on the clipboard), at ERROR level in both places; a `dict`/`object`
  column goes to the host parsed, not as the editor's text (a backend that
  reads bad text stores `{}` without a word); the error line under the field
  carries its `data-i18n` and re-translates; a tree-mode string root is checked
  as the string it is (it was parsed a second time).
- **fix: `EV_ADD_TABLE_ROW` carries a table id**, not the `$row`/`$table`
  elements (a kw is plain json; a Tabulator element is circular and broke the
  `machine` trace). The form resolves it through a weak registry; its 30 ms
  redraw re-checks that the form and the table are still there.
- **a11y:** the trash and "+" cells are buttons (role, focus, Enter/Space,
  `data-i18n-*`); Tom Select's ✕ is named after the render, with its key.
- **fix, small:** a drag in flight takes its `document` listeners off when its
  graph is destroyed; `drain_overlays()` skips an entry an earlier close of the
  same drain already dismissed; a node click that races a redraw is a warning,
  not a silent `catch`; the three graphs share `g6_event_kw()`; vanilla-jsoneditor's
  asynchronous `destroy()` failure is logged; `schema_to_c` writes a NUL as
  U+FFFD (jansson refuses `\u0000` without `JSON_ALLOW_NUL`); `modal`,
  `keyboard`, `focus` say "NOT implemented" in their own description;
  comments that still said `gobj_find_service()` answers `undefined`; the last
  Spanish comments of the touched files.
- ⚠️ **Behaviour change of 7.26.7, said now: the Content-Security-Policy is
  ALWAYS emitted** by `vite-plugin-yuneta-html.js`, with `connect-src 'self'`
  alone when `config.json` has no `csp_connect_src` -- and now also when there
  is no `config.json` at all. **Check your `config.json`**: an app that talks
  to a websocket on another port (a `wss://` URL on another port is another
  origin), loads
  map tiles or external fonts, and declared none of them, loses them with only
  a build warning. The origins are escaped now. Tested
  (`vite_plugin_yuneta_html.test.js`).
- test-app: `restore` and `navigation` keys. Tests: a positive delivery of
  `EV_ICONS_CHANGED` to an app that declares it.

## 7.26.7

Fixes from the read-only audit of gobj-js, gobj-ui and their use in the
app B SPAs (2026-10-10).

- **security: data no longer goes to `createElement2()` as a bare string**,
  which it parses as HTML when it starts with `<`. A window's `title_prefix`
  (a treedb or topic name), the dock chip's label, a remote gclass's attr
  default and description, a form select's options: each goes in as a Text
  node, so `<img src=x onerror=...>` is shown, not run.
- **i18n: new consumer keys `restore` and `navigation`** (the maximise
  button's restored state, the nav landmarks).
- **shell: `EV_ICONS_CHANGED` reaches only the subscribers that declare it**,
  like `EV_CONNECTION_STATE`. 7.26.6 added it as an output event of the shell,
  and an app that subscribes to every event of its shell (`subscriber`) logged
  *"Event NOT DEFINED in state"* on every load or write of `__icons__` -- every
  visit to a treedb view against an SDK >= 7.26.7. Wiring-tested.
- **form: a json field that does not parse is refused, not saved as `{}`/`[]`.**
  `validate_form()` asked the browser and the tables, and a jsoneditor is
  neither; the conversion caught the parse error and stored the empty value, so
  a trailing comma in text mode wiped the column with no log. Now a field whose
  text is not json -- or not its column's shape (a list in a dict) -- is marked
  (`invalid json`) and Save does nothing until it is fixed; the conversions that
  still meet one log it. `form_json_field.js` (unit-tested) holds the rule;
  wiring-tested through the real gclass.
- **form: its widgets are destroyed with it** (Tom Select, the jsoneditor,
  every Tabulator, nested ones first). Removing their DOM left Tom Select's
  `document`/`window` listeners and the editor's Svelte app alive for the life
  of the page, one set per form opened.
- **form:** the delete/add cell icons and the "add row" button carry their
  names; the radio is built as nodes (its name was interpolated into markup);
  a failed `addRow` is logged.
- **schema export: a control character in a value no longer breaks the C
  file.** `c_text()` escaped `\`, `"` and `'` only; a newline in a description
  ended the literal's line. Control characters are written as their JSON
  escapes, backslash doubled for C. Tested through the yuno's loader.
- **wizard: its title and its primary button translate and re-translate.** It
  stamped a bare `i18n` attribute (which `refresh_language()` does not read)
  and put the raw key in the text; on the last step the button read `confirm`
  while its keys still said `next`. `back_label`/`next_label` are honoured.
  Wiring-tested.
- **window: a window that vetoes its close keeps its Back entry.** The shell
  takes the entry off before calling the close; a subscriber that set
  `abort_close` left the window up with no entry, so Back no longer closed it.
  It registers again. The shell's overlay drain now takes the stack whole
  before closing, so a re-registered entry is not closed again in a loop.
  Wiring-tested (the document double learnt `template.content`).
- **window:** the ✕ goes through `EV_CLOSE_WINDOW`; the asynchronous "close
  anyway?" path checks the window is still alive; the min/max/close buttons and
  the dock chip's ✕ carry a `title`; maximize/restore swaps its keys with its
  glyph (`restore` was a literal); a `manager` name that resolves to nothing is
  logged. New consumer i18n key: **`restore`**.
- **pager:** back/discard carry a `title`; the root page's ✕ swaps its keys too
  (it was announced as "Back" after a language switch).
- **shell:** `yui_shell_set_submenu()` translates the nav it rebuilds; its
  `mt_stop` stops every child (the site map window was left running); the
  toolbar dropdown fits the viewport and scrolls inside itself instead of
  closing on its own scroll; every toolbar item and dropdown row carries a
  `title`; an empty-route nav click and a `push_escape` on a dead shell are
  logged.
- **nav:** tabs with `show_label:false` are named; the closable tab's ✕ is
  focusable and answers Enter/Space; accordion heads carry their names; a nav
  link's `title` falls back to its label; the landmark `aria-label` is a key
  (`nav_label`, else **`navigation`** -- new consumer key) instead of the bare
  `menu_id` ("secondary.main.system"); `css_escape` escapes backslashes.
- **map: a marker click goes through the FSM (`EV_MARKER_CLICKED`) and opens
  ONE window per marker.** A second click created a second window under the
  same service name, moved the one `$container` into it and left the first
  empty. The windows stop with the map; the fallback popup is built as nodes
  (`setHTML` with the marker's name and id).
- **graphs:** `C_YUI_GOBJ_TREE_JS` and `C_YUI_JSON_GRAPH` send `EV_NODE_CLICK`
  with an identity, not the G6 event; the gobj tree clears its find timer on
  destroy; the nodes tree's three document drags end on `pointercancel`.
- **treedb table:** pending page requests are dropped on stop (their watchdog
  fired `EV_PAGE_TIMEOUT` on a stopped gobj 20 s later); the json cell carries
  an `aria-label`; the copy path's json columns log what they cannot parse.
- **period:** mode buttons and "today" carry `title`/`aria-label`.
  **gclass view:** the zone toggles too. **dev window:** the direction chips
  carry an `aria-label`. **site map:** the filter and Print carry both.
- **uplot:** the container it creates is stored as an element
  (`gobj_write_bool_attr` stored a boolean).
- **vite plugin:** the Content-Security-Policy is always emitted (with
  `connect-src 'self'` and a warning when `csp_connect_src` is missing; it was
  silently dropped), and the title/metadata are escaped.
- Braces on the one-line bodies of `yui_dev.js`, `c_yui_shell.js` and
  `c_yui_json_graph.js`; `yui_table_filter_clear.js` and a few comments of
  `c_yui_form.js` translated to English; `delete_impact.js` no longer says a
  column can be hook and fkey at once.
- Docs: README (consumers and dist-tags of today, current peer floors, the
  7.23.172 BREAKING, the GUI rules a consumer inherits, `deploy-round`),
  ROUTING.md (`owns_subtree` at `/`), the stale `mount_view` reference.
  `SHELL.spanish.md` deleted: unlinked, Spanish in a public repo, and a third
  of `SHELL.md`.

## 7.26.6

- **Icons a user adds, as data.** The SDK gives every treedb a system topic
  `__icons__` (one node per icon: `id` the name, `svg` the drawing), and a
  column flagged `icon` names one as `yi-u-<id>`. `lib_icons.js` keeps them
  as a stylesheet of `.yi-u-<id>::before` masks (`yui_icons_set_user`,
  `yui_icons_put_user`, `yui_icons_remove_user`, `yui_icons_list`), so every
  component that draws an icon by class draws them too. `yi-u-` is a
  namespace no library icon uses: a user icon cannot replace one. The svg is
  REBUILT from its shapes (`yui_svg_sanitize`), never inserted as it came.
  README: "Icons a user adds".
- **shell: `yui_shell_icons_changed(shell)` publishes `EV_ICONS_CHANGED`.**
- **treedb topics:** shows `__icons__` as a tab even when `system` is false,
  reads it whole and feeds the registry on every load and write.
- **treedb table:** redraws its `icon` cells on `EV_ICONS_CHANGED` (the cell
  decided at render time whether a name was an icon, and kept the grey name
  for an icon loaded after it). The `svg` cell of `__icons__` shows the icon.
- **`yui_icon_is_defined()`** forgets its answer about a `yi-u-` name when
  the user icons change; it cached every answer for the life of the page.
- **form:** an `icon` column is a picker that draws each icon beside its name
  (it was a text box, so a name had to be typed from memory); the `svg` of
  `__icons__` is a text area with a live preview. New i18n keys for the
  consumers: `__icons__`, `left out`, `empty svg`, `svg too big`, `not an svg
  document`, `svg without size`, `svg without shapes`.

## 7.26.5

- **schema editor: its `←` lands where browser Back lands.** It went UP a
  level (columns, topics, treedbs) whatever came before, so after two topics
  opened one after the other Back returned to the first one and the arrow to
  the treedb. With a route of its own (`base_route`, as the agent console
  mounts it) it now asks the shell for `yui_shell_previous_route()`; mounted
  without one -- in a window, where the route before is the app's behind it --
  or when the page has not moved, it still goes up a level.

## 7.26.4

- **shell: `yui_shell_previous_route(shell)`** -- the route the reader was on
  before this one, or `""` when the page has not moved. It is what a view's own
  `←` must use: the rule (2026-10-10) is that it lands where browser Back lands.
  7.26.3 used `yui_shell_last_route_outside()` for the topics view, which skips
  the whole subtree of the current route and so disagrees with Back as soon as
  the reader moved inside it (one record to the next, up a breadcrumb).
  Unit-tested; ROUTING.md §7.
- **treedb topics:** the `←` of an open topic uses it.
- **treedb graph:** its `← topics` (shown when the host supplies `back_route`)
  went to `back_route` whatever came before; it now goes to the previous route
  (`EV_BACK_TO_TOPICS`), and to `back_route` only when there is none. The
  `href` stays `back_route`, a real link. Its label is `back`.

## 7.26.3

- **treedb topics: the `←` of an open topic goes back to where the reader
  WAS**, the same place browser Back goes. It went to the landing whatever came
  before, so "linked records" from one topic opened another, and the
  arrow then showed the topic cards while Back returned to the first: two
  controls that say "back" and land in different places. It now asks the shell
  for the last route outside the topic on screen
  (`yui_shell_last_route_outside()`) -- the previous topic, the landing, or the
  view the reader came from -- and falls back to the landing when the page
  landed on that topic. Its label is **`back`** (was `topics`), because that is
  what it does now; every consumer already carries the key.

## 7.26.2

- **shell: `yui_shell_last_route_outside(shell, route)`** -- where the reader
  last was OUTSIDE a route: the most recent visited route that is neither
  `route` nor below it, or `""` when the page never left it. The other half of
  `yui_shell_last_route_under()`, from the same memory of visited routes. It
  is what a view's "back" button means -- the view the reader came from, as
  browser Back does: a app B device page whose button named the summary
  sent back to the summary a reader who had come from the map. Skipping the
  whole subtree keeps going from one record to the next out of "back".
  Documented in ROUTING.md §7 and unit-tested
  (`yui_shell_last_route.test.js`).

## 7.26.1

Two fixes in the Developer window (`yui_dev.js`), plus the `maplibre-gl` and
`vite` bumps of the lockfile and the test-app below.

- **"Copy" in the Collapsed view copies what is on screen.** It serialised
  every entry with `JSON.stringify(payload, null, 4)` whatever the view said,
  so one `list-map` answer put 1.4 MB of laid-out JSON on the clipboard while
  the window showed four folded lines -- too big to paste anywhere. Now, in
  the Collapsed view, each entry is copied as it is painted: one line per row,
  a closed branch as its one-line summary (`▸ data {a:[…],b:[…]}`)
  and only an OPENED branch with its content, four characters further in
  (`entry_shown_lines()`, read from the DOM, because whether a branch is open
  lives only there). The Expanded view still copies the whole payload, which
  is what it shows.
- **The TRACES row scrolls on its own.** Its chips did not fit a narrow
  window and the group pushed the whole window into scrolling sideways, the
  log with it. The row now takes its own line of the control bar, the label
  stays and the chips run in a strip with its own horizontal scroll
  (`YDEV_GROUP_SCROLL` / `YDEV_SCROLL`), each chip on one line.

- **The lockfile and the test-app on `maplibre-gl` 6.13.0; the test-app's
  worker plugin emits the shared chunk only when the worker imports it.** The
  peer floor stays `^6.11.2`: 6.13.0 lists no breaking change and nothing in
  `C_YUI_MAP` needs it. What it does change is the worker: it is now
  self-contained (508 KB instead of 19 KB plus the shared chunk) and
  `maplibre-gl-shared.mjs` ships EMPTY, kept only until the next major. The
  plugin used to copy it regardless, which now publishes an empty
  `maplibre-gl-shared-<v>.js` and would fail the build once 7.0 drops the
  file. The test-app emits `maplibre-gl-worker-6.13.0.js` alone; deployed to
  demo.yuneta.io and niyamaka.com, the map draws with labels and no error.

- **devDependency `vite ^8.3.2`; the lockfile and the test-app on
  `maplibre-gl` 6.12.0.** The peer floor stays `^6.11.2`: 6.12.0 lists no
  breaking change and nothing in `C_YUI_MAP` needs it. Its `GeoJSONSource`
  fixes (memory no longer grows when `setData` comes faster than the worker
  takes it; a `setData` no longer overwritten by an earlier load) reach a
  host that installs it. The test-app emits `maplibre-gl-worker-6.12.0.js`.

## 7.26.0

The release that goes with SDK 7.26.0 (the version names the SDK; no API
moved).

- **`C_YUI_TREEDB_TOPICS` re-reads a linked parent once, and only when it is
  shown.** On every `EV_TREEDB_NODE_LINKED` / `UNLINKED` it read the parent
  again, the parent collapsed whole with every child id: a burst of links to
  one parent cost one full read per link and per viewer, the cost SDK
  7.26.0's `with_link_events` default was made to remove. Now a parent is
  read only when its row is loaded in the table of its topic, one read at a
  time per parent; links that come while a read is out mark it, and one more
  read follows (a burst: two reads).
- **A failed re-read of a parent is a warning, never the app's error
  modal.** A parent deleted with `force` publishes `UNLINKED` per child, and
  the re-read reached the backend after the delete (*"Node not found"*):
  every open viewer got a modal for a refresh nobody asked for. Each re-read
  carries its own sequence (`reread_seq`) and only its own answer settles
  it: a late `-1` of a read cut by a drop, arriving after the reconnect,
  touches nothing. A full read of the topic (or of a page) settles the
  re-reads it makes pointless.

## 7.25.26

- **`C_YUI_TREEDB_TOPICS` follows a link told as `EV_TREEDB_NODE_LINKED` /
  `UNLINKED`.** SDK 7.26.0 turns `with_link_events` on by default, so a
  link or an unlink no longer arrives as the parent's
  `EV_TREEDB_NODE_UPDATED`, but as the relationship (`hook_name`,
  `parent_topic_name`, `parent_id`, `child_topic_name`, `child_id`), which
  carries no node. The table subscribed only to the update, so the parent's
  row -- its hook column -- stayed as it was until the topic was read again.
  Each loaded topic now also subscribes the two link events filtered by
  `parent_topic_name`, and on one it reads the parent again (`node`, with the
  options it reads its topic with, so the hook column keeps its shape) and
  updates its row. The child's row moves on its own update, as before.
  Against a backend with link events off nothing changes: it never publishes
  them. `C_YUI_TREEDB_GRAPH` already followed them; its note on the default
  is corrected.

## 7.25.25

- **`C_YUI_SCHEMA_EDITOR` warns before deleting a column with data behind
  it.** The records keep their values for a deleted column, and no reader
  shows them any more -- a legal schema and a data decision, so the
  operator is warned, not stopped. Before the confirmation the editor reads
  the topic's records of the treedb whose schema it is (paged `nodes`, 500
  per page, 10 pages at most) until one holds a value in the column. The
  confirmation then says it ("records of this topic hold values in this
  column..."), that the read stopped before the end ("not all were read",
  with the count), or that the records could not be read; with none holding
  a value it is the plain "delete this column?" as before. A failed read
  does not stop the delete. Each answer of the read enters the FSM
  (`EV_MT_COMMAND_ANSWER`, `__md_command__.column_check`); one that lands
  after the view left the columns asks nothing. New consumer i18n keys
  (four): see `schema_editor_column_data.wiring.test.js` for the texts.

## 7.25.24

- **fix: the icon bar (`C_YUI_NAV` `icon-bar`) no longer scrolls with room to
  spare.** It is a Bulma `.level`, and Bulma 1 puts a `gap` of 0.75rem
  between its items -- on top of each item's own padding. With five labelled
  items gui_agent's bottom bar scrolled at 360px: 29px over in Spanish, 5px
  in English, the fifth item clipped. `.yui-nav-iconbar` sets `gap: 0`; the
  items still share the spare width (`flex: 1 0 auto`) and the bar still
  scrolls when they do not fit. Measured with the real Bulma in Chromium and
  Firefox: both locales fit, 19px left in Spanish.

## 7.25.23

- **deps: peer `maplibre-gl` `^6.11.2` (was `^6.10.0`), devDependency `vite`
  `^8.3.1` (was `^8.2.1`).** No API of this library moved. maplibre 6.11.x
  lists no breaking change; of its entries, the long press that now fires the
  map's `contextmenu` event on a touch screen does not reach `C_YUI_MAP`, which
  subscribes to no map `contextmenu` (the two DOM handlers in
  `lib_maplibre.js` only stop the browser menu on the control buttons), and the
  `Map#once(type, layerId, …)` fix does not touch the `once('mouseup')` /
  `once('touchend')` of the marker drag. **6.11.2 changes what the worker and
  the page say about glyphs**, so a worker cached from an older maplibre breaks
  labels: a host that emits the worker itself must keep the version in its file
  name (the test-app does: `maplibre-gl-worker-6.11.2.js`). vite 8.3 lists no
  breaking change either; its new removal of unreferenced worker chunks does
  not touch the maplibre worker, which the test-app emits as an asset.
- test-app: vite `^8.3.1`, and the three Spanish strings the raw-json viewer
  asks for since 7.25.21 / 7.25.22 (`ok`, `this part cannot be loaded here`,
  `the connection dropped`): without them `validate-locales` stopped its build.

## 7.25.22

- **fix: `C_YUI_TREEDB_TOPICS` / `C_YUI_TREEDB_GRAPH`: a drill of the
  raw-json viewer that is in flight when the session drops is answered.**
  7.25.21 answered a drill that could not go out, but not one already sent:
  the transport answers nothing in flight on a close (`C_IEVENT_CLI`), and
  on a plain reconnect the same view and viewer stay, so the stub stayed on
  "loading" and every click on it was ignored after the reconnect too.
  gui_treedb, app A and app B were hit; gui_agent was not, its
  `C_AGENT_TREEDB_LINK` answers every routed request on the close. Each
  host now keeps the drilled paths in flight; on the disconnect edge
  (`EV_TRANSPORT_STATE` for both hosts, the shell's `EV_CONNECTION_STATE`
  for the topics view, both `{connected: false}`) it answers each one
  `EV_SUBTREE_ERROR {path, i18n: "the connection dropped"}` and forgets it,
  so a click once the session is back asks again. A normal answer or error
  forgets its path, closing the viewer forgets them all, and a failure that
  lands for a path already answered (gui_agent's link answers on the close
  as well) is a warning, not a second error on the stub. Consumer i18n key
  `the connection dropped` (gui_agent already had it). Inherited: no host
  ever settled a drill on a transport edge.
- Each entry of this CHANGELOG says what changed.

## 7.25.21

- **fix: `C_YUI_TREEDB_TOPICS` / `C_YUI_TREEDB_GRAPH`: a drill of the
  raw-json viewer asked out of session, or refused by the transport, is
  answered.** Only the "no `gobj_remote_yuno`" case answered the viewer. A
  drill with the session down went to the transport, which refused it
  (gui_agent's `C_AGENT_TREEDB_LINK`: *"cannot route 'print-tranger' -- not
  in session"*; `C_IEVENT_CLI` logs *"Not in session"* and returns null), and
  the host only logged it: the stub stayed on "loading", and as `C_YUI_JSON`
  ignores a click on a pending path, it stayed so after the reconnect too,
  until the viewer was closed. The host now checks the session first and
  answers `EV_SUBTREE_ERROR {path, i18n: "no session"}` (a warning names the
  host), and a transport refusal is answered `{path, error: <its text>}`; the
  stub says why, and a click once the session is back asks again. The whole
  document asked out of session shows the same key as a notice. Inherited:
  the drill has been answered only on the backend's own answer since it was
  written.

## 7.25.20

- **`C_YUI_JSON` / `C_YUI_TREEDB_TOPIC_WITH_FORM`: the "cannot be loaded
  here" stub changes language, and a click on it is not an ERROR.** The form
  answered `EV_EXPAND_PATH` with `t("this part cannot be loaded here")`, a
  text already translated: the viewer drew it with no `data-i18n`, so it
  stayed in the language of the click, and logged every click as an ERROR --
  an answer that is BY DESIGN, which broke a deploy's clean-console check and
  reached the backend through the remote log. `EV_SUBTREE_ERROR` now takes
  the KEY as `i18n` (drawn as `t(key)` with `data-i18n`; the name is the one
  `validate-locales` scans for) and `by_design: true` (logged as a warning);
  `error` stays free text and an ERROR. The same for the pad's `collapsed in
  the source`, and the `no session` of the topics and graph views is now a
  key too. (New in 7.25.19.)

  ```js
  gobj_send_event(src, "EV_SUBTREE_ERROR",
      {path: kw.path, i18n: "this part cannot be loaded here", by_design: true}, gobj);
  ```
- **`C_G6_NODES_TREE`: a `__graphs__` refusal answered after a reload is not
  applied to the fresh load.** The refusal carried only the topic, so Save,
  Refresh, then the refusal landing lit Save over nothing changed, and
  pressing it wrote a record identical to what the backend holds -- against
  the README's "a reload of the data forgets it". The engine counts its loads
  (`EV_CLEAR_DATA` starts one) and sends `graphs_load` with each
  `EV_UPDATE_NODE` of `__graphs__`; `C_YUI_TREEDB_GRAPH` echoes it in
  `__md_command__` and hands it back with `EV_GRAPHS_WRITE_REFUSED {topic,
  graphs_load}` on all three paths (the backend's error, the transport's
  refusal, no session). A refusal of an earlier load is a warning and is
  ignored; a host that sends no `graphs_load` is taken at its word. (New in
  7.25.15/16.)
- **`C_G6_NODES_TREE`: a `__graphs__` CREATE echo no longer marks unsaved
  edits of other topics as saved.** It rebuilt every topic's saved copy from
  the live objects the view arranges in place (`build_graph_properties()`),
  so a look reset in topic A, not yet saved, counted as saved when another
  browser created the first `__graphs__` record of topic B, and the next Save
  did not write A. The create echo now goes through `apply_graphs_echo()`,
  as the update echo has since 7.25.19. (Inherited.)
- **`C_YUI_SCHEMA_EDITOR`: a write out of session ends instead of hanging in
  `ST_SAVING`.** `request_model()` asked `transport_in_session()` before a
  load, `run_next_write()` did not. A direct `C_IEVENT_CLI` -- which the
  README allows as `gobj_remote_yuno` -- answers a command out of session
  with `null`, the answer of a request that left, so the editor waited in
  `ST_SAVING`, busy and inert, until another drop. Each write now asks first;
  out of session the writes end with `cannot reach the treedb`, a warning,
  and a reload owed to the next session. Nobody was hit: gui_agent's
  `C_AGENT_TREEDB_LINK` answers an error string there. The test transport now
  has a twin that behaves like `C_IEVENT_CLI`. (Inherited.)
- **`C_YUI_SCHEMA_EDITOR`: the "cannot reach the treedb" toast of a refused
  write carries the key**, as the other callers do, so it re-translates.
  (Inherited.)
- **README: the `EV_EXPAND_PATH` example closed its code fence on a line with
  text** (`` ``` That is the ONLY``), so the rest of the bullet rendered as
  code on GitHub and npm. (New in 7.25.19.)
- devDependency `@yuneta/gobj-js` `^7.25.6` (its `kw_find_path()` fix; the
  peer range is unchanged).

## 7.25.19

- **`C_YUI_TREEDB_TOPICS`: `EV_RECORD_WRITTEN` for a delete, and `created`
  that can be true.** A successful `delete-node` published nothing (its answer
  went to an empty `break`), so a host that keeps a pending mark on the
  view's writes -- gui_agent's Schemas tab -- never heard a delete made in the
  table, while the same delete made in the graph did reach it. And `created`
  compared the command with `"create-node"`, which the view never sends: its
  +New goes out as an `update-node` with `create_only`, so `created` was
  `false` for every record the table created. The delete is now published
  with the node the store answered, and the +New echoes `created: true` in
  its `__md_command__`. The README and the 7.25.18 entry promised both. (Code
  inherited; the documentation that promised it was new in 7.25.18.)
- **`C_YUI_SCHEMA_EDITOR`: a NAME in a notice is shown as it is.** Since
  7.25.17 the notice translated its detail, and three callers pass a name
  there (a treedb or a topic that is gone): a topic called `nodes` showed as
  *"Nodos"* in an app whose locale has that key, and changed with the
  language. The detail is a key only for the load error, which says so.
- **`C_G6_NODES_TREE`: an echo of a `__graphs__` record pays a write owed on
  its topic.** The owed mark (7.25.16) was cleared only by a Save that planned
  the topic; an echo that made the topic saved (a refused Save #1 answered
  after Save #2 landed, or another browser saving the topic) left it owed,
  and Save stayed lit with nothing to write until a reload. (New in 7.25.15.)
- **`C_YUI_NODE` declares every event of the navs it hosts.**
  `EV_NAV_ITEM_CLOSE` is handed to the shell (which re-publishes it to the
  app), `EV_DRAWER_CLOSE_REQUESTED` closes the node's own drawer projection
  (the shell's close knows only its own navs), and both plus `EV_NAV_CLICKED`
  are declared in `ST_OFF` too, where a zone projection is still alive. Before,
  they answered *"Event NOT DEFINED in state"* (latent: no node item is
  closable today, and a node drawer is opened by nobody but the app).
- **`C_YUI_TREEDB_TOPIC_WITH_FORM` answers `EV_EXPAND_PATH`** of the three
  `C_YUI_JSON` viewers it hosts (schema, cell, table records): the form cannot
  read a subtree, so it answers `EV_SUBTREE_ERROR` with the key
  `this part cannot be loaded here`, and the stub stops loading. It declared
  nothing (latent: a sentinel reaches the form only if the backend collapsed
  a record). A scan of every gobj-ui host of a pure child found no other
  undeclared output event (`C_YUI_TREEDB_TOPICS` hosting
  `C_YUI_TREEDB_SCHEMA` is the documented opt-in; `C_YUI_JSON` hosting its
  graph in `ST_EMPTY` holds no item to click).
- **`C_YUI_UPLOT`: a series `stroke` or `fill` given as a function is kept,
  and not logged.** The palette defaults went through `kw_get_str(KW_CREATE)`,
  which since gobj-js 7.25.5 logs a value that is not a string, as C does.
- **Comment:** `c_yui_schema_editor.js` no longer says a delete answers with
  nothing (C's delete-node answers the node deleted).
- **New i18n key** a consumer must add (validate-locales finds it):
  `this part cannot be loaded here`. Hosts of the treedb views also need
  `raw json viewer unavailable`, passed as a variable since 7.23.x and so
  invisible to validate-locales.
- **gobj-js `^7.25.5`** (dev).
- **Tests:** `treedb_topics_transport.wiring.test.js` (+4),
  `schema_editor_reload.wiring.test.js` (+2), `g6_graphs_write_owed.wiring.test.js`
  (+2), new `node_nav_events.wiring.test.js` (4, the real C_YUI_NAV publishing
  to the real C_YUI_NODE), `form_json_expand.wiring.test.js` (1, the real
  C_YUI_JSON publishing to the real form) and `uplot_add_serie.test.js` (2);
  red on 14 of 15 against 7.25.18 (the uplot one only with gobj-js 7.25.5).

## 7.25.18

- **`C_YUI_TREEDB_TOPICS` and `C_YUI_TREEDB_GRAPH`: `EV_RECORD_WRITTEN`
  carries what it says.** Its `treedb_name` and `record` were read from the
  answer's command frame, which carries back only the request's
  `__md_command__` (`C_IEVENT_CLI`, gui_agent's `C_AGENT_TREEDB_LINK`): with
  every real transport they arrived as `""` and `{}`, and a graph's link or
  unlink (which echoed nothing) named no topic either. `treedb_name` is now the
  view's own, `record` is the node the store answered (as written; the node
  deleted for a delete, the child for a link), and a link or unlink echoes the
  child's topic and both refs, published as `topic_name`, `parent_ref` and
  `child_ref`. No reader relied on the empty fields: gui_agent forwards its own
  treedb name and gui_treedb ignores the event. Audited with it every other
  read of a command frame in gobj-ui, gui_agent and gui_treedb: each reads
  only what its request put in `__md_command__`. README: a section on the
  event, with its kw.
- **Tests:** `treedb_graph_writes.wiring.test.js` and
  `treedb_topics_transport.wiring.test.js` answer with only `__md_command__`
  in the frame, as the real transports do; red on 3 against 7.25.17.

## 7.25.17

- **`C_YUI_TREEDB_GRAPH`: a refused `__graphs__` write reaches the engine
  through the real transports.** The answer of a command carries back only
  the request's `__md_command__`: `C_IEVENT_CLI` and gui_agent's
  `C_AGENT_TREEDB_LINK` push it as the `command_stack` frame, and neither
  echoes the `record`. The host read the arranged topic from that `record`,
  found none, logged *"a refused __graphs__ write names no topic"* (an ERROR)
  and did not send `EV_GRAPHS_WRITE_REFUSED`: the engine went on believing the
  backend held the arrangement, and the next Save had nothing to write. The
  fix of 7.25.15 worked only in its test, whose fake transport echoed the
  whole request. The host now echoes the topic as `graph_topic` in
  `__md_command__` and reads it from there.
- **`C_YUI_SCHEMA_EDITOR`: a write in flight takes the body out of the
  keyboard's reach.** The busy body stopped the pointer only; the shell's
  focus trap put the focus back on the row control that had it, and Enter or
  Delete there sent an action `ST_SAVING` does not declare (*"Event NOT
  DEFINED"*). The busy body is now `inert` as well. `ST_LOADING` empties its
  body, so nothing is left to reach there.
- **`C_YUI_SCHEMA_EDITOR`: a write marks the topic of its record.** A column
  write was marked on the topic on screen: an import from the topics screen
  marked nothing (no draft chip, no export warning, and `validate_schema()`'s
  `written_topics` missed the topic), and an import that added a topic from
  another topic's screen marked the wrong one. The mark is now read from the
  record the store answered, then from the record queued, and only then from
  the screen.
- **`C_YUI_SCHEMA_EDITOR`: the reason a load failed changes language.** It
  was kept as the text `t()` gave when the load failed, or as the backend's
  words, and shown as plain text. It is kept as a key and rendered with
  `data-i18n`; with no comment from the backend it repeated the notice's
  title and is now left out. No new i18n key.
- **Tests:** `treedb_graph_writes.wiring.test.js`'s fake transport echoes only
  `__md_command__`, as the real ones do (red on 1 of 5 against 7.25.16); new
  cases in `schema_editor_reload.wiring.test.js` (red on 7 of 8).
- **Dependencies:** dev dependency `@yuneta/gobj-js` `^7.25.3`.

## 7.25.16

- **`C_YUI_SCHEMA_EDITOR`: `EV_REFRESH` during a write waits for the end of
  the writes.** Heard in `ST_SAVING` (a host that refreshes after a Save while
  the writes are still in flight), it started the load at once: the load
  replaced `ST_SAVING`, and the rest of the write queue (the topic of a topic
  delete, after its columns) was never sent, with no message. Now it is logged
  and run when the writes end; it forgets the drafts, as a Refresh does. A
  write answered with no record pays it with the load it already asks.
- **`C_YUI_SCHEMA_EDITOR`: the Save of a form, when a reload is owed, keeps
  what was typed.** The Save runs the owed reload, as before. The load that
  lands closes the form, as before, and now opens it again on the schemas it
  read, with the fields the operator CHANGED put back on top. Only those: a
  field left as it was shows what the store holds now, so the next Save does
  not write an old value over a newer one. A new column or topic comes back
  whole. Before, the form was closed and what was typed was lost. The form is
  not opened again when what it edited is not on the schemas read, or the
  view is on another treedb or screen, and that is said; a form the operator
  closed meanwhile stays closed. New consumer i18n keys:
  `the schemas shown may be out of date: they are read again, and the form opens again on them with your changes`
  and
  `the schemas were read again and what the form was editing is not there any more`.
- **`C_G6_NODES_TREE`: a refused `__graphs__` write keeps the Save lit until a
  Save writes it.** 7.25.15 lit the Save on `EV_GRAPHS_WRITE_REFUSED`, in
  edition only, and the next repaint of the history buttons put it out: they
  decide the Save from `history.canUndo()`, and they run on every history
  change, every change of mode and every theme redraw. The topic is now kept
  as owed: the Save stays lit while one is, also on entering edition after a
  refusal heard in reading. The Save that writes the topic again pays it (the
  buttons are repainted after the writes), a new refusal owes it again, and a
  reload of the data forgets it.
- **Shell dialogs: the default button labels are i18n keys.** When the caller
  names no label, `yui_shell_confirm_ok()`, `_yesno()`, `_yesnocancel()` and
  `_danger()` showed `"OK"`, `"Yes"`, `"No"`, `"Delete"` and `"Cancel"`. Since
  7.25.10 a label is also the button's `title` and `aria-label`, through
  `t()`, and no locale can hold those keys: the button read in English in
  every language. The defaults are now `"ok"`, `"yes"`, `"no"`, `"delete"`
  and `"cancel"`, written so a consumer's `validate-locales` finds them.
  `yui_install_ask_once()` asks `"install this app"` (was
  `"Install this app?"`), the key the consumers already carry. A consumer that
  mounts these dialogs defines the five keys.
- **README:** the schema editor's "In:" list names `EV_DRAFTS`.
- **Tests:** `src/g6_graphs_write_owed.wiring.test.js` (the real
  `C_G6_NODES_TREE` on a fake G6 graph), new cases in
  `schema_editor_reload.wiring.test.js`, `shell_toast_once.test.js` and
  `yui_install.test.js`: red on 3 + 7 + 4 + 1 against 7.25.15. The document
  double now checks a box built with the `checked` attribute, as a browser
  does.
- **Dependencies:** dev dependency `@yuneta/gobj-js` `^7.25.2`;
  `package-lock.json` records 7.25.2 (it still said 7.25.0).

## 7.25.15

- **`C_YUI_SCHEMA_EDITOR`: a move sent by the host closes the dialog of the
  screen it left.** `C_YUI_SHELL` keeps a dialog open when only the subpath of
  the url changes. The Save of a column or topic form, the import Preview and
  an orphan delete then sent an event that only the old screen declares. The
  editor answered *"Event NOT DEFINED"*, and the edit was lost with no word.
  Now an `EV_SHOW` that moves the view to another position closes the form,
  the import (and forgets its plan) or the orphans, and says
  `the view moved: open the dialog again`. This also applies to a move that
  waited for a load or a write. The export and the check stay open. The same
  position sent again closes nothing. New consumer i18n key:
  `the view moved: open the dialog again`.
- **`C_YUI_SCHEMA_EDITOR`: a confirmation answered on another position does
  nothing.** A confirmation is a shell modal, and a move does not close it.
  Its Yes looked up the topic or column in the treedb open NOW, so a
  "delete this column?" asked on `db/users` and answered after a move to
  `db2/users` deleted the column of `db2`. A confirmation now carries the
  position it was asked on (`seg`), and a Yes on another position is refused
  with the same text.
- **`C_G6_NODES_TREE` / `C_YUI_TREEDB_GRAPH`: a `__graphs__` write that did not
  land is written again at the next Save.** Nothing answers such a write when
  it lands, so the graph recorded it as saved before it left. A refused write
  stayed recorded as saved, and the next Save had nothing to write. Now the
  host sends the new input event `EV_GRAPHS_WRITE_REFUSED {topic}` to the
  graph when the backend answers an error, when the transport refuses the
  command, and when there is no session (the write is then not sent). The
  graph forgets what it believed the backend holds for that topic
  (`forget_refused_graphs_write()` in `graph_save_plan.js`), logs a warning,
  and lights Save again.
- **`SHELL.md`: the toast text says what the code does.** A repeated message
  gets its own handle and its own time, and the toast stays until every
  caller has closed or timed out. `SHELL.md` still described the 7.25.7
  behaviour (one shared handle).
- Comments and test titles say why the code is as it is.

Tests: `schema_editor_reload.wiring.test.js` (a move sent by the host while a
dialog is up, 7 cases), `graph_save_plan.test.js` (a refused `__graphs__`
write), `treedb_graph_writes.wiring.test.js` (new: the host tells the graph),
`g6_nodes_tree_fsm.test.js` (new: the graph declares the event). All failed
before the fix.

## 7.25.14

- **`C_YUI_TREEDB_TOPICS`: the reconnect reads every open table again.**
  7.25.13 read again only the topics that a cut write left. A drop also hides
  the node events published while it lasts (another writer's create, update or
  delete), so any open table could stay stale after the reconnect. Now the
  disconnect edge marks the view, and the first edge that finds the transport
  in session reads every open table once, as the schema editor reloads its
  model. The list of topics to read again (7.25.13) is gone: the mark replaces
  it. An "up" before the transport is in session, or an "up" with no drop
  before it, reads nothing.

## 7.25.13

- **`C_YUI_TREEDB_TOPICS`: a write cut by the drop does not read its topic
  out of session.** A write that failed while the transport was not in
  session was read as a refusal: the view asked for its topic at once, and
  the routing adapter refused the read (*"cannot route 'nodes' -- not in
  session"*, gui_agent, rare). Now the view logs a warning and owes the read.
  The writes in flight on the disconnect edge are owed the same way. The
  first transport edge that finds the transport in session reads each owed
  topic once. An app's `EV_CONNECTION_STATE` that says "up" before the view's
  transport is in session leaves the read owed. A form whose write the edge
  already answered is not answered a second time by the failure.
  `settle_form_write()` returns whether the write was still in flight.

## 7.25.12

Fixes, all in `C_YUI_SCHEMA_EDITOR`.

- **Any load that lands pays the reload a refused load owes.** The
  owed reload was cleared only by the reload the editor asked for itself (and
  by the reconnect). After a refused load, the operator's own Refresh landed,
  and the flag stayed set: the next edit was refused and read the store again.
  The same happened after the reload of a late write. The flag is cleared
  where a load lands now, whoever asked for it.
- **A load that fails keeps the import plan.** The plan was forgotten
  when the requests LEFT. A load that then failed in session kept the model,
  so the dialog stayed up with no plan and Import disabled. The plan is
  forgotten when a load LANDS and replaces the model, as the 7.25.9 contract
  said. A load that fails or never leaves keeps the plan and Import enabled.
- **A move sent by the host runs the owed reload.** `EV_SHOW` from the
  host (a url, the browser's Back) moved without asking for the reload a
  refused load owed. It runs it now, as the editor's own moves do.
- **The export's C / JSON switch goes through the FSM.** The click
  handler changed the pressed button and the text itself. It sends
  `EV_EXPORT_VIEW` (`{pane: "c" | "json"}`) now, and the action does the work.
  The event is answered in every state, because the dialog outlives the screen
  and the loads under it. A view that does not exist, or no export open, is
  logged as an error.

## 7.25.11

- **`C_YUI_SCHEMA_EDITOR`: its confirmations answer with i18n keys.** The
  console check of 7.25.10 on the deployed agent console (in Spanish) showed
  the column-delete confirmation reading *"Delete"* / *"Cancel"* -- text,
  and since 7.25.10 title and aria-label too. The editor passed no labels,
  and `shell_modals`' defaults are not lower-case, so no validated locale
  can hold them. It passes `delete` / `cancel`, keys the consumer's locales
  already carry.

## 7.25.10

Fixes.

- **`C_YUI_SCHEMA_EDITOR`: the reload a refused load owes RUNS.**
  A load refused in session (a routing adapter's deadline) kept the model and
  owed a reload that only a reconnect would ask: while the session stayed up
  it never ran, and a form opened on the model it kept could write the old
  record over a newer one. The operator's next action asks it now: an edit
  (a form, a Save, a delete, a drag, a confirmation, Check, Export, Import,
  the orphans) is refused with *"the schemas shown may be out of date: they
  are read again, try again when they are in"* and the model is read again,
  keeping the draft chips; a move goes and reads there. No timer, no
  immediate retry. The refused load's toast says what happens next:
  *"cannot read the schemas again: the ones shown may be out of date, your
  next change reads them first"* (replaces *"... the previous ones stay"*).
- **Every control of a dialog is named**: the back arrow of an adaptive
  dialog (`MODAL_BACK`) carries a `title` as well as its `aria-label`, and the
  answers of every confirmation (`CONFIRM_BTN`) carry both, from their own
  label key (`shell_modals.js`). The export's C / JSON switch was two tabs
  whose `<a>` had no href -- no keyboard reached them, nothing named them --
  and is two named buttons (`schema as c source`, `schema as json`), the one
  shown pressed.
- **A Refresh during a load keeps the records shown**: the second
  `request_model()` kept the half the first load had got as the records to
  put back, so a drop or a failure of it restored a model with no treedb.
- **The import plan**: a Yes that finds it gone is a warning and a toast
  (*"the import plan is gone: preview it again"*) instead of an ERROR the
  operator never saw; a load that could not be sent no longer forgets it.
- **`EV_CONFIRMED` is declared in `ST_EMPTY` and `ST_IDLE`**: a confirmation
  outlives a load, and its Yes after a reload that landed on zero treedbs
  answered *"Event NOT DEFINED"*. It is refused as a decision on a replaced
  model.
- Comments and README: `written` is forgotten by `EV_REFRESH`, which in the
  agent console is the editor's own Refresh button -- not "the host's, after a
  Save".

New i18n keys for the consumer's locales: `schema as c source`,
`schema as json`, `the import plan is gone: preview it again`,
`the schemas shown may be out of date: they are read again, try again when they are in`,
`cannot read the schemas again: the ones shown may be out of date, your next change reads them first`
(`cannot read the schemas again: the previous ones stay` is no longer used).

## 7.25.9

Fixes.

- **`C_YUI_SCHEMA_EDITOR`: a dialog built on a model a reload replaced writes
  nothing.** 7.25.8 refused a dialog's Save during a load with
  *"try again when they are in"*, and trying again sent the form built on the
  OLD model -- a column form sends every field, so the old record was written
  over the newer one; a form whose column the reload removed logged *"names
  no column"* for ever; and the import plan survived the load. Every load
  that lands now bumps `model_gen`; a load that lands under a dialog of an
  older model closes it (*"the schemas were read again: open the dialog
  again"*), and a Save, import, orphan delete or confirmation stamped with a
  replaced model is refused and said. The import plan is forgotten when a
  load starts. The refusal during a load says *"the schemas are loading: wait
  for them"*. New i18n keys for the consumer's locales (the 7.25.8 "try
  again" key is no longer used).
- **A load refused IN session keeps the model**: a routing
  adapter's deadline blanked the editor into `ST_IDLE`, and an open form's
  Save logged *"Event NOT DEFINED in state ST_IDLE"*. The records are put
  back, the screen and the dialog stay, the operator is told (*"cannot read
  the schemas again: the previous ones stay"*) and the reload is owed. A drop
  that cuts a reload also puts the records back.
- **A late column write marks its topic with the fkey the store really
  answers** (`list_dict`, read with `parse_fkey_ref()`); only the string
  shape was parsed, so production answers marked nothing.
- **A write answered with no record** clears the reload a late write owed
  (the next write loaded the model once more) and says the writes queued
  after it that were not sent.
- **The toolbar** offers what needs a treedb or a topic only when the model
  has it: after a reload that dropped it, Diagram, Check, Export, Import and
  New topic each logged *"with no treedb open"*.
- **Every close control is named**: the ✕ of a toast, of a modal and of a
  confirmation (`shell_modals.js`) carry a `title` as well as an
  `aria-label`; the editor's form and import buttons, its paste box and the
  `title` of every form field too.

## 7.25.8

Fixes.

- **`C_YUI_SCHEMA_EDITOR`: a reload draws its loading screen (confirmed
  live).** `request_model()` entered `ST_LOADING` and drew nothing:
  the old screen stayed up and clickable, with Refresh still enabled, and a
  click on a card, on Back or on the drawing -- or the Save of a column form
  left open -- logged *"Event NOT DEFINED in state ST_LOADING"* and was lost.
  The body is cleared, the drawing destroyed and the toolbar disabled while
  the model loads; what a dialog sends meanwhile is refused with *"the
  schemas are loading: try again when they are in"* (a new i18n key for the
  consumer's locales) and the dialog keeps what was typed. Back and the
  treedb buttons are drawn only on a treedb screen.
- **A load that cannot leave did not happen**: the records the model was
  built on are put back (they were emptied, and the next write patched them
  into a model with no treedb), the reconnect owes the reload, and a position
  that waited is consumed instead of sending a later load back to it. Out of
  session a load is not asked at all -- each refused request was an ERROR.
- **A drop during a WRITE applies the position the host sent meanwhile**, as
  a drop during a load does; `go()` clears a position that waited.
- **The drawing of a treedb that is gone** clears the body instead of saying
  so over the old screen.
- **A write that turned out DONE is a write for the host**: it publishes
  `EV_RECORD_WRITTEN`, marks its topic, and the reload keeps this session's
  draft chips (only `EV_REFRESH` forgets them -- the view's own Refresh
  button sends it, and a host may after a Save; the agent console's does
  not). A write answered
  with no record no longer leaves the body busy.
- **A repeated toast is a caller of its own** (`yui_shell_show_*`): it gets
  its own handle and time, and the one toast on screen goes when every
  caller has closed or timed out. A repeat asking `timeout: 0` was dismissed
  on the first one's timer, and closing one handle closed another caller's
  toast. The ✕ still closes it for everybody.

## 7.25.7

Fixes.

- **`C_YUI_SCHEMA_EDITOR`: a navigation during a load no longer empties the
  model (regression of 7.25.6).** `is_current_load()` matched an answer
  by its round AND by the state being `ST_LOADING`, and the host's `EV_SHOW`
  moved a reload (Refresh, or the reconnect's) out of `ST_LOADING`: every
  answer was then "for a load that is over", and the next successful write
  patched the records the reload had emptied -- the model lost every treedb.
  Nothing moves the editor out of `ST_LOADING` now but the end of the load:
  the position waits in `pending_seg` (the last one wins) and is applied when
  the load lands, fails or is cut by a drop. `EV_SHOW` with no model and no
  load stays in `ST_IDLE` instead of claiming a load nobody asked for (which
  made the reconnect skip the load it owed).
- **The drop is said once.** A load cut by a drop logged two or three extra
  *"answered for a load that is over"* warnings -- one per failure the
  routing adapter settled. `transport_dropped()` logs one warning and the
  failures of that round (or write) are not logged again.
- **A write given up that turns out DONE reads the model again**, instead of
  being ignored while the store holds a change the model does not show. A
  routing adapter's own-deadline case is documented (Refresh reads the store).
- **One toast per message on screen** (`yui_shell_show_info/warning/error`).
  The same string of the same kind while one still shows restarts its time
  and returns its handle instead of stacking a copy: one close of a transport
  showed a column of identical *"the connection dropped"*.

## 7.25.6

Fixes.

- **`C_YUI_SCHEMA_EDITOR` gets out of a transport drop.** A drop left
  it where it was: in `ST_SAVING` with its body busy, or in `ST_LOADING` --
  and the reconnect skipped the reload *because* the state was
  `ST_LOADING`. Only a reload of the page got it out. Now a drop (the host's
  `EV_TRANSPORT_STATE {connected: false}`, or a failed answer that arrives
  while the transport is out of `ST_SESSION`, which is how a routing adapter
  settles what it had in flight) ends the write with *"the connection
  dropped during the write"* (a new i18n key for the consumer's locales), or
  puts the load back on the screen it replaced (`ST_IDLE` when there was
  none), and the model is asked again on the reconnect. Every request
  carries its round in `__md_command__` (`round` for a load, `write` for a
  write), so the answer of a request the drop cut is logged as a warning and
  ignored -- it used to be counted in the next load, or to end the next
  write.
- **`package-lock.json` is in sync with `package.json` again**: it
  still named gobj-js `^7.21.0`, maplibre-gl `6.4.1` and tabulator-tables
  `6.5.2`, and `npm ci` refused it.

## 7.25.5

Fixes.

- **`C_YUI_SCHEMA_EDITOR`: `EV_DRAFTS` REPLACES what the host said before.** It only added the host's marks to the session's, so a topic the
  host named before a Save stayed a draft after it ("unsaved schema changes"
  again). The host's marks are kept apart (`host_draft_ids()`, new in
  `host_drafts.js`) and swapped whole on each `EV_DRAFTS`; what the session
  wrote stays marked. A host sends the COMPLETE set every time, `{}` included.
- **A form's Save in flight when the backend drops is answered in every host.** `C_YUI_TREEDB_TOPICS` only learnt the drop from a host-forwarded
  `EV_TRANSPORT_STATE`, which app A and app B never sent: Save and
  Cancel stayed busy for ever. `yui_shell_set_connection_state()` -- which
  those apps already call for the toolbar dot -- now publishes
  `EV_CONNECTION_STATE {connected}` on each EDGE, and the view subscribes to
  it on its shell. It reaches only subscribers that DECLARE it (the shell's
  `mt_publication_pre_filter`): an app subscribed to every shell event with
  the `subscriber` attr is not sent it, so no app breaks. Hosts that forward
  `EV_TRANSPORT_STATE` keep doing it; one edge seen twice answers each write
  once.
- **A form write is known by topic AND serial** (`form_writes_in_flight.js`,
  `<topic>^<form_write>`). Each topic's form counts from 1, so two forms
  saving at once shared one entry: the first answer settled both, and a drop
  then answered only one. `settle_form_write()` takes the topic (third arg).
- **The pkey2 of an update goes back as the record had it**
  (`instance_keys_of()`, `treedb_write_plan.js`). A `time` pkey2 crossed the
  form's `datetime-local` and could come back without its seconds, naming
  another instance.
- **The change-of-hour limit is written down** -- 7.25.4 said it was and it
  was not: `form_time_value.js` and the README ("Known limit").
- **The text of "some records were gone before the delete" promised a
  refresh** that does not happen, and in `C_G6_NODES_TREE` there is no table.
  Key unchanged; the test-app's values rewritten (en added). The README now
  lists the consumer keys `no session` and this one.
- **Wiring tests on a document double** (`test/dom_double.js`): the real
  `C_YUI_SHELL` + `C_YUI_TREEDB_TOPICS` answering forms on a drop
  (`treedb_topics_transport.wiring.test.js`), and a real
  `C_YUI_SCHEMA_EDITOR` taking `EV_DRAFTS` (`schema_editor_drafts.wiring
  .test.js`). Both fail on 7.25.4.

## 7.25.4

- **Smaller fixes.** A delete whose rows (table) or
  cards (graph) went while the question was open tells the PERSON, not only
  the log: new consumer i18n key *"some records were gone before the
  delete"*, added in every consumer's locales. A `time` column whose
  `real_type` is `string` is written back as ISO text (the form hands an
  epoch in seconds, and the number went into the string column as it was).
  `form_time_value.js` documents its known limit: the repeated hour of the
  autumn change names two instants with one wall time.

## 7.25.3

- **`C_YUI_SCHEMA_EDITOR` rebuilds its drafts from the host.** The mark of a topic written in this session lived
  in the session's memory only: a reload of the page, a reconnect or a
  refresh of the model showed no chip, no banner and no export warning
  while `__system__` still differed from the file in use. New input event
  `EV_DRAFTS` `{drafts: {treedb_name: [topic names]}}`, what C_TREEDB's
  `saved-schema` answers as `draft_changed` (yunetas 7.25.3+), applied to
  the model (`host_drafts.js`) and again after every reload of it; what the
  session wrote stays marked. `drafts_of_saved_answer()` reads it off the
  unnamed `saved-schema` answer for the host. gui_agent 0.22.76 sends it.

## 7.25.2

- **A topic form's write is answered every way it can end, the transport
  included.** `C_YUI_TREEDB_TOPICS` keeps the
  serials of the form writes it sent (`form_writes_in_flight.js`) and answers
  them `EV_WRITE_REFUSED` on the transport edge that closes the session; and
  a write asked with no session is refused before it is sent, with the
  *"no session"* error shown. `C_IEVENT_CLI.mt_command()` answers `null`
  both when the command went and when it was not in session, so the send
  could not tell -- and a form waiting for an answer that would never come
  stayed open and busy for ever, Save disabled and spinning. The README said
  the host answered "no session included"; now it does.
- **A form busy twice comes back whole.** `set_form_busy()` is a
  transition (`form_busy.js`): a second `busy(true)` while busy touches
  nothing. A record with a picked file went busy for the read and busy again
  for the write, and the second pass recorded the buttons the first had
  disabled as disabled on their own -- so the `busy(false)` of a refused
  write left Save AND Cancel dead.

## 7.25.1

- **`schema_to_diagram()`: a line that crosses the lane of ANOTHER link is a
  bridge (`─`), not a junction (`┼`).** A junction said that the two links
  met, and they do not: only the lines of ONE hook (a hook filling two
  topics, two hooks filling one fkey) join, and those still draw `┬` / `┴`.
  Found on the app B schema, where `users {}` looked joined to the
  `devices {}` link it only crosses.

## 7.25.0

- **The version is back in line with the SDK: 7.25.0, as yunetas 7.25.0.**
  No code change since 7.23.197. The first two numbers say which SDK the
  package belongs to; the third is the package's own life between SDK
  releases.

## 7.23.197

- **The schema export is the whole `treedb_schema_<db>.c`: the graph as a
  comment, then the literal.** New `schema_to_diagram()`
  (`schema_to_diagram.js`): the graph of a schema drawn as text, one box per
  topic in declared order, `*` required / `=` inherited / `(2)` pkey2 /
  `(t)` tkey, hook markers `{}` `[]` `()` and fkey markers `(↖)` `[↖]` `{↖}`,
  and each hook -> fkey link as a line down its own lane, shorter links
  nearer the boxes. `schema_to_c()` writes it above the literal
  (`with_diagram: false` for the literal alone), and the new `json_to_c()`
  does the same from the literal's JSON. The drawing is derived, so a file
  replaced with an export is never behind its picture. Tests:
  `schema_to_diagram.test.js`, and `schema_to_c.test.js` pins the file shape.

## 7.23.196

- **An edit of a schema is a draft.**
  `C_YUI_SCHEMA_EDITOR` no longer raises `topic_version` and `schema_version`
  on every write (`version_writes()` is gone): the SDK's `save-schema`
  publishes a draft, once, and `apply-schema` puts it in use. The "version
  not raised" banner and its Raise button (`EV_BUMP_VERSION`) are gone too; a
  topic this session wrote is a DRAFT (`topic_is_draft()`, which replaces
  `needs_version_bump()`), marked in the topic list and in a banner of the
  column screen. The export warns while there are drafts. `schema_validate`
  no longer reports "topic version not bumped". New i18n keys:
  `unsaved schema changes: save to publish them`,
  `unsaved changes: save first, so the literal carries the versions that publish it`,
  `schema`. Needs a yunetas SDK with `save-schema` for the host to publish.

## 7.23.195

- **A writable time column lost its
  seconds on every Save of ANY field.** The form shows a `time` / `now` column
  in a `datetime-local` input written as `YYYY-MM-DDTHH:mm`, and reads it back
  on every save: the stored epoch moved to the start of its minute. The input
  is built with `step: 1` and carries the seconds now; the conversion lives in
  `form_time_value.js` (`date_to_datetime_local()` /
  `datetime_local_to_epoch()`), whose round trip is tested. An empty input
  reads as `null`, not `NaN`.
- **The text of a record was parsed as HTML in the treedb table.**
  Tabulator puts a formatter's STRING result through `innerHTML`: a
  description `a<b and c>d` showed as `ad`, and a field holding
  `<img src=x onerror=...>` ran it in the operator's browser. Every string the
  cell transformer hands back is a text node now (`table_cell_text.js`), and
  the hook cell and the time cell are built as DOM: the row id is an attribute
  value, never spliced into markup (an id holding `"` cut the attribute). The
  hook cell's title carries its i18n keys.

## 7.23.194

- **+New with an id that exists was a
  silent upsert.** `C_YUI_TREEDB_TOPICS` created through `update-node` with
  `create: true`, which updates a record that exists: the one there was
  overwritten and, through `autolink` with the selects empty, UNLINKED, and
  the answer was "Node update!". It sends `create_only: true` too, and a
  backend with the option (yunetas after 7.24.1) answers *"Node already
  exists"*: the form stays open (`form_waits_for_answer`) on what was typed.
  An older backend ignores the option and keeps the upsert.

## 7.23.193

Fixes of the treedb views.

- **The delete of ONE row was resolved by POSITION after the confirm
  dialog, and could delete another record** (with `force: true`). d60ec78
  replaced the record by `getPosition()` to keep the kw plain json; a position
  is regenerated by every `addData` / `deleteRow`, and the view applies the
  `EV_TREEDB_NODE_*` of every writer while the dialog is open. The row's `id`
  crosses the dialog now, for one row and for a selection alike, and is found
  again with `getRow(id)`; a row gone meanwhile is reported, never replaced.
  New helpers `yui_row_ids()` / `yui_rows_by_ids()` in `yui_table_select.js`.
- **A REFUSED Save closed the form and threw the edit away**, although
  the README said it stayed open: the close was posted with the publish. New
  attr `form_waits_for_answer` (off by default): the form stays open and busy,
  the write carries a `form_write` serial, and the host answers
  `EV_WRITE_DONE` (close) or `EV_WRITE_REFUSED` (stay open). Two new INPUT
  events of `C_YUI_TREEDB_TOPIC_WITH_FORM`, so no host has to declare
  anything. `C_YUI_TREEDB_TOPICS` sets the attr and answers every way a write
  ends, the local refusals included.
- **The toolbar code dereferenced buttons that `with_new_button` /
  `with_delete_button: false` do not build**, and `render_selection_state()`
  enabled Delete only when a Copy button existed too.
- **`ac_node_updated` of `C_G6_NODES_TREE` read an undeclared
  `graph`** inside a try/catch that swallowed the `ReferenceError`: a card on
  screen kept its old record after every UPDATED. It reads `priv.graph`, and
  the catch rethrows a `ReferenceError`.
- **An echo of one `__graphs__` record rebuilt the saved snapshot of
  EVERY topic from the view's live objects**, so what was unsaved in other
  topics counted as saved and the next Save skipped it. The echo now moves
  only its own topic (`apply_graphs_echo()` in `graph_save_plan.js`).
- **The demo host of the test-app did not declare `EV_REQUEST_JSON`
  nor `EV_UPDATE_FIELD`** ("Event NOT DEFINED in state" on the Raw JSON
  button and on a cell edit). It answers both now.
- **`max_col_width` was a hard ceiling** (Tabulator's `maxWidth`): the
  reader could not widen the column past it, although the attr said so. It is
  `maxInitialWidth` now.
- **The row search took a hook's children as the node events deliver
  them, `{id, topic_name}`, for data**, so their `topic_name` was a wildcard.
  A reference is `{id, topic_name[, hook_name]}` and nothing more.
- Found on the way: the host code of the refused Save used `kw_get_int`
  without importing it; a `no-undef` pass over the touched files caught it
  before it shipped.

## 7.23.192

- **Peer floors raised: `maplibre-gl` `^6.10.0` and `tabulator-tables`
  `^6.5.3`.** No API moved, and neither release line asks anything of this
  code:
  - maplibre 6.5.0 → 6.10.0 documents **no breaking change, removal or
    rename**. What it carries is globe/terrain work (sky in globe view, a
    `Marker` tested against terrain by a CPU ray walk instead of a
    depth-buffer readback, hillshade artifacts, pooled drape textures), a
    `setStyle`/`setTerrain` `this` fix, faster fill triangulation and a
    blank-map fix for older Safari. `c_yui_map.js` sets no terrain and no
    globe projection and never calls `setStyle`, so the only touched thing
    it uses is `Marker` — on a map with no terrain, where that path does
    not run. The one addition is experimental (`ImageSource.setWarp`).
  - tabulator 6.5.3 is bug fixes only. Three of them land near this code
    and all three are in its favour: the editor focus/validation fixes (the
    treedb table edits in place), *"identical IDs in every table
    instance"* (each table here already carries its own `table_id`), and
    the `selectableRows` limit enforcement **in `selectRows`** — which this
    code never calls, and whose tables are `"highlight"` or a radio's `1`.
    The frozen-column and popup-positioning fixes reach nothing: no column
    is frozen and the popups are the shell's, not Tabulator's.

## 7.23.191

- **`schema json` shows the schema as it is STORED**, not the runtime one.
  The button answered with the `descs` the view holds — one desc per topic,
  cols as a LIST, hooks resolved — and what a person reading a schema wants
  is the `<treedb>.treedb_schema.json` on the node: cols keyed by name,
  `schema_version`, a `topic_version` per topic. It now asks the backend for
  that file (`schema-file`, new in C_NODE) and shows it whole. A backend
  without the command answers *"command not found"* and the viewer shows
  that, so the button needs an SDK with it.
- The viewer is created empty again and fed by the answer in both cases,
  which retires the `json_data` of 7.23.187 and its null of 7.23.189.

## 7.23.190

- **A column of a topic table has a ceiling now.** The table lays out
  `fitDataFill`, which sizes a column to its DATA, and a text column has no
  natural width: the `description` of the agent's `configurations` holds a
  paragraph per row, so that one column came out wider than the viewport and
  pushed every other column — the id included — off the screen. Every data
  column is capped at `max_col_width`, a new attr, **420px** by default; `0`
  removes the ceiling and a reader still widens any column by hand, since
  they are resizable. The cell keeps its whole text: what the ceiling costs
  is having to widen the column, or open the record, to read the end of it.

## 7.23.189

- **The raw-json button logged two errors on every open** (regression of
  7.23.187). The JSON viewer was created with
  `json_data: schema? descs : null`, and a `DTP_JSON` attr takes a dict or a
  list: gobj-js refuses a null with *"attr must be a json dict/list:
  json_data"* and `json2data()` then fails, so every open of the tranger's
  raw json wrote two ERROR lines before working anyway. An attr there is
  nothing to say about is one not to mention: the kw is built without it.

## 7.23.188

- **A card says its id AND the instance it is, not one instead of the
  other.** `node_label()` replaced the id with the first secondary key
  whenever the id column was flagged `rowid`, `uuid` or `qualified` — so the
  three utility yunos of an agent read `7.23.0-1`, `7.23.0-1`, `7.23.0-1`
  (the release, which they share) and never said which yuno each one was,
  and a `configurations` card read `1`. A record is one thing and an
  INSTANCE of it is another: the label now opens with the id and appends
  every `pkey2s` value the record carries, separated by `·`. The case that
  brought the old rule still reads well — the `cols` of
  treedb_system_schema say `181 · yuno_role` instead of `181` — and the
  flags of the id column decide nothing here any more. A topic with no
  `pkey2s`, or a record carrying none, gives the bare id as before.

## 7.23.187

- **The schema no longer wears the glyph of the data graph.** The treedb
  landing had two buttons one place apart on the same toolbar, both
  `yi-hexagon-nodes`: the one that opens the graph of the DATA and the one
  that draws the SCHEMA. Only their labels told them apart, and a narrow
  toolbar drops labels. The schema is a PLAN, so it takes a new mask,
  `yi-compass-drafting` (FontAwesome Free solid), here and everywhere else a
  schema is the thing behind the button: the `/schema` route's tab icon and
  the schema editor's diagram toggle.
- **The schema can be read as JSON.** A new `TREEDB_SCHEMA_JSON_BTN` next to
  that toggle, shown while the schema is on screen, opens the `descs` the
  view is drawing in the same C_YUI_JSON host the raw tranger json uses —
  which is what a person writing a schema literal, or chasing a flag that did
  not take, actually needs to read. New consumer i18n key `schema json`
  (added to the en/es locales of gui_treedb, gui_agent, app A and the
  app B GUIs). The viewer needs no fetch and no drill-down: the schema
  is in memory and it is small.
- **A link is drawn in the colour of the two ports it joins.** Both ends of a
  link wear the CHILD topic's colour — the parent's hook port is painted with
  the colour of whatever may hang there, the child's fkey port with its own —
  and the line between them was a neutral grey for every link of the graph,
  so following one meant tracing a thread across the canvas. The colour goes
  through `port_rim()`, the mix that clears 3:1 against the canvas in both
  themes (9.11 dark, 3.80 light) while keeping the hue, so a link is drawn in
  exactly the colour of the rim of its knobs. The containment/tree relation
  is no longer marked by a teal of its own; what tells it apart is its WIDTH.
  A chosen edge colour still wins, and a theme toggle re-themes only what is
  still on the default.
- **The graph can be zoomed out past 20%.** `zoomRange` was `[0.2, 4]`, and a
  treedb of a few hundred records does not fit in a screen at 20%: the shape
  of the whole thing was visible in the minimap and nowhere else. The floor
  is `0.02`. Fit still stops at a legible zoom on purpose
  (`graph_fit_readable`); zooming out by hand is the reader's business.

## 7.23.186

- **A Save of the graph writes the topics that CHANGED, and only those.**
  The arrangement lives in `__graphs__`, one record per topic, and
  `save_geometry()` published an `EV_UPDATE_NODE` for every topic the view
  had loaded, whatever had moved. Measured on a live agent treedb: one card
  of `public_services` dragged, Save pressed, **five records written, four
  of them identical byte for byte** to the records under them — and the
  store is append-only, so they stay. The topics are now chosen by comparing
  what the view holds against what the backend has (`graph_save_plan.js`,
  `priv._saved_graph_properties`, a copy taken at load and after each
  write).
- **Why a comparison and not the history.** The Save button says that
  something happened, never what: it lights from `history.canUndo()` for the
  moves G6 records, and from `mark_graph_dirty()` for everything G6 does not
  record (a colour, a pill, a per-topic default). So the undo stack is not
  the list of what changed, and reading it as one would drop half the
  changes; a value comparison sees both kinds, and survives an undo, a redo
  and the `history.clear()` that `ac_save_graph()` does. **Undo and Redo are
  untouched.**
- `__origin__` — the `node_uuid` of whoever wrote the record — is left out
  of the comparison: it is bookkeeping about the write, not about the
  arrangement, and a second browser would otherwise force a rewrite of every
  topic that says nothing new.
- The delete of a node goes through the same door, so removing a node that
  carried no geometry of its own no longer appends a record either.
- New: `src/graph_save_plan.js` (pure decision, no G6/DOM/gobj) and its
  `graph_save_plan.test.js`, 16 cases. Suite: 822 passing.

## 7.23.185

- **The Developer window indents JSON four characters per level.** The
  expanded payload of the traffic nested each level by 16px, about two
  characters of its monospace. It now uses `4ch`, the rule of every rendered
  JSON of the ecosystem. The JSON text blocks also get `tab-size: 4`.

## 7.23.184

- **The Developer window stops being all small print.** Its stylesheet was
  written in fixed pixels between 9 and 13, controls included: chips,
  segments and the search box were 12px with 3-4px of padding. Sizes are now
  in rem, so they follow the reader's zoom. The controls are 1rem with a
  finger's padding (≥0.4rem). The traffic and log text is 0.9375rem, the
  expanded payload 0.875rem, and only the secondary text (source,
  size/time, the uppercase labels) goes down to 0.75-0.8125rem.

## 7.23.183

- **A treedb topic table has its own Raw JSON.** A new button between
  Columns and Export (`with_json_button`, on by default) shows the table's
  records as JSON, each with its metadata (`__md_treedb__`: rowids, t/tm,
  tag…). The rows the table holds are read without metadata, so the table
  asks its host for them (new output event `EV_REQUEST_JSON`). The host
  (`C_YUI_TREEDB_TOPICS`) reads `nodes` with `with_metadata` and answers
  with `EV_JSON_LOADED`. When a filter or the search hides rows, only the
  records of the rows that are shown are kept. It opens in the same adaptive
  popup as a cell's JSON: a window on a laptop, a sheet on a phone. It uses
  the `raw json` key that every consumer already has.
- ⚠️ `EV_REQUEST_JSON` is a new output event of a gclass that is hosted as a
  child. Its only host in the ecosystem, `C_YUI_TREEDB_TOPICS`, declares it
  in the same release. A host of your own must declare it, or set
  `with_json_button: false`.

## 7.23.182

- **The treedb topic toolbar keeps the common order.** The view buttons now
  come as Search, Schema (particular to this view), then **Refresh,
  Columns, Export**: the block that every table toolbar of the ecosystem
  shows in that order, with Close at the right when there is one. Schema
  used to sit between Refresh and Columns, and the treedb GUI's tranger
  cards put the same three buttons in another order again.

## 7.23.181

**A `C_YUI_JSON` given `json_data` at create expands again.** The attr
filled the tree and rendered it, but the FSM stayed in `ST_EMPTY`, where
`EV_TOGGLE_NODE`, search, expand/collapse all and copy are not declared --
so the first click on a `>` answered *"Event NOT DEFINED in state"* and
nothing opened. `mt_start` now enters `ST_READY` when the viewer holds a
document. The two hosts in this library that worked around it with
`EV_SET_JSON` keep working; their comment about the trap is gone.

## 7.23.180

**The Developer window's log is painted with ink now, not with opacity.**
Every role was one grey dimmed by a different amount -- 0.85 for a key, 0.6
for the size and time, 0.5 for a folded object's preview, 0.45 for the source
and the bullets -- and opacity blends text TOWARDS the background, so the more
a line mattered the less of it was left. Measured on the dark scheme the
preview came out at **4.39:1** and the source at **3.78:1**, both under the
4.5 floor, and everything that stayed legible was the same grey as everything
else.

Eight tokens now, one per ROLE, measured against the entry's own background
and defined for both schemes: ink, key, string, number, boolean, dim, source,
bullet. Dark 11.20 / 6.32 / 9.83 / 6.00 / 6.77 / 6.49 / 4.82; light 7.38 /
7.52 / 5.16 / 8.35 / 5.59 / 7.21 / 4.35. A string has a colour of its own for
the first time -- it used to be the default ink, so a key and its value were
the same thing to the eye.

**And a folded object's preview is painted the same way**: it was one flat
grey string, and it is tokens now (`object_preview_parts()`), so
`{header: "id", fillspace: 18, …}` reads with its key blue, its string warm
and its number green, exactly as the row below it reads when you open it. That
is what makes it worth looking at without opening anything.

## 7.23.179

**Where a message went through is written in the entry's header now**, dim and
next to the event name -- the gobj and the url that 7.23.178 took away with
the tooltip. It was the one thing in that tooltip written nowhere else in the
window: an app browsing several backends cannot tell its messages apart
without it. As text it does not pop over what is being read, and it is the
part of the row that gives way when the width runs out (the event name and the
size/time are not).

The string keeps the `==>` / `<==` that gobj-js composes, which says the
direction the arrow already says: taking it out means parsing a string built
in another package, and it would go wrong the day that one writes it
differently.

**And `object_preview()` has a test** -- the first this file has had. Half of
what it does is import the module: the monitor's stylesheet is a template
literal, so ONE backtick in a CSS comment stops `yui_dev.js` from parsing, and
nothing else in the suite imports it (it happened twice while this round was
being written).

## 7.23.178

**No more tooltips over the Developer window's log.** Four `title` attributes
popped a box over what was being read, and three of them repeated what was
already on the screen: the entry's (the gobj and the url it went through), each
VALUE's (the full text -- on a value shorter than the 200-char clip, which is
almost all of them, the same string again), the folded object's count, and the
log row's level, which is the first span of that same row. The entry's source
is still printed in the browser console's line, and the whole of a clipped
value is one click away in the Expanded view.

The toolbar keeps its titles: there a title is the control's NAME, and every
control must carry one.

## 7.23.177

Two things about reading a payload in the Developer window, both found reading
one on the deployed treedb GUI.

- **A payload no longer MOVES when the pointer passes over it.** The indent of
  a nested block was given only under `.TRAFFIC_ENTRY:hover`, so every nested
  payload in the entry the cursor crossed jumped 16px sideways and reflowed --
  while it was being read. The indent is the block's, always.
- **A folded object says its first FIELDS, not how many it has.** `{5}` is
  true and says nothing: a schema of twelve column descriptors was twelve
  identical `{5}`, and finding the one for `tags` meant opening them one at a
  time. It reads `{header: "id", fillspace: 18, type: "string", flag: […], …}`
  now -- the browser console's idea, copied. Up to four fields and about 90
  characters; strings are quoted (in one line of several fields the quotes are
  what separate a value from the next key) and a nested container is not
  entered (`{…}` / `[…]`), because a preview that recursed would be as long as
  what it previews. The count moves to the tooltip. An ARRAY keeps `[N]`: for
  a list the number IS the useful thing.

## 7.23.176

**The Developer window: TRAFFIC and TRACES are two feeds, and each gets its own
controls.** They shared one selector, and it steered the wrong feed. The four
view modes (Detailed / Expanded / Compact / Name only) rewrote the **traffic**
-- `Name only` reduced a message to its event name and nothing else -- while
the **trace** lines (automata, creation, start/stop) ignored the selector
altogether and were painted the one way, always.

So the one feed whose shape you might want to change could not be changed, and
the one you tick when you want to READ what is going to the backend was the one
being reduced to a list of names. Reported from the agent console, with Traffic
ticked alone and the window showing four event names beside a browser console
showing the four payloads.

- **VIEW is now the TRAFFIC feed's, and says only how much room its payload
  takes**: `Collapsed` (the folding bullets) or `Expanded` (the JSON laid out,
  with the schema / data / metadata chips). The payload is ALWAYS there.
  `render_compact()` and `render_name()` are gone, with `compact_summary()`
  and the two helpers only it reached.
- **The TRACES row carries what shapes a trace**: the existing `Simple mach`
  chip (the machine-trace format, the C kernel's two shapes) and a new
  **`Payload`** chip for the `json` lines a trace dumps (an `ev_kw`, a
  publication). That last one used to hang off the traffic view being set to
  `Compact`/`Name only` -- another feed's control -- so the trace payloads
  disappeared with no control saying it had done it.
- Both feeds can be on at once, which is why neither control may borrow the
  other's, and why both groups are always visible.

**And the console mirror of the traffic now obeys the same two things the
window does.** `console_traffic()` was called BEFORE the filter and never read
the view: a line the window had just hidden (a direction chip, the FIND box)
went on printing in the pane beside it, and it always printed the detailed
form. The filter is computed once and both sinks obey it; the view picks the
console's shape too. This is the promise 7.23.33 made for the framework LOGS
-- one rule, two sinks -- which the traffic half had never kept.

**Consumer i18n.** New keys `collapsed`, `payload`, `traffic payload folded`,
`traffic payload laid out`, `show the payload of the traces`; `detailed` and
`name only` are no longer used by this window. The full list to copy is above
`TRACE_DEFS` in `yui_dev.js` -- these keys arrive as VARIABLES, so no
`validate-locales` scan sees them.

**Storage.** New keys `dev_traffic_view` (default `collapsed`) and
`dev_traces_payload` (default on). The old `dev_view_mode` is left where it is
and simply stops being read.

## 7.23.175

**The Developer window stamps a log line with the time it was written.** With
gobj-js 7.22.2 a sink is handed the lines written before it was installed, and
the window stamped every row with the time it ARRIVED -- a whole start up at the
same millisecond. It reads the line's own timestamp now. Peer gobj-js `^7.22.2`,
whose two fixes are what make the window and the browser console show the same
lines: the kw only with `ev_kw`, and the backlog replayed to a late sink.

## 7.23.174

Three fixes to the Developer window, found using it on the deployed agent
console.

- **The window showed nothing that happened before it was opened.** The log
  mirror and the traffic sink dropped every line while the window was not
  mounted, so a window reopened at start up began mid-way through the session
  the browser console showed whole. Every entry is kept in the bounded buffer
  (600) now, and painted when the window opens; the Output route still decides
  what is painted.
- **Name only and Compact painted the payloads.** A `json` log line is the kw
  the trace dumps (with `ev_kw`, or under a publication); those two views
  promise one line per message and leave it out now. Detailed and Expanded keep
  it.
- **The FIND box had no way to clear it** in Firefox (a `type=search` input
  shows its clear cross in some browsers only). It has its own ✕ button now,
  and the input carries a title and an aria-label. New consumer i18n key:
  `clear the filter`.

## 7.23.173

**fix(dev): an app with no websocket logged an error on every repaint of the
Developer window.** The Traffic chip read `C_IEVENT_CLI`'s levels, and an app
that registers no `C_IEVENT_CLI` (the demo) answered *"gclass NOT FOUND"* each
time. The chip is off there now, and a click says there is no traffic to trace.
Found driving the deployed window on demo.yuneta.io.

## 7.23.172

**BREAKING (peer `@yuneta/gobj-js` `^7.22.0`): the Developer window turns the
runtime's trace bits on and off, and never reads a message to decide what to
show.**

"Periodic" was a filter that ANALYSED messages: a regex over the machine trace
(`PERIODIC|TIMEOUT|HEARTBEAT|PING`, `dev_machine_trace.js`), a count over the
traffic (a signature seen five times was "recurring", and every earlier entry of
it was hidden at once), and a console filter pushed into gobj-js for the same
purpose. The count read `kw.command`, which the transport never sets (it is
`__command__`), so every command was one signature and every answer another:
opening a treedb schema -- eight `nodes` in 15 ms -- emptied the window after
the fifth message, which read as a spontaneous clear.

The design was wrong, not the threshold. Whether a message is traced is decided
by the gobj that emits it, from its trace levels. So:

- **Every trace chip is a trace command of the yuno** (gobj-js 7.22.0's
  `C_YUNO`, the C one's commands): Automata → `machine` (+ `ev_kw` on the
  second click), Creation → `create_delete`, Start/Stop → `start_stop`,
  Subscriptions → `subscriptions`, Traffic → `C_IEVENT_CLI` level `ievents`,
  **Periodic → `timer_periodic`**, i.e. `EV_TIMEOUT_PERIODIC` and nothing else
  (it clears the global no-trace of the same level that `main.js` sets). The
  yuno persists them; a chip's state is READ from the runtime.
- **Removed:** the Periodic filter, `dev_machine_trace.js` (and its test), the
  signature counting, the console filter, **mute** (the ⊘ on each row and the
  muted row), and **No poll**, which set a yuno attr nothing read.
- `apply_dev_traces()` no longer applies trace flags: the yuno restores its own
  levels in `mt_create`. It installs the traffic sink
  (`trace_ievent_callback`), i18next's debug switch, the machine-trace shape,
  the log mirror and the Output route. The old localStorage keys
  (`trace_automata`, `trace_traffic`, `dev_hide_periodic`,
  `dev_muted_events`, `no_poll`, ...) are no longer read.
- Every trace chip carries a title and an aria-label. New consumer i18n keys:
  `trace every event of every automaton`, `trace the creation and destruction
  of gobjs`, `trace the start and stop of gobjs`, `trace subscriptions and
  publications`, `i18next debug output`, `trace the messages to and from the
  backend`, `trace the periodic timer event`. Gone: `no poll`, `mute this
  message`, `muted`, `unmute`, `hide the timers and the recurring traffic`.

## 7.23.171

**The treedb views say the keys of a topic.** A topic with `pkey2s` keeps
several instances under one id: an update has to carry the pkey2 (7.23.170),
and `delete-instance` exists. `tkey` says where the time of each record comes
from. The views did not say either one:

- **`C_YUI_TREEDB_SCHEMA`** drew a pkey2 field with `*`, like any other
  required field, although the `.c` literals mark it `(2)`. The card now draws
  `(2)` on a pkey2 field, and its name is bold like the pkey's. It draws `(t)`
  on the tkey field, a mark that is new to the notation. The legends of the
  three literals that have one carry `(t)` too.
- **The topic-info panel of `C_YUI_TREEDB_TOPICS`** had no `pkey2s` row, and
  hid `tkey` when it was empty. It now has a `pkey2s` row (as tags) and always
  a `tkey` row, which says *append time* when the topic has none. `system`
  shows the flag names (`sf_string_key`), not `1`. In the column table, the
  *key* cell of a key field says `pkey`, `pkey2` or `tkey`, and the field name
  is bold.
- **The topic cards** have a `pkey2s` line under the version and column count.

The logic is in a new pure module, `treedb_topic_keys.js`
(`desc_pkey2s`, `desc_tkey`, `col_key_roles`, `system_flag_names`), with tests.
New consumer i18n keys: `pkey2s`, `tkey`, `append time`.

## 7.23.170

**The form's Save sends the pkey2 back.** 7.23.168 stopped the form from
writing its read-only columns back (a non-writable `time` moved up to 59 s on
every save), and the rule it wrote -- writable, fkey, file, or the pkey --
left out the SECONDARY keys: `yunos.yuno_release` in the agent is
`persistent, required` and not `writable`, so the `update-node` went out with
no pkey2 and C_NODE resolved it to the PRIMARY instance. Right by chance while
the topic table lists primaries; wrong from a form opened on a row of
`instances`, or on any topic whose pkey2 column is not writable
(`configurations.version`, `public_services`). A pkey2 names the instance the
update is for, and it goes back for the same reason the pkey does.

The rule now lives in `treedb_write_plan.js` as `col_goes_back_to_treedb(desc,
col)`, pure and tested (`pkey2s` as a list or as the bare string of a C
literal), and the form's two writes call it with their `desc`.

## 7.23.169

Nine fixes of the treedb views.

**Every action crosses the automaton now.** Four places decided things outside
the FSM, and the `machine` trace saw none of them:

- **The pencil of the Op column opened the form by a direct call**, while the
  bin beside it -- same cell, same click handler -- sent `EV_DELETE_ROWS`. It
  is `EV_EDIT_RECORD` now, carrying `{index}` like `EV_SHOW_RECORD` does, and
  the row is resolved in the action, where the table is.
- **The confirm dialogs acted from the promise's `.then`**: the unsaved-changes
  guard and both deletes (the selection and the single row). A new
  `confirm_then()` -- the same one `C_YUI_SCHEMA_EDITOR` already has -- turns
  the answer into `EV_CONFIRMED`, and `ac_confirmed()` does the work. The rows
  are read again in the action rather than captured in a closure.
- **`C_G6_NODES_TREE` put G6 event objects in its kws.** Six sends carried
  `{evt}`, and a kw is dumped by the trace (`trace_json`) while an `@antv/g`
  event is circular: serializing one throws, so the first thing to break was
  the trace the FSM exists to feed. What the actions read of it was an id and
  three scalars; `g6_event_kw()` flattens the event to plain json and the
  event itself stays in the callback.
- **That same gclass ran deletes, unlinks and creates from DOM callbacks.**
  The two floating icons, the three confirm popovers, the create popover and
  the context menu each did the work in the handler. They send events now
  (`EV_REQUEST_DELETE_NODE`, `EV_REQUEST_UNLINK_EDGE`, `EV_CONFIRMED`,
  `EV_SUBMIT_NEW_NODE`, `EV_CONTEXT_MENU_ITEM`); the confirmations carry the
  node/edge ID and the action resolves it against the graph, so an id that no
  longer names anything is a loud refusal instead of a silent nothing.

**The search box matched the COUNT of a hook.** Since `hook_size` (7.23.163) a
topic table loads a hook as `[{"size": N}]` instead of the id of every child,
and `row_matches()` walked into that object and compared the number: "400"
answered every row whose hook holds 400 children, mixed in with the rows that
really say 400. A count nobody can read in the cell as text is not what a
person typing in a search box is after, so it is skipped -- the third rule of
that file, next to "of an fkey only the `id` is looked at", and with its own
cases in `yui_row_search.test.js`. Its header is in English now, like the rest
of the repo.

**The unselect of a row consulted the attr of the SELECT.**
`ac_unselect_rows()` read `broadcast_select_rows_event`, so
`broadcast_unselect_rows_event` was declared and read by nothing: a host that
asked only for the unselect got no event at all, and a host that asked only
for the select got both. Nothing in the ecosystem turns either on, which is
why it survived -- the whole path typechecks and the only thing wrong was one
word inside a string. The new `broadcast_attrs.test.js` states the rule for
the pair and for any pair added later: every attr named `broadcast_<x>_event`
is read by its own name, and the publish it guards is of `EV_<X>`. Both
descriptions now carry the contract a host takes on by turning them on, in the
wording `with_node_click` already uses.

**A deferral is not a time.** The save closed the form dialog with
`setTimeout(…, 0)` because it runs inside the form child's own publish stack.
It posts `EV_CLOSE_FORM` to itself now: same next turn of the loop, except it
is dropped if the view is being destroyed meanwhile, and it says so in the
trace. (The other two `setTimeout`s in that file are real watchdogs -- 30 s
for an asset, 20 s for a page -- and stay.)

**The five buttons of the table toolbar had no name at all.** Edit, new,
delete, copy and paste carry their label in an `is-hidden-mobile` span, so on
a phone they are bare icons; without `title`/`aria-label` they are unnamed
controls, which is the floor this library does not go under. The search box
had only a placeholder, and a placeholder is not a name -- it goes away the
moment something is typed. Refresh had a `title` and no `aria-label`. All of
them use keys the apps already define, so no consumer has to add one.

**The form dialog's title was frozen in whatever language it opened in.** It
was composed here -- `t("new") + " " + t(topic_name)` -- and handed to the
dialog as its `title`, which the header renders as an i18n KEY: the composed
sentence was looked up, found nothing and rendered as itself, correct once and
never again. The header carries two halves and only one can hold a key, so the
record id goes to `title_prefix` (data, never translated) and the kind --
`new` / `edit` / `view`, three keys already in use -- takes the key. The topic
name leaves the title: the tab behind the dialog says it, and the kind is what
only this header can tell you. It also distinguishes a dialog that writes from
one that does not, which it did not before.

**The first `graph.render()` of `C_G6_NODES_TREE` guards against its own view
being gone, and says so when it fails.** The `.then()` wired the G6 handlers
with no destruction check, and `mt_destroy()` destroys the graph and nulls
`priv.graph` -- a tab closed while the first render is in flight took
`configure_events()` into a null. There was no `.catch` either, so a render
that rejected left a blank canvas and an unhandled rejection that names
nobody; it is a `log_error` with the gobj's name now.

**Not a defect, and left alone:** the report also asked that
`C_YUI_TREEDB_TOPICS` declare `EV_SELECT_ROWS`/`EV_UNSELECT_ROWS`. This
library already settles that shape the other way round -- the event is opt-in
and the host that TURNS IT ON declares it, as `with_node_click` says in so
many words -- and nothing turns these on, so a declaration in a host that
never receives them would be the no-op action the rules forbid. The contract
went into the attr descriptions instead.

## 7.23.168

Three fixes of the treedb views.

- **The form's Save no longer writes the read-only fields back.** The form
  shows every field of a record, and `ac_form_save_record` published the whole
  kw, read-only fields included, as an `update-node` with `autolink`. The
  backend writes any column it is handed. A field that does not survive a round
  trip through a widget was rewritten on every save of any OTHER field: a
  non-writable `time` column is drawn as a `datetime-local`, with no seconds,
  so it moved back up to 59 s each time. The filter existed
  (`transform__form_record_2_treedb_record()`), but only Copy called it. The
  rule is now one function, `col_goes_back_to_treedb()` (writable, fkey, `file`,
  or the pkey), and `publish_treedb_write()` applies it to both writes of the
  form, with and without files. The values are not re-encoded, because the form
  has already encoded them.
- **A drill of the raw JSON viewer opens its branch instead of replacing the
  document.** `print-tranger path=<path>` sent the path at the top of the kw,
  and C_IEVENT_CLI hands back only the `__md_command__` frame, so the answer
  came back without it. The subtree then arrived as a new document
  (`EV_SET_JSON`), and a failed drill painted the error over the whole view.
  `C_YUI_TREEDB_TOPICS` and `C_YUI_TREEDB_GRAPH` now send
  `__md_command__: {path}`, as `get-page` and `list-keys` do. gui_agent's Raw
  JSON gets it too.
- **`with_copy_button: false` / `with_paste_button: false` no longer break
  edition mode.** `ac_edition_mode` used the two buttons without asking whether
  they had been built. No consumer sets them to false today.

## 7.23.167

- **A long file name no longer pushes the form wider than its dialog.** The
  name of a picked file is one line cut with an ellipsis, but the row it sits
  in -- Bulma's `.field-body` and the `.field` inside it, both flex items with
  `min-width: auto` -- measured its minimum with the WHOLE name. So a long
  name widened the column past the form, and the dialog grew a horizontal
  scroll. An audio preview (`width: 100%`) made it visible, running out with
  the column. Measured the same in Firefox and Chromium: the Foto column was
  674px where a text row is 473px.
  - `yui_file_field.css` gives those two boxes `min-width: 0`, only in rows
    that hold a file control (`:has(.FILE_FIELD)`); the other controls keep
    Bulma's sizing. The same measure with the rule: 473px, no horizontal
    scroll.

## 7.23.166

- **Video and audio in a `file` column are no longer refused by the page.**
  The Content-Security-Policy that `vite-plugin-yuneta-html.js` writes into
  `index.html` had no `media-src`, so a `<video>` or `<audio>` fell back to
  `default-src 'self'`: the browser refused the `blob:` url of a picked file
  and the `data:` url of a stored one served inline. Images and PDFs showed,
  because `img-src` and `child-src` already allow them. The policy now carries
  `media-src 'self' data: blob:`.
  - It reaches an app when the app is rebuilt, and only an app whose config
    has `csp_connect_src`, because that is when the plugin writes a policy at
    all: today the two GUIs of app B, and gui_agent.

## 7.23.165

- **Back from a topic returns to the landing it came from, by url.** After a
  click on a node of the SCHEMA landing, Back painted the schema but told the
  host "no topic", which the host turns into the bare route: the CARDS url.
  The screen showed the schema under a cards url, and from then on the landing
  toggle navigated to the url the page already had, so no route change came
  and the button did nothing. There was no way out of the schema.
  - With `landing_routes`, Back now navigates to the route of the landing it
    remembers, the way the toggle does, and the route drives the switch. Every
    host resyncs its segment from the route, so none is left with a stale one.
    Without `landing_routes`, nothing changes.
  - The toggle no longer dies if the screen and the url ever disagree again:
    when the target url is already the current one, it logs the mismatch and
    applies the view itself.

## 7.23.164

- **The treedb graph (`C_G6_NODES_TREE`) takes the wheel over its cards
  too.** Its cards and pills are G6 HTML nodes, which do not pass the wheel
  on, so over a card the graph neither scrolled nor zoomed. It now uses
  `yui_graph_forward_wheel()`, the fix the schema graph got in 7.23.160.
  - Only a wheel over a card or a pill strip is handed to the canvas. The
    graph's own toolbars and its legend live in the same container and keep
    their own wheel, and the popovers stop it themselves.
- `yui_graph_forward_wheel(graph, $host, opts)` takes `opts.selector`: with
  it, only the wheels whose target is inside a matching element are
  forwarded. Without it, the behaviour is unchanged.

## 7.23.163

- **A topic table loads a hook as its COUNT, not as its children.** The three
  table loads of `C_YUI_TREEDB_TOPICS` (the first load, a page, a refresh)
  read with `hook_size`, so a hook comes back as `[{"size": N}]`. The cell only
  ever showed the number, and since 7.23.162 its click opens the child topic
  filtered, so the ids were downloaded for nothing: every child id once
  per parent, on every load of the parent topic.
  - Only the loads change. The writes keep their options, and the node events
    still carry whole hooks (`c_node` publishes them with `list_dict`); the
    cell and the delete question count either shape.
  - One thing is lost on purpose: the search box no longer finds a PARENT row
    by the id of one of its children, because those ids are no longer in the
    row. The child topic, filtered, is one click away on the hook.
  - Also safe: a copied row pasted as a new record drops its hooks (a hook is
    never written back), and the form's link picker reads parent ids, never a
    hook.

## 7.23.162

- **A hook opens the rows it links, not a list of their ids.** The `[N]` of a
  hook cell opened a popup listing every child id: 5,675 rows for one device
  type, in a box with no height, no scroll, no Escape and no click outside,
  whose ids did nothing. Now it opens the CHILD topic's table, filtered to the
  rows whose fkey names this row, with a chip above the table ("filtered by
  <topic> <id>") and a ✕ that brings the whole topic back. That table already
  pages, searches, opens a record and exports, so the popup had nothing to
  add, and it is gone (`show_dropdown_popup_menu`).
  - The switch goes through the same entry point as a tab click, so the host
    mirrors it into the URL and Back returns to the topic the hook was on.
  - A hook whose children live in more than one topic asks which one, in the
    standardized dialog (Escape, Back and a click outside close it).
  - The filter and the search box are ONE filter: Tabulator's `setFilter()`
    replaces every programmatic filter, so each would have wiped the other.
  - The hook link carries a name (`title` + `aria-label`). It had none.
- Events: `C_YUI_TREEDB_TOPIC_WITH_FORM` publishes **`EV_OPEN_LINKED`**
  `{topic_name, fkey, parent_topic, parent_id, hook}`, and takes
  `EV_FILTER_BY_PARENT`, `EV_CLEAR_PARENT_FILTER` and `EV_CHOOSE_LINKED`.
  `C_YUI_TREEDB_TOPICS`, its only host, declares the new output event.
- `delete_impact()`'s `ref_count` reads a hook in its `hook_size` shape,
  `[{"size": N}]`, as N and not as one child.
- New consumer i18n keys: `filtered by`, `clear filter`, `choose a topic`,
  `show linked records`.

## 7.23.161

- **A click on a file cell opens ONLY its popup.** Since 7.23.159 it also
  opened the record, whose dialog covered the photo. A row click outside
  edition mode opens the record unless the cell has its own action, and
  `file` was missing from that list (`CELL_WITH_ACTION`). Tabulator fires
  `rowClick` from its own dispatcher, so the cell's `stopPropagation()` never
  reached it.

## 7.23.160

- **The treedb schema graph (`C_YUI_TREEDB_SCHEMA`) behaves like the other
  graphs.** It zoomed on a bare wheel and had no toolbar, beside three graphs
  that do neither.
  - The family's toolbar cluster from `yui_graph_camera.js`: zoom in, zoom
    out, the zoom readout, fit, and `1:1`. New input events `EV_ZOOM_IN`,
    `EV_ZOOM_OUT`, `EV_ZOOM_RESET` and `EV_CENTER`: input only, so no host has
    to declare anything.
  - The family's wheel: it **scrolls**, and Ctrl + wheel zooms. Pinch zooms on
    a touch screen.
  - **Over the cards too.** G6's HTML nodes do not pass the wheel on, and
    here the cards cover most of the drawing, so the wheel worked only in the
    gaps between them. New `yui_graph_forward_wheel(graph, $host)` hands a
    wheel over a card back to the canvas element, with its deltas, position
    and modifiers.
  - Still no automatic fit: the diagram appears at its own scale. Fit is now
    a button.
- New attr `wide` (default `40px`), the toolbar button height of the family.

## 7.23.159

- **treedb `file` columns are SEEN, not only named.** Until now the form and
  the table showed a shortened sha256 and nothing else, so a person could not
  tell a photo from a QR label from a PDF without leaving the GUI.
  - **Form**: under the file control there is a preview. A picked file shows
    at once, from the `File` itself (a `blob:` url, nothing read before save).
    The stored asset shows as soon as the host has fetched it. An answer that
    lands after the person picked another file or cleared the column does not
    bring the old picture back.
  - **Table**: a cell that names an asset is a link (eye + short id, `+N` when
    an array column names several). A click opens a popup (a floating window
    on a laptop, the sheet on a phone) with every asset the cell names, its
    content type and size, and an "open in a new tab" link at full size.
    Before, an array column showed its joined ids as one id.
  - **Kinds**: image, video and audio as before. A **PDF** now shows in a frame
    with the browser's own viewer. **Any other type** gets a card with its
    content type and the open link. TODO: draw more kinds in place (plain
    text, office documents).
- `C_YUI_TREEDB_TOPICS` takes **`assets_service`** (default `"assets"`), the
  C_ASSETS service it asks with `get-asset`. Empty: nothing is asked, and a
  file cell opens a marker saying the asset is not available.
- Events: `C_YUI_TREEDB_TOPIC_WITH_FORM` publishes **`EV_REQUEST_ASSET`**
  `{topic_name, req_id, asset_id}` and takes `EV_ASSET_LOADED` /
  `EV_ASSET_FAILED` and `EV_SHOW_CELL_FILE`. `C_YUI_TREEDB_TOPICS`, its only
  host, declares the new output event. `C_YUI_FORM` takes a new input event,
  **`EV_SET_FILE_PREVIEW`** `{name, id, answer, error}`: input only, so no
  host has to declare anything.
- `yui_asset.js` exports `yui_asset_kind`, `yui_asset_href`,
  `yui_asset_file_answer`, `yui_asset_open_link` and `yui_asset_release`. A
  `blob:` url keeps its bytes until it is revoked, so every element that
  holds one is marked, and the form and the popup revoke them when they go
  away.
- New consumer i18n keys: `show file`, `open in a new tab`, and
  `asset not available` (used before only by app B).

## 7.23.158

- **treedb graph: the find box only LOOKS.** It searched the whole treedb and
  unfolded a page of what it found, so every keystroke re-laid the graph out
  and moved the camera, and the groups it had opened stayed open when the box
  was cleared -- the view the reader had arranged was gone. Now it lights the
  matching cards that are ON SCREEN and changes nothing else: no unfold, no
  layout, no camera. Emptying the box leaves the graph exactly as it was.
  Opening up to a topic is still the legend's focus button, which searches the
  whole treedb and unfolds what it needs.
  - The term stays live: it is repainted after every change of what is on
    screen (a group opened by hand, a fold level, a refresh), so newly shown
    matches arrive lit and the count follows the screen. Before, a group opened
    after the find showed its matches unlit.
  - **Enter** centres the next lit card, **Shift+Enter** the previous one, in
    reading order; the count then reads `k/N matches`.
  - The count says what it did not light: `12 matches (+513 not shown, +40 in
    hidden topics)`.
  - A topic focus from the legend empties the box (the two share the
    highlight, and the box went on showing a term nothing was lit for).
- `EV_FIND_RESULT` carries `folded_matches` and `current` too; `C_G6_NODES_TREE`
  takes a new input event `EV_FIND_NEXT {back}` (input only: no host has to
  declare anything).
- New consumer i18n keys: `not shown`, `find on screen` (the box's title and
  name; the title is where Enter is told).

## 7.23.157

- **Back to 7.23.152 for the treedb graph's edges and layouts, and the
  `compact tree` removed.** Seen on a real treedb, the org-chart bus of the
  first elbow edges and G6's plain curves read better than what came after:
  - 7.23.153's STAGGER is gone -- the children of one card share one trunk
    and one bus again, instead of a comb of parallel runs;
  - 7.23.155's curves that went round the cards are gone -- curves are G6's
    cubic again, everywhere;
  - 7.23.156's stacked `radial` is gone -- every leaf sits on its ring again;
  - the `compact tree` (7.23.148, stacked in 7.23.154 with its combs) is
    removed: for the code it takes, it drew almost what `tree` draws.
  Kept, because a normal tree draws exactly as it did: the elbow edges
  themselves (7.23.149), a reciprocal pair drawn apart (7.23.150), a line
  routed round a card in its way (7.23.151), the ports as obstacles
  (7.23.152).
- Consumer key `compact-tree` is no longer used (removed from the in-repo
  apps and the demo).

## 7.23.156

- **treedb graph: the `radial` layout is compact too.** Every leaf sat on its
  depth's ring, and a ring has to be long enough for all of its cards side by
  side: one node with many leaf children blew the whole ring up. Now a run of
  three or more consecutive LEAF children is a STACK, as in the compact tree: it
  asks its ring for one row of about the square root of its cards, not for every
  leaf, and lays them in rows going OUTWARD, each row as full as the room it
  has at that radius -- its own sector, less what its neighbours on the ring
  take up. A stack alone on its ring has the whole circle, and its rows are
  rings round the parent; one between neighbours fans out inside its sector.
  On a test treedb, against the radial as it was:

  | fold state | radial | compact now |
  |---|---|---|
  | regions only | 1927px | 63% |
  | one region open, a node of 24 leaves | 4196px | 55% |
  | every region open (level 3) | 9104px | 58% |
  | every region open + that node | 10878px | 53% |

- No card overlaps another, and that took two fixes worth knowing. A stack is
  measured over the whole ARC it covers, not at its middle angle: round a
  parent a card stands at every angle, and a 172x96 card is wider slanted
  than square. And the rows reaching out from a stack are neighbours of the
  OUTER rings by the angle they cover, or a card of the next sector would sit
  on them.
- `leaf_runs()` / `stacked_order()` are shared by the compact tree and the
  radial. `layout_radial(nodes, edges, {stack: false})` keeps every leaf on
  its ring, as before.
- Five new tests: rows outward instead of one wide ring, rows filled in order,
  big cards round a parent without overlap, a real-shaped treedb without
  overlap and smaller, and no stack meaning the radial it was. Two radial
  tests that pin the ring rule itself now run with `stack: false`.
- The radial's edges are unchanged: G6's cubic, which can pass over a card of
  a stack's inner rows.

## 7.23.155

- **treedb graph: curved edges keep off the cards too, so the compact tree
  reads with curves.** With curves, the line into a lower row of a stack
  passed over the card above it, and the return edge of a reciprocal pair ran
  straight through its own two cards. Curved edges on a layout with rows are
  now `treedb-curve-v` / `-h` (subclasses of G6's `Cubic` / `CubicHorizontal`):
  G6's cubic as before, unless THAT curve -- the path G6 would draw, sampled
  -- crosses a card other than its own two, or the edge does not run forward
  (and so would cross its own). Then it goes the way its elbow would -- the
  comb of a stack, the detour, the route, with the same lanes and staggered
  turns -- with corners rounded to 24px, so it still reads as a curve. On a
  layout with no rows (`radial`, `d3-force`, `force-atlas2`) the edges stay
  G6's plain cubic.
- `curve_hits(path, boxes, box_s, box_t)` and `rounded_path(points, radius)` in
  `treedb_elbow.js`. A first version judged from the rectangle round the curve
  and took every card it merely passed near -- the ports of a row stick well
  into the space above it -- so curves that crossed nothing were bent too;
  measuring the curve itself is what fixed it.
- Five new tests: a curve into the next row crossing nothing, into a lower row
  of a stack crossing the card above, one passing near a row's ports not
  counting, and the rounded path's runs and corners (a corner never past half
  a short run).

## 7.23.154

- **treedb graph: `compact tree` is compact now.** Packing by contour alone
  gained nothing where a treedb is usually looked at -- a whole level opened
  with the stepper -- because there every parent still needed the whole row
  of its children beside it: it drew exactly like `tree`. Now a run of three
  or more consecutive LEAF children (the children of a node when none of
  them is open) is STACKED: two columns under the parent, a corridor
  between them, row after row. The first row lines up with the depth's row; the
  columns line up against the corridor; the children keep their order (runs,
  not all the leaves of a parent); a child that has children stays in the
  row. The tree grows taller instead of wider. On a test treedb (one root,
  25 regions), against `tree`:

  | fold state | `tree` | compact before | compact now |
  |---|---|---|---|
  | regions only | 4732px | 100% | 10% |
  | one region open, a node of 24 leaves | 8518px | 70% | 21% |
  | every region open (level 3) | 24112px | 100% | 41% |
  | every region open + that node | 27138px | 91% | 39% |

- **Elbow edges into a stack run down its corridor -- a COMB.** A card in a
  lower row cannot be reached from the channel: the card above it stands in
  the way. Its edge runs along the channel to a LANE of its own in the
  corridor, down it, and into the gap above its card, which it shares only
  with the other card of its row, reached from the other side. Lanes go
  outermost first by row, so no line crosses or lies on another; the
  corridor is sized from how many lanes it carries. The comb is recognised
  from the geometry (cards lined up against a corridor, within a stack gap
  of the card above) -- the layout and the edges share constants, not state.
- `layout_compact` stacks (`STACK_MIN_RUN` 3, `STACK_GAP` 40,
  `stack_trunk_width(k)`); `elbow_combs(targets, vertical)` and a `comb` in the
  elbow's `stagger`; a comb is drawn as laid out, never routed.
- With CURVED edges a stack reads worse: a curve into a lower row passes over
  the cards above it. The compact tree is meant to be read with elbow edges.
- Nine new tests: the stack's columns, corridor and rows; no two cards
  overlapping; a whole level of leaves in under half the row; a run broken by
  a child with children, the order kept; only the cards under another get a
  comb; no line crossing a card; no two lines on each other past the port's
  stub; a comb drawn as laid out. Two compact tests that assumed every child
  in one row were rewritten.

## 7.23.153

- **treedb graph, elbow edges: the edges sharing an end no longer lie on top
  of each other.** The children of one card all turned at the same height --
  one trunk and one bus, drawn once per child -- and the parents of one card
  all ended on the same last run, since every fkey of a card enters by one
  point. Now the forward edges sharing an END are STAGGERED: each turns at
  its own height in the channel, so their runs lie side by side. Leaving a
  card, the one that runs farthest turns highest; reaching a card, the one
  that comes from farthest turns lowest -- the two orders in which the lines
  of one end nest without crossing. Only the short stub at the port is
  shared. The step is 10px at most and narrows to fit the channel (24
  children in a 90px channel sit about 3px apart).
- Every forward edge LEAVING a card counts, not only those of one port: two
  hooks side by side would otherwise put their runs at the same heights and
  overlap them. Each edge's span is measured from the real position of the
  port it leaves by.
- A ROUTED elbow now leaves its port and reaches the other one SIDEWAYS. It
  used to prefer running down the column straight under or over the port --
  the column the staggered forward edges of that port run along to their
  turns -- and in the demo it lay 60px on top of `engineering -> ada` above
  `ada`'s fkey point. Now it shares only the stub between the port and its
  first (or last) turn.
- `elbow_rank(items, id)` and an optional `stagger` ({dep, arr}) in
  `elbow_points()` / `elbow_route()` (treedb_elbow.js); without it the channel
  is the middle, as before. Edges that do not run forward keep their detour or
  route, and the lanes of a reciprocal pair stay.
- Five new tests: the rank, the children of one port at distinct heights
  inside the channel, farthest highest with no crossing, the parents of one
  card farthest lowest with no crossing, an end shared by nobody keeping the
  middle.

## 7.23.152

- **treedb graph, elbow edges: the ports are obstacles too.** A routed elbow
  kept clear of every CARD and ran over their ports -- the circles that stick
  out of a card's top and bottom edges -- and a line over a port reads as a
  link to it. Every node is now measured WHOLE (`getRenderBounds()`: the card,
  its ports and its label), both to decide whether the simple elbow crosses
  something and to route round it.
- An edge's own ports stick out of its own two cards, so its first segment
  starts inside its source's box and its last one ends inside its target's:
  `elbow_path_hits(points, boxes, box_s, box_t)` does not test those two
  segments against their own box (every other segment is tested, so a line
  still may not run back over its own cards). The detour and the route leave
  from the border of the whole box, not from the port.
- Three new tests: an edge's own ports do not make its line a hit, a port of
  a third card reaching into the channel is gone round, a detour clears the
  ports of its own two cards.

## 7.23.151

- **treedb graph, elbow edges: a line that would cross a card goes round it.**
  The detour of 7.23.150 cleared the two cards it joins and crossed any third
  one standing in its way. Now every elbow is tried simple first -- the
  channel, or the detour round its two cards -- and only when that line
  crosses a card is it ROUTED: out of its port, the shortest way along the
  gaps between the cards (a turn costing 40px of line), and in. A parent and
  the row of children under it keep their bus. The same rule reaches an edge
  that drops several rows at once (a second parent), whose channel used to
  run through the rows in between, and an edge between two cards of one row.
- The router is ours, in `treedb_elbow.js` (`elbow_route`,
  `elbow_path_hits`): an orthogonal search on a sparse grid -- only the lines
  of the cards' borders, grown by a 12px clearance, and of the two ends. The
  clearance grows with the lane, so two routed edges joining the same cards
  do not coincide. It looks at the cards within 400px first and at all of
  them if that finds no way; with no way at all it keeps the simple elbow. G6's
  own `shortest-path` router is not used: it is not exported, falls back in
  silence to a route that crosses cards, and rewrites its module defaults
  with every config it is given.
- The cards are read once per draw and shared by every edge of that draw.
- Seven new tests: an unblocked line left as it is, a detour round a third
  card, an edge dropping two rows, a closed way keeping the simple elbow, two
  routed edges of a pair apart, left to right as the transpose, and eighty
  cards routed within 200ms.

## 7.23.150

- **treedb graph, elbow edges: a reciprocal pair is drawn apart.** Of the two
  edges of a pair (A -> B and B -> A) one always runs backwards, from the
  lower card up to the upper one, and its channel half way between fell on
  top of its partner's while its legs ran through both cards. Now an elbow
  that does not run FORWARD (the target above its source, or in the same row)
  goes ROUND: a short run out of its port, along the outside of both cards,
  and into the other port from that port's own side. And the edges joining
  the same two cards, either way round, take LANES: the first stays where it
  is, the next moves 10px to one side, the next to the other -- in the order
  they were made, so a new edge never moves the ones already drawn. A detour
  on a negative lane goes round the left, any other the right.
- The geometry is `treedb_elbow.js` (`elbow_lane`, `elbow_points`), pure and
  tested; the two elbow edge types read each card's box and their lane on
  every draw and ask it for the control points.
- test-app: the demo treedb has a reciprocal pair to show it -- `operations`
  is run by `grace`, one of its own users (`departments.manager` fkey,
  `users.manages` hook).

## 7.23.149

- **treedb graph: elbow edges, as an option.** A toggle beside the node
  labels one (`GRAPH_EDGE_ELBOW`, icon `yi-diagram-project`) draws every edge
  the way mxGraph drew a tree: straight out of the parent's port to the
  channel half way to the child, along it, and straight into the child's
  port. The children of one hook share a row and a port, so they share the
  channel and the lines read as one bus -- an org chart. Rounded corners
  (6px). It follows the reading direction (`dagre` gets the horizontal
  elbow); a layout with no rows (`radial`, `d3-force`, `force-atlas2`) keeps
  the curve and the toggle is disabled there.
- Two edge types, `treedb-elbow-v` / `treedb-elbow-h`, subclasses of G6's
  `Polyline` that compute the elbow from where the two ports ARE on every
  draw, so a dragged card, a fold or a layout needs nothing else.
- `C_G6_NODES_TREE`: attr `edge_shape` (`curved` | `elbow`), read-only
  `rowless_layouts`, event `EV_SET_EDGE_SHAPE {edge_shape}`.
  `C_YUI_TREEDB_GRAPH`: attr `edge_shape` (`SDF_PERSIST`, a preference per
  treedb like `node_labels`), internal `EV_TOGGLE_EDGE_SHAPE`.
- Icon `yi-diagram-project` (FontAwesome Free 7.3.1).
- New consumer key: `elbow edges`.

## 7.23.148

- **treedb graph: a `compact tree` layout** (`compact-tree`, beside `tree` in
  the picker). The tidy tree gives every subtree its whole BLOCK, so opening a
  node with twenty-four leaf children pushes the siblings of its ancestors apart
  at depths where nothing of theirs touches. The compact tree keeps each
  subtree's CONTOUR and slides every sibling against the outline of the ones
  before it: a closed branch sits beside an open one at the depth they share.
  Same spanning tree, same rows, same order as `tree`, so switching between
  the two moves cards sideways and never reorders them. On a test treedb
  (one root, 25 regions), one region open with a node of 24 leaves is
  70% of the tidy tree's width; a uniform tree is the same width.
- The contour arithmetic is Moen's ("Drawing dynamic trees", 1990) in the
  form mxGraph gave it in mxCompactTreeLayout (Copyright (c) 2006-2015 JGraph
  Ltd, Apache License 2.0), read in maxGraph's `CompactTreeLayout.ts`.
  maxGraph itself is not a dependency: its layouts read and write its own
  graph model. `layout_compact(nodes, edges, opts)` in `treedb_layout.js`,
  pure, iterative (no recursion), `direction` `TB` (default) or `LR`.
- New consumer key: `compact-tree`.

## 7.23.147

- **One icon shape per meaning.** The chevron was doing four jobs, several in
  the same toolbar: the treedb graph's row had four `chevron-down`s (the two
  selects' carets, next layout, one more level) and three `chevron-right`s,
  and "expand all" was the node handle's chevron turned 90°. Now:
  - a **chevron** opens or closes ONE thing, or scrolls (a row's handle, a
    pill, the toolbar's scroll arrows, the period navigation);
  - a **shafted arrow** steps through a sequence: the treedb graph's layout
    stepper is `yi-arrow-up` / `yi-arrow-down`;
  - a **tree box** steps one LEVEL of the whole tree: the treedb graph's fold
    stepper is `yi-square-minus` / `yi-square-plus`;
  - a **double chevron** acts on ALL of it: expand all / collapse all in the
    JSON viewer, the JSON graph and the gobj tree are `yi-angles-down` /
    `yi-angles-up` (no more rotated chevron in `c_yui_json.css` or
    `yui_graph_fold_items()`);
  - the schema editor's "raise the version" is `yi-circle-up`.
- Icons `yi-square-plus`, `yi-square-minus`, `yi-angles-down`, `yi-angles-up`,
  `yi-arrow-up`, `yi-arrow-down`, `yi-circle-up` (FontAwesome Free 7.3.1).
- No new consumer keys: the controls keep their names.

## 7.23.146

- **treedb graph: a layout stepper beside the layout select.** Two buttons,
  ▲ and ▼, step to the layout before or after the current one without
  opening the list, in the order the engine offers them. Layouts are picked
  by trying them one after another, and a list closes on every pick. The
  button at each end of the list is disabled, like the fold stepper. Each
  press is `EV_STEP_LAYOUT {step}`, which sends `EV_SET_LAYOUT` with the
  neighbour, so it is in the `machine` trace. The stepper reads the layout
  the engine is USING, including one `auto_layout` picked.
- New consumer keys: `previous layout`, `next layout`.

## 7.23.145

- **treedb graph: changing the layout left a blank view and a stale
  minimap.** A new layout moves every node, but `C_G6_NODES_TREE` kept the
  camera on the old coordinates, so the view showed empty grid where the
  previous arrangement was. And G6 moves the nodes of a layout with a SILENT
  draw, which emits none of the events the minimap repaints on, so it went on
  drawing the arrangement before. `EV_SET_LAYOUT` now goes through the fold
  reconcile: the node the reader was looking at stays on the same pixel (the
  zoom is kept), and the view is fitted only if nothing is left in it. The
  minimap is repainted after every layout.

## 7.23.144

- **JSON viewer: two panes, compare, and what was pasted is kept.**
  `C_YUI_JSON_PAD` gains a second pane on demand (*second json*, a toggle in
  the pad's toolbar) and *compare*, which puts the differences of the two
  documents in place of the viewers: one row per id of the flat form,
  added / removed / changed, sorted by id, following every paste or view. Both
  texts and the layout are kept in `localStorage` under the new `storage_key`
  attribute (default `yui_json_pad`, empty keeps nothing), so the pad opens as
  it was left; a text the browser refuses to store is said in the toolbar. The
  FSM states are now the layout -- `ST_SINGLE`, `ST_DUAL`, `ST_DIFF` -- and
  every pane event carries its `pane` (`"a"` / `"b"`).
- `json_diff_rows(doc_a, doc_b)` in `json_view_helpers.js`: the differences of
  two documents on `json2flat` / `flat_diff` (gobj-js), natural order so `[2]`
  comes before `[10]`.
- Icons `yi-columns` and `yi-right-left`.
- New consumer keys: `first json`, `second json`, `compare`, `added`,
  `removed`, `changed`, `path`, `no differences`, `compare needs two json`,
  `cannot compare`, `json not kept`.

## 7.23.143

- **JSON viewer: `setup_json_pad()` + `C_YUI_JSON_PAD`.** A blank pad in a
  floating window to paste JSON from outside the app and read it with the
  library's viewer (tree, text, graph): a paste anywhere replaces the document
  and shows it, view (or Ctrl+Enter) reads the text area, clear empties it, and
  text that is not JSON says why under the text area. Self-registering, and a
  toggle like the frontend view. Every SPA wires it as an account-menu entry,
  `EV_OPEN_JSON_VIEWER`. New consumer keys: `json viewer`, `paste json here`,
  `invalid json`, `collapsed in the source`.
- **A treedb topic table opens sorted by `id`** (the pkey), ascending and
  natural (`alphanum`): normalized records are read by their key. Not when the
  app sets its own `initialSort`, and not with `with_remote_paging`, where a
  sort in the browser would reorder one page only.

## 7.23.142

- **treedb graph: only a HIERARCHICAL topic can be the main one** -- a topic
  hooked to itself (its records hang from records of the same topic). The
  trunk was
  "the topic whose hooks reach the most others", which drew the agent's treedb
  from `yunos` instead of `realms`. Now: the reader's pick, if it is
  hierarchical; else the topic the schema MARKS (`main_topic: true`, sent in
  the desc from SDK 7.19); else the hierarchical topic that reaches the most
  others. No hierarchical topic = no trunk, every topic a tree of its own. A
  saved pick the rule refuses is ignored. The legend offers the star only on
  hierarchical topics, and only when there are two or more.
- **The graph opens on the first level**: `expand_depth` defaults to `1`
  (engine and view). A level the reader stepped to is still persisted and
  wins.
- `C_G6_NODES_TREE`: the card tier `hierarchical` is renamed **`entity`**
  (hooks AND fkeys: it sizes a card and nothing else), so the word is free for
  a topic hooked to itself. `EV_LEGEND_STATE` topics carry `hierarchical`.
  `treedb_fold_model`: `fold_is_hierarchical()`.
- Schema editor: the `main_topic` mark is a checkbox of the topic form and a
  gold star in its row; it is imported and exported with the rest of the
  topic, and the check refuses two marks in one treedb or a mark on a topic
  not hooked to itself. New keys (the editor's consumer, gui_agent): `more
  than one main topic`, `main topic not hooked to itself`. The `main topic`
  text now says *main hierarchical topic*.

## 7.23.141

- **treedb graph: the fold pair is a STEPPER over the main tree.** `expand
  all` opened every hook of the treedb at once -- the pile, on purpose -- and
  `collapse all` threw away everything the reader had opened. Now `▾` opens
  ONE more level under the main topic's roots, through every topic that is
  not hidden, and `▸` folds the deepest one, the way the frontend view opens a
  level per press. Between them a readout says what they act on: the main
  topic's swatch and name and `level N/M` -- the word too, since the legend
  chip under it says `departments 2/3` for records on screen; each button is
  disabled at its end. A level is a floor, not a picture: stepping keeps the pages and pills
  the reader opened above it. A topic not tied to the main one is its own tree
  and is left to its pills.
- **The level persists, per treedb**: `fold_level` (`SDF_PERSIST` on
  `C_YUI_TREEDB_GRAPH`, `0` = never stepped = `expand_depth`) is handed to the
  engine on creation, so a reload or a refresh opens at the level it was left.
- `C_G6_NODES_TREE`: new input `EV_SET_FOLD_LEVEL {level}` and attr
  `fold_level`; `EV_LEGEND_STATE` carries `fold: {topic, level, levels}`;
  **`EV_EXPAND_ALL` / `EV_COLLAPSE_ALL` are gone** from the engine (its only
  host was `C_YUI_TREEDB_GRAPH`). The JSON graph and the frontend view keep
  their pair. `treedb_fold_model.js`: the model counts `level_of` / `levels`,
  plus `fold_level_clamp`, `fold_open_levels`, `fold_close_levels`,
  `fold_expand_to_level`.
- New consumer i18n keys: `expand one level`, `collapse one level`, `fold
  level`, `level`.

## 7.23.140

- **treedb topics: the `graph` button returns to the graph AS IT WAS LEFT,
  focus included.** A treedb graph's focus lives in its url
  (`<graph>/<topic>`), so a button that opened the bare route took the focus
  away every time it was used. It is a button now, not a fixed link: its
  action (`EV_OPEN_GRAPH`, internal) asks the shell where the reader last was
  under the graph's route and navigates there.
- **shell: `yui_shell_last_route_under(shell, route)`** -- the most recent
  visited route that is `route` or lies below it, else `route`. A bounded
  memory of the routes the shell landed on (64), for the page: a mirror of
  the url like the section memory, never stored and never applied on its own
  -- a control that wants to go back to a view as it was left asks, and
  navigates itself.
- **node: a child spec can declare `remember_position`.** The attr existed
  (a nav item points at where the operator left that child, for a node whose
  children are workspaces: a treedb and its open topic, its focused graph),
  but the spec never passed it on, so a config could not turn it on.

## 7.23.139

- **treedb topics: the card has no graph icon any more, and says more about
  its topic.** The icon's route was `<graph>/<topic>`, and that segment is a
  FOCUS: every way into the graph from a card arrived with that topic
  highlighted, over whatever the reader had left there. The graph is the
  toolbar's `graph` button (7.23.138, in the landing and with a topic open
  alike), which lands with no focus and leaves the graph's own choices --
  layout, operation mode, node view -- as they were. The room goes to what
  the card can say from its desc, with no request: the topic's version and
  its number of columns, the topics it hangs FROM (its fkeys, `↑ parents`)
  and the ones that hang from it (its hooks, `↓ children`). Keys `version`,
  `columns`, `parents`, `children` -- all already in every consumer.

## 7.23.138

- **treedb topics: a `graph` button, left of `raw json`, opens the whole
  treedb as a graph with NO topic focused.** A card's graph icon lands on
  `<graph route>/<topic>`, and that segment is a focus: going through a card
  was the only way in, and it always arrived with that topic highlighted. The
  button's route is the card's `card_action_routes.graph` template without its
  `/{topic}`, so every host that gives the cards a graph route gets it with no
  change; a host with none gets no button. A real hash link, like the card's
  icons. The toolbar now holds up to three buttons, labels kept on mobile (the
  source url gives way). It uses the `graph` key the card's icon already used
  -- which app B and the demo did not have, so that icon's tooltip said
  `graph` there.

## 7.23.137

- **treedb graph: the toolbar is arranged by what a control is about.** Left,
  how the graph is built (layout, operation mode); center, how it is SHOWN
  (the fold pair, the node views); right, what it is asked (find, then
  `refresh` and `raw json`, which used to sit on the left).
- **fix: the graph could open BLANK**, the whole tree in the minimap and
  nothing in the viewport. A camera was saved by `fold_keep_node()` -- the
  first root of the tree, wherever it was -- so a reader who had panned away
  saved a node OFF screen at a pixel off screen, and a reload whose layout had
  moved by a hair put that node back there and nothing else in view. Three
  changes: the camera is saved by the node nearest the middle of the viewport
  (or the anchor, when one is set); a saved camera whose pixel is off screen
  is not restored (the opening fit instead); and after ANY placement -- a
  restore, a refresh or a global fold holding a node still, a saved
  arrangement opened with no camera -- a viewport with no node in it is
  fitted. A view with nothing in it is not a place anybody chose to be.

## 7.23.136

- **treedb graph and schema view: a topic keeps its colour.** The palette was
  handed out in the order the backend lists the topics, which is not the same
  from one load to the next, so two topics could swap colours between loads.
  It goes by ALPHABETICAL order of the topic names now, in the graph
  (`ac_descs`) and in the schema diagram alike, so the legend -- alphabetical
  since 7.23.135 -- reads as the palette in order. Every topic whose colour
  nobody chose may change colour ONCE with this release; a colour chosen in
  the node properties is saved and is not touched.

## 7.23.135

- **treedb graph: the legend's chips keep their place.** The main topic used
  to lead the strip, so starring a topic moved every chip -- the one just
  pressed jumped out from under the pointer -- and the rest came in the
  backend's order, which is not the same from one load to the next. The
  strip is ALPHABETICAL now, always, and the main topic takes no seat of its
  own: its gold star and bold name already tell it apart.

## 7.23.134

- **treedb graph: every saved look has a way back, in the context menu.** The
  node, the port and the edge menus each offer the same three resets --
  this one, its kind (`reset topic nodes`, `reset topic ports`,
  `reset same type edges`, the scopes of their properties popovers) and
  `reset all ...` -- and a reset FORGETS the saved value, the element's own
  and the defaults of its scope, so the library's default comes back. A figure
  saved as a square before the circle became the default goes back to the
  circle this way. The node reset is offered in every view (it was hidden on a
  pill and a figure) and forgets the size, the colours, the line width and the
  figure; the ports have their own reset, and no reset moves a node.
- **It replaces `reset sizes` / `reset topic sizes`**, whose sizes are now
  split between the node reset and the port reset. Their keys are no longer
  used by the library.
- **fix: a Save froze the default style of every edge between two topics.**
  `update_edge_geometry` saved any line width but 2, and the library's width
  for such an edge is 1.6: every Save wrote each one down with its width and
  its theme's colour, so after a reload a theme toggle no longer re-themed it
  and a topic default never reached it. An edge is saved now only where it
  differs from what it INHERITS (its hook's default, the topic's, the
  library's), computed by one function that the creation, the Save and the
  reset share. `reset all edges` clears what the old Save froze.
- New consumer i18n keys: `reset node`, `reset topic nodes`,
  `reset all nodes`, `reset edge`, `reset same type edges`, `reset all edges`.

## 7.23.133

- **treedb graph: the `shape` view wears the outline of the other two.** A
  figure was drawn with a line width of 2 (and never less than 2, even when a
  line width of 1 was chosen), while the card and the pill wear 1: it is the
  same record at three sizes. It wears 1 now, or the width somebody chose.
- **treedb graph: a figure is a CIRCLE by default**, not a square. A figure
  chosen in the node properties still wins -- and the popover now saves the
  figure only when it was CHANGED, so applying a colour no longer freezes
  today's default figure on the node.
- **treedb graph: the browser's menu never opens over the graph.** The
  context-menu plugin cancels the event @antv/g synthesises from `pointerdown`,
  not the DOM's `contextmenu`, so a right click opened both menus -- and where
  ours had nothing (an edge, the canvas) the browser's alone. The container
  cancels the DOM event now; a popover's form field keeps it, for paste.
- **treedb graph: an edge has a menu** in edition mode -- `edge properties` and
  `unlink`, the two floating icons of a selected edge, reachable by a right
  click and by a long press. Out of edition an edge offers no menu, and a port
  gets its node's menu instead of an empty one.
- **treedb graph: the way back from the port properties.** The port menu gains
  `reset port` (this port's own shape and radius), `reset topic ports` and
  `reset all ports` (with the topic's port defaults) -- the port twins of
  `reset sizes`. New consumer i18n keys: `reset port`, `reset topic ports`,
  `reset all ports`.

## 7.23.132

- **doc: the rule is written down.** `title` + `aria-label` on EVERY control,
  both translatable, no exceptions -- a floor, not a preference. README
  ("Conventions"), with what does NOT count as a name (a sibling `<label>`, a
  `<label for>` over a control that has no `id`, a placeholder, a visible text
  that hides on mobile or says the STATE), the two things named after the
  render instead (a widget's own DOM, an `<option>`), and the only check that
  settles it: dump the deployed DOM and switch language.

## 7.23.131

- **fix: the frontend view's layout `<option>`s were the last English text in
  that window.** Its eight labels were written into the `LAYOUTS` table and
  put straight on the node, so a language change renamed the select
  (*"disposición"*) and left its options reading *"Vertical compact"*,
  *"Lanes vertical"*, *"Dagre (top → bottom)"*. An `<option>` is text like any
  other: it carries `data-i18n` now, with `value` kept explicit -- a
  translated option with no value tells the FSM to enter a layout called
  *"Vertical compacta"*.
- **The keys are SHARED with the JSON graph's own picker** (`vertical tree`,
  `dagre top-down`, `dagre left-right`): the two graphs sit side by side in
  the same console, so the same layout is called the same thing in both. It
  is the toolbar-vocabulary rule of `7.23.x`, applied to a select. Three new
  keys for the layouts that have no counterpart there (`vertical tree
  compact`, `horizontal tree`, `horizontal tree compact`, `lanes vertical`,
  `lanes horizontal`).

## 7.23.130

- **doc: the Developer window's 46 keys are a BLIND SPOT for a consumer's
  guard, and the list is written down now.** `TRACE_DEFS`, the `grp` /
  `mk_view` / `mk_expand` / `mk_dir` / `mk_out` helpers and the `OUT_TITLES`
  lookup all pass their key as a VARIABLE, so a scan of `t("…")` sees none
  of them and reports OK with the whole window in English -- which is
  exactly how it shipped in `gui_agent` and `gui_treedb`, 22 of 32 elements
  untranslated on a deployed page. The library's own markup was already
  right; what was missing was the vocabulary in two consumers. The full set
  sits above `TRACE_DEFS` so a new consumer can copy it, and the way to
  confirm it stays the dump -- which is also what showed the first copy of
  that list was itself incomplete, because collecting it by hand misses the
  helpers you forgot you wrote.

## 7.23.129

- **fix: sixteen literal `aria-label`s in the library's own widgets** -- the
  pager's back and discard, a window's minimize/maximize/close, the dock's
  close, the breadcrumb nav, the wizard's back and next, the file field's
  choose/remove, the toast's ✕, the modal's back and ✕, the confirm's ✕.
  **Every one of them is ICON-ONLY**, so the `aria-label` IS the name, and
  every one of them was frozen English in all six consumers. Read on the
  demo, where the wizard's back button said *"Atrás"* and announced itself
  as *"back"*. They go through `t()` and carry `data-i18n-aria-label` now.
- **fix: a placeholder was the only name of three search boxes** (the JSON
  viewer's, the gclass viewer's, the form's coordinates box) -- a
  placeholder vanishes the moment something is typed and a reader is not
  obliged to announce it. They gain an `aria-label`, and the placeholder its
  own key: the coordinates one was composed (`t('coordinates') + '...'`), so
  no key could reach it and it froze in the language it was built in.
- New consumer keys: `breadcrumbs`, `minimize`, `maximize`, `coordinates...`.

## 7.23.128

- **fix: Tom Select's box had no name.** It HIDES the `<select>` it is given
  (`ts-hidden-accessible`) and draws its own text box in front of it, so
  naming the original named the element nobody can reach and the box the
  reader lands on was anonymous -- measured on the demo, where the `skills`
  field showed a named `<select>` next to an unnamed `<input>`.
  `name_form_control()` names both, from the same key.
- **fix: the topic table's row icons -- edit and delete -- had no name at
  all.** They are ICON-ONLY and written as an HTML STRING inside a Tabulator
  formatter, which is the one place a sweep of `createElement2` specs cannot
  look. `t()` alone is enough there and needs no `data-i18n-aria-label`: a
  language change re-runs `setColumns()`, which re-runs the formatter.

## 7.23.127

- **The header is rebuilt more often than it is built, so the naming hangs
  off `columnsLoaded`.** Tabulator draws two things in its header with no
  name of their own -- the per-column filter box and the select-all checkbox
  -- and EVERY rebuild of the columns draws them again, blank. A language
  change runs `setColumns()`, the column chooser runs it, and each time the
  names put on at `tableBuilt` went away with the old header. One event
  covers the build and every rebuild; `renderComplete` stays for the BODY
  boxes, which a sort or a page redraws on their own.

## 7.23.126

- **fix: `yui_tabulator_relocalize()` named the boxes BEFORE `setLocale()`,
  which throws the name away.** Neither the header filters (`7.23.119`) nor
  the row-selection boxes (`7.23.123`) have a name of their own, and the
  re-render `setLocale()` triggers REBUILDS the header -- so both names were
  written onto a header about to be discarded, and came back in Tabulator's
  English. The dump says it plainly: clean on first paint, *"Select Row"*
  again after one language change, which is the only reason the header-filter
  half looked right when it shipped. Both renames now run AFTER `setLocale`.

## 7.23.125

- **fix: an EMPTY table renders no body, so `renderComplete` never fires** --
  and the row-select rename hung off that event alone, so the one box such a
  table DOES draw, the header's, kept Tabulator's English name. Eight tables
  were on screen in the deployed schemas window with six boxes between them
  and not a single row. It is named at `tableBuilt` as well now; the
  `renderComplete` half stays, because the BODY boxes are redrawn on every
  sort and page.

## 7.23.124

- **fix: the rename of `7.23.123` was a silent no-op.** It reached the table's
  node with `table.getElement()` and returned quietly when that was not a
  function -- and on a Tabulator INSTANCE it never is: only its Column and Row
  COMPONENTS carry `getElement()`, the table itself carries `.element`. So the
  guard was true on every real table and the boxes went on saying *"Select
  Row"*, which is what a second dump of the deployed page showed. It reads
  `.element` now, and says so in the log when there is no node at all instead
  of returning in silence.

## 7.23.123

- **fix: Tabulator's row-selection checkbox announced itself as *"Select
  Row"*, in English, in every language.** Its `rowSelection` formatter
  hard-codes `aria-label="Select Row"` on the box it draws -- no locale key,
  no option, nothing to configure -- so it is renamed after the render, the
  same shape as the header filters of `7.23.119`. It hangs off
  `renderComplete` and not `tableBuilt` on purpose: a fresh box is drawn on
  EVERY render, so a name put on once is gone with the next sort or page. It
  matches Tabulator's own literal and only that, so a box a view named itself
  is left alone. New consumer key `select row`; also re-applied by
  `yui_tabulator_relocalize()`.

## 7.23.122

- **fix: `yui_toolbar()`'s scroll arrows shipped their raw i18n KEY.** They
  carried `data-i18n-title` / `-aria-label` and left the English key as the
  value, waiting for the host to repaint them — but a view's toolbar is
  REBUILT on every action it carries (a mode, a chip, a filter), and a host
  that translates its tree once at mount never sees the new arrows. Read back
  on a deployed Spanish map, whose strip of family chips offered *"scroll
  left"*. They now go through `t()` where they are built, and keep their keys
  so a language change still reaches them.

## 7.23.121

- **deps: the gobj-js floor rises to `^7.16.6`**, where `refresh_language()`
  finally translates the element it is GIVEN and not only its descendants.
  This library depends on that: the toolbar's dropdown panel is built lazily
  and translated as a unit (`yui_shell_translate(gobj, $panel)`), so its own
  `role="menu" aria-label` stayed in the source language for the life of the
  panel — read back on a deployed shell, where the language menu announced
  itself as *"select language"* right beside a trigger reading *"Elegir
  idioma"*. No API moved here; the fix is entirely in the runtime.

## 7.23.119 – 7.23.120

- **Tabulator's header-filter boxes have a name now.** Tabulator draws one
  text input per filterable column and gives it nothing — no label, no
  `aria-label`, no placeholder: on screen the column title above says what
  it filters, and to anything that is not an eye it is a row of anonymous
  text boxes. `yui_tabulator_name_filters(table, t)` composes the name
  from the column's own title, so it costs ONE consumer key with an
  interpolation (`filter by column` → `Filtrar por {{column}}`) instead
  of one per column — and NOT the existing `filter column`, which two apps
  already use as the box's PLACEHOLDER and which carries no
  interpolation, so reusing it named all five boxes the same.
- It runs from `yui_tabulator_relocalize()` as well, so a language change
  renames them. Four views in the ecosystem use header filters and call it
  at `tableBuilt`: the treedb topic table here, the tranger view, and
  app B's alarms and map.

## 7.23.118

- **The graph's refresh button had no name on a phone**: icon plus a
  label that is `is-hidden-mobile`, and nothing else — the same shape as
  the commands console's Execute. It carries `title` and `aria-label`
  now.
- **And the toolbar's own scroll arrows were speaking English in every
  app.** `yui_toolbar.js` asks for `scroll left` / `scroll right` and NO
  consumer defined them, so i18next answered with the key itself — which
  is why they read as English beside a Spanish toolbar. The keys are the
  library's ask; the apps carry them now. Worth knowing: a key asked for
  by a module the app does not import DIRECTLY can slip past
  `validate-locales`, which is how two keys stayed missing in five apps.

## 7.23.117

- **The treedb graph's two selects had no name.** Their rótulo is a
  `<span>` beside them — which names a control for the eye and for
  nothing else — and it carries `is-hidden-mobile`, so on a phone even
  the eye loses it and the control says only its current value. They take
  `title` and `aria-label` from the same keys now (`layout`, `operation
  mode`).
- The other three graphs already did this: the FSM graph, the gobj tree
  and the JSON graph name their layout select. The treedb one was the
  odd one out — the same shape as the wheel it was ahead on and the
  camera it was behind on.

## 7.23.116

- **`C_YUI_FORM`'s fields had no name, and the source said they did.**
  Every label is written `<label for={name}>` — and `for` matches an
  **id**, which no control of this form sets: they carry `name`. So the
  association reads right and does not exist in the document, and every
  field of every form built by the library (the treedb record editor,
  app A's, app B's) was unlabelled for anything that is not an
  eye. This is the same defect as the schema editor's sibling label,
  wearing the disguise of a correct one.
- The name goes on the control as `aria-label`, from the label's own key,
  in the ONE place a field is finished. Not an `id`: two forms can be
  open at once — a record in a window and another in a modal — and
  duplicate ids would break the association for both.

## 7.23.115

- **The naming DESCENDS into the wrapper.** `select_input()` hands back
  Bulma's `<div class="select"><select>`, so 7.23.114 named the div —
  which names nothing — and every select of the two forms stayed
  anonymous while the inputs beside them were fixed. Measured on a
  deployed schema: `SELECT[type]` with no `aria-label` next to
  `INPUT[header]` with one.
- The hook's two controls are named where they are built (`hook topic`,
  `hook column`): one field holding two controls cannot name them both
  `hook`. New consumer keys, those two.
- The flags are NOT a defect and it is worth writing down: each checkbox
  sits inside its own `<label>`, and a wrapping label IS the accessible
  name.

## 7.23.114

- **Every field of the schema editor's forms has a NAME now.** `field()`
  draws Bulma's shape — a `<label>` as a SIBLING of the control, with no
  `for` and no wrapping — so the label named the box for the eye and for
  nothing else: a screen reader announced every input of the column and
  topic forms as unlabelled. The name is put on the control itself, from
  the label's own key, so the two cannot drift and a language change
  reaches both.
- Done in `field()` and not field by field: it already receives the key,
  and one place is also one place to be right. Composite controls (the
  hook's two selects) are left alone — a name on their wrapper would
  say nothing.

## 7.23.113

- **The Developer window speaks the app's language.** `yui_dev.js` had no
  i18n at all: its ~30 strings — the trace chips, the view and output
  selectors, the direction filters, the search placeholder, the copy and
  clear buttons, the muted row and the window's own title — were English
  literals. A debugging tool is still a tool somebody reads.
- Two details make it re-translate rather than translate once:
  - `TRACE_DEFS` carries the i18n KEY where it carried the label, because
    `refresh_dev_chrome()` repaints those chips from `data-label` on every
    toggle — a label translated at build time came back in English at the
    first click;
  - the two COMPOSED titles are gone. `'Show ' + label + ' in the Expanded
    view'` and `'Mute ' + sig` are strings that are no i18n key, so they
    could never re-translate; the button's own label and the row beside it
    already say which section and which message.
  - the `⊘ Periodic` chip is a glyph span plus a labelled span:
    `refresh_language()` replaces the FIRST text node of the element that
    carries `data-i18n`, which would have eaten the glyph with the word.
- The window's `title` is now the key `developer` — `C_YUI_WINDOW`
  documents that attr as an i18n KEY, and `"Developer"` only looked right
  because i18next answers an unknown key with the key itself.
- Verified in the demo, opening the window and switching language:
  Traces/Output/View → Trazas/Salida/Vista, the chips
  Automata/Creation/Start-Stop → Autómata/Creación/Arranque-Parada, the
  placeholder and the title with them.

## 7.23.112

- **A sweep of every tooltip the library draws**, looking for the two
  defects that make one: a `title` written as a literal (never
  translated) and a `title: t(...)` with no `data-i18n-title` (translated
  once, frozen for the life of the view). Four real ones out of 51 hits:
  - the FORM's toolbar — `save`, `undo`, `clear`, `copy`, `paste` — where
    the visible label carried its i18n key and the `title`/`aria-label`
    beside it were raw English. What a pointer reads and what a screen
    reader announces were the untranslated half.
  - the tab CLOSE of `C_YUI_NAV`, same shape.
  - the map's own three controls (`lib_maplibre.js`), which carried
    `t('maplibre.…')` once and never again — and, where a consumer had
    not defined the keys, showed `maplibre.drag_mark` as the tooltip.
  - the treedb table's operations column, titled `'Op'` in English: it
    takes a `titleFormatter` now, like every other column of that table,
    because a language change re-runs `setColumns()` over the SAME
    definitions and a title decided when they were built is frozen there.
- The rest of the hits are not defects and are worth writing down: a
  `title:` handed to `yui_shell_show_modal`/`C_YUI_WINDOW` is an i18n KEY
  those helpers translate themselves, and the G6 plugin toolbar rebuilds
  whole on a language change, so its `t()` calls need no attribute.
- New consumer keys: `operations`, `slide bar to choose option` (and
  `maplibre.drag_mark` / `maplibre.center_map` / `maplibre.user_location`
  for a host that mounts `C_YUI_MAP`).

## 7.23.111

- **maplibre's own chrome speaks the app's language**: the zoom tooltips,
  the geolocate button, the attribution toggle, a popup's close and the
  notice that teaches the Ctrl + wheel gesture were all coming out in
  maplibre's English inside a Spanish app. `yui_maplibre_locale(t)` is the
  `locale` for the map's first paint, and `yui_maplibre_relocalize(map, t)`
  is the other half — maplibre reads its strings ONCE, when each control
  builds its DOM, so a `locale` alone cannot answer a language change. It
  writes the strings into the DOM already drawn and updates the map's own
  table, so a control or a popup built later is right too.
- `C_YUI_MAP` gained `mt_start`/`mt_stop` and an `EV_LANGUAGE_CHANGED`
  action for it — it had no i18n at all before.
- **And the notice stays up long enough to READ.** maplibre shows it for
  100ms and lets it fade for a second more; nothing here has transitions,
  so the fade was cut and what was left was a 100ms blink — worse than no
  notice, since the reader sees something black and never learns what is
  being asked. It is held by the clock for 2s: on and off at once, still
  in between. The recipe is app B's (its map base module), which had
  solved it in the app; it belongs here.
- New consumer keys: `drag to rotate the map, click to reset north`,
  `find my location`, `location not available`, `toggle attribution`,
  `map feedback`, `enter fullscreen`, `exit fullscreen`, `close popup`,
  `map marker`, `use ctrl + scroll to zoom the map`, `use cmd + scroll to
  zoom the map`, `use two fingers to move the map` (plus `map`, `zoom in`,
  `zoom out`, which most consumers already have). The scale units and the
  MapLibre logo are left alone: symbols and a brand.

## 7.23.110

- **The map speaks the same gesture as the graphs**: the wheel does not
  zoom, Ctrl + wheel does. maplibre calls it `cooperativeGestures`, and
  it never blocks a wheel carrying `ctrlKey`, so a trackpad PINCH keeps
  zooming everywhere (a Mac gets Cmd as well, its own convention). Its
  own notice — *"Use Ctrl + scroll to zoom the map"* — teaches the
  gesture, which a graph has to do without.
- Set where the map is BUILT and not in the attr's default value, which
  is the part worth remembering: **a JSON attr is replaced WHOLESALE by a
  host that passes its own**, so a default is a suggestion. The demo
  passes `map_settings` and never saw the first version of this change.
  This is the house gesture, not a suggestion.
- Measured in the demo: a plain wheel leaves the map untouched (with the
  notice up), Ctrl + wheel moves it. The signature had to be taken after
  the notice fades — it is drawn OVER the map, so a measurement taken
  while it is up reports the notice as if it were the map.

## 7.23.109

- **The wheel SCROLLS and Ctrl + wheel zooms in every graph of the
  library**, not only in the treedb one. `C_YUI_JSON_GRAPH` and
  `C_YUI_GOBJ_TREE_JS` kept a bare `zoom-canvas` and no `scroll-canvas`
  at all, so the same gesture meant two different things in two graphs a
  reader has open side by side — and the JSON viewer is reached from
  inside the other two, which makes the disagreement a matter of seconds.
- The pair moves to `yui_graph_camera.js`
  (`yui_graph_camera_behaviors()`), where the rest of the camera
  vocabulary already lives, with the two traps written next to it: the
  scroll's `enable` and the zoom's `trigger` must name the SAME key (a G6
  `trigger` is a CHORD, so `["Control","Meta"]` means both at once), and
  the zoom carries `animation: false` — the house rule, and what makes an
  anchor measurable, since `aftertransform` fires while G6's easing is
  still running.
- The treedb graph gains the `animation: false` it did not have, which is
  the same rule it was already applying everywhere else.
- Measured in the demo, all three: a plain wheel leaves the zoom
  untouched and moves the drawing; Ctrl + wheel takes it 100% → 150%
  (130% → 195% in the treedb one).

## 7.23.108

- **`yui_shell_show_modal({dialog: true, wide: true})`**: a dialog that
  holds a DOCUMENT — a json viewer, a record, a log — instead of a
  question with two buttons. It lifts the desktop cap from 640px to
  1000px and nothing else: on mobile a dialog is already a full-screen
  sheet and that media query still wins. At 640px a viewer wraps every
  long value and pushes its own view switch behind the toolbar's scroll
  arrow.

## 7.23.107

- **The figure of `shape` mode wears the card's paint**, which is both a
  consistency fix and the reason the graph looked out of focus. A card, a
  pill and a figure are one record drawn at three sizes and cannot speak
  two colour languages: the card is a TINT of the topic colour with the
  vivid colour around it (`color-mix` 25% / 85% in dark, 10% / raw in
  light), and the figure was the raw colour filled, ringed by
  `getStrokeColor()` — the same colour darkened 20%.
- Measured on a deployed graph, that ring is **1.58:1 against its own
  fill**: not a border, a ramp. Twenty-five of them in a fan is what reads
  as a blurred picture. The same figure now measures **4.67:1** fill to
  rim, and 12.08:1 rim to canvas, at `lineWidth: 2` — verified in the
  rendered pixels, where the rim is a 2px band with one antialiased pixel
  either side instead of a three-step ramp.
- The mix is computed with `mix_colors()`, which was already in the file
  and for exactly this reason: the card is html and can write
  `color-mix()`, a canvas shape cannot. A paint somebody CHOSE (a node's
  or a topic's own, in `__graphs__`) is passed through untouched — it is
  not ours to reinterpret.

## 7.23.106

- **The host was dropping the `node` from the camera it persisted.**
  `ac_camera_changed` rebuilt the payload as `{zoom, x, y}` — written when
  that WAS the shape — so 7.23.105 read back a camera with no node and
  refused it, and the graph opened fitted. The engine had it right and the
  view threw a field away between the event and the store.

## 7.23.105

- **The reload restored the zoom and not the position**, and the cause is
  the trap this library already had written down: `translateTo()` does not
  take viewport pixels. An absolute translate leaves the camera at
  `canvasCentre - T/zoom`, so `getPosition()` and `translateTo()` are each
  other's inverse only at zoom 1 — and 7.23.104 saved one and replayed it
  with the other.
- A camera is a **node at a viewport pixel** now, plus the zoom, restored
  with `yui_graph_place_at()` — the same thing the folds keep across a
  rebuild, and the helper that exists precisely because this arithmetic is
  not guessable. One idea, used twice.
- A saved node this load does not have leaves the graph to its opening fit,
  and that is checked BEFORE the zoom is touched: a zoom with no framing to
  go with it is worse than a fit. A camera saved by 7.23.104 has no node and
  is ignored the same way.

## 7.23.104

- **The camera belongs to the reader.** Once a zoom is chosen, nothing but a
  camera command changes it: not a **refresh**, not a change of **node
  mode**, not a new **main topic**. Those three asked for a full refit, and
  a refit throws away the one thing the reader had decided — a rebuild of
  the CONTENT is not a reason to move the reader.
- Across a rebuild the viewport is held by a NODE, with the pair the folds
  already used (`yui_graph_viewport_of` / `yui_graph_place_at`): it keeps the
  zoom because it only translates, and it survives a relayout that moves
  everything, which restoring raw coordinates would not.
- **And it survives a reload.** `C_G6_NODES_TREE` takes a `camera` attr —
  the viewport to restore on its FIRST draw, empty meaning *open fitted* —
  and publishes `EV_CAMERA_CHANGED {zoom, x, y}` when a move settles;
  `C_YUI_TREEDB_GRAPH` persists it (`SDF_PERSIST`, under the view's name,
  like `main_topic`), so a treedb opens where it was left. `{zoom, x, y}` is
  `getZoom()` + `getPosition()`, the documented pair of `zoomTo()` +
  `translateTo()`.
- The settle is a real time and uses the browser's `setTimeout` (700 ms): a
  wheel notch, a pinch and a drag each fire `aftertransform` many times, and
  what is worth saving is where the gesture ENDED. It publishes for a PAN as
  well as a zoom — a pan is the reader's just as much — and never for a move
  the library itself made.
- A host that persists nothing loses nothing: `EVF_NO_WARN_SUBS` on the
  event, empty default on the attr.

## 7.23.103

- **Two controls, two marks — and telling them apart is the point.** A
  TOGGLE is on or off and looks PRESSED: a neutral pill, no hue, because
  there is no *which one* to answer. A SELECTOR picks ONE of N, and the
  chosen segment is now FILLED with the link colour (`selected_state`,
  `set_selected_state()`, both in the toolbar module beside the pressed
  pair).
- The reason is what the eye does in a row of identical grey buttons: a
  HUE is found, a shade is compared. Measured against the button's own
  ground the fill is 5.14:1 in light and 3.53:1 in dark — less luminance
  than the pressed pill (9.44 / 8.46) and a different hue, which is what
  says *this one, of these*. (Bulma's own `.button.is-active`, for the
  record, is neither: 1.27:1 / 1.33:1, and it shares its declaration with
  `:active`.)
- Filled now: the treedb graph's three node views, the JSON viewer's
  three views, the gclass viewer's two switches, `C_YUI_PERIOD`'s
  granularities (its overflow trigger with them) and the picked calendar
  cell. Still pressed, because they are toggles: node labels, the
  legend's loose/focus buttons, the graph's anchor and selection mode.
  The raw `--bulma-link` and not `-on-scheme`, because this is a FILL and
  it pairs with `-invert`.

## 7.23.102

- **`C_YUI_PERIOD` speaks the same vocabulary**: the granularity in use is
  PRESSED, not filled with `--bulma-link`. It was the last place in the
  library where a STATE wore a colour, and colours name kinds of ACTION.
  The picked instant in the calendar goes the same way — one mark for
  "this is the current one", everywhere.
- **The overflow granularities keep `is-active`, and that is correct**:
  those are `dropdown-item` links in a menu, where `is-active` is Bulma's
  own mark for the current item. `pressed_state` is for a button. The
  trigger that stands in for them IS a button, so it looks pressed when
  the granularity in use is hidden behind it.
- ARIA follows the element rather than the look: `aria-pressed` on the
  strip's buttons, `aria-current` on the menu item, `aria-current="date"`
  on the picked calendar cell. The widget carried none of the three
  before.

## 7.23.101

- **One name for "this toggle is ON": `pressed_state`**, and it lives in
  `yui_toolbar.css` now instead of `lib_graph.css`. A pressed toggle is a
  TOOLBAR thing, and while its rule sat in the graph's stylesheet it only
  reached an app that mounted a graph — a stylesheet rides its JS import.
  That is why the class had grown three spellings across the code: this
  one, `is-active` with a fill of its own, and a copy of the rule under
  the name `is-pressed` in a consumer's `app.css`.
- `set_pressed_state()` moved with it, from `lib_graph.js` to
  `yui_toolbar.js`, written with `querySelectorAll` rather than
  `lib_graph.js`'s `addClasses` so importing it does not drag the graph
  stylesheet back in. **`lib_graph.js` re-exports it**, so every caller
  written against the old path keeps working.
- **The JSON viewer's view switch stops filling itself with
  `--bulma-link`.** It was right that Bulma's `.button.is-active` cannot
  say WHICH of three views you are looking at, and wrong about the
  answer: a colour of the palette names a kind of ACTION, and the
  current view is a STATE. Measured, Bulma's is-active is a 10-point
  lightness shift — 1.27:1 in light, 1.33:1 in dark, against 9.44:1 /
  8.46:1 for `pressed_state`, with a hover (5 points) landing halfway to
  it.
- **The gclass viewer's two switches were wearing `is-active` and
  nothing else** — no rule anywhere painted them, so its view mode and
  its machine view were marked at 1.3:1. Both on `pressed_state` now.

## 7.23.100

- **The star of the chosen main topic keeps its GOLD and is marked with a
  ring**, not with a pressed ground. 7.23.99 fixed the contrast by making
  the glyph inherit the pressed ink, which made it legible and took away
  the colour — and the gold IS what the star says: it is the mark of the
  main topic, in the strip and on the trunk of the tree. The ring is the
  library's own idiom for this, the same `box-shadow: inset` the focused
  chip wears (`LEGEND_FOCUSED_STYLE`), inset because a chip lives in a
  `has-addons` group and a shadow outside the box is clipped by its
  neighbours.
- So the strip now says the two things separately: gold ★ = this is the
  main topic (deduced or chosen), ring around it = a reader CHOSE it and
  pressing gives the choice back to the graph. `aria-pressed` is
  unchanged.

## 7.23.99

- **The main topic the reader CHOSE was the one star that could not be
  seen.** Its button in the legend carries `pressed_state`, which inverts
  the ground, while the glyph inside kept the gold fixed INLINE — and an
  inline colour beats the ink the pressed rule sets with the fill. The
  star then sat on the scheme's own text colour: **1.06:1** on the dark
  scheme, ~2:1 on the light one. It now takes `color: inherit`, like the
  crosshair and the `+N` beside it in the same chip.
- Only the CHOSEN main shows it, which is why it survived: the deduced
  main is a `span` mark with no pressed ground, so the same strip looks
  right wherever nobody has picked a main topic (`main_topic` is a
  per-treedb, per-user persistent preference).

## 7.23.98

- **Connected and disconnected are told apart by a SHAPE, not only by
  green vs red** — the one pair colour blindness does not read, and in
  greyscale two discs are the same disc. A device that is down carries an
  exclamation mark on it (`unclustered-alert`), and a cluster with something
  down carries it **inside its own count**: `4 !` instead of `4`. One glyph,
  legible without colour at any zoom, drawn with the font the style already
  loads — no image to fetch, so it works offline like the rest.
- The cluster's mark travels in the count's `text-field` and not as a second
  symbol layer on the same point, because that is a placement question and
  the badge lost it: two symbols on one feature, and only the count was
  drawn. A `concat` is just the label that cluster has.
- Both cases verified on screen: with one device down the cluster reads
  `4 !` in red, and with all four connected it reads `4` in green — the
  filter proved on the negative case too, which is the half that is usually
  taken on faith.

## 7.23.97

The charts and the maps, and the chart turned out not to be a contrast
question but a THEME one: `c_yui_uplot.js` had no idea a dark scheme existed
— not one reference to it in the file.

| what | before, light | before, dark | after |
|---|---|---|---|
| the axis labels (uPlot's `#000`) | 21 | **1.16** | the text colour, both schemes |
| the grid (uPlot's `rgba(0,0,0,.07)`) | 18.88 | **1.04** | 12–16% of the text colour |
| series `blue` | 8.59 | **2.11** | palette, ≥3.39 on both |
| series `orange` | **1.97** | 9.17 | palette, ≥3.39 on both |

- **uPlot is built for a white page**: its axis ink is `#000` and its grid
  `rgba(0,0,0,0.07)`, which on the dark scheme are 1.16:1 and 1.04 — an axis
  nobody can read under a grid that is not there. Both are given as
  FUNCTIONS now, so uPlot resolves them when it draws and the value can never
  be stale; what goes stale is the canvas, and `EV_THEME` (from
  `yui_watch_theme`, the same wiring the graphs use) redraws it.
- **The series were CSS colour names** — `red`, `green`, `blue`, `orange` —
  so whichever scheme you were in, one of the lines was a rumour. The palette
  is six colours that clear 3:1 on BOTH grounds (worst 3.39 on white, 3.71 on
  near-black), ordered so the first two are the pair that survives colour
  blindness: blue and orange, never red and green as the opening pair.
- **The palette's first colour was never used**: `ac_add_serie` indexed it
  with uPlot's series index, and `series[0]` is the X AXIS. The data series
  are counted from zero now — and the colours wrap instead of falling back to
  one fixed `Orange` (1.97:1 on a white page) for every series past the
  fourth.
- **A map label is not text on a page**: what is behind it is a tile, and a
  tile is any colour there is. `green` / `red` measured 4.48 and 3.48 on the
  beige of a street tile and mean nothing over water or an aerial layer. The
  colours are the stronger pair and, more to the point, they have a **halo**
  now — which is what carries a label over anything. The cluster count had no
  paint at all (maplibre's black on a red circle, 5.25, on a green one 4.09):
  white with a dark halo, the same ink whatever colour the cluster takes.

Still open, and NOT changed because it is a design decision and not a
measurement: connected / disconnected is told apart by green vs red alone, in
the map's circles as in its labels. Colour blindness does not read that pair;
a shape or an icon would.

## 7.23.96

Modals, toasts and windows, measured in the states you have to open — each
kind of confirm, each kind of notice, two windows and one of them minimised:

| overlay | dark | light |
|---|---|---|
| confirm: message / buttons | 8.43 / 4.79 | 9.45 / 4.79 |
| toast: info, warning / error | 10.69 / 7.69 | 10.69 / 7.69 |
| a window's title / its body | 14.62 / 8.43 | 12.13 / 9.45 |
| the dock chip of a MINIMISED window | 4.74 | **4.10** |

One failure: the minimised window's chip. `7.23.95` raised it from `0.65` to
`0.7` — and that number was measured against the PAGE, while the label
actually sits on the chip's own white: 4.10:1 there. `0.8` is 5.34 / 5.81,
and an active chip at 9.45 is still plainly the loud one.

Everything else passed. Three findings about the HARNESS rather than the
library, worth writing down because each one looked like a bug first:

- **A `goto` that only changes the hash does not reload**, so an overlay left
  open in one measurement was still open in the next — its backdrop swallowed
  the click, and the modal I was reading was the previous one. Playwright says
  so in its own log (*"CONFIRM_BACKDROP … intercepts pointer events"*).
- **`querySelector` with a comma list returns the first element in DOCUMENT
  order**, not the first match of the first selector: `.modal.is-active,
  .yui-modal` handed me a hidden modal while the active one was elsewhere.
- **A window from the previous theme was still floating** over the next pass,
  for the same hash-navigation reason. A fresh page per theme is the fix.

Which is the whole point of measuring: `yui_shell_show_error` was doing
exactly what it says, and three probes said otherwise.

## 7.23.95

The shell and its navigation, swept over the app bar, the side nav, the tabs,
the breadcrumbs, the section-index cards, the drawer, the site map and the
window dock — in both schemes, and with the states that only exist once
something is opened or clicked (41 elements with the drawer open).

Two things failed, and they are the same shape: **coloured ink on a tint of
its own hue**.

| what | before, dark | before, light | after |
|---|---|---|---|
| the site map's route, on the row you are ON | **4.42** | **3.95** | 6.59 / 5.89 |
| the dock's ACTIVE chip label | 7.73 | **4.49** | 11.81 / 11.00 |

- The site map marks the current row with a tint of `--bulma-link`, and the
  route on it was written in link blue: blue ink on blue paper. The NAME
  beside it was always the text colour (5.89 / 6.59) — the route joins it. The
  row is already marked by the tint and its outline; the blue said nothing
  there.
- Same for the dock's active chip: the BORDER says active, so the label takes
  the text colour.

And two dimmed states, which WCAG exempts (a disabled control has no contrast
minimum) and which are fixed anyway, because a nav entry you cannot reach is
one you still have to be able to READ: the disabled nav card and the
minimised dock chip go from `opacity: 0.5` / `0.65` (2.85:1 and 4.3:1 in
light) to `0.7` — 4.96, and still plainly quieter than a live card at 12.67.

Everything else in the shell passed: the badge (7.16), the breadcrumbs
(15.34 / 12.67), the drawer's items (7.41 / 8.42), the nav labels, the tabs.

## 7.23.94

The form and the tables, swept the same way — every visible piece of text of
the view against the background it is actually painted on:

| what | before, dark | before, light | after |
|---|---|---|---|
| a PLACEHOLDER | **2.47** | **1.79** | 7.96 / 4.95 |
| Tabulator's filter placeholder | **4.07** | **3.09** | 7.96 / 4.95 |
| the row count under a table | **3.29** | 4.83 | inherits the footer (~8) |
| a read-only field's value | **4.07** | **4.26** | full text colour |
| anything wearing `has-text-grey` | **3.86** | 4.69 | 11+ / 9+ |

- **A placeholder is TEXT**, and Bulma paints it with the text colour at 30%
  alpha: 2.47:1 on the dark scheme and 1.79 on the light one, for the thing
  that says what a box is FOR (`search`, `filter column…`, a form's hint). It
  is 70% now. The override goes where Bulma DECLARES the variable — inside
  its `.input, .textarea, .select` block — because a `:root` override never
  reaches it and a bare `input::placeholder` loses to Bulma's class selector.
- **Tabulator's inputs are bare `input`s**, so Bulma's colour never reached
  them at all: the light scheme left them at the browser's default and the
  dark one painted them `--bulma-text-weak`. One rule for every scheme now,
  the same 70%.
- **The row count was `#6b7280` written into the html**, one grey for both
  schemes: 3.29:1 on the dark footer. It inherits the footer's colour, which
  `tabulator.css` themes.
- **A read-only field's value was dimmed to say it is read-only** — but what
  says that is the background and the cursor, and a value you may read and
  not change is exactly a value you have to be able to read.
- **`has-text-grey` is gone from the library** (25 uses) **and from the demo**
  (12): Bulma's grey is one mid tone for both schemes, 3.86:1 on the dark one,
  and every use of it was text somebody has to read — an empty state, a
  timestamp, a topic id, the detail of a notice. `.yui-text-quiet` is the same
  intent (the text colour at 75%) and legible. An app that does not load the
  shell's stylesheet simply gets it at full strength, which is the right way
  to fail.

## 7.23.93

- **Seven options the engine had and no host could reach.**
  `C_YUI_TREEDB_GRAPH` is what creates `C_G6_NODES_TREE`, so an option it does
  not forward is an option that does not exist: `minimap_min_nodes`,
  `with_gridline`, `with_fullscreen`, `with_toolbar`, `toolbar_position`,
  `confirm_delete_node` and `confirm_unlink_edge` were fixed at the engine's
  defaults for every consumer. They are attrs of the view now, forwarded at
  creation, with the engine's own defaults — a host that says nothing gets
  exactly what it got before. Found while verifying the minimap of `7.23.92`:
  the demo could not show it, and there was no way to ask for it.
- The demo's treedb chapter asks for the minimap from five nodes on
  (`minimap_min_nodes: 5`), the same way it already asks for a page of one to
  show the `+N` chip: a chapter that cannot show a thing is a chapter that
  does not have it.

## 7.23.92

The minimap has no legend of its own; what is READ in it are its blocks, its
viewport rectangle and its frame, and three of those four were wrong:

| what | before, dark | before, light | after |
|---|---|---|---|
| a topic's block | 5.28 | **1.61** | 9.11 / 3.80 |
| the `+N` block | **1.94** | **1.34** | 3.35 / 3.19 |
| the panel's frame, over the canvas | **1.43** | **1.18** | 4.63 / 4.69 |
| the viewport rectangle | 3.51 | 5.16 | 5.65 / 6.33 |
| a cloned edge on the panel | 6.36 / 5.92 | 5.36 / 4.83 | unchanged |

- **A block is a topic colour on the panel's own paper**, which is the scheme
  background — so on the light scheme the palette's yellow was 1.61:1: a
  minimap whose content could not be told from the paper it is drawn on. The
  blocks take the same treatment the ports took in `7.23.91`, the topic's hue
  pushed 60% towards the surface.
- **The `+N` block is meant to be quieter** — a cut, not a card — and at
  1.34:1 it was not quiet, it was absent. Raising the alpha only ever reached
  1.86 on white, because the slate it was painted with is nearly white
  itself: the light scheme takes a DARK slate instead.
- **The frame separates a floating panel from the CANVAS behind it**, and
  every `--bulma-border-*` token is built for a line inside a surface: over
  the graph they measured 1.18–2.32. A mid grey does it on both schemes
  (4.6), and the box-shadow keeps helping where there is light for a shadow.
- The viewport rectangle follows the convention of `7.23.89` and takes
  `--bulma-link-on-scheme`.
- **The minimap is created once, and its blocks are painted from the theme**,
  so a theme change now rebuilds it. It was keeping the colours of the scheme
  it was born in.

## 7.23.91

The edges and the ports, measured as what they are — **graphical objects**,
which need 3:1 against what is next to them, not the 4.5 of text.

| object | before, dark | before, light | after |
|---|---|---|---|
| tree edge / cross edge | 6.36 / 5.92 | 5.36 / 4.83 | unchanged |
| the `+N` chip's dashed line | 5.92 | **2.56** | 4.83 (the same grey as a cross link) |
| the focus / find amber | 8.41 | **2.15** | 5.02 in light (`#b45309`) |
| a port's RIM, vs its own card | **1.76** | **2.43** | 4.49 / 3.64 |
| a port's rim, vs the canvas | 3.57 | **2.54** | 9.11 / 3.80 |

- **A port is a knob half on a card and half on the canvas, and the card is a
  tint of a topic colour** — so a port of that same topic sat on its own
  colour. Its rim was `getStrokeColor(color)` called with no theme, which is
  that helper's LIGHT branch always: a colour darkened by 20%, on a card of
  the same colour. The rim is the port's colour pushed 60% towards the
  surface now (white in dark, slate in light): enough to clear 3:1 on both
  grounds in both themes, little enough to keep the hue. The FILL is left
  alone on purpose — it is the cue for *what links here*, and it is the rim
  that has to carry the boundary.
- The rim belongs to the theme, so a theme change repaints it
  (`refresh_port_rims`): the ports live in each node's `style.ports`, the one
  place `refresh_html_nodes_theme()` does not reach.
- **The amber that marks a focus and a find** was one colour for both
  schemes: 8.41:1 on the near-black canvas and **2.15** on the white one,
  where it is the whole answer to *which nodes matched*. Same hue burnt down
  for the light scheme, halo included.
- The `+N` chip's line took the palest grey of the two (`#94a3b8`, 2.56 in
  light); it takes the same grey as a cross link. The DASH is what says it
  leads to a cut, not the colour.
- A leaf chip's tint follows the card's 25% (it was still on 30%): the two sit
  side by side, and two tints of one colour read as two topics.

Left as it is, deliberately: the **grid** (1.45 / 1.16). A grid is a whisper
under the graph, not an object the reader has to make out.

## 7.23.90

- **The graph's own node graphics, measured across the WHOLE palette** — the
  seven topic colours, not the three a demo happens to show. Everything a
  card carries is written on a tint of its topic's colour, and at 10–12px
  that is where contrast goes to die:

  | role | before, dark | before, light | after, dark | after, light |
  |---|---|---|---|---|
  | record name | 5.17 | 17.03 | 5.80 | 17.03 |
  | topic name (11px) | **2.47** | **4.28** | 4.64 | 5.99 |
  | pill / leaf chip / `+N` (10–12px) | **4.36** | **3.89** | 4.57 | 5.07 |
  | the count inside a pill | **3.22** | **2.61** | 4.57 | 5.07 |

  (the worst of the seven colours in each column, which is the palette's
  yellow.) Three changes buy it: the dark card's tint goes from 30% to
  **25%** of the topic colour — five points that cost the hue almost nothing
  and lift everything written on it; the subtitle greys go from
  `#9aa4b2`/`#64748b` to `#ccd3dd`/`#556173`, so the hierarchy lives in the
  size and the weight instead of in a grey nobody can read; and the ink of a
  pill takes 25%/45% of the topic colour instead of 35%/55%.

- **The count inside a pill was faded with `opacity: .75`**, which is how a
  number that is already the smallest thing on the card ends at 2.61:1. It
  is told apart by its weight (600 against the hook's 700), as it already
  was — the opacity was doing the same job twice and failing the second one.

  Verified against the browser, not only computed: the painted values match
  the table to the second decimal.

## 7.23.89

- **Every brand colour used as INK takes `-on-scheme` now**, the sweep the
  legend's gold star started in `7.23.88`. Measured against the scheme
  background, the raw tokens as ink are:

  | token | raw, light | raw, dark | `-on-scheme`, light | `-on-scheme`, dark |
  |---|---|---|---|---|
  | `link`    | 5.16 | **3.51** | 6.33 | 5.65 |
  | `danger`  | **2.80** | 6.46 | 5.83 | 6.46 |
  | `success` | **2.14** | 8.48 | 8.14 | 8.48 |
  | `warning` | **1.75** | 10.38 | 7.09 | 10.38 |
  | `info`    | **1.73** | 10.46 | 7.66 | 10.46 |
  | `primary` | **1.95** | 9.28 | 6.45 | 9.28 |

  A brand colour is built to carry white text ON it, so as ink it fails in
  one scheme or the other — `link` in dark (3.51), the rest in light. The
  eleven ink sites swapped: the JSON viewer's stub and remote toggle, the
  treedb topic card's selected border and its action hover, the route map's
  route, the shell's disconnected tab (`danger`, 2.80 in light), its nav-card
  hover and active border, its dropdown check, and Tabulator's editing and
  filter-focus borders. The route map, measured live: 3.51 → **5.65** in
  dark, 5.16 → **6.33** in light.

- **A FILL keeps the raw token**, and that is now written where it could be
  mistaken for an oversight (`JSON_VIEW_MODE.is-active`): `-on-scheme`
  darkens a colour so text can sit on the page, and a darkened background
  under `-invert` text is a button nobody asked for. Ink takes
  `-on-scheme`; a background takes the raw token and pairs it with
  `-invert`.

## 7.23.88

The legend strip, measured rather than judged by eye:

- **The count was 3.86:1 on the dark scheme** — under the 4.5 small text
  needs — because it wore `has-text-grey`, whose grey is a fixed mid-tone
  Bulma paints on both schemes. It takes the chip's own colour at 80%: 15:1
  in dark, 12.7:1 in light, and still visibly the number beside the name.
- **The MAIN topic was drawn as the DEAD chip of the strip.** Its body was a
  `<button disabled>` — it cannot be hidden, so a toggle was disabled — and
  Bulma paints that at half opacity, with its star a grey `span` beside four
  bright ones. The trunk of the tree read as unavailable. It is a `div`
  wearing the same `.button` skin now, at full strength, with the name in
  **bold** and the star in gold: a control that does nothing should not look
  like a control that is broken.
- **The star used `--bulma-warning`, which is one bright gold for both
  schemes**: 10.4:1 on the dark ground and **1.75:1** on the light one. It
  uses `--bulma-warning-on-scheme`, which is what Bulma keeps for a brand
  colour used as INK — the same hue at 23% lightness when the scheme is
  light. 7.1:1 there now.
- **`is-small` is gone from the strip.** It was kept for its padding, on the
  argument that a chip per topic has to fit on one row — and the strip
  SCROLLS sideways, so it never had to fit anything. The chips are a
  toolbar's size (37px against the row's 40), which is what a layer control
  is.

## 7.23.87

The same yardstick over every chapter of the demo, measured with
`getComputedStyle` and not by eye. What it found, beyond the graph row of
`7.23.86`:

- **The glyph size belongs to the TOOLBAR, not to the graph.** It moves from
  `yui_graph_camera.js` to `yui_toolbar.js` as `YUI_TOOLBAR_ICON_SIZE` /
  `yui_toolbar_icon()`, and now every view toolbar of the library speaks it:
  the three graph rows, the JSON viewer (`C_YUI_JSON`, 16px until now — and
  it is what the treedb graph's `raw json` opens, so the two sat side by
  side), the treedb topics row and the treedb TABLE row (`edit`, `new`,
  `delete`, `copy`, `paste`, `refresh`, `schema`, `columns`, `export`, all
  16px). The app BAR keeps its own bigger size on purpose: 44px items are a
  different band from a 40px row.
- **`C_YUI_JSON_GRAPH` and `C_YUI_GOBJ_TREE_JS` had a row of three heights.**
  Their `wide` was `36px`, so every button was 36 while the find box — which
  nobody had told anything — was Bulma's own 40. `wide` is `40px` now, the
  value the third graph of the family already used.
- **`.select` was on the `<select>` itself in those two rows.** Bulma styles
  `.select select`, i.e. a WRAPPER that holds the control, so the class
  matched nothing: the layout picker kept the browser's 13.3px font and none
  of Bulma's chrome, in a row where everything else says 16px. The class goes
  where Bulma looks for it.
- **The avatar was the only thing standing taller than the app bar**: a 2rem
  badge plus the item's 0.5rem padding is 48px in a row of 44px items. The
  padding gives way; the badge does not.

Verified deliberate and left alone: `C_YUI_PERIOD`'s navigator, where the
label is bigger than the arrows and its calendar glyph is smaller — both are
decisions written down in the code and in `c_yui_period.css` (the label is
the thing you read, the glyph is an affordance).

## 7.23.86

- **The toolbar row and the legend under it are ONE scale.** Three glyph
  sizes shared a single row: a labelled button (`refresh`, `raw json`) and
  the search magnifier left their icon at the inherited **16px**, the
  icon-only buttons (the fold pair, the three views, the labels toggle) drew
  it at `1.5em` = **24px**, and the legend's chips, being `is-small`, turned
  that same `1.5em` into **18px** with a 14.4px topic name under a 16px
  toolbar. The size is one number now — `YUI_GRAPH_ICON_SIZE`, exported by
  `yui_graph_camera.js` with a `yui_graph_icon()` that builds the `<i>` — and
  it is in **`rem`, not `em`**: measured against the page, so a chip that is
  deliberately shorter than a button still carries the same glyph. 20px
  against the row's 16px text, in the treedb graph, the JSON graph and the
  gobj tree alike.
- **The legend reads like the toolbar it sits under**: the topic name at
  `1rem` (it was 14.4px), the count at `.875rem` — the one deliberate step
  down, because it is the number beside the name — and the glyphs at the
  shared size. `is-small` earns its place in the PADDING, which is what keeps
  a chip per topic on one row, and nowhere else.
- **A chip's buttons are as tall as the chip.** Bulma's `.buttons` centres
  its children, so the star and the crosshair — a glyph and nothing else —
  stood 20px tall welded to a 30px body carrying a swatch, a name and a
  count. `align-items: stretch` on the `has-addons` group.

## 7.23.85

- **The colour of a CARD is remembered.** The node properties popover wrote
  `fill`, `stroke` and `lineWidth` on the live style and nothing else, and a
  card is html: its html was rebuilt from the TOPIC's colour on every
  repaint, so a colour chosen by hand lasted until the next selection, focus,
  theme change or pill change -- and it never reached `__graphs__` at all, so
  a reload never brought it back. Only the `shape` view kept it, because a
  figure is a native G6 node and `style.fill` is what paints it; the FIGURE
  was already remembered (`node_shape`), which is what showed the colour's
  wiring was the half that was missing. Now `apply` writes the three into the
  node's entry -- and into the topic's defaults for the wider scopes, so a
  record that arrives later is born with them -- `card_shape_of()`,
  `pill_shape_of()` and `figure_shape_of()` read them back through one
  `node_paint_of()`, and every repaint takes the colour from the style it is
  wearing (`node_fill_of()`) instead of from `desc.color`. **A colour nobody
  chose is still not saved**: picking the topic's own colour back, with the
  stroke and the line width that go with it, FORGETS the entry rather than
  writing it -- the palette is assigned by position (`ac_descs`), so a
  colour written down would freeze today's palette on that card, which is the
  trap the sizes fell into in `7.23.80`. The preview and its undo go through
  the same one path, so all three views preview alike.

## 7.23.84

- **The legend speaks the app's language.** A chip's title says an ACTION
  that depends on the state (`hide topic` / `show topic` / `main topic`),
  and it went into the DOM as text with no key: `refresh_language()` only
  re-translates what carries `data-i18n-title`, and the strip itself is
  redrawn on the engine's `EV_LEGEND_STATE`, which a language change is
  not -- so the titles stayed in the old language until somebody folded
  something. The key travels with the title now, on the chip and on its
  three buttons (`data-i18n-aria-label` as well), and the view subscribes
  to the shell's **`EV_LANGUAGE_CHANGED`** to repaint the strip and the
  find box's counted line, which is composed and can carry no key at all.
- **The graph engine takes the language change as an EVENT**, not as a raw
  `i18next.on('languageChanged')` listener: what a G6 toolbar draws and
  what a `+N` chip says are built in the gclass, out of reach of
  `refresh_language()`, and repainting them belongs to an action of the
  machine, where the `machine` trace can see it. Same wiring as
  `C_YUI_PERIOD` and `C_YUI_GOBJ_TREE_JS`.
- **A properties popover UNDOES its preview when it is dismissed.** The
  node, edge and port popovers write their preview on the element as it is
  typed, and `cancel` was the only way back: a click on the canvas, the
  icon pressed again or the element going away left the preview standing,
  and the next `Save` wrote it to `__graphs__`. The undo is kept beside the
  popover and run by whoever hides it; `apply` drops it first, because then
  the preview IS the answer.
- **Ctrl and Meta named different gestures, so Cmd + wheel did nothing on a
  Mac**: the scroll stood aside for both while the zoom listened for
  Control alone. It is ONE key on both sides now -- a G6 `trigger` is a
  CHORD and not a list of alternatives (`Shortcut.match()` compares the
  held keys to the bound ones as a SET), and Control is what a trackpad
  pinch arrives as, so a Mac keeps its pinch.
- **A port is hit by its SHAPE.** Since `7.23.81` a port can be a square, a
  diamond or a triangle, and the hit test was still a radius: a circle
  around a diamond answers for the air off its corners while missing the
  middle of its edges. The distance still ranks two overlapping ports; the
  shape says who is in the running.
- **A radial ring clears the ring inside it.** `ranksep` is a step between
  CENTRES, so two rings 180 apart held two cards that reach ~95 each way --
  they touched. The tidy tree never had this: its `ranksep` is a gap
  between COLUMNS and a column carries its own width. Every card is
  measured now against the one it HANGS FROM, in the direction it hangs in.

## 7.23.83

- **The three views are three push buttons, not a select.** A view is
  picked at a glance and in one press, and the pressed button says which
  view is on -- a closed list says nothing until it is opened. A card, a
  line and a figure as glyphs (`yi-square`, `yi-bars`, `yi-hexagon-nodes`),
  in one `has-addons` group beside the fold pair.

## 7.23.82

- **A record has THREE views, not two**: the same three the gobj tree view
  offers. `expanded` is the card with its pills and ports; `compact` is a
  one-line PILL with the name inside, the topic's tint and border, and
  small ports (radius 6) so a link can still be drawn -- the half-way
  house, the same chip a leaf record already is; `shape` is the FIGURE of
  the topic's colour, no ports, no text, and the figure is chosen now --
  square, circle, diamond, triangle, hexagon or star -- in the node
  properties popover (`shape`, with the popover's scope), remembered as the
  topic's default and saved per node as `node_shape`. The toolbar's toggle
  became a `nodes` select (`full` / `compact` / `shape`); the labels toggle
  is enabled in the `shape` view only; the context menu says `expand node` /
  `collapse node`. Consumer i18n keys: `nodes`, `full`, `compact`, `expand
  node`, `collapse node`, `hexagon`, `star`; `closed nodes`, `open node` and
  `close node` are gone.

## 7.23.81

- **A port has a SHAPE, and its own properties popover.** G6 draws every
  port as a circle, so a record's card is now a node of its own,
  `treedb-card` -- G6's html node with `drawPortShapes` overridden -- where a
  port's `shape` picks `circle`, `square`, `diamond` or `triangle` by the G
  shape names G6 registers; `r` stays the one size, and the hit test, the
  handles and the edge's landing point never cared about the outline. A
  selected port shows a gear beside it, as the node does, and the port
  context menu has the same entry for a finger: the **port properties**
  popover -- shape, radius, scope (this port / the same port of every card
  of the topic / every port) -- with a live preview and a cancel that puts
  it back. Remembered as the topic's default (`port_shapes` / `port_shape`)
  and saved per node in `__graphs__` (`port_shapes`). Consumer i18n keys:
  `port properties`, `shape`, `circle`, `square`, `diamond`, `triangle`,
  `radius`, `this port`, `same port in topic`, `all ports`.
- **The node and edge popovers' labels had no i18n key at all** (`apply to`,
  `fill color`, `stroke color`, `line width`, `color`, `create`): they went
  through `t()` and rendered in English in every language, unseen by
  `validate-locales` because the call is inside `create_form_label()`. Keys
  added to the consumers with the port's.

## 7.23.80

- **A size nobody chose is not saved, and the saved ones can be forgotten.**
  `7.23.79` made the default ports bigger and a deployed treedb went on
  showing dots: `Save` wrote the SIZE and the port radius of every card into
  `__graphs__`, chosen or not, so every Save froze the library's size of the
  day and no later default reached a saved treedb -- the same trap as the
  invented cascade coordinates, for the size. `update_geometry()` now keeps
  the size and the radius only when they differ from the tier's default, and
  never from a CLOSED node (a square is not the card's size; the entry keeps
  what it had). The node's context menu, in edition, gets **reset sizes** and
  **reset topic sizes**: every saved size, port radius and per-port radius
  forgotten -- per node and as topic defaults from `resize all` -- for all
  topics or the node's, the library's defaults back on every card on the
  spot, Save armed. Positions and edge styles untouched. Consumer i18n keys
  `reset sizes`, `reset topic sizes`.

## 7.23.79

- **The default ports are bigger again**: radius 14 on a card and 8 on a
  chip (10 / 5 since `7.23.75`), because on a deployed treedb they still
  read as dots. A saved geometry or a topic default (`resize all`) still
  wins over the default.

## 7.23.78

- **Expand all and collapse all leave the zoom alone.** Both fitted the
  whole graph, so opening everything zoomed out to a strip and closing it
  zoomed in on the roots, every time -- a fold is not a reason to change the
  scale the reader chose. The camera now holds one node still, as a single
  fold does: the anchor when there is one, else the first root -- the top of
  the tree, which is where a JSON viewer keeps the eye when it opens or
  closes everything (`fold_keep_node`).

## 7.23.77

- **The `+N` chip shrinks beside closed nodes.** A chip of 76×26 next to a
  square of 22 read as the biggest thing in the row, so it takes the closed
  scale (40×22, the count and nothing else) and follows the shape of the
  card it continues: closed beside a square, open beside a card, the mode's
  for a root group's chip. Re-sized with the nodes on a change of mode or of
  one node (`reshape_more_chips`). The test-app's treedb graph now shows a
  chip: a page of ONE record per hook.

## 7.23.76

- **`treedb-outline` was still a key the library asked for.** `7.23.75`
  removed the layout and left its case in the view's `option_label()`, so
  every consumer's `validate-locales` refused the build for a key used in
  the source and defined in no locale -- which is exactly what the guard is
  for, and it caught it before a deploy. Gone now.

## 7.23.75

- **The wheel SCROLLS the graph; Ctrl + wheel zooms.** In every operation
  mode of every graph on `C_G6_NODES_TREE`. A graph of many nodes is taller
  than the screen, and a wheel that zoomed instead made it a thing to be
  looked at from afar or read through a keyhole -- never scrolled, which is
  what a wheel does on a map and on every page. Shift + wheel goes sideways,
  a trackpad pinch arrives as Ctrl + wheel and keeps zooming, the touch pinch
  is untouched. G6's `scroll-canvas` with an `enable` that stands aside for a
  Ctrl/Meta wheel, and `zoom-canvas` with `trigger: ['Control']`.
- **The treedb tree reads DOWN.** `treedb-tree` was a tidy tree read left to
  right, and read that way it was `dagre` with the siblings held still --
  nobody could tell the two apart. Down is where a tree has room: a node
  with a hundred children is a wide row, not a column beside a card. The
  algorithm is written once (LR) and the top-down tree is the same tree fed
  transposed cards and read back transposed; `direction: "LR"` keeps the other
  reading. Ports on the top and bottom edges again, `cubic` edges.
- **`treedb-outline` is gone.** A list that indents is a JSON viewer, and the
  library has one. Removed from the layout table, the adapters, the pure
  module and its tests; consumers drop the `treedb-outline` i18n key.
- **Closed nodes: a record has two shapes.** OPEN is the card with its ports,
  the only shape a link can be edited on; CLOSED is a rounded square of the
  topic's colour, no ports, no text -- the topology of a graph of many nodes,
  which the cards hide behind their own size. A native G6 `rect`, so focus,
  selection and anchor paint on its own stroke and halo. Two toggles in the
  view's toolbar, both persisted and both looking pressed: `node_mode`
  (`expanded` / `compact`, relayout on change) and `node_labels` (the name
  under a closed square, nothing moves). ONE node goes against the rule with
  a double click or its context menu (`open node` / `close node`), and holds
  still while the rest makes room. The hook order of a node's children now
  travels in `data.port_keys`, because a closed node has no ports on its
  style. New consumer i18n keys: `closed nodes`, `node labels`, `open node`,
  `close node`; new icon `yi-font`.
- **The ports of an open card are handles.** Radius 10 on a card and 5 on a
  chip with a 2 px stroke, up from 6 / 2 and a hairline: they are what a
  link is drawn from and what a resize takes hold of, and nobody could tell
  they were either.

## 7.23.74

- **The focused legend chip is HIGHLIGHTED, not pressed.** `7.23.73` gave
  the body of the focused chip `pressed_state`, and that painted a state
  the body does not own: the body is the show/hide toggle, which is what
  its `aria-pressed` says, while the focus belongs to the crosshair next
  to it -- so the eye and a screen reader read two different states off
  one button. It also put the count, `has-text-grey` by Bulma's
  `!important`, grey on the near-black of the pressed look, at 2.7:1
  against the 4.5:1 a text needs. The focused chip now carries a ring
  inside its border (`GRAPH_LEGEND_FOCUSED`) and repaints nothing in it;
  the crosshair goes on looking pressed, and `aria-pressed` on the body
  goes on meaning shown.
- The header of `treedb_layout.js` said two layouts; there are three
  since `7.23.70`.

## 7.23.73

- **The treedb layouts stop being recursive, and a deep tree stops
  crashing them.** `layout_tree`, `layout_radial` and `layout_outline`
  walked the spanning tree with recursion -- the natural way to write it,
  and the one that dies on the data: a self-referent hook (a place inside
  a place inside a place) is as deep as the store says, and the stack is
  not. A chain of 20000 nodes answered `RangeError: Maximum call stack
  size exceeded`, and a graph that cannot be drawn is not a layout choice,
  it is an exception in the console. The five walks share one
  `walk_order()` now -- parent before child, read forwards for a
  pre-order pass and backwards for a post-order one -- and a test pins
  the deep case, having first been made to fail on the old code.
- **A state in the graph legend looks PRESSED instead of wearing a colour
  of the palette.** The focused chip, the focused crosshair, the shown
  loose records and the chosen main topic each paired a STATE with
  `is-primary`/`is-warning`, which is what `set_pressed_state()` was
  written against in `7.23.12`: every colour of that palette names a KIND
  of action, so a state painted with one reads as a category. Same lesson,
  the other strip.
- **The legend says its topic names at a readable size.** `7.23.69` raised
  the GLYPHS of the chips out of `is-small` and left the topic name and
  the count at 0.75rem and 0.6rem -- and the name is the thing a layer
  control is read for. The button stays small so the strip keeps its
  height; the label comes up inside it, exactly as the glyphs did.

## 7.23.72

- **No record could be SAVED from a treedb form dialog.** Since `7.23.64`
  -- the guard that makes the form busy while it reads the picked files --
  `ac_form_save_record()` read `priv.reading_files` without ever declaring
  `priv`, so the first line of every save threw `ReferenceError: priv is
  not defined`. The record travelled from the form and the action died
  before writing it: the dialog stayed open, the row did not change, and
  the only trace was an uncaught error in the console. Three releases with
  a treedb form that could not write.
- **And a test for the whole class of it** (`priv_declared.test.js`): every
  function in `src/` that reads a bare `priv.` must declare it, take it as
  an argument, or be nested inside one that did. A missing
  `let priv = gobj.priv;` throws only when its LINE runs, and that line is
  usually the first one of a path nobody walks every day -- which is
  exactly how this one shipped and stayed. The checker blanks comments
  first (a doc block that shows the idiom is not a use of it) and has a
  test of its own, because a check that cannot fail is a check nobody can
  trust.

## 7.23.71

- **A user could no longer be given a role.** `7.23.55` fixed a real bug --
  a `<select>` ignores `readonly`, so a col that is not `writable` rendered
  an EDITABLE select -- by disabling what the attribute cannot reach. It
  caught the **fkey** with it, and an fkey is the one column `writable` does
  not govern: a link is not written, it is LINKED, and an fkey is normally
  declared with no `writable` flag at all (`treedb_authzs`'s `users.roles`
  is `['fkey']`, and so is almost every fkey in the tree). The two halves of
  the same view then disagreed -- `c_yui_treedb_topic_with_form.js` sends
  back "the writable cols, the fkeys (a link is edited by linking) and the
  pkey", while the form disabled the control whose value that save was
  waiting for -- so the Role of a user opened as a dead grey box with its
  four options inside. The rule now lives in one pure module,
  `form_field_readonly.js`, tested: a form opened to LOOK still has no
  editable field, fkey included; a `file` column (an fkey too, but
  `type: "file"`, whose bytes travel beside the record) is deliberately not
  covered.

## 7.23.70

- **Three layouts made for a treedb.** `treedb-tree` is
  a tidy tree read left to right (a column per depth, a node centred on the
  block of its children, siblings stacked in record order) and
  `treedb-outline` is one node per row indented by depth — a JSON viewer's
  shape. Both take the same spanning tree of what is on screen: the roots,
  the FIRST parent that reaches a node (a record with two parents goes
  under the one the walk meets first), the hooks in schema order, the records in theirs. So opening
  a hook moves nothing that is not under or beside it, and the layout is
  O(n) with no crossing heuristic to reshuffle the siblings — which is what
  `dagre` did on every expansion, and what G6's own tree layouts cannot
  promise on a node with two parents. `treedb-tree` is the default for a
  treedb nobody has arranged; `dagre` (LR) and `antv-dagre` (TB) stay.
  `radial` — the root in the middle, a ring per depth, a sector per subtree,
  each ring as long as its cards need — is the one where a node with a
  hundred children is a fan, not a column; G6's own `radial` was tried first
  and piled the cards on a ring of a fixed radius. Pure module
  `treedb_layout.js`, tested; the G6 classes are three thin adapters. New
  consumer i18n keys: `treedb-tree`, `treedb-outline`, `radial`.

## 7.23.69

- **The legend's glyphs are readable.** The star, the loose `+N` and the
  crosshairs sit in `is-small` buttons, whose 0.75rem font made a star a
  speck. The buttons stay small, so the strip keeps its height; the glyph
  inside is 1.5em, the size the toolbar's icons already have.

## 7.23.68

- **The legend is the graph's layer control, and it is always there.** The
  *Legend* button is gone; the strip under the toolbar stays, one chip per
  topic with `visible/total`, and each chip decides what the tree is made
  of: the body **shows or hides** the topic (a hidden topic leaves the
  model: no card, no pill counts it, no edge reaches it), `☆` makes it the
  **main topic**, `+N` shows its **loose records**, `⌖` highlights it. The
  three settings are user preferences per treedb (`hidden_topics`,
  `main_topic`, `loose_topics`, `SDF_PERSIST` on `C_YUI_TREEDB_GRAPH`).
- **A main topic governs the tree.** Deduced when none is chosen — the topic
  whose hooks reach the most others, a self-referent hook breaking a tie,
  never an `extended` one — it is the trunk: its parentless records are the
  roots, and a parentless record of a topic the schema hangs from it is
  LOOSE (a record with no parent), counted on its chip and drawn only on
  request instead of being a column of roots. A topic the schema does not
  tie to the main one is a tree of its own. The main topic cannot be hidden.
  *The trunk with one other topic and nothing else* is now two clicks.
- The find searches hidden topics too and counts them apart (`+N in hidden
  topics`); a route that lands on a hidden topic shows it first. The engine
  publishes `EV_LEGEND_STATE` after every reconcile and the view paints the
  strip from it. New consumer i18n keys: `show topic`, `hide topic`, `main
  topic`, `highlight topic`, `loose records`, `hidden topics`.

## 7.23.67

- **A click on the legend reveals the WHOLE topic.** `7.23.66` capped every
  topic focus at one page of hidden records, because the graph's per-topic
  route is a focus that lands on every load. The cap was right for the route
  and wrong for the legend: *show me these* means all of them. The legend
  sends `reveal: "all"` on `EV_SET_FOCUS_TOPIC` and the view forwards it; a
  focus without it (the route) keeps the page.

## 7.23.66

- **The treedb graph opens FOLDED, like a JSON viewer.** A treedb drawn whole
  was a pile: a site with two hundred devices was a row of two hundred
  cards, the edges to them a band of parallel lines, and a treedb of
  several thousand records built a DOM card for every record before the first pixel.
  Now every record is fetched but only the visible ones become G6 nodes: the
  roots, `expand_depth` levels under them (default 2), one page
  (`fold_page_size`, default 24) of children per hook, and a `+N` chip after
  each page. Each card carries a pill per hook that has children — `▸ devices
  200`, `▾ devices 24/200` — in the child topic's colour; tapping it opens or
  folds that hook, and the card holds still on screen while the layout moves
  the rest. The arithmetic is a pure module, `treedb_fold_model.js` (a device
  with two parents is drawn once, under whichever opened first; folding one
  leaves it where the other shows it; a child of an `extended` parent is a
  root because no edge is drawn to one; a cycle nothing reaches gets one
  root). The toolbar gains the same fold pair as the JSON graph (expand all /
  collapse all); the find and the topic focus search the records and open
  the path to what they find, at most one page of hidden matches each — the
  graph's per-topic route is a focus that lands on every load, and revealing
  a whole topic there opened hundreds of groups before anybody touched anything.
  `dagre` reads LEFT TO RIGHT now, with the ports turned to the sides and
  horizontal beziers; `antv-dagre` keeps the top-down reading. New attrs on
  `C_YUI_TREEDB_GRAPH` / `C_G6_NODES_TREE`: `expand_depth`, `fold_page_size`.
  New consumer i18n key: `show more`.

## 7.23.65

- **A toolbar item can be a LINK now** (`action.type: "link"`, with `url` and
  an optional `target`). It is the one action that leaves the application, so
  on a toolbar item and on the brand it renders as a real `<a href>` rather
  than a `<button>`: middle-click, open-in-new-tab and the url in the status
  bar are what make a link recognisable as one, and a button that assigns
  `location.href` has none of them. It is also the one action that does not
  become an FSM event — there is no state of the application to transition,
  the page is being left. `target: "_blank"` gets
  `rel="noopener noreferrer"` for free. Inside a **dropdown** it stays a
  button, deliberately: those rows are `role="menuitemradio"` in a menu, and
  a link is not a choice among options — there the dispatcher navigates.
  `validate_toolbar_item()` accepts the type and flags a `link` with no `url`.

  What it was missing for: the demo on `demo.yuneta.io` / `niyamaka.com` is
  linked FROM the landing on yuneta.io and led nowhere back, so a reader who
  arrived from it was stranded on a host with no visible relation to the site
  that sent them. It now carries `← yuneta.io` in the toolbar, and the same
  link as a labelled row at the bottom of the user menu — because a phone
  toolbar is icon-only by design, and a bare arrow does not say where it goes.

## 7.23.64

- **The form is BUSY while it reads the picked files.** Saving a record with
  a `file` column reads the file first, and a promise takes as long as 40 MB
  take: the dialog stayed open, as designed, but stayed OPEN AND LIVE — a
  second Save during the read sent a second write, and a Cancel threw the
  save away without a word (the read then landed on a form that no longer
  existed). The toolbar is disabled and the save button spins until the read
  lands (`set_form_busy`); a second Save is refused and says so; a read
  carries the serial of the form it was started for, and one whose form was
  closed or replaced is dropped with a warning instead of being written or
  crashing into a destroyed gobj.

## 7.23.63

- **Saving a record UNLINKED its read-only `file` column.** The topic view
  sends back only the writable cols, the fkeys and the pkey, and the write
  goes out with `autolink`, which rebuilds the links from what the record
  carries. A `file` column IS an fkey (`['fkey','file']`) but answers
  `type: "file"` since gobj-js 7.16.5, so a `file` column without `writable`
  — the one only a load fills, which the SDK declares legal — fell out of
  the record, and every save of any other field of its record cut its link,
  in silence. The exemption asks `is_file` now, beside the type.

  Found by reading the filter against the new field type, not by a test:
  from the browser a record saved WITH its photo and one saved WITHOUT it
  look the same.

## 7.23.62

- **A read-only form said its `file` column was writable.** The control hides
  its button when the form is read-only, which hides the way in for a PERSON
  and leaves the `<input type=file>` enabled — so the DOM went on reporting
  the field as writable, and that is what anything reading the form
  programmatically believes. A form opened by a click to READ must not say
  that. `disabled` and not `readonly`, because the spec does not list `file`
  among the types `readonly` applies to.

  Found by a QA check that asserts exactly this and had been passing for
  every other control since before the file column existed.

## 7.23.61

- **The form logged an error per `file` column, every time it opened one.**
  `treedb_value_2_form_value()` and `form_value_2_treedb_value()` are two
  switches over the field type and neither knew the word, so every open of a
  record with `foto` and `qr` wrote two *"type unknown: file"* into the log
  — the no-silent-errors machinery doing its job on a case 7.23.60 forgot to
  finish. Found in the browser, against a real census, not in a unit test:
  the control drew correctly and the log said it did not.

  Both are one line, and both say what the file column's contract is: on the
  way IN the value is handed to the control AS IT COMES (the control reads
  the fkey itself, and converting it here would be reading a link twice in
  two places with two ideas of what one looks like); on the way OUT it is the
  BARE id, and treedb expands it into `__assets__^<sha>^as_<T>_<C>` — which
  is the whole point of the host declaring nothing but the column.

- **The shortened id carries the whole one in its `title`.** `a422a40d…cc3c`
  cannot be looked up, pasted or compared, and a form that shows an
  identifier nobody can copy is showing a decoration.

## 7.23.60

- **A `file` column can be filled by a person.** A col flagged
  `['fkey','file']` is an fkey into the treedb's system topic `__assets__`,
  and until now only a C caller or `import-assets` could write one. The form
  draws a picker for it (`yui_file_field.js`), the topic table draws the
  asset it names, and the write carries the bytes BESIDE the record.

  Three things about it are not obvious, and each one is a bug that the
  shape avoids:

  - **The file is read at SAVE, not at pick.** An `<input type=file>` hands
    over a `File`, which is a REFERENCE and not the bytes. Picking shows the
    name and the size the `File` already carries and reads nothing, so
    cancelling a form does not mean a 40 MB video was read for nothing.
  - **A `File` cannot travel in a kw.** A kw is plain json — the machine
    trace serialises it — and a `File` is a host object. So the form KEEPS
    it and the host asks for it at save, through `get_picked_files` on the
    form's own command parser, and turns it into the `__files__` manifest.
    The record itself carries the id, never the bytes.
  - **Reading is a promise, so saving stops being synchronous**, and a
    resolved promise is an OS notification: it enters the machine as
    `EV_FILES_READ` / `EV_FILES_FAILED`, never as a chain of callbacks the
    trace cannot see. The dialog stays open until the bytes are read, which
    is what tells the person that something is still going up.

  The sha256 is computed when the browser can (`crypto.subtle` needs a
  SECURE context, so a dev server on plain http cannot) and sent as the
  column's value: treedb re-hashes what arrives and refuses a mismatch, so
  it is an integrity check and never the identity. With no hash the column
  goes empty and treedb fills it. The "ask whether the asset is already
  there and skip the bytes" optimisation is NOT here: it needs a round trip
  the form does not own, and the case it is for — a census of twelve
  thousand images — has its own door in `import-assets`.

  The table cell draws the ID and not the picture, deliberately: a picture
  is a `get-asset` per cell, and a table of 50 rows would fire 50 of them at
  render time.

  New consumer i18n keys: `choose a file`, `remove the file`,
  `not saved yet`, `no file`, `cannot read the picked file`.

  The peer floor is NOT raised: this needs gobj-js `7.16.4` for the word
  `file` in `treedb_field_types`, and `7.16.5` for the ORDER of the flags to
  stop deciding whether a column is one — and the caret range every consumer
  already carries picks both up. A column declared `['fkey','file']`, the
  documented order, works on 7.16.4 too.

## 7.23.59

- **The toolbar's default was a second copy of itself, and it won.** The
  `toolbar` attr carried the five names written out again, so `plan_toolbar()`
  never saw the `undefined` that would have used `DEFAULT_TOOLBAR`: 7.23.57
  swapped the sides and `save` still came out first of its group, because the
  ORDER inside a group is the order of the list and the list was the old one.
  The attr's default IS the list now.

  Which is the shape of the bug worth remembering: a module written to be the
  one place that decides something, and a literal somewhere else that quietly
  outranks it.

- **`clear`, `copy` and `paste` get a logical class** (`button-clear`,
  `button-copy`, `button-paste`). `save` and `undo` had one because code
  enables and disables them; the other three were nameless in the DOM -- so
  the bar could only be read by `aria-label`, and this repo's own rule says
  every meaningful block carries its name.

## 7.23.58

- **A colour field shows its value beside the swatch.** The swatch says WHICH
  colour and nothing else, and the value is the half a person needs: to read
  it, to write it down, to paste it into the next record. Read-only it was
  unreachable altogether; editable it was a colour you could pick and never
  copy.

  A `<span>` and not a second input: the record is collected from the
  controls marked `yui-form-data-input`, and one field with two of them is a
  field read twice. It carries `user-select: all`, so one click takes the
  whole `#e0a800` -- to a browser that is three words, and a double-click
  stops at one of them.

  It is refreshed on `input`, on `change`, and where the record is LOADED
  into the form: writing `.value` from code fires neither.

## 7.23.57

- **`save` moves to the RIGHT end of the form toolbar.** It sat hard against
  the left edge, which is where a person looks last. The reason it was there
  is that the split is a real one -- `undo`/`clear`/`save` act on the RECORD,
  `copy`/`paste` move it in and out of the clipboard -- but the sides were
  chosen when the form was an embedded panel, and it opens as a MODAL DIALOG
  now. In a dialog the primary action goes bottom-right: every platform puts
  it there, and it is where the eye ends after reading the fields.

  The two groups stay, swapped: clipboard on the left, record actions on the
  right, `save` last of all. `DEFAULT_TOOLBAR` is written in the order it is
  drawn, because the order inside a group is still the order asked for -- a
  caller that names its own buttons keeps deciding their sequence.

## 7.23.56

- **Two controls still LOOKED editable while read-only**, which is the same
  lie as being editable: what a form invites, it should accept.

  **A colour.** `readonly` does not apply to `<input type="color">` -- the
  spec lists the types it applies to and colour is not one of them -- so the
  swatch opened its picker and the value changed. In a form that sends back
  only the writable cols, that change is then silently dropped. It is
  `disabled` now, with the swatch kept at full opacity: a browser draws a
  disabled colour input as a pale ghost of itself, which loses the one thing
  the field is for.

  **A json document.** The editor WAS read-only -- `readOnly` reaches it at
  build time -- and it wore its menu bar anyway, which is the whole
  invitation and offers nothing that reading needs. Hidden while read-only,
  and the field muted like every other read-only one has been since the
  form existed.

## 7.23.55

- **`readonly` is an attribute of a text control and of nothing else.** A
  `<select>` ignores it; so does a checkbox, and so does a radio -- the
  browser accepts the attribute, stores it, and lets the reader change the
  value anyway. Only `disabled` stops them, and tom-select is a widget of its
  own that has to be told through its API.

  So a col that is not `writable` rendered an EDITABLE select: the field was
  built read-only, correctly, and the three controls that cannot be read-only
  said nothing about it. It went unseen while non-writable cols were dropped
  from the form altogether (7.23.54 put them back); the record opened to be
  READ made it plain -- a record opened by a row click offered its fkeys,
  its file column and its checkboxes to change.

  `disabled` is safe here: the record is collected by reading each marked
  control's value, never by submitting the form, so a disabled control is
  still read -- unlike in a native submit, where it would be dropped.

## 7.23.54

- **A click on a row did nothing, and a form showed a fraction of the
  record.** Two halves of the same gap: a treedb table let you look at a
  record only through the columns you had on screen.

  **A row click now OPENS the record**, read-only, while the table is not in
  edition mode. It was the biggest target on screen and the one thing that
  answered nothing -- selection is driven by the checkbox column and editing
  by the pencil. In edition mode it stays as it was: there a click starts
  editing a cell, and the pencil already opens the same record to be written.
  The click crosses the FSM (`EV_SHOW_RECORD`) like every other action.

  Cells that carry an action of their own are left alone -- a json preview
  opens its viewer, a hook opens its children, the Op buttons edit and
  delete -- and the question is asked of the SCHEMA, not of the markup, so a
  new formatter cannot silently start opening two things at once.

- **The form shows EVERY field of the record**, the ones that cannot be
  written included, rendered read-only. They used to be dropped, so a record
  was shown as the handful of its fields somebody may type: an `assets` row
  opened as its id alone, with its type, its size, its date and where it came
  from -- everything a person opens an asset to read -- nowhere on screen. A
  form is for READING a record; writing it is one of the things you can do
  next.

  **What is shown is not what is sent.** Only the writable cols, the fkeys
  and the pkey travel back, and that is not tidiness:
  `treedb_update_node()` does NOT check `writable` -- it writes any col it is
  handed -- and the fields that describe a record are exactly the ones that do
  not survive a round trip through a widget (`t` is an integer rendered as a
  date). Nothing would look wrong until the stored timestamp had moved.

- **`C_YUI_FORM` takes `readonly`** (default off): show every field read-only
  whatever its schema says. Independent of `editable`, which drives the TABLE
  rendering and defaults to false -- reusing it would have turned every
  existing form read-only.

## 7.23.53

- **A col flagged `icon` draws the icon.** For a col holding an icon name
  (`yi-bolt`) the only thing on the list that came close was `image`, which is
  a different case: the table built an `<img src="yi-bolt">` and drew the
  browser's broken-image glyph. `icon` is now a treedb field type of its own
  -- the name of an icon of the app's set, not a file -- and the table draws
  it. In a form it is edited as the text it is.

  **A name the set does not carry falls back to the TEXT of it**, and that is
  the point of the check rather than a nicety: `yui_icons.css` matches
  `[class^="yi-"]::before` and paints a `currentColor` box for ANY name, so
  drawing an undefined icon renders a solid black square -- a glyph nobody
  recognises instead of a mistake somebody can fix. The new
  `yui_icon_is_defined()` (`lib_icons.js`) ASKS the real stylesheet, because
  the set is a CSS file an app may extend and a list here would be a second
  copy of it, wrong the first time somebody adds a rule.

  **Needs `@yuneta/gobj-js` >= 7.16.3**, which is where `icon` joins
  `treedb_field_types` -- and the peer floor is deliberately NOT raised:
  under an older runtime the flag is simply unknown and the column renders
  its name as text, so nothing breaks, the icon just does not light up.

## 7.23.52

- **Remote paging is out of use: a partial topic BREAKS LINKING.** A record's
  link picker is built from the rows the PARENT topic's table holds --
  `build_fkey_options()` asks it with `get_topic_data`, which answers
  `tabulator.getData()` -- and with `with_remote_paging` that is one page. So
  the picker offered 200 of the 5891 possible parents, the right one usually
  not among them, and a record whose parent was not on the loaded page opened
  with an fkey the form could not match, which saving then dropped.

  A treedb is a **memory database** -- the backend holds the topic in RAM
  either way -- so paging buys little and costs the links. The attr stays,
  working and tested, defaulting off and now saying in its own description
  what it breaks; every consumer has turned it off. It comes back the day
  linking asks the BACKEND for a parent instead of the sibling table.

  **Local pagination is untouched and stays on**: `getData()` answers the
  WHOLE dataset whatever page is on screen, so paginating the DISPLAY is safe
  and only paginating the FETCH is not. That is the distinction the two paths
  turn on, and it is the reason this is a one-flag retreat and not a feature
  being removed.

- **`page_size` now sets the display page on both paths**, and `C_YUI_TREEDB_
  TOPICS` forwards it. Without it a host that stopped paging the fetch would
  drop from 200 rows a page to Tabulator's 25 for no reason it asked for. `0`
  (the new default) leaves the `tabulator_settings` value alone, so nothing
  that does not set it changes; when it is set, the size selector offers the
  larger sizes with it.

## 7.23.51

- **The page size was forgotten on every reload.** A reader who moved a topic
  of 5891 devices to "All" got 200 back on the next visit, and had to say it
  again every time. The table now remembers the size, in localStorage and
  keyed by the gobj name -- which the host builds as `<view>?<topic>`, so it
  is remembered PER TOPIC: a topic of 5891 rows and one of 22 do not want the
  same page.

  Only a real change is written. Tabulator announces `pageSizeChanged` at
  build time as well, with the size it starts at, and saving that one would
  freeze today's default in the reader's browser for ever -- a later change of
  the default would never reach anybody who had once opened the table.

- **"Rows per page" was near-invisible in dark.** `tabulator_bulma.css` sets
  `color: hsl(0, 0%, 21%)` on `.tabulator-paginator` ITSELF, so the dark
  footer's colour never reached the label inside it: black text on a dark
  strip. The colour is now stated on the element that sets it, and on the
  native `<select>` of the size, which otherwise kept the browser's light
  chrome.

## 7.23.50

- **Picking "All" took the page-size selector away with it.** The selector is
  part of Tabulator's paginator, and the paginator was hidden whole whenever
  the table fitted in one page. Choosing **All** on a topic of 5891 devices
  makes it fit in one page by definition -- so the control that had just been
  used disappeared, and there was no way back to 200 short of reloading the
  view.

  Only the `First/Prev/1/Next/Last` strip is hidden now. The selector goes
  with it only when no choice in it would change anything: when the topic has
  fewer rows than the smallest size the selector offers. That question is
  asked of the WHOLE topic, never of the filtered count -- otherwise typing a
  filter that leaves three rows takes the selector away again.

- **A table showing every row in one page reported that it needed 300 pages.**
  `true` is Tabulator's "All", and it is the SIZE itself: read as a number it
  is 1, so `rows <= page_size` was false for any table with more than one row
  and the pager strip stayed up on a table that had a single page.

## 7.23.49

- **The search box could not see inside an fkey, so it never found a place.**
  A treedb row is not flat: with `list_dict` an fkey arrives as a LIST OF
  OBJECTS -- `[{id, topic_name, hook_name}]` -- and the matcher stringified
  each value with `String(val)`, which for that is `"[object Object]"`. So
  searching a topic of devices for the workshop they sit in -- the value an
  operator actually has in mind -- never matched anything, and the box gave no
  sign it had looked somewhere else.

  `yui_row_search.js` walks into lists and objects, and reads only the **`id`**
  of an fkey: `topic_name` and `hook_name` are the same two words on every row,
  so matching them would turn any such term into a wildcard over the whole
  topic. Keys starting with `_` stay unsearched at every level -- scaffolding
  (`_operation`) and metadata (`__md_treedb__`), which nobody searches by.

- **A paged topic could not be searched.** `with_remote_paging` pulls a page
  at a time and says so with `filterMode: "local"`: the header filters and the
  search box work on the page that is loaded. On a topic that does not fit --
  5891 devices at 200 a page -- searching for something on page 17 found
  nothing, and the box gave no hint that it had only looked at 200 rows.

  The page-size selector now offers **All**, which is the way out and costs
  nothing new: `nodes` has taken `limit: 0` for "every one" since paging
  landed, and answers the plain list, which `nodes_answer()` reads as a single
  page -- so the paginator hides and every filter sees every row.

  Tabulator sends that option's size as the boolean `true`, so the page
  request translates it instead of doing arithmetic on it: `(page-1)*true+1`
  is a number by accident and `limit: true` is a boolean where the backend
  wants an integer.

- **A header filter could only be undone by deleting what you typed.** With
  several columns filtered, getting back to the whole table was an exercise in
  remembering which ones you had touched. Each header filter now carries a ✕
  (`yui_table_filter_clear.js`), and three things about it are deliberate:

  it is visible **whenever the filter has content, focus or not** -- the
  opposite of the ✕ in a form (`yui_inputs.js`), which only shows on the field
  being edited, because here the filter is already set, the focus is elsewhere,
  and the point is to see it and drop it; it clears through
  `setHeaderFilterValue()` rather than by synthesising a keystroke, which would
  depend on what that column's filter editor listens to; and it decorates the
  header by walking it, because the columns are built from the topic's schema
  and the header rebuilds itself when they change. The walk is idempotent and
  gated by a single `querySelector`, so repeating it on every render costs
  nothing.

## 7.23.48

- **A failure only a user can see is a failure nobody measures.**
  `yui_asset_element()`'s `onerror` swapped in the marker and told nobody else.
  The marker is for the person looking at the screen; `log_error` is what
  reaches the yuno, which is the only place anybody can COUNT how often it
  happens.

  An asset the backend served and the browser could not load is a fact of the
  system -- an expired signature, a blob gone from the store, a codec nobody
  has -- and until then it left no trace anywhere. Found sweeping this module
  for silent error paths against the project's first rule.

## 7.23.47

- **A link is not always `topic^id^hook`, and reading only that shape saw
  none.** `yui_asset_id`/`yui_asset_ids` read the STORED form of an fkey and
  nothing else, so against a backend that reads its nodes with `fkey_only_id`
  -- which collapses a link to the bare id, and is how app B reads every
  device -- every linked image looked like no link at all. Silent, twice over:
  no image, and no marker either, because "nothing named" is the normal state
  of a point nobody photographed.

  **Which shape a link arrives in is the READER's choice, not the schema's**,
  and there are three: the stored `"assets^<id>^as_foto"`, the bare `"<id>"`,
  and an expanded `{id}` from the `refs` options. Each can come alone or in a
  list -- and an UNSET single-valued fkey still arrives as an empty list. All
  of them are read now. The `^` is what tells the two string shapes apart, and
  an id can never carry one, which is why the qualified key uses `.`.

## 7.23.46

- **The bytes a node owns but cannot hold, and a missing one said out loud.**
  A treedb node often owns something that is not JSON -- a photo, a plan, a
  clip -- and the SDK's `C_ASSETS` (7.17.0) keeps those bytes in a directory it
  owns while the node names one with an fkey. `get-asset` answers either with a
  signed url or with the bytes inline, and the BACKEND decides which: a node
  with a web server in front of its store gets the fast, cacheable form, one
  without still shows its images instead of showing nothing.

  `yui_asset.js` is the two ends of that, and it deliberately does **not** talk
  to the backend: asking is an action and belongs in the view's own FSM.
  `yui_asset_id`/`ids` read the fkey; `yui_asset_src` turns either answer into
  one `src`; `yui_asset_element` builds the element from **the content type the
  backend stored** -- `img`, `video` or `audio`, because video and audio are
  assets too and an `<img>` whose src is a film shows the very broken box this
  removes.

  **A missing asset is SAID.** It used to leave a broken box and no word about
  it, indistinguishable from a slow one and from a bug -- 47 such holes in one
  day on artgins.ytreedb.com before anybody noticed. `yui_asset_element` wires
  `onerror` so the dead element is REPLACED by a marker, whatever the reason.
  And `yui_asset_src` answers `null`, never `""`, for an unusable answer:
  `<img src="">` reloads the PAGE in some browsers, which is a worse failure
  than the one being reported. The marker's label carries its i18n key so it
  follows a language change, while `detail` is data -- a name, a path -- and is
  never translated.

## 7.23.45

- **The wheel did nothing over a popover, so its scrollbar had to be
  dragged.** Every popover this graph builds overflows sooner or later --
  the node detail is a record, field by field -- and none of them could be
  scrolled with the wheel.

  **G6's zoom behavior binds a wheel listener on the CONTAINER and calls
  `preventDefault()` on every notch, whatever the target is**, and only then
  declines to zoom because the target is not the canvas. So the gesture was
  cancelled and nobody used it: the graph did not zoom AND the box did not
  scroll. Measured on a live node — popover overflowing (scrollHeight 674 over
  357 visible), `scrollTop` 0 → 0, zoom readout 50% → 50% — and the cancel was
  pinned to G6 by wrapping `preventDefault` and reading the stack
  (`bindEvents` → `createExtension`).

  `create_popover_base()` now stops the wheel in the bubble phase, beside the
  `click` and `pointerdown` it already stopped: G6 never sees it and the
  browser scrolls the box. Not `preventDefault` — cancelling it ourselves
  would be the same bug from our side. Verified live before writing it:
  `scrollTop 0 → 317`. It fixes **all five** popovers, not just the detail.

- **The node detail was caption-sized, and its ✕ was a 13×16 box.** Rows at
  12px and the topic at 11px in a popover that exists ONLY to be read; and a
  close glyph with 2px of side padding, which is a mouse target on a good day
  and a finger target on none.

  The sizes moved out of the inline styles into `lib_graph.css`, for one
  reason: **a media query cannot reach an inline style**, and this box is read
  on a phone as much as on a desk. Rows and values 13px, 14px under
  `(pointer: coarse)`; the ✕ is a 28px square, **44px** for a finger — the
  same rule the context menu already followed.

  The head is **sticky** too: the box scrolls, and with the head scrolling
  away the ✕ left the screen entirely — on a phone, where the popover is most
  of the screen, that is a popover you cannot close without scrolling back up
  to find the button. It also carries `role`, `aria-label` and `title` now,
  which a bare `<div>×</div>` did not.

## 7.23.44

### Fixed

- **`fr_t` and `fr_tm` got no date next to them**, while the `to_t` on the
  line above did. In a Raw JSON of a treedb that reads as a broken annotator;
  it was a missing name.

  **Two spellings, and both are the backend's.** timeranger2 writes
  `from_t`/`from_tm` in the `match_cond` of a query and **`fr_t`/`fr_tm`** in
  the metadata of a topic and of a file — which is exactly what a Raw JSON
  shows. Only the long pair was listed, so half of every range came out dated
  and the other half did not.

  The list also existed **twice** — once in `json_view_helpers.js` and once
  inline in `C_YUI_FORM`'s `timestampTag` — with a comment on the first saying
  it mirrors the second. A copy is how two lists stop agreeing, so there is one
  now (`TIME_FIELDS`) and the form imports it.

  Guarded by a test that asserts **both halves of every pair answer the same**:
  a range annotated on one end only is the shape of this bug.

## 7.23.43

### Fixed

- **The "raise the version" banner could not be dismissed**, and every press
  of it raised the schema version for nothing. One column delete on a real
  node took **thirty-three presses**, and it is why schema versions climbed by
  tens with the schema unchanged.

  The rule is "this topic was written and its version has not moved since the
  model loaded", measured against a baseline — and the baseline was taken
  inside `build_model()`, which runs AGAIN on the patch after every write. So
  it came back as the version the write had just raised: the rule read TRUE
  for a topic whose version HAD moved, the banner appeared, its Raise button
  wrote another version, and that one was measured against itself too.

  The baseline belongs to the LOAD, which is the same reason `order_undo` had
  already been moved out of `build_model()` — the comment saying so was two
  lines above the loop that kept doing it. New `start_measuring()` takes both
  halves (`baseline` and `written`) when records arrive from the store, and
  nowhere else: a baseline without its `written` is the same false positive
  from the other side.

  The condition also lived in two places — the topic list's chip and the
  column view's banner — which is how a rule drifts. It is one exported
  predicate now, `needs_version_bump()`, with the loop itself written down as
  a test.

## 7.23.42

### Fixed

- **The topic table had TWO scrolls, and the row count fell between them.**
  A topic's table was a plain `height:100%` box with the toolbar and the
  table stacked inside it: the toolbar took its natural height and the table
  asked for `maxHeight: 100%` — 100% of the CONTAINER, not of what the
  toolbar left — so the box overflowed by exactly the height of the toolbar.
  Its parent scrolls, so the screen ended up with two scrollbars, and what
  fell off the bottom was the table's own footer: the row count and the
  paginator. Scrolling the outer one to reach them pushed the toolbar out of
  sight instead, so the two ends of the table could never be seen at once.

  It is a flex column now, with the toolbar and the selection bar at
  `flex:none` and the table at `flex:1 1 auto; min-height:0`. Measured on the
  deployed app: the outer container went from overflowing to
  `scrollHeight === clientHeight`, and the footer is on screen with the
  toolbar.

## 7.23.41

### Fixed

- **`is-light` on its own erases the label**, and it took three chips of the
  schema editor with it: the topic count, the schema version, and every column
  flag with no colour of its own — `writable`, `image`, `wild`, `time`, `now`,
  `enum`. They rendered as empty pills, which reads as a bug in the DATA and is
  a missing CSS variable.

  `light` is one of Bulma's colours, so `is-light` is BOTH a colour and the
  "soften another one" modifier. A compound selector may match the same class
  twice, so `.tag.is-light.is-light` matches an element carrying it ONCE — and
  that rule sets the text to `var(--bulma-light-light-invert-l)`, **which Bulma
  never defines**: referenced four times in `bulma.css`, declared zero. The
  colour declaration is then invalid while the background still flips to light,
  so the label ends up light grey on near-white.

  Measured in a real browser with Bulma loaded, dark theme:

  | classes | contrast |
  |---|---|
  | `tag is-light` | **1.95:1** — below the 4.5:1 floor |
  | `tag` | 7.41:1 |
  | `tag is-success is-light` | 12.94:1 |

  The neutral chip is a BARE element: it takes `--bulma-background-l` and
  `--bulma-text-l`, so it follows the theme and stays legible in both. The same
  trap exists for `.notification.is-light.is-light`.

  New `yui_tint(colour)` (`src/bulma_tint.js`) is the one place allowed to emit
  the modifier: it returns `is-<colour> is-light` for a colour it recognises and
  **nothing** for `light`, for empty, and for anything it cannot vouch for. The
  toast of `shell_modals.js` and the flag chips of the schema editor now go
  through it, so the invariant holds by construction rather than by care.

  Guarded by a source scan over the whole library (`bulma_is_light.test.js`) —
  a scan and not a render test because jsdom does not load Bulma, so no mounted
  test can see the contrast; what can be checked is the rule that produces it.

## 7.23.40

### Fixed

- **"1 matches".** Every find chip in the library counted with two spans -- a
    number beside a word -- so nothing on the page could see the count, and one
    match read as many in both languages. All four say it as ONE counted string
    now (`t("matches", {count})`), with the singular in `matches_one` and the
    plural left in the base key: i18next picks `_one` for one and falls back to
    the base for the rest, which is also the only shape the apps' locale
    validators can check, since they know nothing about suffixes.

    Four, not two: the gobj tree, the JSON graph, the treedb graph and the
    shell's route map all carried the same chip.

    The counted span carries **no `i18n` attribute**, and that is the point of
    the exercise: `refresh_language()` re-translates whatever carries one by
    calling `t()` WITHOUT the count, which would put the plural straight back
    over the singular. So its owner repaints it -- the gobj tree does it in its
    language action; the other three repaint on the next keystroke, and their
    chip is hidden while the box is empty.

    The `matches` key now carries `{{count}}`, so a consumer that defined it as
    a bare word must update it, and add `matches_one`.

## 7.23.39

### Added

- **A find box in the frontend view** (`C_YUI_GOBJ_TREE_JS`). A tree of a real
    yuno is a hundred cards and the only way to locate one was to read them
    all. A match wears an amber ring -- over its role colour, never instead of
    it: the card still has to say what it is -- and a chip says HOW MANY
    matched, because a graph that did not move looks the same whether nothing
    matched or the match was already on screen. Same drawing and same
    rate-limited box as the JSON graph, which sits in the same console.
    Matches gclass, name, full name and FSM state.

### Changed

- **The status of a gobj is a SYMBOL, not only a coloured dot.** A dot has one
    shape, so telling running from stopped meant telling green from red at
    10 pixels -- and stopped is the state that has to be seen. The transport
    vocabulary, because it is the framework's own three verbs: `▶` playing,
    `‖` running but not playing (paused), `■` stopped, `⊘` disabled. The word
    stays where there is room for it; the compact card carries the symbol
    alone, where it used to carry a dot.

- **The popover stopped calling two different things "Estado".** The run
    status and the FSM state sat next to each other under the same label in
    every Spanish app -- one saying *Parado*, the other *ST_IDLE*. The second
    row is now `fsm state`, its own key. New key in five locale dirs.

## 7.23.38

### Fixed

- **Closing the gclass window with its own ✕ left the viewer alive, and the
    button never opened another one.** `close_window()` calls `on_close` and
    then destroys the WINDOW; the viewer is not the window's child -- it hangs
    from the host -- so nothing took it down. Alive, it did two things:

    - it kept its service NAME, so the next click answered *"service ALREADY
      registered: C_YUI_GCLASS^gclass-view-&lt;host&gt;"* followed by *"cannot
      create the gclass viewer"*, and no second gclass could be opened for the
      rest of the session.
    - it was still RUNNING when the host's own window closed, so the framework
      logged *"Destroying a RUNNING gobj"* while taking it down with its
      parent.

    `on_close` now clears the window and the sheet (both are already tearing
    themselves down) and runs the same `close_gclass_view()` the host-driven
    path uses. The defect predates the new viewer: the arrangement is the one
    `C_YUI_JSON` was opened with.

    Verified in the test-app (which runs the working tree): open, close and
    reopen three times, then close the frontend view -- no error, and the
    viewer's DOM gone each time. With the fix reverted it fails on the second
    open, which is the check that matters. The driver is one of the test-app's
    `_*.mjs` scratch scripts, which `.gitignore` keeps out of the repo by
    design.

## 7.23.37

### Fixed

- **An event declared with NO action was drawn as if it had one.** The C side
    writes the literal `"action"` for every action it cannot name, and the
    matrix drew a mark for anything that was not an empty string -- so
    `{EV_TX_READY, 0, 0}`, which C_WEBSOCKET declares in all four of its
    states, claimed an action the gclass never wrote. Three different things
    now read as three: a named action, a mark for an action the backend cannot
    name, and an em dash for an event that is legal in the state and
    deliberately does nothing. The legend explains the dash only when the
    machine on screen actually has one. New key: `accepted with no action`.

- **A reciprocal pair of states drew one arrow on top of the other.** Grouping
    by pair fixed the transitions that share an ordered pair; `A -> B` and
    `B -> A` are different keys and landed on the same straight segment, so the
    second arrow and its label were painted under the first. Real case:
    C_WEBSOCKET goes to ST_WAIT_HANDSHAKE on `EV_CONNECTED` and comes back on
    `EV_DISCONNECTED`, and only the return was readable.

    Two G6 facts came out of fixing it, both by measurement:

    - **A `type` written on an edge datum is overridden by the graph-level
        `edge.type`.** Varying the type per element means giving `edge.type` a
        FUNCTION of the datum; set on the datum alone it is silently ignored.
    - **`curveOffset` is measured from the edge's OWN direction.** A
        reciprocal pair runs in opposite directions, so EQUAL offsets bow the
        two arcs to opposite sides of the screen and opposite offsets put them
        on the same side, one over the other -- the exact inverse of what it
        looks like it should do.

    The label stays at the middle of its own arc, where the two are furthest
    apart. Moving it along the curve instead pushed it under a state card:
    G6's html nodes are DOM elements ABOVE the canvas, so anything the curve
    draws under one is invisible.

## 7.23.36

### Added

- **The gclass viewer draws a gclass instead of a JSON tree** (`C_YUI_GCLASS`,
    `gclass_view_model.js`). `view-gclass` answers a complete description —
    attrs, commands, methods, trace levels, FSM — and until now the only thing
    that drew it was `C_YUI_JSON`: correct, and unreadable. The one question a
    reader arrives with ("what does this gclass DO in the state it is in?")
    took four expansions to reach. The same document is now laid out by zones,
    with `raw` one button away, because the backend's own answer is the
    authoritative one and is never thrown away.

    **The machine is a matrix**, rows = events and columns = states — the shape
    the FSM is declared in, and the one that survives 12 events against 3
    states (`C_IEVENT_CLI`) as well as 86 commands against one state
    (`c_agent`). Two things it says that a JSON dump cannot:

    - **An empty cell is information.** An event with no action in a state is
        not ignored in Yuneta, it is refused with *"Event NOT DEFINED in
        state"* — so the empty cells are the map of what breaks. They are
        hatched, never blank.
    - **A state nothing declares a way INTO is marked.** An action may jump
        with `gobj_change_state()`, and `C_IEVENT_CLI` does exactly that:
        `ac_identity_card_ack` declares `next_state = 0` and enters
        `ST_SESSION` from inside the action. No description can see inside an
        action, so a graph or matrix built from the declaration alone draws
        the working half of that gclass as unreachable. Marking the state is
        the honest alternative.

    `opts.current_state` lights the column the reader's own gobj is standing
    in. The description describes the CLASS and cannot carry it — the gobj
    tree passes `node_data.state`, and the viewer stops answering "what is
    this gclass" and starts answering "where is this gobj inside it".

- **`gclass_view_model.js` reads both dialects of the description.** The C
    kernel and the browser registry answer the same document in different
    words — `flag` as `"SDF_RD|SDF_PERSIST"` against `["SDF_RD", …]`, `type` as
    `"string"` against `"DTP_STRING"`, `command`/`parameter` against `id`,
    `info_gclass_trace` against `trace_levels` — and the last difference is not
    a rename: `states2json()` writes the literal string `"action"` for every
    action it cannot name, so a cell from a backend gclass says THAT there is
    an action and never which. The viewer draws a mark instead of printing a
    name nobody wrote. A nameless `SDATACM` row is a section HEADING (every
    large C command table uses them) and is drawn as one.

- **The machine has a second view: a graph** (`C_YUI_FSM_GRAPH`), switched
    from a pair of buttons inside the machine zone. The matrix stays the
    default -- it is the declared shape and the only one that can show what is
    missing -- and the graph answers the other question, where does this
    machine GO. In graph mode the machine takes the whole width and the other
    zones stack under it: half a column is enough for a matrix, which scrolls
    inside its own box, and is where six states stop fitting for a graph.

    G6, and not a canvas of our own: what is expensive in a graph is the
    layout, the hit testing, the camera and the finger, and all four are
    already paid for here (`yui_graph_camera.js`, `g6_touch_gestures.js`,
    `g6_drag_canvas_touch.js`), spoken with one vocabulary by the other three
    graphs. What it refuses to draw is the interesting half: ONE edge per pair
    of states (G6 draws overlapping edges on top of each other, so a second
    one between the same two states is invisible), and no self-loops -- an
    event a state handles without leaving is a number on the card, not ten
    loops burying the transitions that do move. It fits with `fitCenter()` then
    `fitView()` and never below 0.5, the floor `C_G6_NODES_TREE` already uses:
    a six-state machine fits a panel at 38%, which is the whole graph and
    worth nothing.

### Changed

- **`gclass_view_available()` registers the viewer on demand**, so an app no
    longer has to mount a gclass for a control it never asked for. It still
    answers a boolean, and the gobj tree still asks: a registration that
    failed must not leave a button that opens nothing.

- **`C_YUI_GOBJ_TREE_JS` no longer declares `EV_EXPAND_PATH`.** It was there
    because the JSON viewer it hosted published it; the gclass viewer publishes
    nothing at all, so hosting it adds no declaration to any host's FSM.

## 7.23.35

### Fixed

- **The simpler trace shape never reached a browser that had used the window
    before.** 7.23.34 moved the default from the legacy shape to the simpler
    one, and a STORED preference beats a default: every browser that had ever
    clicked the old `Simple mach` chip carried an explicit `0` and went on
    reading `mach(…), st: …, ev: …`, so the change reached only fresh
    profiles. A default that cannot reach an existing browser is not a
    default. The preference moved to a new key (`dev_mach_simple`); the old
    one is left where it is and simply stops being read.

    Needs **gobj-js >= 7.13.8** with it, which fixes the other half: four of
    the six machine-trace sites had no simpler shape at all, so even with the
    format set the state change, the injection, the publish and the subscriber
    forward still wrote the legacy line. Measured after both: 0 `mach(` lines
    left in the simpler trace, and the shape is the C kernel's, line for line.

## 7.23.34

### Fixed

- **The machine trace lost its INDENTATION in the developer window.** gobj-js
    prefixes every line with its nesting depth (two spaces per level of
    `__inside__`), so an event sent from inside another one's action is
    indented under it — which is the only thing in the line that says a
    transition happened *during* another. The window showed a flat column
    where the console showed a tree.

    `createElement2()` **trims** a string content — it has to, to decide
    whether the string is HTML by looking at its first character — so the
    indentation was eaten on the way in. The text is assigned to the element
    after building it now. Same trap as the composed-label one in the i18n
    conventions, in its whitespace form.

- **The empty-state message lied when the filter was doing its job.** With the
    Periodic filter on (the default since 7.23.32) and a yuno whose only
    traffic is its timers, the panel emptied and said *"Waiting for activity —
    console logs and errors show automatically; enable Traffic or Automata for
    more"*: it reads as *nothing is happening, your traces are off*, while the
    status line beside it said `0/36 shown · 36 hidden`. The two disagreed
    because the placeholder was only ever chosen at a full repaint, and a line
    that arrives and is filtered out changes the answer without changing the
    screen. It is kept truthful on every arrival now — *"No messages match the
    current filters."*

### Changed

- **The machine trace is written in the SIMPLER shape by default** (needs
    gobj-js >= 7.13.7, whose default moved with it). One line per transition,
    event first — the C kernel's default — instead of the legacy three: the
    call, the state change and the `<- … ret: N` return.

    Both shapes stay, and the `Simple mach` chip swaps them; it is simply
    pressed to begin with, and its tooltip now says which is which. The
    default lives in one constant read by the chip, the chrome and start up —
    the same rule the periodic default learned in 7.23.32, for the same
    reason: with a literal in each place the chip is born showing the wrong
    state and its first click does nothing.

## 7.23.33

### Fixed

- **The `Periodic` filter now reaches the browser CONSOLE too.** 7.23.32 made
    the chip work, and it worked in the window only: with the Output selector
    on "Both" (the default) the timers were gone from the panel and still
    arriving in the console beside it, two `EV_TIMEOUT` lines a second. The
    same flood, one pane over.

    It cannot be fixed from this side alone -- gobj-js writes the console line
    BEFORE it calls the log sink, so nothing here can un-print it. It hands
    out a say instead (`set_console_log_filter`, **gobj-js >= 7.13.6**), and
    the predicate installed is the same one `entry_hidden()` uses: ONE rule,
    two sinks, so the window and the console cannot disagree about what is
    noise.

    Feature-detected off a namespace import, not required: a NAMED import of
    an export the installed gobj-js does not have is a hard module-load error,
    which would take the app down instead of degrading. Against an older
    gobj-js the window still filters, the console still floods exactly as
    before, and the reason is logged once. The peer floor is deliberately not
    raised for it.

    Measured, Output on "Both", Automata on: filter ON `console=0 window=0`,
    OFF `console=24 window=52`, ON again `0 / 0` -- and with it ON the
    non-timer transitions still print (4 of them), so it silences the timers,
    not the trace.

## 7.23.32

### Fixed

- **The developer window's `Periodic` filter could not touch the machine
    trace, which is the only thing it was ever really needed for.** With
    Automata on, a yuno with one timer writes two `EV_TIMEOUT` lines a second
    for ever, and the chip that promises to hide recurring events hid none of
    them: the status line read `92/92 shown - 0 hidden` with the chip lit.

    The filter matches on a SIGNATURE, and every mirrored log line was signed
    `log:<level>` -- so a hundred `EV_TIMEOUT` transitions and a hundred
    unrelated debug lines were the same thing to it. And `entry_hidden()`
    returned early for anything mirrored from the log, before the periodic
    test ran at all.

    A machine line is now READ (`dev_machine_trace.js`): its event is parsed
    out of either format gobj-js emits -- verbose (`ev: EV_TIMEOUT`) and
    compact (`EV_TIMEOUT dst ST_X from src`) -- and the line is signed by that
    event. The filter matches it by NAME (`TIMEOUT`, `PERIODIC`, `HEARTBEAT`,
    `PING`, `POLL`) and not by count, unlike its traffic half: a busy FSM
    crosses the recurrence threshold on nearly every event within seconds, and
    counting here would empty the window of the very transitions somebody
    turned Automata on to read. Measured: `4/52 shown - 48 hidden`, and the
    four left are the real ones.

    **An error or a warning is never hidden by it**, whatever it names. The
    loudest line the framework has is *"Event NOT DEFINED in state"*, and it
    carries the event -- often `EV_TIMEOUT` -- in its own text.

### Changed

- **`Periodic` is ON by default.** The first thing anybody saw after enabling
    Automata was a wall of timer traffic with their own transitions somewhere
    inside it. The default lives in one constant now, read by both the getter
    and the chip: they have to agree on what "unset" means, or the first click
    writes the value it already had and appears to do nothing.

## 7.23.31

### Fixed

- **A graph viewer that is started DETACHED never resizes again.** Resizing the
    window left the canvas at the size it was born with -- the drawing clipped
    part way across, white space where the window had grown. The
    `ResizeObserver` was looked up with `document.getElementById(canvas_id)`,
    which answers `null` for an element that is not in the document yet, and
    the `if($canvas)` around it meant the observer was simply never attached.
    Silently, for the life of that window.

    It needed a host that builds a viewer and mounts it into a window
    AFTERWARDS -- which is what the new gclass viewer does, and what the treedb
    graph's raw-JSON viewer has always done. And it needed the reader to have
    last used the GRAPH view: `C_YUI_JSON` remembers the view mode in
    `localStorage` and builds the graph child inside `mt_start`, so with the
    tree remembered the graph was built later, attached, and everything worked.

    Both halves are fixed. The mount is read from the gclass's OWN
    `$container` (`canvas_mount()`), which works attached or not, and a missing
    mount is now an error in the log instead of a skipped branch. And the two
    hosts start the viewer AFTER its presenter has put it in the document --
    `yui_gclass_view.js` and `C_YUI_TREEDB_GRAPH`, whose teardown grew the
    `gobj_is_running()` guard the new order needs.

    Same one-line change in `C_YUI_GOBJ_TREE_JS`, which had the identical
    lookup and has so far only been mounted by a host that attaches first.

## 7.23.30

### Added

- **The gobj tree says what a gobj IS and what it is DOING.** The card carried
    a gclass, a name and a coloured dot; a reader had to open the popover of
    every node to learn which of them was a service, which had been disabled,
    and which was running without playing. Now the card carries it:

    - a **status pill** -- `stopped` / `running` / `playing` -- coloured, so a
        whole tree is read at a glance and before any word of it. `running` and
        `playing` are not the same thing and had the same dot: a gobj that runs
        and does not play is PAUSED, which is what the popover now calls it
        (the pill keeps the short word, because `Ejecutando (en pausa)` pushes
        the FSM state off its own row; the `title` says it in full).
    - **badges** for the role and for everything else a node is: `service`,
        `pure child`, `volatil child`, `disabled`, `bottom` (it has a bottom
        gobj), `commands` (its gclass exposes a command table).
    - the **FSM state** on its own line, no longer sharing a row.
    - a **disabled** gobj drawn as one: dashed border, dimmed. That branch is
        out of the game and it should not take a click to find out.

    The popover grew the rows behind them (`disabled`, `bottom gobj`,
    `commands`, `traces`, `flags`) and shows only the ones that have an answer.

- **A gclass viewer** (`yui_gclass_view.js`), which the framework did not have.
    The C kernel answers `view-gclass` with a full description -- attrs,
    commands, methods, FSM -- and the only thing that ever read it was a
    terminal. The popover of every node now carries a `gclass` button that
    opens that same document in a `C_YUI_JSON` window, so the FSM of a gclass
    is a graph and its attrs table is a tree. `gclass_describe.js` builds the
    document for a gclass of the BROWSER yuno out of the gobj-js registry, in
    the shape `gclass2json()` answers, so one viewer draws either side.

    The button is drawn only where the app registers `C_YUI_JSON` (the viewer
    it hosts); an app that does not carry it gets no button rather than a
    button that fails, and the reason is logged.

### Changed

- **The palette.** Five saturated hues, one family apart from the next -- sky
    for the yuno, emerald for a service, amber for a pure child, pink for a
    volatil one, violet for a plain child -- each on the card twice, as the
    border and as a brighter bar down its left edge. The fill was a 9% tint, at
    which every card was the same near-white rectangle and the tree read as a
    wireframe.

- **The tree is drawn from DESCRIPTORS, not from gobjs** (`gobj_tree_model.js`).
    This is the change that lets this view show a BACKEND yuno: the builder
    takes plain data whose field names are the ones `gobj2json()` writes, and
    there are two producers of it -- `describe_js_gobj()` for the browser yuno
    and `describe_backend_tree()` for the answer of `view-gobj-tree`. Feeding
    it a backend yuno is one line in `load_tree()`; nothing below that line
    changes. (The remote fetch itself is not wired yet.)

- **A language switch repaints the cards.** They carry translated text now, and
    G6 draws them as innerHTML inside its own canvas where
    `refresh_language()` cannot reach: the view subscribes to the shell's
    `EV_LANGUAGE_CHANGED` and REBUILDS. New consumer keys: `service`, `child`,
    `pure child`, `volatil child`, `disabled`, `bottom`, `bottom gobj`,
    `playing`, `running (paused)`, `stopped`, `running`, `traces`,
    `view gclass`, `expand children`, `collapse children`,
    `gclass viewer unavailable`, `gclass not registered in this yuno`.
    The `+N` / `-` handle's tooltip went through no `t()` at all and was
    English in every language.

## 7.23.29

### Added

- **A folded branch leaves its space behind, so nothing else moves.** Folding
    re-packed the tree: measured, five surviving cards all slid 240px sideways
    for a fold that removed nothing they could see -- and the card under the
    finger slid out from under it. Two parts.

    The card you clicked is put back where it was: its screen spot is read
    before the rebuild and given back after (`yui_graph_place_at()`, the same
    arithmetic as the anchor with the target point left free, so there is now
    ONE camera formula and the anchor is its `V = centre` case).

    And the survivors stay because a fold now leaves a PHANTOM child -- an
    invisible node of exactly the width its children had, in the place they
    had in the order. A width reserved as a NUMBER was tried first and does not
    work: `position_node` centres a parent over its children, so a lump
    appended at the end moves every sibling by half of it. A child in the
    sequence keeps both the space and the order, and the layout stays a plain
    tree that knows nothing about folding. `H_GAP`/`V_GAP` moved to module
    scope with it: the width a fold reserves has to be measured with the very
    numbers the layout packs with, or the hole is the wrong size.

    `collapse all` reserves nothing on purpose -- it is asking for a COMPACT
    drawing -- and a new document drops every fold and every hole with it.

- **The gobj tree remembers how you left it**: layout, zoom, camera, which
    branches are folded, and the anchor. In `localStorage`, keyed by the gobj's
    name, and for the framework's own reason -- only a SERVICE can save
    persistent attrs and this gclass is hosted as a child -- as well as its
    own: how somebody left THEIR tree is a fact about that browser.

    The layout and the folds are restored BEFORE the first build, because they
    decide what is built; the camera after, once there is something to point
    at, and once only, or every fold would drag the reader back. The anchor
    comes back by NAME, never by node id: ids are generated per build and that
    one was written in another session.

### Fixed

- **The anchor marked its node in the JSON graph and nowhere else.** It marks
    it in all three viewers now, with one drawing: a DASHED amber outline. Dashed
    because in the treedb graph a solid amber ring already means a find match or
    a focused topic and blue means the selection -- a third solid ring would be a
    third thing to learn in one channel, while a dash is a different channel and
    reads as the provisional thing a camera state is.

    That needed the cards to have an identity: they were anonymous `<div>`s
    among the anonymous `<div>`s G6 stacks. `GOBJ_CARD` with `data-gobj-name`,
    `TREEDB_CARD`, and the treedb graph's own `node_innerHTML_of()` carries the
    flag the way it already carried `focused` and `selected` -- not a G6 node
    state, which the selection and focus calls would have cleared.

- **The treedb graph's anchor button looked pressed AND pending at once** while
    it was arming: it still composed its classes with the semantics from before
    pressed came to mean "on", and only "on".

- **The popover's close button could not be hit with a thumb** (gobj tree). An
    18px glyph with 4px either side is about 26x18 of target; the popover opens
    on a tap, so what closes it has to be reachable by the same thumb. 44px
    under `(pointer: coarse)` only -- on a mouse the small button is right, and
    a 44px square in a 26px header row would not be. It also had no
    `aria-label` and no i18n keys.

## 7.23.28

**The treedb graph threw on load: `calculate_hooks_fkeys_counter is not
defined`.** A regression of 7.23.21, shipped and unnoticed for six releases.

Moving `getPointPosition()` into `lib_graph.js` was done by cutting a range of
TEXT between two comment banners, and the range held a second function --
`calculate_hooks_fkeys_counter()`, which is not a graph helper at all but a
treedb one, reading a topic `desc`. It landed in `lib_graph.js` unexported,
next to no `treedb_get_field_desc` to call, while its only caller stayed
behind. Nothing failed at build time: an undefined name is a runtime error in
JavaScript, and the chapter that calls it is one nobody had opened since.

It is back in `c_g6_nodes_tree.js`. `getPointPosition()` stays shared, which is
what the move was for.

## 7.23.27

**The anchor works.** Three more faults, all of them found by driving the thing
in a browser rather than reading it.

**A gclass's stylesheet cannot assume the gclass that usually hosts it.** The
crosshair, the mark on the anchored card and the graph's `touch-action` all
shipped inside `c_yui_json.css` under a `.C_YUI_JSON` ancestor -- and a host
that mounts `C_YUI_JSON_GRAPH` DIRECTLY, which the demo does and any host
wanting only the graph would, has no such ancestor. Measured in the page: the
class was on the element (`mount_has_class: true`) and the computed cursor was
`default`. So the mark added in 7.23.26 was never painted there, and a finger
dragging a card still made a page scroll. The rules live in `lib_graph.css`
now, unscoped -- it is reached through the camera module, so it is loaded
wherever a graph is.

**The camera translate is not in pixels, and stepping by the measured gap
oscillates.** Its passes went `-272`, then `+411` the other side, then `+183`,
with the zoom stable throughout -- so not an animation racing the reads. The
factor is read off G6's own `getTranslateOptions()` instead: an absolute
translate puts the camera at `canvasCentre - T/zoom`, and the camera is what
lands on the viewport centre, so `T = (canvasCentre - nodeWorldPosition) *
zoom`. One pass, exact, at any zoom. Measured on the wheel: `0,-1` at 150%,
`0,-1` at 225%, `0,-2` at 338%, against a drift of `-259,-124` growing to
`-601,-295` before.

That it took this long to see has one cause worth keeping: **G6's html nodes
forward six pointer events and NOT `wheel`**, so a wheel over a card never
reaches the canvas. Every attempt to reproduce the report pointed at a card,
found the zoom unchanged, and concluded the wheel could not be driven at all.

**The wheel no longer eases.** G6's `zoom-canvas` defaults to a 200ms
animation; nothing in this GUI slides or fades, and that one came with the
behavior's defaults rather than from a decision.

## 7.23.26

**The anchor could not be picked with a real mouse, and once picked it said
nothing.** Reported step by step, and every step was a separate fault.

**`drag-element` was eating the pick.** A click that drifts two pixels -- which
is every click a hand makes -- becomes a drag, G6 fires no `node:click`, and
the pick silently does not happen. Measured: an instant click anchors, the same
click with 2px of movement does not, which is why the Playwright check written
for 7.23.25 passed while the feature was unusable. Picking is a MODE now:
while it is armed the graph swaps `drag-element` out with `setBehaviors()`, and
the pointer over the canvas turns to a crosshair, so the graph itself says a
click is expected instead of leaving that to a button at the far end of a
toolbar.

**Nothing marked the anchored card.** The toolbar knew an anchor was set;
which node it was, was left to the reader remembering what they clicked, which
is not a mark but a memory test. The card carries an amber outline now --
outside its box, so it moves no row, and not a fill, because the card's own
colours already mean things.

That needed the cards to have an identity at all: they were anonymous `<div>`s
among the anonymous `<div>`s G6 stacks. Each one is a `JSON_CARD` carrying
`data-json-path` now, which is what a gclass that builds DOM owes the
Inspector, and what lets the mark find its card again after a rebuild -- the
node id does not survive one, the path does.

**A burst of wheel notches walked the camera instead of centring it.** One
centring is several awaited camera moves, so overlapping runs each measured a
position another was in the middle of changing. Centring is serialised per
graph now: a request arriving mid-run is remembered rather than dropped, and
the last one runs once at the end.

## 7.23.25

**The anchor did nothing you could see, and it never centred anything.** Three
faults, found by driving it rather than reading it.

**It had no look.** `pressed_state` was written for the G6 plugin toolbar and
styled ONLY there, so the two DOM toolbars got the class and no rule: pressing
the button changed nothing on screen, which from the outside is a button that
does not work. `color_pending_state` did not exist in any stylesheet at all.
Both are real rules now, and the two states stopped overlapping: PRESSED is
"on" and only "on", because pressed is the state a control is IN, while arming
is it asking for something -- that takes the attention colour, which also keeps
an orange glyph off the pressed fill, where in dark it would be orange on
near-white.

**`graph.focusElement()` does not move these graphs.** It is the obvious call,
it computes the very offset wanted -- `[0, 306]` for a card 306px above centre
-- it resolves, and `getPosition()` reads identical before and after. So does
`translateBy()`, which is the same RELATIVE transform underneath. Only
`translateTo()` moves the camera, and its argument is not viewport pixels at
any zoom but 1. Probing for the factor gives noise, because the camera settles
asynchronously and a position read straight after a translate is a value
halfway through. It now MEASURES, MOVES and MEASURES AGAIN, awaiting each
move: no factor to name, and it keeps working if the maths change underneath.

**A camera move issued inside G6's click dispatch is swallowed**, so the first
thing an anchor did -- centre on the node just picked -- was nothing. It is
posted to the gclass itself now and made one cycle later. An event and not a
timer: a deferral is not a TIME, and writing it as one costs the name of what
happens next in the trace.

Measured after the fix, on a card 503px off centre: 0px at pick, and 0px at
120%, 144%, 115% and 1:1.

## 7.23.24

### Added

- **The cards can be MOVED**, in the JSON graph and the gobj tree alike
    (`drag-element`). The position is deliberately not kept: both graphs are
    rebuilt from their source on every refresh, fold and layout change, and
    neither is a document of its own to save it to. It is worth having anyway
    -- pulling two cards apart to read the lines between them is most of what
    a reader wants from a graph, and it lasting one session costs nothing.

    No `enable` passed: a behavior's `enable` REPLACES the default rather than
    adding to it, and the default is what is wanted here.

### Fixed

- **A finger dragging a card made a page scroll.** The other half of moving
    cards, and the same defect the treedb graph paid for in 7.23.14: G6 puts
    `touch-action: none` on its CANVAS and nothing on the html nodes, which
    are ordinary DIVs layered over it, so the browser took two `pointermove`s
    and then killed the stream with `pointercancel` -- the card followed for
    about 20px and stopped dead while the page slid. Both mounts refuse the
    browser's gestures now, and stop a mouse drag from selecting the card's
    text on the way.

## 7.23.23

**A line now has an arrowhead, and it arrives at a port of its own above the
card's title.** With ports only on the source side a line said where it left
from and nothing about where it went: which end was which had to be read off
the layout.

The `in` port is one per card, centred on the top edge, and only on a card that
has a parent -- the root receives nothing, so a dot there would mark a door
onto nothing. ONE and not one-per-parent, because a card has exactly one parent
in a JSON document; what varies is which KEY of that parent it hangs from, and
that is what the source ports already say.

The arrowhead is declared on the edge rather than left to the graph's element
default, and filled with the line's own colour: in the default fill it is a
black triangle on a teal line in light, and an invisible one in dark.

## 7.23.22

**Each port moves onto the line of its own row.** Spread along the bottom edge
they were distinguishable but still not attached to anything: the reader had to
count dots, count rows, and trust that the two orders matched. At the row's own
height there is nothing to match -- the line leaves from beside the key it
belongs to, which is the whole point of a port.

On the RIGHT edge now, and the card's geometry (`CARD_HEADER_H`, `CARD_ROW_H`)
is named in one place: a port is placed by computing which row it is, so a row
height changed in the markup and not there would slide every port off its line
SILENTLY -- nothing would fail, the dots would just stop pointing at anything.

## 7.23.21

**Every container key now opens a G6 PORT, and its line leaves from there.**
A JSON card was a single anchor: fourteen lines came out of one point, and
which row a line belonged to was a guess the reader made from where it landed.

One port per dict-or-list key, on the bottom edge because the layouts put
children below, and exactly ON it -- an html node draws its HTML in a DOM layer
above the canvas, so a port fully inside the box is painted under the card and
never seen; half of it has to stick out. Coloured by what the row LEADS TO, a
dict or a list, which is the one thing a port can say that its row does not.

A container with no card of its own hands the port its row opened in the parent
down to all of its children: the fourteen columns of `cols` leave the single
`cols` port, which is what the document says.

`getPointPosition()` moves to `lib_graph.js`, shared with the treedb graph it
came from -- it is the same decision about where a hook's port sits, and the
camera module already exists because two toolbars drawing one control two ways
is not a detail.

## 7.23.20

**A JSON graph drew `cols` as a node of its own, and `cols` is one key of the
dict like `pkey` is.** The card in the middle of the graph held no data,
said nothing its parent's row did not already say, and pushed everything
below it one level down. 7.23.19 had made it worse by dropping the row too:
the key then existed ONLY as that separate card, so the topic's card no longer
listed one of its own keys.

The model is now the one the document has:

- **Every key is a row**, containers included. A container row shows what it
    is (`cols: [14]`) and nothing more -- what it holds is the cards, which is
    the part that has to scale. An array of a thousand dicts is one row and a
    thousand cards, never a thousand-row card beside them.
- **A container with no scalars of its own gets NO card.** It is not a thing,
    it is a LIST of things, fully described by the row that names it plus the
    edges to what it holds; its children hang from its parent. The root always
    keeps a card, or a document that is a plain list of records would have
    nothing to hang anything from.
- **A card-less container folds from its ROW**, where the chip now sits. That
    is where a tree puts the control, and it is the only handle those children
    have: the parent's header chip folds every branch it has, not that one.

`is_pure_collection()`, `has_branch()` and `count_branches()` are in
`json_view_helpers.js` with tests, including one built from the schema this
was reported against.

## 7.23.19

### Added

- **An ANCHOR: pick one element and every zoom leaves it in the middle.** In
    all three node viewers (`C_YUI_JSON_GRAPH`, `C_YUI_GOBJ_TREE_JS`,
    `C_G6_NODES_TREE`), from the same crosshairs button in each one's toolbar.

    Why it was needed: a graph that FITS on screen is unreadable at the zoom
    that makes it fit -- one topic's schema fits at 37%, where every card is
    grey texture -- and the zoom that makes it readable does not fit. So the
    useful view is always a fraction of the document, and WHICH fraction was
    nobody's decision: `1:1` translated to the layout's origin, a corner with
    nothing in it, and the reader then hunted for the node they had been
    looking at.

    Three states, because two could not say what a press does: `off`, `arming`
    (waiting for you to click the element you mean) and `on`. Both live states
    look pressed; only the waiting one takes a palette colour, because it is
    the one that needs you to do something next. An armed anchor TAKES the
    next node click -- before selection, before ports, before the popover --
    since letting the same press also do the graph's own thing would make
    picking a target a side effect of doing something else.

    A ZOOM re-centres; a PAN does not. `aftertransform` fires for both, and an
    anchor that also answered a drag would make the graph impossible to move
    while it is set, so the zoom LEVEL is what tells them apart: it changes on
    a wheel notch and never on a drag.

    The anchor is remembered by IDENTITY, not by node id: the JSON graph
    generates ids per build, so a fold or a refresh would otherwise drop it.
    It survives on the `path` there and on the `full_name` in the gobj tree; a
    target that is no longer drawn releases the anchor rather than leaving a
    button claiming to be locked onto something invisible.

### Changed

- **The node viewers open at ACTUAL SIZE, not fitted**, centred on the anchor
    if there is one and on the ROOT otherwise. Fitting answered "where is
    everything" when the question on opening is "what does this say".

- **A JSON card no longer lists the containers it already draws.** An array of
    dicts printed one `0: {13}` row per element, directly above the cards
    saying the same thing -- and an array of a thousand prints a
    thousand-row card nobody can read beside the thousand cards it duplicates.
    A card body is now exactly the SCALARS (what this node IS); what it
    CONTAINS is the edges, and the count moved into the header for the case
    where the body comes out empty.

## 7.23.18

**Highlighting a `true` made it HARDER to read than not highlighting it.**
On the graph view's amber match chip an orange boolean measured **1.80:1** and
a red number 2.98:1 -- in BOTH themes, because 7.23.17 had made the dark chip a
light one and dark inherited the light theme's oldest defect along with it.

No chip colour could have fixed it. `#FF8C00` is mid-luminance, so it reaches
at most **2.33:1 against any background that exists**, white included: the
ceiling is a fact of the colour, not of the surface. The colour had to move.

Orange goes to `#8C4D00` and blue to `#4359C6` -- 5% darker, same hue, and it
is what carries `null` over the line on the chip. Red and green were already
where they needed to be. **Every type now clears 4.5:1 on all five surfaces
this viewer paints**: the two light cards, the match chip, and the two dark
cards. Worst case in the whole matrix is 4.66:1, against 1.60:1 before 7.23.17
and 1.80:1 after it.

**And the graph stops deriving its dark colours from its light ones.** It
mixed the light colour with white, which is how one document was green in the
tree and a paler green in the graph, and how the amount of white became a knob
nobody could set: enough of it to read on a dark card washed the six types into
one pastel. The graph now carries two explicit palettes, and they ARE the
tree's CSS tokens -- so all three views of one document say green with the same
green.

## 7.23.17

**The JSON viewer read better in LIGHT than in dark, which is normally the
other way round.** Three fixes, one of them measured rather than eyeballed.

**The dark graph card was tinted with the hue of its own text.** The light
card is near-white (`#FBFBFB`) and lets saturated dark text carry the colour;
the dark card mixed 30% of the group's tint into the SURFACE, so green string
values sat on a green card. The `list` card was worse: a yellow tint at 30%
over `#2c3542` lands mid-luminance, a muddy olive where nothing contrasts with
anything -- its purple values measured **1.60:1**, against 11.48 for the same
values on the light card.

The surface now stays out of the hue on both themes, and the group's colour
lives in the border and header bar, which is where the light theme always put
it. 12% of tint is enough to tell a dict card from a list one and not enough
to fight the text; scalars brighten from 45% white to 60%, a point chosen
because past it red, orange and purple stop being tellable apart, which is the
only reason they are coloured. The dark header bar is mixed lighter so
near-black reads on it: **6.87:1**, which is what white gets on the light bar.

Worst contrast on a dark card goes from **1.60:1 to 4.74:1**, and most values
land between 5.7 and 10.2.

**The search highlight had no room to exist on a dark card.** Its amber
(`#7a5d00`) failed at both ends once the values brightened -- 2.52:1 under the
text, 2.34:1 over the card -- and darkening it far enough for the text makes it
invisible against the card. A match is now a LIGHT chip on both themes,
carrying light-surface text: the same flip the header bar already does. It
reads 11.18:1 against the dark card.

**A container row now says WHICH record it is.** An array of dicts carrying an
`id` is a list of records -- a topic's nodes, for instance -- and the row said
only `2: {15}`, so telling record 2 from record 9 meant opening all fifteen
fields of both. The row now carries the id beside the size, cut at 40
characters, shown open as well as closed: it is the row's label, and a label
that vanishes on expand makes the row jump and costs you the name of the thing
you just opened. Only a scalar id, because an `id` that is itself a dict is not
a name.

### Added

- **The viewer remembers which of its three views you read in.** It opened on
    the tree every time, however many times you switched to the graph. The
    choice is now kept in `localStorage` under one key for the whole library,
    because which view someone reads JSON in is a habit of the PERSON and not a
    property of the document.

    Precedence is host, then memory, then the tree. This is why the `view_mode`
    attr no longer declares `"tree"` as its default: as a default and as a
    host's explicit choice it was the same string, so nothing could tell *"show
    me the tree"* from *"I have no opinion"*, and a memory that cannot see the
    difference has to lose to both. An empty `view_mode` now means the second.

    Only a view the READER picks is remembered -- a mode a host pinned, or the
    tree we fell back to, would otherwise be written back as if somebody had
    chosen it.

## 7.23.16

**The scroll arrows disappeared the moment the toolbar shared its row.** A
`yui_toolbar()` alone in its row works: nothing competes for the width, so
nothing shrinks. Put a pinned control beside it -- the treedb graph's
`GRAPH_BACK_TOPICS` link -- and the arrows stop appearing while the items are
plainly cut off.

The toolbar is a flex item, and a flex item's `min-width: auto` resolves to
its CONTENT minimum. Inside, every `yui-horizontal-toolbar-section` is
`flex-shrink: 0; white-space: nowrap`, so that minimum is the full width of
the items. The toolbar therefore refuses to shrink: it keeps `width: 100%` of
the row, the pinned control pushes it out of the row, and the RIGHT arrow --
absolutely positioned at the toolbar's right edge -- ends up outside whatever
ancestor clips the view. The arrow was drawn all along; it was off-screen.
The scroll container never saw an overflow of its own either, so on a wider
toolbar both arrows simply stayed hidden.

`min-width: 0` on `.yui-horizontal-toolbar` lets it shrink to the space the
row actually has. Measured at 390px with a pinned back link: before, the
toolbar took 390px of a 390px row that also held a 50px button and the row
overflowed; after, it takes 340px and the right arrow lands inside.

## 7.23.15

**The long press says so when it crosses the line.** Deciding the press at
the RELEASE (`7.23.14`) costs exactly one thing: while the finger is down,
nothing tells you that letting go would now give you the menu rather than the
node's own action. A 15ms haptic tick at the 500ms mark tells you.

It is a NOTICE and not the decision -- the arbitration stays entirely in the
release, so a finger that buzzes and then carries the node away gets its drag,
exactly as if it had never buzzed. The tick only reports what the press is
worth at the moment it crosses the line, which is what a phone does for its
own long press. Where there is no vibrator (iOS Safari, a desktop)
`navigator.vibrate` is simply absent and this is a no-op.

## 7.23.14

**A finger could not move a node, and the browser was taking the gesture.**
G6 puts `touch-action: none` on its canvas and nothing on its HTML nodes,
which are ordinary DIVs layered over it. So a drag that started on a CARD
was a page scroll as far as Chrome was concerned: it let two `pointermove`s
through, decided, and killed the pointer stream with a `pointercancel`. The
node followed the finger for about 20px and stopped dead while the page slid
underneath. Measured, not guessed -- the pointer log ends at
`pointercancel` / `lostpointercapture` while the touch stream runs on to the
end of the gesture. `.graph-container` now refuses those gestures whole, and
the panels and the context menu keep `touch-action: auto` so a finger can
still scroll what is meant to be scrolled.

**One finger, three commands: the press is arbitrated at the RELEASE.** In
the treedb graph's edition mode a finger has to be able to move a node, act
on it, and open its menu -- and it did all of them at once. The long press
fired on a TIMER, 500ms after the finger landed, while `drag-element` was
already carrying the node: the menu opened over a card that then ran away
underneath it, and moving a node to a different place was not something the
gesture could express at all.

A timer cannot arbitrate a gesture, because at the moment it fires the
gesture is not over. So nothing decides until the finger moves or lets go:

    moved                -> drag       (the node followed the finger)
    still, let go fast   -> the element's own action
    still, held >= 500ms -> the context menu

The rule is `classify_press()` in the new **`press_arbiter.js`**, pure and
tested -- the module that talks to G6 keeps only the wiring. Its 10px slop
is not a taste either: it is the `dragstartDistanceThreshold` G6 gives its
canvas, so "still" means the same thing to the arbiter and to the drag.

Three more things the same press was doing:

- **The click that @antv/g makes out of the release.** `click` is not taken
    from the DOM: `onPointerUp` synthesises one from the pointerdown/pointerup
    pair. So the press that opened the menu went on to click what it opened
    the menu ON -- selecting that node, or dropping a selection of several.
    The three click handlers ask `consume_long_press_click()` first.

- **The browser's own menu**, which opens while the finger is still down, on
    top of ours. It is now refused for as long as there is a finger on the
    glass -- which costs the graph nothing, because G6 reads no `contextmenu`
    from the DOM at all, and costs the mouse nothing, because a mouse leaves
    no finger.

- **The releases of a PINCH**, each of which looked like the end of a press.
    The finger record is sticky now: two fingers mark the gesture until the
    last one goes.

The press also arms only on what the menu would agree to open on: the
plugin's `enable` predicate is now shared with the gesture, so a long press
on the empty canvas no longer swallows the click that clears the selection.

## 7.23.13

**The two selects of the treedb graph's toolbar speak the app's language.**
The layout one and the operation-mode one rendered their raw names --
`reading`, `operation`, `writing`, `edition`, `manual`, `dagre` -- in every
language, in every app. Not a missing key: a missing call. Neither went
through `t()` at all, so the Spanish console of a production node said
*"Modo de operación: reading"*, with the label translated and its value not.

Two things this cost, both worth knowing:

- **The option's `value` is set EXPLICITLY now.** An `<option>` with no value
    attribute answers with its own TEXT, so translating the label alone would
    have sent `"Edición"` to the FSM as the mode to enter -- a word no `switch`
    of this gclass knows. The mode select had never set one, and worked
    precisely because the label was the raw name.

- **The labels are literals, one `case` per name, not `t(name)`.** A
    consumer's `validate-locales.mjs` reads LITERALS: a variable key is
    invisible to it, so the app would ship without the entries and nothing
    would say so -- i18next answers an unknown key with the key itself, which
    is exactly the English word that was there before. With the literals in
    place the four consumers' validators demanded the nine keys, which is how
    this is kept honest.

**New keys for consumers: `reading`, `operation`, `writing`, `edition`,
`manual`, `dagre`, `antv-dagre`, `d3-force`, `force-atlas2`.** A host that adds
a layout of its own gets its name untranslated, which is what all of them got
until now.

## 7.23.12

**A toggle looks pressed, it does not change category.** The selection mode
button of `7.23.11` was painted with `color_active_state`, and the palette at
the top of `lib_graph.css` gives every one of its colours a MEANING: blue
creates, orange means pending changes, violet is undo/redo, red destroys. So
the toggle wore undo/redo's violet — two neighbouring buttons in the same
strip, the same colour, two different reasons — and, since its glyph is a
dashed outline rather than a solid silhouette, the whole state change was
carried in a hairline.

New `set_pressed_state()` / `pressed_state` (exported alongside the four colour
setters): an inverted neutral chip, `--bulma-text` on `--bulma-background`, so
it says what it says with no hue at all — the same reason the palette above it
is documented as colour-blind safe — and it cannot be mistaken for the hover
tint, which is a light wash of the same surface. Its `:hover` half is not
decoration: without it the hover rule would take a pressed button back and the
toggle would appear to switch off under the pointer.

## 7.23.11

**Multi-selection reaches a finger.** Both of its gestures hang off Shift --
shift+click adds a card, shift+drag draws the rubber band -- and a phone has
no Shift, so on one the selection could only ever be built one card at a time,
and the band not at all. There is no spare gesture to give them either: G6
binds panning and the band to the same plain drag, so one of the two has to
stand aside.

So Shift becomes a MODE. The edit toolbar carries a **selection mode** toggle
(a dashed marquee, next to `+`): while it is on, a tap picks a card and a drag
on the background draws the band, and panning is what stands aside. A button
rather than a heuristic, deliberately -- the toolbar says which of the two the
graph is listening for, and turning it off gives the camera back. It is not
device-specific: it spares a desktop reader the key just as well. Entering it
puts away the handles and ports of any node left OPEN, because those belong to
one node and this mode is about the set; leaving edition turns it off, and it
is not persisted.

Two things had to be right for it to work at all:

- The rubber band now refuses a drag that starts on a CARD
    (`enable: targetType === 'canvas'`). G6's default is a bare `true`, which
    does not look at what is under the pointer -- so with the band on a plain
    drag, dragging a card drew a band and moved the card at the same time. The
    same shape of defect as `7.23.10`'s pan, one behaviour further along.
- The button's state is carried in what `getItems()` returns, not only pushed
    onto the element afterwards. This toolbar is rebuilt whole -- a fold on a
    narrow container, a language change -- and the rebuilt DOM is not there yet
    when the rebuild returns, so a button told afterwards came back OFF while
    the graph was still listening for a selection.

**New key for consumers: `selection mode`.**

## 7.23.10

The treedb graph's edition mode: three things that made a group move look
like a broken one. Found where they always are, by measuring the graph
before and after a drag instead of watching it.

- **Dragging a card also PANNED the canvas.** Edition's `drag-canvas` is
    configured with an `enable` that gives way to Shift (the marquee's
    gesture), and an `enable` REPLACES G6's default -- which is the
    `targetType === 'canvas'` test, the one thing that keeps panning off a
    node drag. Without it both behaviours ran on the same gesture: the card
    followed the pointer AND the camera followed it too, so the card moved at
    twice the pointer and the whole graph slid underneath it. Measured: a
    150px drag moved the card 255px and every other card 105px. With a
    SELECTION it reads as the selection moving at random, which is how it was
    reported -- and the saved result was right all along, because a pan
    writes nothing. Both halves of the condition are stated now.

- **Undo never lit on a graph entered through the mode selector.** The
    history plugin was installed at one MOMENT -- the arrival of the last
    topic of the load -- and only if the graph was in edition right then.
    Reaching edition afterwards, which is the ordinary way (the graph opens
    in reading, the selector is next to it), left the graph with no history
    at all: dead Undo and Redo buttons that never even lit, and a
    `history_pause()` with no `beforeAddCommand` to answer. What still lit
    was Save, from `mark_graph_dirty()` -- which is exactly the report: a
    move offers Save and not Undo. The plugin follows the MODE now, so both
    ways in give the same graph.

- **A click on the background made the graph dirty.** G6's `brush-select`
    also keeps the `selected` state, and on EVERY canvas click it rewrites
    the state of every node and every edge, whether or not any of them
    carried it -- behind the gclass that owns the selection, and outside the
    history pause with which that gclass sets and clears it. The history
    recorded the redraw as a command whose `original` and `current` are
    identical: an undo entry that undoes nothing, and a lit Save on a graph
    nobody had touched. New `g6_brush_select_owned.js` keeps the band and
    drops the bookkeeping; the selection still clears on a canvas click,
    through `EV_CANVAS_CLICK`, where this gclass has always cleared it.

## 7.23.9

The G6 graphs on a phone. They have always DRAWN correctly on one; what
they could not be was operated. Five things, found by measuring a real
touch context rather than by reading the CSS.

- **Pinch to zoom, in all three graphs.** There is no wheel on a phone, and
    `zoom-canvas` binds the wheel and nothing else, so the only zoom was the
    toolbar's `+`/`−`. G6 does ship a pinch recogniser, but opting into it
    (`trigger: ['pinch']`) REPLACES the wheel — its `bindEvents` is an
    `if/else` — and its `PinchHandler` keeps its instance and callback list in
    statics, so on a page with two graphs the second registers against the
    first one's emitter: pinching graph A zooms both, pinching graph B does
    nothing. New `g6_touch_gestures.js` recognises the gesture per graph and
    registers a `zoom-canvas` that keeps the wheel, the same way
    `g6_drag_canvas_touch.js` already replaces `drag-canvas` — so every graph
    gets it with no change to its behaviors list.

    With it, the guard our `drag-canvas` replacement had dropped:
    G6's own `onDrag` refuses to pan while `PinchHandler.isPinching`, and
    ours only checked `isDragging`. Free of charge while nothing answered the
    pinch; a canvas panning out from under the zoom the moment one did.

- **A long press opens the context menu.** It never could: G6 does not read
    the DOM's `contextmenu` event at all — its `BehaviorController`
    SYNTHESISES the event from `pointerdown` with `button === 2`, so the menu
    was a right click and only a right click, on every platform. The press
    re-emits G6's own forwarded event under the name the plugin listens for,
    so `getItems(e)` and `enable(e)` see exactly what a right click gives
    them — including the port under the finger, which is what tells the port
    menu from the node one. The tap that ends the press is swallowed in the
    capture phase, or the plugin's own document listener would close the menu
    the press just opened.

- **`operation` mode could not pan or zoom.** Its arm of the `switch` in
    `configure_behaviour` left `behaviors` empty while `reading` and `writing`
    next door both fill it. On a desktop the toolbar still zoomed and nothing
    panned; on a phone, where the gestures ARE the camera, the graph was a
    picture.

- **Touch targets, everywhere a finger has to land.** Sized off
    `(pointer: coarse)`, so nothing changes for a mouse:

    - Node resize handles were **8×8**, eight of them. Now a 14px mark in a
      44px hit box, and the CORNERS only — eight fingertip-sized boxes around
      a 90px node overlap into one blob, and a corner resizes both axes
      anyway.
    - `node properties` and `delete node` were two 28px circles **4px apart**;
      a fingertip covered both, with the destructive one underneath. 44px and
      12px apart.
    - A port's hit area was its radius plus a flat `+4` in WORLD units — a
      different target at every zoom, and 5 screen px at the 50% a phone lands
      on after fit. It is a screen measurement converted to world now.
    - Popover controls (a colour, a radius, an id) were 25-30px tall. 44, at
      16px — under which iOS Safari zooms the page on focus and never zooms
      back. Context-menu rows too, in CSS.

- **The floating toolbars fold.** They are drawn INSIDE the canvas, one on
    each edge; on a 356px-wide phone canvas the two of them took a third of
    the drawing area and stood on top of the nodes. Under 480px of container
    they collapse to a single button, and the edit strip is removed rather
    than emptied. Above it, nothing changes: the desktop toolbar never grows
    a button it does not need.

## 7.23.8

- **The lazy tree's global fold moves left too.** `7.23.7` put it ahead of the
    find box in both GRAPHS and left the tree viewer's own toolbar as it was,
    with the pair on the right past the view switch — so switching from tree to
    graph moved the same two buttons across the row. They lead the row in all
    three now.

- **fix: neither graph's find box had a clear (✕).** The tree viewer's has had
    one since it was written; both graph find boxes were built by hand without
    it, so a term could only be removed by selecting it and deleting. Both are
    materialised and given `attach_clear` now — clearing dispatches a synthetic
    `input`, which goes through the same rate-limited handler and fires
    `EV_FIND_NODES` with an empty term, so the box, the highlight and the match
    count clear together.

    Reported on a phone, where it is worst: there is no keyboard shortcut to
    fall back on.

## 7.23.7

- **The two folds are two different things, and now they sit in two different
    places.** `7.23.6` put the GLOBAL fold on the right in both graphs, which
    was the wrong half of the problem. The arrangement is:

    - **Global expand/collapse: leftmost in the toolbar**, ahead of the find
      box. It is not a camera control and not a per-node one; it opens the
      whole document, so it leads the row.
    - **Per-node fold: on the RIGHT of the card's own header**, last, where the
      gobj tree has always put its `+N` / `−`. A spacer of the same width on
      the left keeps the label centred on its own axis instead of drifting by
      the width of a chip only some cards have.

    The JSON graph had the chip on the LEFT of its header, which is the one
    place a reader compares it against the gobj tree card sitting in the next
    chapter.

## 7.23.6

- **The fold pair sits on the RIGHT in both graphs.** `7.23.4` gave the gobj
    tree and the JSON graph the same drawings but left them in different
    PLACES: the JSON graph had expand/collapse past its layout picker on the
    right, the gobj tree had them in the middle of the camera cluster. Same two
    buttons, two positions, one console showing both.

    Right is where they belong, and not only for the sake of matching: the
    middle is the CAMERA. The fold pair changes the document, not the view of
    it, and sitting between `1:1` and refresh it read as two more camera
    buttons. Both toolbars are now camera + refresh in the centre, layout
    picker + fold on the right.

## 7.23.5

- **`C_YUI_TREEDB_GRAPH` auto-registers its engine.** It creates a
    `C_G6_NODES_TREE` child BY NAME, so without that gclass the view builds
    fine, the child does not, and the failure lands as *"GClass not
    registered"* from inside a component the host never named.
    `register_c_g6_nodes_tree()` is idempotent now, so an app may still
    register it itself, in either order — the same arrangement `C_YUI_JSON`
    makes for `C_YUI_JSON_GRAPH`.

- **The demo can finally show the treedb graph** (`test-app`), which mattered
    more than it sounds: it is the component the other two graphs borrow their
    camera vocabulary from, and it was the one graph nobody could see there.
    It was missing because it is the one that needs a BACKEND — it does not ask
    its parent for data like the topic table, it calls `gobj_command()` on a
    `gobj_remote_yuno`.

    So the demo grew one: `C_DEMO_BACKEND`, a remote yuno with no wire under
    it. Three things about that protocol are worth knowing, and each cost a
    run to find: `mt_command_parser` must return **0** (a non-falsy return is
    read by the caller as an error string); the answer travels as
    `EV_MT_COMMAND_ANSWER` with a `command_stack` pushed by
    `msg_iev_push_stack`, which is how the caller knows which command it is
    reading; and it must be **posted**, not sent, because `gobj_command()` runs
    inside the caller's own action.

    A note for anyone writing a treedb schema by hand: the engine classifies a
    topic by counting hooks and fkeys — hooks but NO fkeys makes it
    `extended`, and `draw_link` draws no edge to an extended parent, silently,
    because that is not an error. The demo's first schema had exactly that
    shape: every node appeared and not one edge did.

## 7.23.4

- **Every graph's camera is built in ONE place** — new module
    `yui_graph_camera.js`. `7.23.3` unified the JSON graph against the treedb
    graph and stopped there; the gobj tree (**Frontend view**) still had the
    whole old vocabulary, which is exactly how it got there in the first place:
    two files cloned from one, drifting separately. Now neither owns a camera —
    they ask for one.

    Frontend view changes three drawings: actual size from a bare magnifier to
    the written `1:1`, fit from `yi-arrows-to-eye` to `yi-fit`, and fold from
    `yi-eye` / `yi-eye-slash` to the chevron pair. The eye was the worst of the
    three — it means *show/hide*, which is a different idea from *open/closed*,
    and the chevrons are what the lazy tree viewer's own toolbar already used.
    It also gains the zoom readout, on the same `aftertransform` hook, so the
    wheel moves the number there too.

    The module is deliberately not the whole toolbar: it returns the camera
    items, the fold pair and a refresh item, and each graph arranges them with
    whatever else it has (a layout picker, a find box). What is shared is the
    vocabulary, not the layout.

## 7.23.3

- **One action, one drawing: the JSON graph's camera speaks the treedb graph's
    vocabulary.** Two buttons were a different picture for the same thing in a
    sibling view — the worst thing an icon can be. `EV_ZOOM_RESET` was a bare
    magnifier and is now the WRITTEN `1:1`, for the reason the treedb graph
    already gives: the action is `zoomTo(1)`, actual size is written in every
    editor that offers it and never drawn, because there is no glyph for it.
    `EV_CENTER` was `yi-arrows-to-eye` and is now `yi-fit`, the same corner
    brackets the SVG sprite draws for `g6-icon-fit`.

    The **zoom readout** comes with them, and it is not decoration: without it
    `1:1` is a jump to a value nobody was told. It hangs off G6's
    `aftertransform`, the one hook that also covers the WHEEL — a camera change
    that passes through no action of ours, so patching the text from each zoom
    action would have left the readout lying after every notch.

    New icon in the set: `yi-fit`. No new i18n keys — `zoom level`, `auto fit`
    and `actual size` were already there, being the treedb graph's own.

## 7.23.2

- **The JSON popups of a treedb topic are WINDOWS on a laptop.** The schema
    sheet and the cell-JSON sheet were modals, which is the wrong shape for a
    document you read *while* looking at the table it came from: a modal cannot
    be moved, cannot be resized, cannot be maximised, and it darkens exactly the
    rows you opened the cell from. Both go through one presenter now — a
    floating `C_YUI_WINDOW` (movable, resizable, maximise, position remembered)
    on a laptop, and the modal sheet unchanged on a phone, where there is no
    room to arrange anything and the sheet already carries the shell's Escape
    and Back.

- **The JSON graph offers a choice of layout**, the way the gobj tree does:
    `vertical tree` (this gclass's own, which sizes each level from the real
    card widths), `dagre top-down` and `dagre left-right` — the last one being
    the house direction for reading a topology, and much better use of the
    width on a wide, shallow document. `EV_CHANGE_LAYOUT {layout}` moves the
    layout AND the edge type together, because a vertical layout with
    horizontal cubics draws every edge the wrong way round.

    `compact-box` was tried and left out: it lays out from a fixed node size,
    and an `html` card is nothing like it — every card landed on top of the
    next. A layout that draws the document unreadable is worse than one option
    fewer.

- **fix: closing a JSON popup logged two errors.** `Destroying a RUNNING gobj`
    for the graph child, then `gobj NULL or DESTROYED`. Two causes, both about
    ORDER:

    `gobj_destroy()` destroys the children BEFORE calling `mt_destroy()`, so
    `C_YUI_JSON` tearing its graph child down there arrived after the framework
    had already destroyed it — while it was still running. The teardown moved
    to `mt_stop()`, where everything is still whole; the child's life is now
    exactly the viewer's running state, and a switch back to the graph rebuilds
    it through the same lazy path a first entry takes.

    And `C_YUI_WINDOW.close_window()` calls `on_close` and THEN stops and
    destroys itself, so a host that also destroys the window destroys it twice.
    The ✕ path is the window retiring itself; the host drops its reference and
    keeps its hands off.

- New i18n keys: `layout`, `vertical tree`, `dagre top-down`,
    `dagre left-right`.

## 7.23.1

- **fix: the per-node fold handle was invisible on a phone.** `7.23.0` drew it
    as a bare `▾`, and at the zoom that fits a document on screen a glyph is a
    couple of pixels of ink — reported as "I do not see the per-node
    expand/collapse". It is now the same **filled chip the gobj tree** already
    draws (`render_toggle_html` in `c_yui_gobj_tree_js.js`): background, border,
    radius, and `+N` folded / `−` open instead of a triangle. At the same 4×3
    pixels a chip is still a visible blob where a glyph is nothing, and `+N`
    carries the count of what is hidden. One library, one idiom for the same
    control.

    Measured at 390px in both: the gobj tree's own chip renders at exactly the
    same 4×3 — so this was never about the JSON graph scaling worse, only about
    what survives being drawn that small.

## 7.23.0

- **Every non-leaf card in the JSON graph folds on its own.** `7.22.0` gave the
    graph the toolbar pair, which is all-or-nothing; a graph you can only open
    whole or close whole is not navigable. Each card that HAS a branch now
    carries a handle in its header — `▾` open, `▸ N` folded, where N is what
    goes with it — and a leaf gets a spacer instead, so labels stay on one axis
    and a handle never appears where it would do nothing (`EV_TOGGLE_FOLD
    {path}`). A single toggle does NOT refit the camera: folding one branch is
    a local edit of the picture, and refitting would throw away where the
    reader was looking. The toolbar pair, which changes everything at once,
    still refits.

    The handle is delegated from the canvas mount in the **capture** phase and
    over four event types. Capture because the card is an `innerHTML` string —
    nothing can be bound to it directly — and G6 binds on the node element
    below, so a bubble-phase listener runs after G6 has already decided. Four
    types because G6 does not use the DOM `click` at all: it assembles its own
    from the pointer sequence, so swallowing `click` alone left the fold
    working and the card ALSO reporting an item click. Measured by
    instrumenting the mount, not guessed.

- **fix: `7.21.0` made a graph click an FSM error in every host.** It had
    `C_YUI_JSON` republish the graph child's `EV_JSON_ITEM_CLICKED` "so the host
    has one contract", which gets the framework backwards: the viewer is a
    CHILD of its host and subscribes it to everything it publishes, so a new
    output event is a new MANDATORY declaration in every host's FSM. None of
    the six gclasses that mount this viewer asked for node clicks, and every one
    of them answered a click on a graph card with *"Event NOT DEFINED in
    state"*. The event stops at the viewer now. A host that wants node clicks
    mounts `C_YUI_JSON_GRAPH` itself — that gclass publishes them, and a host
    that mounts it has declared them.

## 7.22.0

- **`C_YUI_JSON_GRAPH` gets a find box and expand/collapse.** The graph had
    zoom, centre and refresh — five ways to move the camera and none to find
    anything or to make the picture smaller. A graph of a real document is
    mostly cards nobody is looking at, and the only way to locate a key was to
    read every one of them.

    **Find** (`EV_FIND_NODES {text}`, rate-limited at 250ms) highlights every
    matching row, outlines the card it is in, and SAYS how many matched. It does
    not move the camera: a find is a way of reading what is on screen, and a
    viewport that jumps on every keystroke is unusable — the count is what tells
    you whether there is anything to look for elsewhere, and it shows `0` rather
    than hiding, because a graph that did not move looks the same whether
    nothing matched or the match was already in view. A complex value is matched
    in its OWN card, never through its `{3}` summary, or every ancestor of every
    hit would light up.

    **Expand/collapse** (`EV_EXPAND_ALL` / `EV_COLLAPSE_ALL`) folds every card
    but the root and marks each cut with `▸ N`. A cut that is not marked reads
    as a document that ends there — the same rule the lazy tree follows for a
    `__collapsed__` sentinel. The badge is a glyph and a number on purpose: the
    card is an `innerHTML` string, where a word could carry no i18n key and
    would sit there in English forever.

    The highlight is baked into the card's markup and NOT set as a G6 node
    state: the key shape of an `html` node is a DOM element and G6 paints no
    state style on it, so `active` would select correctly and show nothing —
    the same silent failure the amber focus had until `7.3.0`.

    `register_c_yui_json_graph()` needs the i18n keys `search`, `matches`,
    `expand all` and `collapse all`.

- **fix: `7.21.0` left the toolbar with a search box that vanished and no way
    to scroll.** Letting the search shrink freely did make everything fit on a
    phone, and the cure was worse than the overflow: the box collapsed to 58px
    — the magnifier and no room to read what you typed — and, because nothing
    overflowed any more, `yui_toolbar` stopped offering its scroll arrows, so
    the row had no way to show you anything else either. Worse, the fix was
    only apparently working: with `min-width: 0` on the section the box kept
    its own floor and was painted UNDERNEATH the buttons. The search has a
    floor now (`11rem`) and neither section shrinks below its content, so the
    toolbar overflows honestly and scrolls, which is the state `yui_toolbar` is
    built for.

## 7.21.1

- **The view switch reads `text · tree · graph`.** Requested order; the row now
    goes from the flattest reading of the document to the most structured.
    The order of the row is not the order of arrival: the viewer still OPENS on
    the tree (`view_mode` default), the tree just sits in the middle now.
    `EV_SET_VIEW_MODE` with no mode advances along the same list, so its cycle
    follows.

## 7.21.0

- **`C_YUI_JSON` shows the same document as a GRAPH.** Third view, after the
    lazy tree and the raw text, and the three answer three different questions:
    the tree *where is this value and what is around it*, the text *what does
    this document say, verbatim*, the graph *what shape is this*. It hosts a
    `C_YUI_JSON_GRAPH` child (AntV/G6) — the component that already drew JSON
    as a hierarchy — so nothing about that drawing is new; what is new is that
    you no longer have to leave the viewer to get it.

    `view_mode` takes `"graph"`, and the switch is now one button per view with
    the current one marked. Three views do not fit a toggle: a cycling button
    cannot be aimed, and reaching the graph from the tree would mean passing
    through the text and rebuilding it on the way. `EV_SET_VIEW_MODE` with no
    mode still advances one step, which is what the old toggle did when the
    list was two long.

    The child is built on FIRST entry and never in `build_ui`. `register_c_yui_json()`
    auto-registers `C_YUI_JSON_GRAPH`, the same arrangement
    `C_YUI_TREEDB_TOPIC_WITH_FORM` makes for this gclass — and
    `register_c_yui_json_graph()` is idempotent now, so an app may still
    register it itself, in either order. It republishes the child's
    `EV_JSON_ITEM_CLICKED` under its own name, so a host has one contract and
    never has to know the child exists.

- **fix: the graph body needs a DEFINITE height, not a minimum.** Found while
    building the above, and it is the kind of thing only a browser tells you.
    The tree and the text push their own height; a canvas pushes none, so in a
    host that does not constrain the viewer the chain of `height: 100%` down to
    G6's container resolved against `auto` and the graph came up **1061×2** — a
    hairline. `min-height` does not fix it: a percentage height does not
    resolve against a box sized by a minimum, and the container stayed at 4px,
    its two borders. `height: 24rem` with `flex: 1 1 auto` does: a floor in an
    unconstrained host, and a constrained one still wins.

- **fix: at 390px the toolbar pushed every button off the edge.** The search
    box took 294 of 320 visible pixels because nothing told it to yield, and
    with a sixth button the whole right section sat outside, reachable only by
    scrolling the toolbar — with the view switch the first thing to go. The
    search yields now (`flex: 1 1 auto; min-width: 0`) and the buttons keep
    their size; the title goes `is-hidden-mobile`, being the one thing a host
    usually repeats in a dialog header or a card heading. A narrow search box
    still accepts what you type; a button past the edge does nothing.

## 7.20.1

- **fix: `7.20.0` made `tree view` a key no validator could demand.** The view
    switch set its label with `t(key)` where `key` was a ternary, so the string
    `"tree view"` never appeared inside a `t(…)` call. Every consumer app's
    `validate-locales` scans for `t("literal")`, so it saw `text view` (spelled
    out in the button spec) and was blind to its twin — and a key nothing
    demands is a key that goes missing, after which i18next answers with the
    key ITSELF: the button would read lower-case `tree view` in every language
    and never change. Exactly the invisible failure the validator exists to
    catch, introduced in the same release that added the keys.

    Both literals are spelled out now. Found by app A's validator on the
    range bump — the first consumer that had not been handed the keys already.

## 7.20.0

- **`C_YUI_JSON` shows the same document as raw text.** The viewer had one way
  to read a document — the lazy tree — and a tree is the wrong shape for some
  of what people do with JSON: read it as it is written, take a slab of it,
  find a string with the browser's own Ctrl+F. A toolbar switch now turns it
  into a `JSON.stringify(…, 4)` dump of the working document, four characters
  per level like every other indentation here; the `view_mode` attr
  (`"tree"` | `"text"`, default `"tree"`) lets a host open straight into it,
  and `EV_SET_VIEW_MODE {mode}` moves it at runtime — with no mode it toggles,
  which is what the button sends.

  Nothing in the text view is lazy: it prints what the client currently holds,
  `__collapsed__` sentinels included, because that is honestly what it has.
  Expand a branch in the tree and the text grows with it. Over 2M characters
  the dump is cut and the cut is announced, the same guard the tree has had
  against an accidental expand-all.

  Search and expand/collapse hide with the tree — they act on tree ROWS and
  have nothing to act on here. Copy stays.

  Long lines scroll sideways inside the viewer rather than wrapping: in a raw
  dump the indentation IS the structure, and a wrapped continuation line
  restarts at column 0 and lies about the depth of everything under it — on a
  phone that is most of the document. The `<pre>` is `max-content` wide so the
  scroll range actually exists; a plain block takes the container's width and
  its text spills out of a box that reports no overflow, leaving the tail of
  every long line unreachable.

  New i18n keys for consumers: `text view`, `tree view`,
  `text truncated; collapse some branches`. New icons in the set: `yi-code`,
  `yi-sitemap`.

## 7.19.4

- **fix: an action route came back to the MOUNT, not to where you were.** With
  `redirect: "back"` or `"none"` the shell restores the previous resting route
  — and it read that off `stages.main.active_route`, which is the route the
  view is DECLARED at. Under a `C_YUI_NODE` tree everything below that is
  subpath the node owns, so switching the theme from a graph five levels down
  answered by landing on the workspace root, position gone. Reported on a
  treedb graph; the same held for every other action route an app declares —
  preferences, the site map, the dev tools.

  It restores `current_route` now: the same route WITH its subpath, which is
  what a deep link resolves and therefore what can be restored. That attr is
  only ever written for a RESTING route — an action returns before that line —
  so it cannot be an action route itself.

  An app whose views are all declared routes never saw this, which is why it
  took a node tree to surface it.

## 7.19.3

- **fix: `7.19.2` made the record popover unreadable too.** Its re-enable list
  named four popover classes and missed `g6-node-detail` — the one that exists
  ONLY to be read, and the likeliest thing in the whole graph an operator wants
  to copy out of. Caught by measuring the computed `user-select` on the real
  popover instead of trusting the list.

  The list is now every class `create_popover_base()` is called with, and says
  so, because a new popover that forgets to join it is unreadable in a way
  nothing reports.

## 7.19.2

- **fix: shift+clicking a card also smeared a text selection across the
  graph.** Shift+click is the browser's own *extend the text selection*
  gesture, and these cards are DOM — so the moment `7.16.0` gave that gesture a
  meaning here, marking three nodes also painted their labels blue, and the
  wash stayed until the next click somewhere else. The canvas is a canvas:
  nothing in it is prose, so it is `user-select: none` now.

  Except what IS there to be read or typed into: the popovers this gclass
  appends to the same container carry record data an operator may well want to
  copy, and inputs need a caret. Those keep it.

  One CSS rule on the container rather than a property in every card's inline
  style — a treedb graph is two hundred of them, and the html is rebuilt on
  every repaint.

## 7.19.1

- **fix: `1:1` was a dead button.** It fired nothing at all — no event, no
  trace line. G6's toolbar calls `onClick` only when the PRESSED element's own
  class list contains `g6-toolbar-item`, which is why its own CSS gives the
  icon `<svg>` `pointer-events: none`. The text glyph `7.15.0` introduced had
  no such rule, so a real click landed on the `<span>`, the class did not
  match, and nothing happened.

  It survived a live check because that check clicked it the only way that
  works: `element.click()` from a page script dispatches on the element you
  named, so it reached the item div and did what a mouse never could. A press
  goes where the pointer is; a scripted click goes where it is told.

- **fix: the minimap floated into the middle of the graph in full screen.**
  `createPluginCanvas` turns `position` into `left`/`top` in PIXELS, once, from
  the canvas size at creation. The container then grows — full screen, a window
  resize, a panel closing — and the minimap stays at the `top` it was given:
  measured going full screen, `top` was still `511px` over a container that had
  become 768 tall, which put it halfway up the left edge, on top of the graph
  it is there to explain.

  `containerStyle` is merged after those pixels, so `top: auto` + `bottom` is a
  real anchor the browser keeps for every size the container ever takes. It is
  also inset 12px rather than flush against the edge.

- **fix: the minimap follows the theme.** G6's default container is `#fff` with
  a `#ddd` border in BOTH themes — over a near-black canvas, the brightest
  thing on screen. Same for the viewport mask, washed in black and invisible
  over a dark minimap: it is a link-coloured outline now, which reads on both.

## 7.19.0

- **feat: the two decisions a runtime-opened tab costs its url, in one place
  (`yui_tab_routes.js`).** Both consoles in this family have a workspace whose
  tabs the operator opens — `/<ws>/<home>/<id>` — and both had to answer the
  same two questions in their own `c_app.js`. One of them answered the first
  one wrong for as long as nobody reloaded on a deep route.

  **`yui_tab_split_subpath()`** is the one that bit. On a cold load the tab's
  route does not exist yet — it is registered when the tab is opened — so the
  shell resolves only as far as the workspace home and hands the WHOLE rest
  over as the subpath: `<id>/<tail>`, not `<id>`. Reading all of it as the id
  matches nothing, and falling back to the first tab answers a reload with
  somebody else's default. It hides well: a bare tab route survives, because
  there the subpath IS the id.

  Only the id segment is decoded, and that is not a detail: these ids are
  composite (`<node>`+`0x1F`+`<yuno>`, `<conn>`+`0x1F`+`<treedb>`) and travel
  percent-encoded, so decoding the whole tail first would turn an encoded slash
  inside an id into a separator.

  **`yui_tab_position_plan()`** is the one both already had right, moved here
  from the treedb browser with its tests: a tab's nav item is a fixed route, so
  the position inside it is replayed when the tab is entered AGAIN — and
  arriving at the root of the tab you were already in is the way out of what
  was open, not a return to it.

  **The wiring stays in the hosts.** One restores on its transport's
  `EV_ON_OPEN`, the other normalizes the route as it arrives, and both are
  right about when their own tabs become real. What was shared was the
  deciding, and that is what moved.

## 7.18.3

- **fix: and the focus was being taken away again right after.** Focusing the
  canvas on pointerdown is not enough on its own, which a probe made plain: the
  press DOES focus it, and then the browser runs its own focus handling for the
  mousedown — after ours — and a card is not focusable, so it moves the focus
  to `<body>`. The graph went deaf immediately after the click that selected
  something, which is the worst possible moment for it.

  It is put back on `focusout`, and **only when the focus goes nowhere**
  (`relatedTarget` null). A focus moving to a real element — the find box, a
  dialog, the next tab stop — is the user leaving, and is left alone.

  The `click` listener 7.18.2 added is gone: it never fired. Selecting repaints
  the card between the press and the release, so the element the mouseup lands
  on is not the one the mousedown started on and no click is generated at all.

## 7.18.2

- **fix: 7.18.1 put the focus back on the wrong canvas.** A G6 graph stacks
  **four** canvases and gives every one of them a `tabIndex`, so
  `querySelector("canvas")` finds a focusable element that receives nothing:
  only the MAIN layer carries the listeners, and it is the only one G6 leaves
  with pointer events (`configCanvasDom` sets `pointerEvents: none` on the
  rest). Focusing the wrong one looks exactly like focusing the right one and
  delivers no key. It now picks the layer by that property.

  The listener also moves to the **capture** phase and is added on the `click`
  as well as the press: the cards are DOM and may stop a press from bubbling,
  and the browser does its own focus handling on mousedown — after ours — which
  sends the focus to `<body>` when what was pressed cannot take it. A card
  cannot.

  Both were found by measuring instead of reasoning: a probe reporting
  `document.activeElement` and every keydown said `BODY` after a card click and
  showed the Escape arriving at the document with nothing focused. 7.18.1 was
  the right diagnosis of the wrong half.

## 7.18.1

- **fix: after clicking a node, the keys did nothing.** The keyboard reaches
  the graph through G6's canvas, which is the element carrying a `tabIndex` —
  and a card is a DOM element INSIDE the container, so clicking one takes the
  focus off the canvas. Select two nodes by clicking them, press Escape, and
  nothing happened: the most ordinary way there is to reach for that key.

  Found on the deployed app, and only because the test that caught it asked two
  questions instead of one — *did the ring clear?* as well as *did the button
  follow?* The button was right all along; what never arrived was the key. A
  test that had checked only the button would have blamed the button.

  Every pointerdown inside the graph now puts the focus back on the canvas,
  except on what is there to be typed into — the popovers this gclass appends
  to its own container carry inputs, and stealing their focus on pointerdown
  would make them impossible to fill in.

- **fix: full screen is only left when it was entered.** `Escape` asked the
  plugin to exit whether or not anything was in full screen. Harmless as it
  stood (the plugin checks `document.fullscreenElement` and returns), but this
  moved from a listener into an ACTION in `7.17.0`, where anything thrown takes
  the rest of the key with it.

## 7.18.0

- **feat: zoom to the selection.** `fit` gives back the whole graph; with a
  selection there is now the same action for the part of it you are working
  on — a button in the camera group of the toolbar, next to `fit`.

  Its icon is the `fit` brackets **with a marked object inside**, drawn rather
  than borrowed from an icon set: the two sit side by side and are one action
  at two scopes, so they have to read as a family. It appears **only in
  edition**, because that is where a selection can exist and a button that can
  never be enabled is furniture rather than a control, and it is **disabled
  while nothing is selected** — toggled on the element, not by re-rendering the
  toolbar, which would drop every other button's disabled state each time a
  card is ticked.

  The camera move is computed rather than delegated: `fitView()` fits the whole
  graph and has no subset form. The bounds are measured off the elements
  themselves, so a card's real size is what is used and not an assumed one, and
  the zoom is clamped to the graph's own `zoomRange` — the only limit here that
  is not invented. A selection of one card filling the viewport is not a bug:
  that is what zooming to it means, and it is what every editor offering the
  action does.

  **New key for consumers: `zoom to selection`** (a tooltip).

## 7.17.0

- **feat: the selection gets the three keys it was missing.** `7.16.0` gave the
  graph a selection and left it reachable only by pointer. **Esc** clears it,
  **ctrl/cmd+A** takes every node, and **Delete** / **Backspace** deletes it.

  **The delete asks the same question the per-node icon asks**, built by the
  same function rather than a second copy of it: the record's key when it is
  one, the count when there are more, and then the two lines that are actually
  at stake — *N children will be UNLINKED, not deleted*, *it will be detached
  from M parents* — where over a set the numbers are the **sums**. These views
  delete with `force`, so someone pressing Delete over twelve cards has to read
  the eleven children they are about to detach. **No new keys**: this is the
  sentence `7.10.0` already defined, and the single-node path now reads it from
  the same place, so the two cannot drift. The question has no icon to hang
  off, so `show_confirm_popover` learns to centre itself in the graph when it
  is given no anchor — which also replaces a silent `return` on a missing one.

  **The keys reach the graph only while the graph has FOCUS**, G6 giving its
  canvas a `tabIndex`. That is not a detail: it is what keeps `ctrl+A` typed in
  the find box a selection of the text and not of every node in the treedb, and
  it comes for free rather than from a list of element types to ignore.

  They arrive as `EV_KEY_DOWN` and the action decides, so a key is as visible
  in the `machine` trace as a click. The two full-screen keys move into that
  action with them — they were the reason a keydown listener existed at all,
  and they were wired straight to the plugin from the callback, which is the
  one thing this gclass asks every other gesture not to do.

## 7.16.0

- **feat: several nodes can be selected, and they move together.** A treedb
  graph could be rearranged one node at a time and no other way. In **edition**
  mode there is a selection now: **shift+click** adds a node or takes it out,
  **shift+drag on the canvas** is a rubber band, dragging any selected node
  moves the whole set, and a click on the canvas clears it.

  The group move costs nothing to implement and that is the point of how it is
  wired: **G6's `selected` element state IS the selection**, because
  `drag-element` decides what a drag moves by asking the graph for it
  (`getElementDataByState('node', 'selected')`). A set kept anywhere else would
  be a second truth the drag never consults — the ring would say five and one
  would move. G6 also batches the move, so a group drag is **one** history
  entry, not one per node, and `save_geometry` already writes one `__graphs__`
  record per topic, so forty nodes cost the same writes as one.

  **The ring is painted into the card's own html, and it had to be.** A state
  style paints on a node's KEY SHAPE, and every node here is an `html` node
  whose key shape is a DOM element — the same reason the amber highlight had
  never appeared before `7.3.0`. Turning on `brush-select` and nothing else
  would have selected correctly and shown **nothing**: the identical silent
  failure, one release later, in a new place. The ring is blue and drawn
  OUTSIDE the amber halo so a node that is both a find match and selected wears
  both, and one function composes them (`ring_shadow`) — before it, each
  repaint wrote its own flag and erased the other's, which was already a latent
  bug between the find and the click selection.

  **The gesture is G6's, the result is an event.** `brush-select` carries an
  `onSelect`, so the rubber band sends `EV_BRUSH_SELECT` with the ids it
  enclosed and the action does the work — a marquee shows up in the `machine`
  trace like everything else. Shift+click is deliberately **not** G6's
  `click-select`: this gclass already owns `EV_NODE_CLICK`, and a second
  selection owner living outside the FSM is how the two end up disagreeing
  about what is selected.

  Panning gives way while Shift is held (`drag-canvas` takes an `enable`
  predicate) or the canvas pans under the rubber band; G6's own docs warn that
  the two gestures cannot both be a plain drag.

  **A marquee selects, it does not open.** Even enclosing exactly one node, the
  resize handles and ports stay away: `_selected_node_id` means *the node
  opened for editing* and only a click sets it. The twenty-odd places that hang
  off a single node read that field, so a multiple selection puts all of them
  away by construction instead of by a check in each.

  No new i18n keys: a selection has no words.

## 7.15.0

- **feat/fix: the graph's viewport toolbar says what it does.** The button that
  people reach for when they want the graph back was a **house**, and it never
  gave it to them: the action behind it is `zoomTo(1)`, which sets the SCALE
  and leaves the camera where it was — so from a corner of a large graph it
  answered with the same corner at 100%. A house means *the initial extent* in
  a map and *the starting view* in an editor, never a scale, and this one sat
  directly under `fit`, so the two read as two ways of doing one thing and one
  of them lied.

  The action is right, so only what it is called changes: it is **`1:1`** now,
  written and not drawn, which is how every editor that offers actual size
  labels it — there is no glyph anybody recognises for it. `fit` keeps the
  corner-brackets icon it already had, and it is the one that gives the whole
  graph back.

  Around that:

  - **the zoom level is shown** (`85%`, a readout, not a button). `1:1` is a
    jump to a number and only means something next to the number you are on.
    It follows the wheel by patching its own text node, not by re-rendering the
    toolbar — a rebuild would drop the disabled state of the edit buttons on
    every notch.
  - **group separators**, which are GAPS and not lines: every item already
    carries a hairline against its neighbour, so one more line groups nothing.
    Full screen goes behind one of them, being a window control that happens to
    live in a camera toolbar.
  - **both toolbars follow the theme.** They were pinned to a light background
    in BOTH themes, with the icon colour pinned dark so it survived that — two
    light islands sitting over a dark canvas. The tokens flip them now, and the
    fallbacks are the old forced-light values, so a host without Bulma gets
    exactly what it had. Same for the hairlines and the hover, which were a
    hex each.

  `YuiToolbar` grows the three item kinds this needed — `text`, `readout` and
  `separator`. A readout and a separator carry their own class rather than
  `g6-toolbar-item`, which is what G6's own click handler keys off, so they are
  inert by construction instead of by a guard.

  **New keys for consumers: `actual size`, `zoom level`.** Both are tooltips: a
  host that has not defined them shows the key on hover, and nothing else
  changes.

## 7.14.3

- **chore: six actions and methods answer the contract they are written
  against.** The boolean/int trap that cost gobj-js three releases needs two
  halves — someone answering off-contract, and someone comparing that answer
  with a number. An audit of this library's 343 actions and framework methods
  found **no comparison** of the second kind (every numeric comparison here is
  on a count, a length or a coordinate, and `remote_command()` states its own
  `0`/`-1` contract), and **six** answers of the first: a bare `return;` where
  the contract says a number.

  They are `return 0` where the early exit is benign (`C_YUI_NODE.mt_start` on
  a non-root node, `C_YUI_SHELL.mt_stop` with no priv) and `return -1` where it
  is a failure that was already logged (`C_YUI_NODE.mt_start` with no shell to
  route with, `C_YUI_SHELL.mt_start` on an invalid config, and the two
  `ac_mt_command_answer` that catch a malformed answer).

  Nothing changes today — nobody was reading those returns — which is exactly
  why it is worth doing now rather than the day someone does.

## 7.14.2

- **fix: after deleting the selected rows, the selection was still described.**
  A `//tabulator.deselectRow(); // TODO ??? is necessary?` had been sitting in
  `ac_node_deleted` for years. It is not necessary — Tabulator's own SelectRow
  module subscribes to `row-deleting` and deselects the row it is about to
  remove, so a deleted row cannot stay in the selection. But that deselect is
  **silent** (`_deselectRow(row, true)`): no `rowDeselected`, no
  `EV_UNSELECT_ROWS`, so everything the selection drives kept describing rows
  that were gone — the bar saying "3 selected" over a table with none, and
  Delete and Copy still enabled.

  The comment is replaced by the line that WAS missing, and what the selection
  drives is now read from the table in one place (`render_selection_state()`)
  instead of the same block copied into the select and unselect actions.

## 7.14.1

- **fix: the Undo button never appeared.** 7.14.0 dropped the remembered order
  in `build_model()`, and that runs on the record patch after EVERY write — so
  the drag's own answer erased what the undo was about, and the button was
  computed as "nothing to go back to". The order is dropped where it was meant
  to be dropped: when records arrive from the STORE (the initial load and the
  refresh).

## 7.14.0

- **feat: a column drag can be undone.** Dragging a row by its handle is a
  WRITE — `order` is a field of the column, so the drop lands in the store the
  moment you let go — and the only way back was dragging every row to where you
  thought it had been. There is a button now, `Undo the order`, and it puts the
  columns back where they were **before the dragging started**: the order is
  remembered once per topic, before the FIRST drag and not before each one,
  because whoever tries three arrangements wants the one they started from, not
  the third.

  It shows only while there is somewhere to go back to (drag a row back by hand
  and it goes away), it is spent when used, and a **refresh** drops it — what it
  names is what was on screen, and a reload brings the stored order instead.
  Only a refresh: the model is also rebuilt by the patch that follows every
  write, which is precisely when the undo has to survive.

  Undoing is another write, like the drag: the rows whose place changes are
  rewritten, and the versions move with them. It does not pretend nothing
  happened, because something did.

  **The host needs one key: `"undo the order"`.**

## 7.13.6

- **fix: 12rem was not enough for a treedb card** (see 7.13.5): the name
  shares its row with the icon and the card's padding, so it gets some 60px
  less than the card is wide. `14rem` is what puts `treedb_yuneta_agent` on
  one line.

## 7.13.5

- **fix: the schema editor's FORM controls grow with its buttons.** 7.13.4 left
  the labels, inputs, selects, textareas and flag checkboxes of the column and
  topic dialogs at `is-small`/`is-size-7` — a dialog you type into, wearing the
  one size the rest of the editor had just stopped using. They are default size
  now. What stays small is still what is data in bulk: the report tables, the
  crumbs, and the export/import textareas holding a C literal or a JSON dump.

- **fix: a treedb card is wide enough for a treedb name.** The shell's card
  grid starts at `9rem` (144px), and `treedb_yuneta_agent` breaks into three
  lines inside its own card. The editor's grid starts at `14rem` — the name shares its row with the icon and the card's padding, so what it gets is some 60px less than the card, and 12rem still broke it in two. The shell
  default is untouched — it also serves grids of short labels, where 12rem
  would be a lot of air.

## 7.13.4

- **fix: the schema editor's buttons and icons are the size of buttons.** Every
  control in `C_YUI_SCHEMA_EDITOR` was `is-small` — the toolbar (Diagrama,
  Comprobar, Exportar, Importar, Nuevo topic, Recargar), the back button, the
  per-row edit/delete icons (`is-small` twice: the button AND the icon inside
  it), the version-bump button, the drag handle, and the buttons of the column,
  topic, export and import dialogs. Next to the card's own toolbar, which is
  default-sized, they read as a different, lesser control set, and the row icons
  were a 12px target.

  All of them are default size now. The standing rule in this repo is default
  or larger; `is-small` on a button is not a style choice here, it is a defect.
  What stays small is text that is DATA in bulk — the report tables, the export
  and import textareas holding a C literal or a JSON dump — where fitting more
  on screen is the whole point.

## 7.13.3

- **fix: our Tabulator fixes were being emitted BEFORE the theme they fix.**
  `c_yui_form.js` imported `./tabulator.css` and then
  `tabulator-tables/dist/css/tabulator_bulma.css`, so in the bundle the theme
  landed last and won every tie — and a "fix on top of the theme" that does not
  out-specify it is nothing but a tie. That is why 7.13.1 and 7.13.2 both left
  the filter border exactly as it was, in both themes: the rule was right and
  never applied. The imports are the other way round now, which is the actual
  fix; the whole of `tabulator.css` was in the same position.

## 7.13.2

- **fix: that hairline rule never LANDED.** `tabulator_bulma.css` paints the
  filter border at `.tabulator .tabulator-header .tabulator-col
  .tabulator-header-filter input` — one class more than the selector 7.13.1
  used — so the cascade kept the theme's `#dbdbdb` and the box looked exactly
  as before, in both themes. The selector carries `.tabulator-col` now, which
  is the whole fix. Caught by reading the COMPUTED border on the deployed
  console instead of trusting the stylesheet.

## 7.13.1

- **fix: the filter box hairline is neutral, so it is quiet in BOTH themes.**
  7.13.0 gave it `--bulma-border`, and that token does not flip with the theme
  here: it stays `#dbdbdb`, a hairline over white and a bright line over
  near-black — the same shouting, one theme along. A translucent mid-grey
  (`rgba(128,128,128,.35)`) reads the same over both and needs no per-theme
  rule. Caught on the deployed console with the theme switched.

## 7.13.0

- **feat: the treedb topic table can show the selection bar
  (`with_selection_bar`, off by default).** With 200 rows to a page, the
  checkboxes that answer "how many did I tick?" are not all on screen, and
  nothing else answered it: the toolbar buttons only go enabled or disabled.
  The bar says the count and offers the way out; it carries no action, because
  Delete and Copy are already in the toolbar above it and act on the selection.

  It shows only while the table is in **edition mode** — outside it the checkbox
  column is hidden, and a count of rows nobody can see or untick is a count you
  cannot act on. The selection itself is left alone: coming back to edition
  finds it, and the bar recounts from the table.

  **Off by default on purpose.** The bar takes its words from the HOST's
  i18n, so a host that turns it on must define `"{{n}} selected"` and
  `"clear selection"` — a host that has not would render the keys.
  `C_YUI_TREEDB_TOPICS` forwards the flag to every topic table it builds.

- **fix: the header filter box is furniture again, not an open editor.** It
  shared its rules with the cell editor, and an editor is a MODE — one cell,
  while you type into it, deliberately the brightest thing on screen. A filter
  box is permanent and there is one per column, so a header of eight columns
  drew eight hard boxes across the top of every table, **link-blue** in dark
  theme. Now a hairline in the theme's weakest border colour with no wash of
  its own, and only the FOCUSED one takes the link border — the one you are
  typing in.

## 7.12.0

- **feat/fix: the treedb topic table uses the shared selection facility — and
  its "select all" stops reaching past the filters.** That table is where both
  of the facility's decisions were learned, and it was the one table not
  applying the second one. Its header checkbox carried no `rowRange`, which in
  Tabulator means `selectRow(undefined)` → **every row loaded**, the ones the
  header filters hide included. The button next to it DELETES. Filter a topic
  down to the three rows you mean, tick the header, press Delete, and the
  confirmation is about every row in the page.

  It now ticks the **active** rows, the ones on screen. The column, the
  `selectableRows` value and every read of the selection come from
  `yui_table_select.js`, so the two decisions live in one place instead of
  two. The column stays hidden until edit mode (`showColumn`) and keeps its
  40px: that part is the table's own design.

  `yui_selection_column()` takes `visible` for exactly that case. The RADIO
  column stays where it was: picking one row is a different widget, and the
  header checkbox, the count and the bar all mean nothing there.

## 7.11.1

- **fix: the selection bar is not there when nothing is selected.** It carried
  `is-flex` AND `is-hidden`, and every Bulma helper is `!important`: two
  equally-weighted declarations, decided by the stylesheet's order — `is-flex`
  wins, so the bar sat under every table saying "0 selected". The layout is
  inline now (a plain declaration, which `is-hidden !important` beats whenever
  the class is on) and only `is-hidden` toggles. Caught on the deployed app;
  jsdom cannot catch it, it does not load Bulma.

## 7.11.0

- **feat: selecting rows is a facility now, not a thing each table reinvents
  (`yui_table_select.js`).** A table that can remove a row is eventually asked
  to remove twenty, and doing it one confirmation at a time is not a workflow.
  The checkbox column, the settings behind it, and the bar that appears while
  something is ticked ("3 selected", the actions, a way out) are one module:
  `yui_selection_column()`, `yui_selection_settings()`, `yui_selection_bar()`,
  `yui_wire_selection()`, `yui_selected_rows()`, `yui_clear_selection()`.

  Two decisions travel with it, both learned in the treedb topic table.
  Selection is driven **only by the checkbox** (`selectableRows: "highlight"`),
  never by clicking the row — a row is full of things to click, and
  click-to-select ticks it every time you reach for one of them. And the header
  checkbox covers the **active** rows, the ones the filters leave on screen:
  "select all" over rows nobody can see is how a filtered delete takes the whole
  topic with it.

  The bar translates through the HOST's `t`, so the app owns the keys — it needs
  `"{{n}} selected"` and `"clear selection"` — and it exposes `refresh()`,
  because a count composed at render time cannot re-translate itself.

  No existing behaviour moves: this is a new module nothing imported yet.

## 7.10.5

- **fix: the GeoJSON owes maplibre a real boolean.** `devices2geojson` copied
  `device.connected` into the feature properties verbatim. Four style
  expressions test that property with `['case', ...]`, and maplibre asserts a
  **strict** boolean there — so a device carrying `null`, carrying nothing, or
  carrying the `1`/`0` a backend may send fails the assertion.

  Reproduced against maplibre's own expression engine
  (`@maplibre/maplibre-gl-style-spec`, the same `createExpression` the worker
  runs). With `connected` null:

  ```
  clusterProperties map    ['+', ['case', ['get','connected'], 1, 0]]
      -> "Expected value to be of type boolean, but found null instead."
      -> returns NULL, so the cluster property is null
  clusterProperties reduce ['+', ['accumulated'], ['get','connected']]
      -> "Expected value to be of type number, but found null instead."
  ```

  **The damage is not the console.** A null accumulator poisons the cluster,
  and the cluster colour compares it against `point_count` — never equal, so
  the cluster paints **red**, as if a device were down. The unclustered point
  and its label lose their colour expression too and fall back to the property
  default, black, instead of green or red. The map was reporting a state that
  was not true.

  `connected` is now `!!device.connected`, which also makes the `1`/`0` case
  work rather than merely stop erroring: absent means not connected, and it
  says so.

- **fix: `get_coordinates` asks for `settings` instead of assuming it.** It
  read `device.settings.coordinates` while its own comment says `settings` may
  be null — a TypeError that would unwind out of `devices2geojson`.

Both ship on the frozen v1 line as `1.0.3`, where app C hit them.

## 7.10.4

- **fix: the map asks for its source, it does not guess it from the style.**
  `C_YUI_MAP`'s refresh guarded itself with `map.isStyleLoaded()` and then
  called `map.getSource('devices').setData(...)`. The style is the wrong
  milestone: `devices` is added by `load_devices()` on the map `load` event,
  and `load` fires **one render frame after** `isStyleLoaded()` turns true. A
  refresh landing in that frame threw *"can't access property setData,
  map.getSource(...) is undefined"* — and the throw is not contained: it
  unwinds through `gobj_publish_event` and aborts the publisher's own loop, so
  the caller stops processing the rest of its batch.

  Measured against maplibre-gl 5.24.0 in Firefox: style + tiles take 577-934 ms
  and the dangerous window is **exactly one frame**, 10-42 ms, on every run —
  cold cache, warm cache and a `display:none` container alike.

  Testing the style was wrong in the other direction too. `style.loaded()`
  requires every tile manager to be loaded, so it goes back to FALSE while new
  tiles come in: once the map was up, every refresh during a pan or a zoom was
  silently dropped and the devices stopped moving until the tiles settled.

  Nothing is lost by skipping — `load_devices()` reads the same `devices` attr
  when it runs. Found on app C, which consumes the v1 line; the same
  fix ships there as `1.0.2`.

## 7.10.3

- **fix: the singular still lost.** `yui_shell_show_modal` calls
  `refresh_language()` on the dialog's content, which re-translates anything
  carrying an `i18n` attribute — calling `t()` **without the count** and
  putting the plural straight back over the singular. A counted word cannot be
  re-translated from its key alone, so it carries no `i18n` attribute. Nothing
  is lost: a dialog with a backdrop never sees a language change.

## 7.10.2

- **fix: "detached from 1 parents".** The counted words take a `count`, so
  i18next picks the singular; the plural stays on the BASE key, which is what
  the locale validators look for (they know nothing of `_one` / `_other`), so
  a consumer only has to add the singular. Safe against a language switch
  because this is a MODAL — a dialog with a backdrop never sees one, the
  language button is behind it.

  New keys: `parents_one`, `children will be unlinked, not deleted_one`.

## 7.10.1

- **fix: the composed question lost its spaces.** `createElement2` TRIMS text
  nodes, so the `["span", {}, " "]` separators vanished and the question read
  "BorrarDeveloper". Each line is a flex row with a **gap** now: spacing is CSS
  anywhere text is composed from keys.

## 7.10.0

- **feat: a delete says what it takes with it.** The question was `are you
  sure` — the same words for one loose record and for twelve with children
  hanging off them. And these views delete with **`force`**, which on a treedb
  node does not only remove it: its children are **UNLINKED** (they survive,
  loose) and it is cleaned off its parents. An operator could detach eleven
  records believing they had removed one.

  The confirmation now names what is going (the record's key, or how many),
  and says the two things that are at stake, each only when there is
  something at stake — a loose record must not be dressed up as a dangerous
  one:

  - *N children will be UNLINKED, not deleted*
  - *It will be detached from M parents*

  Counted off the record the table already has (`list_dict` fills the hook and
  fkey columns), so asking costs no round trip. The counting is a pure, tested
  helper (`delete_impact.js`) because the shapes are the fiddly part: a hook or
  fkey value arrives as a list of refs, a dict keyed by id, or a single ref
  string, and a column can be BOTH hook and fkey — which counts on both sides,
  because the delete does both things.

  In the graph, the node-delete popover gains the same two lines, and the
  **unlink** popover gains the reassurance that is its whole point: *neither
  record is deleted*. Next to a delete button painted the same red, that is
  not obvious.

  Built as DOM rather than a string in the table's dialog, and that is forced
  rather than chosen: `yui_shell_confirm_*` renders its message AS AN I18N KEY,
  so a composed sentence could never be one. Each translatable half carries its
  own key and the numbers sit between them as data — which is also the only way
  the question survives a language switch.

  New keys for consumers: `records`, `parents`,
  `children will be unlinked, not deleted`, `it will be detached from`,
  `neither record is deleted`.

## 7.9.2

- **fix: the paginator hid itself on every FULL page.** Whether there is more
  was derived from the row count against the page size — which is right for
  local pagination and nonsense for remote: 50 rows of a 50-row page reads as
  "it all fits" and it does not. Remote paging asks `getPageMax()`, which is
  the `last_page` the answer carried.

- **fix: the row count said "50 rows" of a topic with 114.** With remote
  paging the count is the PAGE, so the footer says `50 / 114` when there is
  more behind it.

## 7.9.1

- **fix: a page answer never found the table that asked for it.** The
  correlation id rides in `__md_command__`, and `C_IEVENT_CLI` **extracts**
  that object and pushes it as the command stack's `kw` — so `kw_command` IS
  it, and reading `kw_command.__md_command__.req_id` was one level too deep.
  Every page request timed out with the answer sitting right there.

  **No git tag on purpose**: it was published from a working tree that was
  never committed on its own, and a tag pointing at the commit that also
  carries 7.9.2 would claim a source it does not have.

## 7.9.0

- **feat: a topic table can pull its rows a PAGE at a time**
  (`with_remote_paging` on `C_YUI_TREEDB_TOPICS`, forwarded to every topic
  table; off by default). The SDK's `nodes` takes `from` / `limit` and answers
  `{total_rows, pages, data}`; the table asks for the page it is showing
  instead of the host pushing the whole topic down.

  **The page size is generous on purpose** (200): a treedb that fits in one
  page behaves exactly as it did — paginator hidden, every filter seeing every
  row — so nothing that exists today changes. Only a topic that does NOT fit
  pays for paging, and for that one loading it whole was never an option.

  `filterMode: "local"` says the plain truth: the header filters and the
  search box work on the page that is loaded. Same as the tranger browser's
  Rows card, and for the same reason — the alternative is pushing every filter
  to the backend and changing what "search" means.

  **Safe against a backend that cannot page:** it answers the whole list,
  which the table reads as one page. That is the truth, and it is why the
  table can ask without knowing what it is talking to.

  Who does what: the transport belongs to the HOST, so the table asks with
  `EV_REQUEST_PAGE` and the answer comes back as `EV_PAGE_LOADED`, correlated
  by an id echoed in `__md_command__`. The promise Tabulator wants is parked
  in the table (`ajaxRequestFunc` must RETURN a promise — it is a data source,
  not an event), with a watchdog, because the link can stay up and an answer
  still never land. A refresh is a re-pull of the page the reader is on, not a
  jump back to the first.

## 7.8.1

- **fix: the topic table reads the SHAPE of a `nodes` answer.** `nodes` now
  answers a plain list, or — when asked for a page — the
  `{total_rows, pages, data}` envelope (SDK `c_node.c`). Both shapes are alive
  at once and will be for a long time: this SPA talks to backends the operator
  configures, and an older one answers the plain list whatever is asked of it.
  The view read the answer as an array, so the day a backend upgraded it would
  have rendered an object's keys as rows — a break that looks like a bug in
  the app.

  The reading is a pure, tested helper (`nodes_answer.js`), because it is
  exactly the sort of thing that cannot be exercised until the other side
  moves.

## 7.8.0

- **feat: edit a cell in place.** Changing one field meant opening the record
  form, changing it, saving and closing — four clicks for a word. A writable
  scalar is editable in the table now, in edition mode (`with_inline_edit`).

  Which cells: the schema decides (`writable` only, never the pkey — renaming
  what a record is KEYED by is not a field edit) and the type decides the
  rest. A hook holds children and an fkey IS a link, so both are edited by
  linking; a dict or a list is a document the form has an editor for; a date
  cell shows a formatted string over an epoch, so typing into it would write
  the string. Those stay with the form, one click away on the same row.
  `boolean` gets a tick, `enum` the list of its own values, numbers a number
  editor.

  **The write is a PARTIAL update with no `autolink`, and that is the whole
  safety of it.** `treedb_update_node()` merges (`json_object_update`), so the
  fields it does not carry are left alone; `autolink` is what wipes a node's
  links to rebuild them from the fkeys the record carries, and on a partial
  record it reads that as "no parents", DETACHES the node and answers success.
  So a cell edit travels as its own event (`EV_UPDATE_FIELD`) rather than
  reusing `EV_UPDATE_RECORD`, which does send autolink and may — the form
  hands it the whole record with its fkeys in it.

  `editable` is a FUNCTION on the column, not a flag: edition mode is toggled
  on a table that is already built, so the answer has to be asked for at the
  moment of the click.

- **fix: a refused write left the table showing what the operator typed.**
  Tolerable for a form, which stays open on the values it failed with; not for
  a cell edited in place, which looks saved. A refused `update-node` /
  `create-node` now puts the topic back to what the treedb actually has.

## 7.7.1

- **fix: marking a field wrong recursed for ever.** `checkValidity()` FIRES
  the `invalid` event, and the new one-place marker was what that event's
  handler calls: each asked the other until the page filled with "too much
  recursion". Reading `validity.valid` asks the same question and fires
  nothing. (The code this replaced was safe by accident — it never asked.)

## 7.7.0

- **fix: pressing Save on a form with a bad field did nothing at all.** The
  branch that refuses the save set `abort_close` and `warning` on the CLICK's
  own kw, which nobody reads — that pair belongs to the close path. The button
  simply looked broken.

  It calls `reportValidity()` now, which fires `invalid` on EVERY bad field
  (so all of them are marked, not just the one last touched) and puts the
  caret and the viewport on the first — on a long form, the difference between
  "it did nothing" and "it is that one, up there".

- **fix: the validation message was the browser's, in the browser's
  language.** `input.validationMessage` gave a Spanish form on an English
  Firefox "Please fill out this field." and no i18n could reach it. The empty
  required field — by far the common case — has its own key now; the rest
  still falls back to the browser, whose wording for a bad pattern or an
  out-of-range number is better than anything generic.

- **fix: two dialogs of the editing flow were untranslatable, and one was a
  duplicate.** `yui_shell_confirm_*` renders its message as an i18n KEY, so
  the English sentences passed in were keys nobody had defined: they render as
  themselves, in every language, and **no locale validator can see a key that
  travels as data**. They are keys now (`all changes will be lost`), and the
  unsaved-changes confirm takes the message the FORM returned instead of
  keeping a second copy of it.

  New keys to define in consumers: `this field is required`,
  `all changes will be lost`.

- **refactor: one place marks a field wrong.** The same three lines lived in
  the `invalid` and `blur` handlers of every field kind
  (`mark_field_validity()`).

## 7.6.1

- **fix: fitting a wide fan produced a hairline.** A schema treedb is one topic
  and a hundred columns, and dagre spreads it far enough that fitting lands at
  about 0.2 zoom — technically the whole graph, and worth nothing. The fit
  stops at a legible zoom and centres instead: you read a part, and the minimap
  such a graph always has says where that part is.

## 7.6.0

- **feat: a graph laid out by us opens WHOLE.** dagre spreads a 126-node
  treedb over some 19000px and the camera stays wherever it was, so "opens
  laid out" still meant eight cards in the top-left corner and no reason to
  think there were 118 more. The view is fitted after an automatic layout —
  and only after an automatic one: a saved arrangement includes where its
  owner was looking.

## 7.5.7

- **fix: the dagre default, and this time the actual cause.** Every node of
  every treedb was answering "I have a saved position" — 126 of 126 — and none
  of them did. `get_node_graph_props()` hands back the record's own
  `_geometry` object when it has one, and a treedb hands back `{}` for a
  record nobody ever moved; the two `kw_get_int(..., KW_CREATE)` on the next
  lines then WRITE the invented cascade coordinates into it. The check was
  reading data the node-creation loop had fabricated a moment earlier.

  Whether a node arrived placed is counted **at creation, before those two
  lines**, and the layout decision reads the counters. Worth keeping in mind
  beyond this fix: after a graph is built, `record._geometry` is not evidence
  of anything a human did.

  (7.5.5 claimed this fix and did not have it; 7.5.6 was the instrumentation
  that found the cause. Neither carries a git tag — 7.5.6 was published from a
  working tree that was never committed on its own.)

## 7.5.5

- **fix (incomplete — see 7.5.7): a majority of placed nodes, not one.** One
  stored coordinate was being read as "somebody arranged this treedb", and the
  first node examined carried `{x: 100, y: 100}` — the first cascade slot. The
  majority test is right and stays; what was still wrong is where the answer
  came from.

  (7.5.3 and 7.5.4 were instrumentation and carry no git tag: they were
  published from working trees that were never committed on their own. Three
  guesses were wrong before the cause came out, which is the lesson already
  written down: pull the real value out before theorising about it.)

## 7.5.2

- **fix: the dagre default still never fired.** "Has anybody arranged this
  treedb?" was answered by the mere PRESENCE of a geometry object — and a
  treedb hands back `_geometry: {}` for a record nobody ever moved. An empty
  object, and an object all the same, so every graph looked arranged and kept
  its cascade. A saved position now has to carry an `x` or a `y`; the same
  tightening applies to a `__graphs__` node entry, which can hold a port size
  and no coordinates at all.

## 7.5.1

- **fix: the dagre default never fired.** The guard asked `priv.layout`
  whether the user had a preference, and **`gobj_write_attr()` writes the
  private field of the same name too** — so the moment `select_layout()`
  resolved the empty preference to `manual` and stored it, `priv.layout` read
  "manual" and the guard bailed every time. A private field is not a record of
  what the HOST asked for; the asked-for value is captured in `mt_create`,
  before anything can overwrite it.

## 7.5.0

- **feat: a treedb nobody has arranged opens laid out, not piled up.**
  `manual` means "leave every node where it was put", and where none was put
  it means a cascade — `get_default_ne_xy()` walks x and y together, so a
  treedb opened for the first time was a diagonal pile of cards (a hundred
  of them on a large one) and the only way out was knowing to pick a layout by hand.
  `manual` is the right default only once there ARE saved positions to leave
  alone.

  So: no saved geometry and no preference of the user's ⇒ **dagre**. The pick
  is deliberately NOT persisted — it is a default, not a choice, and the
  moment somebody drags one node the geometry exists and `manual` becomes
  right again by itself. Saved positions are read from `__graphs__` and from
  the legacy `_geometry` on the record alike.

  The decision can only be made once the records and `__graphs__` are in, so
  it runs there, and the child tells the toolbar (`EV_LAYOUT_AUTOSET`) —
  whose select was filled before the data arrived and was still claiming
  `manual`.

  **7.5.0 shipped this not working, and it took two more releases to land —
  both worth reading, because both traps are general.**

## 7.4.5

- **fix: the minimap was instantiated, bound, and never painted.** It was added
  once the node count was known — which is AFTER the last draw. The plugin
  builds its canvas on its first render and renders off the graph's draw
  events, so it sat there fully registered with no container in the DOM at
  all, and nothing anywhere said so: the failure was a `.then()` away from any
  console error, since an exception in a promise chain is not a console error
  and not a pageerror.

  The decision moved to BEFORE the draws — the node count is already known
  there, the records having just become nodes — so the minimap rides the two
  draws and the layout that follow. The call is guarded, so a future failure
  says so instead of simply not appearing.

  (7.4.3 and 7.4.4 were steps of this hunt: an explicit `graph.draw()` after
  adding, which fires too early to help, and a round of instrumentation.
  **7.4.4 carries no git tag on purpose** — it was published from a working
  tree that was never committed on its own, and a tag pointing anywhere else
  would claim a source it does not have.)

## 7.4.2

- **fix: the focused legend entry hid its own swatch.** A solid `is-primary`
  fill sat right behind the colour chip, swallowing the one thing the entry
  exists to show. `is-light` marks it just as clearly and leaves the colour
  readable.

## 7.4.1

- **fix: a legend click moved the URL and focused nothing.** It only ANNOUNCED
  the topic. The host mirrors that announcement into the route and remembers
  the segment it just wrote, so the route change it causes comes back deduped
  and nobody ever applied the focus. The action applies it first and announces
  second — the contract the topics view already keeps, where clicking a topic
  shows it and says so.

## 7.4.0

- **feat: a legend that says which colour is which topic — and focuses it.**
  A node's port colour encodes the topic it links to; that is a deliberate,
  functional cue, and nothing on screen said what any colour meant.
  `C_YUI_TREEDB_GRAPH` gets a legend strip (toolbar toggle): one swatch per
  topic, in the colour the graph child assigned it.

  It is a strip and not an overlay because it is opened to be READ against the
  graph, and an overlay would cover the thing it explains. Each entry is a
  button: it focuses that topic, and the focused one clears it. The focus
  travels UP as `EV_TOPIC_SELECTED`, the same way a topic card's graph icon
  travels, so the host turns it into the URL and what you are looking at stays
  linkable.

- **feat: a minimap, from `minimap_min_nodes` (30) nodes on.** A minimap of a
  graph that already fits on screen is decoration; one of two hundred cards is
  the only way to know where you are. So it is not a preference to find and
  set — it appears when there is something to be lost in, and leaves when
  there is not.

  Its shapes are drawn by hand, a block in the topic's colour. G6's minimap
  clones each element's KEY SHAPE, and every node here is an `html` node —
  the same reason the `active` state never painted (7.3.0). At minimap scale
  a card is a rectangle anyway.

## 7.3.0

- **fix: the graph highlight never actually appeared.** `EV_FOCUS_TOPIC` has
  been setting G6's `active` element state since the topic-cards landing, and
  the state is defined as an amber `stroke` + `halo` — properties of a node's
  KEY SHAPE. Every node in this graph is an `html` node, whose key shape is a
  DOM element, so there was nothing for either property to paint on. The topic
  focus centred the viewport and highlighted nothing; the find box inherited
  the same silence.

  The highlight is drawn into the card's own html now (amber border + halo),
  which is where these nodes are drawn at all. Only the cards whose state
  CHANGES are repainted — the ones losing it and the ones gaining it — so the
  graph is not rebuilt per keystroke, and the find box rate-limits its input
  on top of that.

  A theme switch carries the highlight across: it rebuilds every card, and
  rebuilding them without it would silently clear the focus on screen.

- **refactor: one place decides a node's html.** The three treedb tiers
  (hierarchical / extended / child) were chosen inline inside the theme
  refresh; `node_innerHTML_of()` holds that choice now, for the theme refresh
  and the highlight alike.

## 7.2.5

- **fix: the footer STILL lied under a filter.** Subscribing to `dataFiltered`
  (7.2.4) was not enough: Tabulator dispatches that event from inside its own
  `filter()`, which only RETURNS the surviving rows to the pipeline
  afterwards — so `getDataCount("active")` answers the pre-filter set there.
  The event hands the rows it just kept; that is the number the footer takes
  now. Whether the paginator is drawn is derived from the same count, since
  `getPageMax()` is stale in that path for the identical reason.

## 7.2.4

- **fix: the row-count footer lied under a filter.** It read "5 Filas" over
  four visible rows: filtering fires `dataFiltered`, and the footer was hooked
  only to `dataProcessed` and `dataChanged` — and `dataProcessed` fires on
  `setData`, not on a filter. Nobody had noticed while the only filter was the
  global search box; a filter per column turned it into a claim you read on
  every keystroke. (Incomplete — see 7.2.5.)

## 7.2.3

- **fix: the filter placeholder still did not fit.** 7.2.2's `minWidth` of 120
  left "filtrar columna..." cut to "filtrar colum...". It is 150 now, which is
  what the placeholder needs in the LONGEST locale — the measure that decides,
  since the width cannot follow the language.

  The placeholder cannot be shortened per column instead: it comes from the
  shared Tabulator locale, which is exactly what re-renders it on a language
  switch, so a per-column one would freeze in the language it was built in.

## 7.2.2

- **fix: a filtered column now has room for its filter.** The table lays out
  `fitDataFill`, which sizes a column to its DATA, so a `Role` column holding
  "root" came out narrower than the box it had just been given and the
  placeholder read "filtrar c". Columns carrying a text or list filter get a
  `minWidth`; a boolean's tick is not a box and stays as narrow as it wants.

## 7.2.1

- **fix: the graph's match count showed with an empty find box.** Its element
  carried `is-hidden is-flex`, and both Bulma helpers are `!important`, so the
  winner is whichever lands later in the stylesheet — not the one the code
  toggles. The layout is an inline `display:flex` now, which loses to
  `is-hidden` and applies the moment it is removed.

## 7.2.0

- **feat: find a node in the graph.** A treedb graph of a few hundred records
  had no way in but reading every card. `C_YUI_TREEDB_GRAPH` gets a find box:
  it matches the term against the node's label, id and topic, highlights every
  match with the amber `active` state and centres on them.

  It matches the **label** and not only the id, because a topic keyed by
  `rowid` / `uuid` / `qualified` is keyed by a counter or a path while the name
  a human knows is in a secondary key. And it **says how many** it found: a
  graph that did not move looks the same whether nothing matched or the match
  was already on screen.

  The find shares the highlight with the topic focus — one clears the other,
  since two amber sets at once say nothing about either.

  New events: `EV_FIND_NODES` (view and `C_G6_NODES_TREE`) and the graph's
  `EV_FIND_RESULT {term, matches}`.

## 7.1.0

- **feat: a topic table you can actually read.** `C_YUI_TREEDB_TOPIC_WITH_FORM`
  had a single global search box, while the tranger browser next door — the
  read-only one — had per-column filters, a column chooser and a CSV export.
  The richer table was the one that cannot write. Three flags close the gap,
  all default `true`: `with_header_filters`, `with_columns_button`,
  `with_export_button`.

  The filter boxes are **not** put on every column. A hook holds children, a
  dict holds a subtree, a date cell shows a formatted string over an epoch: a
  text match against the raw value there is a box that lies, so those columns
  get none. `boolean` gets a tristate tick, `enum` a list of its own values,
  and `fkey` a box that stringifies the value first — *which rows point at X*
  is what an fkey column is for.

  Search and header filters are separate layers (`clearFilter()` with no
  argument drops only the search), and the CSV carries what the table HOLDS:
  loaded rows, visible columns, both filters applied.

- **fix: searching crosses the FSM.** The search input called
  `tabulator.setFilter` directly from its DOM handler, so the one action a
  reader performs most often was invisible to the `machine` trace. It is
  `EV_SEARCH` now, like every other action in the view.

## 7.0.1

- **docs: say why `unsubscribe_treedb()` has no caller.** It reads like dead
  code and it is not. A topic subscribed once stays subscribed for the life of
  the view, and the whole set goes when the view and its transport are
  destroyed — nothing leaks, so no caller is owed on that account. What the
  function holds is the exact shape the remote subscription was made with (the
  three events, `__service__`, the treedb+topic filter), and a remote
  unsubscribe only lands if it matches the subscribe verbatim.

## 7.0.0

**BREAKING (dependency only — no API moved).** The `maplibre-gl` peer floor
rises from `^6.1.0` to `^6.4.1`. Raise the range in every consumer that
declares maplibre; nothing in this library's own contract changed.

- **chore: maplibre-gl `^6.4.1`.** 6.4.1 fixes `DOM.sanitize` leaving dangerous
  attributes behind when several of them sit next to each other: the function
  iterated a live `NamedNodeMap` while removing from it, so each removal skipped
  the attribute right after it and an `ontoggle` could survive the scrub. A
  floor is what stops a consumer from resolving to a version without that fix,
  so the floor is what moves.

  The one place on this line that mounts a map is the demo `test-app`, whose
  `maplibre_worker_assets` plugin reads the worker out of `node_modules` in
  lockstep with the installed version — it now ships the 6.4.1 worker.

## 6.3.2

- **fix: the schema diagram's arrows point at the parent, not at the child.**
  `C_YUI_TREEDB_SCHEMA` exists to draw a treedb the way its `.c` literal draws
  it in ASCII, and the `.c` puts the arrowhead on the parent's HOOK row: the
  reference is the child's fkey and it points up at the parent — which is what
  the `↖` in the `(↖)` / `[↖]` / `{↖}` marks the same view prints has always
  said. The graph drew it the other way round, hook pointing at fkey, so the
  drawing and the source it claims to mirror disagreed about who references
  whom.

  The edge is still declared parent -> child, because that is what ranks the
  parent first under left-to-right dagre, the order the literal lists them in.
  Only the marker moved: `startArrow` instead of `endArrow`.

## 6.3.1

- **fix: the schema diagram keeps the size it was drawn at.** Selecting
  Diagram in `C_YUI_TREEDB_SCHEMA` drew the graph at its own scale and then, a
  frame later, zoomed it to the container. The reader saw one size and got
  another, and which one they ended up with depended on how many topics the
  treedb had.

  The `fitView()` after `render()` is gone, and `EV_SHOW` now calls `resize()`
  instead of `fitView()`: the canvas still follows the container — G6 draws at
  0×0 while `display:none`, so that part is needed — but the camera does not
  move, so the scale and the user's pan/zoom survive being hidden and shown
  again.

## 6.3.0

- **feat: a topics view can say which backend it browses (`source_url`).**
  `C_YUI_TREEDB_TOPICS` takes an optional url and prints it in its toolbar. The
  tab that hosts the view is labelled with the TREEDB name, and a treedb name is
  not unique across backends: two tabs reading `treedb_yuneta_agent` are two
  different machines, and telling them apart was left to whoever opened them.

  It goes in the toolbar and not in the tab label because a tab wide enough for
  `wss://artgins.yunetacontrol.com:1996` is a tab bar with room for one tab. The
  buttons of the toolbar never shrink now, so the url is what gives way when the
  row runs out of room — cut with an ellipsis, whole in the `title` and the
  `aria-label`. An empty value renders nothing, so every host that does not pass
  it sees the toolbar it had.

## 6.2.1

- **fix: the remembered item is highlighted again.** `C_YUI_NAV` marks the
  active item by EXACT route, and 6.2.0 moved where an item points without
  moving the `active_route` the nav is told about — so with
  `remember_position` on, the child you were inside was never marked. One
  function decides both now.

## 6.2.0

- **feat: `C_YUI_NODE` can remember where you left each child
  (`remember_position`).** A nav item pointed at the canonical route of its
  child, so a strip of children behaved like a row of tabs that forgets: open a
  topic inside one, move to a sibling, come back — and the tab is at its
  landing, with browser Back the only way to what was open. Reported from the
  agent console's Schemas workspace, where the strip really is a row of tabs.

  With the attr on, the item points at the child's route plus the tail last
  active under it. It stays a real position, so clicking is a navigation like
  any other: nothing redirects, nothing argues with the url, and a bare
  navigation to a child records "its home" and the item follows. Off by default
  — a tree whose children are pages wants the item to BE the destination.

  A zone-projected nav is rebuilt from a signature of its items; that signature
  now carries each item's route, because with this attr an id never moves while
  its destination does.

## 6.1.2

- **fix: publishing a node click is OPT-IN (`with_node_click`).** 6.1.1 made
  `C_YUI_TREEDB_SCHEMA` publish `EV_NODE_CLICK` whenever it had no
  `node_route`, which is right for the host that wants it and wrong for
  everyone else: the CHILD subscription model subscribes a host to ALL of a
  child's events, so an event published unasked turns a click into "Event NOT
  DEFINED in state" in hosts that never wanted one. Two of them ship in this
  repo — `C_YUI_TREEDB_TOPICS`, which mounts this view as its schema landing
  and passes a route only when the app gave it one, and the offline demo, whose
  subscriber is the yuno. Both are back to dropping the click; the schema
  editor asks for it and declares the event.

## 6.1.1

What running 6.1.0 against a real yuno found. Nothing consumed it in
between; this is the schema editor as it should have shipped.

- **fix: `autolink` goes with a CREATE and with nothing else.** It
  rewrites a node's links from the fkey fields the record carries, so on
  a PARTIAL update — which is every update this editor makes, since it
  writes only what changed — it finds none and reads that as "no
  parents". Raising a topic's `topic_version` therefore DETACHED that
  topic from its treedb: the version moved, the write answered success,
  and the topic disappeared from the schema. The store had to be
  repaired by hand with `link-nodes`. The rule now lives in
  `schema_write_options.js`, pure and tested, next to why a create goes
  through `update-node` at all (only that path carries `autolink`, and
  without a link a new column belongs to no topic).

- **fix: an unset `blob` column comes back as `{}`, and that is not a
  value.** Read as one, a 4-topic schema exported 1229 lines of empty
  objects — and `'hook': {}` in a literal is a hook the treedb builds
  and nothing writes. `is_empty_value()` answers it once, for the
  export, the desc, the import plan and the row that drew an arrow
  pointing at nothing. The topic record's own `_geometry` is storage
  too, and does not travel; a column NAMED `_geometry` is a real column
  and stays.

- **fix: an empty number field is ABSENT, not zero.** A new column left
  with no `fillspace` stored 0, so the schema default of 10 never
  applied.

- **feat: a name that is not unique carries its id.** A store can hold
  two generations of one schema — the projector never deletes, so a
  treedb re-keyed by a newer SDK keeps its rowid-keyed rows beside the
  qualified ones, both children of the same treedb with the same name.
  Drawn as two identical rows that behave differently that reads as a
  bug; the id is shown, and it is what the url carries, so the row that
  was clicked is the row that opens.

- **feat: `yi-grip-vertical` and `yi-database`.** Both were referenced
  and neither existed, which renders as a solid black square.

## 6.1.0

The schema an operator edits, edited as a schema.

- **feat: `C_YUI_SCHEMA_EDITOR`.** Every schema a yuno holds lives in its
  `treedb_system_schema`, stored as data in three flat topics linked by fkeys —
  `treedbs` → `topics` → `cols`. That is the right storage and the wrong screen:
  adding one column to one topic meant finding it in a table holding every
  column of every topic of every treedb the yuno has, composing the parent fkey
  by hand, and remembering to raise a `topic_version` that nothing asks about.
  The new view puts the schema back together and edits that — treedb → topics →
  columns in declared order, with the qualified id, the fkey, the place among
  the siblings and the versions composed underneath.

  **The versions are the point.** `topic_version` is what publishes a change of
  a topic's columns; leave it and the persisted `topic_cols.json` masks the
  whole edit, the restart succeeds and nothing moved. `schema_version` is what
  publishes the schema as a whole, and raising it is safe because re-projection
  from C compares `c_schema_version`, the version of the literal
  (`c_treedb.c`). Every write carries both.

  Also in the view: **columns reorder by dragging** (`order` is a field, so a
  drop writes only the rows whose place actually changed); the **flags** as
  checkboxes that say what they do, with `hook` and `fkey` turning each other
  off; the treedb **drawn from the records being edited**; **check**, which
  reports what the treedb would refuse before the restart that finds out;
  **export** as the C literal, because an edit made here works and lives
  nowhere the next build knows about; and **import** as a plan shown before it
  runs, since it is the one operation here that can delete a column.

  The logic is pure and tested apart from the view: `schema_model`,
  `schema_validate`, `schema_descs`, `schema_to_c`, `schema_import`,
  `schema_flags` — 118 tests.

- **feat: `C_YUI_TREEDB_SCHEMA` publishes a node click when it has no
  `node_route`.** With a route the click IS a navigation and that view still
  makes it. Without one it used to be dropped; it is published now, because it
  is still an action and it belongs to whoever mounted the view — the schema
  editor draws the same picture inside its own screens, where a topic opens in
  place and no hash is involved. A host that subscribes must declare
  `EV_NODE_CLICK` in its own FSM, as with every event a child publishes.

## 6.0.0

A dependency-only major, like 5.0.0: no API moved and nothing this library
exports changed shape. The peer floor for `@yuneta/gobj-js` goes to
**`^7.13.2`**, because everything below only works with it.

- **feat: a `qualified` pkey is a key the store hands out, and it is not the
  label.** The SDK re-keyed the `topics` and `cols` topics of
  `treedb_system_schema`: they used to carry a rowid, they now carry the
  qualified name — the id of the parent, a dot, and the record's own name
  (`treedb_appdb.yunos.yuno_role`). Three places had to learn the
  word, and each was wrong in a different way without it:

  - `treedb_node_label.js` labelled by the secondary key when the pkey was
    `rowid` or `uuid`. A qualified id does name the record, but it names every
    ancestor with it, and a card wants the leaf. The pkey stays as the
    tooltip, as it already did.
  - `C_YUI_FORM` made the pkey writable and **required** on create for
    anything that was not a rowid, so creating a column asked the operator to
    type `treedb.topic.column` by hand. A qualified key is composed by the
    store from the record's fkey and its name: readonly on create, blanked on
    the way out, and hidden as a table column.
  - an existing row of a rowid-keyed topic opens in **create** mode, because a
    rowid pkey has no update — which is why saving a column used to append a
    second one under the same name instead of changing it. A qualified pkey is
    stable, so the row opens for **update** and the edit lands on the node it
    came from.

  Against an SDK that still keys those topics by rowid nothing changes: the
  flag is simply absent and every path above takes its previous branch.

  **It needs gobj-js `>= 7.13.2`**, which is why this is a major. The flag
  becomes a `type` in `treedb_field_types`, a list gobj-js owns; on an older
  runtime the word is missing, `field_desc.type` stays at the plain `string`,
  and the three paths above take a branch that asks the operator to type
  `treedb.topic.column` by hand. It fails quietly, so the floor says it
  instead.

## 5.17.0

- **feat: the schema landing draws the schema, not dots.** `C_YUI_TREEDB_SCHEMA`
  drew one 40px circle per topic with its name underneath — which answered
  neither of the two questions a schema is opened for: what a topic holds, and
  what links to what. It now draws what the `.c` literals draw in ASCII
  (`treedb_schema_*.c`, `treedb_system_schema.c`): one CARD per topic listing
  its fields in schema order, and one edge per hook, leaving the row that
  declares the hook and landing on the fkey row of the child it names.

  The marks are the notation of those literals, so the drawing and the source
  read the same: `{}` dict hook, `[]` list hook, `()` single child, `(↖)` /
  `[↖]` / `{↖}` fkeys, `*` required, `#` the pkey. `dict` and `object` are one
  shape and `list` and `array` are another, exactly as tr_treedb's hook/fkey
  switches treat them.

  The edge endpoints are read from the declarations, not guessed:
  `'hook': {'yunos': 'realm_id'}` names both ends, and the backend fills the
  reciprocal `fkey` mapping at treedb_open, so a schema whose parent declares no
  hook still draws its edge. A self-referent hook (a tree) draws as a loop
  instead of being dropped.

  Nothing is asked of the backend: it is still built from `descs` alone, no data
  and no round trip. A theme switch repaints the cards in place — they are HTML,
  so their colours live in their markup — keeping the user's zoom, pan and any
  dragged node.

  Why it matters: the node graph next door (`C_G6_NODES_TREE`) draws RECORDS, so
  on `treedb_system_schema` — whose records ARE schemas — it draws one box per
  column, hundreds of them, each labelled by a pkey that is a rowid. That is a
  correct picture of the storage and an unreadable picture of the schema. This
  view answers the schema question; that one answers the data question.

- **feat: the node graph labels a record by its NAME, not by its rowid.**
  `C_G6_NODES_TREE` drew every card with `record.id`. A topic whose id column
  is flagged `rowid` or `uuid` keys its records by a value nobody reads — that
  is the point of those flags — and the name lives in the secondary key the
  topic declares. On `treedb_system_schema` that meant a graph of cards reading
  "181", "225", "193".

  The new `node_label()` (`treedb_node_label.js`, pure and unit-tested) reads
  the pkey column's flags from the desc and, when the key is synthetic, takes
  the first `pkey2s` field that the record actually carries. The pkey is never
  lost: it stays as the card's tooltip, on both the chip and the entity card.

  Declarative, not guessed — but it needs the descriptor to CARRY `pkey2s`,
  which `tranger2_topic_desc()` did not clone at **SDK 7.13.0** or earlier. Against an
  older node the desc has no `pkey2s` and the label falls back to the id, which
  is exactly the previous behaviour.

- **test-app: a third entry point, `schema.html`**, mounting
  `C_YUI_TREEDB_SCHEMA` alone against the real yuneta agent schema
  (`src/schema_yuneta_agent.json`, extracted from
  `treedb_schema_yuneta_agent.c` with the fkey mappings the backend derives).
  It exists so the rendered graph can be held against the reference ASCII
  drawing in that `.c` — offline, no backend, both themes.

## 5.16.0

- **feat: `readonly` on the treedb GRAPH.** `C_YUI_TREEDB_GRAPH` takes the same
  `readonly` attr the topics editor got in 5.15.0, and it is the other half of
  the same fact: only the **master** of a treedb's tranger can write, and every
  write against a replica comes back as an error toast.

  In the graph the whole write surface hangs off ONE mode: `edition` is the only
  operation mode that draws the create / delete / link affordances. So
  `readonly` drops it from the mode select, and — because the mode is a
  PERSISTED user preference — a graph left in edition on a master comes back in
  `reading` on a replica instead of opening with buttons that cannot work.

  The five write events (`EV_CREATE_NODE`, `EV_UPDATE_NODE`, `EV_DELETE_NODE`,
  `EV_LINK_NODES`, `EV_UNLINK_NODES`) are refused too, with a `log_error` naming
  the treedb. That gate is not redundant with the missing button: the G6 child
  raises the same events from its undo/redo history and from saving the node
  GEOMETRY, neither of which goes through the toolbar.

- **feat: the graph reports its writes with `EV_RECORD_WRITTEN`**, the event
  `C_YUI_TREEDB_TOPICS` has published since 5.14.0, now raised by
  `C_YUI_TREEDB_GRAPH` as well when the yuno accepts a `create-node`,
  `update-node`, `delete-node`, `link-nodes` or `unlink-nodes`.

  A host that edits a SCHEMA is not finished when the record is written — the
  yuno still has to be restarted to re-read it — and it cannot learn this from
  the treedb's own `EV_TREEDB_NODE_*` events, which arrive for every writer and
  would have it answering its own writes in a loop. Without this, a schema
  changed in the graph left the host showing no pending work at all.

  The kw gains a `command` field in **both** gclasses (additive): in a graph a
  LINK is as much a write as a record is, and `{topic_name, record, created}`
  cannot describe one.

  One topic is deliberately **not** reported: `__graphs__`, which the graph
  writes itself — one record per topic — every time the layout is saved. That
  is the view's own bookkeeping, and reporting it would tell a schema editor
  that the schema changed because somebody dragged a node.

- **fix: an updated node the table never loaded threw an unhandled rejection.**
  `C_YUI_TREEDB_TOPIC_WITH_FORM` fed every `EV_LOAD_NODE_UPDATED` straight to
  Tabulator's `updateData()`, which REJECTS on a row it cannot find — and
  nobody awaits it, so it surfaced as a bare *"Update Error - Unable to find
  row"* naming neither the gclass nor the topic. It asks for the row first now,
  the way the delete path already did: a table nobody has opened holds no rows
  and the event is not news (its rows are read when the topic is shown), while
  a row missing from a LOADED table is logged.

  It took a second view writing to the same treedb to surface: a topic editor
  alone only ever hears about the records it just wrote itself.

## 5.15.0

- **feat: `readonly` on the treedb editor.** `C_YUI_TREEDB_TOPICS` (and the
  per-topic `C_YUI_TREEDB_TOPIC_WITH_FORM`) take a `readonly` attr, propagated
  to every topic: no edition mode, no *new* / *delete* / *paste*, no in-row edit
  icons, and the record form opens with its cells not editable and only `copy`
  on the toolbar. The form still opens — looking at a record is the point of a
  replica.

  It exists because only the **master** of a treedb's tranger can write, and
  the yuno refuses otherwise (SDK 7.13.0, `treedb-info` answers whether it is).
  Until now the editor offered every write affordance on a replica and turned
  each click into an error toast — and before the yuno refused, into a row that
  looked saved and was already lost.

  Two things this is careful about:

  - the decision is one pure, tested function (`treedb_write_plan.js`, 9 tests)
    instead of five `!readonly && with_x` expressions scattered through a DOM
    builder — which is five places to forget the sixth. It also replaces the
    `// TODO set according the authz` that had the write buttons hardcoded to
    `true`;
  - and the write **events** are refused too, in both gclasses, with a
    `log_error` naming the treedb. Hiding a button is not refusing a write: the
    event can still arrive from a keyboard path or a form that outlived the
    flag, and silently ignoring it is the behaviour this change exists to stop.

## 5.14.2

- **fix: four registration guards that could never fire.** They were written
  against a contract the runtime did not keep — `gclass_find_by_name()` answers
  `undefined`, not `null`, for a name it does not hold (fixed at its own layer in
  gobj-js 7.12.0) — so `=== null` was always false and `!== null` always true:

  | Site | Was | Meant to |
  |---|---|---|
  | `c_yui_treedb_topics.js` (schema landing) | `=== null` | refuse to build the graph and say *"C_YUI_TREEDB_SCHEMA not registered by the app"* |
  | `c_yui_treedb_topics.js` (raw JSON) | `=== null` | same, for `C_YUI_JSON` |
  | `c_yui_treedb_graph.js` (raw JSON) | `=== null` | same |
  | `shell_route_map.js` (site map) | `!== null` | **use** `C_YUI_WINDOW` only when the app registered it |

  The first three left a missing gclass to surface one frame later as *"can't
  access property jn_attrs, e is null"* — thrown by the code using the gobj
  `gobj_create` had refused to build, an error naming neither the gclass nor the
  app that forgot to register it. The fourth is the dangerous one: it took the
  *preferred* branch and tried to build a floating window out of a gclass that
  was not there, where the fallback overlay was sitting right below.

  All four are truthiness tests now, which read correctly against **any**
  gobj-js: this release does not raise the peer floor, and does not need
  7.12.0 to be right.

## 5.14.1

- **fix: `C_YUI_TREEDB_TOPIC_WITH_FORM` knows the `rowid` type.** A topic keyed
  by rowid — which is how the `__system__` treedb stores a schema since SDK
  7.13.0 (`topics` and `cols` carry the `rowid` flag on `id`, the name living in
  the `value` pkey2) — logged
  *"transform\_\_treedb\_value\_2\_table\_value() unhandled type 'rowid'"*
  once per cell, on every render of exactly the two topics a schema editor
  exists to edit. The value passed through and the form worked; it was noise,
  and noise that hid whatever real error came after it.

  The column also reads like the number it is now: right-aligned and sorted
  numerically, because sorted as text `"9"` lands after `"69"`.

  The same switch still has no case for `uuid`, `password` and other scalar
  types nobody has met yet. They are deliberately left out: each needs its own
  decision (a password must NOT be rendered as it comes), and inventing them
  blind is how a hash ends up in a table cell.

## 5.14.0

- **feat: `C_YUI_TREEDB_TOPICS` publishes `EV_RECORD_WRITTEN`.** The view
  refreshes itself from the treedb's own `EV_TREEDB_NODE_*`, which arrive for
  every writer. That says nothing a host can act on: a schema editor, where
  changing a column also has to raise the versions that publish the change,
  cannot use them without answering its own writes in a loop. The new event
  says the one thing those cannot — THIS view has just written THIS record, and
  it succeeded — carrying `{treedb_name, topic_name, record, created}`.

  (Backfilled: 5.14.0 shipped without this entry.)

## 5.13.0

- **feat: `C_YUI_TREEDB_TOPIC_WITH_FORM` opens a cell's JSON.** Clicking a cell
  of a col that holds a JSON document — `dict`, `list`, `object`, `array`,
  `blob`, `template`, `coordinates`, `gbuffer` — shows the whole value in the
  standardized adaptive dialog, rendered by a hosted `C_YUI_JSON`.

  The cell has only ever shown the first 20 characters of `JSON.stringify()`,
  which for the fields that carry the actual configuration of a node is a
  preview of the opening brace. The value was reachable only by opening the
  edit form, which needs edition mode and offers a raw text editor for
  something you just wanted to read. The viewer is read-only, collapsed and
  searchable, issues no command, and touches no backend: the record is already
  in the table.

  The click crosses the machine (`EV_SHOW_CELL_JSON {row_id, col_id}`), like
  every other action of this view; the kw carries the IDENTITY of the cell and
  never the value, so the trace stays readable. A cell whose document is empty
  gets no link and ignores the click.

  The preview is now built as a DOM node (`JSON_CELL` / `JSON_CELL_ICON` /
  `JSON_CELL_PREVIEW`) instead of a bare string: record data is no longer
  parsed as markup on its way into the cell. The link title carries the
  `show json` i18n key.

## 5.12.0

- **feat: `C_YUI_TREEDB_TOPIC_WITH_FORM` shows the topic's schema.** A new
  toolbar button (`with_schema_button`, on by default) opens the topic's
  `desc` — pkey, cols, types, flags and fkey targets — in the standardized
  adaptive dialog, rendered by a hosted `C_YUI_JSON`.

  The table shows the data; this shows the contract the data answers to, which
  is what you need when a value is refused, a link does not appear, or a
  column is read-only for a reason nobody remembers. It was reachable before
  only by reading the backend's schema by hand.

  A viewer and not a `<pre>` dump: a forty-column topic is legible collapsed
  and searchable, and it is exactly what the JSON viewer already does. The
  desc is already in the gobj, so the dialog issues no command and touches no
  backend. The click crosses the machine (`EV_SHOW_SCHEMA`), like every other
  action of this view.

  `register_c_yui_treedb_topic_with_form()` now auto-registers `C_YUI_JSON`
  when the app has not, the same courtesy it already did for `C_YUI_FORM`, and
  `register_c_yui_json()` became idempotent so an app that registers it
  explicitly — in whatever order — no longer trips *"GClass ALREADY created"*.

## 5.11.1

- **fix: `yui_shell_confirm_danger()` is exported from the package root.** Its
  three siblings — `confirm_ok`, `confirm_yesno`, `confirm_yesnocancel` — were
  all in the barrel, and the destructive one was not. So the dialog this
  library's own comment tells you to use for *"this deletes an account"*, the
  one with the red button and the safe answer last, was the single one that
  `import { … } from "@yuneta/gobj-ui"` resolved to `undefined`.

  A missing export fails at the call, not at the import, so it reads as a bug
  in the caller. The only consumer had reached for the deep import
  (`@yuneta/gobj-ui/src/shell_modals.js`) and moved on, which is exactly how an
  omission like this survives: the workaround works, and it works quietly.

  Deep imports keep working — the `./src/*` exports map is unchanged — so this
  breaks nothing and only widens what the barrel offers.

  Found while writing the gobj-ui API reference for doc.yuneta.io.

## 5.11.0

- **feat: `yui_install.js` — offer the PWA install, on the app's schedule.**
  Chrome shows its own install banner on a heuristic nobody can read, and once
  the mini-infobar has been dismissed — or the app installed and removed — it
  goes quiet on that origin for about three months. The app then LOOKS
  uninstallable when it is only unadvertised, and the way in is buried in the
  browser menu.

  So the banner is refused and the event kept: `yui_install_ask_once()` asks
  with the family's own dialog, once per browser, and `yui_install_prompt()`
  opens the real system dialog from a button whenever the app likes.
  `yui_install_can()` is false on a browser that never offered (Firefox,
  Safari), so nothing is promised that cannot be delivered.

  **The event arrives before the bundle is parsed**, and one nobody caught
  cannot be asked for back, so the catching belongs in a tiny script the app
  serves from `public/install-prompt.js` and loads with `<script src>` — never
  inline, which every SPA's `script-src 'self'` would drop without a word.

  Ported from yunomúsica, which had it first.

## 5.10.0

- **feat: `yui_button_mark_done()` / `yui_button_unmark()`** — show a button as
  done (check glyph + a caller-supplied label) and put it back. The copy
  helpers give no sign of their own, and a clipboard that works silently reads
  exactly like one that failed.

  The TIMING deliberately stays out of the library: the view arms its own
  `C_TIMER` and calls `yui_button_unmark()` from the timeout action, so going
  back is an FSM transition that shows in the machine trace instead of a
  `setTimeout` nobody can see. gobj-ui owns the look, the view owns the when.

## 5.9.0

- **feat: shared clipboard helpers, so any table can hand over its rows.**
  `yui_clipboard.js` adds `yui_copy_text()`, `yui_copy_json()`,
  `yui_table_rows()` and `yui_copy_table_json()`. A table that wires the last
  one copies **what the user is looking at**: the selected rows when there is
  a selection, otherwise every row the current filters leave on screen, in the
  order shown.

  Four views had each grown their own copy code and it had drifted: two of
  them wrote unindented JSON, and two reported nothing at all when the write
  failed. The shared helpers indent four spaces — the width the rest of the
  family uses to show structure — and log on every failing path.

  They also handle what a bare `navigator.clipboard.writeText()` does not: the
  API is absent in an insecure context (plain http, some embedded webviews)
  and REJECTS when the document has lost focus, which is easy to trigger from
  the very click asking for the copy. A hidden-textarea copy covers both
  instead of failing silently.

## 5.8.2

- **fix(shell): a toolbar dropdown no longer opens off-screen.** The panel
  was anchored to one edge of its trigger — `right` for a `navbar-end`
  item, `left` otherwise — and only the anchored edge was guarded against
  the viewport. A right-aligned panel whose trigger sits near the LEFT of
  the bar therefore hung off the left side, which is what *every*
  `navbar-end` trigger does under `dir="rtl"`: in Arabic the language menu
  opened at `left:-60px` with its first characters unreachable. The panel
  is now measured once it is in the DOM and clamped inside the viewport on
  both edges. Positions in LTR are unchanged.

## 5.8.1

- **fix(treedb table): the search stretches on mobile, and its placeholder
  finally speaks the user's language.** The toolbar already put the record
  actions left and the tools (search + refresh) right, wrapping to a second
  row on a phone -- but that second row kept its natural width, so the search,
  the most used control of the two, stayed the narrowest thing on screen with
  dead space beside it. The tools group now takes the full row and the search
  takes what the refresh does not.

  The width moves from an inline `style` to a rule, because an inline
  `max-width` wins over any class and no media query could have widened it.

  The placeholder was the literal `'search...'`: a placeholder is not a text
  node, so `refresh_language()` could never reach it and it stayed English in
  every language. It now carries `data-i18n-placeholder`.

  New logical class names on the blocks -- `TREEDB_TABLE_TOOLBAR`,
  `TREEDB_TABLE_ACTIONS`, `TREEDB_TABLE_TOOLS`, `TREEDB_TABLE_SEARCH` -- so
  the bar is identifiable in the inspector and stylable without leaning on
  Bulma's utility classes.


## 5.8.0

- **feat(modals): `yui_shell_confirm_danger()` — a destructive confirmation
  whose button is RED.** `yui_shell_confirm_yesno()` puts its yes in `is-link`,
  which is the right colour for *"do you want to continue"* and the wrong one
  for *"this deletes an account"*: the two read the same at a glance, and the
  destructive one is precisely the one that must not be clicked by reflex.

  Defaults to `type: "danger"` (the tinted error icon), and the safe answer is
  the LAST button, so Escape, the backdrop and the X all resolve to it. Returns
  a `Promise<boolean>` that is true only if the red button was pressed.


## 5.7.0 / 5.7.1 / 5.7.2

- **feat(`C_YUI_FORM`): the bottom toolbar is configurable — `toolbar` attr.**
  A list of button names, in the order you want them: `["save"]` for a dialog
  with one action, `[]` for no toolbar at all, and the default is the five it
  has always shown, so nothing moves for a caller that says nothing.

  It exists because the toolbar was hardcoded. A three-field sign-up dialog
  with a single action still got **save + undo + clear + copy + paste**, and
  the only way out was to stop using this gclass and hand-build the form —
  which is exactly what one consumer had just done.

  Save/undo/clear stay on the left of the bar and copy/paste on the right, the
  split the layout has always drawn, so dropping one whole group leaves no hole
  in the middle. An unknown name is **reported and not silently dropped**: a
  typo in the list would otherwise remove the save button with no trace of why.

  The choice lives in `form_toolbar_plan.js` as a pure function, tested apart
  from the DOM (`plan_toolbar`).

  **A toolbar with a single group is centred** (5.7.2). With `space-between` and one
  group the button sits against a border with the whole gap on the other side.
  The choice is made here and not in the caller's CSS because the class that
  spreads them is a Bulma helper, and those carry `!important`: an app rule
  cannot win against it.

  `set_changed_stated()` no longer assumes save and undo are both there
  (5.7.1). They
  were looked up and used without a guard, so the first change typed into a
  form that had dropped one died with *"can't access property setAttribute, a
  is null"* — found by the consumer's own QA the moment the attr was used.


## 5.6.0

- **feat(`C_YUI_SHELL`): a toolbar item can carry a badge.** `badge` on the item
  seeds the first paint and
  **`yui_shell_set_toolbar_item_badge(shell, item_id, value)`** moves it — which
  is the interface that matters, because a count is a runtime fact. An icon-only
  toolbar button is a link; the badge is what makes it a signal, and an alarm
  bell without a number cannot say whether anything needs you.

  `0` / `""` / `null` / `false` clear it (a badge reading "0" draws the eye to
  say nothing); over 99 renders `99+` (the toolbar is a fixed-width row and a
  four-digit pill pushes its neighbours off a phone screen); a string passes
  through for states that are not counts. An unknown item id is a silent no-op,
  and re-writing the same value touches no DOM — the badge is a `role="status"`
  live region and would otherwise be announced again on every tick. It is
  `role="status"` rather than `aria-hidden` because the button has an explicit
  `aria-label`, which REPLACES its content for a screen reader: a badge inside
  it would be silent.

  Anchored to the icon, not to the button — with its label on, the button is
  wide and a badge in its corner would float away from the glyph it counts.

- **docs(`C_YUI_NAV`): stop advertising a `badge` that never existed.** The item
  contract had listed it for a long time and NOTHING rendered it anywhere in the
  library, so it read as an available feature. The toolbar has one now; a menu
  item still does not.


## 5.5.0

- **feat: `C_YUI_SERVICE_VIEW` + `yui_mount_service_view()` — mounting a view
  that talks to a backend.** A view asks for data with
  `gobj_command(remote, …, src = itself)`, and `C_IEVENT_CLI` routes the answer
  back with `gobj_find_service(gobj_name(src))` — which only finds REGISTERED
  services. Neither host creates one (`C_YUI_SHELL` uses `gobj_create()`,
  `C_YUI_NODE` `gobj_create_pure_child()`), so such a view never received a
  single answer: it sat empty while the ievent logged "service not found" once
  per answer. The second half of the same problem: a route's `target.kw` is
  static JSON and cannot carry the live transport pointer.

  Both halves had been written **four separate times in three repos**
  (`c_treedb_view.js` and three views of app A and
  app B), each header explaining the same thing. Two shapes,
  because the callers are not alike: `yui_mount_service_view(host, spec)` for a
  wrapper that keeps its own extras on top (bridging url segments into the
  hosted view, rebinding it when a connection drops — app/route logic that does
  not belong in the library), and the `C_YUI_SERVICE_VIEW` gclass for a route
  with no extras at all.

  Deliberately NOT done: making the hosts create services. That would make every
  routed view an inter-yuno endpoint by default — against the framework's own
  rule that only named services are — and a name collision does not fail loudly:
  gobj-js logs "service ALREADY REGISTERED. Will be UPDATED" and REBINDS, so two
  mounts of one route would silently cross their answers. Opt-in per route
  instead.

- **fix(`C_YUI_NODE`): the tree's chrome strips render in the app's language.**
  A node renders its strips WHEN YOU WALK INTO IT — long after the app's
  one-shot `refresh_language()` over the shell tree — and its zone navs are
  appended into shell zones, outside the node's own `$container`. Neither pass
  reached them, so every strip showed its raw i18n key: `treedb`,
  `main database`, `data` in lower-case English next to a fully translated
  menu. That is indistinguishable from a MISSING key, so it reads as an
  untranslated app rather than as an unapplied translation, and it sent more
  than one person looking for the wrong bug. The strips already carried their
  keys (`C_YUI_NAV` tags every label); nobody applied the translator to them.

- **feat(`C_YUI_SHELL`): `yui_shell_translate(shell, $el)`.** Applies the
  registered translator to a freshly built subtree. The rule it names: DOM the
  LIBRARY builds after start up goes through here; APP view gclasses translate
  their own DOM (they own a `t`). The shell already did this ad hoc in three
  places (the mounted section index, the toolbar dropdown panel, an
  `EV_SET_ITEMS` rebuild) — those now call the helper, and `C_YUI_NODE` uses it
  for its strips and its empty-node notice. No-op without a registered
  translator, so nothing changes for an app that never calls
  `yui_shell_set_translator`.


## 5.4.0

- **feat(`C_YUI_NODE`): `nav_mode` — the three ways of showing the way in, as
  one knob.** A tree can now be asked for stacked strips (`"stack"`, the
  default and what it declares), a single `← parent` (`"back"`), or the trail
  as one breadcrumb line (`"path"`), at runtime:
  `yui_node_set_nav_mode(root, "path")`, or `"nav_mode"` in the root's
  declaration. `yui_node_nav_mode(node)` reads it.

  The shapes were all expressible before — `back` is `chrome_depth: 1` plus a
  `backbar` chrome on every branch, `path` is `projection.path` on the root
  plus `chrome_depth: 0` — but only by **rewriting the declarations**, and
  only the app knew which rewrite meant which shape. Two consequences made
  that the wrong place: `back` is not a root-level edit (projections do not
  inherit, so every branch had to be rewritten), and going back was lossy —
  restoring "stacked" meant re-imposing a canonical shape, so a branch that
  declared `vertical` chrome came back as tabs.

  So a mode is a **filter applied when the renders are asked for**, never a
  rewrite: `"stack"` is an exact restore by construction, per branch,
  including layouts the modes never mention. The `index` projection is
  untouched by every mode — how a node shows its children when it IS the page
  is not a statement about depth. The knob is **root-only** (a tree stacking
  strips at one level and drawing a breadcrumb at another would say the same
  thing twice, in two languages); on a middle node the call is refused with a
  log, not silently ignored. Modes are per tree, so an app can run `/admin` as
  a breadcrumb and `/alarms` as a backbar.

  `test-app`'s node lab cycles the three on the live tree (it cycled two
  before, by rewriting projections).

- **docs(`C_YUI_NODE`): chrome belongs to the node that declares it, so every
  branch declares its own.** The library was already right — a node's backbar
  is built with `back_route = my_route` — but nothing said the rule, and the
  README's own example showed the shape that breaks it: the pair
  `tabs@>=tablet` + `backbar@<tablet` on the root, and a child with only an
  `index`. Copied as-is (app B's `/admin` did), a subtree ends up with a
  single ← that belongs to the root and reads "← root" at every depth, instead
  of one ← per level going up one level. The rule is now a bullet in the
  README, the example declares the chrome on its child too, and SHELL.md's
  layout table has a `backbar` row that names it. `test-app`'s `/cards` was
  already the correct demonstration.


## 5.3.3

- **fix(`C_YUI_NODE`): a `link` node's viewer was given a box sized by its own
  content, not by the body.** `.NODE_CONTENT` is `flex: 0 0 auto` — right for
  a plain `content`, which is a header above the index projection and keeps
  its natural height, and wrong for a `link`, whose viewer IS the page. Sized
  by content it overflows its host instead of shrinking, which breaks the
  whole promise of a link: *a viewer cannot tell whether the shell mounted it
  at a declared route or a node did*. It could tell — the shell's stage bounds
  the height and the node did not.

  What made it more than a cosmetic overflow is what a viewer does with that
  box. `C_G6_NODES_TREE` MEASURES its own container to size its canvas, and
  documents the invariant it relies on: *"setSize does not change the observed
  box, so there is no feedback loop"*. That is true exactly while somebody
  bounds the height — under a link, nobody did, so the canvas grew the box it
  had just measured, the `ResizeObserver` saw the change and measured again,
  larger. The graph rendered slowly and appeared to expand without end, with
  the content pushed into a corner of a canvas hundreds of pixels taller than
  the viewport.

  A link's slot now carries `NODE_CONTENT_LINK` (`flex: 1 1 auto;
  min-height: 0`), the same box the stage gives a shell-mounted view. Verified
  in a real browser rather than in jsdom, which has no layout: before, the
  canvas was 1058px tall inside a 762px body and every ancestor's `scrollHeight`
  exceeded its box; after, the canvas is 714px and `box === scroll` at every
  level.


## 5.3.2

- **fix: `keep_on_navigate` never reached the overlay stack.**
  `push_overlay_history()` was given the option and dropped it on the floor,
  so the entry never carried the flag and `drain_overlays()` closed every
  panel anyway. The site map still closed on the first row click in an app
  with no window manager — 5.3.1 fixed a different bug on the same line and
  left this one standing.
  It shipped twice unrun for one reason worth writing down: the only app that
  opens the site map has a **window manager**, and a dock-managed window
  registers no overlay at all. The feature was verified in the one
  configuration where it is not used. `_qa_routing` now drives the shell
  contract directly — a panel and a plain overlay, one navigation, one closed
  and one not.


## 5.3.1

- **fix: the site map closed on navigation in any app without a window
  manager, and logged an error on every open.** `gobj_find_service()` answers
  **undefined** for an absent service, not null. Handing that to a
  DTP_POINTER attr fails the whole kw — so `manager: undefined` did not just
  print "attr undefined: manager", it took `keep_on_navigate` down with it:
  the window registered as a plain transient overlay and the resting-route
  drain closed it on the first row click. One cause, both symptoms.
  `yui_dev.js` already documented this exact trap and guarded with `|| null`;
  the site map does the same now.
- **fix(dev window): a monitor is watched WHILE navigating.** The developer
  window closed on every route change, which made it useless for the one job
  it has. It declares `keep_on_navigate` now — the behaviour a dock-managed
  window already had, for apps with no dock.


## 5.3.0

- **feat(shell): `remember_section_position` — a menu click returns to where
  you were in that section.** Walking four levels into a section and then
  visiting another one lost the position: coming back landed on the section
  root, because that is what its menu item points at. Opt-in
  (`shell.remember_section_position`, default off — five apps ship on the
  current behaviour). The restore is a PUSH: the user chose to go there, only
  which spot inside was decided for them, so Back undoes it. The memory
  MIRRORS the url and never commands it (ROUTING §3): page-lifetime, not
  localStorage; the section root counts as a position, so deliberately resting
  there is what you come back to; a remembered route that no longer resolves is
  dropped; and only a MENU CLICK consults it — typed urls, deep links,
  Back/Forward and `yui_shell_navigate` are untouched — and only a click that
  ENTERS the section from OUTSIDE it. From inside, the click means the route it
  names: the mobile backbar of a `submenu.index` section ("← Section index")
  was being sent straight back to the leaf it was leaving, so the control
  looked dead.
- **demo(test-app): a chapter's lead becomes an ⓘ button on mobile.** Three or
  four lines of explanation cost nothing on a desktop and cost the fold on a
  phone — the reader scrolled past the explanation to reach what it explains.
  Prose from tablet up, a button below it, opening the standard adaptive dialog.
  The button carries the i18n KEY so the dialog translates at open time, and the
  click is delegated ONCE by the app's root service instead of giving a dozen
  wrappers an event, an action and a state apiece for the same affordance.
- **feat(`C_YUI_NODE`): `yui_node_set_chrome_depth()`.** `chrome_depth` was
  declarable but not reachable at runtime, which broke the rule the tree is
  built on — whatever the config can say, the API must be able to change. With
  `yui_node_set_projection` it is what lets an app offer "stacked tabs or
  breadcrumb" as a live choice, and it is TWO calls on ONE node: `path` draws
  from the tree root whoever declares it, and `chrome_depth: 0` there caps the
  strips of the whole subtree. Re-renders through the shell (a replace to the
  current route) because the depth is resolved along the active PATH —
  repainting only from the changed node would leave the ancestors' strips
  behind.
- **feat: `projection.path` — a breadcrumb, the second way to show depth.**
  Every ancestor painting its own chrome stacks one strip per level: fine at
  three, a wall at five, and a branch that caps the stacking (`chrome_depth`)
  then has nothing left saying where the user is — the URL knows, the screen
  does not. A node can now declare `projection.path` (`{"layout":
  "breadcrumb"}`) and get the trail as one line instead. It is a THIRD
  projection mode, not another layout, because of what it projects: `index`
  and `chrome` show a node's CHILDREN, `path` shows the way in — drawn from
  the tree ROOT down to the tip whichever node declares it, since a trail that
  starts halfway answers half the question. Each crumb is a live link to that
  level, with the tip marked, and `C_YUI_NAV` grew a `breadcrumb` layout
  (Bulma's markup, the same item/click/i18n contract as every other layout) so
  the node reuses the one renderer like it does for cards and tabs. The two
  modes sit side by side in the test-app: `/cards/energy/north` stacks strips,
  `/cards/energy/south` shows a breadcrumb, same tree and same URLs.

- **feat(shell): the site map can hide its reference rows, and never hides a
  navigation surface.** With one subtree per route, the second and third place
  a route is reachable from render as references carrying no structure. A
  `show references` toggle sits next to the filter (remembered for the page
  session) for reading the bare structure. It is **on by default**: a drawer
  entry and a toolbar shortcut are one line each, and they are exactly what
  someone auditing the navigation came for — what was ever noisy is the
  repeated SUBTREE, and that is gone for good rather than switched off. Two
  rules keep it honest: a reference stays hidden inside a matched subtree (an
  ancestor match must not smuggle it back), and hiding never EMPTIES a menu —
  a drawer whose entries all repeat the primary nav keeps its rows, or the map
  would quietly lie about what the app has. While a search is running a
  matching group heading still shows: a query that finds a name must not come
  back empty.
- **feat(`C_YUI_JSON`): depth guides, like the site map's.** Four characters
  of indentation carry the structure but stop being followable past level two
  without a line to follow. The viewer's rows are SIBLINGS with growing
  padding, not nested boxes, so there is no element to hang a `border-left`
  on: the guides are a repeating gradient bounded per row by
  `background-size`, one line per ancestor level, in a `--json-guide` variable
  shaded for both themes. The hover rule had to move from the `background`
  shorthand to `background-color` — the shorthand resets `background-image`,
  which would have wiped the guides on the one row the reader is pointing at.
  Demoed at `/jsontree` in the test-app: the component had no demo anywhere,
  which is a poor place to leave something whose whole job is to be read.
- **fix(shell): the site map's indentation guides were nearly invisible.**
  `1px dotted` in the weak border colour disappeared against the panel, which
  is a problem now that the map is four and five levels deep: at that depth
  the eye follows the guide, not the offset. Solid, in the stronger border
  shade — still chrome, but followable. Both are Bulma vars, so it re-shades
  itself in the dark theme instead of turning into a black hairline.
- **Indentation is four spaces, everywhere structure is shown as
  indentation.** The site map's tree and `C_YUI_JSON` indented in `rem` and
  dumped JSON with two; the raw view behind the same viewer disagreed with the
  tree in front of it. Now `JSON.stringify(v, null, 4)` throughout (viewer,
  dev panel, demos) and rendered trees indent in **`ch`** — four characters of
  the row's own monospace font, so the guides stay lined up with the text they
  belong to at any zoom. Written down in the README's conventions.

- **fix(shell): the site map leads with the STRUCTURE.** The toolbar group
  rendered before the nav, which put a shortcut ("Go to Cards", an
  account-menu entry) above the section it points at. Once each subtree is
  drawn once, that shortcut is a reference — so the FIRST `/cards` a reader
  met had no tree under it and the real one was thirty rows down. It also made
  the reference's own "shown above" a lie, since the owner was below it.
  Order is now nav → toolbar → other routes.
- **fix(shell): the site map drew a route's whole subtree once per surface.**
  A route reachable from the primary menu, a drawer and the account dropdown
  got three rows — and each repeated its entire branch. Bearable when a section
  had four children; noise once a `C_YUI_NODE` tree hangs there with fourteen,
  three times over. Every surface still shows its row, but only ONE carries the
  children: the first occurrence in the nav, then `other`, then the toolbar —
  the nav is where the structure lives, and hanging the tree off a toolbar
  shortcut would bury it inside the account menu. The rest render as
  references (live links marked "shown above", no branch), and **"you are
  here" never lands on a reference** — it marks the occurrence that owns the
  structure, which is also what stopped it appearing inside the account menu.
- **feat(shell): the site map is a NAVIGATION PANEL — every row click keeps it
  open, and it joins the dock.** Half its rows closed the window and half did
  not: a resting-route change was drained as a transient overlay (§6), while a
  subpath or action jump left it up. The same gesture meant two different
  things depending on which row you hit, and the useful behaviour was the
  accidental one. The map now opts into `C_YUI_WINDOW_MANAGER` when the app
  has one (minimise, restore and focus it like any other window), and declares
  the new `keep_on_navigate` when it does not — a window/overlay flag that
  opts OUT of the resting-route drain because it is a panel, not something
  floating above one view. `yui_shell_register_overlay()` takes the flag in an
  `opts` argument; the drain keeps survivors in their stack order so Escape
  still closes overlays in the order the user built them. Clicking the row you
  are already on no longer closes the panel either. **"You are here" follows
  the URL** while the panel is open (same exact-then-longest-prefix rule as
  the model), instead of pointing at wherever the user was when they opened
  it. Consequence of the dock, and deliberate: a dock-managed window registers
  no back-overlay, so **browser Back navigates instead of closing the map** —
  it is a workspace surface now, closed by the X, the dock or the toggle.

- **feat: `C_YUI_NODE` — a navigable position as a gobj, and navigation as a
  tree of them (PROTOTYPE).** The shell's menu tree is capped at two levels
  (`build_item_index` walks `item` + `item.submenu.items` and stops), which is
  why a section with sub-sections has to flatten its options into one tab
  strip. `C_YUI_NODE` models the other shape: *the gobj tree IS the navigation
  tree*, the URL is the path of node ids below a single declared
  `base_route`, and each node holds **how it wants its children seen**
  (`projection`, a `C_YUI_NAV` render config in two modes — `index` when the
  node is the tip, `chrome` when a child is showing). There is no
  primary/secondary nav any more, only a parent projecting its children,
  recursively, at any depth. A node may carry `content`, `children` or both.
  The declared `children` attr is **not** a privileged path: `mt_create` feeds
  it to the same `EV_ADD_NODE` the runtime API uses, so declarative and
  dynamic are the same code — `yui_node_add` / `yui_node_remove` /
  `yui_node_set_projection` / `yui_node_set_content` reshape a live tree, and
  a node added at 3pm is deep-linkable like one declared at boot. Routing
  stays inside the ROUTING.md contract: clicks publish `EV_NAV_CLICKED` and
  become a URL push, the shell's `EV_ROUTE_CHANGED` walks back down as
  `EV_ACTIVATE`, and the tree contributes its whole shape to the site map
  (`yui_shell_set_sub_routes`). A path segment naming no living child logs and
  rewrites the URL (replace) to the deepest living ancestor — with a dynamic
  tree the ground really can disappear under a bookmark. The shell is
  **untouched**: this rides on one declared route and its `subpath`.
  Demonstrated in the test-app's **Cards** chapter (four levels + a panel that
  mutates the live tree), driven by `_qa_nodetree.mjs` / `_qa_extra.mjs`.
  Two consequences of the model are wired in from the start:
    - **`chrome_depth`** — every ancestor painting its own chrome stacks one
      strip per level, which at depth 4 is three strips. A node declares how
      many its corner of the tree deserves (`0` none, omit = all) and the
      DEEPEST declaration on the path wins, so an intermediate node whose only
      job is to hold that number is a legitimate node.
    - **`link` — where the structural tree ends.** One gobj per structural
      node is right; one gobj per meter reading is not. A node declares a
      `link` ({kind, gclass, kw}) into a data space — a timeranger: millions
      of raw records, series/time, key/value — and mounts the viewer suited
      to that shape. It is then always the tip of the structure: the url
      keeps going, but its tail reaches the viewer as `EV_ROUTE_CHANGED
      {base, subpath}`, the same contract the shell gives a view, so a viewer
      is agnostic about being inside a tree. `link` + `children` (or
      `content`) is a config error. Without this the tree would answer a data
      url by rewriting it away as a dead path.
    - **the tree is a CONTRACT, so there is no reparent API.** A published
      path is a url a client may hold; the shape is versioned
      (`tree_version` + `yui_node_tree_version()`) and a rename migrates
      through `aliases` — the former id still resolves and the URL is
      rewritten (replace) to the canonical spelling, like an HTTP 301.
  `submenu.index` (what app A `/reports` runs today) is untouched and keeps
  its own demo at `/sectionindex`: while the model settles, the two coexist —
  there is no converter and no migration of the five consumers.
- **feat(shell): `config.shell.tree` — the ROOT can be a node, and then the
  shell is only the space.** The menu was the last thing the shell owned that
  the model says belongs to the tree: an app's primary options are just the
  root's children, and `menu.primary.render` (a layout per zone) always was a
  projection without an owner that could hold it. Declared as `shell.tree`, the
  root C_YUI_NODE projects its children into ZONES through the new
  `yui_shell_zone()` — a render config may carry `zone`, and such a projection
  PERSISTS (the rail is standing chrome: built once, then told where the user
  is, never rebuilt per navigation). The shell keeps what it is good at: zones,
  layers, stages, toolbar, overlays, theme, breakpoints. It synthesizes exactly
  one route entry for the tree, flagged `owns_subtree` — the single opt-in case
  where root `/` may match as an ancestor (`route_resolver.js`), so an app can
  have ONE declared route and unbounded depth. That does not lose the
  unknown-route diagnostic, it moves it to the node that knows its children's
  names. Comment keys (`_name_comment`, the established JSON idiom) are
  stripped before the tree block becomes a gobj's kw. Runnable reference:
  `test-app/tree.html` + `_qa_root.mjs`, served beside `index.html` so both
  navigation models can be compared in one browser.
- **fix(nav): a `C_YUI_NAV` created already knowing its active route never
  highlighted it.** `apply_active_route()` ran only from `rebuild()`, so the
  `active_route` passed at creation was ignored; the shell never noticed
  because it always follows creation with an `EV_ROUTE_CHANGED` that
  re-applies it. Any other host — a `C_YUI_NODE` building the chrome for the
  child it is about to show — got an unmarked strip. It is applied at the end
  of `build_ui()` now (and dropped from `rebuild()`, which calls `build_ui`).
- **feat(icons): `yi-bolt` and `yi-droplet`.** Two more mask rules in
  `yui_icons.css`, for electricity and water, and an undefined `yi-*`
  renders as a solid black square.


## 5.2.1

- **`C_YUI_TREEDB_SCHEMA`: clicking a node threw `ReferenceError:
  gobj_send_event is not defined`.** The module calls it to publish
  `EV_NODE_CLICK`, but never imported it, so the schema-graph landing broke on
  the first click on a topic node — in every consumer, the reference
  `gui_treedb` included. It was the only such omission in the package.

## 5.2.0

- **feat(shell): toolbar dropdown items can mark the ACTIVE option
  (`selected`).** A dropdown that *chooses* something — theme, language — had
  no way to show what is currently chosen: the panel rendered a flat list, so
  the user had to change the value to find out what it already was. Items now
  accept `selected: true`, which adds `is-selected`, `aria-checked="true"`, a
  trailing check, and switches the row's `role` to `menuitemradio`.

  The check element is always rendered and only hidden by CSS, so moving the
  selection never changes a row's width and the list does not jump.

  No new API to keep it in sync: the panel is rebuilt from the live config
  object on **every open**, so an app marks the active option by setting the
  flag on the config it already passed to the shell.

- **feat(shell): dropdown items accept an `image` glyph.** The `yi-*` set is
  CSS masks and therefore strictly **monochrome**, which cannot express a flag
  per language. `image` takes a URL or a `data:` URI and renders as `<img src>`
  — deliberately **not** as markup: an SVG loaded through `<img>` cannot run
  script, so the field stays safe even if a caller later feeds it a value that
  came from a backend. An API that took markup would be one refactor away from
  an XSS. Declaring both `icon` and `image` warns at validation; `image` wins.

- **feat(icons): `yi-check`.** The set only had `yi-square-check` (a boxed
  check), which reads as a checkbox rather than as "this is the one". Needed
  for the selection mark above.

- **feat(icons): `yi-upload`.** The set had `download` but not its pair, so an
  import/upload control had to borrow another glyph (`gui_treedb`'s Settings
  wore the same `yi-plus` on "Add connection" and "Import" — two buttons that
  become indistinguishable once the labels drop on mobile).

## 5.1.0

- **feat(icons): `yi-chevron-down` and `yi-chevron-up`.** The set only had
  `chevron-left` / `chevron-right`, and a `yi-*` class with no mask rule
  renders as a solid black square — so a disclosure control (folded `>` /
  unfolded `v`) had no icon to point at. Added as deliberate mask rules next
  to the other chevrons. First consumer: the fold/unfold chevron of the
  connections table in `gui_treedb`'s Settings.

## 5.0.1

- **fix(tabulator): the cell editor is legible again — it was shrinking and
  dimming on edit.** Two independent causes, both in `src/tabulator.css`:
  Tabulator builds its editor as a bare `<input>`, which inherits no
  typography from the cell, so the browser default (13.33px Arial) took over
  and the value visibly shrank and changed face the moment the cell entered
  edit mode (the theme's `.tabulator-editing {padding: 0}` shifted it
  sideways too). The editor controls — and the header-filter ones — now
  inherit `font-family`/`font-size` and restore the cell's 4px padding,
  filling the cell box. In dark theme the editor painted
  `--bulma-body-color`, the *dimmed* body text (l:71%), over a near-black
  wash; it now uses `--bulma-text-strong` (l:93%) over an elevated
  `--bulma-grey-darker` field with a link-coloured border, so the open field
  stands out from both row parities (l:9% odd / l:14% even). The
  `[data-theme=system]` block carried no editor rules at all — an app on the
  system theme with a dark OS got black-on-dark — and now mirrors the dark
  ones.

- **docs: app A now consumes this line from the npm registry**, not as a
  `file:` dep on the yunetas submodule (`@yuneta/gobj-ui@^5.0.0`). The v2 line
  therefore has two consumption modes: the in-repo yunos (`gui_agent`,
  `gui_treedb`) still resolve the checkout, so library work reaches them
  immediately, while app A only sees it after a publish. Practical
  consequence recorded in `README.md` / `CLAUDE.md`: the **published tarball**
  is on a consumer's critical path now, so `files:` must keep shipping `src/`,
  `index.js` and `vite-plugin-yuneta-html.js` — a change that only works from
  the checkout is a broken release.

## 5.0.0

**BREAKING — a dependency-only major.** No component API moved in this release:
both bullets below are peer-range changes, headlined by `maplibre-gl` going
ESM-only in v6. A consumer already on the 4.0.0 contract only has to raise its
own dependency floors.

- **BREAKING(deps): the remaining peer floors move to the versions this release
  is built and tested against** — `@yuneta/gobj-js` `^7.8.0` → `^7.8.7`,
  `i18next` `^26.0.7` → `^26.3.6`, `tom-select` `^2.6.0` → `^2.6.2`,
  `vanilla-jsoneditor` `^3.12.0` → `^3.13.0`. The floors were trailing what is
  actually in use: the in-repo yunos (`gui_agent`, `gui_treedb`) already sit at
  these versions, and because consumers must `resolve.dedupe` this list, the
  consumer's copy **is** the library's copy — so the declared floor has to name
  the version the suite ran against, not the oldest one that once worked. No
  API surface moved in any of the four. The test-app follows on `playwright`
  `^1.62.0` and `vite` `^8.1.5`.

- **BREAKING(deps): `maplibre-gl` peerDependency bumped to `^6.0.0`.** v6 is
  ESM-only with no default export, so consumers must `import * as maplibregl`.
  `C_YUI_MAP` migrated accordingly; the map API surface it uses (`Map`,
  `NavigationControl`, `GeolocateControl`, `LngLatBounds`, `Popup`, `Marker`,
  single-arg `GeoJSONSource.setData`, awaited `getClusterExpansionZoom`) is
  unchanged. A consumer that bundles the map with Vite 8 must also emit
  maplibre's worker + shared chunk itself and point `setWorkerUrl()` at them —
  Vite/rolldown cannot statically follow v6's dynamic
  `new Worker(new URL(<variable>, import.meta.url))`, and a `.mjs` worker is
  refused by browsers when the static host serves it as
  `application/octet-stream`. The test-app's `vite.config.js`
  (`maplibre_worker_assets`) + `src/main.js` are the reference wiring.

## 4.0.0

**BREAKING — five contract changes in one major.** Read the five `BREAKING`
bullets below before upgrading; the headline is that `yui_shell_navigate()` now
**pushes** history by default. Requires `@yuneta/gobj-js` **>= 7.8.0** (the
site-map filter's placeholder re-translates through its new
`data-i18n-placeholder` support). `C_YUI_TREEDB_SCHEMA` is barrel-exported from
this release (still marked a prototype — its shape may move).

- **feat(treedb-schema): `C_YUI_TREEDB_SCHEMA` is barrel-exported.** The
  schema-graph landing was reachable only by its deep module path, so it was the
  one component absent from `index.js` and from the README. It is public contract
  from this major (documented with its attrs and events), while staying marked a
  **prototype**: it is new, and its shape may still move. Apps that import it by
  deep path — `gui_treedb` does, deliberately, like every other component it
  loads, to keep the barrel's `uplot` import out of its bundle — are unaffected.

- **docs(readme): the public surface that shipped undocumented.** The
  `minimize`-needs-a-manager BREAKING had no README callout (4 of the 5 did);
  `yui_shell_show_modal`'s new `before_close` veto, `setup_frontend_view`, and
  the `attach_clear()` / `refresh_clear()` clear-(✕) norm were documented only in
  this changelog. The npm `description` still advertised the legacy GClass stack
  that `3.0.0` **removed**, and the consumer table listed only app A for v2
  (the in-repo `gui_agent` / `gui_treedb` consume it the same way).

- **fix(shell, nav): private state stops being a public attribute.**
  `C_YUI_SHELL` and `C_YUI_NAV` declared `SDATA(DTP_POINTER, "priv", …)` and
  reached it with `gobj_read_attr(gobj, "priv")` — a category error: attributes
  are the gclass's PUBLIC interface, so the two gclasses were publishing their
  own private state (anyone could `gobj_write_attr(gobj, "priv", …)`, and
  `gobj_read_attrs(gobj, -1)` dumped it). They were the only two gclasses in
  the codebase doing it; every other one uses `gobj.priv`.
  The root cause was a misreading recorded in the code itself — *"Per-instance
  private state (avoid the gclass-level PRIVATE_DATA)"*: `PRIVATE_DATA` is
  **not** shared between instances, `gobj_create` does
  `this.priv = json_deep_copy(gclass.priv)`, exactly like C's `PRIVATE_DATA`
  struct. The state moves back to `PRIVATE_DATA`, the `priv` attr is **gone**
  from both attr tables, and every access is the canonical
  `let priv = gobj.priv;` (44 sites, incl. `shell_modals.js`). The `|| {}`
  fallbacks went with it: `gobj.priv` is always an object.
  **BREAKING** only for code reading `gobj_read_attr(shell, "priv")` — that was
  never a supported interface (a gclass `.h`/module exposes attrs, commands,
  events, local methods and stats; private state is none of those).
- **fix(shell): the `stay` contract could re-fire its own action route — new
  `yui_shell_unpark_route(route)` + restore-then-event on deep-link.** Two
  defects of the same contract. (1) The reference `stay` wiring (an
  unconditional `history.back()` in the modal's `on_close`) broke when the
  shell's overlay DRAIN closed the modal during a navigation: the URL had
  already moved, so the back() landed on the stranded action entries and
  re-fired the action — the modal reopened and the navigation was hijacked.
  `yui_shell_unpark_route(route)` (barrel-exported) is the guarded
  replacement: it back()s only while the URL still sits on the route; the
  test-app's `/prefs` adopts it and ROUTING.md §7.1 now prescribes it.
  (2) Deep-linking/reloading onto a `stay` route fired the event BEFORE the
  underneath-mount fix-up, burying the overlay marker (rewritten to the
  resting hash) under the re-pushed action hash: the first Back kept the
  modal open while the URL flipped underneath, and the second re-fired the
  action. The fix-up now runs restore-then-event, like `back`/`none`, so the
  history gets the exact click shape (`[resting, action, marker]`) and ONE
  Back closes the modal. `_qa_prefs.mjs` grew both scenarios
  (back-after-deep-link, drain-no-refire).
- **fix(shell): a `back`/`none` action-route click no longer leaves a
  duplicate history entry.** The click pushed the action hash and the restore
  then `replaceState`d that entry to the previous resting route — two
  adjacent identical entries, one dead Back press per click. The click entry
  points (toolbar + nav) now detect URL-restoring action routes
  (`route_restores_url`) and navigate directly, skipping the push;
  `_qa_prefs.mjs` asserts the history grows by exactly the overlay marker.
- **fix(shell): declared route keys are normalized at index time.** Requests
  were normalized (`hash_to_route` / `navigate_to`) but the index keys were
  not, so a route declared `"/reports/"` (trailing/doubled slash) never
  matched its own clicks and the menu item was unnavigable. `build_item_index`
  and `yui_shell_set_submenu` now index the canonical form.
- **fix(shell): a route-table key holding an OBJECT but missing its leading
  `/` now logs instead of being silently dropped** (the silent path made a
  mistyped key read as "the menu entry doesn't work"). The `_name_comment`
  string idiom stays silent as designed.
- **fix(window-manager): the dock chip label re-translates.** The chip was
  painted once with the composed, already-translated title, so it kept the
  registration language for its whole life (the one gap left by
  `title_prefix`). `EV_REGISTER_WINDOW` now carries the split halves
  (`title_key`/`title_kind_text`/`title_prefix`); the chip renders the DATA
  half plain and the KIND half with `data-i18n` (CSS `·` separator, like the
  title bar), and the tooltip carries `data-i18n-title` when there is no
  DATA half. Needs gobj-js ≥ the `data-i18n-placeholder` release for the
  route-map filter (see below) but degrades gracefully.
- **fix(gobj-tree, json-graph): a theme change keeps the camera.** `ac_theme`
  rebuilt with the default fit-whole-view, throwing away the user's zoom/pan
  mid-inspection; both now refresh with `{preserve_view: true}`
  (`refresh_json` learned the option, mirroring `refresh_tree`).
- **fix(treedb-schema): a theme change keeps the camera here too.** The last
  canvas still doing the whole-rebuild-on-restyle: `ac_theme` called
  `build_graph`, which destroys the G6 instance and ends on
  `render().then(fitView)` — with `zoom-canvas`/`drag-canvas` on, the user
  lost zoom, pan and every dragged node. The theme-dependent styles moved to
  `node_style(dark)`/`edge_style(dark)` (one place, used at build AND on
  switch) and `ac_theme` now restyles the LIVE graph
  (`setTheme` + `setNode` + `setEdge` + `draw()`), rebuilding only when there
  is no graph to restyle (the "no topics" empty state). `EV_REBUILD` (fresh
  schema = new data) still rebuilds.
- **fix(theme): `yui_watch_theme` also watches the OS preference.** With
  `data-theme` absent (the "system" theme, declared by the `color-scheme`
  matrix), an OS auto-switch flipped the CSS but fired no `EV_THEME`, leaving
  every canvas on the old palette — the exact bug class the watcher exists to
  kill. It now listens to `matchMedia("(prefers-color-scheme: dark)")` too
  (deduped, so a pinned attribute never double-fires) and returns a single
  handle whose `disconnect()` tears down both sources.
- **fix(site map): the fallback sheet title re-translates** (it passed
  `t("site map")` — the translation — as the modal's `title`, so the
  data-i18n key was a translated string that never re-translated); the
  `gclass` column tooltip gained `data-i18n-title`; the filter placeholder
  re-translates via gobj-js's new `data-i18n-placeholder` support.
- **fix(map): the marker window title is DATA** — the marker's name now
  travels as `title_prefix` (never translated) instead of `title`, where a
  marker named like a locale key ("status") would have rendered translated.
- **fix(treedb-topics, treedb-graph): the JSON-viewer window is STOPPED
  before destroy** in the programmatic close path (topic switch / teardown),
  like the viewer beside it — destroying a running gobj logs two errors and
  skips `mt_stop`.
- **chore(index): barrel-export `yui_shell_set_sub_routes` (README documented
  it as the contributor protocol's other half), `yui_shell_register_overlay` /
  `yui_shell_overlay_dismissed` (ROUTING.md §6 documents them) and
  `yui_shell_unpark_route`.**
- **docs(changelog): backfill — the site-map tree fills its window with flex
  instead of a fixed 68vh** (CSS-only follow-up of the site-map viewer that
  had no bullet).
- **BREAKING(theme): the legacy `__yui_main__` theme path is retired; graphs
  follow the theme LIVE. New `src/yui_theme.js`.** The three G6 components
  asked a legacy C_YUI_MAIN `__yui_main__` service for the theme — read its
  `theme` attr, subscribe to its `EV_THEME`. Nothing ever *wrote* that attr, so
  it answered `"light"` for the life of the app, and no shell published
  `EV_THEME`. Worse, in `C_G6_NODES_TREE` the working mechanism (a
  MutationObserver on `<html data-theme>`) sat in the ELSE of that lookup, so
  merely *having* such a service swapped a live observer for a dead path; and
  `C_YUI_GOBJ_TREE_JS` / `C_YUI_JSON_GRAPH` never watched the theme at all —
  they read it once at build, so toggling to dark with the view open left a
  white canvas on a dark app. `C_YUI_JSON_GRAPH` also looked the service up
  with `verbose=true`, logging *"gobj service not found: __yui_main__"* on
  every mount under C_YUI_SHELL. Now: one `yui_theme.js` (`yui_theme_now()`,
  `yui_is_dark()`, `yui_watch_theme()`, exported from the `index.js` barrel),
  `<html data-theme>` as the single
  source, and the DOM mutation translated into `EV_THEME` so the gclass
  restyles in its ACTION. `C_YUI_GOBJ_TREE_JS` and `C_YUI_JSON_GRAPH` gained
  `EV_THEME` + `ac_theme`; `C_YUI_GOBJ_TREE_JS`'s private `gt_is_dark()` is now
  `yui_is_dark()`. With that, `__yui_main__` has no consumer left in the
  library and the test-app's `C_DEMO_MAIN` is **deleted** — the legacy service
  is gone from v2. `C_YUI_FORM` and `C_YUI_TREEDB_SCHEMA` dropped their own
  hand-rolled copies of the is-dark helper for `yui_is_dark()` (there were
  four); the schema graph, which also read the theme only at build time, now
  watches it and rebuilds. `C_YUI_FORM` deliberately does **not** watch: it
  reads at field-build time and the hosting dialog rebuilds it on every open,
  so re-rendering under the user mid-edit would throw away what they typed. **Migration:** an app registering a `__yui_main__` service
  for gobj-ui's benefit can drop it; set `<html data-theme>` instead (the shell
  toggle already does).
- **fix(gobj-tree): the popover's text was invisible on dark.** Its chrome
  used Bulma scheme vars (so the card went near-black on dark) but the rows it
  renders hardcoded `color:#1A1A1A` for the value and `#6B7280` for the label —
  near-black text on a near-black card, luminance 26 vs 22. The rows now use
  `var(--bulma-text-strong)` / `var(--bulma-text-weak)` like the chrome around
  them, so the popover follows the theme with no redraw (CSS vars flip with
  `<html data-theme>`).

- **fix(treedb-graph): the edition popovers were light-on-white on dark.**
  `create_popover_base()` (the shell behind the node/edge/create/confirm
  popovers) hardcoded `background:#fff` and set no text colour, while the
  labels inside inherit theirs — so once the app went dark the card stayed
  white and its text turned light: invisible. Same for the Cancel button
  (`background:#fff;color:#333`). Both now use Bulma scheme vars. Only reachable
  in `edition` operation mode, which is why the read-only detail popover (a
  different, already theme-aware path) looked fine.

- **fix(shell, treedb-graph): native controls follow the theme —
  `color-scheme` at `:root`.** The number input and select inside the graph's
  edition popovers styled only their border, so they fell back to the browser
  default (white + black) and stayed light inside a dark popover; they now take
  Bulma scheme vars. But their ORNAMENTS — spinner arrows, the select chevron,
  scrollbars — are drawn by the browser from `color-scheme`, never from
  background/color, and nothing declared it. `c_yui_shell.css` now does, keyed
  off the same `[data-theme]` Bulma switches on: `light` / `dark` explicitly,
  and `light dark` (follow the OS) when the attribute is absent — the "system"
  theme, where Bulma renders per `prefers-color-scheme`; pinning `light` there
  would force light controls inside a system-dark app. This reaches every
  native control in an app importing `c_yui_shell.css`, which is the point.

- **fix(json-graph): dark palette for the cards.** Its canvas followed the
  theme but the cards did not: fill, key text and the by-type scalar colours
  were hardcoded for a light card, so on dark they were cream rectangles with a
  dark-green/blue palette sinking into them. New `json_card_style(group, dark)`
  + `type_color(type, dark)`, same visual language as the gobj-tree's
  `role_card_style()` — tinted fill + group-colour border, brightened on dark.
  dict and list share a stroke, so each keeps a `tint` (teal / yellow) to stay
  apart at a glance alongside the dashed/solid border; the light theme renders
  exactly as before. Fixes an edge that drew with `colors.stroke` where the
  palette object no longer had one.

- **BREAKING(window, map, treedb-graph): the legacy `__yui_main__`/`EV_RESIZE`
  path is retired; every window is STARTED.** Windows were created with
  `gobj_create_service` and never started — `c_yuno`'s `mt_play` only starts the
  DEFAULT service, so each one showed up in every trace line as
  `!!C_YUI_WINDOW^<name>`, which is the framework saying the gobj is not
  running. The reason they were never started was circular: `mt_start`
  subscribed to `EV_RESIZE` from a legacy C_YUI_MAIN `__yui_main__` service, so
  `C_YUI_WINDOW` wired its resize natively in `mt_create` to be
  start-independent and nobody bothered starting them. That legacy path is now
  gone — C_YUI_SHELL provides no `__yui_main__`, so it never fired under v2, and
  where an app did provide one it just duplicated the native listener. Every
  window (`setup_dev`, the treedb graph/topics Raw JSON, the map marker, the
  tranger Keys/Raw JSON) is started at its creation site. Removed with it:
  `C_YUI_WINDOW`'s `mt_start`/`mt_stop` (now empty) and its `EV_RESIZE`
  action/event, `C_YUI_MAP`'s (whose `ac_resize` was an empty `// TODO` — the
  real mechanism is its `ResizeObserver`), and `C_YUI_TREEDB_GRAPH`'s (whose
  `ac_resize` only forwarded to `C_G6_NODES_TREE`, which already observes its
  own container). **Migration:** an app that publishes `EV_RESIZE` from a
  `__yui_main__` service can stop — nothing subscribes any more. Reading
  `__yui_main__.theme` is unaffected.
- **feat(window, modal): `title_prefix` — the data half of a title, so titles
  can change language.** Window and dialog titles are nearly always
  "<what> · <kind>" (`<topic> · keys`), and every caller composed that into
  one string: `` `${topic} · ${t("keys")}` ``. The result is not an i18n key, so
  i18next answers it with itself and the title stays in the language it was
  built in for the life of the window — a string must carry its key to
  change language, and a composed one carries none. `title_prefix` (data, never
  translated) now carries the "what", `title` stays the KEY for the "kind", and
  the two render as separate text nodes (`WINDOW_TITLE_PREFIX` +
  `WINDOW_TITLE_KIND`, `MODAL_TITLE_PREFIX` + `MODAL_TITLE_KIND`) so a
  `refresh_language()` re-translates just the kind half. The separator is a CSS
  `::before`, never a text node — `createElement2` trims text nodes and would
  eat the spaces around it. The dock chip joins both halves itself (it paints
  plain text, no `data-i18n`). Migrated: the Keys picker and every Raw JSON
  window/sheet (treedb graph, treedb topics, tranger view).
- **fix(map): the marker window is titled.** `c_yui_map`'s popup window passed
  neither `title` nor `header`, so its bar was empty — and several markers can
  be open at once, with nothing saying which is which. It now carries the
  marker's service name (`title_prefix`), a `yi-location-dot` icon and
  `logical_class: "MAP_MARKER_WINDOW"`.
- **fix(treedb-topics): `TOPICS_LOAD_ERROR` logical class.** The error banner
  was `treedb-load-error` — a logical name in lowercase, which the DOM
  convention reserves for styling. Same fix as the graph's `GRAPH_LOAD_ERROR`.
- **BREAKING(window): `C_YUI_WINDOW` paints its `title` in the title bar, and
  `title` is now an i18n KEY.** `title` only ever reached the dock chip, so a
  window without a hand-rolled `header` painted an EMPTY title bar: the Keys
  picker was anonymous, and the Raw JSON windows looked titled only because
  `C_YUI_JSON` re-titled itself INSIDE the body (doubling the title on mobile,
  where the host dialog draws its own header). The title bar now falls back to
  an `icon`+`title` strip (`WINDOW_TITLE`) when no `header` is given; `header`
  still wins, and stays the way to put more than a title up there (the dev
  monitor's toolbar, its two-line title). Callers that hand-rolled the same
  icon+text strip dropped it (`yui_frontend_view`, the site-map window), and
  the treedb/tranger viewers stopped passing `title` to `C_YUI_JSON` — the
  host titles it. **Migration:** pass `title: "some key"`, not
  `title: t("some key")` — the bar carries the key in `data-i18n` so it
  re-translates on a language change, and the dock chip translates it at
  registration. A composed title (`` `${topic} · ${t("keys")}` ``) is not a key,
  i18next answers it with itself, and it renders unchanged — as before.
- **fix(treedb-graph): "← topics" is pinned outside the scrolling toolbar.**
  It was `unshift`ed into `yui_toolbar()`'s left items, i.e. into the
  horizontally SCROLLING container it shares with layout / operation mode /
  refresh / raw json — so on a narrow viewport the only control that LEAVES the
  view could scroll out of reach. It is now a sibling of the toolbar, pinned
  first in the row (`GRAPH_TOOLBAR_ROW`), like the topics view's back button,
  whose plain non-scrolling strip never moves.
- **fix(treedb-graph): logical DOM class names.** Only the root carried one.
  Added `GRAPH_TOOLBAR_ROW` / `GRAPH_BODY` / `GRAPH_CANVAS` /
  `GRAPH_LAYOUT_LABEL` / `GRAPH_LAYOUT_SELECT` / `GRAPH_MODE_LABEL` /
  `GRAPH_MODE_SELECT` / `GRAPH_MODE_BUTTONS` / `GRAPH_REFRESH` /
  `GRAPH_LOAD_ERROR`, per the repo's uppercase-is-logical convention. This
  renames the lowercase logical names that were doubling as selectors
  (`graph_layout`, `graph_operation_mode`, `mode_buttons`, `treedb-load-error`)
  and the refresh button's `EV_REFRESH_TREEDB` class (an EVENT name used as a
  class); all of them were queried only from within this gclass. The dead
  `toolbar_yui_treedb_graph` (no CSS rule anywhere) is gone, and
  `graph-container` stays — it is a real styling hook (`lib_graph.css`
  `:fullscreen`).
- **feat(dev): `setup_frontend_view(self)` — the gobj tree in a floating
  window, peer of the developer window.** `C_YUI_GOBJ_TREE_JS` (the live gobj
  tree of the own yuno) already existed, but every app had to host it itself,
  and the only in-tree consumer mounted it as a full stage view behind an admin
  menu. The new helper (`src/yui_frontend_view.js`, exported from `index.js`)
  builds it the way `setup_dev` builds the developer monitor: a non-modal
  `C_YUI_WINDOW` named **`Frontend-View-Window`** (title bar + maximize +
  close + resize, `auto_save_size_and_position`, `logical_class`
  `FRONTEND_VIEW_WINDOW`), opting into the dock/taskbar when the app has a
  window manager. Hosts toggle it exactly like the developer window
  (`gobj_find_service("Frontend-View-Window", false)` → destroy, else
  `setup_frontend_view(gobj)`). The tree is created as a **pure child of the
  window**, so every teardown path — the ✕, or the host destroying the window
  to toggle the entry off — takes it down with it; the window body is a
  placeholder because `C_YUI_WINDOW` builds its UI in `mt_create` and cannot be
  handed a gobj that does not exist yet. The window title carries its `i18n`
  key (`"frontend view"`), so it re-translates on a language change; apps
  mounting it must define that key **and** `C_YUI_GOBJ_TREE_JS`'s own keys
  (`layout`, `gclass`, `full name`, `name`, `status`, `state`, `parent`,
  `children`, `(collapsed)`) — the library translates through the app's
  i18next. Wired into the test-app's account menu ("Frontend view", below
  "Developer window").

- **fix(shell): overlay↔history bookkeeping survives navigating with
  overlays open.** The old bookkeeping assumed an overlay's synthetic history
  entry was always ADJACENT to the current one. It isn't once the user
  route-navigates with Back-dismissable overlays open: their entries get
  **buried** beneath the new route entries — and dismissing one (X / Escape /
  code) blindly `history.back()`ed over a REAL route entry, **teleporting the
  user** to the pre-overlay route. The synthetic entry's state marker
  (`{__yui_overlay__: id}`) is now the authority everywhere:
  `overlay_dismissed` only retires the entry when its marker is the *current*
  history entry (adjacent → the back() is invisible), leaving buried entries
  inert (a later Back absorbs them as a same-hash no-op); the popstate handler
  treats only landings on **the marker's own hash** as overlay pops (fragment
  navigations fire popstate too — landings on any other hash belong to the
  hashchange routing); and the shell's silent `replaceState` URL fix-ups
  preserve `history.state` so they can't wipe a live marker (and re-tag the
  marker's recorded hash, which they just rewrote). The route side of the
  rule: **`navigate_to` closes every registered overlay when the RESTING
  route changes** (overlays are transient, ROUTING.md §3/§6) — a transient
  action route or a subpath-only move keeps them open. Verified end-to-end
  (Playwright/Firefox on the test-app, `_qa_routing.mjs` / `_qa_prefs.mjs`):
  classic open→Back-close, X-close in place, stacked overlays + navigate
  (both close, dismissing the buried one does not teleport), Back absorbing
  inert entries, and both action-route flavours (`back` and `stay`).

  Two follow-ups to that pass, each a user-visible break in app A (the
  only consumer with action routes — gui_agent/gui_treedb declare none, which
  is why neither the unit suite nor the test-app caught them):

  - **Back could not close a `redirect:"stay"` modal.** The popstate guard
    matched the hash of the **resting route**, but `stay` is precisely the
    flavour that parks the URL *off* it (`current_route` stays on the view
    underneath, ROUTING.md §7.1) — so every Back over a `stay` modal's marker
    was misread as a route traversal and ignored, leaving the modal
    unclosable by Back (app A's `/about`, `/user/preference`,
    `/connection`). The marker now records the hash it was pushed on and that
    is what the guard compares: stepping off a marker always lands on the
    marker's hash, whatever the resting route is.
  - **The overlay drain skipped every redirect.** It was gated on redirect
    depth 0, so the identical click drained or not depending on whether the
    target redirected: with the site map open, a direct route closed it but a
    submenu default (`/devices` → `/devices/inventory`), an unknown-route
    default or an action's `"<route>"` redirect did not — contradicting the
    rule stated right above. The drain now runs at every depth. The one
    exception is about ORDER, not depth, and is explicit (`no_drain`): a hop
    continuing an action route whose event already fired must not kill the
    overlay that event just opened.

- **fix(shell): action-route `redirect:"back"`/`"none"` restore the URL
  BEFORE firing the event.** Event-first let a handler-opened overlay
  register its synthetic entry on the ACTION hash; the restore then rewrote
  that entry, stranding the action's own route entry below it — closing the
  overlay `history.back()`ed onto that entry and **re-fired the action**:
  app A's site-map window closed and instantly reopened ("the X does
  nothing"). With the restore first (`back` = full re-mount of the previous
  resting view, `none` = `replaceState`), the overlay's entry lands on the
  restored hash and every close path (X / Escape / Back / toggle) is
  invisible. `stay` keeps event-first (the URL must remain on the action
  route); an explicit `"<route>"` keeps event-first too (logout-style
  teardown). ROUTING.md §7.1 documents the ordering.

- **feat(site map): complete tree, "you are here", sound toggling.** The nav
  map builder moved to `route_map_model.js` (pure, unit-tested) and now
  covers the WHOLE surface: **every** declared menu (not just `primary`;
  extra menus render as labelled groups) and an **"other routes"** group for
  routes declared only in the route table (root `/`, URL-only action routes)
  that no menu item points at — an orphan route is now visible instead of
  silently unreachable. The viewer marks the current route's row **"you are
  here"** (auto-scrolled into view), toggles correctly in the modal fallback
  too, and jumps **natively**: clicking a route lets the browser navigate and
  the resting-route drain closes the window (the old close-then-deferred-
  navigate raced the dismissal's `history.back()` and could land back where
  it started); a subpath/action jump keeps the map open as a navigation
  panel; clicking the current route closes it. The test-app account menu now
  ships a "Site map" entry wired as a `/sitemap` action route
  (`redirect:"back"`, the app A idiom) — the offline QA surface for this
  whole flow (`_qa_sitemap.mjs`).

- **fix(site map): config comments are not routes; "you are here" is
  singular; the brand can hold it.** Three defects in the new map, all found
  checking it:
  - JSON has no comments, so these configs annotate `shell.routes` with
    sibling `_name_comment` **string** keys (the established idiom, used by
    the test-app and app A). The shell indexed **every** key of the table,
    building a route entry whose target was the comment TEXT — harmless while
    nothing enumerated the index, but the map's new "other routes" group
    rendered it as a clickable row that redirects to the default, and
    `resolve_route` would have matched it. A route **is** a path: only `"/…"`
    keys are indexed now, and a non-object target under one is an error, not
    a silent skip.
  - `yui_shell_set_sub_routes` stores the **caller's** node objects by
    reference, and the builder spliced them straight in — so marking the
    current node **mutated a view-owned object that nothing ever cleared**.
    Every later build kept the stale mark: two `ROUTEMAP_HERE` badges, and
    `scroll_to_current` scrolling to the wrong one. Contributed nodes are
    cloned; `build_nav_map` is pure again, as documented.
  - the **brand** was the one rendered node in neither `toolbar`, `nav` nor
    `other`, so an app whose brand routes home (`/`) could never show "you
    are here" at all. It is marked last, so a menu item on the same route
    still wins.

- **fix(shell): route normalization.** Hashes come from the outside world —
  typed URLs, shared links, old bookmarks. `#/a/b/` (trailing slash) missed the
  route index entirely (the ancestor walk pops a real segment first), silently
  landing on the unknown-route default instead of `/a/b`. Every route entering
  the shell is now canonicalized (`normalize_route` in `route_resolver.js`:
  leading `/`, duplicate slashes collapsed, trailing slashes stripped, root
  kept) before resolution, and the URL is rewritten to the canonical form.

- **fix(shell): redirect loops fail loudly.** A config cycle (submenu default →
  unknown route → default route → …) recursed `navigate_to` to a stack
  overflow, killing the app with a mute `RangeError`. Redirect recursion is now
  capped (depth 8): the loop logs the offending route and shows the stage
  placeholder instead.

- **fix(gobj-tree): lower-case its i18n keys.** `c_yui_gobj_tree_js` was the
  only module asking i18next for capitalised keys (`t("Close")`, `t("GClass")`,
  `t("Status")`, …). Keys are lower-case by convention, so **no consumer could
  define them without failing its own locale validator** — they rendered raw, in
  every language. Now `close` / `gclass` / `status` / …, which every app already
  defines for the common ones. No consumer defined the capitalised forms, so
  nothing breaks; an app mounting this view must define `gclass`, `full name`,
  `parent`, `children`, `(collapsed)` and `layout`.

- **feat(index): export the site-map API from the barrel.**
  `yui_shell_show_route_map` and `yui_shell_register_event_handler` were only
  reachable via deep `./src/…` imports, so a consumer of the `index.js` barrel
  (app A) could not mount the site map at all. Both are part of the public
  surface now.

- **fix(treedb-topics): readable toolbar on mobile.** The toolbar never holds
  more than two buttons at once (back|schema-toggle left, raw-json right), so
  the labels now stay on mobile instead of collapsing to bare icons — `←` and
  `👁` side by side read as the same control. The raw-json button also moved
  last with `margin-left:auto`, so it sits flush right, away from the back
  arrow, in both the landing and topic states. A deliberate exception to the
  icon-only-on-mobile rule, noted in the code; the graph toolbar has many more
  controls and keeps `is-hidden-mobile`.

- **BREAKING(shell): `yui_shell_navigate()` now PUSHES by default.** It used to
  replace unless the caller passed `{push:true}`; it now creates a Back entry
  unless the caller passes `{replace:true}`. `{push:true}` stays accepted (now
  redundant) so migrated call sites keep documenting their intent. **Migration:**
  any call that is a redirect / normalization / F5-restore — anything CODE
  decided rather than the user — must add `{replace:true}`, otherwise it leaves
  a spurious Back entry. Calls that are genuine user moves need no change and
  gain working Back/Forward. In-tree consumers (gui_treedb, gui_agent, app A)
  are migrated. Rationale and the per-caller inventory: `ROUTING.md` §7/§9.1.

- **feat(shell): event → handler-gclass registry for the site map.** New
  `yui_shell_register_event_handler(shell, event, gclass)`: a gclass that handles
  a toolbar/account action event self-declares, so the site map stamps the
  handler gclass on action-event nodes too (the shell can't know the runtime
  subscriber statically). gui_treedb's `C_TREEDB_APP` registers its account/
  toolbar events, so those rows now show `C_TREEDB_APP`.

- **feat(shell): site-map rows show route + gclass + event.** Every item now
  documents where it is implemented — its hash route, the view **GClass** mounted
  there (resolved from the route index; contributed sub-routes carry their own),
  and the action **event** it fires — as distinct pills. The filter matches these
  too (search by gclass name).

- **feat(shell): site-map match counter + window title.** The filter shows a live
  match count beside it, and the site-map window now has a title bar (icon +
  "Site map") — `C_YUI_WINDOW`'s `title` attr is only the dock-chip label, so the
  header content is passed explicitly.

- **feat(shell): search filter in the site-map tree.** A filter box collapses
  the route tree to matching nodes plus their ancestor path (and a matched
  node's whole subtree); it matches the visible row text (name + route + event,
  so it honours the current language), highlights self-matches, and clears via
  the standard ✕.

- **fix(shell): site map opens in a resizable window; dark-mode event badges
  legible.** The site-map viewer now hosts its tree in a floating, resizable,
  maximisable `C_YUI_WINDOW` (toggles; a modal is the fallback when
  `C_YUI_WINDOW` isn't registered) so it can be viewed larger; Print clones the
  tree off-screen so it prints alone. The action-event badges no longer use
  Bulma's `is-light` tag — explicit theme-aware colours keep them readable in
  dark mode.

- **feat(shell): sub-route contributor protocol — the site map shows view-owned
  deep levels.** New `yui_shell_set_sub_routes(shell, base_route, nodes)`: a
  mounted view declares the dynamic children of its base route (topics, `/info`,
  `/schema`, focus topics — subpaths that are not declared routes) into a shell
  registry the site map merges at render time (pull-at-render, so an unmounted
  view's children vanish automatically). `C_YUI_TREEDB_TOPICS` and
  `C_YUI_TREEDB_GRAPH` contribute theirs (host-supplied `base_route`, cleared on
  `mt_stop`), so the map is now the *complete* tree. See ROUTING.md §5.4.

- **feat(shell): push/replace navigation, a site-map viewer, and a routed
  treedb schema landing (ROUTING.md).** Landed the routing contract's mechanics
  (see `ROUTING.md`): `yui_shell_navigate(shell, route, {push:true})` now creates
  a real browser Back entry (routes through `location.hash`); without `{push}` it
  replaces as before, so existing callers are unchanged. New
  `yui_shell_nav_map(shell)` exposes the **whole navigation surface** — the
  toolbar (incl. the account dropdown), the primary menu and its live dynamic
  tabs — as an ordered tree (declaration order, never alphabetised); each node
  carries its icon, name, hash route or action event.
  `shell_route_map.js` / `yui_shell_show_route_map` render it as a **printable,
  clickable site map** meant to double as the app's basic documentation.
  `C_YUI_TREEDB_TOPICS`'s schema landing is now URL-addressable: a new
  `landing_routes` attr makes the cards↔schema toggle a push navigation
  (`.../db/<sel>/schema`), driven by `EV_SET_LANDING_VIEW`; the bare tab resets to
  cards, so F5/Back/deep-link work. `build_schema_child` waits for `descs` (F5 to
  `/schema` no longer renders an empty graph).

- **feat(treedb): schema-graph landing (prototype).** New gclass
  `C_YUI_TREEDB_SCHEMA` draws the treedb as a **graph of topics** — one G6 node
  per topic, one edge per `hook`/`fkey` relationship — from the schema `descs`
  alone (no data, no backend calls; left-to-right dagre following parent→child).
  A node click opens that topic's table via a host-supplied `node_route` hash
  (deep-linkable, Back-friendly). `C_YUI_TREEDB_TOPICS` hosts it as an alternate
  landing: a toolbar toggle (`EV_TOGGLE_LANDING_VIEW`) switches the landing
  between the cards grid and the schema graph; the child is built lazily on
  first switch. Prototype scope: nodes + relationship edges + click-to-open (no
  theme-change re-render or live schema edits yet).

- **feat(treedb): a "← topics" button in the graph view.** `C_YUI_TREEDB_GRAPH`
  gains an optional `back_route` attr; when set (host-supplied), the toolbar
  shows a real hash-link "← topics" button back to the topics grid — symmetric
  with the topics view's own back button, for a graph reached from a topic
  card's graph icon. Empty ⇒ no button (e.g. app A).

- **feat(treedb): graph focuses a topic; info panel shows topic metadata.**
  The topic card's **graph** icon now deep-links to `#/graphs/db/<sel>/<topic>`:
  `C_YUI_TREEDB_GRAPH` forwards the segment (`EV_SET_FOCUS_TOPIC`) to
  `C_G6_NODES_TREE`, which highlights every node of that topic (a new amber
  `active` node state) and centres the viewport on them (`focusElement`),
  deferring until the graph data has loaded (F5-safe). The graph's URL segment
  is now the focus topic; the operation mode is no longer routed (it stays a
  persisted UI control). The routed **info panel** now leads with topic
  **metadata** — version (emphasised), system flag, pkey, tkey — above the
  columns table.

- **feat(treedb): topic cards gain 3 hash-routed actions + a routed info panel.**
  Building on the cards landing, each topic card can now carry three real
  `<a href="#…">` icon actions — **info / table / graph** — via the new
  `card_action_routes` attr on `C_YUI_TREEDB_TOPICS` (host-supplied templates
  with a `{topic}` placeholder, so the library stays route-agnostic). The
  **info** action opens a routed, read-only **schema panel** (pkey + columns
  with type and key relationship, from the topic `desc`); it is deep-linkable
  (`EV_SHOW_TOPIC_INFO`, replayed once the schema loads on an F5). Absent the
  attr, the card keeps its single "open the table" behaviour. A click anywhere
  on a card selects it (single-selection highlight, `EV_SELECT_TOPIC_CARD`):
  clicking outside the icons just selects, clicking an icon selects and enters.

- **feat(treedb): optional topic-cards landing (list → detail).**
  `C_YUI_TREEDB_TOPICS` gains `with_cards_landing` (default `false`, so existing
  consumers are unchanged). When on, entering the view shows a grid of topic
  cards (reusing the shell's `.yui-nav-cards` look) instead of opening a topic
  table straight away; clicking a card opens that topic's table with the tabs
  bar kept for quick switching plus a back-to-grid button (`EV_BACK_TO_TOPICS`).
  The card click and the tab click share one entry point (`select_topic_by_id`).
  A deep-linked topic (host `EV_SHOW` with `?<topic>`, e.g. F5 on a topic URL)
  still opens straight into detail; a plain entry lands on the grid, and the
  persisted last-topic is not auto-restored in this mode. Back publishes
  `EV_TOPIC_SELECTED` with an empty topic so a host can drop the `<topic>` URL
  segment.

- **fix(treedb): row selection is checkbox-only; no hover wash.**
  `C_YUI_TREEDB_TOPIC_WITH_FORM`'s table used `selectableRows:true`, so clicking
  anywhere on a row — including the edit (yi-pen) button — implicitly ticked its
  *Select Row* checkbox, and hovering washed the row with a highlight that read
  as a selection. It now uses `selectableRows:"highlight"`, which disables
  click-to-select while keeping the checkbox column fully functional (the
  `rowSelection` formatter toggles selection directly), so opening the edit form
  no longer selects the row. A reusable `yui-no-row-hover` modifier on the
  `.tabulator` element (in `tabulator.css`) suppresses the whole-row hover wash
  and pointer cursor for unselected rows in every theme; only a checkbox-selected
  row changes colour. Scoped to this table — other tables' hover is untouched.

- **feat(form): `C_YUI_FORM` regains the "edit" vs "exec" render modes.** A new
  `render_mode` attr (`"exec"` default, `"edit"`) controls how the three
  *structured* column types are rendered. `"exec"` **interprets** them into
  sub-widgets — `template`→nested sub-form (`fieldset`), `table`→Tabulator grid,
  `coordinates`→map picker. `"edit"` shows them as **raw JSON editors**, the way
  the pre-merge `C_YUI_TREEDB_TOPIC_WITH_FORM` field builder did (a regression
  from the single-form consolidation, commit `0823563`, which kept only the
  exec dispatch). Everything else (scalars, `enum`→select, `fkey`→select2, plain
  `dict/array/blob`→jsoneditor) is identical in both modes. The load/save
  conversions (`treedb_value_2_form_value` / `form_value_2_treedb_value`) are
  mode-aware so the raw JSON round-trips. `C_YUI_TREEDB_TOPIC_WITH_FORM` now
  hosts the form with `render_mode:"edit"` — editing a topic record again
  shows its `template` column as a JSON editor instead of interpreting the
  stored schema into live widgets. This also sidesteps the
  malformed-`enum_list` crash below for such a topic: that `enum` only existed
  as an interpreted sub-field of the template, which "edit" mode no longer
  expands.

- **fix(form): a malformed enum no longer crashes the whole form.**
  `C_YUI_FORM`'s `select` / `select2` branches assumed `options` was always an
  array; an `enum` column whose `enum_list` was missing or non-array threw
  `options.map is not a function` and aborted building the entire record dialog
  (seen editing a record with a `template` column). They now render an empty select and
  `log_error` the offending field (topic/type/real_type) instead of crashing.
  Pre-existing since the v2 src move; unrelated to the clear-button/modal work
  below.

- **feat(inputs): clear (✕) is now the NORM on every editable free-text
  field.** Standardized on the existing `attach_clear()` helper
  (`yui_inputs.js`, Bulma `.delete` that appears only while the field has
  content, dispatches a synthetic `input` so existing handlers re-run, then
  refocuses). Wired it into `C_YUI_FORM`'s field factory so **every** form
  field (text / password / url / tel and the text-backed numerics) carries the
  ✕ (excluded: color, datetime-local, readonly) — a big help on mobile. Three
  bespoke one-off clears were replaced with the helper for a single consistent
  look: `C_YUI_JSON`'s toolbar search (its `EV_CLEAR_SEARCH` event was dropped —
  the synthetic `input` re-fires `EV_SEARCH`), the `C_YUI_TREEDB_TOPIC_WITH_FORM`
  table search, and `C_YUI_FORM`'s geolocation field (which now also correctly
  re-fires `EV_RECORD_CHANGED` on clear — previously it left the record model
  stale). The ✕ now hides itself while an input is `readonly`/`disabled`, and a
  new `refresh_clear($input)` re-evaluates it after a **programmatic** change
  (value loaded, `readonly` toggled). This fixes the pkey (`id`) field: it is
  built `readonly` from the schema but `apply_form_mode` makes it editable in
  "create" mode, so it now gets the ✕ there (and stays without one in "update",
  where it is readonly); loaded values also show the ✕ immediately instead of
  only after an edit. The ✕ is now gated on `:focus-within` (`yui_inputs.css`):
  it appears only on the field that currently holds focus for editing, not on
  every populated field at once — on an edit form full of pre-filled values that
  otherwise lit up an ✕ on every text field. Content-presence is still tracked
  in JS (`is-visible`); focus decides whether it actually shows.

- **feat(shell modal): `before_close` guard on `yui_shell_show_modal`.** A new
  optional `opts.before_close` is consulted on every user-driven dismiss
  (Escape, backdrop, the X / back-arrow, browser Back); returning `false` vetoes
  the close so the caller can run its own flow (e.g. an unsaved-changes prompt
  that closes the modal itself on confirm). On a vetoed browser-Back the history
  entry is re-armed. Absent guard ⇒ closes exactly as before, so existing
  callers are unaffected. The returned `close()` still closes unconditionally.

- **refactor(treedb form): edit/create dialog uses the standardized adaptive
  dialog.** `C_YUI_TREEDB_TOPIC_WITH_FORM` dropped its hand-rolled Bulma
  `modal-card` (with the old `delete is-large` × and the dead
  `modal-is-responsive` CSS) for `yui_shell_show_modal({dialog:true})`, matching
  its sibling treedb views: centered card with the X top-right on desktop, a
  full-screen sheet with a back arrow on mobile, and Escape / browser Back /
  backdrop wired by the shell. The unsaved-changes guard is preserved via the
  new `before_close` hook (`TREEDB_FORM_SHEET`, widened to 50rem on desktop). A
  shell is now required (as the sibling dialogs already assume).

- **fix(toolbar): stop leaking a ResizeObserver per `yui_toolbar`, and make the
  scroll arrows reliable.** The horizontal toolbar observed `document.body` for
  resizes; because `<body>` lives for the whole page, the observer's callback
  pinned the toolbar's container (and its detached subtree) in memory for the
  page lifetime — one leaked observer per toolbar ever built. It now observes
  its own container, which is garbage-collected with the subtree and
  self-`disconnect()`s once detached. This also fixes the arrows frequently
  never appearing: inserting the toolbar changes `<body>` content but not its
  size, so the body observer often never fired; observing the container
  delivers an initial callback on layout and fires on width changes. Other
  toolbar polish: scroll step is now ~80% of the visible width (was a barely
  perceptible 20px), the arrows use the repo `yi-chevron-*` icon set (colored
  via `currentColor`, theme-aware) instead of a raw inline SVG with a hardcoded
  fill, hidden arrows toggle `display:''`/`none` so the CSS flex-centering
  reasserts, and the buttons gain `type="button"` + translatable
  `title`/`aria-label`. The arrows start hidden and the detach cleanup only
  fires once the toolbar has actually been live, so a non-scrollable toolbar
  never shows a stray arrow before its first layout. No API change
  (`yui_toolbar(attrs, items)`, CSS classes and export are unchanged; the
  caller's `attrs` object is no longer mutated).

- **feat(shell): browser Back closes modals and floating windows.** Overlays
  now integrate with browser history. Opening a shell modal
  (`yui_shell_show_modal`), a confirm dialog (`yui_shell_confirm_*`) or a
  floating `C_YUI_WINDOW` (one without a dock `manager`) pushes a synthetic
  history entry (same hash, so routing is untouched); the browser Back button
  then closes the top-most overlay instead of navigating the underlying view.
  Closing an overlay by any other path (X, Escape, backdrop, code) retires that
  history entry via `history.back()`, so a later Back navigates normally with no
  phantom step. Previously Back was a no-op on overlays and could strand an open
  modal/window over a changed route. New shell API
  `yui_shell_register_overlay` / `yui_shell_overlay_dismissed`; new
  `C_YUI_WINDOW` attr `back_dismissable` (default `true`, ignored for
  dock-managed windows). Gated on the shell's `use_hash`; dock-managed windows
  keep their persistent-workspace behavior.

- **feat(dev window): "Output" selector — Window / Console / Both.** The
  developer monitor can now route all its output (inter-event traffic + every
  framework log + the automata/FSM trace) to the dev window only, the browser
  console only, or both (default, unchanged). Persisted in `localStorage`
  (`dev_output_route`) and honoured across refreshes. "Window only" silences
  the browser console via gobj-js's new `set_console_log_enabled`; "Console
  only" stops mirroring into the window; traffic gains a clean one-line console
  form. Note: "Window only" gates the console framework-wide, so with the
  window closed nothing reaches the console — that is the literal meaning of
  the choice (default is Both).

- **feat(treedb views): disable the "Raw JSON" button while disconnected.** The
  "Raw JSON" button (`C_YUI_TREEDB_TOPICS` + `C_YUI_TREEDB_GRAPH`) issues a
  remote `print-tranger`, so it only makes sense with a live backend session —
  it is now disabled while the session is down and re-enabled on reconnect. The
  library view can't watch the `C_IEVENT_CLI` itself (subscribing there forwards
  upstream and breaks the session), so the host forwards the transport edges as
  a new `EV_TRANSPORT_STATE` event, which a view opts into by declaring it
  (`gobj_has_event` guard). Initial state is read from the remote's
  `ST_SESSION` at build.

- **fix(treedb JSON viewer): stop the C_YUI_JSON before destroying it.**
  Closing the Raw JSON viewer (in `C_YUI_TREEDB_TOPICS` and
  `C_YUI_TREEDB_GRAPH`) destroyed the still-running viewer gobj directly, so
  `gobj_destroy()` raised the `destroying` flag before it could stop it —
  logging *"Destroying a RUNNING gobj"* + *"gobj NULL or DESTROYED"* and
  skipping the viewer's `mt_stop` — on every close. Now stops first, then
  destroys (both the dismiss and the teardown paths). Same fix as the Keys
  picker earlier.

- **feat(dev window): error / warning totals in the status line.** The status
  strip now leads with `✖ N err` and `▲ N warn` — running totals of framework
  errors and warnings since page load (or the last Clear), bold when non-zero.
  Kept in dedicated counters (not scanned from the traffic buffer) so the
  600-entry cap can't rotate an error out of the count under a flood of
  automata/debug lines. Reset by Clear.

- **feat(C_YUI_JSON): lazy JSON tree viewer for large tranger/treedb dumps.** A
  container-agnostic component (`register_c_yui_json`) that renders arbitrarily
  large JSON via server-driven lazy expansion: it understands the kernel's
  `kw_collapse()` `__collapsed__` sentinels (emitted by `print-tranger`) and,
  when the user opens one, publishes `EV_EXPAND_PATH {path,size}` to its
  subscriber (which owns the backend) instead of fetching itself; the subtree
  returns via `EV_SUBTREE_LOADED`. Only expanded containers hit the DOM, so the
  tree stays bounded regardless of document size. With no sentinels it degrades
  to a plain client-side collapsible tree (search / expand / collapse / copy,
  timestamp tagging, i18n). Documented in the README.

- **feat(treedb views): "Raw JSON" button over C_YUI_JSON.**
  `C_YUI_TREEDB_GRAPH` and `C_YUI_TREEDB_TOPICS` each get a "Raw JSON" toolbar
  button that opens the treedb's tranger (via C_NODE `print-tranger`, lazy
  drill) in the new C_YUI_JSON viewer; a consumer that mounts these views must
  `register_c_yui_json()`. (An earlier "Tree JSON" button — a per-topic `jtree`
  view — was dropped before release: it only applied to self-referent tree
  topics and added little over the raw dump.)

- **style(C_YUI_JSON): viewer font set to `1em`** (inherits the host font)
  for readability of the raw tranger dumps, and the **"expand all"** toolbar
  icon is now the chevron rotated down (open state) instead of a plus — so it
  mirrors the per-node toggle and "collapse all" (chevron pointing right).

- **fix(period): the label is the loudest thing in the navigator again.** It
  is a `.button` INSIDE `.YUI_PERIOD_NAV`, so the three-class rule that sizes
  the arrows outranked the two-class label rule and pinned the label to the
  arrows' `1.25rem` — the row rendered flat, nothing standing out, the opposite
  of what it is for. The label rule now matches through the navigator too
  (measured: label 21.6px vs arrows 20px, as designed).

- **fix(period): the first granularities were unreachable on a phone.** The
  segmented strip was centred (`justify-content: center`), and a centred flex
  row that overflows spills out of **both** ends — but `scrollLeft` cannot go
  negative, so the buttons painted off the left edge ("All", "Hour") could not
  be scrolled to by any swipe: the browser exposed only half the overflow
  (measured at 360px: first button at `-28px`, `maxScroll` 28 of 57). The strip
  now uses `justify-content: safe center`, which centres it while it fits and
  falls back to start-alignment the moment it does not. The active granularity
  also scrolls itself into view on repaint, so a mode living at either end
  ("Custom") is visible when the picker opens.

- **fix(period): the overflow menu dismisses like a popover.** It only
  closed by re-clicking its `⋯` trigger: no outside-click dismiss, no
  Escape, and it stayed open when a mode was picked from the segmented
  control — on a phone its open items sat over the navigator swallowing
  taps meant for the label. It now uses the calendar popover's own dismiss
  pattern (capture-phase listener; the Escape that closes it stops there),
  closes on any `EV_SET_MODE`, and calendar/menu close each other (one
  popover at a time).

- **fix(period): the calendar formats in the APP's language.** Month
  names, weekday initials and the parked-bucket label were built with
  `navigator.language`, so a UI switched to Spanish showed "July 2026 ·
  M T W T F S S" inside an otherwise-Spanish dialog (and vice versa). All
  Intl formatting now follows i18next's active language, falling back to
  the browser's when i18next has none.

- **feat(period): calendar polish.** (1) The label carries a small
  calendar glyph — the affordance that it opens one (a phone has neither
  hover underline nor tooltip). (2) Hovering a cell previews the BUCKET a
  click would pick with a quiet inset ring: a week rings its whole row, a
  quarter its three months. (3) In week mode the day grid gains an ISO
  week-number gutter, and the number is clickable (it IS the name of what
  a click picks). (4) Every cell carries `title`/`aria-label` with the
  full instant ("14 July 2026") — the visible label is a bare number a
  screen reader hears without month or year. (5) When the granularity
  strip overflows, the hiding edge fades out (scroll + ResizeObserver
  toggling mask classes) — a 4px scrollbar is invisible to a thumb.

- **fix(period): the picker re-translates itself.** `C_YUI_PERIOD` declared
  the `EV_LANGUAGE_CHANGED` handler but relied on the HOST to forward the
  event, an obligation the README never stated (and an inconsistency:
  `C_YUI_TREEDB_TOPIC_WITH_FORM` subscribes itself). A bare picker mounted by
  a README-faithful consumer kept "Week 27"/month names frozen in the old
  language. It now subscribes itself to the shell in `mt_start` (a host that
  forwards anyway just repaints twice, harmlessly); README documents it.
  Also: the missing period keys (`minute`, `5min`, `15min`, `fortnight`,
  `last 6h`, `last 30 days`) added to the test-app bundles, the day-step test
  made honest in timezones whose DST transition happens AT midnight
  (America/Santiago: the first instant of that day IS 01:00 — assert bucket
  contiguity, not `hour === 0`), and the week-label test made deterministic
  across a year boundary.

- **fix(treedb-graph): the treedb-wide LINKED/UNLINKED subscription is
  dropped with the last topic.** It was armed once and never released, so it
  outlived every view of the treedb and kept pushing events whose handler
  discarded them. It now rides the per-topic subscriptions: last topic out,
  links subscription out (and back on the next subscribe).

- **feat(period): a date navigator, and the algebra under it
  (`C_YUI_PERIOD` + `yui_time.js`).** Picking a range was two
  `datetime-local` inputs that had to agree with each other; it is now a
  granularity plus a big `|< < LABEL > >|` navigator — pick "week", then walk.
  The label is the control: it says where you are in words a human uses
  ("Today", "Yesterday", "This week", "Last week", "Week 27", "July", "2025"),
  it opens a calendar (a day / month / year grid, chosen by the granularity's
  own unit), and under it the two timestamps the bucket RESOLVES to are always
  printed — a name is for the user, the query carries instants. `|<` and `>|`
  jump to the oldest and newest buckets the data actually holds (`min`/`max`),
  and an arrow that could only paint empty buckets greys itself out.

  A period is **not an enum of five names**: it is `(unit, count)`. So the same
  component gives an app quarters, semesters, bimesters, fortnights, decades or
  15-minute buckets by DECLARING them — nothing is added to the component:

  ```js
  gobj_create("period", C_YUI_PERIOD, {
      periods:      ["hour", "day", "week", "month", "year"],
      more_periods: ["bimester", "quarter", "semester", "decade"],  // overflow menu
      rolling:      ["1h", "24h", "7d"],   // NOT buckets: they end at `now`
      with_span:    true,                  // "All": no bounds
      with_custom:  true,                  // reveals the host's own from/to slot
      ms:           false                  // the consumer's time unit
  }, parent);
  ```

  It publishes `EV_PERIOD_CHANGED {mode, anchor, from, to}` and keeps `from`/`to`
  as read-only attrs, both in the CONSUMER's unit (seconds, or milliseconds),
  `0` meaning unbounded — the shape a query builder already speaks. Buckets that
  can be walked live in `ST_BUCKET` and the flat modes in `ST_FLAT`, so an arrow
  arriving where there is nothing to walk fails loudly instead of no-op'ing.

  `yui_time.js` is the pure half (no DOM, no dependency, no library): epoch
  conversions that cross the seconds/milliseconds flag, and the algebra —
  `period_bounds` / `period_shift` / `period_label` / `infer_period`. Buckets are
  ALIGNED (months to the year, weeks to Monday/ISO, hours to local midnight),
  the upper bound is INCLUSIVE (the last millisecond, not the first of the next
  bucket — an exclusive end swallows the record that lands on the boundary), and
  every step is calendar arithmetic, never `+86400000` (a DST day is 23 or 25
  hours long). Covered by 35 tests, green in UTC, `Europe/Madrid` and
  `Pacific/Chatham`.

  It also replaces the three copies of "epoch → local wall clock" that had grown
  in the tree (gui_treedb's `tranger_helpers.js` now delegates here). New icons:
  `yi-calendar-days`, `yi-chevron-left`, `yi-chevron-right`, `yi-forward-step`,
  `yi-ellipsis`.

- **fix(period): a bucket saved by a SECONDS consumer never came back as one.**
  `infer_period()` compared in milliseconds, but a bucket ends on its last
  millisecond (`…23:59:59.999`) and a consumer that keeps seconds stored that end
  TRUNCATED (`…23:59:59`) — so the exact match never fired, and every saved week
  reopened as a hand-typed range with no granularity lit. It now takes the
  consumer's unit (`infer_period(from, to, candidates, ms)`) and compares the
  bounds as that consumer would have written them.

- **fix(period): "custom" is a STATE, not just a button.** With `with_custom:
  false` the mode disappeared entirely, so a range matching no bucket had nothing
  to be — it fell back to another mode (*"unknown mode: custom"*, and "All" lit
  while the query carried a week). The state always exists; `with_custom` only
  decides whether it is also OFFERED as a button. Without one it is simply the
  state where no granularity is lit and the arrows are dead.

- **fix(tabulator-i18n): the language it was handed never reached it.** Tabulator
  DEEP-CLONES `options.langs` into its localize module when the table is built and
  never reads the option again, so registering a fresh language there and calling
  `setLocale()` only earned a *"Matching locale not found, using default: yui-5"* —
  and the chrome it was meant to translate (the paginator above all) stayed in the
  old language. `yui_tabulator_relocalize()` now installs the strings where the
  module actually reads them (`localize.installLang`).

- **feat(period): `with_resolved`, and a label that is just the label.** The
  read-only "from → to" line is now optional: a host that shows the same range in
  its OWN editable inputs (gui_treedb does) asks for it to be left out instead of
  printing the two timestamps twice. The calendar icon inside the label is gone —
  clicking it did exactly what clicking the label does.

- **fix(period): `.is-flex` beat `.is-hidden`, so the arrows survived the modes
  that have nothing to walk.** Both Bulma helpers are `!important` and is-flex
  wins, so a navigator built with `is-flex` and hidden with `is-hidden` stayed on
  screen in "All" / "Custom" — offering `< >` for a period that did not exist.
  The row is laid out from the component's own css now, where `is-hidden` can
  win. Its calendar also SWALLOWS the Escape that closes it (capture phase,
  `stopPropagation`): the keypress used to travel on to the shell's escape chain
  and close the whole dialog underneath.

- **fix(test-app): the language toggle repainted attributes but published
  nothing.** It called `refresh_language(document.body, t)` directly, so any
  label a view COMPOSED with `t()` — a month name, "Week 27", a Tabulator
  header — stayed in the old language for the life of the view. It now calls
  `yui_shell_language_changed(shell)`, which repaints the attributes AND
  publishes `EV_LANGUAGE_CHANGED`, the contract every consumer is told to use.
  The demo gained a **Period** chapter (two navigators, different granularity
  sets, echoing the timestamps each bucket resolves to).

- **fix(tabulator): the cell editor was invisible in dark mode.** Tabulator gives
  its editor input no colour of its own, so it inherited the browser default —
  BLACK text on the dark cell: the value disappeared the moment you clicked into
  it and came back when the field lost focus (which is why a screenshot never
  showed it). The editor, the header-filter inputs and their placeholders are
  themed now.

- **feat(shell): the language switch is a fact the shell PUBLISHES.**
  `refresh_language()` re-translates every node that CARRIES its key, but a view
  that composed a string with `t()` at render time — a Tabulator header, a
  paginator, a row counter, a title — holds no key and cannot be reached that
  way, so it stayed in the old language for the rest of its life. The app now
  switches its i18next and calls **`yui_shell_language_changed(shell)`**; the
  shell re-translates the document and publishes **`EV_LANGUAGE_CHANGED`**, and
  any view (this library's or an app's) subscribes and re-renders what no
  attribute can reach. One contract, instead of an event per app.
- **feat(tabulator): Tabulator's own chrome goes through i18n**
  (`yui_tabulator_i18n.js`). The paginator ("Page Size", "First", "Prev",
  "Next", "Last"), the placeholder and the loading/error notices are rendered by
  Tabulator itself and never passed through `t()`: a table sat in English inside
  a Spanish view. `yui_tabulator_lang(t)` hands a table its language at build and
  `yui_tabulator_relocalize(table, t)` puts it in the new one — under a FRESH
  locale name each time, because `setLocale()` with the name already in force is
  a no-op and the paginator is drawn once. Every key falls back to the English
  string Tabulator used to render (`defaultValue`), so an app that defines none
  of them sees no change.
- **fix(treedb-table): the table view follows a language switch.** It relocalizes
  its Tabulator, re-translates its placeholder, and rebuilds its columns from
  their own definitions — re-applying the locale makes Tabulator re-run the title
  formatter on the EXISTING header cell, which appends ("Device GroupDevice
  Group"). Its `clear search` / `refresh` tooltips were raw English literals (not
  even `t()`); they carry `data-i18n-title` now.
- **fix(inputs): the clear (✕) button's tooltip could not be re-translated.**
  `attach_clear()` set `title` / `aria-label` from `t()` at build time — invisible
  to `refresh_language()` — so the tooltip stayed in the old language for the life
  of the input (seen in gui_agent: "Limpiar" on an English UI). It carries
  `data-i18n-title` / `data-i18n-aria-label` now.
- **fix(form): the tom-select clear button asked for a CAPITALIZED i18n key**
  (`Remove all selected options`). Keys are lower-case by convention — the apps'
  `validate-locales` enforces it — so no locale could legally define it and it
  rendered as its own key.
- **feat(icons): `yi-pause`, `yi-play`, `yi-download`, `yi-link`.** Four
  deliberate mask rules added to `yui_icons.css` — the set is a small CSS-mask
  family, not FontAwesome, so a `yi-*` class it does not define renders as a
  solid black square. Consumed by gui_treedb's Live pause/resume, the card CSV
  export and the card share link.

- **feat(treedb-graph): the Graph follows links made by ANOTHER operator.**
  `C_YUI_TREEDB_GRAPH` subscribed to `EV_TREEDB_NODE_CREATED/UPDATED/DELETED`
  but never to `EV_TREEDB_NODE_LINKED` / `EV_TREEDB_NODE_UNLINKED`, so an open
  Graph kept drawing stale edges until it was reloaded. It consumes them now.

  Why the existing node events could not cover it: an edge **is a fkey of the
  CHILD** (link-saves-child), and the backend's backward-compatible path
  announces a link as an `EV_TREEDB_NODE_UPDATED` of the **PARENT** — whose
  fkeys did not change, so the tree's fkey diff correctly found nothing to do.
  On a link/unlink the view now re-reads the CHILD (new `node` command) and
  feeds it to `C_G6_NODES_TREE` as `EV_NODE_UPDATED`: its old-vs-new fkey diff
  is what draws or clears exactly the edge that moved, so the tree stays the
  single owner of the edge model. The PARENT is re-read too — its hook (the
  children list, what the hook-data viewer shows) changed in memory even
  though it was never saved. Topics not loaded in the graph are not re-read.

  **Requires the backend service to be configured with `with_link_events`**
  (`C_NODE`, `SDF_RD`, default **false**). Note it is an either/or in the
  backend: with link events ON, a link/unlink no longer publishes the parent's
  `EV_TREEDB_NODE_UPDATED` — so enabling it on a treedb that also serves a v1
  SPA changes what that SPA receives. Left off by default for exactly that
  reason; no behaviour changes for a backend that does not publish them.

- **feat(dom): logical class names on windows, modals, confirms and toasts —
  plus a `logical_class` parameter.** The library's chrome now follows the
  repo's DOM convention (uppercase = logical block, lowercase = styling):
  `WINDOW_HEADER/CONTROLS/MIN/MAX/CLOSE/BODY/FOOTER/RESIZE`,
  `MODAL[_BACKDROP|_CONTENT|_HEADER|_BACK|_TITLE|_CLOSE|_BODY]`, `CONFIRM*`,
  `TOAST*`. Those name the *kind* of block; to reference **one** window/popup
  exactly, the caller now passes its own name — a `logical_class` attr on
  `C_YUI_WINDOW` and a `logical_class` option on `yui_shell_show_modal()` /
  `yui_shell_confirm_*()` — which lands on the root element. Existing styling
  classes are kept and the logical names are prepended, so no CSS or internal
  `querySelector` changes.

- **BREAKING(window): minimize requires a window manager.** `C_YUI_WINDOW`'s
  minimize button is painted only when the window has a `manager`
  (`C_YUI_WINDOW_MANAGER`) — minimize means "send to the dock", and without a
  manager there is nowhere to send it. The self-contained "shade" (roll up to
  the title bar in place) fallback and its `is-shaded` CSS are **removed**;
  `showMin` is ignored when there is no manager. A manager-less window now
  shows only maximize/restore + close.

- **feat(icons): `yi-plug` / `yi-plug-slash`** — hand-drawn CSS-mask glyphs
  (connect / disconnect), first consumer: gui_treedb's Settings
  connect/disconnect button.

## 3.0.0

**BREAKING: the legacy GClass GUI stack is removed from this line**
(TODO §1.4; every in-org consumer had already migrated — the frozen v1
npm line, dist-tag `legacy`, still ships it for app C and app D).

- **Removed**: `c_yui_main.js`/`.css` (C_YUI_MAIN + the `display_*` /
  `get_yes*` volatil helpers), `c_yui_routing.js`/`.css`,
  `c_yui_tabs.js`, and the equally consumer-less `themes.js` and
  `ytable.js`/`.css`. Their exports are gone from the `index.js`
  barrel. SHELL.md §10 rewritten (coexistence/drift policy retired;
  the old §12 "don't import both css" limitation deleted), README
  updated.
- **feat(shell): the confirms adopt the icon-centric design** ported
  from the 2.5.0 volatil redesign before deleting it: a narrow rounded
  card with a tinted round icon of the type, optional capitalized
  title, centered message/buttons, X top-right; `build_dialog` gains
  `opts.type` (`question`/`success`/`info`/`warning`/`error`, `danger`
  aliases error; confirms default to `question`, `yui_shell_confirm_ok`
  to `success`) and focuses the primary button so Enter answers it —
  same Promise/Escape-chain/focus-trap contract, CSS in
  `c_yui_shell.css` (`.yui-confirm`, Bulma vars, light+dark).
- **test-app: the Modals chapter demos the shell helpers only** (the
  legacy trigger group is gone with the helpers).

## 2.6.1

- **fix: 2.6.0 dropped shared CSS the apps relied on.** `c_yui_main.css`
  reached every v2 bundle through the gclasses' `c_yui_main.js` import
  that 2.6.0 removed — and it carried rules that were never
  legacy-specific: the whole generic Tabulator theming (column
  separator, frozen columns, light striping/hover, `[data-theme=dark]`
  and `[data-theme=system]` blocks), the responsive edit-dialog card
  (`modal-is-responsive`), the `without-border` / `strong-shadow` /
  `overscroll-contain` / `flex-horizontal-section` utilities, the
  horizontal toolbar section and the mobile Bulma-columns rule.
  Deployed symptom: gui_agent / gui_treedb tables lost their dark
  theming and striping. Each rule moved to the stylesheet of the module
  that uses it, self-contained via that module's own JS import:
  - Tabulator theming → `tabulator.css` (now also imported by
    `c_yui_form.js` and `c_yui_treedb_topic_with_form.js`, the two
    Tabulator builders — consumers need no explicit import).
  - `modal-is-responsive` + `without-border` →
    `c_yui_treedb_topic_with_form.css`.
  - `strong-shadow` + `without-border` → new `c_yui_window.css`
    (imported by `c_yui_window.js`).
  - `overscroll-contain` → `c_yui_form.css`.
  - `.yui-horizontal-toolbar-section` → `yui_toolbar.css`.
  - mobile `.column` edge-to-edge → `c_yui_shell.css`.
  `c_yui_main.css` keeps the legacy-only rules (layers, volatil modals,
  theme classes) — legacy-stack apps are unaffected.

## 2.6.0

- **feat(shell): the component gclasses migrate to the shell modal
  helpers (TODO §1.2).** `C_YUI_TREEDB_TOPICS` / `C_YUI_TREEDB_GRAPH`
  (command-error message) and `C_YUI_TREEDB_TOPIC_WITH_FORM` /
  `C_YUI_WINDOW` (delete/dirty-guard/close-warning confirms) now call
  `yui_shell_show_error` / `yui_shell_confirm_yesnocancel` /
  `yui_shell_confirm_ok` instead of the legacy `display_error_message`
  / `get_yesnocancel` / `get_ok`, and no longer import `c_yui_main.js`
  — shell apps stop bundling the legacy stack's JS+CSS. Button labels
  keep the historical i18n keys (`yes`/`no`/`cancel`/`accept`), so
  existing app locales translate unchanged. The legacy helpers stay
  shipped and unchanged for legacy-stack apps (drift policy,
  SHELL.md §10).
- **feat(shell): `yui_shell_of(gobj)`** — resolve the shell that
  governs a gobj: nearest `C_YUI_SHELL` ancestor, else the last shell
  created on the page (real apps have exactly one), else null. New
  export of `c_yui_shell.js`; the layer accessors in `shell_modals.js`
  are null-shell safe (warning + safe-default resolution).
- **feat(shell): `yui_shell_popup_layer(shell)`** (shell_modals.js) —
  public accessor for the popup layer (z 20). The treedb edit dialog
  mounts there instead of `document.body`: a body-mounted Bulma
  `.modal` painted **above** the shell's modal layer and blocked the
  confirms' pointer events (the shell is its own stacking context).
- **fix(treedb): the edit dialog rides the shell Escape chain.** Its
  Escape handler is pushed on `yui_shell_push_escape` (popped on
  close), LIFO with the shell confirms — Escape on an open confirm
  cancels only the confirm and can no longer re-enter the dialog's own
  document listener (the legacy stacking bug, now structurally
  impossible under a shell). The document listener remains as the
  shell-less fallback. `mt_destroy` now tears an open dialog down
  (a transport rebind used to leak the dialog DOM and its Escape
  handler).
- **test-app: the Modals chapter demos both families** — a "shell
  helpers" group (`yui_shell_confirm_*` + `yui_shell_show_*` resolved
  from the chapter's gobj via `yui_shell_of`) above the legacy volatil
  group, echoing each Promise answer.

## 2.5.0

- **feat(main): redesigned volatil modals.** `display_volatil_modal`
  (the `get_yesnocancel`/`get_yesno`/`get_ok` questions and the typed
  info/warning/error messages) drops the raw-Bulma look — huge `.title`
  question text, 640px card, saturated full-width colored header — for
  an icon-centric layout: a narrow rounded card (max 26rem), a tinted
  round icon of the type (question/success/info/warning/error, the new
  `yi-*` glyphs), an optional capitalized title, normal-size message and
  centered buttons; the accept button of the typed messages follows the
  type accent (info blue / warning amber / error red). Everything maps
  to Bulma vars so one rule set follows light and dark; the overlay dim
  is softened (45%) so stacked confirms no longer black the page out.
  API unchanged (`title`/`msg`/`type`/`x_close`/`buttons`); `type`
  gains `question` (used by the yes/no questions) and `success`
  (`get_ok`), `danger` stays an alias of `error`. No animations, per
  the house rule.
- **test-app: Windows chapter** (`/windows`, `C_DEMO_WINDOWS`) — the
  last offline coverage gap: floating `C_YUI_WINDOW`s opted into a
  `C_YUI_WINDOW_MANAGER` dock (`__window_manager__` service). The dock
  mounts inline into the chapter's card (floating fallback while the
  card isn't in the DOM); spawn/drag/resize/maximize, minimize-to-chip,
  raise-on-press, close-unregisters; on mobile a window is a
  full-screen sheet. With this every offline-capable gobj-ui gclass is
  exercised by the demo (the treedb trio + `C_G6_NODES_TREE` still
  need a live backend).
- **feat(icons): add `yi-circle-info`, `yi-triangle-exclamation` and
  `yi-circle-exclamation`** to `yui_icons.css` (the info/warning/error
  glyph family). test-app gains a **Modals** chapter (`/modals`)
  exercising every `c_yui_main.js` volatil-modal helper — the blocking
  questions (`get_yesnocancel`/`get_yesno`/`get_ok`) and the typed
  info/warning/error messages — echoing each answer.
- **fix(main): volatil modals close on Escape.** The blocking dialogs
  built by `display_volatil_modal` (`get_yesnocancel` / `get_yesno` /
  `get_ok`, info/warning/error messages) now treat Escape as cancel:
  it clicks the cancel/x affordance when present (keeping the callback
  semantics) and just dismisses a buttonless modal. The listener runs
  in capture phase and only on the top-most open modal, so Escape
  handlers beneath (e.g. the treedb edit dialog's, added in 2.4.0)
  don't also fire — pressing Escape repeatedly could stack a second
  confirm on top of the first. Theming needed no change: the confirm
  already follows light/dark (the earlier "white in dark" report was
  two stacked modal-background overlays dimming a light page).

## 2.4.0

- **fix(form): hosted third-party widgets follow the app theme.** The
  JSON editor (`vanilla-jsoneditor`) was hardcoded to `jse-theme-dark` —
  a black block inside a light form; the class is now set from the app
  theme (explicit `<html data-theme>`, or the OS scheme when absent) at
  field-build time. tom-select (fkey fields) shipped light-only colors —
  pure white in dark theme; a new `c_yui_form.css` maps its control,
  items and dropdown to Bulma CSS vars, so one rule set follows both
  themes. The JSON editor accent color also maps to `--bulma-link`.
  Readonly inputs (e.g. the pkey in update mode) now render visually
  muted instead of looking editable.
- **feat(treedb): edit/create dialog UX.** The dialog title states the
  operation: `new <topic>` on create, `<topic> — <pkey>` on update
  (was the bare topic name in both). Escape closes the dialog through
  the same unsaved-changes guard as the X. On update, focus lands on
  the first editable field instead of the readonly pkey. The Tabulator
  pagination chrome (page-size selector + First/Prev/Next/Last) hides
  while all rows fit in one page — the row-count footer stays.
- **fix(treedb): table toolbar is at most 2 rows on mobile.** Bulma
  `.buttons` wraps internally, stacking the toolbar into 3 rows on
  narrow phones. The record-buttons group now stays on one line and
  scrolls horizontally if it overflows (same distribute-or-scroll
  pattern as the nav icon-bar), so the toolbar is 1 row when
  everything fits and exactly 2 when it doesn't.
- **fix(nav): icon-bar distributes when items fit, scrolls when they
  don't.** `.yui-nav-iconbar` items were `flex: 1 1 0`, so a menu with
  many first-level entries crushed them into the viewport width instead
  of overflowing — on mobile part of the menu was unreachable. Items are
  now `flex: 1 0 auto` (grow to share spare width, never shrink below
  content) and the bar gets `overflow-x: auto`; `justify-content` moves
  from `space-around` to `flex-start` (with overflow, `space-around`
  clips the leading items past the left edge), labels are `nowrap`.

## 2.3.1

- **chore(deps): upgrade `vanilla-jsoneditor` 0.23.8 → 3.12.0.** The
  developer window no longer uses the JSON editor, so the only consumer
  left is `C_YUI_FORM` (dict/blob/list fields in the treedb dialog). The
  upgrade needs a single code change — the constructor moved from
  `new JSONEditor(...)` to the `createJSONEditor(...)` factory (v1.0.0);
  every prop/method we use (`readOnly`, `onChange`, `timestampTag`,
  `.get()`, `.set()`, the `{json}`/`{text}` content shape, the dark-theme
  CSS path) is unchanged. Svelte 5 is bundled (no consumer peer dep); no
  `--jse-*` overrides in the tree. Consumers must bump their own
  `vanilla-jsoneditor` range to `^3.12.0` in lockstep (the constructor is
  gone from 0.23.x). test-app gains an **About** dialog (avatar menu)
  showing the gobj-ui / app / bundled-JSON-editor versions.

## 2.3.0

- **feat(treedb): table headers retranslate on a live language switch.**
  `C_YUI_TREEDB_TOPIC_WITH_FORM` now renders each column title through a
  `titleFormatter` that emits a `<span data-i18n="<col>">` (only for
  translatable columns), so the `refresh_language(document.body)` a host
  runs on a language toggle retranslates the Tabulator headers in place —
  no table rebuild, no per-view event wiring. Untranslated columns keep
  their schema header (same header fallback as the form cascade).

- **feat(form): `C_YUI_FORM` labels use the table-header i18n cascade.**
  New `topic_name` attr: field labels now resolve `'<topic>.<col>' ->
  '<col>' -> header (the same `col_label` cascade the treedb table uses),
  keyed by the shared col id via `label_i18n` so a column translates
  identically in the form and the table (before, the form keyed labels by
  the raw header, so e.g. a table showing translated headers had an
  English form). The treedb host passes `topic_name`; plain templates
  (no topic) fall back to the field name/header unchanged.

- **fix(form): `register_c_yui_form()` is idempotent.** Since the treedb
  host auto-registers `C_YUI_FORM`, an app that ALSO registers it
  explicitly (app A does) logged a red `GClass ALREADY created:
  C_YUI_FORM` on load; the register now returns early if the gclass
  already exists (order-independent).

- **feat(treedb): `C_YUI_TREEDB_TOPIC_WITH_FORM`'s edit/create dialog is
  now a hosted `C_YUI_FORM`** — final step of the single-form
  consolidation: the ~1000-line embedded modal form (its own field
  builder, get/set/clear/validate, form modes, fkey select2, jsoneditor
  wiring) is deleted; the dialog builds a fresh `C_YUI_FORM` child per
  open (schema pruned to editable cols + pkey, fkey options collected
  from the parent's `get_topic_data` — so new parent rows always appear,
  fixing the stale-options bug of the built-once modal) and destroys it
  on close. The form's bottom toolbar acts as the dialog footer; the
  dialog X honours unsaved changes via the `EV_WINDOW_TO_CLOSE` contract
  (confirm before discarding — an old TODO). `EV_SAVE_RECORD` from the
  child arrives already in treedb shape and is routed by its `form_mode`
  to the published `EV_CREATE_RECORD`/`EV_UPDATE_RECORD` (rowid pkeys
  keep the append-on-edit semantics); the close is deferred out of the
  publish stack (never destroy the publisher synchronously). External
  contract unchanged (same input/output events, same `get_topic_data`
  dependency); `register_c_yui_treedb_topic_with_form()` auto-registers
  `C_YUI_FORM` if the app didn't. Row copy/paste keeps its own
  table-level transforms.
  To make the hosted form reach parity, `C_YUI_FORM`'s `jsoneditor` tag
  is now real: it instantiates vanilla-jsoneditor (dark theme,
  timestamp tags, `onChange` → dirty tracking) — before, the div was
  created but no editor ever attached — and free-form `dict`/`object`
  and `array`/`list` cols route to it (values wrapped/unwrapped as
  editor Content), replacing the previous dead ends (an always-empty
  fieldset / a zero-column tabulator); structured `template` and
  `table` flags keep their fieldset/tabulator widgets.
  The test-app gains a **TreeDB chapter**: the real topic gclass against
  an in-memory backend (the view answers `get_topic_data` and echoes
  the published record events back as the backend broadcast), covering
  table render, edit/create dialogs, fkey selects, raw-JSON dict
  editing, unsaved-changes guard and delete.

- **feat(form): `C_YUI_FORM` renders fkey fields and gains create/update
  form modes** — second step of the single-form consolidation (the treedb
  stack's modal form duplicated both features; they now live in the one
  form engine). New attrs:
  - `fkey_options` ({topic_name: [ids or {id} records]}): the host supplies
    the linkable parent rows — the form never queries the backend or its
    parent gobj. fkey cols render as a TomSelect (single pick when the col
    real_type is string, multi for dict/list); values decode from and
    encode to canonical refs "topic^id^hook" (`build_fkey_ref`), riding the
    fkey mapping now carried by gobj-js `field_desc` (needs gobj-js >
    7.7.2). Options are read at build time.
  - `form_mode` ("" | "update" | "create") + `pkey` (default "id"):
    update = pkey readonly; create = pkey editable + required (rowid pkeys
    stay readonly). Applied at build and on every `EV_LOAD_RECORD`; empty
    mode keeps the template-declared behaviour (backward compatible). The
    hardcoded `id` special-cases (clear_data, with-focus) now honour
    `pkey`. Hosts route EV_SAVE_RECORD reading `form_mode` from the src
    gobj.
  Robustness fixes uncovered by the blank create flow: `set_form_values`
  detects an empty record with `Object.keys` (the old `record.length`
  never matched an object) and coalesces `undefined` to `null` so DOM
  value setters never print "undefined"; the native `select` and
  `checkbox` widgets now tag the real control (not their wrapper) as the
  data input — a `role`-style native select was rendering/saving blank —
  and both emit `EV_RECORD_CHANGED` for dirty tracking. The test-app Form
  chapter grows `department`/`teams` fkey fields, an `id` pkey and an
  update/create toggle exercising the whole flow.

- **feat(form): `C_YUI_FORM` action toolbar moved to a horizontal bottom
  bar.** The vertical right-hand toolbar (90px column) is replaced by a
  bottom row — save/undo/clear on the left, copy/paste on the right — the
  first step of the single-form consolidation (C_YUI_FORM becomes the only
  form engine; the modal form inside `C_YUI_TREEDB_TOPIC_WITH_FORM` will be
  replaced by a hosted C_YUI_FORM next). The container switches to a column
  flex (form grows and scrolls, toolbar pinned below); buttons keep the
  icon-always/label-`is-hidden-mobile` convention and now carry
  `title`/`aria-label`. On mobile the bar costs ~42px of height instead of
  90px of width; it wraps (`flex-wrap`) if the host is narrower than the
  button set. DOM contract unchanged (`.yui-toolbar-form`, `.button-save`,
  `.button-undo`).

- **docs(test-app): runnable nav-layouts demo under `test-app/`.** The
  `test-app/` promised by `SHELL.md` §9 now exists: a backend-less Vite app
  that showcases every `C_YUI_NAV` layout on one screen — `vertical`,
  `icon-bar`, `tabs`, `submenu`, `cards` (section-index) + `backbar`,
  `drawer` and `accordion` — plus the per-zone responsive model (same primary
  menu as a left rail on desktop and a bottom icon-bar on mobile), decorative
  `header`/`divider` grouping, the `keep_alive`/`lazy_destroy` lifecycle
  contrast, all four toolbar action types, and a light/dark toggle. All
  navigation is declared in `test-app/src/app_config.json`; each leaf mounts
  `C_TEST_VIEW`, which names the active layout(s) on screen. Two extra
  chapters mount real content components — a **Form** (`C_YUI_FORM` with a
  declarative field template incl. an enum select, an editable record and the
  component's save/undo toolbar, echoing `EV_SAVE_RECORD` as JSON) and a
  **Table** (a Tabulator data table built in the view, with column formatters
  and an app-owned dark theme). `main.js` initialises the shared i18next
  instance and `vite.config.js` dedupes the full shared-lib set, so the form's
  module-level `t()` renders labels instead of blank (the canonical gobj-ui
  dedupe footgun). An `ES/EN` toolbar toggle publishes `EV_TOGGLE_LANGUAGE`;
  `C_DEMO` flips i18next and `refresh_language(document.body, t)` repaints
  every `[data-i18n]` node — nav labels, toolbar, view titles/leads and the
  hosted `C_YUI_FORM` fields/buttons all switch en/es together (English is the
  source; `locales.js` holds the `es` bundle; views translate their own DOM on
  build). Additional chapters mount the rest of the demoable gobj-ui
  components inside a stage, each behind a tiny `C_DEMO_*` wrapper:
  **Chart** (`C_YUI_UPLOT`), **Gobj tree** (`C_YUI_GOBJ_TREE_JS` — the yuno's
  own live gobj tree), **JSON graph** (`C_YUI_JSON_GRAPH`), **Wizard**
  (`C_YUI_WIZARD`), **Pager** (`C_YUI_PAGER`) and **Map** (`C_YUI_MAP`,
  MapLibre — the only one needing network, for basemap tiles). A minimal
  `__yui_main__` service (`C_DEMO_MAIN`) supplies the `EV_RESIZE` the map's
  legacy lineage looks up. TreeDB component views are omitted (they need a
  live treedb backend). `SHELL.md` §9 was updated to describe the shipped app.
  Run: `cd test-app && npm install && npm run dev`.

- **feat(shell/nav): section-index landing (`submenu.index`) + "cards" nav
  layout.** A primary menu item may declare `submenu.index: true` (or
  `{stage: "<stage>"}`): its own route then becomes a real resting,
  deep-linkable route that mounts the submenu as a grid of tappable cards
  (`C_YUI_NAV` layout `"cards"`) in the stage, instead of redirecting to the
  default child. List → detail pattern: tap a card to open the view, browser
  back (or re-tapping the primary item) returns to the index — the landing is
  universal (all breakpoints). Opt-in per submenu:
  sections that don't declare `index` keep the redirect-to-default behaviour
  unchanged; an explicit inline `target` on the item wins over `index`, and
  `submenu.default` becomes inert for sections that opt in.
  `yui_shell_set_submenu()` keeps a mounted index view and the synthesized
  target in sync with the new items. New pure helpers with colocated tests:
  `nav_cards_helpers.js` (card/grid descriptors), `shell_section_index.js`
  (target synthesis).

- **feat(shell/nav): tabs and cards never coexist (index sections) + mobile
  "backbar".** DRY of navigation for `submenu.index` sections: while the
  index is on stage the whole secondary zone collapses (cards ARE the
  navigation — showing the tab strip too duplicated it, on every
  breakpoint); inside a child view the tab strip renders only `>=tablet`,
  and on mobile a new `C_YUI_NAV` layout `"backbar"` — a single
  `← <section>` link back to the index — takes its place. Defaults derive
  from `submenu.index` alone (no consumer config change); override with an
  explicit `show_on` on the submenu render, `index: {backbar: false}`, or
  `index: {backbar: {show_on}}`. Sections without `index` keep their tabs
  on every breakpoint, unchanged. New nav attrs: `show_on` (breakpoint
  visibility classes, re-applied on rebuild) and `back_route`. Plan logic
  in `secondary_nav_renders()` (`shell_section_index.js`, unit-tested).

## 2.2.6

- **fix(shell): mobile nav active item now matches the desktop rail.** The
  bottom icon-bar (`.yui-nav-iconbar`, shown `<desktop`) painted the active
  item as blue *text* on a faint `--bulma-link-light` tint — a low-contrast
  "blue on blue" that diverged from the desktop vertical rail, which uses a
  solid `--bulma-link` background with `--bulma-link-invert` (white) text. The
  icon-bar active/selected rule now uses the same solid-blue background +
  white text, so the primary menu looks identical across breakpoints.

## 2.2.5

- **fix(treedb): topic tables attach Tabulator by ELEMENT, not `#id`
  selector.** `c_yui_treedb_topic_with_form` created its Tabulator with
  `new Tabulator("#<table_id>", …)`, which requires the element to be in
  the DOCUMENT already — a view whose container wasn't mounted yet crashed
  ("Tabulator Creation Error - no element found" followed by an uncaught
  `externalEvents is null` in the `.on()` wiring), and a stale duplicate id
  elsewhere in the page could shadow the right element. The element is now
  resolved inside the view's own `$container` (matching `c_yui_form`'s
  existing element-attach) and its absence is a logged error, not a crash.

## 2.2.4

- **fix(window): `resolve_manager` writes `null` (not `undefined`) when the
  `manager` service name doesn't resolve** — no more "attr undefined: manager"
  error noise from `gobj_write_attr`.
- **fix(window): `on_close` no longer fires on an aborted close.** It was
  invoked before the `abort_close` check, so a host's close side effect ran
  even when a subscriber (e.g. a form with invalid fields) kept the window
  open. It now runs only when the close actually proceeds (including the
  warning-confirmed path).
- **fix(window): drag/resize `pointerup` guards against a window destroyed
  mid-gesture** (e.g. dock ✕ → `EV_CLOSE_WINDOW`): listeners are removed
  first, then the handler bails on `gobj_is_destroying` before writing attrs
  on a dead gobj.
- **fix(wm): dock root carries the `C_YUI_WINDOW_MANAGER` gclass tag class**,
  matching the Inspector-tagging convention of every other gclass root.
- **fix(wm): dock chips respond to the keyboard.** The chip advertised
  `role="button" tabindex="0"` but had no keydown handler; Enter/Space now
  trigger the same restore/minimize action as a click (Space prevents page
  scroll).
- **fix(dev): log/automata auto-scroll is container-local and respects
  scrollback.** `scrollIntoView` scrolled every scrollable ancestor (moving
  the host page) and yanked the view to the bottom while reading history;
  appends now set `scrollTop` on the logger itself, and only when the user
  was already at/near the bottom.

## 2.2.3

- **fix(packaging): `@yuneta/gobj-js` peer/dev range bumped `^7.3.4` →
  `^7.7.0`.** Since 2.1.15 `yui_dev.js` imports `set_log_callback` and
  `gobj_set_trace_machine_format`, which only exist in gobj-js ≥ 7.7.0; a
  consumer resolving gobj-js 7.4–7.6 satisfied the declared range but failed
  at import time (missing named export). No code changes.

## 2.2.2

- **fix(shell): remove the previous view's `$container` on `lazy_destroy`.**
  The shell appends a view's `$container` to the stage on mount
  (`build_view_gobj`), but the `lazy_destroy` exit path only
  stopped/destroyed the gobj — a view that doesn't remove its own container
  in `mt_destroy` leaked a hidden copy in the stage on every revisit, and
  any fixed DOM id inside it shadowed the fresh instance's (e.g. a
  Tabulator attached by `#id` selector built its table inside the stale
  hidden container, so the visible view showed no table). The shell now
  removes the container symmetrically after `gobj_destroy`; views that
  already self-remove are unaffected.

## 2.2.1

- **fix(dev): Copy export no longer prints `undefined` for log rows.** The dev
  monitor's *Copy* button serializes the visible timeline (`traffic_to_text`),
  but mirrored log/automata entries (`kind: "log"`) have no `event`/`kw`, so
  every one of them exported as `⇢ undefined` with an empty payload. They now
  serialize as `<ts> <level>: <text>`, matching what the panel shows.

## 2.2.0

Requires gobj-js **7.7.0** (`set_log_callback`, `gobj_set_trace_machine_format`,
`trace_json` routed to the log sink).

- **Developer monitor: full console + automata, not just traffic.** The dev
  window (`yui_dev.js`) now captures every framework log line via gobj-js
  `set_log_callback` — `log_error` / `log_warning` / `log_info` / `log_debug`
  (and, since the FSM trace runs through `log_debug`, the **automata** `mach(...)`
  transitions when the Automata trace is on) — rendered inline in the same
  timeline, colour-coded by level (error red, warning amber, info blue, debug
  grey). Capture is armed with the window (`apply_dev_traces`) and no-ops while
  closed; a re-entrancy guard prevents recursive capture; log rows respect the
  search box (not the in/out/err traffic filters).
- **"Simple mach" — compact automata view.** A Traces chip toggles the FSM trace
  between verbose (`mach(gclass^name), st:…, ev:…, ac:…, from(…)` + return line)
  and a compact one-liner `🔄 EVENT dst STATE from src` (no return line),
  mirroring the C kernel's `trace_machine_format` via
  `gobj_set_trace_machine_format`. Persisted (`dev_automata_simple`). Nesting
  stays tab-indented (`pre-wrap` preserves the framework's `tab()`), so it reads
  like the C console.
- **Event payloads (kw) in the monitor.** At Automata level 2 the FSM dumps the
  event `kw` via `trace_json`, now routed through the log sink and rendered as a
  purple-tagged `JSON` row, pretty-printed (capped at 4k) next to the transition
  that dumped it — instead of console-only. Traffic entries already showed their
  kw as folding bullets; this brings the same visibility to the automata.
- **fix(treedb): inline error instead of a blocking modal on a `descs` failure.**
  `C_YUI_TREEDB_TOPICS` / `C_YUI_TREEDB_GRAPH` popped the app-wide
  `display_error_message` modal on any command `result < 0`, including a `descs`
  failure (the target is not a treedb, the user has no authz for it, or the
  backend is down) — wedging the whole SPA behind an empty tab. A `descs` failure
  now shows a non-blocking `.notification.is-danger` banner inside the view
  (`show_load_error`, reused so retries don't stack); every other command
  (nodes / create / update / delete — user-initiated) keeps the modal. Matters
  for the multi-backend TreeDB browser (gui_treedb), where a mis-configured /
  unauthorized treedb is a normal, recoverable case rather than a fatal app
  error.

## 2.1.13

- **fix(shell): lighter dialog backdrop.** The adaptive dialog's `.modal-background`
  used Bulma's default 0.86 scrim, which blacked out the page behind a popup.
  Drop it to `rgba(10,10,10,0.4)` — dims for focus without hiding the context.

## 2.1.12

- **feat(shell): standardized adaptive dialog for single "window / popup" views.**
  `yui_shell_show_modal` gained an opt-in `dialog: true` (+ `title`, `t`) mode: a
  centered card with the close **X at the top-right** on desktop, and a
  **full-screen sheet with a back arrow at the top-left** on mobile (≤768px, the
  shell-wide breakpoint). A header bar carries the title and both dismiss
  controls; CSS shows the right one per breakpoint and both call `close()`, so the
  app's `on_close` still owns navigation (typically `history.back()`) — gobj-ui
  stays routing-agnostic. Styles live in `c_yui_shell.css` (`.yui-dialog*`).
  Consumers: gui_agent About, app A About + Connection.

## 2.1.11

- **fix(dev): "attr undefined: manager" when opening the Developer window without
  a window manager.** `setup_dev` created the `C_YUI_WINDOW` with
  `manager: gobj_find_service("__window_manager__", false)`, which is `undefined`
  in apps that don't register a manager (e.g. app A) — and an `undefined` attr
  value logs `attr undefined: manager` in gobj-js. Coerce to `null` (`|| null`) so
  it reads as "no dock". Harmless before (the window still worked), just noisy;
  gui_agent was unaffected because it registers `__window_manager__`.

## 2.1.10

- **feat(dev): Copy button.** The Developer monitor's control bar gained a **Copy**
  action (new **Log** group, beside **Clear**) that copies the currently-visible
  traffic to the clipboard — it honours the active filters/search, so you get
  exactly what's on screen. Each entry is a header line (time · direction · title ·
  event/command) followed by its pretty-printed payload. Insecure-context fallback
  included; the button flashes "Copied".
- **feat(dev): Expanded view + section toggles.** New **Expanded** option in the
  **View** selector renders each message's payload as fully-expanded pretty JSON in
  a `<pre>` (nothing folded, unlike Detailed's collapsible tree). When Expanded is
  active, an **Expand** group appears with **Schema / Data / Metadata** toggles that
  filter the payload's top-level sections (`schema`, `data`, and the `__…__`
  metadata markers) — schema off by default (rarely wanted), data on, metadata off.
  Choices persist like the other view prefs.

## 2.1.9

- **feat(window): configurable dock placement.** `C_YUI_WINDOW_MANAGER` gained a
  `dock_mode` attr — `floating` (default, the legacy detached bar pinned to a
  corner via `dock_corner`), `inline` (a full-width taskbar row mounted inside a
  layout container named by `inline_selector`), or `responsive` (floating on wide
  viewports, inline on narrow ones per `responsive_query`, default
  `max-width: 768px`). Responsive watches a `matchMedia` and re-homes the dock
  when the breakpoint flips (listener torn down in `mt_destroy`). The inline host
  resolves lazily at placement time, so a shell built after the manager starts is
  handled gracefully — the dock falls back to floating-hidden until its zone
  exists, then re-homes on the first window register / breakpoint change. Motive:
  on mobile the floating bar covered the app's bottom menu; inline mode lets it
  live above the menu instead. CSS split into a shared base + `.yui-dock--floating`
  (+ corner classes) + `.yui-dock--inline` (flat, full-width, no shadow).
- **feat(table): global Tabulator theme fixes.** New `src/tabulator.css` collects
  the cross-app Tabulator styling — the dark-theme tree-control repaint (Tabulator
  hardcodes the +/- box to `#333`, invisible on a dark wash) and a reusable
  active-row highlight `.tabulator-row.yui-row-active` (green wash + left accent,
  theme-aware). Tabulator is a first-class element across the yunos, so these live
  in the library rather than duplicated per app. Import after `tabulator_bulma.css`.

## 2.1.8

- **fix(window): minimize now actually hides the window.** `minimize_entry`
  set `element.style.display = 'none'` (inline, no `!important`), but the window
  container carries Bulma's `is-flex` helper (`display: flex !important`), which
  won the cascade — so clicking minimize did nothing (the `EV_MINIMIZE_WINDOW`
  event reached the manager and ran, but the window stayed visible). Hide with
  `setProperty('display','none','important')` and restore with
  `removeProperty('display')`. (Close/maximize were unaffected — they never
  touch `display`.) Diagnosed from a live FSM trace.

## 2.1.7

- **fix(window): self-healing dock.** `C_YUI_WINDOW_MANAGER` now re-attaches
  its dock element to `document.body` whenever a window registers, if the dock
  got detached (e.g. a shell that replaced `document.body`'s children after the
  dock was first mounted at startup). Without this, minimizing a window sent it
  to a dock that was no longer in the DOM — the window vanished with no visible
  chip to restore it. (Minimize routing itself is verified end-to-end.)

## 2.1.6

- **feat(window): per-type icon on the dock chip.** C_YUI_WINDOW gained an
  `icon` attr (a `yi-*` class name or inline SVG) that travels in
  `EV_REGISTER_WINDOW`; the dock chip renders it in place of the status dot
  (minimized state is still conveyed by the dimmed chip). The Developer monitor
  registers with `yi-terminal`. Windows without an icon keep the green/grey dot.

## 2.1.5

- **feat(window): dock bottom-left + per-chip close.** The window-manager dock
  now anchors bottom-left (was bottom-centred). Each dock chip gained a **✕**
  that closes its window from the taskbar: the chip sends the window a new
  `EV_CLOSE_WINDOW` event, running the same teardown as the title-bar close
  (publish `EV_WINDOW_TO_CLOSE`, `on_close`, stop/destroy) → `EV_UNREGISTER_WINDOW`
  removes the chip. The chip became a `div` (role=button) hosting the label +
  close button; the label area still toggles minimize/restore.

## 2.1.4

- **feat(window): C_YUI_WINDOW_MANAGER — dock / taskbar.** New light gclass
  (`register_c_yui_window_manager`, exported from `index.js`) that registers
  open windows and renders a theme-aware dock strip (one chip per window,
  green dot = visible, grey = minimized, blue = active/raised). C_YUI_WINDOW
  opts in via a new `manager` attr (a gobj or a service name) plus a `title`
  attr for the chip: on create it REGISTERs, on destroy UNREGISTERs, its
  **minimize** button sends the window to the dock (instead of shading in
  place), and any pointer press FOCUSes it (raise z-order + highlight chip).
  Clicking a chip is a taskbar toggle (restore+focus / minimize). The manager
  never owns window lifecycle — it only toggles `$container` display/z-index;
  closing stays the window's own ✕. Orthogonal to C_YUI_PAGER (they compose:
  a window may host a pager). Wired into gui_agent: a `__window_manager__`
  service is created at startup and the Developer monitor opts in. Without a
  manager, C_YUI_WINDOW minimize falls back to the self-contained shade.

## 2.1.3

- **feat(window): redesigned C_YUI_WINDOW chrome + mobile sheet.** The window
  title bar dropped the saturated Bulma `has-background-info` blue with forced
  black text for a neutral, **theme-aware** bar (`--bulma-scheme-main-bis` /
  `--bulma-text-strong`, injected once via `ensure_window_style`). The
  max/close pair became a proper window-control cluster in crisp inline SVG
  (`currentColor`): **minimize** (rolls the window up to its title bar — a
  self-contained "shade", `showMin` attr), **maximize/restore** (glyph swaps
  with state), **close** (red on hover). Below the Bulma mobile breakpoint
  (≤ 768 px) a window is now a **full-screen sheet**: fills the viewport, no
  border-radius/shadow, drag and resize disabled, larger tap targets, maximize
  hidden. Only consumer today is the Developer monitor, so blast radius is that
  window. C_YUI_WINDOW and C_YUI_PAGER stay orthogonal (floating chrome vs
  page-stack) and compose; a window-manager/dock is a possible next step.

## 2.1.2

- **feat(dev): Developer window is now a yuno monitor.** `yui_dev.js` was
  reworked from a raw traffic dumper into a control/monitoring/audit console
  around a bounded in-memory buffer (last 600 messages), so view and filter
  changes repaint instantly from memory and reopening the window restores
  history:
  - **View selector (persistent):** `Detailed` (folding bullet payload),
    `Compact` (one line + inline summary), `Name only` (event name + time).
    The last choice is saved (`dev_view_mode`).
  - **Filters:** per-direction chips (outgoing / incoming / errors), a
    free-text search over event + command + payload, and a **Hide periodic**
    toggle that folds away recurring chatter — events matching
    `PERIODIC|TIMEOUT|HEARTBEAT|PING` or any signature seen ≥ 5 times (polls,
    heartbeats) — so the async detail is not drowned out. Off by default;
    all persistent (`dev_hide_periodic`, `dev_filter_*`).
  - **Per-event mute (persistent):** hover ⊘ on any entry to silence that
    event/command signature; muted signatures show as removable chips
    (`dev_muted_events`).
  - **Stateful trace toggles + live stats strip:** trace chips light up when
    active (Automata shows its level); a footer strip shows shown/total,
    per-direction counts, hidden count and total bytes.
  - Theme-aware chrome; the whole console moved into the window **body** (the
    C_YUI_WINDOW header/footer are single-row) with a title in the header.

## 2.1.1

- **feat(dev): bullet traffic log.** The Developer window's traffic view
  (`yui_dev.js` `info_traffic`) no longer instantiates one `vanilla-jsoneditor`
  per inter-event message — a heavy tree editor that forced a dark theme and
  read poorly as a log. Each message now renders as a compact bullet entry:
  a one-line header (direction arrow ⇢/⇠/⚠, bold event name, size, time) over a
  direction-coloured accent bar, with the `kw` as a folding bullet list —
  scalars inline and type-coloured, objects/arrays collapsed (`<details>`) so
  metadata and nested payloads stay folded until clicked. Timestamp fields get
  an ISO annotation; long strings are clipped (full text on hover). Theme-aware
  via `<html data-theme>`. Shared by both the legacy `C_YUI_WINDOW` (`setup_dev`)
  and the modal (`build_dev_panel`); `vanilla-jsoneditor` is dropped from this
  file (still used by the treedb/form gclasses).

## 2.1.0

- **feat(shell): runtime nav API.** `C_YUI_SHELL` can now mutate its navigation
  at runtime: dynamic submenu items (`yui_shell_set_submenu`), per-tab state
  and a tab close affordance (`EV_NAV_ITEM_CLOSE`). Enables consumers to build
  data-driven tab sets (e.g. one tab per selected item) on top of the static
  `app_config.json` menu.
- **feat(inputs): `attach_clear()`.** Reusable helper
  (`src/yui_inputs.{js,css}`, exported from `index.js`) that adds a Bulma
  `.delete` clear (✕) button to any `.control` wrapping an `<input>`, shown
  only while the field has content; clears, refocuses and dispatches a
  synthetic `input` event on click. Its CSS scopes under `.control.has-clear`
  so it wins over Bulma's `.delete` regardless of stylesheet load order.
- **feat: gclass-root debug classes.** Each gclass root container is tagged
  with its `GCLASS_NAME` class (and the non-`$container` roots too), and the
  `$root`/`$layout` refs were unified to `$container` — a consistent DOM hook
  for debugging and CSS.
- **feat(icons): `yi-terminal` glyph.** FontAwesome 6 free-solid "terminal"
  (`>_` prompt) added to `yui_icons.css`, for CLI/console affordances.
- **refactor: source layout.** Moved sources under `src/` to mirror the v1
  layout; the package exports map resolves `./src/*`.

## 2.0.0

- Initial **v2** line: the declarative shell stack
  (`C_YUI_SHELL` / `C_YUI_NAV` / `C_YUI_PAGER` / `C_YUI_WIZARD`) on top of the
  legacy GObject-JS runtime. Consumed locally (via a `file:` dependency) by
  app A and the in-repo `gui_agent`/`gui_treedb` yunos. The frozen v1 stack
  (`C_YUI_MAIN` / `WINDOW` / `TABS` / `ROUTING` + TreeDB editors + charts/maps)
  remains available as `@yuneta/gobj-ui@^1.x` on the npm registry.

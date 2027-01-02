# gobj-ui — Yuneta UI Library

Reusable GUI components for Yuneta GClass front-ends: a declarative shell
(`C_YUI_SHELL`/`NAV`/`PAGER`/`WIZARD`), floating windows
(`C_YUI_WINDOW`/`WINDOW_MANAGER`), TreeDB editors, charts and maps. The
legacy GClass GUI stack (`C_YUI_MAIN`/`TABS`/`ROUTING`) was removed from
this line in `3.0.0` — the frozen v1 npm line still ships it.

Published as `@yuneta/gobj-ui`. Built on top of [`@yuneta/gobj-js`](https://github.com/artgins/gobj-js).

> **Routing & navigation:** every navigable state is a URL. Before adding any
> view or navigable element, read **[`ROUTING.md`](ROUTING.md)** — the shell's
> routing contract (URL = source of truth, push/replace history, the
> position/preference/transient litmus).
>
> **Peer floors today** (`package.json`): `@yuneta/gobj-js` `^7.45.1`,
> `@antv/g6` `^5.1.1`, `bulma` `^1.0.4`, `i18next` `^27.1.1`, `maplibre-gl`
> `^6.18.0`, `tabulator-tables` `^6.7.1`, `tom-select` `^2.7.0`, `uplot`
> `^1.6.32`, `vanilla-jsoneditor` `^3.13.1`. The notices below say when and why
> each floor moved; the list above is what a consumer must meet now.
>
> **Browsers:** a browser of 2024 or later shows everything as designed. The
> newest thing that the styles use is the vertical centering of a cell of a
> table: Chrome 123, Firefox 125 and Safari 17.4. The `:has()` of the styles
> asks for Firefox 121. In an older browser everything works and only the look
> changes: the text of a table row is not centered in its height.
>
> **BREAKING (7.45.3):** the peer floor of `@yuneta/gobj-js` rose to `^7.45.1`,
> which has the `clear_log_history()` that `clear_developer_log()` calls. Raise
> both in the same change.
>
> **BREAKING (7.45.0):** the peer floor of `@yuneta/gobj-js` rose to `^7.45.0`.
> The Developer window reads the trace levels of the app with a function that
> first ships in that gobj-js. A consumer locked on an older gobj-js gets
> `ERESOLVE`: raise both in the same change. See the CHANGELOG entry.
>
> **BREAKING (7.31.0):** the peer floor of `i18next` rose to `^27.1.1` (and
> `@yuneta/gobj-js` to `^7.30.0`). A consumer locked on i18next 26 gets
> `ERESOLVE`: raise both in the same change. See the CHANGELOG entry.
>
> **BREAKING (7.26.10):** the peer floor of `@yuneta/gobj-js` rose to
> `^7.26.3`. The library passes its markup through `html_markup()`, which first
> ships in that gobj-js. A consumer locked on an older gobj-js gets `ERESOLVE`:
> raise both in the same change. See the CHANGELOG entry.
>
> **BREAKING (7.23.172):** the peer floor of `@yuneta/gobj-js` rose to
> `^7.22.0`. The Developer window turns the runtime's trace bits on and off and
> never reads a message to decide what to show; it needs the trace API of that
> gobj-js. See the CHANGELOG entry.
>
> **BREAKING (7.0.0):** a **dependency-only major** — no component API moved.
> The `maplibre-gl` peer floor rises to `^6.4.1`, which is where `DOM.sanitize`
> stops leaving dangerous attributes behind when several sit next to each other.
> Raise the range in every consumer that declares maplibre.
>
> **BREAKING (5.0.0):** a **dependency-only major** — no component API moved.
> The peer floors moved to `maplibre-gl` `^6.0.0` (see 7.0.0 above), `@yuneta/gobj-js` `^7.8.7`,
> `i18next` `^26.3.6`, `tom-select` `^2.6.2`, `vanilla-jsoneditor` `^3.13.0`.
> maplibre v6 is ESM-only with no default export, so a consumer imports it as
> `import * as maplibregl`; bundling the map with Vite 8 also means emitting
> maplibre's worker + shared chunk yourself and pointing `setWorkerUrl()` at
> them (Vite cannot statically follow v6's dynamic worker URL, and a `.mjs`
> worker is refused when the host serves it as `application/octet-stream`).
> The test-app's `vite.config.js` (`maplibre_worker_assets`) + `src/main.js`
> are the reference wiring.
>
> **BREAKING (4.0.0):** `yui_shell_navigate(shell, route)` now **pushes** a
> history entry by default; pass `{replace:true}` for a redirect / normalization
> / F5-restore — anything *code* decided rather than the user. It used to replace
> unless given `{push:true}` (still accepted, now redundant). A call left
> unmigrated only leaves a spurious Back entry; the default is the
> failure-tolerant direction, since a forgotten `{push}` silently broke Back.
> See ROUTING.md §7/§9.1.
>
> **BREAKING (4.0.0):** the legacy `__yui_main__` theme/resize service is
> **gone from v2**. Components are self-contained: the theme lives in
> `<html data-theme>` and gclasses follow it through **`src/yui_theme.js`**
> (`yui_theme_now()` / `yui_is_dark()` / `yui_watch_theme(gobj)`, all
> barrel-exported — the watcher translates the DOM mutation *and* the OS
> `prefers-color-scheme` flip into `EV_THEME`); reflow uses each component's
> own `ResizeObserver`. An app that registered a `__yui_main__` service for
> gobj-ui's benefit can delete it; do not re-add one.
>
> **BREAKING (4.0.0):** a window/modal **`title` is now an i18n KEY**,
> rendered with `data-i18n` so it re-translates on language change. Pass the
> key, never `t(key)`, and never compose data into it — the DATA half (a
> topic/service/marker name) travels in the new **`title_prefix`** attr/opt,
> shown before the title and never translated (`C_YUI_WINDOW`,
> `yui_shell_show_modal`, the dock chip). The old `title_fn`/`retitle_modal`
> hooks are removed.
>
> **BREAKING (4.0.0):** **minimize requires a window manager.**
> `C_YUI_WINDOW` paints its minimize button only when the window has a
> `manager` (`C_YUI_WINDOW_MANAGER`): minimize means "send to the dock", and
> without a manager there is nowhere to send it — so `showMin` is now **ignored**
> when there is no manager, and a manager-less window shows only
> maximize/restore + close. The self-contained **"shade"** fallback (roll up to
> the title bar in place) and its `is-shaded` CSS are **removed**; an app that
> relied on shading needs to register a manager.
>
> **Where a window lives (7.26.31, 7.26.35):** a `C_YUI_WINDOW` whose host
> names no `$parent` mounts in the **window layer of the shell**
> (`yui_shell_window_layer()`), a stacking context of its own inside the
> overlay layer -- above the content, below the drawer, the toolbar's
> dropdowns, the dialogs and the toasts -- and on `document.body` only while
> there is no shell. It used to be the body always, and since `.yui-shell` is
> `position: fixed` (a stacking context of its own) a window at z-index 11
> covered the WHOLE shell, modal layer included: the confirmation of a
> window's own close opened under it, out of reach. A `$parent` the host names
> still wins.
>
> **Every window of the library lives there, in ONE z-order** (7.26.35). The
> site map, the raw json of the treedb graph and topics, the gclass viewer and
> the json of a treedb topic form used to name the shell's POPUP layer: above
> the drawer, in the way of the toolbar's dropdowns (which opened behind them
> where they met). And there were two orders: the dock raised its windows to a
> counter of its own, a window without a dock sat at 3 -- so a window opened
> later without a dock opened UNDER any docked one, and no click brought it up.
> Now one number orders every window (`yui_shell_raise_window()`): a window
> opens on top, a press brings it up (a docked one through the dock's
> `EV_FOCUS_WINDOW`, one without a dock through its own `EV_SHOW`), and nothing
> a window takes can reach the drawer or the layers above.
>
> **The place follows the shell.** A window parented to the app (the
> developer window, a device window) outlives a logout that destroys the
> shell: it goes to the body with it, and the next shell takes it in again.
> Each shell built or destroyed sends `EV_SHELL_CHANGED` to every gobj that
> asked with `yui_shell_watch_changes()` -- every `C_YUI_WINDOW` and the dock
> do -- and each places itself again in its own action. A window its host
> placed stays where it was put, unless that element was inside the shell
> that went. From 7.26.31 to 7.26.34 such a window stayed in the destroyed
> shell's layer: alive, detached, invisible, and the first click on its menu
> entry closed the invisible one. Its Back entry goes with the shell that held
> it: after a re-login Back no longer closes it, its ✕ does.
>
> **A gclass viewer goes where the window it was opened from goes.** Opened
> from a window that hangs where the shell puts every window -- its window
> layer, the body while there is none -- it takes that place as its opener
> does, and follows the shell with it. Up to 7.26.41 it was given that element
> by name, as a `$parent`, which is a choice of its host: opened from the
> developer window between a logout and the next login, it stayed in the body
> after the login, above the new shell's dialogs. Opened from a window its host
> placed elsewhere, it hangs beside that window, there for good, as before.
>
> **With two shells alive** (no app has two), destroying the LAST one gives its
> windows to the one that remains: `yui_shell_of()` falls back to the last
> shell still alive. Up to 7.26.41 the fallback went empty, and they went to
> the body, above the dialogs of the shell that remained.
>
> **The dock** (`C_YUI_WINDOW_MANAGER`, floating) lives in the shell's popup
> layer, at the top of it: above every window, below the dialogs and the
> toasts. It was `document.body` at z-index 1000000, above the whole shell --
> clickable over a dialog's backdrop. Inline, it moves to the next shell's zone
> after a logout, and floats in the body between them. A **chip** of the dock
> is no control itself (7.26.35): it holds two sibling buttons, the toggle
> (minimise / bring back, named by the window's title, through the FSM:
> `EV_TOGGLE_WINDOW`) and its ✕ (`close`). It was a `role="button"` holding
> the ✕ button -- one control inside another.
>
> **A floating dock keeps its band free (7.26.43).** A window that fills the
> screen -- the sheet a window becomes on a phone, a maximized one on a laptop --
> went under the floating dock: at a bottom corner the dock covered its foot, at
> a top corner its ✕ and its minimize. It happens on a phone to every app whose
> dock is `responsive` with no `inline_selector` (it floats there too). The dock
> now says the band it keeps, on the root element (`--yui-dock-inset-top` /
> `--yui-dock-inset-bottom`, set while a floating dock shows a chip), and a
> full-screen window takes `top: var(--yui-dock-inset-top, 0px)` and a height
> that leaves both bands out. A maximized window is therefore that much shorter
> with a floating dock; an inline dock keeps no band (it is in the layout).
>
> **A window is a dialog (7.26.43).** `focus`, `modal` and `keyboard` were
> declared and did nothing up to 7.26.42: a window took no focus, closed with no
> key, kept nothing in and had no role. Now:
>
> - it is `role="dialog"`, named by its title (`aria-labelledby` on the two
>   halves, `title_prefix` and `title`, so the name changes language; under a
>   `header` of the caller's the title is still there, `is-sr-only`);
> - when it **starts** (`gobj_start`, so a host that fills the body after
>   creating it can name what it put there) in answer to the reader -- a press
>   or a key, the browser's user activation -- it takes the focus: `focus` is an
>   element of the window, a selector looked up in it, or a number (the n-th
>   control of the body); by default the window itself (`tabindex="-1"`). A
>   window the app opens on its own (the Developer window restored at start up
>   from the last session) leaves the focus in the page, or a keyboard reader's
>   first Tab lands in a window they did not open; a modal one takes it always.
>   Nor does a window opened under an overlay that holds the focus -- a modal
>   window, a dialog, the drawer, a toolbar menu, all drawn above every window
>   that is not modal (7.26.45): it took the focus where it could not be seen,
>   and the next Tab gave it back to the overlay. It opens under it, and is there
>   when the overlay goes. A window placed by its host INSIDE that overlay
>   (`$parent` in a modal's body) takes it as before.
>   When it goes, the focus goes back where it was -- if it was in the window;
> - **Escape closes it** (`keyboard`, `true` by default) when the focus is in
>   it, the way its ✕ does: `EV_CLOSE_WINDOW`, so `EV_WINDOW_TO_CLOSE` still
>   vetoes or asks. Not an Escape that what it was typed in took first: a
>   handler that called `preventDefault()` (a Tom Select list, the json
>   editor's search box), an input method composing, an inline editor that
>   closed with the key (Tabulator cancels a cell edit by removing the box --
>   the window then takes the focus back), a `textarea` or a
>   `contenteditable` (what is being written is not lost to one key). Nor
>   while an overlay of the shell opened AFTER the window is up (a toolbar
>   menu, 7.26.45): the key goes on to the shell, which closes that overlay
>   first (`yui_shell_escape_order()`). Turn it off with `keyboard: false`;
>   the key then goes on to the shell;
> - a **`modal`** one blocks the rest of the app: it hangs over a backdrop in
>   the shell's dialog layer (`yui_shell_modal_layer()`; above the drawer, the
>   dock and every other window, below the toasts, and a question it asks opens
>   above it), `aria-modal="true"`, a press on the backdrop does nothing, and
>   Tab stays inside (the trap of the shell's dialogs). It never goes to the
>   dock: a `manager` given to a modal window is ignored, with a warning.
>
> ```js
> const win = gobj_create_service("keys", "C_YUI_WINDOW", {
>     title_prefix: topic,            // data, never translated
>     title:        "keys",           // the key
>     body:         $box,
>     focus:        ".KEYS_FILTER",   // the filter box takes the focus
>     modal:        true,             // answer it before anything else
> }, gobj);
> gobj_start(win);                    // opened by the reader: the focus moves here
> ```
>
> **The shell's Escape follows the same rule (7.26.43).** It closed the
> overlay on top of its chain for any Escape: one typed in a table cell being
> edited inside a dialog cancelled the edit and closed the dialog with it. The
> rule is one function, `escape_is_taken()` (`src/escape_taken.js`). An
> Escape that closed a cell editor took the focus with it, to `<body>`: the
> dialog on top takes it back (7.26.45), as a window does.
>
> **The focus trap counts only what is drawn (7.26.43).** The adaptive dialog's
> back arrow is the first control of every dialog and is `display:none` on a
> laptop: the trap gave it the focus on opening (so the focus stayed outside
> the dialog), and every Tab after that "wrapped" to it, did nothing and was
> prevented -- the keyboard never got into a dialog. It now skips a control
> that is not drawn.
>
> **A shell that stops closes what it has open (7.26.46).** A logout, or a
> session cut, with the drawer, a modal or a question up: the shell closes
> each one, the top first, as if it had been dismissed -- a modal's `on_close`
> runs (its `before_close` is not asked: that guard is for the reader), a
> question answers what Escape answers. Up to 7.26.45 only the toolbar
> dropdown was closed; the others kept their focus trap, and every window
> opened afterwards believed itself under an overlay and took no focus. An
> overlay of the app that uses the shell's Escape chain passes its
> unconditional close as the fourth argument, or it is left to its owner:
>
> ```js
> yui_shell_push_escape(shell, "modal", ask_then_close, close_now);
> ```
>
> **And it moves no browser history (7.26.47); the NEXT shell takes off what
> it left (7.26.49).** The markers of the overlays it closes, and the action
> entry of a `stay` route parked under one, are dead once it stops: a Back
> onto one closes nothing. The stopped shell does not take them off -- a
> `history.back()` is asynchronous, and a stopped shell no longer hears where
> it lands (in 7.26.46 a logout followed by a new shell in the same turn had
> it take the new shell's first marker in Chromium, and the next Back left the
> app) --; it hands them over, and the next shell that starts with `use_hash`
> takes them off with ONE `history.go(-n)` heard by its own landing bookkeeping:
> an overlay it opens meanwhile gets its marker after the landing, a route it
> pushes runs after it, and the position the URL holds is put back where it
> lands. In 7.26.47 and 7.26.48 they stayed, and every logout with an overlay
> up left more dead Backs (two per cycle with a question over a panel). The
> walk stops at the first entry of the reader's, and at the first entry of the
> current DOCUMENT (7.26.51): a `location.replace()` to another page keeps the
> key of the entry it replaces, so a later load of the app can sit on the key
> of a dead marker, over the entries of the load before it, and 7.26.49 went
> back into them -- that load was loaded again. After a reload every entry is
> the new load's (`sameDocument`, Chromium and Firefox), and its dead entries
> go. Dead entries UNDER an entry of the reader's (the reader moved while the
> login page was up) are taken off when a Back of the reader's lands on them:
> the shell goes on over them, down to the first live entry, with one
> `history.go(-n)`; a Forward onto them goes on up to the first live entry
> over them, or stays where it is when there is none (7.26.51; in 7.26.49 and
> 7.26.50 they were never taken off: two dead Backs with a question over a
> panel). The direction comes from the Navigation API's `currententrychange`.
> **So a shell may move the history by itself, at its start and after a Back
> or Forward of the reader's** (7.26.49 and 7.26.51): an app with its own
> `popstate` / `hashchange` listener hears that traversal.
> The entries are known by their Navigation API key (Chromium, Firefox and
> Safari 26.2+). **Without the API they stay, as in 7.26.48**: each logout with
> a question over a panel adds two entries and two dead Backs, and each logout
> with the preferences up on their action route (`/prefs`, `stay`) leaves the
> action entry under their marker -- `yui_shell_unpark_route()` rewrites only
> the entry the URL is on --, so a Back over it opens the preferences again,
> once per such logout (three logouts: three times; measured in Chromium and
> Firefox with the API taken away). **A page with no next shell keeps them**
> -- a login page that stays while the reader presses Back: two dead Backs
> with a question over a panel, which change nothing on screen since no router
> is on the page --, and the next shell takes them off. A reload keeps them in
> the tab's `sessionStorage` for the first shell of the new load (a tab
> opened from this one starts with a copy, and a key that names none of its
> entries is dropped). A `history.back()` of
> the stopped shell still in flight (an overlay closed by its own control in
> the same turn as the stop) is adopted by a shell started before it lands. An
> overlay parked on an action route (`redirect: "stay"`) whose `on_close` calls
> `yui_shell_unpark_route()` has the URL rewritten in place to the resting
> route, not taken back (7.26.48): a single `back()` landed on the action entry
> under the marker left in place, and the next shell opened the overlay again.
> An app that unparks with its OWN `history.back()` has the same defect: call
> `yui_shell_unpark_route()` instead. A
> question open at the stop answers what Escape answers -- `false` for a yes/no
> or a danger question, `"cancel"` for yes/no/cancel --; a
> `yui_shell_confirm_ok()` resolves as on every close, so code awaiting it runs
> after the stop and must not take the shell for alive.
>
> A trap whose panel is out of the document is not the top: the top is the
> highest trap whose panel is in it, so a trap left behind by an owner torn
> down with it no longer stands for an overlay that is gone. It is skipped, not
> dropped: it leaves the stack only by its `release()`, and a panel that only
> moves (taken out and put back) has its trap again (7.26.47; 7.26.46 dropped
> it for good). The first time a trap is skipped it is said, once, with the
> panel's classes (7.26.49): a panel whose owner is gone keeps its `keydown`
> listener until a `release()` that will never come, and the warning is how
> that owner is found.

## Two maintained lines

This repository carries **two parallel lines** with different layouts and
consumers. They are independent snapshots (no shared git ancestry):

| Line | Branch | Latest tag | Layout | Consumed by | How | Status |
|------|--------|------------|--------|-------------|-----|--------|
| **v2** | `main` | `7.26.x` | `src/` subdir | the in-repo yunos (**gui_agent**, **gui_treedb**) and the applications built on it | published npm `@yuneta/gobj-ui` (dist-tag `latest`) | active development |
| **v1** | `v1` | `1.0.4` | `src/` subdir | nobody since 2026-10-15 (the last application moved to v2) | published npm `@yuneta/gobj-ui@^1.0.4` (dist-tag `legacy`) | frozen, maintenance-only |

- **v2 / `main`** is the active development line: the declarative shell
  (legacy-stack-free since `3.0.0`). It is embedded as a git submodule in
  **yunetas** at `kernel/js/gobj-ui`, and **every app takes it from the npm
  registry** (since 2026-08-03 there is no `file:` consumer left). Apps import
  by package specifier (`@yuneta/gobj-ui/src/*.js`, exports map `"./src/*"`;
  the `index.js` barrel and the vite plugin stay at the package root), and the
  published tarball ships `src/`, `index.js` and the vite plugin. So library
  work reaches an app only after a `npm publish` and a range bump on its side
  (`npm run deploy-round` does the round). `test-app/` is the one exception:
  it consumes the working tree (`file:..`), which is what it is for.
- **v1 / `v1`** is the frozen legacy-only stack (the declarative shell is not on
  this line). It is **published to npm** (`@yuneta/gobj-ui@^1.0.4`), and no
  app consumes it any more: the last two left it for v2 on 2026-10-13 and
  2026-10-15. Land only maintenance fixes here,
  then `npm publish` a new `1.x`.

All new feature work lands on `main`/v2.

## Usage

```bash
# v2 (active): every app installs the published package
npm install @yuneta/gobj-ui@latest

# working on the library itself: clone yunetas with submodules
git clone --recurse-submodules <yunetas>
git submodule update --init kernel/js/gobj-ui      # yunetas tracks main/v2

# v1 (frozen): consumers install the legacy line
npm install @yuneta/gobj-ui@legacy
```

Edit v2 from the yunetas `kernel/js/gobj-ui` checkout, commit on `main` in this
repo, then bump that submodule pointer in yunetas. For v1, work from a `v1`
checkout and publish.

## Build & test

```bash
npm install
npm run build      # vite -> dist/ (ES/CJS/UMD/IIFE, min + non-min)
npm test           # vitest (v2/main only; v1 has no test target)
npm run qa-history # the shell's browser history in REAL Chromium and Firefox
npm run qa-page-checks # yui_page_checks.js in REAL Chromium and Firefox
```

The modules of this package import their own `.css` files. If a test of an app
imports one of them, vitest stops with `Unknown file extension ".css"`. In that
case, put the package through vite in the `vitest.config.js` of the app:

```js
export default defineConfig({
    test: {server: {deps: {inline: [/@yuneta\/gobj-ui/]}}}
});
```

`npm run qa-history` (`scripts/qa-history.mjs`) starts the test-app's vite
dev server and drives its `/history` chapter: a panel with no dock and
`keep_on_navigate` over a view that writes its position with a `replace`.
Back must close the panel and keep the position, the panel's x must keep it,
and a dialog action that closes the panel and navigates in the same turn must
keep the navigation. The unit tests drive a MODEL of the history; this is the
check in the browsers themselves. Run it after any change to the overlay
history of `C_YUI_SHELL`. Playwright and its browsers come from the test-app.

`dist/` is gitignored. v1 consumers get `dist/` from the **published** npm
tarball; v2 consumers import source files by specifier, whether they resolve
them from the checkout or from the tarball's `src/`. Rebuild `dist/` to
validate and before publishing a release.

## Components

### Preferences — `C_YUI_PREFERENCES` and `yui_preferences_setup`

Every app has a Preferences page at `/preferences`, and it shows at least
three rows in one box headed "Appearance" (7.32.11+):

| row | options | kept by |
|---|---|---|
| Theme | light theme, dark theme | the app (`set_theme`) |
| Language | the app's languages, each in its own words | the app (`set_language`) |
| Navigation | stacked strips, back to parent, breadcrumb | the shell (`yui_shell_set_nav_mode`) |

The app says once, at start up, how it reads and changes its theme and its
language, and which boxes it adds under the three rows:

```js
import {yui_preferences_setup} from "@yuneta/gobj-ui/src/yui_preferences.js";

yui_preferences_setup({
    current_theme:    current_theme,             // () => "light" | "dark"
    set_theme:        (v) => app_set_theme(v),
    languages:        [{value: "en", text: "English"}, {value: "es", text: "Español"}],
    current_language: current_locale,
    set_language:     switch_locale,             // the app's i18next
    sections:         (gobj) => [],              // optional: boxes of the app
});
```

Then the page is a route of the app config, with no menu entry (the account
menu navigates to it). It is a page and not a dialog, so it is linkable and
survives an F5:

```json
"routes": {
    "/preferences": {"stage": "main", "gclass": "C_YUI_PREFERENCES",
                     "lifecycle": "lazy_destroy"}
}
```

Register the gclass with the others (`register_c_yui_preferences()`). The
navigation needs nothing from the app: every `C_YUI_NODE` tree with no mode
of its own follows it, and an app with no tree keeps the choice for the day
it has one.

The page marks a choice made somewhere else too: a language changed on the
toolbar (`EV_LANGUAGE_CHANGED` of the shell) and a theme changed on the
toolbar (7.32.12+). The shell has no event for the theme, so the page
watches `data-theme` with `yui_watch_theme()`, which sends it `EV_THEME`. An
app that draws the rows in its own view does the same:

```js
priv.theme_watch = yui_watch_theme(gobj);    // mt_start; disconnect() in mt_stop
// FSM: ["EV_THEME", ac_redraw, null]
```

An app whose page has fields with actions of its own (a font size, a buffer)
keeps its own view and draws the same rows with the parts:
`yui_pref_header()`, `yui_pref_box(fields)`, `yui_pref_field(label_key,
control)`, `yui_pref_segment(gobj, event, options, current)` and
`yui_pref_appearance_fields(gobj)`. Its FSM declares `EV_SET_THEME`,
`EV_SET_LANGUAGE` and `EV_SET_NAV_MODE` (`{value}`), and each action calls
`yui_pref_apply(gobj, event, kw)` and draws the page again:

```js
function ac_set_preference(gobj, event, kw, src)
{
    let ret = yui_pref_apply(gobj, event, kw);
    render(gobj);   // which option is marked is markup
    return ret;
}
```

A language is shown and named in its own words, with its `lang`: a reader
finds their language in the language they read, and an app of ten languages
needs no key per language name. The keys the page needs are `preferences`,
`appearance`, `theme`, `language`, `navigation`, `light theme`, `dark theme`,
`stacked strips`, `back to parent` and `breadcrumb`. `validate-locales` asks
for them in every app that imports the page.

### Site map — `yui_shell_show_route_map`

Every declarative-shell app can render its WHOLE navigation surface —
toolbar + account menu + every declared menu + live dynamic tabs + each
view's contributed sub-routes + the routes declared only in the route table —
as a printable, filterable, clickable tree (a floating `C_YUI_WINDOW`, modal
fallback) that doubles as the app's basic documentation. The current route is
marked "you are here". Wire it from an account-menu entry
(`type:"event"` → `EV_OPEN_SITEMAP`, or a deep-linkable `/sitemap` action
route with `redirect:"back"`) and call
`yui_shell_show_route_map(shell, {t})` from the handler; a second call
toggles it closed. The tree model is `yui_shell_nav_map()` /
`route_map_model.js` (pure, unit-tested). Semantics and the contributor
protocols (`yui_shell_set_sub_routes`, `yui_shell_register_event_handler`)
live in [`ROUTING.md`](ROUTING.md).

**A row says the name its control says** -- one rule names an item
everywhere. A menu entry (a submenu entry, a runtime tab) is labelled as the
nav names it: its `name`, else its `aria_label`, else its id. A toolbar item
and a row of its dropdown as the toolbar names them: `aria_label` first, then
`name`, then the library's own key for an avatar (`user menu`) or a
connection dot (`backend connection`), else the id. All of them are KEYS, and
change language with the map. Two labels are not: the id of another menu (a
menu declares no name, so its group row shows its id as DATA) and a route (a
row that no item names has no label; its route is in its own column, and is
its link's name as data). The root row is the brand's `wordmark`: it names
the APP, where the brand button's `aria_label` says what pressing it does. Up
to `7.26.41` a row was labelled `name || wordmark || id || route`.

### C_YUI_NODE — navigation as a tree of gobjs (prototype)

`C_YUI_SHELL`'s menu tree is **two levels** (a primary item and its
`submenu.items`); a submenu item cannot declare a submenu of its own, so a
section with sub-sections has to flatten everything into one tab strip.

`C_YUI_NODE` is the prototype of the other model: **the gobj tree IS the
navigation tree.** A node is a gobj, the URL is the path of node ids under a
single declared `base_route`, and a parent holds *how it wants its children
seen*:

```json
{
    "gclass": "C_YUI_NODE",
    "kw": {
        "node_id": "cards", "base_route": "/cards",
        "projection": {
            "index":  {"layout": "cards"},
            "chrome": [{"layout": "tabs", "show_on": ">=tablet"},
                       {"layout": "backbar", "show_on": "<tablet"}]
        },
        "content":  {"gclass": "C_MY_LANDING", "kw": {}},
        "children": [
            {"id": "energy", "label": "Energy", "icon": "yi-bolt",
             "projection": {
                 "index":  {"layout": "cards"},
                 "chrome": [{"layout": "tabs", "show_on": ">=tablet"},
                            {"layout": "backbar", "show_on": "<tablet"}]
             },
             "children": [ /* … any depth … */ ]}
        ]
    }
}
```

- **`projection`** is a `C_YUI_NAV` render config (so cards/tabs/vertical/
  icon-bar/backbar and `show_on` all work unchanged) in two modes: `index`
  when the node is the tip of the path — the projection IS the page — and
  `chrome` when a child is showing — the projection is the strip around it.
- **Chrome belongs to the node that declares it — so every branch declares its
  own.** A node's `chrome` strip lists *that* node's children, and its backbar
  goes back to *that* node's route (see *Where the "←" of a backbar goes*
  below for the two exceptions). A branch that
  declares no `chrome` therefore contributes no strip, and the only ← the user
  can reach is the nearest ancestor that did declare one. Declaring the pair
  **only at the root** is the mistake this rule exists to name: the whole
  subtree then shows one "← root" that says the same thing at every depth,
  instead of one ← per level going up exactly one level. Repeat the same
  `chrome` on every branch that can have a tip below it — that is what
  `test-app`'s `/cards` does, and what makes its ← hierarchical.
- **`content` and `children` are not exclusive**: a section with its own page
  and sub-pages is one node.
- **The route table does not grow.** The host declares ONE route; everything
  below arrives as the shell's `subpath` (ROUTING.md §4), and the tree
  contributes its full shape to the site map via `yui_shell_set_sub_routes`.
- **Two ways to show depth.** Stacked chrome — one strip per ancestor —
  reads well at three levels and eats the screen at five. The other way is
  **`projection.path`**: the trail down to the user as ONE line
  (`{"layout": "breadcrumb"}`), drawn from the tree root whichever node
  declares it, each crumb a link to that level. Declared per branch, so a
  deep corner can trade its strips for a breadcrumb (`chrome_depth: 0` +
  `projection.path`) while the rest of the tree keeps its tabs. Note the
  asymmetry that makes it a third mode and not a layout: `index` and `chrome`
  project a node's CHILDREN; `path` projects the way in.
- **`remember_position` — an item points at where you LEFT that child.**
  Without it a nav item points at the canonical route of its child, so a strip
  of children behaves like a row of tabs that forgets: open a topic inside one,
  move to a sibling, come back, and the tab is at its landing — browser Back
  the only way to what was open. With it, the item carries the tail that was
  last active under that child.

  It stays a **real position**, which is the reason it is done here and not by
  the viewer restoring itself: clicking is a navigation like any other, nothing
  redirects and nothing argues with the url. A bare navigation to a child
  records "its home", so choosing the landing sticks too.

  Off by default: a tree whose children are pages wants the item to BE the
  destination. On for a tree whose children are workspaces with a position
  inside them — the agent console's strip of treedbs, each with its open topic.
  Since 6.2.0. **Declarable in a child spec since 7.23.140** (`"remember_position":
  true` next to its `id`): the attr existed, but the spec never passed it on,
  so a node declared in a config could not turn it on. An application turns
  it on for its treedb nodes, so the graph tab returns to `<graph>/<topic>` with its
  focus and the data tab to the topic that was open. Up to 7.32.17 the check
  of the spec dropped it again, so a child spec with it made a node without
  it. Only a root (its `kw`) had it.

- **`default_child`: the child that a route to the node opens.** A node
  with no content of its own shows the index of its children (cards) when
  the route ends at it. With `default_child`, a route that enters the node
  and ends there opens that child instead. A route enters the node when the
  node was not on the path before it.

  ```json
  {"id": "sdk", "label": "sdk", "default_child": "published",
   "projection": {"index": {"layout": "cards"}, "chrome": {"layout": "tabs"}},
   "children": [
       {"id": "published",    "content": {"gclass": "C_MY_PUBLISHED"}},
       {"id": "github",       "content": {"gclass": "C_MY_GITHUB"}},
       {"id": "this-node",    "content": {"gclass": "C_MY_THIS_NODE"}},
       {"id": "source-nodes", "content": {"gclass": "C_MY_SOURCE_NODES"}}
   ]}
  ```

  In a tree at `/versions`, a link to `#/versions/sdk` opens
  `#/versions/sdk/published`. The node changes the url with a replace, so
  Back does not go to an index that the operator never saw. A page that a
  link, a bookmark or a typed address opens on `#/versions/sdk` opens the
  child too. Five rules apply:

  - If the parent has `remember_position`, the position that it remembers
    for the node wins. The operator goes back to the place that they left,
    at any depth. Example: `repos` is a child of `sdk` with children of its
    own, and the operator left `#/versions/sdk/repos/x`. A link to
    `#/versions/sdk` opens `#/versions/sdk/repos/x` again. A remembered
    child that is gone gives way to the `default_child`.
  - A route from inside the node shows its index. Its backbar and its crumb
    in the path go up one level, and they keep that meaning.
  - Back, Forward and a reload (F5) show the index too. They land on an
    entry of the browser history, and an entry that holds the bare route is
    an index that the operator saw. Back and Forward change no entry
    (ROUTING.md §2), and F5 shows the page that was on the screen. The
    shell tells these routes with `from_history: true` in its
    `EV_ROUTE_CHANGED`. Without the Navigation API (`window.navigation`),
    the shell cannot tell a Back from a link, so a Back to the index opens
    the child again.
  - The value is the id of one of the node's `children`. If it names no
    child, the tree refuses the spec with an ERROR. A root takes the option
    in its `kw`. There a bad value is refused with an ERROR, and the root
    shows its index.
  - The redirect goes down the tree only. A chain of default children ends
    at a node without one.

  The node posts `EV_OPEN_CHILD` to itself and navigates in that action, so
  the `machine` trace shows the redirect. The option is off by default:
  without it, the route shows the index, as before.

- **Where the "←" of a backbar goes.** It goes UP one level, to the index of
  the node that draws it. Two things change that (7.42.1+).

  `tail_is_page` is an option of a `link`. It says that what the url holds
  below the link is a page of its own, one level under it:

  ```json
  {"id": "map", "label": "map", "tail_is_page": true,
   "link": {"kind": "records", "gclass": "C_MY_MAP", "kw": {}}}
  ```

  In a tree at `/store`, the "←" of `#/store/map/north` goes to `#/store/map`
  and has the name of the link. Without the option, it goes to `#/store` and
  skips a level. The "←" of `#/store/map` goes to `#/store` in both cases.
  Do not use the option on a viewer that has a "←" of its own (the topics
  view, the treedb graph), because the reader then sees two controls for one
  step. A node without a `link` that declares it is refused with an ERROR.

  `back` is an option of the navigation. Use it for a control that takes the
  reader from a page to another place of the same section:

  ```js
  // on the page of the record "north": open the settings of the store
  yui_shell_navigate(shell, "/store/settings", {
      back: {route: "/store/map/north", text: "North store"}
  });
  ```

  The "←" of the settings then goes to the page of the record, where the
  Back of the browser goes too. `text` is data, and the "←" shows it as it is.
  For a name that is an i18n key, use `label` and not `text`, and publish the
  key in a `<NAME>_I18N_KEYS` list, because `validate-locales` does not read
  it there. With neither of them, the name is `back`. These rules apply:

  - It belongs to the entry of the browser history that the navigation makes.
    Back, Forward and a reload (F5) find it again. The reader who comes to the
    same page by a menu or a link sees the "←" that goes up.
  - It wins over `tail_is_page`.
  - With more than one backbar on the screen, it changes the one nearest to
    the page. The others go up. There is one exception: when a `C_YUI_NODE` tree is
    the page of a section with `submenu.index`, the backbar of the section goes there too.
  - The tabs and the breadcrumb do not change.
  - The navigation must be a push to a page that is not on the screen, and the
    shell must have `use_hash`. If not, or if `back` has no `route`, the shell
    logs an ERROR and navigates without it.

- **A node hears every event of the navs it projects** (they are its pure
  children). Since `7.25.19` it declares all three, in every state -- a ZONE
  projection outlives the path, so a root that is off it still hears its
  rail: `EV_NAV_CLICKED` (a navigation), `EV_NAV_ITEM_CLOSE` (handed to the
  shell, which re-publishes it to the app, as for the shell's own closable
  items) and `EV_DRAWER_CLOSE_REQUESTED` (the node closes its own drawer
  projection: the shell's `yui_shell_close_drawer()` knows only the shell's
  navs). Before, the last two answered *"Event NOT DEFINED in state"*, and so
  did a click on a zone nav of a root in `ST_OFF`.

- **`nav_mode` — the three shapes as one runtime knob.** The two bullets above
  describe what a tree *declares*; `nav_mode` is how a user *chooses* between
  the shapes without the app rewriting anything:

  | mode | what it shows | equivalent declaration |
  |---|---|---|
  | `"stack"` (default) | one strip per ancestor | whatever each branch declares |
  | `"back"` | only the tip's parent, as a `← parent` | `chrome: {"layout":"backbar"}` everywhere + `chrome_depth: 1` |
  | `"path"` | the trail as ONE line | `path: {"layout":"breadcrumb"}` on the root + `chrome_depth: 0` |

  **A root with no `nav_mode` of its own follows the reader's choice for the
  whole app** (7.32.11+): `yui_shell_nav_mode(shell)`, the Navigation row of
  the Preferences page, kept in this browser. When the reader changes it,
  `yui_shell_set_nav_mode(shell, mode)` publishes `EV_NAV_MODE_CHANGED`, and
  every root that follows it draws its path again. A root that declares
  `"nav_mode"`, or is given one with `yui_node_set_nav_mode(root, "path")`,
  keeps it. `yui_node_set_nav_mode(root, "")` makes it follow again.

  It belongs to the **root** (`yui_node_set_nav_mode(root, "path")`, or
  `"nav_mode"` in its declaration) and the whole tree reads it from there —
  ancestors stacking strips while a descendant drew a breadcrumb would be
  saying the same thing twice in two languages. Set on a middle node it is
  refused, loudly, rather than accepted and ignored.

  A mode **filters the renders as they are asked for; it never rewrites what
  the app declared.** That is what makes `"stack"` an exact restore: a branch
  that declared `vertical` chrome comes back as `vertical`, not as the tabs a
  canonical "stacked" shape would have imposed. The `index` projection is
  never touched by a mode — how a node shows its own children when it IS the
  page is not a statement about depth. Modes are per tree, so an app can run
  `/admin` as a breadcrumb and `/alarms` as a backbar; `test-app`'s node lab
  cycles all three on the live tree.
- **`chrome_depth`** caps the stacked chrome: with every ancestor painting its
  own strip, depth N shows N-1 of them. A node declares how many its corner of
  the tree deserves (`0` = none, omit = all), the **deepest declaration on the
  path wins, and an intermediate node whose only job is to hold that number is
  a legitimate node.
- **Declarative and dynamic are the same code.** The declared `children` attr
  is fed to the same `EV_ADD_NODE` the runtime API uses:

  ```js
  yui_node_add(node, spec, index)      yui_node_remove(node, node_id)
  yui_node_set_projection(node, proj)  yui_node_set_content(node, content)
  yui_node_set_chrome_depth(node, n)   yui_node_tree_version(node)
  yui_node_set_nav_mode(root, mode)    yui_node_nav_mode(node)
  yui_node_find(node, "energy/north")  yui_node_route(node)
  ```

  A node added at runtime is deep-linkable like one declared at boot. Removing
  the branch the user is standing on moves them to the nearest living ancestor
  (`replace`, logged) — with a live tree the ground can disappear under a
  bookmark.

Every move goes through the URL: a projection click publishes
`EV_NAV_CLICKED`, the node turns it into a push navigation, and the shell's
`EV_ROUTE_CHANGED` walks back down the tree as `EV_ACTIVATE`. Back, Forward,
F5 and deep links are therefore correct by construction.

**The root can be a node too** — `config.shell.tree`. Declared there, the
shell stops owning the menu and keeps only the **space** (zones, layers,
stages, toolbar, overlays, theme, breakpoints): the root node's children are
the app's primary options, and it projects them into zones instead of into its
own body.

```json
"shell": {
    "zones": {"top": {"host": "toolbar"}, "left": {"show_on": ">=desktop"},
              "bottom": {"show_on": "<desktop"}, "center": {"host": "stage.main"}},
    "stages": {"main": {"zone": "center", "default_route": "/"}},
    "tree": {
        "base_route": "/", "stage": "main",
        "projection": {
            "index":  [{"zone": "left", "layout": "vertical"},
                       {"zone": "bottom", "layout": "icon-bar"}],
            "chrome": [{"zone": "left", "layout": "vertical"},
                       {"zone": "bottom", "layout": "icon-bar"}]
        },
        "children": [ /* the primary options, and everything under them */ ]
    }
}
```

Note what is NOT there: no zone declares `host: "menu.<id>"`, and there is no
`menu` block at all. A render config with a `zone` mounts through
`yui_shell_zone()` and **persists** — the rail is standing chrome, so it is
built once and told where the user is, not rebuilt per navigation.
`menu.primary.render` always was a per-zone projection; this just gives it an
owner that can hold it.

`shell.tree` synthesizes exactly ONE route entry, flagged `owns_subtree`, which
is the only case where root `/` may match as an ancestor (`route_resolver.js`).
The unknown-route diagnostic is not lost by that: it moves to the node that
actually knows the names of its children. Runnable reference:
`test-app/tree.html` (`_qa_root.mjs`), served beside `index.html` so the two
navigation models can be compared in one browser.

**Where the tree ends.** One gobj per structural node is right; one gobj per
meter reading is not. A node marks the boundary with `link` — a pointer into a
data space (a timeranger: millions of raw records, series/time, key/value) plus
the viewer suited to that shape:

```json
{"id": "m1", "label": "Meter 1",
 "link": {"kind": "tranger", "gclass": "C_MY_TRANGER_VIEW",
          "kw": {"topic": "meters^north^m1"}}}
```

A link node is always the **tip of the structure**: the url keeps going, but
its tail is handed to the viewer as `EV_ROUTE_CHANGED {base, subpath}` — the
same contract the shell gives a view (ROUTING.md §5), so a viewer cannot tell
whether the shell mounted it at a declared route or a node did, deep in a tree.
`base` is the node's canonical route, which is what the viewer builds its own
deep links from. An empty subpath means the viewer's home, which is what makes
Back out of a deep data position land on it. Below a link there are no nodes:
`link` + `children` (or `link` + `content`) is a config error, because a silent
winner in "who owns the subpath" would be the worst outcome.

**A child already on screen stays in the document** (7.27.20+). Every change of
url below a node re-activates it, and the node used to hang its active child
again each time -- out of the document and back in, which a browser answers by
dropping the scroll of every element inside it. A topic table under a treedb
view came back at the top of a page whose rows were drawn for the bottom, and
showed nothing. Now only the node's chrome (navs, path) is rebuilt when the
active child is the one already hanging in its body.

**A content shown again is told so** (7.27.21+). A node keeps the content it
built, as the shell keeps a `keep_alive` view, so a content that reads its data
only when it is created declares `EV_VIEW_SHOWN` and reads it again there: the
node sends it, with kw `{route}`, when it comes back to that content. That also
covers the whole tree shown again by the shell, because every node on the path
comes back with the shell's route change, so the node itself does not declare
`EV_VIEW_SHOWN` and the shell does not tell the tree a second time (7.27.30+).
Once per showing (SHELL.md §4). A content that leaves the screen gets
`EV_VIEW_HIDDEN` in the same way, if it declares it (7.45.0+).

**The tree is a contract, not runtime state.** Once published, a node's path
is a url a client may have bookmarked, scripted, or been sold as another door
into the system. So there is deliberately **no reparent/move API**: the shape
is versioned (`tree_version` on the root, `yui_node_tree_version()`), and a
rename migrates through `aliases` — the former id keeps resolving and the URL
is rewritten (replace) to the canonical spelling, the same shape as an HTTP
301. Anything a version bump cannot cover is a new tree, declared as such.

Runnable reference: the **Cards** chapter of `test-app` (four levels plus a
panel that mutates the live tree), driven by `test-app/_qa_nodetree.mjs` and
`test-app/_qa_extra.mjs`.

### C_YUI_SERVICE_VIEW — mounting a view that talks to a backend

A view asks the backend for data with `gobj_command(remote, …, src = itself)`,
and `C_IEVENT_CLI` routes the answer back with
`gobj_find_service(gobj_name(src))` — **which only finds registered services**.
Neither host creates one, so a backend-talking view mounted directly at a route
never receives a single answer: it sits empty while the ievent logs *"service
not found"* once per answer. And a route's `target.kw` is static JSON, so it
cannot carry the live transport pointer either.

Two shapes, because the callers are not alike:

```js
/*  A route with NO extras: declare the host, name the view it hosts.  */
{ gclass: "C_YUI_SERVICE_VIEW", kw: {
    view_gclass:  "C_MY_VIEW",
    service_name: "#my-view",          // UNIQUE per mount — see below
    view_kw:      { title: "…" }
}}

/*  A wrapper that keeps its own extras (url segments into the hosted view,
 *  rebinding it when a connection drops): drop only the boilerplate.       */
let view = yui_mount_service_view(gobj, {
    gclass:    "C_YUI_TREEDB_TOPICS",
    name:      service_name(gobj),
    kw:        {...},
    transport: remote            // already resolved (e.g. per connection);
});                              // omit it for "__remote_service__"
```

The hosted gclass must declare the attr the transport is injected under
(`gobj_remote_yuno` by default), build its `$container` in `mt_create`, and flag
`EVF_PUBLIC_EVENT` on whatever arrives from the backend — the ievent drops
events that are not public.

**A public event can come by another transport.** `C_IEVENT_CLI` delivers a
frame with a `dst_service` to the service of that name that has the event
public, and the peer writes that name. A control center hands the browser the
answer of a node addressed to the name that the node wrote. An app with two
backends has two transports, and each one reaches the views of both. So the
treedb views (`C_YUI_TREEDB_TOPICS`, `C_YUI_TREEDB_GRAPH`,
`C_YUI_SCHEMA_EDITOR`) take `EV_MT_COMMAND_ANSWER` and the `EV_TREEDB_NODE_*`
events only when their `src` is the view's `gobj_remote_yuno`. They drop any
other with a WARNING, one a minute per view, with the count of the drops:

```
C_YUI_TREEDB_TOPICS^treedb_view_a: EV_MT_COMMAND_ANSWER from 'C_IEVENT_CLI^backend_b',
which is not the transport of this view: dropped (1 since the last warning)
```

A `C_IEVENT_CLI` is the `src` of every frame that it delivers. A routing
adapter must hand the view its answers and its node events as itself:

```js
/*  In the adapter, the gobj_remote_yuno of the view  */
gobj_send_event(view, "EV_MT_COMMAND_ANSWER", kw, gobj);    // src: the adapter
gobj_publish_event(gobj, "EV_TREEDB_NODE_UPDATED", kw);     // src: the adapter
```

Up to 7.32.17 the views took these events from any gobj. One backend then
painted its schema or its records in the view of another.

**The service name must be unique per mount**, and a duplicate is dangerous
precisely because it is not fatal: gobj-js logs *"service ALREADY REGISTERED.
Will be UPDATED"* and **rebinds the name**, so two mounts of one route would
cross their answers. Derive it from the route (or from whatever else makes the
mount unique — a connection id, a workspace), never from the gclass alone.

> **Why the hosts do not just create services.** It would make every routed view
> an inter-yuno endpoint by default, against the framework's rule that only
> named services are; most views never talk to a backend; and the collision
> above would become the default failure mode. Opt-in per route instead.
>
> **Known asymmetry, deliberately left alone:** `C_YUI_SHELL` mounts a view with
> `gobj_create()` (a plain child) and `C_YUI_NODE` with
> `gobj_create_pure_child()`. The flag decides whether a gclass that consults
> `gobj_is_pure_child()` sends its output event straight to the parent or
> publishes it. Today nothing consults it *on a view* (only `c_ievent_cli` and
> `c_timer` do, and always about themselves), so the difference has no observed
> consequence — but the same view gclass does get a different flag depending on
> who mounted it. Align it the day it bites, with the case that bit.

### C_YUI_JSON — lazy JSON tree viewer

Indentation follows the house rule: four characters per level, plus a **guide
line per ancestor**. The rows are siblings with growing padding rather than
nested boxes, so the guides are painted as a repeating gradient bounded to
each row's own indentation (`background-size` set per row) — which is why the
hover state must set `background-color`, never the `background` shorthand, or
the guides vanish under the cursor.

A container-agnostic viewer (like `C_YUI_PAGER`): it owns only a toolbar +
scrollable tree body and exposes a `$container` the parent mounts wherever it
wants (a `C_YUI_WINDOW` body, a `yui_shell_show_modal` card, or inline). It is
built to show **arbitrarily large** JSON, so it never assumes the whole
document fits in memory or the DOM.

**Server-driven lazy expansion.** The C kernel's `kw_collapse()` (`kwid.c`,
used by the `print-tranger` command) truncates over-limit dicts/arrays into a
sentinel — `{ "__collapsed__": { "path": …, "size": N } }` (dict) or
`[ { "__collapsed__": … } ]` (array). `C_YUI_JSON` renders each sentinel as an
expandable stub and, when the user opens it, **does not fetch anything itself**:
it publishes `EV_EXPAND_PATH {path, size}` to its subscriber. The subscriber is
the only party that knows the backend (it re-issues `print-tranger path=<path>`
with limits, or any equivalent), and hands the subtree back via
`EV_SUBTREE_LOADED {path, json}`. Only expanded containers are materialised in
the DOM, so the tree stays bounded regardless of document size. With no
sentinels present it degrades to a plain client-side collapsible tree.

**Three views, one document.** The toolbar switch (and the `view_mode` attr,
`"tree"` | `"text"` | `"graph"`) picks which. They answer three different
questions:

The switch reads `text · tree · graph`, flattest reading first — which is not
the order of arrival.

**Which view it opens on** is decided in three steps: what the HOST asked for
(the `view_mode` attr), then what the READER chose last time, then the tree.
That is why the attr's default is the **empty string** and not `"tree"`: as a
default and as a host's explicit choice `"tree"` was the same string, so
nothing could tell *"show me the tree"* from *"I have no opinion"*, and a
memory that cannot see the difference has to lose to both. Pass `view_mode`
only to PIN a view.

The reader's choice is kept in `localStorage` under one key for the whole
library — which of the three views somebody reads JSON in is a habit of the
person, not a property of the document — and only a view they picked is
remembered: a mode the host pinned, or the tree we fell back to, would
otherwise be written back as if somebody had chosen it.

| view | question | notes |
|---|---|---|
| `text` | *what does this document say, verbatim* | `JSON.stringify(…, 4)`, four characters per level |
| `tree` | *where is this value, and what is around it* | the lazy view; the only one that can drill; the default |
| `graph` | *what shape is this* | a hosted `C_YUI_JSON_GRAPH` child (AntV/G6) |

**What the graph draws is the document, not a rearrangement of it.** Every key
is a ROW of its card, containers included — `cols` is one key of a topic dict
exactly like `pkey` is, and a drawing that leaves it out does not say what the
document says. What a container row does NOT get is its contents repeated
underneath it: the row says `[14]` and the fourteen cards say the rest, which
is the part that has to scale.

A container with **no scalars of its own** gets no card at all: it is not a
thing, it is a LIST of things, described by the row that names it plus the
edges to what it holds, and its children hang from its parent. The root always
keeps a card.

Each container key opens a **G6 port** on the line of its own row, and its edge
leaves from there; the edge carries an arrowhead and arrives at an `in` port
centred above the target card's title. Ports on an html node need care: the
HTML is a DOM layer over the canvas, so a port fully inside the box is painted
under the card — they sit ON the border.

**A click on an edge lights it** (`7.31.5`), as in the schema and treedb
graphs: the line in amber, its two cards ringed with it, and the row of the
parent's key the line leaves from washed. A second click on it, or a click on
the canvas, puts it out. A fold that takes its child card away puts it out
too, and so does a new document. The edge gets the G6 state `lit`. The cards are html, and G6
paints no state on html, so the two cards get new html (`updateNodeData`), and
nothing else is drawn again. The schema graph and the treedb graph do the same.
Up to `7.31.7` each click built the whole drawing again and ran the layout. A
rebuild (a fold, a find, a theme change) lights the edge again: the edge is
kept by the path of its child card, because a rebuild keeps the paths and
changes the ids. An edge takes a click 7px either side of its line. The zoom goes
down to 2% (`10%` before, where a document of a few hundred cards did not fit),
and a **minimap** (bottom left, the library's `yui_graph_minimap.js`) appears
from `minimap_min_nodes` cards on (default `10`).

Cards are `JSON_CARD` and carry `data-json-path` (`GOBJ_CARD` /
`data-gobj-name` in the gobj tree, `TREEDB_CARD` in the treedb graph): a gclass
that builds DOM owes the Inspector a readable tree, and the anchor's mark needs
something to find its card by after a rebuild — the node id does not survive
one, the path does.

Since `7.23.2` the schema and cell-JSON popups of `C_YUI_TREEDB_TOPIC_WITH_FORM`
present that viewer as a floating `C_YUI_WINDOW` on a laptop — movable,
resizable, maximisable, position remembered — and keep the modal sheet on a
phone. A JSON document is read *while* looking at the table it came from, which
a modal cannot allow; a phone has no room to arrange anything, so the sheet
stays. Note the close contract: `C_YUI_WINDOW.close_window()` calls `on_close`
and THEN destroys itself, so a host must drop its reference rather than destroy
the window too.

Its camera comes from **`yui_graph_camera.js`** (`7.23.4`), the one place every
DOM-toolbar graph asks for one — this gclass and the gobj tree both, so a
cloned toolbar cannot drift apart again. The vocabulary is the treedb graph's
(`c_g6_nodes_tree.js`, which draws its toolbar as a G6 plugin over an SVG
sprite and so cannot share the code, only the decisions): zoom in / zoom out, a
live **zoom readout**, `yi-fit` for fit — the same corner brackets the sprite
draws for `g6-icon-fit` — and the WRITTEN `1:1` for actual size, which is
written in every editor that offers it and never drawn. Fold is the
double-chevron pair (`yi-angles-down` / `yi-angles-up`, `7.23.147`), the same
as the lazy tree viewer's toolbar: not the single chevron of a node's handle,
which opens ONE node. The readout hangs off G6's
`aftertransform`, the one hook that also covers the wheel.

Both graph toolbars are arranged the same way (`7.23.7`): the **global**
expand/collapse leftmost, ahead of the find box; camera and refresh in the
centre; the layout picker on the right. The **per-node** fold is a different
control and lives elsewhere — on the right of each card's own header, last,
where the gobj tree puts its `+N` / `−`.

The graph carries **its own** toolbar, a **layout picker**
(`EV_CHANGE_LAYOUT {layout}`: `vertical tree`, `dagre top-down`,
`dagre left-right` — the layout and the edge type move together), and since
`7.22.0` the same two facilities the tree has: a **find box** (rate-limited, `EV_FIND_NODES`)
that highlights matching rows and outlines the cards they are in and says how
many matched, and **expand-all / collapse-all** (`EV_EXPAND_ALL` /
`EV_COLLAPSE_ALL`) that fold every card but the root, marking each cut with
`▸ N` so the shape stays legible and you can see where the rest went. Since
`7.23.0` each card that HAS a branch also carries its own handle in its header
(`EV_TOGGLE_FOLD {path}`); a leaf gets a spacer of the same width instead,
because a handle that does nothing is worse than none and the labels should
stay on one axis.

That handle is the **same filled chip the gobj tree draws** (`+N` folded, `−`
open — see `render_toggle_html` in `c_yui_gobj_tree_js.js`), and it is a chip
for a reason: `7.23.0` shipped it as a bare `▾` and on a phone it was
invisible. At the zoom that fits a document on screen a glyph is a couple of
pixels of ink; a filled chip is still a visible blob and reads as something you
press. `+N` also carries the count of what is hidden.

The handle is delegated from the canvas mount in the **capture** phase, over
`pointerdown`/`pointerup`/`mousedown`/`click`: the card is an `innerHTML`
string so nothing can be bound to it directly, G6 binds on the node element
below, and G6 builds its click from the POINTER sequence — swallowing `click`
alone leaves the fold working and the card also reporting an item click. A find
does not move the camera — a viewport that jumps on every keystroke is
unusable — which is why the count is there.

Note **where the highlight lives**: baked into the card's own markup, never set
as a G6 node state. The key shape of an `html` node is a DOM element and G6
paints no state style on it, so setting `active` selects correctly and shows
nothing.

- **Neither text nor graph is lazy.** Both show what the client currently
  holds, `__collapsed__` sentinels included, because that is honestly what it
  has. Drill in the tree and they grow with it.
- **The tree-only controls** (search, expand-loaded, collapse-all) hide with
  the tree; copy stays. A control that can answer nothing is worse than an
  absent one. The graph brings its own zoom/centre toolbar.
- **The graph child is built on first entry** into graph mode, never in
  `build_ui`: G6 sizes itself from its container, so a graph created behind
  `is-hidden` comes up 0×0. `register_c_yui_json()` auto-registers
  `C_YUI_JSON_GRAPH` (and that register is idempotent, so an app may also
  register it itself, in either order).

Two layout facts the browser taught this component, both worth keeping:

- In the text view long lines scroll sideways **inside** the viewer
  (`white-space: pre` on a `max-content`-wide `<pre>`), never on the page body:
  in a raw dump the indentation *is* the structure, and a wrapped line restarts
  at column 0 and lies about the depth of everything under it. The `<pre>` must
  be `max-content` wide or the container reports no overflow and the tail of
  every long line is unreachable.
- The graph body carries a **definite `height`** (`24rem`, with
  `flex: 1 1 auto` so a constrained host still wins). Not `min-height`: a
  percentage height does not resolve against a box sized by a minimum, and the
  tree and the text push their own height while a canvas pushes none — so in an
  unconstrained host the graph came up as a 2px hairline.

**Contract:**

- Attributes: `subscriber`, `title` (i18n key, optional — hidden on mobile,
  where the toolbar cannot hold it as well as the buttons), `json_data`
  (initial JSON, optional — given, the viewer starts in `ST_READY`), `view_mode` (`"tree"` default | `"text"` |
  `"graph"`), `$container` (mounted by the parent).
- Input events: `EV_SET_JSON {json}` (replace the whole document; `ST_EMPTY` →
  `ST_READY`), `EV_SUBTREE_LOADED {path, json}` (splice a fetched subtree),
  `EV_SUBTREE_ERROR {path, error | i18n, by_design}`, `EV_SET_VIEW_MODE {mode}` (`"tree"` /
  `"text"` / `"graph"`; **no mode advances** to the next view, which is what
  the two-view toggle did when the list was two long), plus `EV_REFRESH` /
  `EV_SHOW` / `EV_HIDE` / `EV_LANGUAGE_CHANGED`.
- Output event: `EV_EXPAND_PATH {path, size}` (`EVF_OUTPUT_EVENT`) — the parent
  must declare it in its own FSM (CHILD subscription model), and ANSWER it: the
  stub shows "loading" until `EV_SUBTREE_LOADED` or `EV_SUBTREE_ERROR` arrives.
  **Every** way the drill can fail is an answer: a request asked out of
  session, or refused by the transport on its way out, never reaches the
  backend, so no answer will ever come back for it -- the host answers it
  itself (`C_YUI_TREEDB_TOPICS` / `C_YUI_TREEDB_GRAPH` since `7.25.21`: `i18n:
  "no session"`, or the transport's refusal as `error`). So is a drill
  already SENT when the session drops: a transport answers nothing in flight
  on a close, so the host keeps the paths it asked and, on the disconnect
  edge (`EV_TRANSPORT_STATE` or the shell's `EV_CONNECTION_STATE`, both
  `{connected: false}`), answers each one `i18n: "the connection dropped"`
  (since `7.25.22`); a failure that lands after that answer is dropped with
  a warning, not shown twice. While a path is pending the viewer ignores
  every click on it, so a drill left unanswered is a dead stub for the life
  of the viewer.
  A host that cannot read a subtree says so with the error, as
  `C_YUI_TREEDB_TOPIC_WITH_FORM` does for its schema, cell and table viewers
  since `7.25.19` (before, it declared nothing: *"Event NOT DEFINED"*):
  ```js
  gobj_send_event(src, "EV_SUBTREE_ERROR", {
      path:      kw.path,
      i18n:      "this part cannot be loaded here",  // a KEY: t(key) + data-i18n
      by_design: true     // not a failure: logged as a warning
  }, gobj);
  ```
  `error` is text, drawn as it came (a backend's comment); `i18n` is a key,
  so the stub changes language with the app -- a text translated by the host
  stays in the language it was sent in. The name `i18n` is the one a
  `validate-locales` scan looks for, so the key stays visible to it. `by_design`
  says the host CANNOT, which is not a failure: the viewer logs it as a
  WARNING, and anything else as an ERROR. Before `7.25.20` the form sent
  `t(...)`, and every click on a stub logged an ERROR, which broke a
  clean-console check and reached the backend through the remote log.

  `EV_EXPAND_PATH` is the ONLY output event, on purpose: this viewer is a child of its host and subscribes it to
  everything it publishes, so every output event is a mandatory declaration in
  every host's FSM. The graph child's `EV_JSON_ITEM_CLICKED` stops here
  (`7.21.0` forwarded it and broke exactly that way); a host that wants node
  clicks mounts `C_YUI_JSON_GRAPH` itself.
- Internal (DOM → FSM): `EV_TOGGLE_NODE`, `EV_EXPAND_COLLAPSED`, `EV_SEARCH`,
  `EV_EXPAND_ALL`, `EV_COLLAPSE_ALL`, `EV_EXPAND_LEVEL`, `EV_COLLAPSE_LEVEL`,
  `EV_COPY_ALL`. Every kw carries only a `path` string — never a DOM node or
  gobj.
- The tree folds by level too (7.32.10+). Beside "expand loaded" and
  "collapse all", a stepper of two buttons works on one level of the whole
  tree, with the tree-box icons of the icon rule (`yi-square-minus`,
  `yi-square-plus`). A level is the depth of a row: 0 for an entry of the
  root.
  - `EV_EXPAND_LEVEL` (`+`) opens every loaded container of the shallowest
    level that still has one closed. From a closed document, one press shows
    the fields of each entry, with their own containers closed.
  - `EV_COLLAPSE_LEVEL` (`-`) closes every container at the deepest level
    open in sight, and every container under it.
  - A `__collapsed__` sentinel is not opened by `+`: it opens through the
    backend, as with "expand loaded".

  The keys are `expand one level` and `collapse one level`, the same as the
  stepper of the treedb graph. An app that mounts the viewer defines them in
  every locale. The stepper hides with the tree, like the search box.
- i18n keys the switch needs: `tree view`, `text view`, `graph view`,
  `text truncated; collapse some branches`. All spelled out inside `t()` in
  `view_label()` — never `t(VIEWS[i].key)`, which no `validate-locales` can
  see (that shipped once, in `7.20.0`).
- Paths use the kernel delimiter (backtick) and index arrays numerically, so a
  path emitted by the viewer round-trips through `kw_find_path` on the backend.

**Backend note.** The Raw JSON feed is `print-tranger`, which serves the tranger
with both dict- and array-drill (via `kw_collapse()`): `c_tranger.c` for a
`C_TRANGER` service, and `C_NODE` (it holds `priv->tranger`) for a **treedb**.
A document that arrives with no `__collapsed__` sentinels is simply rendered
client-side (no lazy drill).

**The reading of a time field.** Beside a number under a time key (`t`, `tm`,
`__t__`, `from_t`, `fr_t`, … — `TIME_FIELDS` in `json_view_helpers.js`, seconds
or milliseconds) the tree writes the moment in the app's language with a clock
of 24 hours (`JSON_TIME`):

```text
"t": 1785312000  29 jul 2026, 10:00:00          (es, Europe/Madrid)
"t": 1785312000  Jul 29, 2026, 10:00:00         (en)
```

The viewer subscribes ITSELF to the shell's `EV_LANGUAGE_CHANGED` and draws the
tree again (7.26.52). Up to 7.26.51 the reading was `toLocaleString()` -- the
browser's language, and 12 hours in English -- and the language action never
ran: no host forwarded the event. A language change draws only the tree: the
text view carries its keys, and the graph is not loaded again (it would lose the
reader's camera).

Logical DOM classes: `JSON_VIEWER`, `JSON_TOOLBAR`, `JSON_SEARCH`, `JSON_TREE`,
`JSON_ROW`, `JSON_KEY`, `JSON_VALUE`, `JSON_SUMMARY`, `JSON_COLLAPSED`,
`JSON_TIME`. The gclass imports its own `c_yui_json.css`.

### What a node in the graph is CALLED

`C_G6_NODES_TREE` (the record graph inside `C_YUI_TREEDB_GRAPH`) labels a card
by what NAMES the record, which is not always what KEYS it. A topic whose id
column is flagged `rowid`, `uuid` or `qualified` keys its records by something
that is not the plain name — a counter, a random string, or the name with
every ancestor in front of it — and the name lives in the secondary key the
topic declares (`pkey2s`). `treedb_system_schema` is the case that forced it:
its `topics` and `cols` records are named in `value`, so the graph drew cards
reading `181`, `225`, `193` while they were keyed by rowid, and would read the
whole path now that they are qualified.

The rule is in **`treedb_node_label.js`** (pure, unit-tested): read the pkey
column's flags from the desc; if the key is not the plain name, take the first
`pkey2s` field the record actually carries; otherwise keep the id. **The pkey is never
lost** — it is the card's tooltip, on the chip and on the entity card alike.

It needs the descriptor to carry `pkey2s`, which `tranger2_topic_desc()` only
clones from **SDK > 7.13.0**. Against an older node the desc has no `pkey2s`, the
label falls back to the id, and nothing else changes.

### A topic is shown by its own name, never translated

The treedb views name each topic as the schema has it: its tab, its card, the
title of its info panel, the buttons of the dialog that asks which linked
topic to open, and the parent-filter chip. The name is an identifier, the one
the relations of a card (`↑ parents places`), the graph, the commands and the
backend use, so a translation of it in one place and the raw name in the next
reads as two different topics. Up to 7.31.5 those five places passed the name
through `t()`, and an app whose locale had a key `places: "sitios"` showed a
tab `sitios` beside a topic actually called `sites`. A locale key that matches
a topic name is now unused by the library (the validator does not complain
about it); the app may keep it for its own screens.

### Which backend a view browses: `source_url`

`C_YUI_TREEDB_TOPICS` takes an optional **`source_url`** string and prints it in
its toolbar, between the left buttons and the *raw json* one. A host passes the
url of the connection the view reads through (`wss://host:port`), and an empty
value renders nothing.

The tab that hosts the view is labelled with the **treedb** name, and a treedb
name is not unique across backends: two tabs reading `treedb_yuneta_agent` are
two different machines, and a wrong assumption there is a write on the wrong
node. The url is what tells them apart, and it does not fit in a tab label —
a tab wide enough for `wss://console.example.com:1996` is a tab bar with
room for one tab. So the view carries it, where there is a whole row for it.

The buttons of that toolbar never shrink. When the row runs out of room, the
url is what gives way, cut with an ellipsis, and the whole value stays in the
`title` and the `aria-label`.

### Reading a topic a page at a time

> ⚠️ **`with_remote_paging` is OFF in every consumer, and must stay off until
> linking works with a partial topic.** A record's link picker is built from
> the rows the PARENT topic's table holds — `build_fkey_options()` asks it
> with `get_topic_data`, which answers `tabulator.getData()` — and with paging
> that is one page. So the picker offers 200 of the 5891 possible parents (the
> right one is usually not among them), and a record whose parent is not on
> the loaded page opens with an fkey the form cannot match, which saving then
> drops. A treedb is a **memory database** — the backend holds the topic in
> RAM either way — so paging buys little and costs the links. The machinery
> below stays, working and tested, for the day linking learns to ask the
> BACKEND for a parent instead of the sibling table.
>
> **Local pagination is not affected and stays on.** `getData()` answers the
> WHOLE dataset whatever page is on screen, so paginating the DISPLAY is safe;
> only paginating the FETCH is not. `page_size` sets the display page for both
> paths.

**A topic table opens sorted by `id`** (since `7.23.143`): the pkey, ascending
and natural, so `d2` comes before `d10`. Normalized records are read by their
key. Not when the app passes its own `initialSort`, and not with
`with_remote_paging`, where a sort in the browser reorders only one page. Up to
`7.33.3` the order was not natural: the id was sorted as text, and `d10` came
before `d2`. A pkey flagged `rowid` sorts as a number, and one flagged
`version` as a version.

**A column flagged `version` sorts part by part** (since `7.34.0`), with
`version_cmp` of gobj-js `7.34.1`: `7.32.4-1` comes before `7.32.11-1`. It is
text everywhere else: a header filter, an editor in the cell when it is
`writable`, a text box in the form. Declare it in the treedb schema on a
`string` column, on a node of SDK `7.34.20` or later (an older SDK refuses the
flag):

```c
'version': {
    'header': 'Version',
    'type': 'string',
    'flag': ['persistent', 'version']
}
```

`C_YUI_TREEDB_TOPICS` takes **`with_remote_paging`** (off by default) and
forwards it to every topic table: the table pulls the page it is showing
instead of the host pushing the whole topic down. It needs the SDK's `nodes`
with `from` / `limit` (see `YUNO_TREEDB.md` §5.3).

**The page size is generous on purpose** (`page_size`, 200 when paging). A
treedb small enough for one page behaves exactly as it did: every filter
sees every row. Only a topic that does NOT fit pays for paging,
and for that one loading it whole was never an option.

**Safe against a backend that cannot page:** it answers the whole list, which
`nodes_answer()` reads as one page. That is the truth, and it is why the table
can ask without knowing what it is talking to.

`filterMode: "local"` says the plain truth: the header filters and the search
box work on the page that is loaded. Same as the tranger browser's Rows card,
and for the same reason — the alternative is pushing every filter to the
backend and changing what "search" means.

Who does what: the transport belongs to the HOST, so the table asks with
`EV_REQUEST_PAGE` and the answer comes back as `EV_PAGE_LOADED`, correlated by
an id echoed in `__md_command__`. **Read that id flat off the command stack**
(`kw_command.req_id`): `C_IEVENT_CLI` EXTRACTS `__md_command__` and pushes it
AS the stack's `kw`, so one level deeper is a level too far — and the symptom
is every request timing out with its answer sitting right there.

The promise Tabulator wants is parked in the table (`ajaxRequestFunc` must
RETURN a promise — it is a data source, not an event), with a watchdog,
because the link can stay up and an answer still never land. A refresh
re-pulls the page the reader is on rather than throwing them back to the
first.

### What a delete takes with it

A treedb delete is not one thing, and these views delete with **`force`**.
`force` on a node does not only remove it: its children are **UNLINKED** —
they survive, loose — and it is cleaned off its parents. So "delete this row"
can mean "detach eleven records from their only parent", and the question that
used to be asked, `are you sure`, said none of it.

The confirmation names what is going (the record's key, or how many) and adds
a line per thing at stake, **each only when there is something at stake** — a
loose record must not be dressed up as a dangerous one:

- *N children will be UNLINKED, not deleted*
- *It will be detached from M parents*

The question is the red one (`yui_shell_confirm_danger`, since 7.32.15):
`[cancel] [delete]`, the delete button red, and the focus on cancel, so Enter
deletes nothing. Only the red button publishes `EV_DELETE_RECORD`. Up to 7.32.14
it asked with yes / no / cancel, and its blue "yes" had the focus.

Counted off the record the table already has (`list_dict` fills the hook and
fkey columns), so asking costs no round trip. The counting is
`delete_impact.js`, pure and tested, because the shapes are the fiddly part: a
hook or fkey value arrives as a list of refs, a dict keyed by id, or a single
ref string. A column that is BOTH hook and fkey still counts on both sides,
for stores written before the SDK began refusing that pair at schema parse.

In the graph the node-delete popover carries the same two lines, and the
**unlink** popover carries the reassurance that is its whole point: *neither
record is deleted*. Next to a delete button painted the same red, that is not
obvious.

Three things this cost, worth knowing before composing any message from keys:

- `yui_shell_confirm_*` renders its message **as an i18n key**, so a composed
  sentence can never be one. Pass DOM instead — the helper takes it. For one
  key with a number or a name in it, `message_params` is enough (since
  `7.42.3`).
- `createElement2` **trims text nodes**, so a `["span", {}, " "]` separator
  vanishes and the question reads "BorrarDeveloper". Space with CSS.
- a **counted** word carries its count beside its key, `data-i18n-count`:
  `yui_shell_show_modal` calls `refresh_language()` on the dialog's content,
  which re-translates from the key — and with the key alone it puts the plural
  back over the singular. (Up to `7.44.0` a counted word carried no key, and only
  a new render changed its language.)

### Editing a topic table in place

A writable scalar is editable in the table, in edition mode
(`with_inline_edit`, default on). Changing one field used to mean opening the
record form, changing it, saving and closing.

**Which cells, and why not the rest.** The schema decides first: only a column
flagged `writable`, and never the pkey — renaming what a record is KEYED by is
not a field edit. Then the type: a hook holds children and an fkey IS a link,
so both are edited by linking; a dict or a list is a document the form has an
editor for; a date cell shows a formatted string over an epoch, so typing into
it would write the string. Those stay with the form, one click away on the
same row. `boolean` gets a tick, `enum` the list of its own values, numbers a
number editor.

**The write is a partial update with no `autolink`, and that is the whole
safety of it.** `treedb_update_node()` merges (`json_object_update`), so the
fields it does not carry are left alone; `autolink` is the option that wipes a
node's links and rebuilds them from the fkeys the record carries, and on a
partial record it reads that as "no parents", detaches the node and answers
**success**. So a cell edit travels as its own event, `EV_UPDATE_FIELD`, and
not as `EV_UPDATE_RECORD` — that one does send autolink, and may, because the
form hands it the whole record with its fkeys in it. See
`schema_write_options.js` for the rule and why each word of it is there.

`editable` is a **function** on the column, not a flag: edition mode is
toggled on a table that is already built, so the answer has to be asked for at
the moment of the click.

A refused write puts the topic back to what the treedb has. Leaving the typed
value on screen is tolerable for a form, which stays open on the values it
failed with; a cell edited in place would just look saved.

**The form stays open until the backend answers** (7.23.193). With
`form_waits_for_answer` set — `C_YUI_TREEDB_TOPICS` sets it — a Save leaves the
form open and busy, and `EV_CREATE_RECORD` / `EV_UPDATE_RECORD` carry a
`form_write` serial. The host echoes it back in `EV_WRITE_DONE` (the form
closes) or `EV_WRITE_REFUSED` (it stays open on what was typed), and it must
answer EVERY way the write can end: refused before it left (read-only, no
session) as well as answered by the backend, or the form waits forever. A host
that does not answer leaves the attribute off, and the form closes when the
write is published, as before 7.23.193 — whatever the backend says.
`C_YUI_TREEDB_TOPICS` answers them all since 7.25.2: a write sent with no
session is refused before it is sent (the command would never leave, and
`C_IEVENT_CLI` answers `null` for that as for a command that went), and the
writes in flight when the transport closes are answered refused on the
transport edge (`form_writes_in_flight.js`), so the form comes back on what
was typed instead of staying busy for ever.

**Where the transport edge comes from** (7.25.5). Until 7.25.4 only from the
host, as `EV_TRANSPORT_STATE` — and two hosts (two applications) never
forwarded it, so a websocket drop during a Save left Save and Cancel busy for
ever. The view now also hears it from its SHELL: `yui_shell_set_connection_state()`
— which every single-backend app already calls for the toolbar dot — publishes
`EV_CONNECTION_STATE {connected}` on each edge, and `C_YUI_TREEDB_TOPICS`
subscribes to it in `mt_start`. Nothing to add in such a host. A host with
one transport per view (gui_treedb's `C_TREEDB_VIEW`, gui_agent's
`C_AGENT_TREEDB_VIEW`) keeps forwarding `EV_TRANSPORT_STATE`; both paths can
fire for one edge, and the view answers each write once. The view never
subscribes to the transport itself: a subscription to a `C_IEVENT_CLI` is
forwarded to the backend.

`EV_CONNECTION_STATE` reaches only the subscribers that DECLARE it: an app
that subscribed to every event of its shell with the `subscriber` attr does
not get it (the shell's `mt_publication_pre_filter`), so adding it broke no
app.

```js
// The app, from its transport handlers -- as it already did for the dot:
yui_shell_set_connection_state(shell, false);     // EV_ON_CLOSE
// -> every C_YUI_TREEDB_TOPICS under that shell answers its forms'
//    writes in flight EV_WRITE_REFUSED, and they come back on what was typed.
```

A write is known by its topic AND its serial (`<topic>^<form_write>`): each
topic's form counts its serials from 1, and keyed by the serial alone two
forms saving at once shared one entry.

**A drop is followed by a read of every open table** (7.25.13, 7.25.14). A
refused write reads its topic again at once, so a cell edited in place goes
back to what the store has. A write that fails while the transport is NOT in
session is the drop, not a refusal: a routing adapter (gui_agent's
`C_AGENT_TREEDB_LINK`) settles what it had in flight when its session closes.
The topic cannot be read then — the transport refuses the read (*"cannot route
'nodes' -- not in session"*) — so the view logs a warning and waits.

A drop also hides the node events published while it lasts: another writer's
create, update or delete reaches no table. So the disconnect edge marks the
view, and the first edge that finds the transport in session again reads
EVERY open table once — as the schema editor reloads its model on the
reconnect. An `EV_CONNECTION_STATE` "up" that comes before the view's own
transport is in session does not read; the read waits for an edge that finds
the transport in session. An "up" with no drop before it reads nothing. A form
is answered once, also when the edge answered it before the failure arrived.

```js
// Session up, tables `users` and `roles` open.
// Session drops                       -> writes in flight answered refused
// (another writer creates a user; its EV_TREEDB_NODE_CREATED is lost)
// EV_TRANSPORT_STATE {connected: true}, transport in session
//                                     -> `nodes` of users and of roles, once each
```

**The pkey2 of an update goes back as the record had it** (7.25.5). It names
the instance the write is for, and a `time` pkey2 that crossed the form's
`datetime-local` came back without its seconds — another instance, or none.
`instance_keys_of()` (`treedb_write_plan.js`) keeps it from the record the
form was opened on.

**Known limit — the change of hour** (`form_time_value.js`). A
`datetime-local` holds a local wall time and no offset. The night the clocks
go back, one hour happens twice: an epoch in its second pass is shown with the
wall time of the first, and a wall time is read back as the FIRST pass. A time
field or cell that still shows what it was filled with gives back the value it
was filled from, so saving the record does not move it (7.26.51 for the field,
7.26.49 for the cell; before, a save of any field of the record moved a
WRITABLE time column in the second pass by -3600 s). What stays exposed is a
wall time TYPED inside the repeated hour: it is taken as the first pass. The
hour skipped in spring holds no epoch, so nothing read there comes back wrong.
Read-only time columns never go back, and a time pkey2 goes back as it was.

```js
// Europe/Madrid. 01:30Z on 2026-10-25 is 02:30 of the SECOND pass.
form record:      {when: 1792891800, when_s: "2026-10-25T01:30:00.000Z"}
box shows:        2026-10-25T02:30          (the browser drops :00 seconds)
Save, untouched:  {when: 1792891800, when_s: "2026-10-25T01:30:00.000Z"}
// up to 7.26.50: {when: 1792888200, when_s: "2026-10-25T00:30:00.000Z"}
```

```js
// A host of C_YUI_TREEDB_TOPIC_WITH_FORM that answers the form's writes
gobj_create_pure_child(name, "C_YUI_TREEDB_TOPIC_WITH_FORM",
    {topic_name: "users", form_waits_for_answer: true /* ... */}, host);
// on the backend's answer to the write that carried kw.form_write:
gobj_send_event(topic_form, ok ? "EV_WRITE_DONE" : "EV_WRITE_REFUSED",
    {form_write: kw.form_write}, host);
```

**A delete is resolved by IDENTITY, never by position** (7.23.193). The row's
`id` crosses the confirmation dialog; a Tabulator position is regenerated by
every row the node events add or remove while the dialog is open, and it used
to delete the row that sat there when the person answered. Rows (table) or
cards (`C_G6_NODES_TREE`) that another writer deleted while the question was
open are not deleted and the person is told (7.25.4); the rest go on.

Consumer i18n keys of the form's writes and deletes — define them in the app,
or they render as the key itself in every language:

| key | shown when |
|---|---|
| `no session` | a Save asked with no backend session: the write is not sent (7.25.2) |
| `some records were gone before the delete` | a confirmed delete named rows or cards that no longer exist (7.25.4). The text must not promise a refresh: nothing is reloaded, and in the graph there is no table |

```js
// en.js / es.js of the app
"no session": "No session",
"some records were gone before the delete":
    "Some records no longer existed when the delete was confirmed; they were not deleted",
```

### A topic table under a hidden tab keeps its place

`C_YUI_TREEDB_TOPICS` hides the tables of the other topics with `display:none`,
and Tabulator's own `autoResize` took that 0x0 for a resize: it redrew a table
with no layout, where every row reads `offsetTop` 0, and each visit to another
tab and back moved the reader about a dozen rows up the page. Since 7.27.19
`C_YUI_TREEDB_TOPIC_WITH_FORM` watches the size of its table itself
(`EV_TABLE_RESIZED`): a hidden table is left alone, and it is redrawn when it
is seen again (where the scroll is kept), or when its size really changes.
**`autoResize` is forced off** — a host's `tabulator_settings.autoResize` is
not honoured.

### Reading a topic table: filters, columns, CSV

`C_YUI_TREEDB_TOPIC_WITH_FORM` had one global search box over the loaded rows.
Three tools join it, each behind its own flag, all **on** by default:

| attr | what it adds |
|---|---|
| `with_header_filters` | a filter box in the header of each column a match means something on |
| `with_columns_button` | a dialog that ticks which columns the table shows |
| `with_export_button` | downloads what the table holds as CSV (a value that starts like a formula gets a `'` in front, see "Conventions") |

**Not every column gets a filter box, on purpose.** A hook holds children, a
dict holds a subtree, and a date cell shows a formatted string over an epoch
number — a text match against the raw value there answers a question nobody
asked, so those columns get no box rather than a box that lies. A `boolean`
gets a tristate tick, an `enum` gets a list of its own values, and an `fkey`
gets a box whose match stringifies the value first, because *which rows point
at X* is the question fkey columns exist to answer and a fkey arrives as a ref
string, a list of them or a dict.

The search box and the header filters are **separate layers**: clearing the
search does not silently drop the column filters. The CSV carries what the
table HOLDS — the loaded rows, the visible columns, both filters applied, which
is what the reader is looking at. It is not the topic: a server-side dump of
every node is not something this view can stream, and the button's title says
so.

Searching is a user action, so it crosses the FSM (`EV_SEARCH`) like the rest;
it used to call `tabulator.setFilter` straight from the DOM handler, where the
`machine` trace could not see it.

### A hook opens the rows it links

A hook cell shows how many children the row has (`[5675]`). A click on it
opens the **child topic's table, filtered** to the rows whose fkey names this
row (since `7.23.162`). Above the table, a chip says which filter is on,
"filtered by sites north", and its ✕ brings the whole topic back.

The child table already pages, searches, opens a record and exports. Until
`7.23.162` the click opened a popup that listed every child id instead:
5,675 rows in a box with no height, no scroll and no way to close it but a
click inside, and the ids did nothing.

- The child topic and its fkey come from the hook's own mapping in the
  schema, `{child_topic: fkey_col}`:

  ```c
  'devices': {
      'header': 'Devices',
      'type': 'object',
      'flag': ['hook'],
      'hook': {
          'devices': 'site'
      }
  }
  ```

  A click on this hook opens `devices`, filtered to the rows whose `site`
  names the clicked row.
- A hook whose children live in more than one topic asks which one, in the
  standardized dialog (Escape, Back and a click outside close it).
- The switch goes through the same entry point as a tab click, so the host
  puts it in the URL and Back returns to the topic the hook was on. The
  filter itself is not in the URL.
- The parent filter and the search box are **one** filter. Tabulator's
  `setFilter()` replaces every programmatic filter, so as two filters each
  would wipe the other.
- A child row matches when its fkey names the parent id, and also its topic
  and hook when the ref carries them: one row can hang from the same parent
  through two hooks.
- The filter works on the rows the table holds. With `with_remote_paging`
  that is one page, which is one more reason that flag stays off.

The table asks its host to switch, because the tabs belong to the host:

```
C_YUI_TREEDB_TOPIC_WITH_FORM                      C_YUI_TREEDB_TOPICS
  EV_OPEN_LINKED {topic_name: "devices", fkey: "site",
                  parent_topic: "sites", parent_id: "north", hook: "devices"}  ──►
                                          select the tab of `devices`
  EV_FILTER_BY_PARENT {fkey, parent_topic, parent_id, hook}  ◄──  to that topic's table
```

`EV_CLEAR_PARENT_FILTER` is the ✕, and `EV_CHOOSE_LINKED` is a pick in the
"which topic" dialog. All three are input events; `EV_OPEN_LINKED` is the one
output event, and `C_YUI_TREEDB_TOPICS` declares it.

**The table loads a hook as its count** (since `7.23.163`). Its three loads
ask with `hook_size`, so a hook arrives as `[{"size": N}]` and not as the ids
of its children, which nothing in the table reads any more:

```js
const TABLE_READ_OPTIONS = {list_dict: true, hook_size: true};
```

The node events still carry whole hooks, so after a live update a row can
hold the list again; the cell and a delete's question count either shape. The
search box no longer finds a parent row by the id of one of its children: to
find what hangs from a row, click its hook.

### What a write says to the host: `EV_RECORD_WRITTEN`

`C_YUI_TREEDB_TOPICS` and `C_YUI_TREEDB_GRAPH` publish `EV_RECORD_WRITTEN`
when a write of THEIRS is answered with success: a host whose work is not
finished with the record (a schema editor, a pending Apply) needs that, and the
`EV_TREEDB_NODE_*` events cannot tell its own writes from anybody else's. The
graph does not report `__graphs__`, its own bookkeeping.

```js
// kw of EV_RECORD_WRITTEN
{
    treedb_name: "treedb_test",           // the view's own treedb
    topic_name:  "yunos",                 // the topic written (the CHILD's, for a link)
    record:      {id: "1", x: 1, y: 2},   // the node the store answered, as written
    created:     false,                   // true for a NEW record (see below)
    command:     "update-node",           // create/update/delete-node, link/unlink-nodes
    parent_ref:  "realms^r1^yunos",       // graph, link/unlink only
    child_ref:   "yunos^1"                // graph, link/unlink only
}
```

Since `7.25.18` every field carries what it says. They were read from the
answer's command frame, which carries back only the request's
`__md_command__` -- `C_IEVENT_CLI` and gui_agent's `C_AGENT_TREEDB_LINK` both
do -- so `treedb_name` and `record` arrived empty, and a link named no topic.
`treedb_name` is now the view's, `record` is the node the answer carries (a
delete answers the node deleted, a link the child), and a link echoes its topic
and refs in `__md_command__`.

Since `7.25.19` the topics view publishes a successful **delete** too (it
published nothing: the answer went to an empty `break`), and `created` is
TRUE for its **+New**: that goes out as an `update-node` with `create_only`,
so comparing the command with `"create-node"` answered `false` for every
record the table created. The request now echoes `created: true` in its
`__md_command__`. The graph creates with `create-node`, and says so the same
way.

```js
// the table's +New, answered
{treedb_name: "treedb_test", topic_name: "users", record: {id: "n1"}, created: true,  command: "update-node"}
// a row deleted, answered with the node deleted
{treedb_name: "treedb_test", topic_name: "roles", record: {id: "x"},  created: false, command: "delete-node"}
```

### What a column is: its `description`

A column of the schema can say what it is in its `description` (7.34.3). The
table writes the description as the title of the header of the column (of the
whole header since 7.34.4, not only of its name), and a dotted line under the
name says that there is one to read. The form of a
record writes it in a line under the field, so a reader on a phone reads it
too. The line is not the `.help` line of the field, which stays for the
validation. A column with no description shows nothing new. The schema editor
already edits the description of a column.

The text of the description is its i18n key, so write it in lower case, as
every key: the `validate-locales` of the apps refuses a key with capitals. The
`en` locale of the app gives it its capitals, and the `es` locale its Spanish
text. A raw read of the schema (`ycommand ... desc`) shows the lower-case text.

```js
{id: "node", header: "Node", type: "string", flag: ["persistent", "writable"],
 description: "the node of the yunos that name none."}

// en locale of the app
"the node of the yunos that name none.": "The node of the yunos that name none.",
// es locale of the app
"the node of the yunos that name none.": "El nodo de los yunos que no nombran ninguno.",
```

A description added to a column of a topic that exists reaches the GUI only
after the `topic_version` of the topic goes up, as every change of its columns.

### A column of the end user: the flag `e2e`

A column flagged `e2e` holds a value that the client of its end user
encrypted with `e2e_encrypt()` of gobj-js. The server has no key, and
neither has this view. So `C_YUI_TREEDB_TOPIC_WITH_FORM` never shows nor
writes it:

- The table draws a mask (`••••••`) when the column holds a value, and
  nothing when it does not. The column has no header filter, no sort and no
  inline editor. The search box does not look at the stored text, and the CSV
  of the table holds the mask.
- The form has no field for it. Nothing typed in the form goes to the server
  in clear, and an update leaves the value as it is. In a topic whose `pkey`
  is `rowid`, the edit of a node makes a new node: the new one starts with the
  column empty, and the old one keeps its value.
- The popover of a node in the graph (`C_G6_NODES_TREE`) shows the same mask.
  The views of raw json show the stored text, because they show what the store
  holds.
- A copied row (*copy*, *paste*) takes the value along only when the copy
  keeps its id. The value is bound to the id of its node (the context
  `<topic>^<id>^<column>`), so in a topic whose store hands out the id
  (`rowid`, `qualified`) the new node starts with the column empty.

```js
{id: "secret", header: "Private notes", type: "string",
 flag: ["persistent", "writable", "e2e"]}
```

The column is a plain string: not the `id`, a `pkey2s` nor the `tkey`, with no `default`
(it would be a value in clear) and with no flag that the engine reads. The
schema editor says so before the publish: *"an e2e column is a plain string
with no default, and no key"*, with the word that breaks it.

An application reads and writes such a column in a view of its own, which
has the key of the user:

```js
const value = await e2e_encrypt(key, text, `notes^${id}^secret`);
// ...then the update of the node, with `secret: value`
```

**The generic form does not create a node whose `e2e` column is `required`.**
The form has no field for the column, so its create goes without the value,
and the server refuses it for the value that is missing. A topic with such a
column gets its nodes from the view of the application. If the generic view
must create nodes of the topic, do not flag the column `required`: the
application writes its value later.

### Read-only treedbs: `readonly`

`C_YUI_TREEDB_TOPICS` and `C_YUI_TREEDB_GRAPH` take a **`readonly`** attr; the
topics view propagates it to every topic it builds. It is not one more button
flag: it is the STATE of the treedb and it beats each `with_*` flag at once,
because a treedb whose tranger the yuno does not master answers **every** write
with

```
ERROR -1: <yuno>: treedb '<name>' is READ-ONLY, this yuno is not the master of its tranger
```

(the yuno refuses since SDK 7.13.0), so offering the buttons anyway turns a
fact into an error message per click. Ask the yuno which it is with
`command-yuno id=<yuno> service=<treedb> command=treedb-info`, which answers
`{treedb_name, master, schema_version, topics}` — and remember the flag is per
TREEDB and is runtime state: a yuno is routinely the master of its
`treedb_system_schema` and a replica of a data treedb it shares.

What `readonly` takes away: the edition mode, the *new* / *delete* / *paste*
buttons, the in-row edit icons, and the write half of the record form's toolbar
(`copy` stays — reading a record includes taking it with you) with the cells not
editable. The record form still OPENS: looking is the point of a replica.

In the **graph** it takes away the `edition` operation mode, which is the only
one that draws the create / delete / link affordances — the mode select stops
offering it, and a graph left in edition on a master comes back in `reading` on
a replica (the mode is a persisted preference). The other modes are untouched:
panning, zooming and opening a node are reading.

Two implementation notes worth keeping:

- the decision lives in **`treedb_write_plan.js`** (pure, tested), not in five
  `!readonly && with_x` expressions — five places to forget the sixth;
- and the write **events** are refused as well, in every gclass, with a
  `log_error`. Hiding a button is not the same as refusing a write: an event can
  still arrive from a keyboard path or a form that outlived the flag, and an
  ignored write is exactly the behaviour this whole change exists to stop.

### The graph's viewport toolbar

**The wheel scrolls; Ctrl + wheel zooms** (since `7.23.75`, in every operation
mode of every graph built on `C_G6_NODES_TREE`). A graph of many nodes is
taller than the screen, and a wheel that zoomed instead made it a thing to be
looked at from afar or read through a keyhole — never scrolled, which is what
a wheel does on a map and on every page. Shift + wheel scrolls sideways, a
trackpad pinch arrives as Ctrl + wheel and keeps zooming, and the two-finger
pinch on a touch screen is [our own](#the-graphs-on-a-touch-screen). G6's
`scroll-canvas` takes the plain wheel (its `enable` stands aside for a Ctrl
wheel) and `zoom-canvas` takes `trigger: ['Control']`. **One key, named the
same on both sides**: the scroll used to stand aside for Meta as well, so
Cmd + wheel on a Mac neither scrolled nor zoomed (`7.23.84`). It cannot be
both keys, either — a G6 `trigger` is a CHORD, not a list of alternatives:
`Shortcut.match()` compares the keys held to the keys bound as a SET, so
`['Control', 'Meta']` would mean both at once.

**One glyph size for every toolbar of the library** (`7.23.86`, moved to its
proper home in `7.23.87`): `YUI_TOOLBAR_ICON_SIZE` in `yui_toolbar.js`, with a
`yui_toolbar_icon()` that builds the `<i>`. It is in **`rem` and not `em`**
for a reason worth keeping: in `em` the same `1.5em` drew 24px inside a plain
button, 18px inside an `is-small` chip of the legend, and a labelled button
left its icon at the inherited 16px — three sizes in two strips that are read
as one thing. It is the toolbar's size and not the graph's: the JSON viewer,
the treedb topics row and the treedb table row take it too, and since
`7.32.7` the tabs and the menu entries of `C_YUI_NAV` and the topic tabs of
`C_YUI_TREEDB_TOPICS`. The app BAR keeps
its own, bigger glyph (`.yui-toolbar-item .icon`, 1.35rem on 44px items) —
that is a different band, not drift. The legend under the toolbar
follows it: topic name at `1rem`, count at `.875rem` (the one deliberate step
down), glyphs at the shared size, and `align-items: stretch` so a chip's star
and crosshair are as tall as its body.

`C_G6_NODES_TREE` floats a vertical toolbar over the canvas:

| control | what it does |
|---|---|
| zoom in / zoom out | one step of scale |
| **the zoom level** | a readout, not a button — `85%` |
| ── | |
| fit | `fitView()`: the whole graph in the viewport |
| **`1:1`** | `zoomTo(1)`: actual size |
| **anchor** (crosshairs) | pick one element; every zoom then leaves it in the middle |
| ── | |
| **fit to selection** | `fit`, for the part that is selected (edition only, disabled while nothing is) |
| ── | |
| full screen | the container, not the camera |

Two of those rows are the answer to a real complaint, and the reasoning
generalises:

- **`1:1` used to be a house**, and the house was the thing people reached for
  when they wanted the graph back. It never gave it to them: the action is
  `zoomTo(1)`, which sets the **scale** and leaves the camera where it was, so
  from a corner of a large graph it answered with the same corner at 100%. A
  house means *the initial extent* in a map and *the starting view* in an
  editor — never a scale — and this one sat directly under `fit`, so the pair
  read as two ways to do one thing. Actual size is **written** in every editor
  that offers it, because there is no glyph anybody recognises for it.
- **the zoom level is shown** because `1:1` is a jump to a number, and a jump
  to a number is only meaningful next to the number you are on.
- **fit to selection** wears the `fit` icon with a marked object inside it,
  drawn rather than borrowed: the two sit next to each other and are the same
  action at two scopes, so they have to read as a family. It appears only in
  edition — a button that can never be enabled is furniture, not a control —
  and is disabled while nothing is selected. `fitView()` has no subset form,
  so the bounds are measured off the elements and the zoom is clamped to the
  graph's own `zoomRange`, the only limit that is not invented here. One card
  filling the view is not a bug: that is what zooming to it means.

The **separators are gaps, not lines**: every item already carries a hairline
against its neighbour, so one more line would not group anything. Full screen
is behind the second one because it is a window control that happens to live in
a camera toolbar.

Both toolbars (this one and the edit one) **follow the theme**. They used to be
pinned to a light background in both themes, with the icon colour pinned dark
so it survived that — two light islands over a dark canvas.

**New keys for consumers: `actual size`, `zoom level`, `zoom to selection`**
(all tooltips, so a host that has not defined them shows the key on hover and
nothing else breaks).

### The wheel over HTML nodes: `yui_graph_forward_wheel`

G6's HTML nodes are drawn in a DOM layer **beside** the canvas element, and
they pass on six pointer events and not the wheel. `scroll-canvas` listens on
the canvas element and `zoom-canvas` reads G's wheel, which comes from that
same element. So a wheel over an HTML card reaches neither: the graph does not
scroll and does not zoom.

`yui_graph_forward_wheel(graph, $host)` catches the wheel on the element G6 was
mounted in and dispatches it again on the canvas element, with its deltas, its
position and its modifiers. Both behaviors then take it as a wheel over empty
canvas. It returns the function that removes the listener; call it before the
graph is destroyed.

```js
priv.unforward_wheel = yui_graph_forward_wheel(graph, priv.$canvas);
// ... in the teardown, before graph.destroy():
priv.unforward_wheel();
```

An element that must scroll by itself inside the graph (a popover) stops the
wheel with `stopPropagation()` before it reaches `$host`.

A graph that puts other DOM in its container, such as its own toolbars or a
legend, passes `opts.selector`. Then only a wheel whose target is inside a
matching element is forwarded, and a wheel over the rest keeps its own
behaviour:

```js
priv._unforward_wheel = yui_graph_forward_wheel(graph, priv.$container, {
    selector: ".TREEDB_CARD, .TREEDB_PILLS"
});
```

`C_YUI_TREEDB_SCHEMA` forwards every wheel (its container holds only the
cards). `C_G6_NODES_TREE` forwards only the wheels over its cards and pill
strips (since `7.23.164`), so Ctrl + wheel over its toolbar does not zoom the
graph.

### The anchor: one element the camera holds

The same crosshairs button is in all three graphs' toolbars, drawn once in
`yui_graph_camera.js`. Why it exists: a graph that FITS on screen is unreadable
at the zoom that makes it fit — one topic's schema fits at 37%, where every
card is grey texture — and the zoom that makes it readable does not fit. So the
useful view is always a fraction of the document, and WHICH fraction was
nobody's decision: `1:1` translated to the layout's origin, a corner with
nothing in it, and the reader then hunted for the node they had been looking at.

Three states, because two could not say what a press does: `off`, **arming**
(the attention colour, and the pointer over the canvas turns to a crosshair)
and **on** (pressed). The anchored card carries a **dashed amber outline** —
dashed because in the treedb graph a solid amber ring already means a find
match and blue means the selection, so a third solid ring would be a third
thing to learn in one channel.

Two things a host does not have to think about but a maintainer does:

- While it is arming, `drag-element` is swapped OUT with `setBehaviors()`. With
  it in, a click that drifts two pixels — which is every click a hand makes —
  becomes a drag, G6 fires no `node:click`, and the pick silently does not
  happen.
- The camera move is POSTED to the gclass, not made in the handler: a translate
  issued inside G6's click dispatch or its `aftertransform` is swallowed. And
  the translate itself is a closed form, `T = (canvasCentre - nodeWorld) *
  zoom`, read off G6's own `getTranslateOptions()` — `focusElement()` and
  `translateBy()` compute the right offset, resolve, and do not move the camera
  at all.

**New keys for consumers: `anchor view`, `click the element to centre on`,
`centred: click to release`.**

### The camera belongs to the reader

Once somebody has chosen a zoom, nothing changes it but a camera command. Not a
**refresh**, not a change of **node mode**, not a new **main topic**: those
rebuild the CONTENT, and content moving is no reason to move the reader. The
opening frame is the only one the graph picks — a fit, and only for a graph
nobody has arranged.

Two mechanisms, because the question is not the same in the two cases:

- **Across a rebuild in the same view**, a NODE is held at the pixel it was on:
  `yui_graph_viewport_of()` before, `yui_graph_place_at()` after — the pair the
  folds have always used. It keeps the zoom because it only translates, and it
  survives a relayout that moves everything, which restoring raw coordinates
  would not.
- **Across a RELOAD** the same thing is saved and replayed: the zoom, a NODE,
  and the viewport pixel that node was on. **Not G6's own position** — an
  absolute `translateTo()` leaves the camera at `canvasCentre - T/zoom`, so
  `getPosition()` and `translateTo()` are each other's inverse only at zoom 1,
  and restoring one with the other brings the zoom back and puts the graph
  somewhere else. That is the whole reason `yui_graph_place_at()` exists.

Wiring: `C_G6_NODES_TREE` takes a `camera` attr — the viewport to restore on its
FIRST draw, empty meaning *open fitted* — and publishes **`EV_CAMERA_CHANGED
{zoom, node, x, y}`** once a move has settled. A saved node this load does not
have leaves the graph to its opening fit, checked before the zoom is touched:
a zoom with no framing to go with it is worse than a fit. The settle is a real time (700 ms of
the browser's `setTimeout`, not a `C_TIMER`): a wheel notch, a pinch and a drag
each fire `aftertransform` many times, and what is worth saving is where the
gesture ENDED. It fires for a PAN as well as a zoom — a pan is the reader's just
as much. `C_YUI_TREEDB_GRAPH` holds the other half: `camera` is one more
`SDF_PERSIST` attr of the view, saved under its name like `main_topic`, so the
graph opens where that treedb was left.

A host that does not care persists nothing and loses nothing: the event carries
`EVF_NO_WARN_SUBS`, and the attr defaults to empty.

### Moving the cards, and folding without losing your place

The JSON graph and the gobj tree take `drag-element`: a card can be dragged.
The position is deliberately NOT kept — both are rebuilt from their source on
every refresh, fold and layout change, and neither is a document of its own to
save it to — and it is worth having anyway, because pulling two cards apart to
read the lines between them is most of what a reader wants from a graph.

**Folding no longer moves anything.** It used to re-pack the tree: five
surviving cards would all slide 240px sideways for a fold that removed nothing
they could see, and the card under the finger slid out from under it. Two
halves:

- the card you clicked is read before the rebuild and put back afterwards
  (`yui_graph_place_at()`, the anchor's arithmetic with the target point left
  free);
- and the others stay because a fold leaves a **phantom child** — an invisible
  node of exactly the width its children had, in the place they had in the
  order. Reserving the width as a NUMBER does not work: the layout centres a
  parent over its children, so a lump appended at the end moves every sibling
  by half of it.

`collapse all` reserves nothing on purpose: it is asking for a COMPACT drawing.

**The gobj tree remembers how you left it** — layout, zoom, camera, folds and
anchor — in `localStorage`, keyed by the gobj's name. Not in a persistent attr
because only a SERVICE can save those and this gclass is hosted as a child, and
because how somebody left THEIR tree is a fact about that browser. The layout
and the folds are restored BEFORE the first build, since they decide what is
built; the camera after, and once only, or every fold would drag the reader
back.

### The graphs on a touch screen

The three G6 graphs (`C_G6_NODES_TREE` under the treedb view,
`C_YUI_JSON_GRAPH`, `C_YUI_GOBJ_TREE_JS`) have always DRAWN correctly on a
phone. What they could not be was **operated** on one, for reasons that were
structural rather than cosmetic — and none of them is visible in the CSS:

- **There is no wheel on a phone**, and `zoom-canvas` binds the wheel and
  nothing else, so the only zoom was the toolbar's `+`/`−`. G6 ships a pinch
  recogniser, but `trigger: ['pinch']` REPLACES the wheel (its `bindEvents` is
  an `if/else`), and its `PinchHandler` keeps its instance and callbacks in
  **statics** — with two graphs on a page the second registers against the
  first one's emitter, so pinching one zooms both and pinching the other does
  nothing. `g6_touch_gestures.js` recognises the gesture per graph and
  registers a `zoom-canvas` that keeps the wheel, the same pattern
  `g6_drag_canvas_touch.js` already uses for `drag-canvas`. **Every graph gets
  it with no change to its `behaviors` list.**
- **G6 does not read the DOM's `contextmenu` event.** Its `BehaviorController`
  synthesises the event from `pointerdown` with `button === 2`, so the context
  menu was a right click and only a right click, whatever the browser does
  with a long press. The same module gives it a **long press** (500ms, 10px of
  slop) that re-emits G6's own forwarded event under the name the plugin
  listens for — so `getItems(e)` sees exactly what a right click gives it,
  including the port under the finger.
- **One finger has to serve three commands, so the press is arbitrated — at
  the RELEASE** (`press_arbiter.js`, pure and tested): moved → drag; still and
  let go quickly → the element's own action; still and held past 500ms → the
  context menu — with a 15ms haptic tick at the 500ms mark, which is a NOTICE
  and not the decision (a finger that buzzes and then carries the node away
  still gets its drag). Firing the menu on a TIMER instead cannot arbitrate
  anything,
  because at the moment it fires the gesture is not over: it opened while
  `drag-element` was already carrying the node, so one press meant both things
  and the menu sat over a card running away underneath it. Two more things the
  same press was doing, both fixed with it: `click` is not taken from the DOM
  either (`@antv/g`'s `onPointerUp` synthesises one), so the press that opened
  the menu went on to click the node it opened the menu on — the click
  handlers ask `consume_long_press_click()` first; and the BROWSER's own menu,
  which opens while the finger is still down, is refused for as long as there
  is a finger on the glass.
- **The browser was taking the gesture outright.** G6 puts `touch-action:
  none` on its canvas and nothing on its HTML nodes, which are ordinary DIVs
  over it — so a drag that started on a **card** was a page scroll: two
  `pointermove`s through, then `pointercancel`, and the node stopped dead
  about 20px in while the page slid. `.graph-container` refuses those gestures
  whole now; the panels and the context menu keep `touch-action: auto`, so a
  finger still scrolls what is meant to scroll.

Everything a finger has to LAND on is sized off `(pointer: coarse)`, which
means **a mouse sees no change at all**: node resize handles become a 14px
mark in a 44px box and drop to the four corners (eight fingertip-sized boxes
around a 90px node overlap into one blob, and a corner resizes both axes);
`node properties` and `delete node` go from two 28px circles 4px apart —
one fingertip covered both, with the destructive one underneath — to 44px
and 12px apart; a port's hit area stops being a flat `+4` in **world** units
(a different target at every zoom, and 5 screen px at the 50% a phone lands
on after fit) and becomes a screen measurement converted to world; popover
controls and context-menu rows get a 44px floor at 16px, under which iOS
Safari zooms the page on focus and never zooms back.

And the two **floating toolbars fold**. They are drawn inside the canvas, one
on each edge: on a 356px-wide phone canvas they took a third of the drawing
area and stood on top of the nodes. Under **480px of container** — measured on
the container, not the window, because the same graph is a full page in one
app and a card in a column in another — they collapse behind a single `⋮`,
and the edit strip is removed rather than emptied (an empty toolbar is still
a card with a border sitting on the graph). Above that width nothing changes.

**New keys for consumers: `show toolbar`, `hide toolbar`.**

**Multi-selection reaches a finger through a MODE, not through a gesture**
(`7.23.11`). Both halves of it — shift+click to add a card, shift+drag for the
rubber band — hang off a key a phone does not have, and there is no spare
gesture to give them: G6 binds panning and the band to the same plain drag, so
one of the two has to stand aside. The edit toolbar carries a **selection
mode** toggle (the dashed marquee, next to `+`): while it is on, a tap picks a
card and a drag on the background draws the band, and panning is what stands
aside. It looks **pressed** while it is on (`7.23.12`, `pressed_state`, an
inverted neutral chip) rather than taking one of the palette's colours: each of
those names a KIND of action, and `7.23.11` borrowed undo/redo's violet for it —
which put the same colour on two neighbouring buttons for two different
reasons, and carried the whole state change in the hairline of an outline
glyph. It is deliberately a button and not a heuristic — the toolbar says which
of the two the graph is listening for, and turning it off gives the camera
back. It is not device-specific: the same button spares a desktop reader the
key. Leaving edition turns it off, and it is not persisted.

**New key for consumers: `selection mode`.**

**The two selects of the toolbar speak the app's language** (`7.23.13`). They
rendered their raw names — `reading`, `edition`, `dagre`, `manual` — in every
language, because neither went through `t()` at all: not a missing key, a
missing call. The label is translated and carries its own `data-i18n`, so it
follows a language change; the option's `value` is now set EXPLICITLY, because
an `<option>` with no value answers with its own text and a translated label
would have sent `"Edición"` to the FSM as the mode to enter.

**New keys for consumers: `reading`, `operation`, `writing`, `edition`,
`manual`, `dagre`, `antv-dagre`, `d3-force`, `force-atlas2`.** A host that adds
a layout of its own gets its name untranslated, which is what all of them got
until now.

### Tabs opened at runtime, and the two decisions their url costs

`yui_tab_routes.js`. A workspace whose tabs are opened by the operator —
`/<ws>/<home>/<id>`, with whatever the tab is showing below it — pays for that
url twice, and both apps in this family learned the same two lessons, one of
them the hard way.

**`yui_tab_split_subpath(subpath)` → `{id, tail}`.** On a cold load the tab's
route does not exist yet: it is registered when the tab is opened, so a reload
on `/<ws>/<home>/<id>/<tail>` resolves only as far as the workspace home and the
shell hands the WHOLE rest over as the subpath — `<id>/<tail>`, not `<id>`.
Reading all of it as the id matches nothing, and an app that then falls back to
its first tab **answers a reload with somebody else's default**. It hides well:
a bare tab route survives, because there the subpath IS the id, so only the deep
case breaks and only for whoever reloads on one.

Only the id segment is decoded. These ids are composite (`<node>`+`0x1F`+
`<yuno>`, `<conn>`+`0x1F`+`<treedb>`) and reach the url percent-encoded, so
decoding the whole tail first would turn an encoded slash inside an id into a
separator and cut it in two.

**`yui_tab_position_plan(prev_base, base, subpath, remembered)` →
`{record, replay}`.** A tab's nav item is a FIXED route —
`yui_shell_set_submenu()` registers it, and that route is where the view is
mounted — so the position inside a tab cannot travel in the item and has to be
replayed when the tab is entered again. "Entered again" is the whole subtlety:
arriving at the root of the tab you were ALREADY in is the way OUT of whatever
was open, and replaying the position there would make that button do nothing.

**What is NOT here: the wiring.** One host restores on its transport's
`EV_ON_OPEN`, another normalizes the route as it arrives, and both are right for
what they know about when their tabs become real. These are the decisions, not
the plumbing — which is also why they are pure and tested rather than three
lines inside an action.

### Selecting several nodes, and moving them together

In **edition** mode the graph has a real selection, not just "the node you
clicked":

| gesture | what it does |
|---|---|
| click a node | selects it **and opens it**: resize handles, ports, popovers |
| **shift + click** | adds that node to the selection, or takes it out |
| **shift + drag on the canvas** | rubber band: the selection becomes what it enclosed |
| the **selection mode** button | makes those two the PLAIN gestures — a tap picks, a canvas drag is the band — for as long as it is on (panning stands aside meanwhile) |
| **ctrl/cmd + A** | every node |
| the **fit-to-selection** button | puts the viewport on what is selected |
| drag any selected node | **moves the whole selection**, as one undo |
| **Delete** / **Backspace** | deletes the selection, after a confirmation that counts what it takes |
| **Esc**, or a click on the canvas | clears it |

The keys reach the graph only while the **graph has focus** — G6 hears a key
inside its own container, and its main canvas can take the focus — which is
what keeps `ctrl+A` inside the find box a selection of the TEXT and not of
every node: the focus is in the input, and the input is not inside the graph.
They arrive as `EV_KEY_DOWN` and the action decides, so a key is as visible in
the `machine` trace as a click.

**Tab goes from the canvas to the graph's own buttons** (since `7.26.28`). G6
gives each of its four canvases `tabIndex = 1`, and a positive tabindex goes
before every other control of the page: Tab from the graph went to the other
three canvases, then to the top of the page and through every control there,
and only then to the buttons beside the selection. Each time G6 writes that
`1` — when it creates the canvases (`aftercanvasinit`) and after a renderer
change (`afterrendererchange`) — the view gives the main canvas `0` and the
other three `-1`. Tab now goes from the canvas to the toolbars and then to the
round buttons, in DOM order. The same rule holds in every view of the library
that draws a G6 graph (`C_G6_NODES_TREE`, `C_YUI_JSON_GRAPH`,
`C_YUI_GOBJ_TREE_JS`, `C_YUI_FSM_GRAPH`, `C_YUI_TREEDB_SCHEMA`): each one calls
the shared `keep_canvas_tab_order()` (`src/g6_canvas_tab_order.js`) right after
`new Graph()`:

```js
import {keep_canvas_tab_order} from "./g6_canvas_tab_order.js";

const graph = priv.graph = new Graph({container: priv.$container /* ... */});
keep_canvas_tab_order(gobj, graph, "treedb graph");     // main canvas 0, named; the other layers -1
```

**The main canvas is a control, and it is NAMED** for the graph it draws: a
`title` and an `aria-label` through `t()`, each with its key
(`data-i18n-title`, `data-i18n-aria-label`), so a language switch reaches them
as it reaches any control, and `role="region"` -- the role maplibre gives its
own canvas, because ARIA forbids a name on an element with no role. Each view
passes its key: `C_G6_NODES_TREE` **`treedb graph`**, `C_YUI_JSON_GRAPH`
**`json graph`**, `C_YUI_GOBJ_TREE_JS` **`gobj tree graph`**,
`C_YUI_FSM_GRAPH` **`fsm graph`**, `C_YUI_TREEDB_SCHEMA` **`schema graph`** --
keys an app that mounts the view has in its locales. From `7.26.28` to
`7.26.41` Tab landed on the canvas and a reader announced nothing.

**And the focused canvas can be SEEN.** G6 writes `outline: none` on its
canvases, inline, so a keyboard that Tabbed onto the graph had no sign of
where it was. The main canvas takes the logical class `G6_MAIN_CANVAS`, and
`src/g6_canvas_tab_order.css` -- imported by the module, so it comes with every
view -- draws the library's focus ring on it, `!important` because only that
reaches an inline style:

```css
.G6_MAIN_CANVAS:focus-visible {
    outline: 2px solid var(--bulma-link-on-scheme, var(--bulma-link, #485fc7)) !important;
    outline-offset: -2px !important;
}
```

`:focus-visible`, so a press of the pointer draws no ring (nor the focus a view
gives the canvas on a press); the link colour as INK, legible on both schemes
(see "Colour" below); inset, so a container that clips the graph does not clip
the ring; no transition.

The buttons of the graph are buttons for the keyboard too: the items of both
toolbars, the round buttons beside a selection — the gear and the trash of a
node or an edge, the link and the gear of a port — and the ✕ of a node's
detail popover. Each one has `role="button"`, `tabindex="0"`, and a `title`
and an `aria-label` that carry their key (`data-i18n-title`,
`data-i18n-aria-label`). **Enter** or **Space** presses the focused one,
exactly as a click does, and that key stops at the button: it is not the
graph's. Any other key goes on, so **Esc** and **Delete** still clear or
delete the selection while one of those buttons has the focus.

A toolbar item says its STATE as well as its name:

- **A disabled item** (save, undo and redo with nothing to do, zoom to
  selection with nothing selected) has `aria-disabled="true"` and is out of
  the Tab order (`tabindex="-1"`), from its first render and on every change.
  `disableElements()` / `enableElements()` (`lib_graph.js`) write the three
  together, and keep the tabindex the item takes back in
  `data-enabled-tabindex`. A disabled item that still has the focus takes the
  key and does nothing.
- **A toggle** — the anchor, the selection mode — has `aria-pressed`, `true`
  only while it is ON, the same state its `pressed_state` look shows.
- **A rebuild keeps the state** (since `7.26.28`). G6 rebuilds a toolbar
  whole — on a fold, a language change, full screen, any plugin added or
  removed — from its `getItems()`, read at that moment, and the new
  `innerHTML` lands later, over anything told to the old items. So each
  state is computed in `getItems()` as well as told to the live item. Before,
  zoom to selection came back disabled over a selection, and save, undo and
  redo came back disabled over history still pending.

```js
//  An item of a getItems() list, its state computed HERE: a rebuild
//  draws the item from this list.
{id: 'g6-icon-save', value: 'save',
 className: 'EV_SAVE_GRAPH' + (lit.save ? ' color_submit_state' : ''),
 title: t('save'), title_key: 'save', disabled: !lit.save},
{id: 'g6-icon-select-mode', value: 'selection-mode',
 className: 'EV_TOGGLE_SELECTION_MODE', pressed: priv.selection_mode,
 title: t('selection mode'), title_key: 'selection mode'},

//  Between two rebuilds, on the live toolbar:
enableElements($container, ".EV_SAVE_GRAPH");   // tabindex 0, no aria-disabled
```

A press, from the pointer or from a key, does one thing: the button SENDS an
input event to the view, with the identity of what it belongs to, and the
action does the work. So every press is in the `machine` trace:

| button | event | kw |
|---|---|---|
| gear of a node | `EV_TOGGLE_NODE_POPOVER` | `{node_id}` |
| trash of a node | `EV_REQUEST_DELETE_NODE` | `{node_id}` |
| gear of an edge | `EV_TOGGLE_EDGE_POPOVER` | `{edge_id}` |
| trash of an edge | `EV_REQUEST_UNLINK_EDGE` | `{edge_id}` |
| gear of a port | `EV_TOGGLE_PORT_POPOVER` | `{node_id, port_key}` |
| link of an fkey port (a click; a drag starts the link itself) | `EV_ENTER_LINKING_MODE` | `{node_id, port_key}` |
| a press on that link, which may be a drag | `EV_START_LINK_DRAG` | `{node_id, port_key, client_x, client_y}` |
| ...its release, and a pointer the browser took | `EV_LINK_DRAG_END` / `EV_LINK_DRAG_CANCEL` | `{client_x, client_y, dragged}` / `{}` |
| ✕ of the detail popover | `EV_CLOSE_NODE_DETAIL` | `{node_id}` |
| create of the edit toolbar | `EV_TOGGLE_CREATE_POPOVER` | `{}` |
| cancel of the create popover (or Escape in its id) / create | `EV_CLOSE_CREATE_POPOVER` / `EV_SUBMIT_NEW_NODE` | `{}` / `{topic_name, id}` |
| cancel / apply of a node's popover | `EV_CANCEL_NODE_POPOVER` / `EV_APPLY_NODE_POPOVER` | `{node_id}` / `{node_id, shape_before, fill, stroke, line_width, scope, shape}` |
| cancel / apply of an edge's popover | `EV_CANCEL_EDGE_POPOVER` / `EV_APPLY_EDGE_POPOVER` | `{edge_id}` / `{edge_id, line_width, color, scope}` |
| cancel / apply of a port's popover | `EV_CANCEL_PORT_POPOVER` / `EV_APPLY_PORT_POPOVER` | `{node_id, port_key}` / `{node_id, port_key, r_before, shape, r, scope}` |
| cancel / confirm of a delete or an unlink | `EV_CANCEL_CONFIRM` / `EV_CONFIRMED` | `{what, id}` or `{what, ids}` |

A popover's apply carries what its form held when it was pressed, each value
as the control gives it (a string: the action parses it), so the trace says
what was applied, not only that something was:

```
EV_APPLY_EDGE_POPOVER {"edge_id": "e1", "line_width": "3", "color": "#52c41a", "scope": "this"}
```

The action refuses, with an error, an identity that is not the current
selection (or, for the ✕, the node the popover shows; for a popover's
buttons, a popover that is not open; for a cancel of a confirmation, a
question that is not the one open). The buttons go away with their selection,
so a mismatch is a defect, and to act on it would edit or delete something the
reader does not look at. An empty id in the create popover is not a defect:
the action says *node id required* in the popover, and puts the focus back in
the id.

Only the MOVES of a link drag are not events: they draw the line and the
cursor, which is the gesture's own picture, and one event per move would bury
the trace.

**The keyboard stays with the graph.** A pointer press on one of these buttons
does not take the focus: it cancels the `pointerdown`, the click still comes,
and the focus stays on the canvas. And before the view removes an element that
has the focus — a round button that Escape deselects, a popover that closes
with its ✕ or a field in it, a toolbar it rebuilds or takes away — it gives
the focus back: after a rebuild to the item of the same CONTROL (its
`data-control`: Enter on *enter full screen* lands on *exit full screen*, the
same control in its other state), in every other case to the main canvas. Firefox fires no `focusout` when the
focused element is removed, so without this the focus fell to `<body>` and the
graph heard no key until the next click on it.

Three decisions are worth knowing, because each one is where this could have
gone wrong:

- **G6's `selected` element state IS the selection.** `drag-element` decides
  what a drag moves by asking the graph for it
  (`getElementDataByState('node', 'selected')`), so a set kept anywhere else
  would be a second truth the drag never consults — the ring would say five and
  one would move. It also batches the move, so a group drag is one history
  entry rather than one per node.

- **The ring is painted into the card's own html**, and it had to be. A state
  style paints on a node's KEY SHAPE, and every node here is an `html` node
  whose key shape is a DOM element — the same reason the amber highlight had
  never appeared before `7.3.0`. Selecting with `brush-select` and nothing else
  would have selected correctly and shown **nothing**. The ring is blue and
  drawn OUTSIDE the amber halo, so a node that is both a find match and
  selected wears both; one function composes them (`ring_shadow`), because
  before it each repaint wrote its own flag and erased the other's.

- **The gesture is G6's, the result is an event.** `brush-select` gets an
  `onSelect` that sends `EV_BRUSH_SELECT` with the ids, and the action does the
  work — so a marquee shows up in the `machine` trace like every other action.
  Shift+click is not G6's `click-select` at all: this gclass already owns
  `EV_NODE_CLICK`, and adding a second selection owner outside the FSM is how
  the two end up disagreeing. The band comes from `g6_brush_select_owned.js`,
  a `brush-select` under our own id with ONE half removed: the built-in also
  rewrites the `selected` state of every node and every edge on each canvas
  click, behind the gclass and outside the history pause with which it sets
  and clears the selection — a recorded command whose before and after are
  identical, which is a lit Save on a graph nobody has touched (`7.23.10`).

Panning gives way while **Shift** is held AND while the pointer is on a card
(`drag-canvas` takes an `enable` predicate) — the first because the canvas
would otherwise pan under the rubber band, the second because it would
otherwise pan under the node being dragged. That second half is G6's own
default, and an `enable` REPLACES the default rather than adding to it: while
it was missing, a drag moved the card at twice the pointer and slid the whole
graph underneath it (`7.23.10`).

**Undo, Redo and Save are the history plugin, and it follows the MODE.** It is
installed on entering edition and removed on leaving it — including when
edition is reached through the mode selector on a graph whose data is already
loaded, which is the ordinary way in. Before `7.23.10` it was installed at the
arrival of the last topic of the load and only if the graph was in edition
right then, so that ordinary way left the graph with dead Undo/Redo buttons
and a `history_pause()` nothing answered, while Save still lit on its own.

**A delete says what it takes, whether it is one or twenty.** The Delete key
asks the same question the per-node delete icon asks, built by the same
function: the record's key when there is one, the count when there are more,
and then the two lines that are actually at stake — *N children will be
UNLINKED, not deleted* and *it will be detached from M parents* — where over a
set the numbers are the sums. These views delete with `force`, so an operator
pressing Delete over twelve cards has to read eleven detached children, not
"are you sure". It needs no new keys: the sentence is the one `7.10.0` already
defined. The question has no icon to hang off, so it is asked in the middle of
the graph it is about.

**A marquee selects, it does not open.** Even when it encloses exactly one
node, the handles and ports stay away: `_selected_node_id` means *the node
opened for editing*, and only a click sets it. Everything that hangs off a
single node reads that field, so a multiple selection puts all of it away by
construction rather than by a check in twenty places.

### Finding a node in the graph

`C_YUI_TREEDB_GRAPH` carries a find box in the middle of its toolbar. It
matches the term against the node's **label**, its id and its topic name, and
puts every match **on screen** in the same amber `active` state the topic focus
uses. It changes nothing else: no group is opened, no layout runs, the camera
does not move. Emptying the box takes the amber off and leaves the graph
exactly as it was.

Details that are not decoration:

- it **only looks** (since `7.23.158`). It used to search the whole treedb and
  unfold a page of the matches it found, so every keystroke re-laid the graph
  out, and the groups it opened stayed open when the box was cleared. Opening
  up to a topic is the legend's focus button, which still searches the whole
  treedb and unfolds what it needs.
- the term **stays live**. It is repainted after every change of what is on
  screen (a group opened by hand, a fold level, a refresh, a hidden topic), so
  newly shown matches arrive lit and the count follows the screen.
- **Enter** centres the next lit card, **Shift+Enter** the previous one, in
  reading order (top to bottom, then left to right). That is the one camera
  move of the find, and the reader asks for it. The count then reads `k/N`.
- it matches the **label**, not only the id. On a topic keyed by `rowid`,
  `uuid` or `qualified` the id is a counter or a path and the name a human
  knows the record by lives in a secondary key — the same reason `node_label()`
  exists.
- it **says how many** it found, and how many more it did NOT light:
  `12 matches (+513 not shown, +40 in hidden topics)`. A graph with no amber
  looks identical whether nothing matched or the matches are folded away, so
  the count is shown next to the box (hidden while the box is empty; a typed
  term that matches nothing shows `0`, which is an answer).

The find and the topic focus **share the highlight**: starting one clears the
other (a topic focus also empties the box). Two amber sets at once would say
nothing about either.

The highlight is painted **into the card's own html**, not with G6's `active`
element state. That state is an amber `stroke` + `halo`, both properties of a
node's KEY SHAPE — and every node here is an `html` node, whose key shape is a
DOM element. There was nothing for either property to paint on, so the amber
had never appeared, for the topic focus either. Only the cards whose state
changes are repainted, and a theme switch carries the highlight across (it
rebuilds every card, and rebuilding them without it would clear what is on
screen).

Wiring: the box sends `EV_FIND_NODES {text}` to the view, and Enter sends
`EV_FIND_NEXT {back}`; the view forwards both to `C_G6_NODES_TREE`. The graph
answers `EV_FIND_RESULT {term, matches, folded_matches, hidden_matches,
current}`, which the view declares like every other event its child publishes.
Consumer i18n keys: `matches` (counted), `not shown`, `hidden topics`,
`find on screen` (the box's title and name).

### The graph opens FOLDED, like a JSON viewer

A treedb drawn whole is a pile. A site with two hundred devices was a **row of
two hundred cards** under one parent, the edges to them a band of parallel
lines, and a treedb of several thousand records took every one of them
through a DOM card before the first pixel appeared. So the graph now reads the
treedb the way a JSON viewer reads a document: **a tree by its hooks**, opened
a level or two, with a count on every cut.

- **Every record is fetched, only the visible ones become G6 nodes.** The
  arithmetic lives in `treedb_fold_model.js` (pure, no G6, tested): the roots
  are the records with no drawable parent, a node's children are the records
  whose fkey names it through a hook, and a node is visible when a visible
  parent shows it or it is a shown root — the **union**, so a device that hangs
  from its site AND its owner is drawn once, under whichever opened
  first, and folding one of the two leaves it where the other shows it.
- **`expand_depth`** (default `1` since `7.23.142`, `2` before) is how much
  opens on load until the reader steps: the roots alone. **`fold_page_size`** (default `24`) is how many children of
  one hook are shown at a time; the rest is a **`+N` chip** at the end of the
  page that opens the next one. Both are attrs of `C_YUI_TREEDB_GRAPH`,
  forwarded to the engine — and since `7.23.93` so are the seven the engine
  had always had and no host could reach, because this view is what creates
  the engine and an option it does not forward is an option that does not
  exist: **`minimap_min_nodes`** (default `10` since `7.31.2`, `30` before), **`with_gridline`**,
  **`with_fullscreen`**, **`with_toolbar`**, **`toolbar_position`**
  (`right-top`), **`confirm_delete_node`** and **`confirm_unlink_edge`**. The
  defaults repeat the engine's, so a host that says nothing gets what it got
  before.
- **A pill per hook on the card** — `▸ devices 200` folded, `▾ devices 24/200`
  open on a page — in the colour of the child topic, the same colour its hook
  port wears. Tapping it opens or folds that hook, and the card stays where it
  was on screen while the layout moves everything else (`yui_graph_place_at`).
  The pills are inside the card's `innerHTML`, so their click is delegated from
  the container in the capture phase over four event types, exactly as the
  JSON graph's fold handles are — G6 never reads the DOM `click`, it builds its
  own from the pointer pair.
- **The toolbar's fold STEPPER** (since `7.23.141`; it replaced the *expand
  all* / *collapse all* pair): `▸` · **`sites level 2/5`** · `▾`. It walks the
  **main tree** one level at a time, the way the frontend view opens one level
  per press: level 1 is the main topic's roots (and the loose records the
  reader asked to see), each `▾` opens the next level through every topic that
  is not hidden, each `▸` folds the deepest one. The readout says what the two
  buttons act on — the main topic's swatch and name (data, never translated;
  gone on a phone, the numbers stay) and `level N/M` — the WORD as well as the
  numbers, because the legend chip under it says `sites 2/5` too and there it
  means records on screen — and a button is disabled at either end. **A level is a floor, not a picture**: stepping down
  opens only what is folded above the new level and keeps the pages and pills
  already open; stepping up folds from the new level down and touches nothing
  above it. A topic the schema does not tie to the main one is a tree of its
  own, has no level, and is opened by its pills. The level is the reader's,
  per treedb: `fold_level` is `SDF_PERSIST` on `C_YUI_TREEDB_GRAPH`, handed to
  the engine on creation (`0` = never stepped = `expand_depth`), so a reload
  or a *refresh* opens where it was left. The old pair opened every hook of the
  treedb at once — the pile, on purpose, which on a treedb of thousands nobody
  reads — and closing threw away everything the reader had opened.
  **It does not move the zoom** (since `7.23.78`): a fold is not a reason to
  change the scale the reader chose. The camera holds the anchor still when
  there is one, else the first root.
- **`dagre` reads LEFT TO RIGHT** now, with explicit `nodesep`/`ranksep`: the
  children of a node are a column beside it and the graph reads like a file
  tree. The ports move to the sides with it (fkeys on the left edge, hooks
  spread along the right one) and the edges are horizontal beziers;
  `antv-dagre` keeps the top-down reading, so the layout picker is also the
  direction picker. A layout change turns the ports of every card in place.
- **The find and the topic focus search the RECORDS**, not the cards, and open
  the path down to what they find. The find reveals at most one **page** of
  hidden matches (a single letter matches half the treedb); the count reported
  is of all of them. The topic focus depends on who asks: a click on the
  **legend** reveals the **whole topic** (`reveal: "all"` on
  `EV_SET_FOCUS_TOPIC`) — *show me these* means all of them — while the graph's
  per-topic **route** (`.../graph/devices` is a focus on `devices`) gets one
  page, because it lands on every load, and revealing a whole topic there
  opened hundreds of groups of a treedb of several thousand records before
  anybody had touched anything.
- **Edition and the saved geometry are untouched by folding.** Only the cards
  on screen are read when the graph is saved; a folded card keeps the entry it
  had in `__graphs__`. A card on its default size grows by the pill row when it
  has pills and shrinks back when it has none; a saved size is the owner's and
  is left alone. The `+N` chips are not records: they are skipped by save,
  resize-all, select-all and the minimap's blocks.

One consumer key came with it: `show more`, the chip's tooltip.

### Layouts: what G6 offers, and the two made for a treedb

What a treedb graph IS, once folded: a **forest read top to bottom**. A main
topic is a tree (sites: country, region, campus), the other topics hang
from its nodes through hooks, a record may hang from two parents of two
topics (a device from its site AND its owner), and every visible node was
reached from a root. Tens to a few hundred cards on screen, never the store.

G6 5.1 registers these layouts, and this is how each meets that shape:

| layout | what it does | for a treedb |
|---|---|---|
| `dagre` / `antv-dagre` | layered DAG: longest-path ranks, crossing minimisation, one direction | the right reading (LR); but the crossing heuristic **reorders the siblings on every run** — open one hook and the column next to it shuffles — and it is the one thing that takes time on a big expansion |
| `compact-box`, `indented`, `dendrogram`, `mindmap` | @antv/hierarchy tree layouts | the shape wanted, but G6 runs them on a tree it **builds from the edges** (`createTreeStructure`): a node with two parents lands under whichever parent the builder met first, unstably |
| `radial` | MDS on graph distances from a focus node, a ring per depth, overlaps pushed apart afterwards | the right idea — a site with a hundred devices is a **fan**, not a column — but the ring radius is one it is TOLD: twenty cards of 172px on a ring of radius 200 have 52px each and pile up. Tried, and replaced by our own (below) |
| `force`, `d3-force`, `force-atlas2`, `fruchterman` | physics | scatter a tree: the pile with springs. `d3-force` and `force-atlas2` stay in the picker for the rare flat treedb |
| `circular`, `concentric`, `grid`, `mds`, `random` | rings, rings by degree, a grid, projection, noise | none knows a parent from a child |
| `combo-combined`, `fishbone` | combos / cause-effect | not this data |

So two of our own, in `treedb_layout.js` (pure, tested), registered as G6
layouts by two thin adapters in `c_g6_nodes_tree.js`:

- **`treedb-tree`** — the classic tidy tree, **top to bottom**. A row per
  depth as tall as its tallest card, a node centred over the block of its
  children, siblings side by side with `nodesep`. **The default** for a
  treedb nobody has arranged (was `dagre`). It reads down because down is
  where a tree has room: a site with a hundred devices is a wide row, not a
  column beside a card — and read right (as it did until `7.23.74`) it was
  `dagre` with the siblings held still, which nobody could tell apart. The
  algorithm is written once, left to right; the top-down tree is the same
  tree fed transposed cards and read back transposed (`direction: "LR"`
  keeps the other reading for a host that wants it). The outline that shipped
  beside it (`treedb-outline`, one row per node) was removed in `7.23.75`: a
  list that indents is a JSON viewer, and this library already has one.
- **`radial`** (`treedb-radial`) — the root in the middle, a ring per depth,
  every subtree an angular **sector** proportional to its leaves, and the
  radius of each ring the largest of three: one `ranksep` out from the ring
  before, the length its cards need side by side, and (since `7.23.84`) far
  enough for each card to clear the one it HANGS FROM — `ranksep` is a step
  between CENTRES, so 180 between two cards that reach ~95 each way is two
  cards touching, where the tidy tree's `ranksep` is a gap between COLUMNS
  and a column carries its own width. A fan that cannot overlap by
  construction, across the ring or along the radius; several roots share the
  circle around an empty centre.

**Elbow edges** (`7.23.149`) are an option of the edges, not a layout: the
toolbar's `GRAPH_EDGE_ELBOW` toggle sets `edge_shape` to `elbow`, and every
edge goes straight out of the parent's port to the channel half way to the
child, along it, and straight into the child's port — mxGraph's tree routing.
The children of one hook share a row and a port, so they share the channel
and read as one bus. The two edge types (`treedb-elbow-v` / `-h`) subclass
G6's `Polyline` and compute the elbow from the ports on every draw, so
dragging, folding and relayout need nothing else. It follows the reading
direction, and a layout with no rows (`rowless_layouts`: `radial`,
`d3-force`, `force-atlas2`) keeps the curve, with the toggle disabled.
`edge_shape` is `SDF_PERSIST` on `C_YUI_TREEDB_GRAPH`, a preference per
treedb like `node_labels`. Consumer key: `elbow edges`.

Two cases are not a channel (`7.23.150`, `treedb_elbow.js`, pure and
tested). An elbow that does not run **forward** — the target above its
source or in the same row, which one edge of every reciprocal pair is —
goes **round** the two cards instead of through them: a short run out of its
port, along the outside of both, and in from the other port's own side. And
the edges joining the **same two cards**, either way round, take **lanes**
10px apart in the order they were made (0, +1, −1…), so a new one never
moves the ones already drawn; a detour on a negative lane goes round the
left.

And no elbow crosses a card (`7.23.151`). Each is tried simple first — the
channel, or the detour round its two cards — and only when that line crosses
a card is it **routed**: out of its port, the shortest way along the gaps
between the cards, and in. It is our own orthogonal search on a sparse grid
(the lines of the cards' borders, grown by a 12px clearance that grows with
the lane, plus the two ends; a turn costs 40px of line), over the cards within
400px first and all of them if that finds no way; with no way at all the
simple elbow stays. A parent and the row of children under it keep their bus;
what gets routed is a detour with a third card in its way, an edge dropping
several rows, an edge between two cards of one row. Since `7.23.152` a node is
measured **whole** — card, ports and label — so a line keeps clear of the
ports as well; the edge's own ports stick out of its own cards, so its first
and last segments are not tested against their own box. G6's `shortest-path`
router is not used: it is not exported, it
falls back in silence to a route that crosses cards, and it rewrites its
module defaults with every config it is given.

Both take the **same spanning tree**, chosen deterministically: roots are the
nodes with no incoming edge, in node order; a node belongs to the **first
parent that reaches it** in a breadth-first walk (a device under its site
or under its owner, whichever the walk meets first) and its other links are
drawn as edges across the tree; the children of a node are ordered by the
**hook they hang from** (the parent's port order — the schema's column order)
and then by node order (record order, the pages' order); a cycle nothing
reaches gets a root. Consequences that dagre cannot give: O(n), no crossing
heuristic, and **opening a hook moves nothing that is not under or beside
it** — the cards keep their order, the eye keeps its place, and the `+N` chip
sits at the end of its own hook's children. The hook rank comes from the
edge's `sourcePort` looked up in the parent's port keys — carried in the
node's `data.port_keys`, because a CLOSED node (below) has no ports on its
style and its children still sit in schema order — so the adapter needs no
model, only the G6 data.

The walks are **iterative**, not recursive: a self-referent hook (a site
inside a site inside a site) is as deep as the store says, and the stack is
not. A 20000-node chain is a test.

### The three views of a record: card, pill, figure

A card is 172×96 px with its ports, and a graph of a few hundred of them is
readable card by card and unreadable as a whole: at the zoom that fits it on
screen every card is a smudge. Since `7.23.82` a record has **three views**
(`node_mode`), the same three the gobj tree view offers as `Vertical` /
`Vertical compact`:

- **`expanded`** — the card, with its name, its pills and its **ports**. The
  view a hook is opened from, and the only one a size can be edited in.
- **`compact`** — a one-line **pill** with the name inside, the tint and the
  border of the topic, and small ports (radius 6) on its edges, so a link can
  still be drawn. The same one-line chip a leaf record already is, at the
  tier's width (200 / 180 / 160 px). No pills.
- **`shape`** — a **figure** of the topic's colour, no ports, no text: the
  topology and nothing else. A native G6 node — a **circle** by default
  (since `7.23.133`; a square until then), or a square (rounded `rect`),
  diamond, triangle, hexagon or star — in the outline the card and the pill
  wear (1, or the width chosen; it was a floor of 2) — so the focus, the
  selection and the anchor are its own stroke and halo. The three tiers keep their
  order of size (32 / 28 / 22), the structural tier its dashed border. The
  figure is chosen in the **node properties** popover (`shape`, with the
  popover's own scope: this node, the topic, every node), remembered as the
  topic's default and saved per node in `__graphs__` as `node_shape`.

**The colours are remembered the same way** (since `7.23.85`): `apply` writes
`fill`, `stroke` and `lineWidth` into the node's entry in `__graphs__` — and
into the topic's defaults for the wider scopes — and the three views read
them back through one `node_paint_of()`, while every repaint takes the colour
from the style the node is wearing rather than from `desc.color`. Before
that, the colour lived on the live style alone, which on an html card is
UNDER the html: the first repaint (a selection, the focus, a theme switch, a
pill appearing) rebuilt that html from the topic's colour and the choice was
gone, and nothing of it ever reached the store. Choosing the topic's own
colour back, with the stroke and line width that go with it, **forgets** the
entry instead of writing it: the palette is assigned by the topics'
ALPHABETICAL order (since `7.23.136`, in the graph and the schema diagram
alike; by the backend's order before, which varies from load to load, so two
topics could swap colours), and adding a topic still shifts it — a colour
written down would freeze today's palette on that card, the trap the sizes
fell into in `7.23.80`.

In the view's toolbar (`C_YUI_TREEDB_GRAPH`), next to the fold pair: three
push buttons in one group — a card, a line, a figure — the pressed one being
the view that is on (`full` / `compact` / `shape`, persisted as `node_mode`;
a change lays the graph out again, because a figure and a card do not take
the same room; buttons and not a select since `7.23.83`, because a view is
picked at a glance and a closed list says nothing until it is opened) and a
labels toggle (`node_labels`, the name under each figure,
enabled in the `shape` view only — nothing moves, the label hangs outside the
figure and the layout measures the figure).

And **one node against the rule**: a double click expands a pill or a figure
into its card, and collapses a card into a pill; the node's context menu
(`expand node` / `collapse node`) does the same, which is the door a finger
has to it. The node holds still on screen while the rest makes room, as a
fold does. A change of the view forgets these exceptions. The `+N` chip
follows the shape of the card it continues: full beside a card, small beside
a pill or a figure. Consumer i18n keys: `nodes`, `full`, `compact`, `shape`,
`node labels`, `expand node`, `collapse node`, and the figures `square`,
`circle`, `diamond`, `triangle`, `hexagon`, `star`.

The ports of an open card grew with this (radius 14 on a card, 8 on a chip
since `7.23.79`; 10 / 5 in `7.23.75`, 2 px stroke): they are what a link is
drawn from and what a resize takes hold of, and at radius 6 with a hairline
nobody could tell they were either.

**A size nobody chose is not saved** (since `7.23.80`). `Save` collects the
geometry of every card into `__graphs__`, and it used to write the SIZE and
the port radius of every card too — so every Save froze the library's size of
the day into the treedb, and a later default (the bigger ports above) reached
no saved treedb: the same trap as the invented cascade coordinates, for the
size. A card on its tier's default now saves its position and nothing else;
a closed node saves no size at all (a square is not the card's size), its
entry keeps what it had.

**A Save that does not land is written again** (since `7.25.15`). `Save`
writes one `__graphs__` record per topic that changed, and nothing answers such
a write when it lands, so the engine takes it for granted when it leaves. A
refused one was recorded as saved all the same: the next Save found nothing to
write, and the arrangement was never stored. Now the host (`C_YUI_TREEDB_GRAPH`)
tells the engine every way the write can fail -- the backend answers an error
(shown as before), the transport refuses the command, or there is no session
(the write is not sent) -- with `EV_GRAPHS_WRITE_REFUSED {topic}`. The engine
forgets what it believed the backend holds for that topic
(`forget_refused_graphs_write()` in `graph_save_plan.js`), logs a warning and
lights Save again, so the next Save writes the topic. A host of its own that
hosts `C_G6_NODES_TREE` sends the same event when its write of `__graphs__`
fails:

```js
// in the host, when the answer to its update-node of __graphs__ is an error
gobj_send_event(engine, "EV_GRAPHS_WRITE_REFUSED", {topic: record.topic}, gobj);
```

**A refused write stays OWED until a Save writes it** (since `7.25.16`). In
`7.25.15` the Save lit by the refusal went dark again at the next repaint of
the history buttons -- they decide the Save from `history.canUndo()`, and they
run on every history change, every change of mode and every redraw of the
theme -- and a refusal heard in reading was never shown. The engine now keeps
the topic as owed: the Save stays lit while one is, in edition and on entering
it; the Save that writes the topic again pays it, a reload of the data
forgets it (the view holds what the backend holds), and so does an ECHO of the
topic's `__graphs__` record (since `7.25.19`): the echo is what the backend
holds, taken as shown and as saved, so nothing is owed any more. Before, a
refused Save #1 answered after Save #2's echo -- or another browser saving the
topic -- left the Save lit with nothing to write until a reload.

```js
gobj_send_event(engine, "EV_GRAPHS_WRITE_REFUSED", {topic: "users"}, host);  // Save lit
// ... a node moved and moved back (nothing to undo): Save still lit
gobj_send_event(engine, "EV_SAVE_GRAPH", {}, engine);  // writes users; Save dark
```

**The refusal reaches the engine through the real transports** (since
`7.25.17`). The answer of a command carries back only the request's
`__md_command__`, as its `command_stack` frame -- `C_IEVENT_CLI` and gui_agent's
`C_AGENT_TREEDB_LINK` both do, and neither echoes the request's `record`. The
host read the topic from that `record`, found none, logged *"a refused
__graphs__ write names no topic"* and never told the engine: the 7.25.15 fix
worked only in a test whose fake transport echoed the whole request. The host
now puts the topic in the echo it asks for:

```js
kw.__md_command__ = {topic_name: "__graphs__", graph_topic: "users", graphs_load: 3};
// the answer: __md_iev__.command_stack[0].kw === that echo, and nothing else
```

**A refusal belongs to the LOAD its write was sent from** (since `7.25.20`).
"A reload forgets it" held only for a refusal that arrived BEFORE the reload:
one answered after it was applied to the fresh load -- Save, Refresh, then the
refusal lands -- and lit Save over nothing changed, and pressing it wrote a
record identical to what the backend holds. The engine now counts its loads
(each `EV_CLEAR_DATA` starts one) and puts the number in every `EV_UPDATE_NODE`
of `__graphs__` as `graphs_load`; the host echoes it in `__md_command__` and
hands it back with `EV_GRAPHS_WRITE_REFUSED {topic, graphs_load}`. A refusal of
an earlier load is logged as a warning and ignored. A host that sends no
`graphs_load` is taken at its word, as before:

```js
// in the host: the engine's load, from the EV_UPDATE_NODE it published
gobj_send_event(engine, "EV_GRAPHS_WRITE_REFUSED",
    {topic: record.topic, graphs_load: kw.graphs_load}, gobj);
```

**A `__graphs__` create echo moves only its own topic** (since `7.25.20`), as
an update echo has since `7.25.19` (`apply_graphs_echo()`). The first record of
a topic's arrangement -- from this browser or another -- rebuilt the saved
copies of EVERY topic from the live objects the view arranges in place, so an
unsaved change of another topic (a look reset in edition, say) counted as saved
and the next Save did not write it.

**Every saved look has a way back, in the context menu** (since `7.23.134`,
replacing `reset sizes` / `reset topic sizes`). In edition, the node, the port
and the edge menus each offer three resets — this one, its kind (`reset topic
nodes`, `reset topic ports`, `reset same type edges`, the scopes of their
properties popovers) and `reset all …` — and a reset FORGETS the saved value,
the element's own and the defaults of its scope, so the library's default
comes back on the spot and Save writes the cleared entries. The node reset is
offered in every view and forgets size, colours, line width and figure; the
ports have their own (shape and radius); no reset moves a node. Consumer i18n
keys: `reset node`, `reset topic nodes`, `reset all nodes`, `reset port`,
`reset topic ports`, `reset all ports`, `reset edge`, `reset same type edges`,
`reset all edges`.

**An edge is saved only where it differs from what it INHERITS** (since
`7.23.134`): its hook's default in the parent topic, else the topic's, else the
library's. It used to be "any line width but 2", and the library's width for an
edge between two topics is 1.6, so every Save froze every such edge with its
width and its theme's colour — a theme toggle no longer re-themed it after a
reload. `reset all edges` clears what the old Save froze.

**The browser's own menu never opens over the graph** (since `7.23.133`): G6's
context-menu plugin cancels the event `@antv/g` synthesises from `pointerdown`,
not the DOM's `contextmenu`, so the container cancels that one (a popover's form
field keeps it, for paste). An edge has a menu in edition (`edge properties`,
`unlink`).

**The rest of the 7.23.133–7.23.140 round, in one place:**

- **The legend keeps its order** (`7.23.135`): its chips are alphabetical,
  always, and the main topic takes no seat of its own (its gold star and bold
  name tell it apart) — starring a topic no longer moves the strip.
- **Never a blank viewport** (`7.23.137`). A camera is saved by the node
  nearest the middle of the viewport (or the anchor), a saved camera whose
  pixel is off screen is not restored, and after any placement — a restore, a
  refresh or a global fold holding a node still, a saved arrangement opened
  with no camera — a viewport with no node in it is fitted. It used to save
  the first root of the tree wherever it was, and a reload whose layout moved
  by a hair showed the tree in the minimap and nothing in the view.
- **The toolbar in three parts** (`7.23.137`): left, how the graph is built
  (layout, operation mode); center, how it is shown (fold pair, node views);
  right, what it is asked (find, refresh, raw json).
- **The topics view opens the graph as it was left** (`7.23.138`–`7.23.140`).
  `C_YUI_TREEDB_TOPICS` has a `graph` button left of `raw json`, in the
  landing and with a topic open; its route is `card_action_routes.graph`
  without its `/{topic}`, and its click navigates to
  `yui_shell_last_route_under()` of that route, so a focused topic
  (`<graph>/<topic>`) comes back with it. The cards dropped their graph icon
  — its topic segment was a focus, laid over whatever the reader had left —
  and show instead, from the desc with no request, the topic's version, its
  number of columns, the topics it hangs from (`↑ parents`) and the ones
  hanging from it (`↓ children`).

**A port has a shape, and its own properties popover** (since `7.23.81`).
G6 draws every port as a circle — `drawPortShapes` upserts a `Circle` and
nothing in the port style says otherwise — so a record's card is now a node
of its own, `treedb-card` (G6's html node with `drawPortShapes` overridden),
where a port's `shape` picks the G shape by the names G6 registers itself:
`circle`, `square`, `diamond`, `triangle`. `r` stays the one size (the
half-side of the square, the half-diagonal of the diamond), and the hit test,
the resize handles and the edge's landing point read `r` and none of them care
about the outline; the HIT TEST does, since `7.23.84` — a circle around a
diamond answers for the air off its corners while missing the middle of its
edges — so the distance ranks two overlapping ports and the shape says which
are in the running. A selected port shows a gear beside it, as the node does
(under the link icon on an fkey); it opens the **port properties** popover —
shape, radius, and the scope: *this port*, *the same port of every card of
the topic* (the hook or fkey column), or *every port there is* — with a live
preview on the port and a cancel that puts it back — and since `7.23.84` any
other way out puts it back too: the undo is kept beside the popover and run
by whoever hides it (a click on the canvas, the icon pressed again, the
element going away), because a preview is not the reader's answer until
`apply` is pressed. The same for the node and edge popovers. The choice is
remembered
as the topic's default (`port_shapes[key]` / `port_shape`, beside
`port_sizes` / `portR`), so a card that arrives later is born with it, and
saved per node in `__graphs__` as `port_shapes`. On a touch screen the port's
context menu has the same entry. The `+N` chip stays an `html` node.
Consumer i18n keys: `port properties`, `shape`, `circle`, `square`, `diamond`,
`triangle`, `radius`, `this port`, `same port in topic`, `all ports` — and
the node and edge popovers' own labels, which had no key at all (`apply to`,
`fill color`, `stroke color`, `line width`, `color`, `create`), so they
rendered in English in every language.

### The legend is the graph's layer control

The legend strip under the toolbar is **always there** now (the *Legend*
button is gone), and it is not a colour key: it is where the reader decides
**what the tree is made of**. One chip per topic — swatch, name, `visible/total`
— with a small target for each thing it can do, so a finger lands on one of
them:

| control | what it does |
|---|---|
| the chip body | **show / hide** the topic. A hidden topic leaves the MODEL, not just the drawing: no card, no pill counts it, no edge reaches it, and whatever hung from it alone has no parent any more. The name is struck through and the count is the total. |
| `★` / `☆` | the **main topic**: the trunk the tree hangs from, always a **hierarchical** topic (hooked to itself); the hollow star appears only on the other hierarchical topics, and only when there are two or more (`7.23.142`). Filled on the main one (a mark, not a button — the main topic cannot be hidden, because hiding the trunk turns everything into roots, which is the pile); hollow on the others, where it moves the star. |
| `+N` | the topic's **loose records**: the ones that should hang from the main tree and do not (a device with no site). Counted here, shown only on request. |
| `⌖` | **highlight** the topic — the focus, with `reveal: "all"`. |

**Only a HIERARCHICAL topic can be the main one** (since `7.23.142`): a topic
hooked to ITSELF — sites inside sites, groups inside groups, roles inside
roles (`fold_is_hierarchical()`). A topic that only reaches OTHER topics is a
list with children, and the old rule (*the topic whose hooks reach the most
others*) drew the agent's treedb from `yunos` instead of `realms`. In order:

1. the reader's pick (the star), if it is hierarchical — a saved pick the rule
   refuses is ignored;
2. the topic the schema **marks**, `main_topic: true` on the topic, sent in the
   desc by SDK 7.19+ (`tranger2_topic_desc()`); the schema allows one, and only
   on a topic hooked to itself;
3. the hierarchical topic that reaches the most other topics, schema order
   breaking a tie.

A treedb of the SDK has one hierarchical topic at most (`roles` in the
authorization treedb, `realms` in the agent's, `client_groups` in the MQTT
broker's; the controlcenter's has none), so the mark only has something to
decide once a schema grows a second one. A treedb with
no topic hooked to itself has no trunk, and every topic is a tree of its own.

(Not the engine's card tier: a topic with hooks AND fkeys is an `entity` card
— it was called `hierarchical` until `7.23.142` — and that only sizes a card.)

What the main topic governs, in `treedb_fold_model.js`:

- its parentless records are the **roots**;
- a parentless record of a topic the schema hangs from it (`linked`: reached
  from the main topic by following hooks) is **loose**, not a root — it is
  counted per topic and drawn only when its `+N` is on;
- a topic the schema does not tie to the main one is its own tree, with its
  own roots, as before.

So *sites with their devices and nothing else* is hiding `notes` and
`owners`; *devices by owner* is hiding `sites` and `notes`, and the owners
tree is drawn on its own. Each combination is a user preference **per
treedb**: `hidden_topics`, `main_topic` and `loose_topics` are `SDF_PERSIST`
attrs of `C_YUI_TREEDB_GRAPH`, saved under the view's name, and both hosts
name the view after the treedb.

Three edges of it: the URL wins over the strip (a route that lands on a hidden
topic shows it first, or it would highlight nothing and say nothing about
why); the find searches hidden topics too and counts them apart (`3 matches
(+2 in hidden topics)`), because `0` alone reads as *does not exist* when it
means *is hidden*; and moving the star reopens the tree at the reader's fold
level, counted from the new roots, since other roots are another tree.

Wiring: the engine publishes `EV_LEGEND_STATE` after every reconcile — one
entry per topic (hidden ones included) with colour, total, visible, loose and
flags, plus the main topic and `fold: {topic, level, levels}` for the toolbar's
stepper — and the view paints the strip and the stepper from that and nothing
else. A reconcile is not one per change of the data (7.33.2+): the records
created, updated and deleted before a reconcile starts are all in that one,
which the engine asks for with an event posted to itself
(`EV_RECONCILE_FOLD`, internal), so a burst of a hundred events of the
backend publishes `EV_LEGEND_STATE` two or three times, not a hundred. A step is `EV_EXPAND_LEVEL` / `EV_COLLAPSE_LEVEL` (internal); the view
persists `fold_level` and forwards `EV_SET_FOLD_LEVEL {level}` (the engine's
`EV_EXPAND_ALL` / `EV_COLLAPSE_ALL` are gone). Stepper keys: `expand one
level`, `collapse one level`, `fold level`, `level`. The strip's clicks are `EV_LEGEND_TOPIC {topic, action}` with
`action` one of `toggle`, `main`, `loose`, `focus`; the view persists and
forwards them as `EV_SET_HIDDEN_TOPICS`, `EV_SET_MAIN_TOPIC`,
`EV_SET_LOOSE_TOPICS`. Consumer i18n keys: `show topic`, `hide topic`,
`main topic`, `highlight topic`, `loose records`, `hidden topics`; `legend`
is no longer used.

**The layout select has a stepper beside it** (`7.23.146`): ↑ and ↓
(`yi-arrow-up` / `yi-arrow-down` since `7.23.147`, a shafted arrow steps a
sequence; the fold stepper's level buttons are tree boxes, `yi-square-minus`
/ `yi-square-plus`) step to
the layout before or after the current one, in the order the engine offers
them (`layout_names`), without opening the list. Layouts are picked by trying
them one after another, and a list closes on every pick. The stepper reads the
layout the engine is USING (its `layout` attr, which `auto_layout` can set),
not the persisted choice, and disables the button at each end of the list. A
press is `EV_STEP_LAYOUT {step}` (internal), which sends `EV_SET_LAYOUT` with
the neighbour. Consumer i18n keys: `previous layout`, `next layout`.

**The main topic's chip is not a disabled button** (`7.23.88`): it cannot be
hidden, so its body is a `div` wearing the `.button` skin — bold, at full
strength, with a gold star — and not a toggle painted at Bulma's half
opacity, which is what made the trunk of the tree the weakest chip of the
strip. The star takes `--bulma-warning-on-scheme` and not `--bulma-warning`:
the raw brand gold is 1.75:1 on a light ground. The count dropped
`has-text-grey` (3.86:1 in dark) for the chip's own colour at 80%, and the
chips dropped `is-small`: the strip scrolls sideways, so it never had to fit
a chip per topic on one row.

**The strip is repainted on a language change** (`7.23.84`): its chips are
drawn on `EV_LEGEND_STATE`, which arrives after a reconcile and not when the
language changes, and a chip's title says an ACTION that depends on the
state — so the view subscribes to the shell's `EV_LANGUAGE_CHANGED` and
redraws the strip and the find box's counted line. The keys travel in the
DOM as well (`data-i18n-title`, `data-i18n-aria-label`), so
`refresh_language()` reaches the titles even before the repaint.

### C_YUI_TREEDB_SCHEMA — the treedb drawn the way its `.c` draws it

A landing view that draws a treedb the way its schema literal draws it in ASCII
(`treedb_schema_*.c`, `treedb_system_schema.c`): **one card per topic**,
listing its fields in schema order, and **one edge per hook**, between the row
that declares the hook and the fkey row of the child it names. The **arrowhead
is on the hook**, the way the `.c` draws it and the way the `↖` of the fkey
mark reads: the reference is held by the child and points at its parent. The
edge itself is declared parent → child, which is what ranks the parent to the
left, first, as the literal lists it. Built from the schema `descs` **alone**:
no data, no backend calls. It is the "every
treedb is a graph" rule applied to the schema itself, and an alternate landing
to the topic cards. A node click opens that topic's table through a real hash
navigation, so the graph is a navigation surface rather than a picture.

**A click on an edge lights it** (`7.31.2`): the line in amber, its two cards
ringed with it and the two rows it joins -- the hook of the parent and the fkey
of the child -- washed, so a line says which two fields it ties. A second click
on the same edge, or a click on the canvas, puts it out. The treedb graph
(`C_G6_NODES_TREE`) lights an edge and its two records the same way, except in
`edition`, where a click selects the edge. In both graphs an edge takes a
click some 7px either side of its line (`increasedLineWidthForHitTesting: 14`,
`7.31.3`; G6's default adds 2px to a line a couple of px wide). And the drawing always carries a
**minimap** (bottom left, the library's `yui_graph_minimap.js`), because a
schema of more cards than the screen holds is the usual case.

The marks are the notation of those `.c` literals, so the drawing and the
source read the same:

| Mark | Meaning |
|------|---------|
| `{}` | dict hook — N unique children |
| `[]` | list hook — n not-unique children |
| `()` | a single child |
| `(↖)` | 1 fkey — 1 parent |
| `[↖]` | n fkeys — n parents |
| `{↖}` | N fkeys — N parents |
| `(2)` | a secondary key (`pkey2s`) — the name is bold, like the pkey's |
| `(t)` | the time key (`tkey`) |
| `*` | required |
| `#` | the primary key |

The key marks come first in the mark column, because they change what a record
of the topic is. A field that is a pkey2 and an fkey reads `(2) (↖)`. The
`(t)` mark is new to the notation, and the legends of the `.c` literals carry
it too. For example, `binaries.version` in `treedb_yuneta_agent` is declared
like this:

```C
'topic_name': 'binaries',
'pkey': 'id',
'tkey': '',
'pkey2s': 'version',
```

and its card draws the row `version (2)`. An empty `tkey` marks no field.

The topic cards (`C_YUI_TREEDB_TOPICS`) are in alphabetical order, and so
are its tabs (7.32.0+). The system topics (`__*__`) come first. The topic
cards and the topic-info panel say the same keys. A card of a topic with `pkey2s` has a `pkey2s` line under its version and
column count. The info panel always has a `tkey` row, which says *append time*
when the topic has none, a `pkey2s` row when the topic has secondary keys, and
`system` by the flag names (`sf_string_key`), not by the number. In its column
table, the *key* cell of a key field says `pkey`, `pkey2` or `tkey`.

`dict` and `object` are one shape and `list` and `array` are another, exactly
as tr_treedb's hook/fkey switches treat them. A self-referent hook (a tree)
draws as a loop.

**Not to be confused with the node graph** (`C_G6_NODES_TREE`, hosted by
`C_YUI_TREEDB_GRAPH`), which draws the **records**. On a treedb whose records
are schemas — `treedb_system_schema` — that one draws a box per column,
hundreds of them, each labelled by a pkey that is a rowid: a correct picture of
the storage and an unreadable picture of the schema. This view answers the
schema question; that one answers the data question.

The demo `test-app/schema.html` mounts it alone against the real yuneta agent
schema, so the drawing can be held against the ASCII one in its `.c`.

**Its camera is the family's** (since `7.23.160`). It has a toolbar with the
`yui_graph_camera.js` cluster (zoom in, zoom out, the readout, fit, `1:1`), and
it takes the wheel the same way as the other graphs: the wheel **scrolls**,
Ctrl + wheel zooms, and a pinch zooms on a touch screen. This is true over the
cards too, through `yui_graph_forward_wheel()`: the cards cover most of this
drawing, and without it the wheel worked only in the gaps. It still never fits
itself when it appears; fit is a button. The toolbar buttons fire
`EV_ZOOM_IN`, `EV_ZOOM_OUT`, `EV_ZOOM_RESET` and `EV_CENTER` to the view
itself, so a host declares nothing. `wide` (default `40px`) sets the button
height.

**Contract:**

- Attributes: `subscriber`, `descs` (`{topic_name: desc}`, the schema),
  `node_route` (a hash-route template carrying a `{topic}` placeholder, e.g.
  `#/topics/db/<sel>/{topic}` — a node click resolves it and navigates),
  `system` (include the `__*__` system topics too, default `false`),
  `$container` (mounted by the parent).
- Events: `EV_SHOW`, `EV_REBUILD`, `EV_THEME` (restyle — it repaints the G6
  graph in place, preserving the user's zoom/pan), plus `EV_NODE_CLICK`, which
  a node click sends into the FSM. **With a `node_route` the click IS a
  navigation** and this view makes it. **Without one the click is dropped,
  unless the host asked for it with `with_node_click`** — then it is published
  as `{topic}`, for a host that draws the same picture inside its own screens
  and opens the topic in place, with no hash involved. That host must declare
  `EV_NODE_CLICK` in its own FSM, as with every event a child publishes, which
  is exactly why it is opt-in: the CHILD subscription model subscribes a host
  to ALL of this view's events, so publishing one unasked turns a click into
  "Event NOT DEFINED in state" underneath a host that never wanted it. Since
  6.1.2 (6.1.0 and 6.1.1 published it unconditionally).

Barrel-exported and public from 4.0.0. Renders with `@antv/g6`; the cards are
HTML nodes carrying their own inline colours, so a theme switch repaints them in
place (no CSS of its own).

### C_YUI_SCHEMA_EDITOR — a schema edited as a schema

Every schema a yuno holds lives in its `treedb_system_schema`, stored as data
in three flat topics linked by fkeys: `treedbs` → `topics` → `cols`. That is
the right **storage** and it is not a **screen**. Opened with the ordinary
topic editor, adding one column to one topic means finding it in a table
holding every column of every topic of every treedb the yuno has, composing the
parent fkey by hand, and remembering to raise a `topic_version` that nothing
asks about.

This view puts the schema back together and edits that: **treedb → topics →
columns**, each in its declared `order`, with the storage composed underneath —
the qualified id, the fkey to the parent, the place among the siblings, and the
versions that publish the change.

**An edit here is a draft** (7.23.196, with SDK 7.25.0). A write moves
no version and reaches no treedb. The HOST publishes it with `C_TREEDB`'s
`save-schema`, which raises the `topic_version` of each topic that changed
(the one that regenerates `topic_cols.json`) and the `schema_version` (the one
that makes the schema file win over the literal), once, and puts it in use with
`apply-schema` and a restart of the owning yuno. Until 7.23.195 every write
here raised both numbers, so an edit half made was already the schema of the
next start. The topic list marks what this session wrote and has not saved,
and the column screen says so in a banner; an `EV_REFRESH` -- the view's own
Refresh button, or a host that sends one after a save -- forgets the drafts this
session wrote, and the host's `EV_DRAFTS` replaces what it said before. The
export (C literal and JSON) warns while there are drafts: the literal carries
the versions a save publishes. Its two views are two named buttons (`schema as
c source`, `schema as json`, i18n keys the consumer's locales carry), the one
shown pressed.

**A draft survives a reload** (7.25.3). The mark of a write lived in the
session's memory only, so a reload of the page, a reconnect or a refresh of
the model showed no draft while `__system__` still differed from the file in
use. The host tells the editor what IS a draft, from data: `C_TREEDB`'s
`saved-schema` answers `draft_changed` per treedb (yunetas 7.25.3+), and the
host sends it as `EV_DRAFTS`; `drafts_of_saved_answer()` reads the unnamed
answer into the shape the event takes. What the session wrote stays marked;
what the host said is applied again after every reload of the model.

**`EV_DRAFTS` REPLACES what the host said before** (7.25.5). It only added,
and a topic the host had named before a Save stayed a draft after the Save
that published it ("unsaved schema changes" again). The editor keeps the
host's marks apart from its session's writes (`host_draft_ids()`) and swaps
them whole on each `EV_DRAFTS`, so a host sends the COMPLETE set every time —
an empty `{drafts: {}}` included, which is how "nothing is a draft any more"
is said. What `draft_changed` measures is the node's: the draft against the
SAVED schema on a node newer than yunetas 7.25.3, against the file in use on
a 7.25.3 node (where a topic saved and not yet applied is still a draft until
the Apply).

```js
// The host, when its saved-schema answers land (rows = the unnamed answer's data)
import {drafts_of_saved_answer} from "@yuneta/gobj-ui/src/host_drafts.js";
gobj_send_event(editor, "EV_DRAFTS", {drafts: drafts_of_saved_answer(rows)}, gobj);
// -> {drafts: {treedb_authzs: ["users"]}}
```

What the screens offer:

| Screen | What it is for |
|--------|----------------|
| treedbs | one card per treedb, with its topic count and its `schema_version` beside the `c_schema_version` it was projected from. A card is a control: named by its treedb (a `title` and an `aria-label`), its counts its description, opened by a click, Enter or Space |
| topics | the topics of one treedb in schema order: pkey, column count, version, system flag. A row is a row of the TABLE: the topic's name is the button that opens it (a key presses it), and a click anywhere in the row opens it too. Up to 7.26.41 the row was a `<tr role=button>` with no name, which a reader hears as a button with no cells |
| columns | the heart. Rows in `order`, **draggable** — `order` is a field, so a drop writes the rows whose place actually changed, two or three and not forty |
| diagram | the treedb **drawn from the records being edited**, through `C_YUI_TREEDB_SCHEMA` |

And what the toolbar offers, each answering a question the storage could not:

- **check** — what the treedb would refuse, from the records alone: a pkey
  naming no column, a hook whose target is missing or is not a fkey, two hooks
  on one fkey, an `enum` flag with no `enum`. Applying a schema is restarting
  the yuno that owns it, so a schema it refuses costs an outage to discover and
  the message lands in that yuno's log, on the node, minutes later.
- **export** — the schema as its **C literal**, ready to paste into the source.
  An edit made here works and lives nowhere the next build knows about;
  `diff-schema` says the two halves drifted, and this is the other half of that
  answer. Escaping crosses two layers and the second is not JSON's:
  `helper_quote2doublequote()` rewrites *every* single quote before the parse,
  so a quote inside a value can only survive as `\u0027`.
  Its C / JSON switch is two named buttons, and a click on one is an event,
  `EV_EXPORT_VIEW` (`{pane: "c" | "json"}`), answered in every state: the
  texts were composed when the dialog opened, and the dialog outlives the
  screen and the loads under it (7.25.12; before, the switch ran in the DOM
  handler and the `machine` trace did not show it).
- **import** — the writes that make the stored schema equal a pasted one, shown
  as a **plan** before it runs. Import is the one operation here that can delete
  a column, so what is confirmed is what runs.

The **flags** of a column are checkboxes that say what they do, grouped the way
they act and dimmed (never hidden) when they are meaningless on the chosen type:
a flag already set on a column of another type has to stay visible or the next
save drops it silently. `hook` and `fkey` turn each other off, because they are
the two ends of one link.

A **name is not editable**: the store keys a column by its qualified id —
treedb, topic and name — so renaming one is creating another and deleting this
one. The form says so rather than offering a field that quietly does something
else.

**Contract:**

- Attributes: `subscriber`, `gobj_remote_yuno` (the transport — the treedb's
  service, or an adapter that reaches it: this view cannot tell and must not),
  `treedb_name` (the system-schema treedb), `readonly` (this yuno does not
  master the tranger, so it refuses every write), `base_route`, `$container`.
- In: `EV_SHOW` (`{subpath}` — the tail it owns is `<treedb>[/<topic>]` or
  `<treedb>/diagram`), `EV_HIDE`, `EV_TRANSPORT_STATE`, `EV_REFRESH`,
  `EV_DRAFTS` (`{drafts: {<treedb>: [<topic>, …]}}`, see above),
  `EV_LANGUAGE_CHANGED`, `EV_MT_COMMAND_ANSWER`.
- A **drop** of the transport — `EV_TRANSPORT_STATE {connected: false}`, or a
  failed answer that arrives while the transport is out of `ST_SESSION` — ends
  the load or the write it cut, and the model is asked again on the next
  `{connected: true}`. A write cut this way is shown as
  `the connection dropped during the write` (an i18n key the consumer's
  locales carry). Each request carries its round in `__md_command__`
  (`round` / `write`), so an answer of what the drop cut is ignored with a
  warning. The drop itself is logged ONCE; the failures a routing adapter
  settles for the same drop are that one event and are not logged again.
- **Nothing moves the editor out of `ST_LOADING` or `ST_SAVING` but the end of
  what is in flight** (7.25.7). An `EV_SHOW` that arrives meanwhile waits, the
  last one wins, and it is applied when the load lands, fails or is cut, or
  when the write ends. 7.25.6 let it move a RELOAD out of `ST_LOADING`: every
  answer of that load was then "for a load that is over", and the next write
  patched the records the reload had emptied into a model with no treedb.
  With no model and no load, `EV_SHOW` keeps the position and stays in
  `ST_IDLE`; the next load goes there.

  ```js
  gobj_send_event(editor, "EV_REFRESH", {}, host);             // ST_LOADING
  gobj_send_event(editor, "EV_SHOW", {subpath: "db"}, host);   // waits
  // ... the three `nodes` answers land -> ST_TOPICS of `db`
  ```

  **`EV_REFRESH` waits too** (7.25.16). Heard in `ST_SAVING` -- a host that
  sends it after a Save while the writes are still in flight -- it is logged
  and run when the writes END, forgetting the drafts as a Refresh does. It
  ran at once: the load replaced `ST_SAVING`, and what was still queued (the
  topic of a topic delete, after its columns) was never sent, with no word.

  ```js
  gobj_send_event(editor, "EV_CONFIRMED", {what: "topic", topic: "users",
      model_gen: n}, editor);                                  // ST_SAVING, 2 deletes
  gobj_send_event(editor, "EV_REFRESH", {}, host);             // logged, waits
  // ... both deletes answered -> ST_LOADING -> the model is read again
  ```
- **A write in flight takes the body out of the keyboard's reach too**
  (7.25.17). `ST_SAVING` keeps the screen under it and marks the body busy.
  The busy class only stopped the pointer (`pointer-events: none`); the
  shell's focus trap put the focus back on the row control that had it, and
  Enter or Delete there sent `EV_DELETE_COLUMN` or `EV_SELECT_TOPIC`, which
  `ST_SAVING` does not declare (*"Event NOT DEFINED"*). The busy body is now
  also `inert`. `ST_LOADING` needs nothing: its body is emptied.

  ```js
  // in ST_SAVING
  $container.querySelector(".SCHEMA_BODY").hasAttribute("inert");   // true
  ```
- **A write marks the topic of its RECORD, not the topic on screen**
  (7.25.17). What "its version still has to move" is asked about is the set of
  topics this session wrote (the draft chip, the export warning,
  `validate_schema()`'s `written_topics`). A column write marked the topic on
  screen, so an import from the topics screen (no topic on it) marked nothing,
  and an import that added `roles` from the screen of `users` marked `users`.
  The mark is read from the record the store answered (a new topic has its id
  only there), then from the record queued (a column names its topic in its
  fkey), and only then from the screen.

  ```js
  // import adding topic `roles`, run from db/users, every write answered
  editor.priv.written;   // {"db.roles": true}   (was {"db.users": true})
  ```
- **The reason a load failed is a key** (7.25.17). The notice's detail was
  the text of `t()` taken when the load failed (`cannot reach the treedb`,
  `cannot load the schemas`) or the backend's words, shown as plain text: it
  did not change language, and with no comment it repeated the notice's own
  title. It is now kept as a key, written with `data-i18n` (the backend's
  words translate to themselves when no locale has them), and left out when
  it is the title.
- **The loading screen is drawn** (7.25.8): the body is cleared, the drawing
  destroyed and every toolbar button disabled, as in `ST_SAVING`, because
  `ST_LOADING` declares none of a screen's actions. A **dialog** left open is
  the one thing still reachable: its Save (`EV_SAVE_COLUMN`, `EV_SAVE_TOPIC`),
  a confirmation (`EV_CONFIRMED`), an orphan delete or an import is refused
  with `the schemas are loading: wait for them` (7.25.9; an i18n key the
  consumer's locales carry). A write that ends with an error -- a drop
  included -- still applies a position that waited, as a load does. Out of
  session a load is not asked at all (no *"not in session"* errors); the
  reconnect loads. **Nor is a write** (7.25.20): each one of the queue asks
  first, and out of session the writes end with `cannot reach the treedb`, a
  warning, and a reload owed to the next session. A direct `C_IEVENT_CLI`
  answers a command out of session with `null`, the answer of a request that
  left, so before this the editor sat in `ST_SAVING`, inert, until another
  drop. (gui_agent's `C_AGENT_TREEDB_LINK` answers an error string there, so
  it was not hit.)
- **A dialog is built on ONE model, and a load that replaces it closes it**
  (7.25.9). Every load that lands bumps `model_gen`; a dialog records the one
  it was opened on, and its Save, its import Preview/Run, an orphan delete and
  a confirmation carry it in their kw. When a load lands under a dialog of an
  older model, the dialog is closed and the operator told
  `the schemas were read again: open the dialog again`; anything stamped with
  a replaced model that arrives anyway is refused with the same words. A
  column form sends every field it shows, so its Save after a reload wrote
  the OLD record over the newer one -- 7.25.8 told the operator to "try
  again", which did exactly that. The import plan is forgotten when a load
  LANDS, with the model it was computed on (7.25.12; from 7.25.9 to 7.25.11
  it went when the load LEFT, so a load that then failed left the dialog up
  with no plan and Import disabled). A load that fails or never leaves keeps
  it, and Import stays enabled. A Yes that finds it gone is said (`the import plan is gone: preview it again`). A load that
  failed or never left replaced nothing, and the dialog stays with what was
  typed. A confirmation is a shell modal and outlives a load: its Yes in
  `ST_EMPTY` or `ST_IDLE` is refused with the same words, not *"NOT
  DEFINED"* (7.25.10).

  ```js
  gobj_send_event(editor, "EV_EDIT_COLUMN", {col: "id"}, host);   // form, model_gen N
  gobj_send_event(editor, "EV_REFRESH", {}, host);                 // Save -> "wait for them"
  // ... the load lands (model_gen N+1): the form closes, the operator reopens it
  ```
- **A move sent by the host closes the dialog of the screen it left**
  (7.25.15). `C_YUI_SHELL` keeps the overlays open on a move that changes only
  the subpath (a url typed in, a link), so a dialog outlived its screen: its
  Save, its import Preview or an orphan delete sent an event only that screen
  declares, answered *"Event NOT DEFINED"*, and the edit was lost with no word.
  Now an `EV_SHOW` that moves the view to another position -- at once, or when
  a load or a write in flight ends -- closes the column form, the topic form,
  the import (its plan goes with it) and the orphans, and tells the operator
  `the view moved: open the dialog again` (an i18n key the consumer's locales
  carry). The export and the check stay up: they show the texts they were
  opened with and send nothing a screen declares. The same position sent again
  closes nothing. A **confirmation** is a shell modal, which the move does not
  close; it carries the position it was asked on (`seg`), and a Yes answered
  on another position is refused with the same words. Before, a Yes to "delete
  this column?" asked on `db/users` and answered after a move to `db2/users`
  deleted `db2`'s column of the same name.

  ```js
  gobj_send_event(editor, "EV_EDIT_COLUMN", {col: "id"}, host);   // on db/users
  gobj_send_event(editor, "EV_SHOW", {subpath: "db"}, host);      // form closed, said
  gobj_send_event(editor, "EV_SHOW", {subpath: "db"}, host);      // same position: nothing
  ```
- **A load refused IN session keeps the model it was replacing** (7.25.9): a
  routing adapter's deadline on a slow `nodes` answers -1 while the session
  is up. The records are put back, the screen and any open dialog stay, and
  the operator is told
  `cannot read the schemas again: the ones shown may be out of date, your next change reads them first`.
  **The owed reload runs on the operator's next action** (7.25.10; before, it
  waited for a reconnect that never came while the session stayed up, and a
  form opened on the old model wrote over the newer record): an edit -- a
  form, a Save, a delete, a drag, a confirmation, Check, Export, Import, the
  orphans -- is refused with
  `the schemas shown may be out of date: they are read again, try again when they are in`
  and the model is read again (keeping the draft chips); a move goes where it
  was going and reads there -- the editor's own moves, and since 7.25.12 the
  host's too (`EV_SHOW` from a url or the browser's Back). **Any load that
  lands pays it** (7.25.12): the operator's Refresh, a late write's reload,
  the reconnect. Before, only the reload the editor asked for itself cleared
  it, so after a Refresh that landed the next edit was refused and read the
  store again. Not at once and not on a timer: a load refused
  on a deadline asked again at once is refused the same way, and one asked
  on a clock is polling. A Refresh asked while a load is in flight keeps the
  records of the model shown (7.25.10), not the half the first load got.
  Only a first load, with no model before it, ends on the empty screen.

  ```js
  // the load failed in session: model kept, reload owed
  gobj_send_event(editor, "EV_EDIT_COLUMN", {col: "id"}, host);   // refused, said; ST_LOADING
  // ... the load lands: the same click now opens the form
  ```

  **The Save of a form open when the reload is owed keeps what was typed**
  (7.25.16). It runs the owed reload and says
  `the schemas shown may be out of date: they are read again, and the form opens again on them with your changes`.
  The load that lands closes the form and opens it again on the schemas it
  read, with the fields the operator CHANGED put back on top -- only those,
  so a field left as it was shows what the store holds now and the next Save
  does not write the old value over a newer one. A new column or topic comes
  back whole (nothing of it is in the store). Before, the form was closed and
  what was typed was lost. It is not opened again when what it edited is not
  on the schemas read (a column deleted meanwhile, another treedb, another
  screen): that is said with
  `the schemas were read again and what the form was editing is not there any more`.
  A form the operator closed while the load ran stays closed. Both texts are
  i18n keys the consumer's locales carry.

  ```js
  // reload owed; column form of db.users.id open, header typed "Identifier"
  // Save -> refused, the model is read again
  // ... the load lands: the form opens again, header "Identifier", the rest
  //     of the fields as the store holds them now; Save writes them
  ```

  A write answered with no record reloads the model and
  says what it did not send after it
  (`the treedb did not describe a write back: the writes after it were not sent`).
- The toolbar offers Diagram, Check, Export, Import, New topic and New column
  only when the treedb (or topic) the position names is IN the model; after a
  reload that no longer has it, Back and Refresh remain.
- A write this view gave up on (a drop, a deadline) whose answer still says it
  was DONE makes the editor read the model again (at once, after the write in
  flight, or on the reconnect), and it is a write for the host too: it
  publishes `EV_RECORD_WRITTEN` and marks the topic of the record answered.
  Only `EV_REFRESH` forgets what this session wrote -- the view's own Refresh
  button sends it, and a host may after a Save (the agent console does not:
  there the chips of this session stay until Refresh); the reloads the editor
  asks itself (the reconnect's, a late write's, the one a refused load owed)
  keep the draft chips. Through a routing adapter that settled the
  write on its OWN deadline the late answer does not reach the view -- the
  adapter echoes a node event instead, which this view does not hear -- and
  Refresh is what reads the store.

  ```js
  // the host forwards its session edges; nothing else is needed
  gobj_send_event(editor, "EV_TRANSPORT_STATE", {connected: false}, host);
  gobj_send_event(editor, "EV_TRANSPORT_STATE", {connected: true}, host);
  ```
- Out: `EV_POSITION_CHANGED` (`{subpath}` — the host writes the url; this view
  navigates nothing itself), `EV_RECORD_WRITTEN` (whoever owns the Apply needs
  to know the yuno has not re-read its schema yet), `EV_SCHEMA_CHECKED`
  (`{errors, warnings, first}` — so the confirmation that restarts the yuno can
  say what it is about to restart onto).
- States, because each is a screen and a set of legal actions: `ST_IDLE`,
  `ST_LOADING`, `ST_EMPTY`, `ST_TREEDBS`, `ST_TOPICS`, `ST_DIAGRAM`,
  `ST_COLUMNS`, `ST_SAVING`.

**Three words decide whether a write does what it says** (`schema_write_options.js`,
and they are tested because getting one wrong costs a store repaired by hand):
a create goes through `update-node` and not `create-node`, because only that
path carries **`autolink`** — and without a link a new column belongs to no
topic. `autolink` rewrites a node's links from the fkey fields the record
carries, so it goes with a create, where the record has one, **and with nothing
else**: on a partial update it finds none, reads that as "no parents", and
detaches the node. Raising a topic's version with it on unlinked that topic
from its treedb, and the write answered success.

The logic is pure and tested apart from the view: `schema_model.js` (the three
lists regrouped — grouping follows the **fkey**, not a split of the qualified
id on `.`, which works right up to the first name that carries one),
`schema_validate.js`, `schema_descs.js`, `schema_to_c.js`, `schema_import.js`,
`schema_flags.js`, `schema_write_options.js`, `schema_to_diagram.js`. Since 6.1.0.

**The export is the whole `treedb_schema_<db>.c`.** `schema_to_c()` writes the
graph of the schema as a comment — one box per topic, `*` required, `=`
inherited, `(2)` pkey2, `(t)` tkey, the hook markers `{}` `[]` `()` and the
fkey markers `(↖)` `[↖]` `{↖}`, and a line from each hook's row to the row of
the fkey it fills — and then the literal, and that is all such a file holds:
an edit made in the editor goes back into the source by replacing the file
whole. The graph is `schema_to_diagram()`, derived and never drawn by hand;
`json_to_c()` writes the same file from the literal's own JSON (the yunetas
script `scripts/schema_diagram.mjs` uses it to keep the files in the repo
equal to what an export would give). `with_diagram: false` gives the literal
alone. Since 7.23.197.

```c
/*
    Generated from the literal below by schema_to_diagram() (gobj-ui).
    ...
                    users
            ┌───────────────────────────┐
            │* id                       │
            │  name (2)                 │
            │           departments [↖] │ ──────┘
            └───────────────────────────┘
*/

static char treedb_schema_sample[]= "\
{                                                                   \n\
    'id': 'treedb_sample',                                          \n\
    ...
```

**A drag can be undone.** Reordering a column is a WRITE — `order` is a field —
so the drop lands in the store the moment you let go. The toolbar grows an
`Undo the order` button that puts the columns back where they were **before the
dragging started** (remembered once per topic, before the FIRST drag), shown
only while there is somewhere to go back to, spent when used, and dropped by a
refresh. Undoing is another write, like the drag. The host must define the key
`"undo the order"`.

### The bytes a node owns but cannot hold — `yui_asset_*`

A treedb node often owns something that is not JSON: a photo, a plan, a
clip. Those bytes cannot live in the treedb — it is held in memory and
timeranger2 rewrites the whole record on every update — so the SDK's
`C_ASSETS` keeps them in a directory it owns and the node names one with an
**fkey**.

`get-asset` answers in one of two shapes, and the **backend** decides which:

```json
{"mode": "url",    "url": "/assets/ab/cd/<id>.jpg?e=<expires>&s=<token>"}
{"mode": "inline", "content_type": "image/jpeg", "content64": "..."}
```

It signs a URL when a web server sits in front of the store and hands over
the bytes when there is none, so a consumer has **one** code path and a node
with no web server still shows its images instead of showing nothing.

This module is the two ends of that, and **it does not talk to the
backend** — asking is an action and belongs in the view's own FSM:

| | |
|---|---|
| `yui_asset_id(ref)` / `yui_asset_ids(ref)` | the id(s) a column names. A link comes back in whichever shape the READER asked for — the stored `"assets^<id>^as_foto"`, the bare `"<id>"` that `fkey_only_id` collapses it to, or an expanded `{id}` — and either alone or in a list, because an unset single-valued fkey is still an empty list. All of them are read; an empty column answers nothing rather than throwing |
| `yui_asset_src(answer)` | the two shapes into one `src`. `null` when the answer carries neither — never an empty string, because `<img src="">` reloads the page in some browsers |
| `yui_asset_kind(content_type)` | `"image"`, `"video"`, `"audio"`, `"pdf"` or `"other"`, from the content type the backend stored (a `; charset=…` parameter is ignored) |
| `yui_asset_element(answer, opts)` | the element, picked by that kind: `<img>`, `<video>`, `<audio>`, a PDF in an `<iframe>` (the browser's own viewer), or, for any other kind, a card with the content type and an open link. Video and audio are assets too, and an `<img>` whose src is a film shows the broken box this exists to remove |
| `yui_asset_open_link(answer)` | an `<a target=_blank>` that opens the asset at full size, named through `open in a new tab`. `null` when there is nothing to open |
| `yui_asset_href(answer)` | `{href, blob}`: the url as it comes, or a `blob:` url over inline bytes. Firefox will not NAVIGATE to a `data:` url (a new tab stays blank) and its PDF viewer does not run on one in a frame, so frames and links need a blob |
| `yui_asset_file_answer(file)` | the answer a picked `File` would have had: a `url` answer over a `blob:` url of the File itself, so a file not saved yet goes through the same element as a stored one |
| `yui_asset_release($root)` | revoke every `blob:` url this module made under `$root`, `$root` included. A blob url keeps its bytes alive until revoked and removing the DOM revokes nothing, so call it on whatever element you drop |
| `yui_asset_missing(detail, opts)` | the marker, for when there is nothing to show |

**A missing asset is now said out loud.** It used to leave a broken box and
no word about it, which is indistinguishable from a slow one and from a bug
— 47 such holes in one day on `artgins.ytreedb.com` before anybody noticed.
`yui_asset_element()` wires `onerror` so the dead element is **replaced** by
the marker, whatever the reason: an expired signature, a blob gone from the
store, an unsupported codec.

The marker's label carries its i18n key (`asset not available`, overridable
with `opts.key`), so it follows a language change; `opts.detail` is DATA — a
name or a path, the thing a person can act on — and is never translated.

```js
import {yui_asset_id, yui_asset_element} from "@yuneta/gobj-ui/src/yui_asset.js";
import "@yuneta/gobj-ui/src/yui_asset.css";

// in the view's FSM, not in a DOM callback:
const id = yui_asset_id(device.foto);
if(id) {
    gobj_send_event(gobj, "EV_ASK_ASSET", {asset_id: id, slot: "foto"}, gobj);
}
// ...and when the answer arrives, in the action:
$box.appendChild(yui_asset_element(answer, {detail: device.foto_name}));
```

#### In the treedb views

The treedb form and table show the asset a `file` column names, and they ask
for it in the same way as a page of rows: the table publishes the request UP
and its host owns the transport.

```
C_YUI_TREEDB_TOPIC_WITH_FORM                 C_YUI_TREEDB_TOPICS
  EV_REQUEST_ASSET {topic_name, req_id, asset_id}  ──►  get-asset asset_id=<id>
                                                          (service = assets_service)
  EV_ASSET_LOADED {req_id, answer}  ◄──  the answer, by req_id
  EV_ASSET_FAILED {req_id, error}   ◄──  a refusal, no backend, or 30 s of silence
```

- **Form:** when the edit dialog opens, one request goes out per `file` column
  that names an asset. The answer reaches the form as
  `EV_SET_FILE_PREVIEW {name, id, answer, error}` and is drawn under the
  control only while the column still names that id. A picked file needs no
  request: it is previewed from the `File`.
- **Table:** a click on a file cell opens a popup with one slot per asset the
  cell names. Each slot starts as `loading` and is filled by its own answer.

Set the service on the host. `"assets"` is the default, and it is what a yuno
names its `C_ASSETS`; an empty string turns the requests off:

```js
gobj_create_service("#topics-mydb", "C_YUI_TREEDB_TOPICS", {
    gobj_remote_yuno: remote,
    treedb_name:      "treedb_mydb",
    assets_service:   "assets"
}, gobj);
```

The user needs the `read` permission of that service. The service is not the
one the connection was opened for, so a user who is not root must also hold a
role in it, or the ievent gate refuses to route the command there.

### Icons a user adds — `__icons__` and `yui_icons_*`

The icon set of the library (`yui_icons.css`) is fixed: a CSS mask per glyph,
shipped with the package. A user adds icons of their own as DATA. Every treedb
has the system topic **`__icons__`** (SDK 7.26.7+): one node per icon, its `id`
the name and `svg` the drawing. A column flagged `icon` then names it as
**`yi-u-<id>`**:

```c
/*  In the schema of the topic that shows an icon  */
'icon': {
    'header': 'Icon',
    'type': 'string',
    'flag': ['icon', 'writable', 'persistent']
}
```

```json
{"id": "transformer", "svg": "<svg viewBox='0 0 24 24'><path d='M4 4h16v16H4z'/></svg>"}
```

A row of that topic with `"icon": "yi-u-transformer"` shows that drawing.

- **`yi-u-` is the user's namespace.** No icon of the library uses it, so a
  user icon can never replace one -- not today, and not when the library adds
  an icon of the same name. The name is `[a-z0-9]` words joined by `-`.
- **The drawing is a MASK**, like the library's: painted with `currentColor`,
  one colour, the shapes' alpha only. A multicolour svg comes out as a
  silhouette.
- **It is 1em tall, like every icon.** A drawing that is wider than tall gets
  a wider box, from its viewBox (`svg_icon_width()`), up to 1.25em
  (`USER_ICON_MAX_WIDTH`, the widest icon of the library). A wider drawing
  is drawn smaller, so that it does not push the controls of its row aside.
- **The svg is rebuilt, never inserted.** `yui_svg_sanitize()` parses it and
  writes a new one from the shapes alone (`path`, `circle`, `rect`, `ellipse`,
  `line`, `polyline`, `polygon`, `g`) and their geometric and stroke
  attributes. Script, `foreignObject`, `image`, `use`, styles, handlers and any
  `url(...)` value are left out. It is done where the svg is DRAWN, because any
  writer with the right to write a node can write one. Up to 32 KB.

**Who loads them.** `C_YUI_TREEDB_TOPICS` does it for you: it shows
`__icons__` as a tab even when `system` is false (the only `__` topic it
shows), reads it whole (never by pages), and hands every load and write to the
registry. An app that does not mount that view feeds the registry itself, from
its own `nodes` answer and `EV_TREEDB_NODE_*` subscription:

```js
import {yui_icons_set_user, yui_icons_put_user, yui_icons_remove_user}
    from "@yuneta/gobj-ui/src/lib_icons.js";
import {yui_shell_icons_changed} from "@yuneta/gobj-ui/src/c_yui_shell.js";

yui_icons_set_user(nodes);           // the whole of __icons__
yui_shell_icons_changed(shell);      // EV_ICONS_CHANGED: views redraw
```

**Redraw.** A class name picks its icon up by itself once the rule exists. The
icon cell of a table does not: it decides when it is drawn whether a name is an
icon at all (an unknown name is shown in grey). So the shell publishes
**`EV_ICONS_CHANGED`**, and `C_YUI_TREEDB_TOPIC_WITH_FORM` redraws its `icon`
cells on it.

**Editing.** In the form, an `icon` column is a picker that draws every icon
beside its name: the library's, then the user's (`yui_icons_list()`). The
`svg` of `__icons__` is a text area with the icon it makes below it, redrawn
as it is typed, naming what the sanitizer left out. In the table, the `svg`
cell shows the icon, not its source, and is never edited in place.

**i18n keys** the app's locales must carry: `__icons__` (the tab), `left
out`, and the five causes of `svg_error_text()` -- `empty svg`, `svg too big`,
`not an svg document`, `svg without size`, `svg without shapes`.

### JSON viewer — `setup_json_pad`

`setup_json_pad(self)` opens a **blank JSON pad** (`C_YUI_JSON_PAD`) in a
floating `C_YUI_WINDOW`: paste JSON from outside — a log line, a config file, an
answer copied from a terminal — and read it with the library's own viewer
(`C_YUI_JSON`: tree, text, graph). Wire it to an account-menu entry, next to the
frontend view (`EV_OPEN_JSON_VIEWER` in every SPA of the ecosystem). Like the
frontend view it returns `null` when the window is already open, so the host
toggles with it, and it registers `C_YUI_JSON_PAD` (and the `C_YUI_JSON` it
hosts) itself when the app did not.

- A **paste anywhere in a pane** replaces its document and shows it at once;
  **view** (or Ctrl+Enter) reads the text area as typed; **clear** empties it.
- Text that is not JSON leaves the last document on screen and says so under
  the text area, with the parser's reason.
- **Two panes.** *Second json* opens a second pane beside the first (stacked
  when the pad is narrower than 40rem), and *compare* puts the differences of
  the two documents in place of the two viewers: one row per id of the flat
  form (`json2flat`, `json_diff_rows()` in `json_view_helpers.js`), tagged
  added / removed / changed, sorted by id. Edit either text area and view it
  again: the differences follow.
- **What was pasted is kept**: both texts and the layout, in `localStorage`
  under the pad's `storage_key` attribute (default `yui_json_pad`; empty keeps
  nothing), so the next pad opens as the last one was left. A text too big for
  the browser's quota is not kept, and the pad says so in its toolbar.
- A `__collapsed__` sentinel in a pasted dump is answered with
  `EV_SUBTREE_ERROR`: the source truncated it, and a pad has no backend to ask.

Consumer i18n keys: `json viewer`, `paste json here`, `invalid json`,
`collapsed in the source`, `first json`, `second json`, `compare`, `added`,
`removed`, `changed`, `path`, `no differences`, `compare needs two json`,
`cannot compare`, `json not kept` (plus `view` and `clear`, which every app
has). `compare`, `view` and `clear` reach `t()` through the pad's own button
helper, which `I18N_KEY_FUNCTIONS` names, so a consumer's `validate-locales`
asks for them (since `7.26.28`; it did not see them before).

### A session that ends — `clear_developer_log`

With a trace on, the developer window keeps the last 600 messages with their content, and the console of
the browser gets them too. Both stay after a logout. If the data of your app is
private, call `clear_developer_log()` (`yui_dev.js`, 7.45.3+) where the session ends:

```js
import {clear_developer_log} from "@yuneta/gobj-ui/src/yui_dev.js";

function close_session(gobj)
{
    destroy_shell(gobj);
    gobj_stop(gobj.priv.link);
    clear_developer_log();      // after the last message of the session
    show_login_screen(gobj);
}
```

It clears the window, open or closed. It clears the console only when a trace wrote data there,
so the lines that say why a session ended stay in the other cases.

### The developer window as a choice of the reader — `stop_dev`

An app for people who do not develop hides its entry "Developer" until the reader asks for it
in the Preferences page (7.48.0+). The entry is in `app_config.json` as always, and the app hides it:

```js
import {setup_dev, apply_dev_traces, dev_window_was_open, close_dev_window,
        stop_dev} from "@yuneta/gobj-ui/src/yui_dev.js";
import {yui_shell_set_dropdown_entry_shown} from "@yuneta/gobj-ui/src/c_yui_shell.js";

/*  At start up, and in the action of the checkbox  */
function use_developer_tools(gobj)
{
    const on = developer_tools_are_on();        // what the app keeps, false by default
    if(on) {
        apply_dev_traces();
    } else {
        stop_dev();
    }
    if(gobj.priv.shell) {
        yui_shell_set_dropdown_entry_shown(gobj.priv.shell, "user", "developer", on);
    }
}
```

Three functions do the work:

- `yui_shell_set_dropdown_entry_shown(shell, item_id, entry_id, shown)` shows or hides an entry
  of a dropdown of the toolbar. `item_id` is the toolbar item that opens the dropdown. The menu
  has the change the next time it opens, and a hidden entry is not in the site map. A divider
  that divides nothing is hidden too. The function does not write in the config. If the config does not
  have the entry, it logs an error and returns -1.
- `stop_dev()` closes the window and turns off every trace that the window can turn on. It gives
  the console back to the log, and it clears the log of the window. Call it at start up when the choice
  is "off". The yuno keeps its traces in `localStorage`, so without this call a trace of a
  visit before stays on, with no window to turn it off.
- `close_dev_window()` closes the window and returns `true` when it was open. A reload does not
  open it again. Its traces continue. Use it for an entry that opens and closes the window:

```js
function ac_open_devtools(gobj, event, kw, src)
{
    if(!close_dev_window()) {
        setup_dev(gobj, true);
    }
    return 0;
}
```

The choice is not a permission. The traces show only what the browser of the reader already has.

### Frontend view — `setup_frontend_view`

`setup_frontend_view(self)` opens the **gobj tree of the app's own yuno** in a
floating `C_YUI_WINDOW` — the browser-side peer of the Developer window
(`setup_dev` / `close_dev_window` / `build_dev_panel` / `apply_dev_traces` / `dev_window_was_open`,
`yui_dev.js`), and the JS answer to `view-gobj-tree` on a C yuno. Wire it to an
account-menu entry. It returns `null` when the window is already open, so the
host can use it to toggle. The tree is a **pure child of the window**, so every
teardown path (the ✕, or the host destroying the window to toggle the entry
off) takes it down too.

**What a card says.** Every node carries what it IS and what it is DOING,
because opening a popover per node to learn it is not reading a tree:

| On the card | Says |
|---|---|
| Colour (border + left bar) | the ROLE: sky = the yuno, emerald = a service, amber = a pure child, pink = a volatil one, violet = a plain child |
| Status pill | a SYMBOL and, where there is room, the word: `▶` playing, `‖` running but not playing (PAUSED, which is what the popover calls it in full), `●` running in green for a gobj whose gclass has neither `mt_play` nor `mt_pause` (nothing to play, so not paused: the descriptor's `play_methods`, which a backend answers from the SDK after 7.27.1 and which reads as unknown, so paused, before it), `■` stopped, `⊘` disabled. The symbol and not only a colour, because a dot has one shape and stopped is the state that has to be seen |
| Badges | `service`, `pure child`, `volatil child`, `disabled`, `bottom` (it has a bottom gobj), `commands` (its gclass exposes commands) |
| Its own line | the FSM state |
| Dashed border, dimmed | disabled — that branch is out of the game |

The popover adds the rest (`full name`, `parent`, `bottom gobj`, `traces`,
`flags`, how many children a fold is hiding) and shows only the rows that have
an answer. Its two state rows are `status` and **`fsm state`** — different
keys on purpose: they used to be `status` and `state`, which every Spanish app
translated to the same word, so the popover showed *Estado: Parado* directly
above *Estado: ST_IDLE*.

**The find box** matches gclass, name, full name and FSM state; a match wears
an amber ring over its role colour (the card still has to say what it IS) and
the chip counts them, because a graph that did not move looks the same whether
nothing matched or the match was already on screen. A find is a REBUILD — an
html node paints no G6 state, so the highlight lives in the card's own markup —
which is why the box is rate-limited, and why the view is preserved: somebody
who typed a letter did not ask to be moved.

**A service the app creates is the app's to START.** `c_yuno`'s `mt_play` starts
only the DEFAULT service, so anything else stays stopped unless its creator
starts it — and a gclass with no `mt_start` (`C_YUI_WINDOW_MANAGER` builds its
dock in `mt_create` and runs off events) WORKS stopped, which is how one shipped
that way in two apps: nothing failed, it just read `!!C_YUI_WINDOW_MANAGER` in
every trace line and *stopped* in this view.

**It draws DESCRIPTORS, not gobjs** (`gobj_tree_model.js`), which is what lets
this same view show a **backend** yuno. A descriptor is plain data whose field
names are the ones the C kernel's `gobj2json()` writes, and there are two
producers of it:

```js
import {describe_js_gobj, describe_backend_tree} from "@yuneta/gobj-ui/src/gobj_tree_model.js";

let root = describe_js_gobj(gobj_yuno(), true);      /*  this browser yuno   */
let root = describe_backend_tree(answer);            /*  `view-gobj-tree`    */
```

`load_tree()` calls the first one when `source` is `"local"` and the second
one, on what the host loaded, when it is `"remote"`; nothing below that line
changes.

### A backend yuno's tree — `source: "remote"`, `open_gobj_tree_view`

The same view shows the gobj tree of a **backend** yuno (7.27.23). It cannot
fetch it: it has no transport, and which link reaches that yuno is the host's
business. So it **publishes what it wants** and the host answers with the
data. The host is the tree's subscriber (it is created as the host's child),
and it declares the four output events in its FSM:

| Direction | Event | kw | The host does |
|---|---|---|---|
| out | `EV_TREE_WANTED` | `{}` | `view-gobj-tree`, then `EV_LOAD_TREE` (Refresh was pressed) |
| in | `EV_LOAD_TREE` | `{tree, set_id}` | — the `view-gobj-tree` answer's `data` |
| out | `EV_TRACE_INFO_WANTED` | `{gclass, set_id}` | `info-gclass-trace gclass=G`, `info-global-trace`, `get-gclass-trace gclass=G`, `get-global-trace`, then `EV_TRACE_INFO` (a card was opened) |
| in | `EV_TRACE_INFO` | `{gclass, gclass_levels, global_levels, gclass_on, global_on, error, set_id}` | — the four answers (`{name: description}`, `{name: description}`, `[name]`, `[name]`), or `error` |
| out | `EV_SET_TRACE_LEVEL` | `{scope, gobj, gclass, levels, set, set_id}` | per level `set-gobj-trace gobj=<gobj> level=L set=0\|1` (scope `gobj`) or `set-gclass-trace gclass=G level=L set=0\|1` (scope `gclass`), then the tree and the trace info again |
| out | `EV_GCLASS_WANTED` | `{gclass}` | `view-gclass gclass=G`, then `EV_GCLASS_DESCRIPTION` |
| in | `EV_GCLASS_DESCRIPTION` | `{gclass, description}` | — opens the gclass viewer on that description |

The host loads the **first** tree itself (it opened the view); after that the
view asks only on Refresh.

**`set_id` says which set an answer follows** (7.27.33). Every
`EV_SET_TRACE_LEVEL` carries a new number. A host that echoes it puts it in the
two answers it reads after that set (`EV_LOAD_TREE`, `EV_TRACE_INFO`) and in the
answer of an `EV_TRACE_INFO_WANTED` that carried one, and puts `set_id: null`
in every other answer. Then a read asked BEFORE a set and answered after it
does not unlock what the set locked: without it, a card's own read answered
after a tick showed the levels before the set, enabled, for one round trip. A
host that leaves `set_id` out of its answers keeps working as before: the view
matches an answer by its gclass. A host that echoes it is expected to REPLACE
the pending read of a gclass with the read of a newer set of that gclass (as
gui_agent does), so a newer set of the gclass an open viewer waits for moves
the viewer's wait to the newer number (7.27.34): the older answer never comes.

```js
/*  the host, after the last command of a set:  */
gobj_send_event(priv.view.tree, "EV_TRACE_INFO",
    Object.assign({gclass: "C_TCP", set_id: kw_of_the_set.set_id}, the_four_answers), gobj);
/*  a plain read (a card was opened):  */
gobj_send_event(priv.view.tree, "EV_TRACE_INFO",
    Object.assign({gclass: "C_TCP", set_id: null}, the_four_answers), gobj);
```

Ask `view-gobj-tree` for the fields the view reads,
by name (`options=[...]`): its default leaves out `gclass` and `fullname`, and
`play_methods` is what keeps a gobj with nothing to play from reading paused.

**A minimap** appears from `minimap_min_nodes` cards on (default `20`, `0`
never), in either source. The tree opens at actual size rather than fitted, so
a reader is past its edge sooner than in the treedb graph (`30`). Its frame and
anchor are the treedb graph's, shared in `yui_graph_minimap.js`; its blocks
wear their card's role colour. A local tree publishes none of these, so the
Frontend view and every existing host declare nothing new.

`open_gobj_tree_view()` (`yui_gobj_tree_view.js`) opens such a tree in a window
— a sheet on a phone — with an optional status line of the host above it:

```js
import {open_gobj_tree_view, close_gobj_tree_view}
    from "@yuneta/gobj-ui/src/yui_gobj_tree_view.js";

priv.view = open_gobj_tree_view(gobj, {
    name:         "gate_probe-7701",     /*  names the window, the tree and its saved arrangement  */
    source:       "remote",
    yuno_name:    "gate_probe^7701",     /*  before the gclass in the gclass window's title  */
    title_prefix: "gate_probe^7701",
    title:        "gobj tree",           /*  an i18n KEY  */
    $header:      priv.$status,
    on_close:     () => gobj_send_event(gobj, "EV_VIEW_CLOSED", {}, gobj),
});
/*  ... the `view-gobj-tree` answer arrives:  */
gobj_send_event(priv.view.tree, "EV_LOAD_TREE", {tree: answer.data}, gobj);
/*  ... in mt_stop:  */
close_gobj_tree_view(priv.view);
```

**TRACES: three scopes, each where it belongs** (7.27.27). The C kernel has
two families of levels and three scopes, and the first version of this view
mixed them: its popover grouped the kernel's levels under *Global* -- the name
of their table in `gobj.c` -- while *global* also marked a level on for the
whole yuno, and it offered an *all of the gclass* column on every card while
the yuno's own scope could be set nowhere. The kernel's levels (`machine`,
`create_delete`, `ev_kw`...) are valid in every scope -- `set-gclass-trace
gclass=C_TCP level=machine` is the way to trace one gclass' machine -- and a
gclass' own levels in the first two:

| Scope | Command | Set from |
|---|---|---|
| this gobj | `set-gobj-trace` | the popover of its card: one box per level |
| every gobj of the gclass | `set-gclass-trace` | the gclass viewer the card's GClass button opens: its *trace levels* zone |
| the whole yuno | `set-global-trace` | the toolbar's **traces of the yuno**, in the popover |

A level a wider scope holds is shown on and **locked** in a narrower one,
saying which (`C_TCP` / `yuno`): unticking the narrower bit would not stop it.
A box is an action: the block locks until the host has loaded what the backend
says next, so a box shows the backend, never the click. **Remove the traces**
turns off what that scope holds on its own. The card of a gobj that traces
anything wears a `traces` badge.

For the host, it is still one event: `EV_SET_TRACE_LEVEL` with `scope` `"gobj"`,
`"gclass"` or `"global"`, after which it reads the tree and the trace info of
`gclass` again. The yuno's levels are read with `EV_TRACE_INFO_WANTED` of the
ROOT's gclass, whose answer carries them like every other one; for a set of the
yuno's scope `gclass` is that root's gclass. The gclass viewer is this view's
child and publishes `EV_SET_GCLASS_TRACE {gclass, levels, set}` to it, which
goes out as `EV_SET_TRACE_LEVEL {scope: "gclass"}`.

Note what the C runtime does with them: a gclass or yuno level is saved by the
yuno (`trace_levels`) and **survives a restart**. A gobj level survives too
when the gobj is a named **service** (SDK 7.27.3+: it is saved under its service
name, the only name `set_user_gobj_traces()` can find at start up); any other
gobj's level **ends with the yuno**. The card says which of the two its gobj
is, and the gclass viewer that the gclass' levels survive. The traces go to the
yuno's log, not to the Developer window.

Consumer i18n keys (every app that mounts the tree): `traces of this gobj`,
`kernel levels`, `this gobj`, `the whole yuno`, `all of the gclass`,
`on for the whole yuno`, `on for all of the gclass`, `traces of the yuno`,
`remove the traces of this gobj`, `remove the traces of the gclass`,
`remove the traces of the yuno`, `the yuno's traces survive a restart`,
`the traces of a service survive a restart`,
`the traces of a gobj that is not a service end with the yuno`,
`the traces of a gclass survive a restart` (plus `yuno`, `level`, `loading`
and `gclass`, which every app has).

### The gclass viewer — `yui_gclass_view.js`

```js
import {gclass_view_available, open_gclass_view, close_gclass_view}
    from "@yuneta/gobj-ui/src/yui_gclass_view.js";

let handle = open_gclass_view(host, "C_TIMER", {title_prefix: yuno_name, on_close});
close_gclass_view(handle);
```

What a GClass IS — its attrs, its commands, the methods it implements, its
trace levels, its FSM — in a `C_YUI_GCLASS` window, laid out by **zones**.
The framework had no such viewer: the C kernel answers `view-gclass` with
exactly this document and the only thing that ever read it was a terminal.

`gclass_describe.js` builds it for a gclass of the **browser** yuno from the
gobj-js registry, in the shape `gclass2json()` answers (`id`, `gcflag`,
`attrs`, `commands`, `gclass_methods`, `internal_methods`, `FSM`, plus
`instances` and `trace_levels`, which the browser can answer for free). For a
gclass of a **backend** yuno the host passes the answer of `view-gclass` as
`opts.description` and the same window draws it.

`opts.current_state` is the state the INSTANCE the reader came from is in. The
description describes the CLASS and cannot carry it, so the host supplies it —
the gobj tree passes `node_data.state` — and the machine lights that column.
Omitted, nothing is lit. `opts.instance_name` names that instance beside its
state in the head (`tranger_events: ST_IDLE`): a gclass has several, and a
state with no name said whose it was to nobody.

`opts.traces` (`{info, pending}`) says the host can SET this gclass' traces for
every gobj of it; see C_YUI_GCLASS below.

`close_gclass_view(handle)` is the host-driven teardown, and the ✕ runs it too:
the window destroys itself, but the viewer hangs from the HOST, so nothing else
would take it down — and a viewer left alive keeps its service name, which made
the next click answer *"service ALREADY registered"* (fixed in 7.23.38).

`gclass_view_available()` registers `C_YUI_GCLASS` on demand and reports
whether it is there, so no app has to mount a gclass for a control it never
asked for. The gobj tree still asks before drawing its `gclass` button: a
registration that failed must not leave a button that opens nothing.

### C_YUI_GCLASS — a gclass by zones

```js
import {register_c_yui_gclass} from "@yuneta/gobj-ui/src/c_yui_gclass.js";
```

Attrs: `description` (the document), `gclass_name` (heads the view when the
document carries no `id`), `current_state`, `instance_name`, `traces`,
`view_mode` (`"zones"` | `"raw"`), `$container`. Events in:
`EV_SET_DESCRIPTION {description, current_state}`, `EV_SET_VIEW_MODE {mode}`,
`EV_TOGGLE_ZONE {zone}`, `EV_SEARCH {text}`, `EV_SHOW_ALL {zone}`,
`EV_SET_TRACES {info, pending}`, `EV_COPY_ALL`, `EV_LANGUAGE_CHANGED`,
`EV_REFRESH`, `EV_SHOW`, `EV_HIDE`. It publishes `EV_SET_GCLASS_TRACE {gclass,
levels, set}` -- only when the host handed it `traces`, which is the host that
can set them and declares it (the gobj tree, 7.27.27).

**The layout** (7.27.27): the head says what the gclass is called, how many
gobjs of it there are (`1 instance`, `4 instances`), the instance the reader
came from with its state, and the methods it implements as chips. Then the
SHORT zones, the machine and the trace levels, side by side when the VIEWER is
at least `70rem` wide; then the long tables, attributes and commands, across
the whole width with their descriptions visible, each showing 20 entries and a
**show all N** button (a search shows every match, capped or not). The width
is the VIEWER's, a container query: up to 7.27.26 it was a media query on the
screen, so a 720px window on a wide screen got two columns of 330px, and the
attributes table scrolled its defaults and descriptions out of sight. The
order is new too: C_YUNO's 64 attributes and hundred commands came first and
pushed its methods and trace levels 7000px down, beside a machine of two
events.

**Its traces, when `traces` is given** (`{info, pending}`, `info` the four
answers `{gclass_levels, global_levels, gclass_on, global_on, error}`): the
trace levels zone has one box per level for **every gobj of the gclass**, its
own levels and the kernel's; a level the whole yuno traces is locked. A box
publishes `EV_SET_GCLASS_TRACE` and locks the zone until `EV_SET_TRACES` hands
back what the backend says. Without `traces` the levels are only listed.

`gclass_view_model.js` is where the document becomes the view, and it reads
**both dialects of it**. The C kernel and the browser registry answer the same
document in different words, and a viewer that knew only one drew half a page
for the other side:

| key | C kernel | browser |
|---|---|---|
| `flag` | `"SDF_RD\|SDF_PERSIST"` | `["SDF_RD", …]` |
| `type` | `"string"` | `"DTP_STRING"` |
| command name | `command` | `id` |
| parameter name | `parameter` | `id` |
| trace levels | `info_gclass_trace` (dict) | `trace_levels` (array) |
| action | the literal `"action"` | the function's name |

The last one is not a rename: `states2json()` cannot name an action, so a cell
from a **backend** gclass says THAT there is one and never which. The viewer
draws a mark rather than printing a name nobody wrote — and an em dash for the
third case, an event declared with NO action (`{EV_TX_READY, 0, 0}`, which
C_WEBSOCKET has in all four states): legal in that state, and deliberately
doing nothing.

**The machine is a matrix**, rows = events and columns = states — the shape the
FSM is declared in, and the one that survives 12 events against 3 states as
well as 86 commands against one. Two things it says that a JSON dump cannot:

- **An empty cell is information.** An event with no action in a state is not
  ignored, it is refused with *"Event NOT DEFINED in state"*, so the empty
  cells are the map of what breaks. They are hatched, never blank.
- **A state nothing declares a way INTO is marked.** An action may jump with
  `gobj_change_state()` — `C_IEVENT_CLI` reaches `ST_SESSION` that way — and no
  description can see inside an action. Marking it is the alternative to
  drawing the working half of a gclass as unreachable.

Events declared but handled in no state are OUTPUT events: they leave the
matrix (one empty row per column says nothing) and are listed under
*publishes*, one a row with its flags after it in their own quiet type (as a
line of chips, `OUTPUT_EVENT` and `PUBLIC_EVENT` read as two more events). The
count of the zone says what it counts, `1 state · 2 events`, and the legend
draws only what is on screen: the hatch when an empty cell is drawn, and the
mark of an action the backend does not name when there is one. The `raw` view keeps the description verbatim — it is the
authoritative answer of the backend and is never thrown away.

### C_YUI_FSM_GRAPH — the machine, drawn

The machine zone's second view, switched from a pair of buttons inside the
zone (the zone heading is itself a button, and a button inside a button is not
a control). The matrix stays the default; the graph earns its place where the
matrix is worst — many states, few events each — and in graph mode the machine
takes the whole width and its pair, the trace levels, goes under it, because
half of a viewer is where six states stop fitting.

Attrs: `fsm` (the `fsm` block of the view model), `current_state`,
`$container`, `canvas_id`, `wide`, `layout` (`dagre-lr` | `dagre-tb`). Events
in: `EV_SET_FSM {fsm, current_state}`, `EV_CHANGE_LAYOUT {layout}`, the camera
set (`EV_ZOOM_IN` / `EV_ZOOM_OUT` / `EV_ZOOM_RESET` / `EV_CENTER`),
`EV_RESIZE`, `EV_THEME_CHANGED`, `EV_LANGUAGE_CHANGED`, `EV_SHOW`, `EV_HIDE`.
It publishes nothing.

What it refuses to draw is the interesting half:

- **One edge per PAIR of states**, not per transition, labelled with the events
  that make the jump (three, then a count). G6 draws overlapping edges on top
  of each other, so a second edge between the same two states is invisible and
  nothing tells the reader it is there. A RECIPROCAL pair (`A -> B` and
  `B -> A`) is bowed apart into two arcs — with the SAME `curveOffset` on both,
  because G6 measures it from each edge's own direction, and with the type
  varied through a FUNCTION on `edge.type`, because a `type` written on the
  datum is overridden by the graph-level default.
- **An event a state handles without leaving is not an edge.** Ten self-loops
  on one card say nothing a number cannot say better, so the card carries
  `n events · m leave` instead.

It fits with `fitCenter()` then `fitView()` — the house pair; `fitView` alone
leaves an html-node graph off centre — and never below `MIN_READABLE_ZOOM`
(0.5), the same floor `C_G6_NODES_TREE` uses: a six-state machine fits a panel
at 38%, which is the whole graph and worth nothing.

> **Mount before you start a hosted view.** `mt_create` builds the DOM;
> `mt_start` renders it, and a view that measures a canvas or observes its box
> needs to be IN the document by then. A host that creates a viewer, reads its
> `$container` and hands it to a window as `body` must therefore start the
> viewer **after** the window — the window is what puts it in the document.
> Started before, a graph viewer measures nothing, attaches no
> `ResizeObserver`, and its canvas keeps its birth size for the life of the
> window while everything resizes around it (fixed in 7.23.31).

### Badges — a count on a toolbar item or a menu entry

```js
/*  app_config.json — a toolbar item and a menu entry; the fields seed the
 *  FIRST paint only  */
"toolbar": {"items": [
    { "id": "bell", "icon": "yi-triangle-exclamation", "align": "end",
      "aria_label": "alarms", "badge": 0,
      "action": {"type": "navigate", "route": "/alarms"} }
]},
"menu": {"primary": {"items": [
    { "id": "alarms", "name": "alarms", "icon": "yi-triangle-exclamation", "route": "/alarms",
      "badge": 0, "badge_tone": "warning",
      "target": {"stage": "main", "gclass": "C_ALARMS"} }
]}}

/*  the interface that matters: a count is a RUNTIME fact  */
yui_shell_set_toolbar_item_badge(shell, "bell", 3);
yui_shell_set_nav_item_badge(shell, "alarms", 3);
yui_shell_set_nav_item_badge(shell, "alarms", 3, "danger");   // with a tone
yui_shell_set_nav_item_badge(shell, "alarms", 0);             // clears it
```

An icon-only toolbar button is a link; the badge is what makes it a
**signal**. Without a number, an alarm bell cannot say whether anything needs
you — which is the reason to look at it at all. The same goes for the menu
entry that leads to the alarms.

Rules baked in, the same for both (`src/yui_badge.js` draws and paints them),
all for the same reason (a badge that lies costs more than no badge):

- **`0`, `""`, `null` and `false` all clear it.** A badge reading "0" is worse
  than none: it draws the eye to say nothing.
- **Over 99 renders `99+`.** The toolbar and an icon bar are fixed-width rows
  and a four-digit pill pushes its neighbours off a phone screen.
- **A string passes through** for the states that are not counts (`"!"`, `"…"`).
- **A tone, optional:** `"danger"` (the default look), `"warning"`, `"info"`,
  `"success"`, `"primary"` or `"link"` — Bulma's `is-<tone>` on the badge, to
  say HOW BAD the count is (the alarms coloured by the worst state among
  them). A fill: the raw Bulma token under its `-invert` ink, the same pair in
  both themes. **An unknown tone is logged** (`log_error`) and drawn with the
  default look. Each call states the WHOLE badge: a call without a tone draws
  the default look, so a call with three arguments works as it always did.
- **Unknown item id is a silent no-op**, so an app whose toolbar or menu has no
  such item does not log an error on every tick of whatever feeds the number.
- Writing the **same** value again touches no DOM.

**What a screen reader gets** (since `7.26.35`). The button or link carries an
explicit `aria-label`, and an explicit label **replaces** an element's content
for a reader -- inside a `<button>` (the toolbar, an accordion head) the badge
is not even in the tree. So:

- **The count is part of the control's NAME.** The control is labelled by
  itself and by its badge (`aria-labelledby="<control> <badge>"`,
  `name_control_with_badge()` in `yui_badge.js`): the self-reference reads its
  `aria-label`, which `refresh_language()` re-translates, and the badge adds its
  text -- *"Alarms 3"*, or *"Alarms"* while there is none. Nothing is composed
  in javascript, so a language switch keeps it right.
- **A change is SAID, with the name of what it counts**: *"Alarms, 3"*, in one
  live region of the shell (`.SHELL_BADGE_STATUS`, `role="status"`,
  visually hidden), which is always in the tree -- never hidden, never inside a
  control. `yui_shell_set_nav_item_badge()` and
  `yui_shell_set_toolbar_item_badge()` say it when the text a reader would see
  CHANGES and is not empty: the same count is no news, a count going away is
  not either, one coming back is. A menu entry drawn by three navs is said
  once. The name is the one its control says: a menu entry's `name`, else its
  `aria_label`, else its id (up to `7.26.41` an entry with only an
  `aria_label` was said by its id); a toolbar item's own key, `aria_label`
  first. The phrase is a key of its own, `"{{name}}, {{n}}"`, so a language
  orders and punctuates it its way; it goes through the translator the app gave
  the shell (`yui_shell_set_translator`), and it is TEXT: the name is not
  escaped for HTML (i18next escapes an interpolated value by default, and a
  name such as *"Événements d'alarme"* was read *"d&#39;alarme"*).
- **Every change of one turn of the loop is said, in ONE message**: a line of
  the region each (`.SHELL_BADGE_NEWS`), in the order they came. A reader
  hears the region as it stands when the turn is over, and up to `7.26.41`
  each change replaced its text -- so of two changes in one action only the
  second was ever said (the toolbar's count and a menu entry's, updated
  together by the same feed: exactly what the test-app's *alerts* button
  does). A badge that moves twice in the turn says its last count; one whose
  count goes away in the turn it came is not said at all (the badge shows
  nothing); two controls of one name with one count say it once. The next
  turn starts a message of its own: the shell posts itself
  `EV_CLOSE_BADGE_NEWS` on the first change of a turn, which closes it on the
  next one -- a deferral through the machine, not a time. A turn is
  therefore up to that delivery (`gobj_post_event()` runs it from a
  `setTimeout(0)`), not one task of the browser: a message of the socket
  already queued may be handled first, and what it changes joins the same
  message -- news that arrive together are said together.

  ```js
  /*  One action: both are said -- "Alerts, 3" and "Modals, 3"  */
  yui_shell_set_toolbar_item_badge(shell, "alerts", 3);
  yui_shell_set_nav_item_badge(shell, "modals", 3);
  ```

Up to `7.26.34` the badge was its own `role="status"`: it said *"3"* with no
word of what has three, it was `hidden` while empty -- so the first count was
most likely never said -- and inside a `<button>` it was not there at all. A
`C_YUI_NAV` used without a shell names its counts the same way, but says
nothing when one changes: the live region is the shell's.

**The menu entry's badge reaches every instance of the id.** A menu hosted by
two zones (a rail on desktop, an icon bar on a phone) draws the same entry
twice, and a drawer may repeat it: one `yui_shell_set_nav_item_badge()` call
paints them all (it sends `EV_SET_ITEM_BADGE` to every `C_YUI_NAV` of the
shell). And the value is KEPT — by each nav, in its `badges` attr, and by the
shell, for the navs it creates later — so a rebuild draws it again: a
`yui_shell_set_submenu()` with new item objects, a `submenu.index` landing
mounted after the call. Once the call has spoken for an id, its value wins
over the `badge` of any item with that id. It covers the entries of
`app_config.json`'s menus and submenus and the items given to
`yui_shell_set_submenu()`; the nodes of a `C_YUI_NODE` tree are not menu
items, and carry none.

Where it sits: on the corner of the icon where the entry is an icon over its
label (`icon-bar`, `cards`, a stacked item) or an icon alone; after the label
elsewhere (`vertical`, `drawer`, `submenu`, `tabs`, an `accordion` head or
leaf). A `breadcrumb` draws none, deliberately: a crumb names a step of the way
in, and the count belongs to the entry that leads there. Logical class
`NAV_ITEM_BADGE` (`TOOLBAR_ITEM_BADGE` in the toolbar), look `yui-badge`.

### Toasts — `yui_shell_show_info` / `_warning` / `_error`

`yui_shell_show_error(shell, "key", {t, timeout})` shows a non-blocking toast
(5000 ms by default, `timeout: 0` = until closed) and returns `{close()}`. A
string message of the same kind as a toast still on screen is not stacked
under it -- there is ONE toast per message -- but each call is a caller of its
own: it gets its own handle and its own time, and the toast goes when every
caller has closed its handle or timed out (7.25.8). The ✕ closes it for all.

```js
const a = yui_shell_show_error(shell, "the connection dropped", {t});             // 5 s
const b = yui_shell_show_error(shell, "the connection dropped", {t, timeout: 0}); // same toast
a.close();          // still shown: b holds it
b.close();          // gone
```

### A new build is deployed — `C_YUI_UPDATE_WATCH`

Every route of these apps is a hash, and neither a login nor a logout reloads
the page: a tab opened before a deploy runs the old bundle until somebody
reloads it by hand. It is wrong in two ways. A fix seems "not to work". And
the deploy removed the old lazy chunks, so the old page breaks the first time
it opens a view it had not loaded yet.

`C_YUI_UPDATE_WATCH` (7.27.29) compares the build of the page with the build
the server hands out now, and when they differ it shows a bar: *A new version
is available · 2.0.42 · Reload · ✕*. It never reloads by itself. Create it
once, OUTSIDE the shell, so it also covers the login:

```js
import {register_c_yui_update_watch} from "@yuneta/gobj-ui/src/c_yui_update_watch.js";

register_c_yui_update_watch();
// ... after gobj_create_yuno():
gobj_start(gobj_create_service("__update_watch__", "C_YUI_UPDATE_WATCH", {}, yuno));

// in the app's EV_ON_OPEN: a backend deploy often comes with a SPA deploy
let update_watch = gobj_find_service("__update_watch__", true);
if(update_watch) {
    gobj_send_event(update_watch, "EV_CHECK_BUILD", {}, gobj);
}
```

- **What identifies a build** is the `<meta name="yuneta-build">` that
  `yunetaHtmlPlugin` writes into `index.html` at build time (see *index.html*
  below): a hash of the names of the bundle's files, which carry the hash of
  their content. The same code built twice has the same stamp, so the deploy
  round's rebuilds announce nothing. The deployed stamp is read from the page
  itself, fetched again with `cache: "no-store"`. A page with no stamp
  (`vite dev`) watches nothing. A served page with no stamp (an error page, a
  hotel wifi's login) is not taken as a new build.
- **When it asks**: at start; when the tab is shown again, or the window gets
  the focus (at most once per `min_interval_ms`, 60 s); when the browser is
  online again; when a lazy chunk fails to load (`vite:preloadError`); every
  `period_ms` (1 h); and when the app sends `EV_CHECK_BUILD`. The periodic
  check is for a screen that is always in view and never gets the focus. It
  is a deliberate exception to *no polling*, approved for every SPA.
- **The bar**: in the shell's notification layer, above the dialogs, and in
  `document.body` when there is no shell. It follows the shell across a logout.
  The ✕ hides it for that build only, and a later deploy shows it again. A
  rollback to the running build takes it away.
- **Its language** follows the live shell's `EV_LANGUAGE_CHANGED`
  (`yui_shell_language_changed()`). On the login there is no shell to publish
  it, so the app's login language switch calls
  **`yui_update_watch_language_changed()`** after switching its i18next
  (7.27.30+). It sends `EV_LANGUAGE_CHANGED` to every live watch, so the bar
  is re-translated through the watch's FSM. With a shell up too, the second
  refresh is harmless:

  ```js
  import {yui_update_watch_language_changed} from "@yuneta/gobj-ui/src/c_yui_update_watch.js";

  // the login's language button, after switching the i18next language:
  switch_locale(locale);
  yui_update_watch_language_changed();    // or (gobj), the gobj that switched
  ```
- **Attributes**: `min_interval_ms`, `period_ms` (0 = off), `with_bar`
  (false: no bar, the app listens to `EV_NEW_BUILD`), `$parent`, and
  `before_reload`, a function that can veto the reload when there are unsaved
  edits:

  ```js
  gobj_create_service("__update_watch__", "C_YUI_UPDATE_WATCH", {
      before_reload: () => !form_is_dirty() ||
          yui_shell_confirm_yesno(shell, "all changes will be lost")
  }, yuno);
  ```

- **Output events** (optional subscribers, `subscriber` attr):
  `EV_NEW_BUILD {running, deployed, version}` and
  `EV_BUILD_CURRENT {running}`.
- **Consumer i18n keys**: `new version available`, `reload`, `close`.
- **The deploy scripts** upload with `rsync --delete-after --delay-updates`:
  the new files appear together at the end, and the old ones are removed only
  after them, so a page loaded during the upload never gets an `index.html`
  whose chunks are not there yet.

### Modals — `yui_shell_show_modal` and the `before_close` veto

`yui_shell_show_modal(shell, $box, opts)` is the standard popup: pass
`{dialog:true}` for the adaptive dialog (centered card with the X top-right on
desktop, full-screen sheet with a back arrow on mobile), and the shell wires
Escape / backdrop / browser Back for you. It returns a `close()`.

**The width of a dialog on a desktop.** The card is 640px at most, a width for
a question with two buttons. `wide: true` raises it to 1000px, for a document (a
json viewer, a record, a log). `max_width` sets it to a CSS length (7.32.17+),
for a document that 1000px does not hold, and it wins over `wide`. On a phone
the dialog is the full-screen sheet, and neither option changes that. A value
that is not a CSS length, or a modal without `dialog: true`, is ignored with a
warning. The option is the custom property `--yui-dialog-max-width` of the
modal, so an app does not need a CSS rule over gobj-ui's to widen a dialog.

```js
yui_shell_show_modal(shell, $table_box, {
    dialog:        true,
    title:         "deploy history",
    logical_class: "DEPLOY_HISTORY_SHEET",
    max_width:     "1200px",        // the columns of the table need 1130px
    t:             t,
});
```

**`opts.before_close`** guards the dismiss. It is consulted on every
*user-driven* close — Escape, backdrop, the X / back-arrow, browser Back — and
returning **`false` vetoes** it, so the caller can run its own flow instead (the
canonical case is an unsaved-changes prompt that closes the modal itself once
confirmed). On a vetoed browser-Back the history entry is re-armed, so Back
keeps working afterwards. With no guard a modal closes exactly as it always
did, and the returned `close()` always closes **unconditionally** — the veto is
for the user's dismiss, not for the code's.

**A guard that ASKS returns the question's promise** (7.26.38+). It tells the
modal when the question is over: a browser Back that asked gets its history
entry back THEN, below nothing. Opening the question and returning `false` put
the entry back at once, above the question's own -- so the next Back, the one
meant for the question, reached the modal, which asked again, and on a phone
(where Back is a gesture) every Back stacked one more question.

**What the promise SETTLES with is the answer.** `true` closes the modal, as a
`true` returned at once does; anything else -- `false`, `undefined` (what a
`.then()` that returns nothing settles with), a string, a rejection (logged as
a warning) -- is the veto, and a Back that asked gets its entry back when it
settles. A `true` that comes after the guard closed the modal itself closes
nothing twice. Up to `7.26.41` any promise was a veto, so an `async` guard --
which always answers a promise -- left a modal that nobody could close.

**An `async` guard closes with `return true`, never with `return;`.** Without
`async` a bare `return;` closes; with it, the guard settles with `undefined`,
which is the veto -- and when the guard opened nothing through the shell, no
question is on the screen and the modal simply does not close. That case is
said in the log (`7.26.43`+): *"before_close settled with undefined and asked
nothing"*. An `undefined` from a guard that asked is its "no", and says
nothing.

```js
/*  An async guard: true closes, false keeps it up  */
before_close: async () => {
    const kw = {};
    gobj_send_event(form, "EV_WINDOW_TO_CLOSE", kw, gobj);
    if(!kw.abort_close) {
        return true;
    }
    return yui_shell_confirm_yesno(shell, "all changes will be lost", {t});  // true on "yes"
},
```

The guard below closes the modal itself on "yes", through an event, and its
`.then()` returns nothing: a veto in both cases, as before.

```js
const sheet = yui_shell_show_modal(shell, $body, {
    dialog:       true,
    title:        "device settings",
    t:            t,
    before_close: () => {
        const kw = {};
        gobj_send_event(form, "EV_WINDOW_TO_CLOSE", kw, gobj);
        if(!kw.abort_close) {
            return true;
        }
        return yui_shell_confirm_yesnocancel(shell, "all changes will be lost", {t})
            .then((answer) => {
                if(answer === "yes") {
                    gobj_send_event(gobj, "EV_CLOSE_SHEET", {}, gobj);  // its action: sheet.close()
                }
            });
    },
    on_close:     () => {
        gobj_send_event(gobj, "EV_SHEET_CLOSED", {}, gobj);  // its action: destroy the form
    }
});
```

### Confirmations — and the red one, `yui_shell_confirm_danger`

`yui_shell_confirm_yesno(shell, message, opts)` asks a question and resolves to
a boolean. Its yes is `is-link`, the right colour for *"do you want to
continue"*.

**`yui_shell_confirm_danger(shell, message, opts)`** is the same call with a
**red** confirm button and the error icon (`type: "danger"` by default). Use it
whenever the yes destroys something — deleting an account, dropping a record.
The two must not look alike: the destructive one is precisely the one that must
not be clicked by reflex.

**The answers are in the order of Android, iOS, macOS and GNOME** (7.32.14):
the answer that changes nothing on the left, the action on the right, also in
the DOM, so Tab follows what the eye sees.

| Question | Buttons, left to right | Escape, the X, the backdrop, Back | Focus (Enter) |
|---|---|---|---|
| `yui_shell_confirm_ok` | `ok` | `ok` | `ok` |
| `yui_shell_confirm_yesno` | `no`, `yes` | `no` (`false`) | `yes` |
| `yui_shell_confirm_danger` | `cancel`, red `delete` | `cancel` (`false`) | `cancel` |
| `yui_shell_confirm_yesnocancel` | `no`, `cancel`, `yes` | `cancel` | `yes` |

The **safe answer is named, not placed**: the button flagged `dismiss` in
`shell_modals.js` is what Escape, the X, the backdrop, the browser's Back and a
stop of the shell give. The focus goes to the primary (blue) answer, and in the
red question, which has none, to the safe answer: Enter never presses the red
button. Up to 7.32.13 the action was the first button: the focus was on it, so
Enter deleted in the red question, and Escape gave the last button. A test or a
QA script picks an answer by `data-modal-button-value`, never by its position.

```js
if(await yui_shell_confirm_danger(shell, t("delete account detail"))) {
    /* only here has the red button been pressed */
}
```

**A number in the title and in the buttons** (since `7.42.3`). Each key takes
its parameters in an option with its name and `_params`: `title_params`,
`message_params` (for the message), `ok_label_params`, `yes_label_params`,
`no_label_params`, `confirm_label_params` and `cancel_label_params`.

```js
yui_shell_confirm_yesno(shell, "the nodes restart", {
    t:         t,
    title:     "update nodes",  title_params: {count: 273},
    yes_label: "update n",      yes_label_params: {count: 273},
    no_label:  "cancel"
});
```

```js
// en.js of the app: i18next takes the plural from `count`
"update nodes": "Update {{count}} nodes",
"update nodes_one": "Update {{count}} node",
"update n": "Update {{count}}",
```

A value is text: `R&D` is shown as it is, and a `<b>` in it is never markup.
A text with parameters does not follow a change of language while the dialog is
open, because `refresh_language()` translates from the key alone. The backdrop
of the dialog covers the control of the language, so a user cannot do it.

### `C_YUI_FORM` — choosing the bottom toolbar

By default the form shows **save + undo + clear + copy + paste**. The
`toolbar` attr takes the button names you want, in the order you want them:

```js
gobj_create("form", "C_YUI_FORM", {toolbar: ["save"]}, parent);   // one action
gobj_create("form", "C_YUI_FORM", {toolbar: []}, parent);         // no toolbar
```

Save/undo/clear stay on the left of the bar and copy/paste on the right — the
split the layout has always drawn — so dropping a whole group leaves no hole in
the middle, and **a toolbar left with a single group is centred**. An unknown
name is reported, not silently dropped: a typo would otherwise remove the save
button with no trace of why.

### Charts — the ink of the axes, on both schemes

uPlot is built for a white page: its axis labels are black, its grid 7% black.
`C_YUI_UPLOT` gives its axes the ink of the theme -- both of them: uPlot always
draws an X and a Y axis, and until 7.26.40 the Y axis kept uPlot's black, which
no one could read on the dark scheme. A uPlot built by the app itself takes the
same axes from `yui_uplot_axes()`, and redraws on a change of the theme
(`yui_watch_theme(gobj)` sends `EV_THEME`; its action calls `chart.redraw()`):

```js
import {yui_uplot_axes} from "@yuneta/gobj-ui/src/yui_uplot_ink.js";

new uPlot({width: 600, height: 300, series: [{}, {label: "temperature"}],
           axes: yui_uplot_axes([{}])}, data, $el);
```

**A chart that follows a window of time takes its next rows with
`EV_APPEND_DATA`** (7.33.2+). `EV_LOAD_DATA` turns every row it is given into
uPlot's columns, so a host that sent it the whole history with each new row
(a monitor: a row per second, the last fifteen minutes) built those columns
again every second. `EV_APPEND_DATA {rows, drop}` takes `drop` points off the
front of what the chart holds and adds `rows` at the end, their values put
through the rule of `EV_LOAD_DATA` (`"on"`/`"off"` are 1/0, `null` is a gap,
any other text is 0 and an ERROR, one for each series and not one for each
value):

```js
gobj_send_event(chart, "EV_LOAD_DATA", rows, gobj);         // once: the history

rows.push(row);                                             // each period
let dropped = 0;
while(rows.length && rows[0].tm < row.tm - window_seconds) {
    rows.shift();
    dropped++;
}
gobj_send_event(chart, "EV_APPEND_DATA", {rows: [row], drop: dropped}, gobj);
```

The host is the one that knows what the chart holds. An append the chart
cannot take is refused with an ERROR and changes nothing -- a chart that was
not loaded, a series added or deleted since the load, more points to drop
than it holds: send `EV_LOAD_DATA` again. Measured in Chromium with gui_agent's
Monitor (4 charts, 40 series, 900 rows): the columns built again were 11.2 ms
of the 25.3 ms of a period.

**The moments of a time axis are the app's language, 24 hours** (7.26.52).
uPlot writes them from templates of its own, in English and 12 hours: `3pm`,
`3:05pm`, `10/14` (month first) on the ticks, `2026-10-14 3:05pm` in the
legend. `C_YUI_UPLOT` gives it `fmtDate: yui_uplot_fmt_date(() =>
i18next.language)` (`yui_uplot_time.js`): the ticks read `15:00`, `15:05`, es
`14/10` / en `10/14`, and the legend reads as every other time a view shows
(`14 oct 2026, 15:05:09`). It subscribes to the shell's `EV_LANGUAGE_CHANGED`
and redraws the axes and the legend. A uPlot built by the app takes the same
option:

```js
import {yui_uplot_fmt_date} from "@yuneta/gobj-ui/src/yui_uplot_time.js";

new uPlot({..., fmtDate: yui_uplot_fmt_date(() => i18next.language)}, data, $el);
// on EV_LANGUAGE_CHANGED: chart.redraw(true, true); chart.setLegend(null, false);
```

An axis whose host gives its own `values` writes them as the host says.

The values of the point under the cursor are also in a box beside the pointer,
over the chart (7.34.1). Up to 7.34.0 they were only in the legend, under the
chart. The box shows the X value, then a row for each series that the legend
shows: its color, its label and its value. The box writes a value with the
`value` function of the series, as the legend does, so a unit or a `%` shows in
both. A point with no value shows `–`. The row of the series nearest to the
pointer is in bold. The box goes below and to the right of the pointer, goes to
the other side when it does not fit, and never goes out of the plot. When the
rows do not fit in the height of the plot, its last row gives the number of
rows left out (`+3`). The legend does not change. The mouse goes through the
box, so a click on the chart stays a click on the chart. Charts that sync
their cursors (uPlot's `cursor.sync`) show the box only in the chart under the
pointer (7.34.2). `C_YUI_UPLOT` adds the box unless its `tooltip` attribute is
`false`. A uPlot built by the app adds the
plugin of `yui_uplot_tooltip.js`:

```js
import {yui_uplot_tooltip} from "@yuneta/gobj-ui/src/yui_uplot_tooltip.js";

new uPlot({..., plugins: [yui_uplot_tooltip()]}, data, $el);

gobj_create_pure_child("chart", "C_YUI_UPLOT", {tooltip: false}, gobj);   // no box
```

The box hides while a button of the mouse is pressed (7.34.5). A drag selects a
span to zoom, and the box covered the selection where it grows. The box shows
again when the button is released.

### Charts — the frame of every chart

Every chart wears the same frame (`yui_uplot_frame.js`, 7.34.5): a head over
the plot. The head holds the title, the unit and the button of the series. The
button opens or folds the legend of uPlot, and the legend is folded at first.
The values of the point under the cursor are in one place at a time: in the
legend when it is open, and in the box beside the pointer when it is folded.
So a reader who wants to drag a span with nothing over the plot opens the
legend.

| Logical class | What it is |
|---|---|
| `UPLOT_CHART` | The chart. It has the class `is-series-open` while the legend is open. |
| `UPLOT_CHART_HEAD` | The head: one line. |
| `UPLOT_CHART_TITLE` | The title, `UPLOT_CHART_NAME`, and the unit, `UPLOT_CHART_UNIT`. It is cut with "…" on a narrow chart, and its `title` gives the whole name. |
| `UPLOT_SERIES_TOGGLE` | The button: the word "series", the number of series and a chevron. A chart narrower than 16rem drops the word. |
| `UPLOT_CHART_PLOT` | Where uPlot draws. |

With `persist_id`, the browser remembers the legend open or folded for that
chart (localStorage, `yui_uplot_series_open:<persist_id>`). Only a choice of
the reader is written. A chart that the reader never toggled follows the
default.

A click on the button is the event `EV_TOGGLE_SERIES {chart: <name>}` to the
gobj of the frame, and the action of the event calls `frame.toggle()`.
`C_YUI_UPLOT` takes the frame in its attribute `frame`, puts it in its
`$container`, and handles the event itself:

```js
import {yui_uplot_frame} from "@yuneta/gobj-ui/src/yui_uplot_frame.js";

gobj_create_pure_child("rate", "C_YUI_UPLOT", {
    $container: $box,
    frame: yui_uplot_frame({
        title:      "records by second",   // an i18n key, or none
        unit:       "kWh",                 // a symbol, not translated, or none
        persist_id: "scenario-rate",       // none: the browser remembers nothing
    }),
}, gobj);
```

An app that makes its own uPlot gives the frame its gobj and a name. It puts
the frame in the page, gives uPlot the plot of the frame and the plugin of the
frame, and declares the event in its FSM. The plugin is the box (with the
legend folded) and the count of the series on the button.

```js
let frame = yui_uplot_frame({gobj, name: "day", title: "consumption by day",
                             unit: "kWh", persist_id: "consumption-day"});
$parent.appendChild(frame.$chart);
new uPlot({..., plugins: [frame.plugin()]}, data, frame.$plot);

// FSM: ["EV_TOGGLE_SERIES", ac_toggle_series, null]
function ac_toggle_series(gobj, event, kw, src)
{
    gobj.priv.frames[kw.chart].toggle();
    return 0;
}
```

`frame.plugin({tooltip: false})` gives the count without the box. The title
is a key that `validate-locales` reads at the call of `yui_uplot_frame()`. An
app that uses the frame needs two keys of the library in its locales:
`series` and `show or hide the series under the chart`.

### Charts — the zoom, with the mouse and with the fingers

`C_YUI_UPLOT` zooms its time axis, the X (`yui_uplot_zoom.js`, 7.34.6):

| Where | To zoom | To show all the data again |
|---|---|---|
| A mouse | Drag over the plot, as in uPlot. | A double click. |
| A touch screen | Two fingers: move them apart to zoom in, and together to zoom out. Move the two fingers to pan. | A double tap, or a pinch that opens wider than all the data. |

The zoom stays when new data comes (`EV_LOAD_DATA`, `EV_APPEND_DATA`), so a
live chart keeps the span that the reader chose. With one finger, the page
scrolls as before. A tap shows the values of the point, in the box beside the
pointer or in the legend (7.34.7). They stay until the next tap: on the chart
they move to the new point, and off the chart they go. `zoom: false` gives the
drag of uPlot alone, and new data undoes it:

```js
gobj_create_pure_child("rate", "C_YUI_UPLOT", {$container: $box, zoom: false}, gobj);
```

A chart can give its X a `range` that is its own window, for example the last
fifteen minutes up to now. `C_YUI_UPLOT` wraps that `range` with
`yui_uplot_zoomable_range()`, so the window is what the chart shows until the
reader zooms:

```js
gobj_create_pure_child("rate", "C_YUI_UPLOT", {
    $container: $box,
    scales: {x: {time: true, range: () => [now - 900, now]}},
}, gobj);
```

An app that makes its own uPlot takes the three parts of the module:

```js
import {yui_uplot_zoom, yui_uplot_zoomable_range, yui_uplot_set_data}
    from "@yuneta/gobj-ui/src/yui_uplot_zoom.js";

let u = new uPlot({...,
    scales: {x: {time: true, range: yui_uplot_zoomable_range(() => [first, last])}},
    plugins: [yui_uplot_zoom()],
}, data, $el);

yui_uplot_set_data(u, next_data);       // not u.setData(next_data): it keeps the zoom
```

`yui_uplot_zoomed(u)` is `true` while a zoom of the reader stands.

Up to 7.34.5 three things went wrong:

- uPlot passes the span of a drag through the `range` of the X. A `range` that
  answered its window to every call answered it to the drag too, so the chart
  never zoomed. The charts of the scenarios of the deploy center had this
  defect. `yui_uplot_zoomable_range()` sends to the chart's `range` only
  the span of the data. uPlot asks for that span at the start, at a
  `setData()` and at a double click. Any other span is a zoom, and it is
  answered as it is.
- `setData()` fits the X to the data again, so a live chart lost the zoom at
  its next reading. `yui_uplot_set_data()` loads the data and sets the zoom
  again in one `batch()`, so the chart is drawn once.
- uPlot reads no touch, so a touch screen had no zoom. The plugin listens to
  the touches over the plot, and sets `touch-action: pan-x pan-y` there. The
  browser then scrolls with one finger, and leaves the pinch and the double
  tap to the chart.
- Up to 7.34.6 a tap showed the values for no time at all. After a tap the
  browser sends a mouse to the point, and uPlot shows the values there. Then
  the browser sends `mouseleave` at once, and uPlot hid them. The plugin wraps
  uPlot's `mouseleave` (its `opts` sets `cursor.bind.mouseleave`, and keeps
  one that the app binds): it skips the one that comes right after a tap. At a
  later touch off the chart the browser sends no `mouseleave`, because its
  mouse left already, so the plugin takes the values away itself.

A zoom of the reader ends with a double click, a double tap, a pinch wider than
all the data, or anything else that sets the X: a `setData()`, or a
`setScale()` of the app. The plugin learns of a drag from uPlot's `setSelect`
hook, which uPlot fires before it sets the X. It changes no state of a gobj,
as uPlot's own drag changes none, so the gestures do not go through an FSM.
The module has no key of i18n and no CSS. Test: `src/uplot_zoom.test.js`, with
the real uPlot.

### Charts — `C_YUI_CHART`, the tiles of a dashboard

`C_YUI_UPLOT` is for a time series a person zooms, and G6 for a graph a person
explores. `C_YUI_CHART` (7.34.8) is for everything else a dashboard shows: one
gclass, whose attribute `kind` says which chart. The data comes by event.

```js
import {register_c_yui_chart} from "@yuneta/gobj-ui/src/c_yui_chart.js";

register_c_yui_chart();

let chart = gobj_create_pure_child("ram", "C_YUI_CHART", {
    $container: $box,
    kind: "gauge",
    title: "memory in use",             // an i18n key; "" for no head
    unit: "%",
    height: 160,                        // the width follows the container
    options: {zones: [
        {upto: 60, state: "ok"}, {upto: 85, state: "warn"}, {upto: 100, state: "down"},
    ]},
}, gobj);
gobj_start(chart);
gobj_send_event(chart, "EV_LOAD_DATA", {data: {value: 72}}, gobj);
```

| Event | kw | What it does |
|---|---|---|
| `EV_LOAD_DATA` | `{data}` | All the data, as the kind takes it. No data: `ST_EMPTY`, and the chart says "no data" |
| `EV_APPEND_DATA` | `{rows, drop}` | More rows for a kind of rows. `drop` takes the oldest off first. Refused in `ST_EMPTY` |
| `EV_SET_OPTIONS` | `{kind, options}` | Another kind, other options, or both |
| `EV_CLEAR` | `{}` | No data |
| `EV_MARK_CLICKED` | `{kind, datum}` | Published on a click on a mark, only with the attribute `with_click: true` |

A host that sets `with_click` declares `EV_MARK_CLICKED` in its FSM. It is off
when omitted, so a host that does not ask for it has nothing to declare.

**A datum says its `state`, never its color.** The states are `ok`, `warn`,
`down`, `info` and `none`, and each has one color in every chart of every app
(`yui_chart_ink.js`). An item with no state takes its place in the palette of
the uPlot charts. `color` (any css color) is for the case no state covers.

**The kinds of rows** take an array of records, as a topic gives them: sorted
by X. `x` names the field of the X (`"tm"` when omitted, in seconds) and
`series` the fields to draw (every numeric field when omitted). A line leaves
out a row with no X or no Y:

```js
// line: `area: true` fills under it, `last_label` writes the last value,
// `events` marks moments with a dashed line and a pill
{kind: "line", options: {
    series: [{id: "cpu", label: "cpu"}], area: true, last_label: true, y_min: 0, y_max: 100,
    events: [{x: 1766189250, label: "deploy 7.0", color: "#8b5cf6"}],
}}
data: [{tm: 1766188800, cpu: 41.2}, {tm: 1766188803, cpu: 43.0}]

// area: the series stacked
{kind: "area", options: {series: [{id: "web", label: "web"}, {id: "api", label: "api"}]}}
data: [{tm: 1766188800, web: 40, api: 28}]

// band: the room between two fields, and a line
{kind: "band", options: {line: "p50", bands: [{lo: "p50", hi: "p95"}, {lo: "p95", hi: "p99"}]}}
data: [{tm: 1766188800, p50: 34, p95: 52, p99: 70}]

// stacked_bars: a bar per row
{kind: "stacked_bars", options: {series: [
    {id: "ok", label: "2xx", state: "ok"}, {id: "e5", label: "5xx", state: "down"}]}}
data: [{tm: 1766188800, ok: 940, e5: 12}]
```

A chart that follows a window of time keeps `max_rows` rows and drops the
oldest by itself:

```js
// options: {max_rows: 400}
gobj_send_event(chart, "EV_APPEND_DATA", {rows: [{tm: 1766220000, cpu: 41}]}, gobj);
```

**The kinds of items** take an array:

```js
{kind: "bars"}                  data: [{label: "auth", value: 95, state: "warn"}]
{kind: "bars", options: {horizontal: true}}
{kind: "histogram", options: {bins: 24}}
                                data: [41, 57, 212, 63]       // counted in classes here: 10,000 at most
{kind: "donut", options: {inner: 0.6}}                        // inner: 0 is a pie
                                data: [{label: "db", value: 480}, {label: "logs", value: 290}]
{kind: "treemap"}               data: [{label: "db", value: 480}]
{kind: "funnel"}                data: [{label: "received", value: 12400}, {label: "stored", value: 9650}]
{kind: "waterfall", options: {total: "now"}}
                                data: [{label: "start", value: 420}, {label: "gc", value: -140}]
{kind: "topn", options: {max: 100}}
                                data: [{label: "yuno_gate", value: 82, points: [9, 11, 8, 12]}]
{kind: "status_grid"}           data: [{label: "node-01", state: "ok"}, {label: "node-02", state: "down"}]
{kind: "boxplot"}               data: [{label: "api", min: 30, q1: 92, median: 132, q3: 180, max: 215, outliers: [282]},
                                       {label: "db", values: [41, 57, 212]}]  // worked out here
{kind: "scatter", options: {x_label: "size (kB)", y_label: "latency (ms)"}}
                                data: [{x: 120, y: 48}, {x: 210, y: 410, state: "down", label: "outlier"}]
{kind: "state_timeline", options: {from: 1766188800, to: 1766275200}}
                                data: [{label: "db", spans: [{from: 1766188800, to: 1766219800, state: "ok"},
                                                             {from: 1766219800, to: 1766225800, state: "down"}]}]
{kind: "calendar"}              data: [{date: "2026-12-20", value: 31}]
                                // from the first date to the last: 3,700 days at most
```

**The kinds of one object:**

```js
{kind: "kpi"}                   data: {label: "last 30 days", value: 99.94, unit: "%", delta: 0.02}
{kind: "sparkline"}             data: {value: 1420, unit: "/s", points: [8, 18, 28, 20, 44]}
{kind: "gauge"}                 data: {value: 72, min: 0, max: 100, label: "RAM"}
                                // with options.zones a needle over the zones; with none the ring fills
{kind: "bullet"}                data: {label: "Q4", value: 230, target: 252, ranges: [112, 196], max: 280}
{kind: "heatmap"}               data: {rows: ["node 1"], cols: ["00 h", "06 h"], values: [[0.2, 0.55]]}
                                // options.thresholds: [{upto: 0.4, state: "info"}, ...]; with none, a ramp
                                // as many columns as the longest row: 4,000,000 cells at most
{kind: "radar", options: {max: 100}}
                                data: {axes: ["cpu", "memory", "disk"], series: [{label: "today", values: [72, 64, 48]}]}
{kind: "topology"}              data: {nodes: [{id: "api", state: "warn"}], edges: [{from: "gateway", to: "api", state: "ok"}]}
{kind: "sankey"}                data: {nodes: [{id: "grid"}, {id: "site"}], links: [{from: "grid", to: "site", value: 620}]}
```

`topology` is a picture of a few nodes, laid out from left to right as the data
flows. A graph a person edits, folds or searches is G6's.

**An app adds a kind of its own.** A kind draws nothing: it is a pure function
that answers a scene, a list of marks in the pixels of its box
(`yui_chart_scene.js` lists the marks). The chart paints it, finds the mark
under the pointer and follows the theme:

```js
import {yui_chart_register_kind} from "@yuneta/gobj-ui/src/yui_chart_kinds.js";

yui_chart_register_kind("thermometer", {
    data: "object",                     // "rows", "items" or "object"
    layout: (data, options, box, env) => [
        {t: "rect", x: box.w / 2 - 6, y: 4, w: 12, h: box.h - 8, rx: 6, fill: env.ink.track},
        {t: "rect", x: box.w / 2 - 6, y: box.h - 4 - (box.h - 8) * data.value / 100,
         w: 12, h: (box.h - 8) * data.value / 100, rx: 6, fill: env.ink.states.down,
         d: {label: "temperature", text: env.fmt(data.value) + " °C"}},
    ],
});
```

The `d` of a mark is its datum: what the box beside the pointer shows (`label`,
and `text` or `rows`) and what `EV_MARK_CLICKED` carries. It is plain json.

**A kind that cannot draw its data throws an `Error` that says why.** The chart
shows "no data" and writes ONE error in the log. It writes the same cause again
only after a scene that was drawn. A chart that is fed is laid out at each
frame, so a bad row in its window does not write an error at each frame. The
calendar and the heatmap do this over their limits. One date with a digit too
many gives:

```text
deploys: cannot lay out the 'calendar': Error: the dates go from 2026-12-20 to
20226-12-20, 6647414 days: a calendar takes 3700
```

A kind of an app does it in the same way:

```js
layout: (data, options, box, env) => {
    if(!(data.value >= 0)) {
        throw new Error("the value is not a number from 0 up");
    }
    return [{t: "rect", x: 0, y: 0, w: box.w * data.value, h: box.h, fill: env.ink.palette[0]}];
}
```

**Speed is part of the contract.** What makes a chart cost its size on the
screen and not the size of its data:

- A line of more points than twice the pixels of its plot is cut to the lowest
  and the highest value of each pixel column. The line on the screen is the
  same.
- Many items are ONE mark (`rects`, `dots`), with typed arrays and nothing
  allocated per item. Past 5,000 items a canvas does not draw them one by one:
  their pixels are written in a buffer that is put on the canvas once.
- A scene of up to 400 things is painted as SVG (sharp at any zoom, printable),
  a larger one on a canvas. A chart fed with `EV_APPEND_DATA` is always a canvas.
  The attribute `engine` (`"svg"`, `"canvas"`) forces one.
- The formatters of the numbers and the moments are made once for each
  language. They cost more than the layout of a small chart (0.15 ms).
- Every change asks for a paint, and the paint is done once, in the next frame
  of the browser: twenty `EV_APPEND_DATA` in a frame are one layout. A chart
  out of the screen is not painted until it comes in.
- The mark under the pointer is drawn in a layer of its own. Moving the pointer
  paints no data again.
- A heatmap has 16 colors, not one per value: every cell of a color shares
  its pixel.

Measured in Chromium (headless, one CPU of the development container, a plot of
600x300 at a pixel ratio of 1, the median of 7 runs, in milliseconds):

| Chart | First layout | Layout again | Paint | Hit test |
|---|---|---|---|---|
| line, 400 rows | 1.2 | 0.1 | 1.1 | 0.003 |
| line, 200,000 rows | 7.5 | 3.9 | 11.0 | 0.003 |
| line, 1,000,000 rows | 38.5 | 8.6 | 9.5 | 0.002 |
| scatter, 100,000 dots | 9.5 | 3.3 | 4.1 | 0.118 |
| scatter, 1,000,000 dots | 71.5 | 40.1 | 34.4 | 2.392 |
| heatmap, 40,000 cells | 3.1 | 0.7 | 2.3 | 0.032 |
| heatmap, 1,000,000 cells | 25.4 | 15.1 | 26.4 | 0.811 |
| status_grid, 10,000 cells | 1.6 | 0.3 | 1.0 | 0.019 |
| status_grid, 100,000 cells | 2.3 | 1.4 | 3.4 | 0.072 |

"Layout again" is a resize or a change of the theme: what the kind worked out
of the data alone is kept until the data changes. The demo (`/charts`) holds 33
charts, one of them fed twenty times a second, at 16.7 ms a frame.

**i18n.** The title is a key. The labels of the data are data. The numbers and
the moments are written in the app's language, and again on the shell's
`EV_LANGUAGE_CHANGED`. An app that mounts the chart has these keys in its
locales: `no data`, `maximum`, `minimum`, `median`, `first quartile`,
`third quartile`, `target`, `value` (`validate-locales` asks for them).

### `C_YUI_FORM` — what closing it asks about

`changes` says the form is not what is stored: the reader changed it, or the
record lacks a field that has a default, and the form shows the default. The
save lights with it. **`edited`** (7.26.39+) says the READER changed it --
typed, cleared, pasted -- since it was loaded, saved or undone, and it is the
only thing a close asks about: the form answers `EV_WINDOW_TO_CLOSE` with
`abort_close` and the warning *"all changes will be lost"* when `edited` is
true. A record that lacks a defaulted field opens changed and closes without
a question; until 7.26.39 it asked on every close, about nothing the reader
would lose.

```js
const kw = {abort_close: false};
gobj_send_event(form, "EV_WINDOW_TO_CLOSE", kw, gobj);
if(kw.abort_close) {
    // the reader changed it: ask kw.warning before closing
}
```

What the reader does to a TABLE of the form -- edits a cell, adds a row,
deletes one, in a nested table too -- is `edited` like anything typed, whatever
the record the form opened with. Each table hears it from the moment it is
built (a nested one is built by its row, the first time the row is drawn); the
rows the form loads itself say nothing. In 7.26.39 and 7.26.40 a form that
opened changed did not hear its tables at all, so closing it lost a table edit
without a question. And the titles of those tables change language with the
shell's `EV_LANGUAGE_CHANGED` (7.26.41+), like the rest of the form.

What the reader TYPES in a cell editor is `edited` at once (7.26.46+), as in a
field of the form: Tabulator says `dataChanged` only when the editor commits,
so up to 7.26.45 a half-typed cell was not edited, and a host that asks
`edited` before it reloads or closes the form by code dropped it without a
question. A reload or a close by code still discards the open editor (it is
cancelled before the rows go): asking is the host's part, and `edited` is
what tells it to.

An edit the reader CANCELS -- Escape, or a box left as it was -- gives back the
`edited` and `changes` the form had when that editor opened (7.26.47+): what was
typed is gone, and up to 7.26.46 it still counted, so closing asked about a
change that no longer existed. Nothing is given back when anything else changed
the form while the editor was open (another cell committed, a paste): that
change is real.

Enter in a box of the form never submits it (7.26.47+). The table's "add"
button was the form's first submit button, so Enter in any field -- or in a cell
editor that stays open -- added an empty row; and a form of a single text box
reloaded the page.

A `time` / `now` column of a table is edited in a `datetime-local` box, to the
second, read and written as the form's own time field is (`form_time_value.js`:
an epoch in seconds, or an ISO text for a string column). Up to 7.26.45 it was
Tabulator's `datetime` editor with a luxon `format`, and nothing gives gobj-ui
luxon: it opened empty and threw when committed. Luxon is not taken in for one
editor. The cell shows the local clock as text, in the app's language and 24
hours -- es `14 mar 2026, 09:26:53`, en `Mar 14, 2026, 09:26:53`, the same
text as the time cells of `C_YUI_TREEDB_TOPIC_WITH_FORM` -- and writes it again
when the language changes (7.26.52; 7.26.47 to 7.26.51 showed
`2026-03-14 09:26:53`, and up to 7.26.46 the raw epoch). See *Dates → A time
shown as text*.

A date with a part cleared is not a value. The box answers `""` for it, as for an
empty box, and only `validity.badInput` tells them apart: Enter leaves the editor
open, outlined and with `aria-invalid`, until the date is whole again or Escape;
leaving the cell cancels, and the cell keeps its time (7.26.47+; up to 7.26.46
one Backspace and Enter erased the stored time). **To clear a time on purpose,
clear every part of the box**: an empty box writes `null`, and the box is no
longer said invalid once its last part is cleared (7.26.49: Chromium says no
`input` for it, the value stays `""`). Inside the box the Left and Right arrows
move between its parts; Tab is the table's: it leaves the cell and opens the
editor of the next one (Chromium and Firefox). Enter on a time left as it was
is a cancel, on the hour too (7.26.49): the browser writes `…T02:30:00` back as
`…T02:30`, so the text never matched, and in the hour that repeats in autumn
the epoch of the wall time is the earlier one -- Enter wrote -3600 s.

The form's own time field and the cell editor read and write a column the same
way (7.26.47+): an epoch in seconds, an ISO text for a `string` column, and an
empty box for a column that holds no time. Up to 7.26.46 the field read every
column with `parseInt` -- an ISO text as 2026 seconds, in January 1970 --, wrote
the epoch into a `string` column, and showed no time as January 1970, which a
save wrote back as `0`. A template field written `"time.writable"` (no real
type) is an epoch (7.26.49): the template grammar gives such a spec `string`,
and 7.26.47 read it as an ISO text -- the field showed no time and a save wrote
`null` over it. Write `"string.time.writable"` for an ISO text. Like the cell,
a field the reader did not change is saved as the record had it (7.26.51): the
form keeps the value it filled the box from and the text the box reads back,
and a box that still shows that text gives back that value. Up to 7.26.50 a
save converted the box again, and a time in the second pass of the hour that
repeats in autumn went back -3600 s; a template field too. A load, an undo
or a paste fills the box again and keeps the new value; a clear drops it.

A field Save refuses (a required box left empty, a date with a part cleared)
is outlined AND carries `aria-invalid`, and the line under it is its
`aria-describedby` (7.26.49; up to 7.26.48 only the outline said it, which a
reader does not see). The line holds the form's own sentence for an empty
required box and the browser's for the rest (`validationMessage`, in the
browser's language).

A table hears the reader through Tabulator's `dataChanged`, which Tabulator
does not say for `setData()` / `replaceData()`, nor when its `history` module
undoes or redoes a cell edit or a row move (`Ctrl+Z`; a row added or deleted
is said). The form uses none of them (it loads with `addData()`, and `history`
is off); a host that does -- through `$table.tabulator`, or by turning
`history` on in `tabulator_settings` -- marks the form edited itself with
`EV_RECORD_CHANGED`.

**Undo gives the tables back the rows the form was loaded with** (7.26.43+).
Tabulator keeps the objects it is given and writes a cell edit into them, so
the form hands each table its own copy of the record's rows. Up to 7.26.42 it
handed the record's own: an edit wrote into the record (and into the host's
object, when the host kept the one it sent), Undo loaded that record again --
the edit -- and cleared `edited`, so the close did not ask and a later save
sent what the reader believed undone. What a save publishes is a copy too, so
an edit after the save does not reach what the host was given.

A row's nested tables live as long as the row: a reload, an Undo, a Clear, a
row the reader deletes and the form's destroy destroy them, and a row drawn
again (a forced `redraw(true)`, a column rebuilt) keeps them with their rows.
Up to 7.26.42 nothing destroyed them -- five reloads of two rows left ten
orphan tables in Tabulator's registry, for the life of the page -- and a row
drawn again built new ones, empty. A table loads its rows in ONE call
(`addData()`) and is redrawn once; it added them one by one and redrew the
table after each, so 300 rows took 20 s to load (0.14 s now), and 300 with a
nested table each 39 s (3 s now).

A host marks the form edited again with `EV_RECORD_CHANGED`, when what the
reader changed is unsaved once more: a save the form published but the host
could not send (the transport was down). The form keeps its values, lights
its save, and the next close asks.

```js
// the save never left: what the reader typed is still theirs to lose
gobj_send_event(form, "EV_RECORD_CHANGED", {}, gobj);
```

### `C_YUI_FORM` — which field is editable, and the one `writable` does not govern

A form opened to LOOK at a record has no editable field: that is a property of
the opening (`readonly`), not of the schema, and it wins over everything. Under
it the schema decides — a column needs `writable` — **with one exception, and
it is the whole of linking: an fkey.**

`writable` governs the WRITE of a column's VALUE, and an fkey is not written,
it is **linked**. An fkey is normally declared with no `writable` flag at all
(`treedb_authzs`'s `users.roles` is `['fkey']`, and so is almost every fkey in
the tree), so reading "not writable" as "not editable" takes away the only way
to link a record to its parent — with `users.roles`, the only way to give a
person a role. The other half of the same rule is in the topic view, where the
record travels back: it sends "the writable cols, the fkeys (a link is edited
by linking) and the pkey". The two halves have to agree; when they did not, the
form disabled the control whose value the save was still waiting for.

The rule lives in `form_field_readonly.js`, pure and tested. A `file` column is
an fkey too (`['fkey','file']`) and is deliberately NOT covered: it answers
`type: "file"`, its bytes travel beside the record, and the SDK declares as
legal a `file` column that only a load fills.

**And `readonly` is an attribute of a TEXT control and of nothing else.** A
`<select>`, a checkbox and a radio accept it and let the reader change the
value anyway; only `disabled` stops them, and tom-select has to be told through
its API. So the form applies `disabled` to those three, and the record is still
read from a disabled control — it is collected by reading each marked control,
never by submitting the form.

### `C_YUI_FORM` — which rows a click selects

A form's tables select no rows unless the host asks Tabulator for it in
`tabulator_settings` (`selectableRows`: `true`, or how many). The form's
`selectable` (`true` by default) then says whether a click selects: it is
Tabulator's `selectableRowsCheck`, asked when a row is drawn and at each click,
so it governs the row's own click, which toggles the row (a row drawn while it
was `false` stays unselectable until it is drawn again). With the defaults
nothing is selected.

The checkbox column (`with_checkbox`) asks `selectable` too, and is hidden while
the form is not selectable (7.26.46): Tabulator's row box ticks before its
toggle is refused, and its header box selects every row without asking. It
follows `selectable` written at any time, in every table (7.26.47+; in 7.26.46
it was read when the table was built, and a `false` written later left boxes
that ticked without selecting). Writing `selectable: false` also takes off what
was selected, in every table (7.26.49): the rows stayed selected with no box to
untick, and a click could not take them off either -- the check refuses it
(Chromium and Firefox, Tabulator 6.6.0). Its header box is named *select all rows*, a
row's *select row*, and both change language with the form (consumer key
`select all rows`, 7.26.47). A click in a NESTED table selects in that table
only; it bubbled up to the row holding the table, which toggled too.

```js
gobj_create("form", "C_YUI_FORM", {
    template: template,
    tabulator_settings: {selectableRows: 1},   // a click picks one row
    selectable: true,                          // false: a click selects nothing
}, parent);
```

Up to 7.26.44 the form toggled the row again in its `rowClick`, on top of
Tabulator's own toggle: with `selectableRows: true` a click selected nothing,
and with `selectable: false` it selected the row (7.26.45).

### Selecting rows in any table — `yui_table_select.js`

Deleting twenty rows one confirmation at a time is not a workflow. Any view
whose table can remove (or export, or act on) a row eventually needs to do it
to several at once, so the checkbox column, the settings behind it and the bar
that appears while something is ticked live here once:

```js
import {
    yui_selection_column,
    yui_selection_settings,
    yui_selection_bar,
    yui_wire_selection,
    yui_selected_rows,
    yui_clear_selection,
} from "@yuneta/gobj-ui/src/yui_table_select.js";

/*  1. the column, FIRST in the list  */
let columns = [yui_selection_column(), ...my_columns];

/*  2. the settings it needs  */
let table = new Tabulator($div, {...yui_selection_settings(), columns: columns, ...});

/*  3. the bar. Every button's job is to SEND AN EVENT  */
priv.bar = yui_selection_bar(t, {
    name:    "CONNECTIONS",
    actions: [{
        label:    "remove selected",        /*  an i18n KEY  */
        icon:     "yi-trash",
        class:    "is-danger",
        on_click: () => gobj_send_event(gobj, "EV_REMOVE_SELECTED", {}, gobj)
    }],
    on_clear: () => gobj_send_event(gobj, "EV_CLEAR_SELECTION", {}, gobj)
});
$container.appendChild(priv.bar.$el);

/*  4. the table tells the bar how many are ticked  */
yui_wire_selection(table, (n) => gobj_send_event(gobj, "EV_SELECTION_CHANGED",
    {count: n}, gobj));
```

Two decisions are baked in, both learned in the treedb topic table:

- **Selection is driven only by the checkbox** (`selectableRows: "highlight"`),
  never by clicking the row. A row is full of things to click — an editor, an
  icon, a nested table — and click-to-select ticks a row every time you reach
  for one of them.
- **The header checkbox covers the ACTIVE rows**, the ones the filters leave on
  screen (`titleFormatterParams: {rowRange: "active"}`). "Select all" over rows
  nobody can see is how a filtered delete takes the whole topic with it.

The bar takes its words from the HOST's `t` (this library translates through
the app's i18next): the app must define **`"{{n}} selected"`** and
**`"clear selection"`**, and each action's own key. The count is composed at
render time, so `refresh_language()` cannot reach it — call `bar.refresh()`
from the view's `EV_LANGUAGE_CHANGED` action.

`yui_selected_rows(table)` and `yui_clear_selection(table)` answer safely on a
table that is not built yet or is already gone. Clear the selection after
acting on it: the rows it names are no longer there.

**In the treedb topic table** (`C_YUI_TREEDB_TOPIC_WITH_FORM`, and through it
`C_YUI_TREEDB_TOPICS`) the bar is **opt-in**: pass `with_selection_bar: true`.
It is off by default because the bar takes its words from the HOST's i18n, and
a host that has not defined `"{{n}} selected"` and `"clear selection"` renders
the keys. It shows only while the table is in **edition mode** — outside it the
checkbox column is hidden, and a count of rows nobody can see or untick is a
count you cannot act on. For the same reason, **leaving edition mode clears the
selection** (7.27.19+; it used to stay, painted, with nothing on screen to untick
it). The bar carries no action there: the table's own toolbar already has Delete
and Copy, and they act on the selection.

`yui_selection_column({visible: false})` is for a table that reveals the column
only in an edit mode — `C_YUI_TREEDB_TOPIC_WITH_FORM` shows it with
`showColumn("_check_box_state_")`, and takes its `selectableRows` and every
read of its selection from here too. A **radio** column (pick ONE row) is not
this facility: it is `formatter: "rowSelection"` with no `titleFormatter` and
`selectableRows: 1`, and the header checkbox, the count and the bar all mean
nothing there.

### Clearing a header filter — `yui_table_filter_clear.js`

A column filter is set by typing and undone by deleting what you typed, letter
by letter, and nothing in the header says it can be dropped at all. With
several columns filtered, getting back to the whole table is an exercise in
remembering which ones you touched. One call, on a table that is already built:

```js
import {yui_table_filter_clear} from "@yuneta/gobj-ui/src/yui_table_filter_clear.js";

table.on("tableBuilt", () => {
    yui_table_filter_clear(table);
});
```

The app must define the i18n key **`"clear"`**. Three decisions are baked in:

- **The ✕ is visible whenever the filter has content, focus or not** — the
  opposite of the ✕ in a form (`yui_inputs.js`), which shows only on the field
  being edited so a form full of filled fields does not light up an ✕ on every
  one. Here the filter is already set, the focus is elsewhere, and the whole
  point is to see it and drop it; hidden behind focus it would take two clicks.
- **It clears through `setHeaderFilterValue()`**, not by synthesising a
  keystroke on the input — what a header filter listens to depends on that
  column's filter editor.
- **It decorates the header by walking it**, because a table's columns are
  often built from data (a treedb schema) and the header rebuilds itself when
  they change. The walk is idempotent and gated by a single `querySelector`, so
  repeating it on every render costs nothing.

### The standard table: `yui_table_standard.js`

Three calls give a Tabulator table the table half of the table rule (see
[the rule](#a-table-a-filter-on-every-column-the-paginator-always-the-toolbar-in-one-row)
under "Conventions"). The toolbar half is `yui_toolbar()`.

```js
import {yui_tabulator_lang} from "@yuneta/gobj-ui/src/yui_tabulator_i18n.js";
import {
    yui_table_paging,
    yui_table_filters,
    yui_table_wire,
} from "@yuneta/gobj-ui/src/yui_table_standard.js";

let table = new Tabulator($div, {
    ...yui_tabulator_lang(t),
    ...yui_table_paging({persist_id: "accounts"}),
    data:    rows,                          /*  every row  */
    columns: yui_table_filters([
        {title: t("email"),   field: "username"},
        {title: t("enabled"), field: "enabled", formatter: "tickCross"},
        {title: t("actions"), field: "user_id", headerFilter: false,
         formatter: actions_formatter},
    ]),
});
yui_table_wire(table, t, {persist_id: "accounts"});
```

`yui_table_paging(opts)` gives the pagination settings: local pagination,
25 rows to a page, and the sizes 25, 50, 100 and All. `opts.size` and
`opts.sizes` change them. A size that the sizes do not hold goes first in
the selector. The host gives the table every row. The footer shows the
paginator and the row count. The count is the number of rows that the
filters leave, on all pages together. With a filter on, it says both
numbers: the rows that the filter leaves and the rows that the table holds
("12 / 27 rows"). A status line under the table that only counts its rows
is then not necessary. The table locale gives its word, so
the word changes language with `yui_tabulator_relocalize()`.

The table remembers the rows per page that the reader chose (7.33.3+).
Give `opts.persist_id` to `yui_table_paging()`, and the same name to
`yui_table_wire()`. The name must be unique in the app: two tables with the
same name share one size. `yui_table_paging()` reads the size from the
localStorage of the browser, under the key `yui_table_page_size:<persist_id>`.
`yui_table_wire()` writes the size each time the reader picks one. So the
size is kept for each table and in each browser, like the theme. A table
with no `persist_id` remembers nothing.

The table takes a kept size only when its selector offers that size. If the
sizes of a table change, a kept size that the selector does not offer opens
the table at its default. Tabulator also sends `pageSizeChanged` when it
builds the table, with the size that the table opens at. The helpers do not
write that size, because a size kept by mistake stays in the browser. A
later change of the default then does not reach that reader. A size that
the reader picks is written, also when it is the default.

A table that pages from the backend does not take `yui_table_paging()`. It
uses the two halves itself. `yui_table_restore_page_size(settings,
persist_id)` gives a copy of the Tabulator settings with the kept size.
`yui_table_keep_page_size(table, persist_id)` writes the size that the reader
picks. Call it right after `new Tabulator(...)`:

```js
import {
    yui_table_restore_page_size,
    yui_table_keep_page_size,
} from "@yuneta/gobj-ui/src/yui_table_standard.js";

let table = new Tabulator($div, yui_table_restore_page_size({
    pagination:             true,
    paginationMode:         "remote",
    paginationSize:         50,
    paginationSizeSelector: [50, 100, 200, 500],
    ajaxRequestFunc:        request_page,
}, "records"));
yui_table_keep_page_size(table, "records");
```

`C_YUI_TREEDB_TOPIC_WITH_FORM` keeps its size since 7.23.51, one for each
topic, under a key of its own. Its host does nothing for it.

A tree table (`dataTree`) counts its top rows. The count does not include
the children of an open row, so it stays the same when a row opens or
closes. Up to 7.32.17 the number included the children of each open row
and the word did not: a node open with its 12 children showed "13 fila".
Each table keeps one language binding for its count. Up to 7.32.17 each
draw of the count added one more binding, one per key typed in a filter.

`yui_table_filters(columns)` gives a copy of the columns, each with its
header filter:

- A column with a `field` and no `headerFilter` gets a text box. The box
  finds a part of the value, in any case. The column also gets
  `minWidth: 150`, which is the width of the placeholder in the longest
  locale, unless it sets `width` or `minWidth` itself.
- A column with `formatter: "tickCross"` gets a three-state tick: any, yes,
  no.
- A column with its own `headerFilter` keeps it. Give `headerFilter: false`
  to a column whose cell is a control, for example a row of action buttons.
- A column with no `field`, or with a control formatter (`rowSelection`),
  gets no filter. Column groups are walked.

A column whose cell shows something else than its value (a boolean drawn as
"enabled", a time drawn as a date, a list drawn as names) filters with
`yui_text_filter(text_of)`. `text_of(data)` gives the text that the row
shows, and the row passes when that text holds the term. Give the cell and
the filter the same function, so that the filter finds what the cell shows:

```js
import {fmt_date_time} from "@yuneta/gobj-ui/src/yui_date_text.js";
import {epoch_to_ms} from "@yuneta/gobj-ui/src/yui_time.js";
import {yui_text_filter, yui_table_filters} from "@yuneta/gobj-ui/src/yui_table_standard.js";

/*  `time` is an epoch in seconds. fmt_date_time() formats a Date only.  */
const time_text = (d) => fmt_date_time(new Date(epoch_to_ms(d.time)), i18next.language);

const columns = yui_table_filters([
    {title: t("created"), field: "time",
     formatter: (cell) => time_text(cell.getData()),
     headerFilterFunc: yui_text_filter(time_text)}
]);
```

`fmt_date_time()` gives `""` for a value that is not a `Date`. If `text_of`
hands it the epoch, every row gives `""`, and the filter hides every row
when the operator types a term. `yui_table_standard.test.js` runs this
example as it is written here.

Do not use it for a column of states when the word of one state holds the
word of another. In Spanish "Habilitado" is inside "Deshabilitado". In English
"Connected" is inside "Disconnected". A search of any part of the text then
cannot show one state alone. For such a column, compare the term with the
start of each word of the text, or give the column a list. The tables of
users in gui_agent and of connections in gui_treedb compare from the start of
each word: there "habilitado" finds only "Habilitado", and "conn" finds
"Connected" and "Connecting".

A tree table (`dataTree`) filters each column with
`yui_tree_filter(text_of)`. Tabulator filters a tree from its roots, so a
parent that fails is hidden with all its children: a filter on the name of
a yuno hid every node. `text_of(data)` gives the text that a row shows in
the column. A row passes when its own text holds the term, or when the text
of one of its descendants does. Tabulator then filters the children with the
same function, so only the children that match are shown:

```js
{title: t("name"), field: "id",
 headerFilterFunc: yui_tree_filter((d) => d._type === "yuno" ? d.label : d.host)}
```

`yui_table_filters()` gives that column its text box. The second argument of
`yui_tree_filter()` is the `dataTreeChildField` of the table, `"_children"`
by default.

`yui_table_wire(table, t, opts)` names each filter box ("filter by column")
and adds its ✕ (`yui_table_filter_clear()`). It does this when the table is
built and again each time Tabulator builds the columns again. With
`opts.persist_id` it also writes the rows per page that the reader picks
(`yui_table_keep_page_size()`). Call it right after `new Tabulator(...)`.

The app must define the keys `"rows"`, `"rows_one"`, `"filter by column"`
and `"clear"`, and the paginator keys of `yui_tabulator_lang()`. The count
takes the plural of the number it goes with: `"rows_one"` for one row ("1
fila"), `"rows"` for the others. Without `"rows_one"` i18next falls back to
`"rows"`, and one row reads "1 filas".

Two things to look at when you apply it:

- A text filter compares the value of the row, not what the formatter
  shows. If a column shows a boolean as "Yes" or "No", give it
  `yui_text_filter()`, a tick (`headerFilter: "tickCross"`,
  `headerFilterParams: {tristate: true}`) or a list.
- A column with a fixed `width` under 150 px cuts the placeholder of its
  filter. Give it 150.

### Searching a row that is not flat — `yui_row_search.js`

`row_matches(row, term)` is what the treedb topic table's search box uses, and
it exists because **a treedb row is not flat**: with `list_dict` an fkey
arrives as a list of objects — `[{id, topic_name, hook_name}]` — and
`String(val)` of that is `"[object Object]"`. A search written the obvious way
therefore never finds the place a node is linked to, while the cell plainly
renders that id: what you see and what is searched are not the same thing.

It walks into lists and objects, and reads only the **`id`** of an fkey:
`topic_name` and `hook_name` are the same two words on every row, so matching
them turns any such term into a wildcard over the whole topic. Keys starting
with `_` are never searched, at any level — scaffolding (`_operation`) and
metadata (`__md_treedb__`).

## Conventions

### The principles of a view

Each view of an app follows five principles (the user, 2026-12-16). The
rules of this section are cases of them. When no rule covers a case, the
principles decide it.

1. The screen has little space for the data. Use it for what the reader
   needs.
2. The view is easy to use, and the reader understands it at once, on any
   device: a phone, a tablet or a desktop.
3. The view puts the attention of the reader on what is important.
4. The view is simple. The first level shows no filler (text or controls
   that the reader does not need now). What is secondary is not visible
   there.
5. A link or a button shows the detail, or opens it.

How the principles become rules:

- The content of a tab does not show the name of the tab again as a title
  (principles 1 and 4). See
  [A tab does not repeat its name](#a-tab-does-not-repeat-its-name-and-a-row-of-controls-stays-still).
- A row of controls does not move when the reader changes tab (principle 2).
  Same section.
- The toolbar of a table takes one row, and it scrolls sideways on a phone
  (principles 1 and 2). See
  [A table](#a-table-a-filter-on-every-column-the-paginator-always-the-toolbar-in-one-row).
- The explanation of a view is in a popover that an (i) button next to the
  title opens. It is not on the page at all times (principles 4 and 5). See
  [The help of a view](#the-help-of-a-view-yui_help_spec).
- A figure that counts something is a control. A click on it shows what it
  counts, for example the list of the devices behind "5 / 8" (principle 5).

How to apply them: before a view is done, ask one question for each
principle.

1. What takes space and tells the reader nothing?
2. What is not clear at once on a phone?
3. What takes the attention away from the important data?
4. What is filler on the first level?
5. What detail must a click open?

Apply them to a view when you make it, or when you change it for another
reason. They are not a reason for a pass over every view of an app.

### The GUI rules a consumer inherits

This library draws for several apps, so its rules are theirs too. The full
text is in the yunetas `CLAUDE.md` ("JS GUI conventions"); in short:

- **Every action goes through the FSM.** A DOM callback only sends an event;
  the work is in the action, where the `machine` trace sees it.
- **A `kw` is plain JSON.** Never a gobj, a widget or a DOM node: the trace
  dumps the kw, and those objects are circular. Pass an identity (`{id}`)
  and resolve it in the action.

  ```js
  graph.on(NodeEvent.CLICK, (evt) => {
      gobj_send_event(gobj, "EV_NODE_CLICK", {id: String(evt.target.id)}, gobj);
  });
  ```
- **Every control has a `title` and an `aria-label`, each with its key**
  (`data-i18n-title`, `data-i18n-aria-label`); see the i18n section below.
- **No transitions or animations.** A menu, popover or state change appears
  at once; a third-party transition is overridden with
  `transition: none !important`.
- **A mark of work in progress always moves** (the user, 2026-12-02): a
  spinner (`.loader`), a button with `is-loading` and a `progress` with no
  value. It is not decoration, and a still mark says nothing. It moves also
  under `prefers-reduced-motion: reduce`: an Android phone with "Remove
  animations" stopped them in an app that honoured it. So no
  `prefers-reduced-motion` rule and no `animation: none` reaches them. A
  blanket rule excludes them, as the schema editor's does:

  ```css
  .C_YUI_SCHEMA_EDITOR *:not(progress):not(.loader) {
      animation: none !important;
  }
  ```

  `*` does not reach the `::after` where `is-loading` spins.
- **Icon-only buttons are decided at design time, against the longest
  locale**, never measured at run time: `<span class="is-hidden-mobile">`
  around the label when the row would not fit at ~360px.
- **One icon shape per meaning** (chevron = open/close one thing, shafted
  arrow = step or back, tree box = one level, double chevron = all). Never
  reuse a glyph because it is there.
- **Every icon is 1em tall** (`yui_icons.css`, 7.32.6+). The box of an icon
  is 1em wide. A glyph that is wider than tall gets a wider box, its viewBox
  width over its height: `yi-file-csv` (576 x 512) is 1.125em wide, and
  `yi-code` (640 x 512) is 1.25em. A new icon that is wider than tall goes
  into the list of its width, and `yui_icons.test.js` names an icon that is
  missing from it:

  ```css
  .yi-file-csv::before,
  .yi-sitemap::before {
      width: 1.125em;
  }
  ```

  A Bulma `.icon` grows to hold a wide glyph. Up to 7.32.5 every box was a
  1em square, and a wide glyph was drawn smaller to fit: in one row of tool
  buttons, `yi-code` was 80% of the height of the others.
- **The icons of a row of controls have one size**: `YUI_TOOLBAR_ICON_SIZE`
  (1.25rem). A toolbar, a tab, a menu entry and the paginator of a table on
  a phone take it (7.32.7+). Build the glyph with `yui_toolbar_icon()` in a
  plain Bulma `.icon`:

  ```js
  import {yui_toolbar_icon} from "@yuneta/gobj-ui/src/yui_toolbar_icon.js";
  ['span', {class: 'icon'}, [yui_toolbar_icon('yi-table')]]
  ```

  The two names live in `yui_toolbar_icon.js`, a module with no i18n key
  and no CSS (7.32.8+). `yui_toolbar.js` exports them too. A view that
  draws no toolbar imports them from `yui_toolbar_icon.js`: an app must
  define the keys of every module that it imports, and `yui_toolbar.js`
  carries the keys of the scroll arrows.

  The title bar of a `C_YUI_WINDOW` takes it too: its icon, and the
  minimize, maximize and close glyphs, drawn in a box of that size. So does
  the header of a dialog of the shell (its back arrow and its close), which
  is the phone's face of a window (7.32.9+). The app bar, the icon bar, the
  cards and the dock of windows are other bands, with their own sizes. The
  close mark of a tab is no icon of the tab and keeps the size of its text. Up to 7.32.6 a tab and a menu entry took the size of
  their text, 16px. Under a toolbar of 20px their icons looked smaller.
- **Bulma helpers carry `!important`** (`.is-hidden`, `.is-flex`): toggle
  `is-hidden`, or use `style.setProperty('display', 'none', 'important')`.
- **Data goes into the DOM as text, never as a string.** `createElement2()`
  parses a string that starts with `<` as markup, and Tabulator puts a string
  column title in with `innerHTML`. A value from outside (a backend answer, a
  treedb node, a schema `header`, a name somebody typed) goes in as a Text
  node, in the CONTENT slot of a description (gobj-js before 7.26.2 drops a
  Text node inside a children array):

  ```js
  import {text_node, text_title_formatter} from "@yuneta/gobj-ui/src/yui_text.js";
  createElement2(["span", {class: "FOO_NAME", i18n: name}, text_node(name)]);
  columns.push({field: "x", title: header, titleFormatter: text_title_formatter});
  ```

- **A table is exported as CSV with `yui_csv_downloader`, never with
  Tabulator's own `"csv"`** (7.33.1+). A spreadsheet reads a cell that starts
  with `=`, `+`, `-` or `@` as a formula, also inside the quotes of the CSV,
  and Tabulator's downloader writes every value as it is. A value from
  outside (a field of a record, a name in a treedb) would then run in the
  spreadsheet of whoever opens the export.

  ```js
  import {yui_csv_downloader} from "@yuneta/gobj-ui/src/yui_csv.js";
  tabulator.download(yui_csv_downloader, "nodes.csv");
  ```

  The file is the one Tabulator writes (the visible columns of the rows the
  table holds, every cell quoted), with one difference: a text that starts
  with `= + - @`, a tab, a carriage return or a line feed (behind any blanks)
  gets a single quote in front, in the cells and in the column titles. This
  is the rule of OWASP ("CSV Injection") with one exception: a text that is
  a plain number (`"-5"`, `"+3.2"`, `"-1e3"`) is left as it is, and a value
  that is a number in the table is never touched, so a negative value stays
  a number in the spreadsheet.

  | value in the table | field in the CSV | a spreadsheet shows |
  |---|---|---|
  | `=HYPERLINK("http://x","ok")` | `"'=HYPERLINK(""http://x"",""ok"")"` | the text, with the quote |
  | `-pending` | `"'-pending"` | `'-pending` |
  | `+34 600 123 456` | `"'+34 600 123 456"` | `'+34 600 123 456` |
  | `-5` (number or text) | `"-5"` | the number -5 |
  | `user@host`, `a=b` | unchanged | the text |

  The quote is part of the cell: a spreadsheet shows it, and a program that
  reads the CSV back gets it. Nothing takes it off, because nothing can tell
  it from a quote the data had. A CSV is for a spreadsheet; what must come
  back byte for byte is copied as JSON (`yui_copy_table_json()`).
  `csv_safe_text(value)` and `csv_field(value)` of the same module do one
  cell, for an export that is not a Tabulator's.

- **Markup is said out loud: `html_markup()`.** Deliberate markup (an icon,
  an svg) goes into a description wrapped in `html_markup()` (gobj-js
  7.26.3+), never as a bare string, in the content slot or in a list of
  children:

  ```js
  import {html_markup} from "@yuneta/gobj-js";
  createElement2(["span", {class: "icon"}, html_markup('<i class="yi-copy"></i>')]);
  ```

  This library passes every markup it builds through `html_markup()`, so it
  renders the same with **`set_strings_are_text(true)`** (gobj-js), the mode in
  which a plain string is ALWAYS text and a datum that starts with `<` can no
  longer run. The test-app runs in that mode. An app turns it on at startup,
  before it builds anything, once its own code is migrated:

  1. Run the static check on the app's sources, from the published package
     (7.26.11+ ships the script):
     `node node_modules/@yuneta/gobj-ui/scripts/check-markup-strings.mjs src`
     — usually from the app's `prebuild`. It imports `acorn`, a dependency
     of this package since `7.26.29`, so npm installs it with the package
     (up to `7.26.28` it was a devDependency here, and the APP had to
     declare it). It lists a markup string literal in a description
     (`literal`, wrap it in `html_markup()`), markup built with values
     (`built`: a template, `String.raw`, a `+` chain, `.concat()`, a
     `[...].join()`, or a string method such as `.trim()` over one of those,
     whose STATIC head starts with `<` — empty pieces before it are skipped;
     build the element with `createElement2()` and pass the value as text),
     a markup string in a list
     of children (`in-list`, which is text since gobj-js 7.26.2) and a list of
     children whose first item is a markup string (`list-head`: such a list is
     read as one description). A ternary, `||`/`&&`/`??` and a comma
     sequence (its last item) are checked branch by branch; a tag is matched
     in any case; a pure string method over a static string
     (`'<b>s</b>'.toUpperCase()`) is still a `literal`. `.replace()` /
     `.replaceAll()` are NOT taken as keeping the head (they can remove it),
     so their result is not checked. It CANNOT see: a variable or a function
     result that holds a string (a helper that returns markup); the result of
     `.replace()`/`.replaceAll()`; a template whose head is an
     expression that is not a static string (`` `${prefix}<b>` ``); a
     description built piece by piece (`push()` into the content list); a
     computed tag with an attrs slot that is not an object literal; markup
     given to `innerHTML` or to a widget (Tabulator, G6). Step 3 is the check
     for those. A path that does not exist exits with 2 and a message.
  2. Call `set_strings_are_text(true)` before the first `createElement2()`.
  3. Walk the app and read the console: each string that starts with `<` is
     logged once (*"use html_markup() if it is markup"*). A logged string is
     either a deliberate markup not migrated yet (wrap it) or a datum that
     used to run as html (keep it as text).

  `npm run check-markup` runs the check here, and `prebuild` / `pretest` run
  it, so a new markup literal fails the build.
- **Data never goes into a CSS selector as it is.** A gobj name, a topic, a
  route or a key may hold `~`, `.`, `%`, `"`... Pasted into
  `querySelector()`, it changes what the selector says (`#a~b` matches no
  element) or makes it invalid, and then `querySelector()` THROWS out of the
  action that called it. Find an element by its id with `find_by_id($root,
  id)`, and quote a value for an attribute selector with `css_string()`
  (`yui_selector.js`, 7.27.33):

  ```js
  import {find_by_id, css_string} from "@yuneta/gobj-ui/src/yui_selector.js";

  let $canvas = find_by_id($container, priv.canvas_id);
  let $a = $c.querySelector(`a[data-route="${css_string(route)}"]`);
  ```

### A table: a filter on every column, the paginator always, the toolbar in one row

Every table of an admin view obeys this rule. The admin views are the
treedb editor of each app (`C_YUI_TREEDB_TOPICS`), the accounts views, and
the tables of `gui_treedb` and `gui_agent`. Other tables can obey it too.

1. Each column that holds data has a header filter. A column whose cell is
   a control has none, for example the action buttons or the selection
   checkbox.
2. The footer shows the paginator at all times, also when all the rows fit
   in one page. On a phone the paginator takes one line (see below).
3. The table holds all its rows in the browser and pages them there. This
   is local pagination.
4. Each toolbar above the table takes one row. When the row does not fit,
   it scrolls sideways with its arrows (`yui_toolbar()`). It never wraps into
   a second row.
5. The table remembers the rows per page that the reader chose, for each
   table and in each browser (`persist_id`, 7.33.3+).

There is one exception: the records of a timeranger2 topic. A topic can
hold millions of records, so those tables do not obey point 3. They page
from the backend (remote pagination). Their filters are the ones that the
backend can apply, or they filter the page that is loaded, and the table
says so. The live view of a topic holds a rolling buffer of the newest
records, so it has no pages. These tables obey points 4 and 5. The live
view has no pages, so it obeys point 4 only.

How to write it: the table with `yui_table_standard.js` (see
[The standard table](#the-standard-table-yui_table_standardjs)), the
toolbar with `yui_toolbar()`, each group of controls in a
`yui-horizontal-toolbar-section`:

```js
import {yui_toolbar} from "@yuneta/gobj-ui/src/yui_toolbar.js";

let $toolbar = yui_toolbar({class: "ACCOUNTS_TOOLBAR"}, [
    ["div", {class: "ACCOUNTS_ACTIONS yui-horizontal-toolbar-section"}, [$new]],
    ["div", {class: "ACCOUNTS_TOOLS yui-horizontal-toolbar-section"}, [$search, $refresh]],
]);
```

`C_YUI_TREEDB_TOPIC_WITH_FORM` obeys the rule with no work from its host
since 7.32.4. Up to 7.32.0 it hid the paginator when all the rows fit, and
its toolbar wrapped into two rows on a phone. Up to 7.32.3 the columns of a
document, a hook, a file and a time had no filter.

The paginator on a phone takes one line, from `tabulator.css` (7.32.6+),
for every table of an app that imports it. At the mobile width of Bulma
(768 px and less):

- First, Prev, Next and Last show the icons of the period navigator
  (`C_YUI_PERIOD`): `yi-backward-step`, `yi-chevron-left`,
  `yi-chevron-right` and `yi-forward-step`. Each button keeps its name in
  the table's language: Tabulator writes "First Page" and the others as
  `title` and `aria-label`.
- The label "Rows per page" is hidden. The select keeps the same text as its
  `title` and `aria-label`.
- Of the numbered pages, only the current one shows. The steps and the ends
  reach the others.
- Each icon is `YUI_TOOLBAR_ICON_SIZE` (1.25rem), the size of the icons of
  the toolbar above the table, in a 2rem button.

Up to 7.32.5 the words took three lines of the footer on a 390 px phone.
`tabulator.css` takes the masks from `yui_icons.css` as custom properties
(`--yi-backward-step` and the others), so the app must import it. Every app
of the ecosystem does.

How to make sure that a table obeys it: open the DEPLOYED page at 390 px.
Each control of the toolbar is on one line, the paginator
(`.tabulator-paginator`) has a width with one page of rows and is one line,
and each column of data has a filter box.

Why each point:

- The footer is where a reader looks for the row count and the page size.
  A control that comes and goes with the number of rows is a control that
  the reader must look for. The same footer in each table also tells the
  reader that it is the same kind of table.
- A filter and a sort work on the rows that the browser holds. With remote
  pages, a filter searches one page, and "nothing found" can be false. A
  treedb is a memory database, so the backend holds the whole topic anyway.
- A toolbar that wraps takes a row from the table on a phone. It also puts
  the same button in a different place on each screen width. A row that
  scrolls keeps each button in its place.

### A tab does not repeat its name, and a row of controls stays still

Every view of an app obeys this rule (the user, 2026-12-16).

1. The label of a tab names what the tab shows. The content of the tab
   does not show that name again as a title. When the name is too long for
   the label, the `title` of the tab gives the full name.
2. A row of controls stays in the same place. Its controls do not move
   when the reader changes tab, and they do not move when the data changes.
   Tabs of one kind (a tab for each scenario, or for each node) show the
   same controls in the same order.
3. Nothing with a width that changes goes before the controls in their
   row: no name, no count, no state. Such a text goes after the last
   control, or on a line of its own below the row.

Point 3 is how point 2 holds. A name at the start of the row pushes the
controls to the right by its own width, so they move each time the reader
changes to a tab with a longer or a shorter name.

How to write it: the row starts with its controls, and a text that changes
goes at its end. Here the tab already names the scenario:

```js
import {yui_toolbar} from "@yuneta/gobj-ui/src/yui_toolbar.js";
import {text_node} from "@yuneta/gobj-ui/src/yui_text.js";

let $toolbar = yui_toolbar({class: "SCENARIO_TOOLBAR"}, [
    ["div", {class: "SCENARIO_ACTIONS yui-horizontal-toolbar-section"}, [$start, $stop]],
    ["span", {class: "SCENARIO_STATE"}, [text_node(state_text)]],
]);
```

The same row against the rule. The name is in the tab and again at the start
of the row, and a long name moves `$start` and `$stop` to the right:

```js
let $toolbar = yui_toolbar({class: "SCENARIO_TOOLBAR"}, [
    ["span", {class: "SCENARIO_TITLE"}, [text_node(scenario_name)]],
    ["div", {class: "SCENARIO_ACTIONS yui-horizontal-toolbar-section"}, [$start, $stop]],
]);
```

How to make sure that a view obeys it: open the DEPLOYED page with two tabs
of one kind whose names have different lengths. Change from one tab to the
other. Each control stays in the same place, and the name of the tab is not
a title in its content.

Why each point:

- A title that repeats the label of the tab tells the reader nothing new,
  and it takes space from the content.
- The hand and the eye find a control by its place. A control that moved
  between two tabs is a control that the reader must look for again. Also,
  a click can hit the control that is now in its old place. A row of
  controls is the worst place for a move, because the reader acts on it.

### A window of a view: `yui_window_open`

A view opens its detail (a record, a form, a history) in a window that the
reader can move, resize and maximize. `yui_window_open()` creates that
`C_YUI_WINDOW` and starts it.

```js
import {yui_window_open} from "@yuneta/gobj-ui/src/yui_window_open.js";

const $box = createElement2(["div", {}, [
    ["p", {class: "mb-2", i18n: "history lead"}, t("history lead")],
    ["div", {class: "HISTORY_TABLE yui-window-fill"}, []]
]]);
yui_window_open(gobj, $box, {
    logical_class: "NODE_HISTORY_WINDOW",
    title_prefix:  node_name,       // data, never translated
    title:         "history",       // the key
    icon:          "yi-list",
    rows:          rows.length,     // the rows of its table
    fills:         true
});
```

The options are:

| Option | Meaning |
|---|---|
| `logical_class` | The logical class of the window. |
| `name` | The name of its service. The default is the first class of `logical_class`. |
| `title`, `title_prefix`, `icon` | The title bar. `title` is an i18n key, and `title_prefix` is data. |
| `width` | In pixels. The default is 1000. |
| `height` | In pixels. Without it, `rows` gives the height. Without both, it is the height of the content, at most 85% of the screen. |
| `rows` | The number of rows of its table. The window opens with space for 3 to 12 rows. |
| `fills` | The element with the class `yui-window-fill` takes the height that the rest leaves, and it scrolls inside. |
| `many` | `{x, y}`. Several windows of the kind can be open, each with its own `name`. Each one opens a step from the one before. |
| `modal` | `true` for a form with a text to lose. |
| `focus` | What takes the focus, as in `C_YUI_WINDOW`. `0` is the first control of a form. |
| `on_close` | The function to call when the window closes. |

On a phone, the window fills the screen and its title is whole (since
`7.44.0`). `title_prefix` takes as many lines as it needs, and `title` goes below
it, smaller. This is the title of every `C_YUI_WINDOW` with no `header` of its
own. A window with its own `header` keeps one line that scrolls sideways.

The function returns the window, a gobj that belongs to `gobj`. Send
`EV_CLOSE_WINDOW` to close it, and `EV_SHOW` to put it in front of the others.

There is one window of a name at a time. When you open a second one, the first
one closes, and its `on_close` runs before the new one exists. If the first one
does not close (a subscriber of `EV_WINDOW_TO_CLOSE` keeps it), the function
shows it and returns `null`.

The browser keeps the position, the size and the maximized state by the name
of the window. A window of `many` keeps nothing. On a phone, a window is a
sheet that fills the screen.

`$box` must be complete when you call the function, because the function
measures it. In a window with `fills`, do not give the table a maximum height.

Two attributes of `C_YUI_WINDOW` do part of this work, and you can use them
without the function. `natural_height` opens the window as tall as its content.
`content_size` keeps the height automatic, so the handle changes only the
width. `remember_maximized` keeps the maximized state.

A question that waits for a yes is not a window: use `yui_shell_confirm_*()`.

### A table of a view: `yui_table_create`

`yui_table_standard.js` makes a table with filters and a paginator.
`yui_table_create()` puts that table in the element `$host`, and adds the
behavior that Tabulator does not have:

```js
import {yui_table_create, yui_table_set_data, yui_table_language_changed,
    yui_table_destroy} from "@yuneta/gobj-ui/src/yui_table.js";

// In mt_start: priv.$table is an element of the view
priv.table = yui_table_create(priv.$table, {
    columns:    make_columns,
    persist_id: "nodes",
    row_class:  "NODES_ROW",
    record:     {gobj: gobj, logical_class: "NODE_RECORD", title_of: (row) => row.name}
});

// In the action that receives the rows
yui_table_set_data(priv.table, kw.nodes);

// In the action of EV_LANGUAGE_CHANGED
yui_table_language_changed(priv.table);

// In mt_stop
priv.table = yui_table_destroy(priv.table);

function make_columns()
{
    return [
        {field: "name",  title: t("name")},
        {field: "state", title: t("state"),
            formatter: (cell) => createElement2(
                ["span", {class: "tag is-success is-light"}, t(/* i18n: data */ cell.getValue())]),
            headerFilterFunc: yui_text_filter((row) => t(/* i18n: data */ row.state))}
    ];
}
```

- **New rows keep the place of the reader.** `yui_table_set_data()` replaces the
  rows. The filters, the page and the scroll stay. The focus of the keyboard stays
  too, in the same control of the row with the same `index`, also when the table
  takes a new size (7.45.0+).
- **The table takes the size of its box.** It does so in a window that the
  reader resizes, and in a tab that was hidden. With `max_height`, the table is
  as tall as its rows, up to that height.
- **A tag filters its column.** A tag (`.tag`) of a column with a text filter or
  a yes/no filter is a chip. A press shows only the rows with that value, and
  the next press shows every row. When the cell shows a translated text, give
  the column a `yui_text_filter()` that reads the same text.
- **A row opens its record.** With `record`, a press on a row or the Enter key
  opens a window with the title and the whole value of each column. With
  `on_row(data)`, the press calls that function, and the view sends itself an
  event there. In that case, `row_action` is the i18n key that says what the
  press does.
- **A formatter returns an element, not a string.** A tag inside a string is not
  a chip.
- **`columns` is a function**, so that the titles can change language. When the
  language changes, the filter that a chip put follows the text of that chip.

The chips of a summary above the table filter it too. Give the table their
element as `$summary`. A chip can set several filters. After you draw the chips
again, call `yui_summary_refresh()`:

```js
$summary.replaceChildren(createElement2(
    yui_summary_chip("tag is-danger is-light", {state: t("stopped")}, "3 stopped", "3 stopped")));
yui_summary_refresh(priv.table);
```

The content of a cell is one line, cut with an ellipsis, in the middle of its
row. A tag with only a text is cut in the same way (from 7.42.2). Two things
stop the ellipsis:

- **A `vertAlign` in the column.** Tabulator then makes the cell a flex box. The
  table centers its cells with no `vertAlign`.
- **A formatter that returns a flex box.** The box takes the full width of the
  cell, so `hozAlign` does not move its content. Use `justify-content` in the
  box, and give `min-width: 0`, `overflow: hidden` and `text-overflow: ellipsis`
  to its text.

For a column that must show all its text, add `cssClass: "yui-cell-wrap"` and
`variableHeight: true`:

```js
{field: "cause", title: t("cause"), cssClass: "yui-cell-wrap", variableHeight: true},
```

Each row is then as high as its highest cell, also a row that a filter or
another page draws for the first time (from 7.42.0).

An app that uses this module needs these keys in its locales: `"show only the
rows with this value"`, `"show every row again"`, `"open the record of this
row"`, `"the record"`, `"no rows"`, and the keys of the standard table.
`validate-locales` names each one that is missing. The Table page of the demo
(`test-app/src/c_demo_table.js`) uses all of it.

### The help of a view: `yui_help_spec`

The explanation of a view is in a popover, not on the page at all times. An
(i) button next to the title opens it.

```js
import {yui_help_spec} from "@yuneta/gobj-ui/src/yui_help.js";

["div", {class: "yui-title-line"}, [
    ["h2", {class: "title", i18n: "consumption"}, t("consumption")],
    yui_help_spec("CONSUMPTION_HELP", "consumption-help", "consumption lead")
]]
```

The parameters are:

- `cls`: the logical name. The button gets `CONSUMPTION_HELP_BUTTON` and the
  popover gets `CONSUMPTION_HELP_TEXT`.
- `id`: the id of the popover. It must be unique in the page.
- `texts`: the i18n key of the text, or a list with one item for each
  paragraph.
- `title_key`: the i18n key of the name of the button. The default is
  `"how this view works"`. Add that key to the locales of the app.

An item of the list is a key or an object. With `tag`, the item is a line of a
legend: a sample tag, then its text.

```js
yui_help_spec("NODES_HELP", "nodes-help", [
    "nodes lead",
    {key: "nodes limits", cls: "NODES_LIMITS"},
    {key: "the node answers", tag: yui_tint("success"), tag_key: "connected"}
], "what the colors say")
```

`validate-locales` reads the keys that the call contains. Keys from a variable
need the usual marker (`/* i18n: X_I18N_KEYS */`).

The popover is the one of the browser (the Popover API). The browser closes it
with Escape or with a press outside it. The module puts it below the button,
or above the button when there is no space below. It always stays inside the
screen, and a long text scrolls. The listeners are in the spec, so the app has
nothing to connect after `createElement2()`.

An Escape that closes a popover does not also close the window or the dialog
that contains it (`escape_is_taken()`).

For a popover that is not a help, for example a list of chips, use
`yui_popover_events()`. It gives the listeners that place the popover next to
the button that opens it, wherever that button is in the page.

```js
["button", {popovertarget: "node-realms", class: "button", title: t("realms"),
            "data-i18n-title": "realms", "aria-label": t("realms"),
            "data-i18n-aria-label": "realms", i18n: "realms"}, t("realms")],
["div", {id: "node-realms", popover: "auto", class: "NODE_REALMS yui-help-popover"},
    chips, yui_popover_events()]
```

The class `yui-title-line` keeps a title and its (i) in one line. A long title
wraps its own text.

Do not put the text of a question about a dangerous action in the (i). The
text is part of the warning, so it stays in the question.

### Soft colors: `is-light` in the dark theme

Bulma draws `is-<color> is-light` with a pale background in the two themes. On
a dark page, that background had a contrast of up to 16:1 with the card, more
than the text next to it. Since 7.35.0, `c_yui_shell.css` draws it in the dark
theme as 20% of the color over the page, with the text in the color.

- The rule applies to `.tag`, `.button` and `.notification` with the colors
  `primary`, `link`, `info`, `success`, `warning` and `danger`.
- The light theme keeps the colors of Bulma.
- A solid color (`is-link` without `is-light`) does not change. It is the
  color of a filter that is on.
- The background is opaque, because a toast is drawn over other text.
- The contrast of the text is 6.1:1 or more, in Chromium and in Firefox.

An app has nothing to do. Remove the rules of the app that made these colors
darker. To keep one, write a selector with one class more:

```css
.NODE_CARD .tag.is-info.is-light {
    background-color: var(--bulma-info-dark);
}
```

### What the eye sees: the checks of `yui_page_checks.js`

A unit test does not see a text that nobody can read, because jsdom computes no
color. The tests of an app that drive its page in a real browser can use these
checks. `page` is a page of Playwright:

```js
import {yui_low_contrast, yui_low_border, yui_loud_buttons, yui_loud_tints,
    yui_window_misfits} from "@yuneta/gobj-ui/src/yui_page_checks.js";

expect(await yui_low_contrast(page, ".NODES_CARD")).toEqual([]);
expect(await yui_low_border(page, ".NODES_COMMENT", "Left")).toEqual([]);
expect(await yui_loud_buttons(page, ".NODES_TOOLBAR button")).toEqual([]);
expect(await yui_loud_tints(page, ".NODES_CARD .tag.is-light", 3)).toEqual([]);
expect(await yui_window_misfits(page, ".NODE_HISTORY_WINDOW")).toEqual([]);
```

| Check | A fault is |
|---|---|
| `yui_low_contrast` | A text under the contrast of WCAG 2: 4.5, or 3 for a large text. A disabled control is exempt. |
| `yui_low_border` | A border under 3. The side is `"Top"` by default. |
| `yui_loud_buttons` | A button that stands out from its background more than 1.5 (the third parameter), or an icon under 3. |
| `yui_loud_tints` | A soft color that stands out from its background more than 2. The third parameter is how many there must be. |
| `yui_window_misfits` | A `C_YUI_WINDOW` out of the screen, without its controls, or with content that does not fit. It measures the window as it is, and at 520 x 400 px. |

- Each check returns one line for each fault, for example `dark: span.tag
  "stopped": 2.1 < 4.5 (rgb(179,179,179) on rgb(255,255,255))`.
- The checks of color measure the light and the dark theme. They put back the
  theme of before.
- A selector that finds nothing is a fault, because a check of nothing always
  passes.
- The checks do not read an image or a gradient behind a text, or the value of
  an input.

### `index.html`: title, metadata and the Content-Security-Policy

The vite plugin `yunetaHtmlPlugin` (`vite-plugin-yuneta-html.js`) fills
`index.html` from the app's `config.json` at build time. The page needs the
three placeholders `<title></title>`, `<!-- METADATA_PLACEHOLDER -->` and
`<!-- CSP_PLACEHOLDER -->`.

```js
// vite.config.js
import { yunetaHtmlPlugin } from "@yuneta/gobj-ui/vite-plugin-yuneta-html.js";
export default { plugins: [ yunetaHtmlPlugin({ defaultTitle: "My App" }) ] };
```

```json
{
    "title": "My App",
    "metadata": {"description": "What the app does"},
    "csp_connect_src": [
        "_comment: the backend this SPA talks to",
        "wss://my.host:7301",
        "https://auth.my.host"
    ]
}
```

- **The policy is always emitted** (since 7.26.7). Without `csp_connect_src`,
  or without a `config.json` at all, the page gets the same policy with
  `connect-src 'self'` only, and the build prints a warning. So a page that
  talks to a backend on another origin must declare that origin here, or
  the browser refuses the connection.
- **`csp_connect_src` is a list of CSP sources**, one per entry: an origin
  (`wss://host:port`) or a scheme (`wss:`). An entry that starts with
  `_comment` is ignored. An entry that holds a `;`, a `,` or a space is
  refused with an error (since 7.26.9): it is not one source, and a `;`
  would add a directive of its own (`wss://a; base-uri *`).
- The rest of the policy is fixed: `script-src 'self'` (no inline script:
  put pre-paint code in `public/<name>.js` and load it with `<script src>`),
  `style-src 'self' 'unsafe-inline'`, and `blob:`/`data:` where workers,
  images, media and fonts need them.
- **`object-src 'none'`, `base-uri 'self'` and `form-action 'self'`**
  (since 7.33.1) close what markup alone can do, with no script. `base-uri`
  and `form-action` do not fall back to `default-src`: without them an
  injected `<base href="https://other/">` moved every relative url of the
  page to another origin, and an injected `<form action="https://other/">`
  sent there what the user typed in it. So a form of an app has no `action`
  on another origin (the forms of this library have none: a DOM handler
  sends an event), and a page has no `<base>` to another origin. A login
  that POSTS a form to an identity provider on another origin is refused by
  this policy.
- **What a `<meta>` policy cannot say goes in a header of the web server.**
  A browser ignores `frame-ancestors`, `sandbox` and `report-uri` in a
  `<meta>` policy, so the plugin does not write them. Who may put the page
  in a frame (clickjacking) is said by the server that serves `index.html`.
  With nginx, in the `server` block of the SPA:

  ```nginx
  add_header Content-Security-Policy "frame-ancestors 'self'" always;
  add_header X-Frame-Options         "SAMEORIGIN" always;
  add_header X-Content-Type-Options  "nosniff" always;
  ```

  The header and the `<meta>` are two policies and the browser enforces
  both, so the header needs only the directives the `<meta>` cannot carry.
  An `add_header` inside a `location` replaces every `add_header` of its
  `server` block: repeat them there.
- Every text from `config.json` is escaped where it lands in the markup.
- **The build stamp** (7.27.29, build only): the plugin adds
  `<meta name="yuneta-build" content="<stamp>" data-version="<version>">` to
  the emitted `index.html`. `<stamp>` is a sha256 (16 hex characters) of the
  sorted names of the bundle's files, source maps excluded. `<version>` is the
  app's `package.json` version. `C_YUI_UPDATE_WATCH` reads it.

### `licenses.txt`: the notices of what the bundle carries

The bundle of an app carries code of others (gobj-js, this library, G6,
Tabulator, i18next, Bulma ...), and every browser that loads it receives a
copy. Their licenses ask for their notices to go with it, and Vite's
minifier drops them all, `/*!` comments included. The vite plugin
`yunetaLicensesPlugin` (`vite-plugin-yuneta-licenses.js`, 7.28.0) writes them
beside the bundle at build time: `dist/licenses.txt`, served at
`/licenses.txt`.

```js
// vite.config.js
import { yunetaHtmlPlugin } from "@yuneta/gobj-ui/vite-plugin-yuneta-html.js";
import { yunetaLicensesPlugin } from "@yuneta/gobj-ui/vite-plugin-yuneta-licenses.js";
export default {
    plugins: [
        yunetaHtmlPlugin({ defaultTitle: "My App" }),
        yunetaLicensesPlugin()
    ]
};
```

- **What is listed:** every package with a module that renders code in an
  emitted chunk, and every package whose stylesheet the bundle imports. A
  module tree-shaken to nothing is not in the bundle, so its package is not
  listed. The app's own sources are not listed. Code a package ships inside
  its own files (`@antv/layout` carries d3-force in `lib/node_modules/`) is
  listed as that package.
- **What of each:** name, version, the license its `package.json` declares,
  its source url, and every `LICENSE` / `LICENCE` / `COPYING` / `NOTICE` /
  `THIRD-PARTY-NOTICES` file at its root. That last one is how the notice of
  `sprintf.js` (gobj-js) and the attribution of the Font Awesome icons of
  `yui_icons.css` (this library) reach the app. A package with no license
  file is listed with its declared license, and the build warns about it.
- **Code of others that is no package** (vendored into the app's `src/`)
  goes in with `extra`:
  `yunetaLicensesPlugin({extra: [{name: "x.js (from ...)", license: "MIT", text: "..."}]})`.
  `fileName` changes the name of the file.
- Link it from the app's "About" so a user can find it. The obligations of a
  closed app built with Yuneta are written in `OBLIGACIONES-LICENCIA.md` of
  each app.

### Releasing

`npm run build && npm test`, then `npm publish`. A published version reaches
an app only through **`npm run deploy-round`**: it waits for the registry to
serve the version, then per app raises the range (and the app's own version,
its third number, in the same edit), installs, builds, deploys
and reads back the bundle each host serves (`--check` only reads back,
`--only <name>` does one app, `--no-wait` skips the registry). The private
consumers are listed in `~/.yuneta/gobj-ui-consumers.json` (see
`scripts/gobj-ui-consumers.example.json`). The round commits nothing: each
app's commit carries its `package.json` and the `package-lock.json` the
install rewrote (every app commits its lockfile, and a fresh checkout installs
with `npm ci`). The demo is the one exception (below).

The demo (`test-app/`) is built in.
It is built from the working trees of this repo and of the sibling `gobj-js`
(`test-app/vite.config.js` bundles `../../gobj-js/src`), so it goes out only
when each is a clean tree of its own (untracked files count; a copy with no
`.git` inside another repo is refused) whose HEAD is the commit `origin/main`
holds on the remote; otherwise it is `NOT DEPLOYED`, with the reason, and the
round exits 1 (since `7.26.55`, the sibling `gobj-js` since `7.26.57`; up to
`7.26.54` any copy of the repo, on any commit, deployed the public demo). The
demo's target is named `test-app` (`--only test-app`). The round does not
install it, and its `package-lock.json` is not in git, on purpose
(`test-app/.gitignore` lists it): its two Yuneta dependencies are `file:`
links to those working trees, which a lockfile cannot pin, and the lockfile
would change with every version of gobj-ui or gobj-js.

An app whose range cannot be raised safely is refused and left as it was --
every package.json of it, since all are checked before any is written: a
range that is not a `^` of the version's major, a range AHEAD of the version
(the source tree the version is read from is behind: raising it would lower
it), a version that is not x.y.z. A registry that serves a NEWER version than
the tree stops the round at once and says so. A range found already raised
raises the app's version all the same when nobody raised it with the range (a
range raised by hand), and leaves it when it did (the round run twice, a
package.json two apps share): the package.json's git history says which, and
one whose history cannot be read is refused (since `7.26.43`; up to `7.26.42`
a refused app kept the files raised before the refusal, `--no-wait` could
lower a range, and "already" deployed a new bundle under the old number). Its
log line says `range  already ^x.y.z, version raised` (since `7.26.45`; up to
`7.26.44` it said `range  raised`, a commit that only reformatted the line made
a round run again raise the version twice, and a shallow clone whose HEAD
raised the range by hand deployed under the old number).

The history is read by its VALUES (since `7.26.46`): the version is raised when
ANY state the package.json had -- every branch merged in, a merge that combines
two sides, a rename followed to the old name -- carries it with another range,
since a number that stood beside another range may have gone out with it. A
shallow clone is read as far as it goes when the oldest state it holds does not
carry the range yet (a clone of depth 2 holding the commit before the raise);
one cut where the range was already raised is refused, and the message says
`git fetch --unshallow`. Up to `7.26.45` the round read ONE commit, the one
that brought the range, so a merge of a branch that raised the range by hand,
next to a version raised on main with the old range, deployed under that
version, and a package.json MOVED after a hand raise was taken for one born
with the range; and `7.26.45` refused every shallow clone.

Since `7.26.47` a move git does not see as a rename is followed too -- a `git
mv` with many changes (below `-M`'s 50%), a removal and an addition in two
commits, a copy: where the package.json is BORN with the range and the version
of the working tree, every package.json the repository had before it is read,
by version. In a repository of two apps, a new one born with the range beside
one that once had its number with another range has its version raised once
more than needed -- a number spent, never a bundle under an old one. A state
that is not json (a stray comma, conflict markers) is read by its lines, every
`"version"` it holds: up to `7.26.46` one such commit anywhere in the history
refused the app on every round, without naming the commit. A package.json of
the working tree that is not json is refused naming the file.

Since `7.26.49` the states read for a package.json born with the range are
kept between rounds in `~/.yuneta/deploy-round-history.json` (commits do not
change, so the states of the history before a birth are the same on every
run; a shallow clone is not kept, and a file that cannot be read is said and
read again from git). Up to `7.26.48` that search read every package.json of
the history again on every round while the range was the current one: on a
history of 30 000 commits, 1.2 s per round against 0.25 s without it; now the
first round pays it once. They are kept PER PACKAGE (since `7.26.51`): a
state is what a package.json says of the package of the round, and up to
`7.26.50` the key was the commits alone, so a round of `@yuneta/gobj-js` after
one of `@yuneta/gobj-ui` on the same HEAD read the library's states -- and
said "already" for an app born with both new ranges whose number had gone out
with the runtime's old range (deploying a new bundle under that number), or
raised a version for nothing. A file of another format (one of those rounds)
is not read, and is written again; the 64 entries used last are kept. An
entry that is not a list of `{specs: [string], versions: [string]}` is said,
read again from git and written again (since `7.26.55`; up to `7.26.54` an
entry `[null]` refused the app on every round, naming no file). A
package.json born with the range in the ROOT of a
history joined to another one (`--allow-unrelated-histories`) is asked of the
other history, by version, as one born in a commit with parents is. The
version raised is the package's own, the `"version"` of the top object: up to
`7.26.48` the first `"version": "x.y.z"` of the text was, so a `config.version`
or a `scripts.version` equal to it was raised in its place and the app went
out under its old number; the json is read back after the edit. A
package.json that starts with a byte order mark is read, as npm reads it (up to
`7.26.48` it was refused as not json).

### Colour: a brand token as INK takes `-on-scheme`, as a FILL it does not

A Bulma brand colour (`--bulma-link`, `--bulma-danger`, …) is built to carry
**white text on it**, so it is the wrong colour to write WITH: measured
against the scheme background, the raw tokens as ink are

| token | raw, light | raw, dark | `-on-scheme`, light | `-on-scheme`, dark |
|---|---|---|---|---|
| `link`    | 5.16 | **3.51** | 6.33 | 5.65 |
| `danger`  | **2.80** | 6.46 | 5.83 | 6.46 |
| `success` | **2.14** | 8.48 | 8.14 | 8.48 |
| `warning` | **1.75** | 10.38 | 7.09 | 10.38 |
| `info`    | **1.73** | 10.46 | 7.66 | 10.46 |
| `primary` | **1.95** | 9.28 | 6.45 | 9.28 |

— every one of them fails the 4.5:1 of small text in one scheme or the other
(`link` in dark, the rest in light). So:

- **ink** (`color`, a glyph, a thin border that MARKS a state):
  `var(--bulma-<name>-on-scheme, var(--bulma-<name>, #fallback))`;
- **fill** (`background`, a chip, a pressed button): the raw token, paired
  with `--bulma-<name>-invert` for the text on it. A darkened background
  under inverted text is a button nobody asked for.

Bulma computes `-on-scheme` per scheme: the same hue, darkened on a light
page (`warning` goes to 23% lightness), unchanged on a dark one.

**Quiet text**: `.yui-text-quiet` (the text colour at 75%), never Bulma's
`has-text-grey` — one mid grey for both schemes, 3.86:1 on the dark one, and
what the library writes in grey is an empty state, a timestamp, a topic id, a
notice's detail: text somebody has to read. And a **placeholder** is text
too; the shell's stylesheet raises Bulma's 30% alpha to 70% (2.47:1 → 7.96 in
dark) where Bulma declares the variable, since a `:root` override does not
reach it.

### A control without a name is a bug: `title` + `aria-label`, always

**Every control this library draws — and every control an app draws with it —
carries a `title` AND an `aria-label`, and both are translatable.** A control
is any `input`, `select`, `textarea`, `button`, or anything that behaves as
one. All four attributes are written where the control is built:

```js
['button', {class: 'FOO_SAVE button',
            title: t('save'),        'data-i18n-title': 'save',
            'aria-label': t('save'), 'data-i18n-aria-label': 'save'}, …]
```

It is a floor, not a preference. The ecosystem was swept against it — the
deployed page of every SPA, read control by control — and the target is **zero
controls without a name**. Three things it exists to stop, each of which
shipped:

| What looks like a name | Why it is not |
|---|---|
| A `<label>` **beside** the control (Bulma's `field`) | No `for`, no wrapping: it names the box for the eye and for nothing else |
| `<label for="x">` over a control carrying only `name="x"` | `for` matches an **`id`**, which the control does not have — correct-looking source, no association |
| A `placeholder` | Gone the moment something is typed; a reader need not announce it |
| The visible text | Disappears with `is-hidden-mobile`; and where the text is the STATE (`on`/`off`), it does not say what the control DOES |

A `<label>` that **wraps** its control is the one shape that needs no
`aria-label` — the label IS the accessible name. And a **literal**
`aria-label` next to a visible `i18n` label is worse than none: it OVERRIDES
the translated text for a reader.

A control drawn as something other than a `<button>` — a `div` holding an
icon or a glyph — is a button for the KEYBOARD too: `role="button"`,
`tabindex="0"`, and Enter or Space **click** it, so the key runs the very
handler the pointer does:

```js
el.setAttribute('role', 'button');
el.setAttribute('tabindex', '0');
el.addEventListener('keydown', (e) => {
    if(e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();     // Space would scroll the page
        e.stopPropagation();    // a key that pressed a button is not the host's
        el.click();
    }
});
```

`C_G6_NODES_TREE` builds its floating buttons and the ✕ of its detail popover
this way, and the items of its G6 toolbars too (the listener is on the
toolbar element, because G6 rebuilds the items). The `stopPropagation`
matters there: the graph's container forwards every keydown to G6, so an
Enter that pressed a button would also reach the graph's shortcuts and
`EV_KEY_DOWN`. What else a button needs inside a graph is in
[Selecting several nodes](#selecting-several-nodes-and-moving-them-together).

Two things carry no attribute anyone can set, and are named after the render
instead — and again on every rebuild, because a name written onto a widget's
DOM is a race with the next one:

- **What a widget draws for itself**: Tabulator's header filters and its
  row-selection checkbox (`yui_tabulator_name_filters` /
  `yui_tabulator_name_row_selects`, hung off `columnsLoaded` and
  `renderComplete`), Tom Select's box in front of the `<select>` it hides
  (`name_form_control`). Since `7.26.35` also:
  - the box Tabulator draws in a cell being **edited**, named after its
    column by `yui_tabulator_name_editor(column_def, name_of)` -- asked at
    the moment of editing (Tabulator takes `editorParams` as a function of
    the cell, and its built-in editors write the `elementAttributes` it
    answers), so the name is in the language of that moment with nothing to
    re-apply;
  - the ✕ of a selected option of a Tom Select (its `remove_button`
    plugin's `html`): `remove this option`, reachable and pressed by a key;
  - the menu of the json editor of a form (vanilla-jsoneditor), known by
    the class it gives each button (`form_json_editor_names.js`): its titles
    and the text of its mode buttons through `onRenderMenu`, its aria-labels
    and `aria-pressed` after each render (`EV_NAME_JSON_EDITORS`), and drawn
    again on the shell's `EV_LANGUAGE_CHANGED`. Its CONTEXT menu too
    (`onRenderContextMenu`): its items carry no class, so each is known by
    the icon it is drawn with, the column it stands in, its place in a
    dropdown and the editor's mode -- never by its words -- and an item the
    module does not know stays in English rather than mislabelled; the arrow
    that opens a dropdown, which the editor names not at all, is `more
    options`. **A documented limit:** what the editor draws with no hook --
    its search box, its repair messages, the tip at the foot of the context
    menu, its sort and transform modals -- stays in its English. Why:
    vanilla-jsoneditor (3.13.0) has no i18n option. Those words are literals
    inside its Svelte components (the tip is a fixed string handed to the
    context menu), `createJSONEditor()` takes no translation, and its only
    hooks are `onRenderMenu`, `onRenderContextMenu`, `onRenderValue` and
    `onClassName`. What is left is a fork, or rewriting the editor's DOM by
    its English words after each render -- which this module refuses: an
    item is known by its class or its place, never by its words;
  - maplibre's canvas and default markers, whose `aria-label` maplibre writes
    once from its locale: `yui_maplibre_relocalize()` rewrites them.
- **An `<option>`**, which is text like any other: it carries `data-i18n`,
  with `value` kept explicit — a translated option with no value tells the FSM
  to enter a mode that does not exist.

**How to check it.** Not with a grep: dump `title`/`aria-label` from the
DEPLOYED DOM, resolve each control's name the way a reader does (`aria-label`
→ `label[for]` → a wrapping `<label>` → the text → `title` → `placeholder`),
then switch language and diff. A key that arrives as a VARIABLE — from a data
table, a local alias of `t()`, a wrapper of the app's own — is invisible to
`validate-locales` unless its module publishes it (below), and shows up only
there.

### i18n: a string must be able to CHANGE language, not just be translated once

Passing a string through `t()` is **not** enough. `refresh_language()` only
re-translates a node that **carries its key**, so anything a view composed with
`t()` at render time stays in the old language for the rest of its life. The
shapes, and the fix for each:

| Shape | Symptom | Fix |
|---|---|---|
| Text built with `t()` | never changes language | `i18n` / `data-i18n` on the element (`["span", {i18n: "rows"}, t("rows")]`) |
| A composed string (`` `${key} · ${t(mode)}` ``) | carries no key at all | split it: the translatable halves get their own key. (Note `createElement2` **trims** text nodes — space a `·` separator with CSS, not with spaces.) |
| `title` / `aria-label` set with `t()` | tooltip stuck in the old language | `data-i18n-title` / `data-i18n-aria-label` |
| A counted word (`t("files", {count: n})`) | with its key alone, *"1 files"* after a language change | the count beside the key: `["span", {i18n: "files", "data-i18n-count": n}, t("files", {count: n})]` (gobj-js 7.45.0+) |
| Anything a WIDGET renders (a Tabulator header, its paginator, a formatter; the innerHTML of a G6 node) | drawn once; no attribute reaches it | subscribe to the shell and re-render (below). For a graph whose cards are innerHTML — the gobj tree — re-rendering means REBUILDING the graph: nothing walks inside a G6 canvas |
| DOM built AFTER start up (a node's strips, a dropdown panel) | renders the raw key — indistinguishable from a MISSING key | `yui_shell_translate(shell, $el)` right after building it (below) |

**Carrying the key is not enough for the FIRST render.** A node is born holding
the raw English key, and the app's `refresh_language()` passes only walk what
already exists: the shell tree at start up, `document.body` on a language
switch. Anything built later — a `C_YUI_NODE` strip rendered when you walk into
it, a lazily-built toolbar panel — is reached by neither, so it renders the key:
lower-case English that never changes language, which is exactly what a missing
key looks like. Division of labour:

```js
yui_shell_translate(shell, $el);   // LIBRARY-built DOM, right after building it
```

and **app view gclasses translate their own DOM** — they own a `t`, so they call
`refresh_language($container, t)` at the end of their build (this is why the
shell does not translate a mounted view: see `build_view_gobj()` in
`c_yui_shell.js`, which translates only the section-index `C_YUI_NAV` it
synthesizes itself).
`yui_shell_translate` is a no-op when the app registered no translator, so
behaviour is unchanged for apps that never call `yui_shell_set_translator`.

**The contract.** The app owns the locales: it switches its i18next and calls

```js
yui_shell_language_changed(shell);   // c_yui_shell.js
```

which re-translates the document and publishes **`EV_LANGUAGE_CHANGED`**. Any
view that builds DOM imperatively subscribes to its shell (`yui_shell_of(gobj)`)
and re-renders in the ACTION — a language change is an OS notification like any
other, so it crosses the FSM, never a raw `i18next.on("languageChanged")`.

**Tabulator** renders its own chrome (the paginator, the placeholder, the
loading/error notices) and it never went through i18n. Use:

```js
new Tabulator($el, {...settings, ...yui_tabulator_lang(t)});   // at build
yui_tabulator_relocalize(table, t);                            // on the event
yui_tabulator_relocalize(table, t, {device_id: t("device id")});  // and the titles
```

Every key falls back to the English string Tabulator used to render
(`defaultValue`), so an app that defines none of them sees no change. Two traps
the implementation already handles: `setLocale()` with the locale name already
in force is a **no-op** (hence a fresh name per switch), and re-applying a locale
makes Tabulator run every title formatter again on the EXISTING header cell, and
**append** what one returns when it is a Node. `text_title_formatter` empties
the cell first (7.26.41; until then each change of language added one more copy
of every title, *"Id dispositivoId dispositivo"*); a title formatter of your own
that returns a Node must do the same (`cell.getElement().textContent = ""`).

The column TITLES change language through the locale too: hand them, already
translated, by field (the third argument). Tabulator binds each title to its
locale, so they are drawn again and no column is rebuilt -- `updateDefinition()`
re-renders every row, and a row formatter that builds something in its row (a
nested table) builds it again, empty.

A column GROUP is bound by field as well, and Tabulator gives a group none, so
its title stays in the language the table was built in. Give the group a
`field` -- no row reads a group's -- and hand its title like any other; a group
without one is said in the log when titles are handed (`7.26.43`+):

```js
columns: [{title: t("sizes"), field: "sizes", columns: [...]}]
yui_tabulator_relocalize(table, t, {sizes: t("sizes"), width: t("width")});
```

**A missing key is invisible:** i18next answers an unknown key **with the key
itself**, so it renders (lower-case English) and simply never changes language.
A **duplicate** key in a locale file is silent too — an object literal keeps the
last one. Both are caught by `validate-locales`, which this package publishes
(since `7.26.25`) and every app runs from its `prebuild`, from its own
directory:

```json
"scripts": {
    "validate-locales": "node node_modules/@yuneta/gobj-ui/scripts/validate-locales.mjs",
    "prebuild": "npm run validate-locales && npm run check-markup"
}
```

It also scans the gobj-ui modules the app mounts -- deep, through the barrel,
or by a dynamic `import()`: **the library translates through the APP's
i18next**, so every key it asks for must be defined by the app. The library it
scans is the one it ships in, the package the app builds with. The app's own
source is read recursively. Code and catalogs shared by several apps are named
with `--src <dir>` (repeatable) and `--locales <dir>` (for instance:
`--src ../shared-gui/src --locales ../shared-gui/src/locales`); `--config`
names a shell declaration other than `src/app_config.json`.

What is particular to an app goes in ITS `package.json`, not in the script:
properties whose value is a key, and properties whose value is a list of keys
(an application hands its orchestrator `app_title: "dashboard"` and
`welcome_features: [...]`):

```json
"validate-locales": {
    "attr_keys":  ["app_title", "app_subtitle", "welcome_title", "welcome_lead"],
    "array_keys": ["welcome_features"]
}
```

An app that names its controls through **a function of its own** declares that
function there too (`key_functions`, 7.45.0+): the file that defines it,
its name, and the positions where a key goes, written as in
`I18N_KEY_FUNCTIONS` (`"0"` is the first argument, `"1.title"` the `title` of an
object given as the second one, `"1.items[].label"` the `label` of each element
of its `items`).

```json
"validate-locales": {
    "key_functions": {
        "src/named.js": {"named": ["0"], "named_for": ["1"]}
    }
}
```

```js
// src/named.js
export function named(key)
{
    return {title: t(key), "data-i18n-title": key,
            "aria-label": t(key), "data-i18n-aria-label": key};
}

// src/c_player.js
["button", {class: "PLAYER_CLOSE button", ...named("close")}, …]
```

The check then asks the locales for `close`, and it holds each call to the rule
of the library's functions (a literal, a const, or a marked value). In the
function itself, what it hands on needs no marker. A file that the check does
not read, a function that no source calls, and a position that the function does
not hand to `t()` or to a `data-i18n*` attribute are violations, because each one
would turn the check off.

Plurals are compared by language (since `7.26.26`): `songs_one` /
`songs_few` / `songs_many` / `songs_other` are one key, and each locale must
carry the categories of ITS language (`Intl.PluralRules`: English `one`,
`other`; Russian `one`, `few`, `many`, `other`; Chinese `other`). The key with
no suffix serves `other` and `many`; `zero`, `one`, `two` and `few` need their
own form. That is a policy of GRAMMAR, not a need of i18next, which falls back
to the bare key for any form that is missing: a Russian count of 3 rendered
with the bare key reads wrong, and the check says so. A group is a plural only
when some locale carries its bare base (`songs`) or its `_other` form — every
language has `other`, so a real plural always has one of the two. Keys that
only END like forms are plain keys: `pick_one` alone, or `step_one` /
`step_two` / `step_three`, an enumeration (up to `7.26.27` two forms were
enough to make a plural, and that enumeration gave seven violations). A form
asked for by its own name — `t("pick_one")` beside a bare `pick` — is a key
like any other. Ordinals (`place_ordinal_one`) are checked with the ordinal
categories of each language; the `_ordinal_` infix says they are forms. A value of the shell
declaration is a literal when it is the endonym of one of the app's locales
(the `name` its catalog exports: `"中文"`, `"español"`); any other lower-case
text is a key, `"configuración"` included.

The keys of the shell declaration are the `name`, `aria_label` and `tooltip`
of every item, the `label` of a node and the `title` / `subtitle` of a route
-- and (since `7.26.42`) the `id` of an item or a node that the library NAMES
by it, because the item has no `name` (a node, no `label`):

- a menu item (of `menu.<id>.items` or of a `submenu.items`) with neither a
  `name` nor an `aria_label`: `C_YUI_NAV` names it `name || aria_label || id`
  in every layout, and the navs of its submenu and the landing of a section
  index it opens (`submenu.index`) are labelled the same way;
- a menu item with no `name` in a breadcrumb that shows its labels (the text
  of the crumb is `name || id`);
- a MENU (`menu.<id>`) drawn as a `"submenu"` in a zone that hosts it: that
  layout heads the nav with its label, and the shell gives a menu none, so the
  heading is the menu's id (since `7.26.43`; `7.26.42` asked for neither);
- a toolbar item, the menu of a toolbar dropdown, or an entry of one, with
  neither an `aria_label` nor a `name`: the shell names them
  `aria_label || name || id` (an avatar's menu is the library's "user
  menu"). The menu a RIGHT-click opens (`context_action`, wired on an action
  item and on a connection) is named the same way, and read the same way,
  since `7.26.43`: up to `7.26.42` the shell named it by the raw id whatever
  the item declared, and the validator did not read it;
- a row the SITE MAP draws, labelled as its control is named: the rows of the
  dropdown action of a menu entry with no submenu (`name || aria_label ||
  id`), and every row under a toolbar item that is not the brand, at every
  level, an entry with no `action` included (`aria_label || name || id`);
- a node of a `C_YUI_NODE` tree with no `label`. The tree is declared as
  `{"gclass": "C_YUI_NODE", "kw": {...}}` (a menu item's `target`, a route's):
  its root is the `kw` (its id is `node_id`), and the nodes below it are the
  specs of `children` (`id`). The library names a node `label || id`, as a
  key: its item in the navs of its parent, the label of its own navs, its
  crumb in a path, its node in the site map. A root with no children and no
  path draws no label.

Up to `7.26.41` such a menu or toolbar item was named by its raw id, with no
key, and the validator read the `label` of a node but not the id that stands
in for a missing one. A decorative item (`"type": "header"` or `"divider"`)
is named by none of this.

```json
"items": [
    {"id": "alarms", "icon": "yi-bell", "route": "/alarms"},
    {"id": "search", "aria_label": "search the site", "icon": "yi-search", "route": "/search"}
]
```

The first item asks the locales for "alarms"; the second one for
"search the site", and not for "search".

```json
"target": {"gclass": "C_YUI_NODE", "kw": {"node_id": "admin", "base_route": "/admin", "children": [
    {"id": "accounts", "content": {"gclass": "C_ACCOUNTS"}},
    {"id": "db", "label": "database", "content": {"gclass": "C_DB_VIEW"}}
]}}
```

This tree asks for "admin" (a root with children and no `label`), for
"accounts", and for "database" -- not for "db".

**The source is PARSED, never run** (since `7.26.28`, with `acorn`, a
dependency of this package since `7.26.29`: an app need not declare it). A
LOCALE is not a source: it is parsed, and then imported, so its top-level code
runs -- the app's own code, but code, and in a process of its own (since
`7.26.51`), so what a locale does by ACCIDENT does not reach the verdict:
ending the process, an exit handler, a timer, a report of its own written to
the channel or a `toJSON` on a prototype (refused or never read since
`7.26.55`). That process is no sandbox against a locale written to cheat it.
Comments are not code. A key is read
where it is WRITTEN -- given to a translator, as an `i18n` or `data-i18n*`
value of an object literal, by `setAttribute()`, or (since `7.26.29`) written
as a member, `attrs.i18n = "save"`, `attrs["data-i18n-title"] = "save"` -- and
FOLLOWED where the source writes it out. A `code` property is a key only in
the modules of this library whose codes are keys -- the findings and conflicts
of the schema checks, which the schema editor hands to `t(finding.code)`
(`CODE_KEY_MODULES`) -- and in an app that names it in its `attr_keys`. Up to
`7.26.42` every `code` of every file was read as one, `{code: "en"}` asked
for "en", and so was every `add("error", x)`, `classList.add("error",
"has-text-danger")` included (the schema checks' own `add()` is a key
function of the table).

A **translator** is one notion, the same everywhere the reader asks "is this a
call of t()?" (since `7.26.32`; up to `7.26.31` it was a call NAMED `t` or
`tr`): a name `t` or `tr` (whatever binds it), a member `.t` / `.tr`
(`i18next.t`), i18next's `t` imported under any name (`import {t as tt} from
"i18next"`), or an alias of one -- a const (`const translate = t`), a
`.bind()` (`i18next.t.bind(i18next)`), a destructuring (since `7.26.35`:
`const {t: tt} = i18next`, a parameter `{t: tt}`), a re-export of a module the
reader reads --, called as `t(k)`, `t?.(k)`, `t.call(x, k)` or
`t.apply(x, [k])`, and `.call`, `.apply` and `.bind` written as computed
members too (`t["call"](x, k)`, `t["bind"](null, k)`, since `7.26.45`; up to
`7.26.44` those forms were not read, and a key handed that way went unasked).
Since `7.26.46` a computed member is read by a const name and by a template as
well (``t[`call`](x, k)``, `t[M](x, k)` with `const M = "call"`, `i18next[T](k)`
with `const T = "t"`), and so is a SPREAD of an array the source writes out:
`t(...["k"])`, `t.call(x, ...["k"])`, `t(...KEYS)` and `t.apply(x, KEYS)` with
`const KEYS = ["k"]` -- each element of the const read as `KEYS[0]`,
`KEYS[1]`... (up to `7.26.45` none of them was read, and nothing failed). Since
`7.26.47` each of those is THAT element of a const array only ever read (below),
so `t.apply(null, SAVE)` with `const SAVE = ["save", "Save it"]` asks for
"save" and not for its default value (`7.26.46` read every element of a const
array at every position, and asked for both; an array written in the call,
`t.apply(null, ["save", "Save it"])`, was read by position already), and a
const ALIAS of such an array (`const B = KEYS; t(...B)`), an import of one, and
an `Object.freeze([...])` are read as it is (up to `7.26.46` they were spreads
of what the source does not write; `7.26.47` and `7.26.48` read a frozen array
by every element at every position, so `f.apply(x, Object.freeze([shell,
"k"]))` failed the rule per call). A `let` of literal arrays is read too, by
every element at each position (since `7.26.49`; up to `7.26.48` `t(...L)` and
`t(L[1])` with `let L = ["a", "b"]` read nothing).
An ARRAY given to it is i18next's list of fallback keys, and
each one is a key: `t([specific, "generic"])` asks for "generic". A `.bind()`
that binds a KEY makes a translator whose calls hand i18next its options or its
default value: `const tk = t.bind(null, "save"); tk({count: 2})` (since
`7.26.42`; up to `7.26.41` what `tk()` was handed was asked for as a key). The
key it binds is read where the bind is written: `t.bind(null, "save")` asks
for "save" (since `7.26.43`; up to `7.26.42` it was not read). The places,
since `7.26.32`, also include `el.dataset.i18nTitle = k` (`dataset.i18nX` IS
the attribute `data-i18n-x`), and an attribute or property NAMED by a const:
`el.setAttribute(ATTR, k)`, `{[ATTR]: k}`, `x[ATTR] = k`, with `const ATTR =
"data-i18n-title"`; and since `7.26.35` `el.setAttributeNS(ns, ATTR, k)`, and a
translator handed as a CALLBACK -- in these forms, and no other:

- the methods `map`, `flatMap`, `forEach`, `filter`, `find`, `findIndex`,
  `findLast`, `findLastIndex`, `some`, `every` (`findIndex` and
  `findLastIndex` since `7.26.42`), called on the array -- `keys.map(t)`,
  `keys?.map(t)`, and (since `7.26.42`) `keys["map"](t)` -- or (since
  `7.26.42` too) by `.call()` / `.apply()` of the method,
  `Array.prototype.map.call(keys, t)`,
  `[].forEach.apply(keys, [t])`; and `Array.from(keys, t)`,
  `Array.fromAsync(keys, t)`: each ELEMENT is a key, read like any other -- a
  const array, a published list, an import of one are followed;
- `promise.then(t)`, `.catch(t)`: what the promise settles with is a key no
  source writes.

Both are held to the rule per call (below): an array the reader cannot follow,
and any promise, fails unless the call is marked
(`/* i18n: data */ rows.map(t)`; or before the translator,
`load().then(/* i18n: data */ t)`). A translator handed to a FUNCTION is not
one of these: `{t: t}`, `yui_tabulator_lang(t)`, `refresh_language($el, t)` --
it is how gobj-ui receives one, and the function calls it with keys of its
own. Neither is one handed to any other method (`keys.reduce(t)`,
`keys.sort(t)`), to an alias of one of those methods (`const map =
Array.prototype.map; map.call(keys, t)`), through `Reflect.apply()`, or with a
key bound (`keys.map(t.bind(null, k))`: each element goes to i18next as
options). What is followed:

- a string literal, a template with no `${}`, and every branch of `?:`, `||`
  and `??` (the right one of `&&`), so
  `"data-i18n": pending ? "loading" : "click to load"` asks for both, and
  `comment || "print-tranger failed"` for its fallback;
- a `const`, to its value, in the scope that declares it (a parameter or a
  `let` of the same name hides it), and what a destructuring reads from it
  (since `7.26.32`: `const {title = "untitled"} = LABELS`). A default there
  is asked for only where what it reads can be undefined -- past the end, a
  hole, a property not written, `undefined`, or a value the reader cannot
  know (a parameter, a call) -- since `7.26.51`: `const [a = "d0", b = "d1"]
  = ["x0", "x1"]` asked for "d0" and "d1", which no run of the code reaches;
- an IMPORT of a const or of a function, into the module it names, when the
  reader reads that module -- a file of the app, a module of this library;
  re-exports are followed (since `7.26.32`). A package (gobj-js, i18next) is
  not read, and neither is the export of a `let`;
- a property of a const object literal: `DEFAULT_LABEL.ok`, and for a
  computed one, `NOTES[verdict]`, every value the object holds; also of a
  COPY of one (since `7.26.32`): `{...BASE, title: "t"}`,
  `Object.assign({}, BASE)`;
- an element of a const array literal read by an index the source writes
  (`LABELS[1]`, `LABELS["1"]`, `LABELS.at(1)`, `LABELS.at(-1)`, `const [a, b]
  = LABELS`, `const {1: b} = LABELS`, a spread of `LABELS.slice(1, 3)`): that
  element, nothing past the end or in a hole (since `7.26.47`; up to `7.26.46`
  every element of the array; `.at()`, the destructuring and `.slice()` since
  `7.26.49`, up to `7.26.48` they read nothing) -- when EVERY use of the array
  is a read that leaves its elements where they are: an element or a property
  read, a spread, the array of an `.apply()`, a destructuring, a `for...of`, a
  test or an operand, `Object.freeze()`, `Array.isArray()`, the methods that
  write nothing (`.at()`, `.slice()`, `.includes()`, `.join()`, ...) and the
  callbacks of `.map()`, `.forEach()`, `.reduce()` ... that cannot reach the
  array (a function written there with no parameter for it, or `t`). A const
  alias of it is held to the same, and so is every module of the run that
  imports it (the app's sources, and the library's for an array of the
  library); a namespace import, a re-export or an `import()` of its module is
  not a read. Any other use -- written into, handed to a function
  (`shuffle(LABELS)`, `Reflect.set(LABELS, 0, k)`,
  `Array.prototype.reverse.call(LABELS)`), kept (`{x: LABELS}`, `let L =
  LABELS`), returned, a method named by what is no string written out
  (`LABELS["re" + "verse"]()`), a callback that takes the array (`(v, i, arr)
  => ...`, a function named) -- reads every element written out, at any index,
  and so do an index past a spread and a computed one (since `7.26.49`; up to
  `7.26.48` only the writes the reader knew -- `X[0] = k`, `.push()`,
  `.reverse()`, `delete`, ... in the array's own scope -- did, and the shapes
  above read the element the source wrote there, not the one the array held).
  Since `7.26.51` also: `.at()` with no index (element 0) or with more than
  one argument (the first), an `.at()` of whatever holds an array literal
  (`ROWS[0].at(1)`, `ROWS.at(0).at(1)`), a `.slice()` read by its index or
  walked (`const [b] = LABELS.slice(1)`, `LABELS.slice(1)[0]`,
  `for(const k of LABELS.slice(1))`), and a rest (`const [a, ...others] =
  LABELS; t(others[0])`) -- up to `7.26.50` all of them read nothing. An array
  literal written INSIDE another one, or as the value of a property
  (`[["foto", "CLS", "photo"]]`, `{cols: ["a", "b"]}`), is read by its index
  as a property of an object is (up to `7.26.50` by every element): no name
  holds it, and what is written into it after its declaration is not seen
  (below);
- an element of a `let` (or `var`) that is only ever given array literals of
  literals and elements that are literals (`L[0] = "k"`, `L.push("k")`):
  every one of them, at any index (`L[1]`, `L.at(1)`, `t(...L)`, a `for...of`,
  `const [a, b] = L`), since `7.26.49`; up to `7.26.48` it was read as nothing.
  Since `7.26.51` the array literals may also come as the branches of `?:`,
  `||` and `??`, as `null` / `undefined`, or as a const of one (`let L = c()?
  ["a"] : ["b"]`, `L = c()? A : null`), and `Object.assign(L, {1: "k"})` gives
  it its literals; `L.length = n` gives it no element. An element of an
  element, a part (`L.slice(1)[0]`) and an `.at()` with any index read every
  one of them too. Up to `7.26.50` each of these read nothing. A let given
  anything else is not followed (below);
- the element of a const array literal that a `for...of` walks, or that the
  first parameter of a callback of one of the methods above receives (in the
  same forms, and since `7.26.42` also the callback of `Array.from(ROWS, cb)`,
  of `.findIndex()` and of `Array.prototype.forEach.call(ROWS, cb)`), and what a
  destructuring reads from it (`for(const {key} of ROWS)`; an array
  destructured, `for(const [id, key] of ROWS)`, `ROWS.map(([id, key]) =>
  ...)`, since `7.26.51` -- up to `7.26.50` it read nothing) with its default
  where that can be undefined;
- `String(x)`, and a template that is only `${x}`, as `x` (since `7.26.29`);
- a parameter, however it is read (since `7.26.32`): `opts.title`,
  `opts?.title`, `arguments[1]`, `rest[0]` of a rest parameter, a destructuring
  in the parameter or in the body; and its default, `function f(msg =
  "fallback")`, besides the parameter (since `7.26.29`);
- a call of a function whose every `return` is one of these (since
  `7.26.29`): of the same module, or (since `7.26.32`) imported from a module
  the reader reads, called by `.call()` / `.apply()` too. One that returns
  anything else -- a parameter, a variable, a concatenation -- is not
  followed. What a function returns is read ONCE, and a RECURSION is not
  followed: a call of a function that is being read is a value the reader
  cannot follow. Up to `7.26.31` a function was read again at every call of
  it, so a helper that calls itself in two branches (`label_of(n)` walking
  up a tree) took more than two minutes, and in three it never ended.

```js
const KEY = "save";
t(KEY);                                             // asks for "save"
const NOTES = {found: "values found", none: "no values"};
t(NOTES[verdict]);                                  // asks for both
for(const zone of ZONES) {
    build_zone(gobj, zone);                         // ZONES[].key, at build_zone's key position
}
SHAPES.map((s) => ({value: s, i18n: s}));           // every element of SHAPES
function pick(ok) {
    return ok? "accepted" : "refused";
}
t(pick(answer));                                    // asks for both
```

What it cannot follow cannot be known: a `let` given anything but literals, a
parameter of an app's function, a call it does not read, a concatenation, data
from a backend. A key that arrives that way is PUBLISHED by its module (below),
and the place it is read is MARKED; a marked `let` -- or a marked member or
element of one -- is followed (below). A source file that cannot be parsed
fails the build, because its keys would go unchecked.

**An UNMARKED `let` that is only ever given literals IS followed** (since
`7.26.35`), where `t()`, an `i18n` value or a `data-i18n*` attribute
reads a key: when every value it is given in its scope -- its initializer, every
`=`, `||=`, `??=`, `&&=`, the value of a `var` of it declared again -- is
WRITTEN as a string literal, a const bound to one (of the module, or imported),
`null` / `undefined`, another such `let`, or a `?:` / `||` / `??` of those (the
right one of `&&`), the variable can only ever hold those literals, and EVERY
literal it is given in its scope is a key asked for.

```js
let state_key = (st === "ST_MONITORING")? "monitor monitoring" : "monitor disconnected";
if(connecting) {
    state_key = "monitor connecting";
}
$state.setAttribute("data-i18n", state_key);    // asks for all three
$state.textContent = t(state_key);
```

The rule reads the WRITES, not the order in which they run: it is
flow-insensitive, by design. A literal that an `if` keeps away from the place
that reads the key is asked for, and so is a literal that is overwritten
before the read. So a SENTINEL that is no key fails the build, as a missing
key. `7.26.35` said that the rule was exact and failed nothing new. That was
not true: it asks for every literal whatever the flow, and up to `7.26.41` it
also missed some writes (below).

```js
let key = "-";                  // asks for "-" too: the `if` below does not hide it
if(saving) {
    key = "save";
}
if(key !== "-") {
    t(key);                     // fails: "-" is defined in no locale
}
```

Write a sentinel as `null`, which is never asked for. Or give the key its own
`const`:

```js
let key = null;                 // a sentinel that is never asked for
if(saving) {
    key = "save";
}
if(key) {
    t(key);                     // asks for "save"
}
```

```js
const key = saving? "save" : null;     // asks for "save"
if(key) {
    t(key);
}
```

**EVERY write to the variable counts** (since `7.26.42`). A write whose value
the reader does not read makes the variable not followed, and it stays
invisible: a property of a table (`let m = MONTHS[i]`: the reader would read
every value of the table, which is enough for a marker that names lists, and
too much to ask the locales for), a call (`let k = busy_key(gobj)`), a
parameter, data, a `+=` or `++`, a destructuring (`[k, x] = pair`,
`({k} = row)`, `var [k] = pair`), a `for...of` / `for...in` head that writes
it -- the variable itself (`for(k of rows)`), a destructuring of it
(`for([k, label] of rows)`, `for({k} of rows)`, `for([k] in obj)`), or a `var`
of it declared again there (`for(var k of rows)`) --, and a direct `eval()` in
its scope. A `var` declared again anywhere in its function or module (a block,
a `for(;;)` init, a `switch` case) gives it the value it is declared with. Up
to `7.26.41` the loop heads that destructure or declare a `var` did not count,
and a module `var` declared again outside the top level was not seen:
`let key = "-"; for([key, label] of rows) el.setAttribute("data-i18n", key)`
asked for "-", and failed. At a key position of a key function nothing
changes: a `let` there is still a violation of the rule per call (below),
which wants a const or a marker.

**A key handed to a FUNCTION is read where it is handed.**
`yui_shell_show_error(shell, "some records were gone before the delete")` asks
`t()` for its key INSIDE the function, where no scan of `t("...")` sees it, and
up to `7.26.27` such keys shipped raw with the validator green (`expand
loaded`, `click to load`, `please select some row`, `accept`, ...).
`I18N_KEY_FUNCTIONS` (`src/i18n_key_functions.js`) names every gobj-ui function
that receives a key, and where it is:

```js
{module: "shell_modals.js", name: "yui_shell_confirm_danger", exported: true,
    keys: ["1", "2.title", "2.confirm_label", "2.cancel_label"]},
{module: "yui_table_select.js", name: "yui_selection_bar", exported: true,
    keys: ["1.actions[].label"]},
{module: "c_yui_json.js", name: "icon_button", exported: false, keys: ["3"]},
```

A position is an argument (`"1"`), a property of the object given there
(`"2.title"`, also through `Object.assign()` or a spread of a const object),
or a property of each object of an array (`"1.actions[].label"`). A position
that is only the FALLBACK of others the function reads first says so in the
entry's `fallbacks` (since `7.26.43`):

```js
{module: "nav_cards_helpers.js", name: "card_descriptor", exported: true,
    keys: ["0.name", "0.tooltip", "0.aria_label", "0.id"],
    fallbacks: {"0.id": ["0.name", "0.aria_label"]}},
```

`card_descriptor()` names a card `it.name || it.aria_label || it.id`, so an
object that surely gives a `name` or an `aria_label` (a non-empty string in
every value it can take) never reaches its `id`: `card_descriptor({id:
"card_internal_id", name: "save"})` asks for "save" and not for
"card_internal_id", and `{id: row.id, name: "ok"}` passes the rule per call.
One that may give neither (`{id: "x", name: row.name}`, a parameter) reaches
it. The test of the table proves every `fallbacks` against the code: each
hand-off of the position is the right side of a `||` whose left reads the
positions named (or a key position of a key function whose `fallbacks` say as
much). And the other way round (since `7.26.45`): a position the code reads
first at EVERY hand-off is named, or the validator asks for the fallback where
the function never reads it -- the toolbar brand's id reaches a key only
behind its `aria_label` and its `name` (in `handle_toolbar_action()`), and up
to `7.26.44` its entry named the `aria_label` alone. Up to `7.26.42` the id of
a card was a key in every case. What is
given at those positions is read like any other key (literals, consts,
branches): in the app's own code, on a call that reaches that function of
gobj-ui (an app function of the same name is not mistaken for it), and in
every module the app mounts, where an entry with `exported: false` is a
helper of its own module. A call reaches it however it names it (since
`7.26.32`; up to `7.26.31` only an import by its own name, or a namespace
member): an import under any name, a re-export from a file of the app
(`export {yui_shell_show_info as say} from "@yuneta/gobj-ui/src/shell_modals.js"`),
a const alias (`const show = yui_shell_show_info`), a map in a const
(`const API = {info: yui_shell_show_info}; API.info(...)`, imported too),
`.call(x, ...)` and `.apply(x, [...])` (also as computed members,
`f["call"](x, ...)`, since `7.26.45`; by a const name or a template, `f[M](x,
...)`, and with a spread or an `.apply()` of an array the source writes out,
`f(shell, ...["k"])`, `f.apply(x, ARGS)` with `const ARGS = [shell, "k"]`,
since `7.26.46` -- up to `7.26.45` such a spread failed the rule per call, and
`f[M](...)` was not read; in `7.26.46` a const such as ARGS was read at every
position as all of its elements, so this very example failed the rule per call
with `shell`: each position is its own element since `7.26.47`); and a `.bind()` of it is read as the
call it prepares, at the positions it binds (since `7.26.43`):
`yui_shell_show_info.bind(null, shell, "k")` asks for "k", and a parameter
bound there fails the rule per call as it does when it is handed directly. Up
to `7.26.42` what a bind binds was not read, and the forwarder search missed a
function that hands its parameter on that way. A position may also hold
DOM, which is no key (since `7.26.29`): an array (a `createElement2` spec), a
call of `createElement2()`, `createOneHtml()` or `html_markup()` imported
from gobj-js, of `text_node()` from gobj-ui, of `document.createElement()`
and the like, a `const` bound to one, or a plain `let` that is only ever
given one. DOM is known by where it comes from, never by the name of a
variable: `$box` says nothing. The exported ones an app calls:
`yui_shell_show_info` / `_warning` / `_error` (the message),
`yui_shell_show_modal` (a string content, `title`),
`yui_shell_confirm_ok` / `_yesno` / `_danger` / `_yesnocancel` (the message,
`title`, the `*_label`s), `yui_install_ask_once` (`message`, `yes_label`,
`no_label`), `yui_selection_bar` (each action's `label`), `yui_asset_missing`
/ `yui_asset_element` (`key`), `hook_cell_spec` (the title key),
`period_name` (a granularity id), `card_descriptor` / `cards_grid_descriptor`
(a nav item's `name`, `tooltip`, `aria_label`, and its `id`: the key of an
item with neither a `name` nor an `aria_label`), `keep_canvas_tab_order` /
`set_canvas_tab_order` (the name of a graph's main canvas) and
`open_gclass_view` (the gclass name, which titles it).

**Every function that forwards a key is in the table, and a test finds them**
(since `7.26.29`: up to `7.26.28` the table lacked 39 of them, and 6 entries
lacked positions, so a literal handed to one went
unasked). `src/i18n_key_functions.test.js` reads every module and finds each
function that hands one of its PARAMETERS on to a place a key is read -- a
translator (any of the forms above), an `i18n`, `code` or `data-i18n*` value
(`el.dataset.i18nTitle` included), a key position of a function of the table
-- the parameter itself or what is read from it: `opts.title`, `opts?.title`,
a destructured `{label}` in the parameter or in the body, each `items[].name`,
`arguments[1]`, `rest[0]`, a copy (`{...opts}`, `Object.assign({}, opts)`),
directly or through a `let` it is given to. The search runs to a fixpoint: a
function that hands its parameter to one it found is one too.

- A function called by NAME -- in its module, or exported -- must be in the
  table with that position, or the test fails, naming the entry to add:

  ```
  c_yui_nav.js:684 item_li() hands [1.name, 1.tooltip, 1.aria_label] to a place a key is read:
      name it in I18N_KEY_FUNCTIONS -- {module: "c_yui_nav.js", name: "item_li", exported: false, ...}
  ```

- One that nothing calls by name -- an FSM action (the framework calls it
  with an event's kw), a callback, a method -- has no call a reader can
  read, so listing it would read nothing: what it hands on is MARKED where it
  hands it, or the test fails. `C_YUI_WINDOW_MANAGER`'s `ac_register_window`
  writes `i18n: /* i18n: data */ title_key`: the window's title is a key its
  host chose.
- What a gobj keeps in its `priv` is its own state, not what a caller hands:
  a path through the `priv` of a parameter is no position. So is what is
  read from a parameter `gobj` (the convention of every gclass function):
  its attrs, `gobj_read_attr(gobj, "title")`, were set by whoever created it.
- A parameter handed on through what NO position can name fails too (since
  `7.26.32`), unless it is marked where it is handed: a key transformed
  (`t(k.toLowerCase())`, `"prefix " + k`, a template with `${}`, a call of a
  helper that does not return it as it is), an iteration of
  `Object.entries(opts)`, a rest parameter walked (`rest.forEach(...)`),
  `arguments[i]` by a computed index, a part of a parameter that an array
  pattern destructures. Its callers' keys reach no reader, so either the key
  is handed on as it arrives -- and the function goes in the table -- or the
  hand-off is marked `/* i18n: data */` (or a list). The test names the
  function, the parameter and the line:

  ```js
  function caption(gobj, k) { return t(k.toLowerCase()); }
  ```

  ```
  x.js:1 caption() hands its parameter [1] to a place a key is read through `k.toLowerCase()`,
      which no position can name: hand the key on as it arrives (the function then goes in
      the table), or mark it where it hands it
  ```

  It found four in the library itself: the column labels of a form's
  template in `build_html_form()` and `template2columns()`
  (`Object.entries(template)`: the host's schema, marked data), a label's key
  read back from its DOM (`name_form_control()` of `c_g6_nodes_tree.js`,
  marked data), and the message of `mark_field_validity()`, which mixes a key
  with the json field's own error (marked with its lists).
- **The table is CORRECT, not only complete** (since `7.26.32`): the same
  search, started from NO table, must find every entry, at every position,
  with the same `exported`. An entry nothing forwards to -- a wrong position,
  a function that no longer hands it on -- fails, and so does an `exported`
  that disagrees with the module (it hides the calls of other modules). Up to
  `7.26.31` an extra entry passed every test. The check found two: an
  `exported: false` on a function its module exports (`create_floating_icon`),
  and `yui_selection_bar`'s `1.actions[].label`, true but invisible to the
  search, because the label travelled through a DOM property
  (`$b._yui_label`); the function now paints each label from the actions
  themselves, where the reader follows it.

Naming a function moves the marker to where the value ENTERS: its callers give
it a literal, a const, a position of their own, or a marker. The nav's items
and the shell's toolbar are marked once, where the library reads its config --
`render_vertical(gobj, /* i18n: data */ items)`, the app's nav declaration,
whose keys `validate-locales` reads in its `app_config.json`.

**A key the reader cannot follow is PUBLISHED by its module** (since
`7.26.27`): an exported `<NAME>_I18N_KEYS` array of string literals, which
`validate-locales` reads in every module the app mounts and asks the locales
for. `yui_dev.js` publishes the 53 keys of the Developer window
(`YUI_DEV_I18N_KEYS`) -- they used to be a comment each consumer copied, and
one consumer lacked 35 --, `c_g6_nodes_tree.js` those of its shape tables,
popover labels, floating buttons and error messages
(`G6_NODES_TREE_I18N_KEYS`). Since `7.26.28` more modules publish one:
`SCHEMA_FLAGS_I18N_KEYS` (the group and the description of every flag),
`YUI_TIME_I18N_KEYS` (every granularity and rolling window of the catalog:
which of them a period control offers is the HOST's data),
`C_YUI_FORM_I18N_KEYS` (the message of an empty required field, and the
warning a form hands its host when it vetoes a close),
`C_YUI_SCHEMA_EDITOR_I18N_KEYS` (the severity of a finding, which the checks of
`schema_validate.js` write), `SHELL_ROUTE_MAP_I18N_KEYS` (the labels of the
route map's own nodes), and so on: `grep -n _I18N_KEYS src/*.js`.

A list is for what the reader CANNOT follow. A key it can follow needs no list:
write it as a literal or a `const` where it is read, and the reader sees it.
`const key = maximized ? "restore" : "maximize"; t(key);` asks for both keys,
and so do the pager's ✕, the camera's anchor button, the nav's landmark, the
selection bar's clear button and the treedb form's title, which are written
that way. The same code with a `let` asks for both too at `t()` (since
`7.26.35`: a `let` only ever given literals is followed), but at a key position
of a key function it fails the rule per call, which wants the const.

```js
export const MY_VIEW_I18N_KEYS = ['shape', 'radius', 'apply to'];
```

The list is read as DATA, never run: `export const`, or `const X = [...];
export {X}` (or `export {x as X_I18N_KEYS}`), wrapped in `Object.freeze()` or
not, each element a string literal, a template with no `${}`, or (since
`7.26.29`) a SPREAD of another array of the same module read the same way -- a
top-level `const`, which a list the module publishes is:

```js
const COMMON_KEYS = ['shape', 'radius'];
export const MY_VIEW_I18N_KEYS = [...COMMON_KEYS, 'apply to'];
export const MY_EDITOR_I18N_KEYS = [...MY_VIEW_I18N_KEYS, 'discard'];
```

Anything named `*_I18N_KEYS` (the name in any letter case) that no consumer
can read **fails the build**, naming the file and the list, in the app's own
code too: an export that is not such an array (an element that is a variable,
a call, a template with `${}`, a spread of an import or of a `let`), a list
declared with `let` or `var` (since `7.26.32`: it can be given other keys,
which nobody reads), a list that is not exported, one declared inside a
function or a block, one declared by destructuring (`export const
{X_I18N_KEYS} = tables`), one exported under a name that does not end in
`_I18N_KEYS`. Up to `7.26.27` the regex that read the lists dropped such a
list in silence, and a key holding `]` dropped the whole array; up to
`7.26.28` a spread of a const of the module was refused too.

**A published list is never MUTATED** (since `7.26.32`): it is read as it is
WRITTEN, so a key it is given later is asked for by nobody. `X.push(k)`,
`X.splice(i, 0, k)`, `X.unshift(k)`, `X.fill(k)`, `X[i] = k`, `X.length = n`,
`Object.assign(X, ...)` and `delete X[i]` fail the build, in the module that
publishes the list and in every module that imports it (under any name; since
`7.26.35` also as a member of a namespace import, `M.X_I18N_KEYS.push(k)`, and
through an ALIAS: `const a = X_I18N_KEYS; a.push(k)`, or a `let` given nothing
else). Up to `7.26.31` an `export let` list was read and could be pushed into,
and the pushed keys went unasked:

```js
export let MY_VIEW_I18N_KEYS = ["shape"];     // fails: a published list is an export const
MY_VIEW_I18N_KEYS.push("radius");             // fails: "radius" would be asked for by nobody
```

**A MARKER says where the keys of a place come from.** It is a comment that
stands right before the node it marks (only whitespace between, and since
`7.26.32` a parenthesis: `/* i18n: data */ (a || b)` marks `a || b`): an
argument, a branch of one, a property value, or the whole call. Two kinds:

```js
yui_shell_show_error(shell, /* i18n: data */ comment || "print-tranger failed", {t: t});
let name = mode_name(/* i18n: C_YUI_PERIOD_I18N_KEYS, YUI_TIME_I18N_KEYS */ mode);
confirm_then(gobj, /* i18n: C_YUI_FORM_I18N_KEYS */ kw.warning || "all changes will be lost", ...);
```

- `i18n: data` -- what stands there is DATA, no key a list can hold: a
  backend's comment, a topic or column name, a gclass name, a host's own key
  in its config, a DOM node. The literals inside it (`"print-tranger failed"`
  above) are still read.
- `i18n: <NAME>_I18N_KEYS` (several by commas, on one line or more) -- the
  keys come from those published lists. The keys of the marked expression that the reader CAN
  follow must be in them: a marker is a claim, and it is checked. A key BUILT
  at run time is published that way and marked with its list -- gui_agent's
  monitor names a control's label `monitor ${control}`, and publishes the six
  keys that template builds in `C_AGENT_MONITOR_I18N_KEYS` (and the questions,
  `monitor confirm ${control}`, in `C_AGENT_MONITOR_CONFIRM_I18N_KEYS`). A
  template with `${}` under a list marker must have the SHAPE of some key of
  the lists (since `7.26.32`): `monitor ${control}` is checked against
  `^monitor .*$`, so a marker naming the wrong list fails. And (since
  `7.26.35`) a key of that shape that a NARROWER marked template builds -- one
  whose shape lies inside it, `monitor confirm ${control}` -- is that
  template's: up to `7.26.34` `monitor ${control}` marked with the list of the
  questions passed, because "monitor confirm start" matches `^monitor .*$`;
  now it fails, naming the narrower template. (The wider template builds such
  a key only when what fills its `${}` carries the narrower one's literal --
  "confirm start" for a control --, which code that writes both does not do.)
  Every key of a published list is asked for, so a control whose key the list
  LACKS is the one thing the validator cannot see: what a template builds is
  data. The app holds such a list to its source with a test of its own --
  gui_agent's `monitor_i18n_keys.test.js` derives every control from
  `SCENARIO_ACTIONS` and `scenario_controls()`, and fails until both lists
  hold exactly their keys.

**A `data` marker is a claim too** (since `7.26.29`). On what the reader
follows to keys and nothing else -- a literal, a template with no `${}`, a
`const` bound to one, a `?:` / `||` / `??` branch that is one, a call of a
function of the module whose returns are literals -- it claims data where the
reader reads a key, and it fails. Up to `7.26.28` that is how the key behind
a call went unread: the reader stopped at the call, and the marker excused it.

```js
function pick() {
    return "accepted";
}
yui_shell_show_info(shell, /* i18n: data */ pick());
// main.js:4: marked as data, but what it marks is the key "accepted", which the
//     reader follows: drop the marker (it is no data)
```

`/* i18n: data */ comment || "print-tranger failed"` stays legal: `comment` is
data, and the fallback is read anyway.

Since `7.26.32` the claim is checked further:

- the call may be of a function IMPORTED from a module the reader reads (a
  file of the app, a module of the library), and the const may be imported:
  both are followed into their module, so `/* i18n: data */ pick()` fails
  there too;
- a data marker on a call whose returns MIX keys with data fails: the reader
  does not read such a call (it reads a call only when it knows every
  return), so the marker would hide the key. Split the branches, so the key is
  handed where it is read and only the data is marked:

  ```js
  function label(kw) { return kw.ok? "accepted" : kw.comment; }
  yui_shell_show_info(shell, /* i18n: data */ label(kw));            // fails
  yui_shell_show_info(shell, /* i18n: data */ kw.comment || "accepted");  // the same, split
  ```

  The library had it twice: `refusal_text()` of the treedb views returned the
  backend's words or "print-tranger failed". It returns the words only now,
  and the call writes the fallback. Under a LIST marker such a call is
  checked, not refused: its keys are asked for and must be in the lists;
- a data marker on an ARRAY OF STRING LITERALS fails: it is no DOM (a
  `createElement2` spec carries its attrs, an object, in its second slot), so
  the strings would be hidden.

**A marked `let` (or `var`) is held to its marker.** A marker that names a list
used to let a `let` pass unread, whatever it held: a new literal branch on it
was neither asked for nor checked. Now, when what a marker
marks is a plain `let` / `var`, the reader collects everything the variable is
GIVEN, in the scope that declares it -- its initializer and every `=` (`||=`,
`??=`, `&&=` too) -- and reads each value like any other. Each literal it finds
is a key the locales are asked for and, under a list marker, must be in the
lists it names. A write it cannot read (`+=`, `++`, a destructuring, a
`for...of` / `for...in` head that writes it, a direct `eval()`: every write of
the list above) keeps the variable unknown; a parameter or another variable of
the same name is not a write to it. And a variable that is given nothing but
literals is a const that was not written as one, so it fails:

```js
let key = maximized ? "restore" : "maximize";
t(/* i18n: C_YUI_WINDOW_I18N_KEYS */ key);
// c_yui_window.js:920: `key` is a let (line 918) that only ever holds literals
// ("restore", "maximize"): make it a const, which the reader follows, and drop the marker
```

The rule is the same under `i18n: data`: the literals of a marked variable are
read, and one that holds nothing else fails. (Unmarked, such a variable is no
violation of its own: since `7.26.35` its literals are asked for, above --
every one of them, so a literal that is no key fails as a missing key. The
marker is what makes it a claim to check.)

**A `let` that holds a TABLE is held the same way** (since `7.26.35`:
up to then a marked member of one passed unread). When what is marked is read
FROM a `let` -- a property of it (`LABELS[k]`, `opts.title` at a key
position), the element of a `.map()` / `.forEach()` / `for...of` over it, or
another `let` given one of those (`let picked = LIST[0]`) -- the reader follows
that `let` too: everything it is given, and along the same steps (a property,
an element) inside each value. For such a member, what is WRITTEN into the
table counts as given: `x.a = v`, `x[k] = v`, `x.push(v)` (also `unshift`,
`splice`, `fill`, a spread), `Object.assign(x, v)`. A `+=` or `++` on that
member keeps it unknown.

```js
let LABELS = {ok: "accept", no: "refuse"};
t(/* i18n: MY_VIEW_I18N_KEYS */ LABELS[answer]);

let LIST = ["accept"];
let picked = LIST[0];
t(/* i18n: MY_VIEW_I18N_KEYS */ picked);

let EXTRA = [];
EXTRA.push("accept");
EXTRA.forEach((x) => t(/* i18n: MY_VIEW_I18N_KEYS */ x));
```

```
main.js:2: `LABELS` is a let (line 1) that only ever holds literals ("accept", "refuse"):
    make it a const, which the reader follows, and drop the marker
main.js:6: `picked` is a let (line 5) that only ever holds literals ("accept"),
    through the let `LIST` (line 4): make them consts, which the reader follows, and drop the marker
```

Line 10 is no violation: "accept" is asked for, and must be in
`MY_VIEW_I18N_KEYS`. It does not fail with *"make it a const"*, because a const
would not carry what is pushed into it to the reader.

`validate-locales` checks every marker in what it scans, in an app's code too:
a comment that starts with `i18n:` and is no marker, a marker that stands
before no place a key is read (a key position, a translator, an `i18n` or
`data-i18n*` value), a marker that names a list no module the app mounts
publishes, a marked key that is not in the lists it names, a marked template
with no key of its shape in them, a marked variable that only ever holds
literals -- each one fails, with the file and the line. A marker that stands
before no place says what it stands before, and why that is none (since
`7.26.32`; it used to say only *"stands before no place a key is read"*):

```
main.js:8: the i18n marker stands before `1;`, the value a variable is DECLARED with: mark it
    where the variable is handed to a place a key is read. A marker marks the value it stands
    right before, where a key is read: ...
```

**The rule is per CALL, in the library and in the app.**
`src/i18n_key_functions.test.js` reads every module of the library with the
validator's own reader, and `validate-locales` reads the app's own code the
same way (since `7.26.29`; up to `7.26.28` only the library was held to it, and
a `let`, a wrapper or a concatenation in an app passed unread). Every value a
key position of a key function can take must be:

1. a string literal, a `?:` / `||` / `??` of them, nothing, or DOM;
2. a const the reader follows to one of those, or a plain `let` that is only
   ever given DOM;
3. a key position of the enclosing table function, handed on (`message`
   where `message` is a key parameter of the function the call is in) -- in
   the library only: a function of an app is in no table; or
4. MARKED, `/* i18n: data */` or `/* i18n: <NAME>_I18N_KEYS */`.

Anything else fails, naming the file, the line and the call:

```
c_yui_treedb_topics.js:860 (call at 859) card_action_anchor() [2]: table_key
src/main.js:12: yui_shell_confirm_yesno() [2.title] is given opts, which the reader cannot follow:
    hand it a literal or a const, or mark it /* i18n: data */ or /* i18n: <NAME>_I18N_KEYS */
```

A TRANSLATED text handed to a key position fails even when it is marked: the
function translates it again and marks it `data-i18n` with the translation,
so it never changes language. Hand it the key. A translated text is the value
of any TRANSLATOR (since `7.26.32`; up to `7.26.31` only a call named `t`, so
`tr("save")`, an alias of t, `t?.()` or `t.call()` passed marked -- and an
unmarked `tr()` failed with *"cannot follow"*, whose advice was the marker that
then let it pass), and (since `7.26.35`) a string BUILT from one: a
concatenation or a template holding one (`t("k") + ":"`, `` `${t("k")}:` ``),
a method called on one (`t("k").toUpperCase()`, `[t("a"), name].join(" ")`);
DOM built with one (`createElement2(["p", {}, t("k")])`) is DOM.

```js
yui_install_ask_once(shell, {t: t, message: t("install this app")});   // fails
yui_install_ask_once(shell, {t: t, message: "install this app"});      // the key
```

```
src/c_app.js:734 (call at line 732): yui_install_ask_once() [1.message] is given t("install this app"):
    a TRANSLATED text where a KEY goes (translated again and marked data-i18n with the translation,
    it never changes language, and no marker excuses it): hand the key, not t(key)
```

Such a text fails EVERYWHERE a key is read, marked or not: given to `t()`
(`t(t("k") + "!")`), to an `i18n` / `data-i18n*` value -- a `code` where it is
a key -- (`{i18n: t("k").trim()}`, `el.dataset.i18nTitle = t("k")`), or to a
`data-i18n*` attribute (`el.setAttribute("data-i18n-title", t("k"))`), and
through a `const` that holds one. The place keeps the translation as its key,
so it never changes language. Up to `7.26.41` only a MARKED one failed there:
`{i18n: t("k")}` passed, and `{i18n: /* i18n: data */ t("k")}` failed. No
consumer had one.

```
src/main.js:2: `t("saved")` is a TRANSLATED text given to a property that holds a key (i18n, code,
    data-i18n*): the translation is kept as its key and never changes language: hand the key, not t(key)
src/main.js:8: `t("saved")` is a TRANSLATED text given to a data-i18n* attribute (read at line 9): ...
```

In an app, what a wrapper of its own hands on is marked where it hands it:
`/* i18n: data */` when it is data (a backend's comment, a key built from a
name, the DOM its callers built). When its callers give it the module's own
literal keys, the module PUBLISHES them and the marker names the list --
an app's `open_route_modal()` hands on the titles of `C_MY_APP_I18N_KEYS`:

```js
export const C_MY_APP_I18N_KEYS = ["backend connection", "about myapp", "preferences"];
...
let handle = yui_shell_show_modal(priv.shell, /* i18n: data */ $content,
    /* i18n: C_MY_APP_I18N_KEYS */ modal_opts);
```

Publishing a list does not exempt a module: the rule is per call, not per
module. The same test fails when a marker is not one
or stands nowhere; when a marker names a list that is not published by its
module or by one it imports (a consumer would not read it); when a marked key
the reader can follow is not in the list; when a marked variable only ever
holds literals; when a list is not readable, is mutated, holds a key that is
not lower-case ASCII, holds one twice, or holds one written nowhere else in
its module (stale); when an entry of the table names a function its module
does not declare, or (since `7.26.32`) a position the search for forwarders
does not find.

**Every key of every list is PINNED**: dropping it from its list fails a test,
or loses nothing. For each key, one of these holds, or the test fails with
*"reaches a consumer only through this list, and dropping it from the list
fails no check"*:

- **its list is derived from the module's SOURCE** (`COVERAGE`): the test reads
  that source from the syntax tree and fails on a key the list lacks -- a
  table (`LAYOUTS` for `C_YUI_GOBJ_TREE_JS_I18N_KEYS`, `VIEWS` /
  `MACHINE_VIEWS` / `ZONES` for `C_YUI_GCLASS_I18N_KEYS`, the period catalog,
  the flag catalog, the graph's node views, the default labels of the dialogs
  and of the install prompt), a default (the wizard's label attrs), a value
  the module returns or assigns (`field_validation_key()` and `kw.warning` for
  `C_YUI_FORM_I18N_KEYS`, every `primary_label` of `wizard_helpers.js`), a
  property it writes (the `error` of `form_json_field.js`, the `label` of the
  route map's own nodes, the `op` of a schema import), or the severities the
  checks of `schema_validate.js` write (`C_YUI_SCHEMA_EDITOR_I18N_KEYS`).
  The source is read with the validator's own reader, in the scope each value
  is written in: a literal, every branch of `?:` / `||` / `??`, a `const` to
  its value, a `let` into everything it is given. So a key added there through
  a const or a let is seen, and fails without the list. A value it cannot
  follow there (a parameter, a call, a `let` that holds one) FAILS the
  coverage, naming the file and the line, unless the entry names it as data,
  with why: the form's `$input.yui_json_error` (the json field's own error,
  `FORM_JSON_FIELD_I18N_KEYS`), the route map's `map.brand.label` (the app's
  shell declaration, which `validate-locales` reads), the wizard's
  `opts.confirm_label` / `opts.next_label` (the host's own keys). An entry
  named as data that the source no longer reads fails too;
- **a marker follows it** -- a `const`, or a marked `let` -- and no other list
  that marker names holds it, so the marker check fails without it;
- **the module reads it anyway** (a literal or a `const` it follows): the list
  entry is redundant, and dropping it loses no key for a consumer.

The test proves itself: with the `COVERAGE` entries that pin them taken
away, it reports each of the keys they pin as pinned by nothing.

A list is also named by a marker or by `COVERAGE`: one that is neither is an
ORPHAN, and fails. Two lists have a test of their own instead, and the pin
check leaves them to it: `g6_nodes_tree_i18n_keys.test.js` reads every call of
the node graph's key-taking helpers from its syntax tree, and
`yui_dev_controls.test.js` builds the Developer window and compares every key
it asks for or carries with the list.

**What stays INVISIBLE** -- read by no check, failing nothing; found only by
reading the page in another language:

- a key handed to a translator, an `i18n` or a `data-i18n*` value by an
  UNMARKED `let` given anything but literals (a property of a table, a call, a
  parameter, data, a `+=`, a destructuring, a loop head that writes it: one
  only ever given literals is followed, above), a
  call the reader does not follow (a recursion, one whose returns mix keys and
  data, a function of a package) or a computed string:
  a translator is not a key function, and only the positions of
  `I18N_KEY_FUNCTIONS` are held to the per-call rule -- in the library and in
  an app alike. (A PARAMETER is not, in the library: the forwarder test puts
  its function in the table, or demands a marker, also when no position can
  name it.);
- a translator the reader does not know as one: a name other than `t` / `tr`
  that no const or import makes an alias of -- a parameter `translate`, a
  `let` alias, `opts.translate(k)`, `i18next.getFixedT()` --, or one called
  through what is no name of it: `(0, t)(k)`, `[t][0](k)`,
  `Reflect.apply(t, x, [k])`, `Function.prototype.call.call(t, x, k)`, or by
  a computed name the reader does not follow to ONE string (`t[m](x, k)` with
  `m` a parameter or a `let`, `t[c()? "call" : "apply"]`);
- a key handed to a translator in a spread of what is no array the source
  writes out (`t(...args)`, `t.apply(x, args)` with `args` a parameter, a
  `let` given anything but literal arrays, or a const whose array holds a
  spread or a hole; a const alias, an import or an `Object.freeze()` of an
  array written out is read, since `7.26.47`, and a `let` of literal arrays
  since `7.26.49`), and a spread of a `.slice()` whose bounds are not integers
  written out (`t(...KEYS.slice(i))`): from the spread on, no position is
  known;
- a translator handed to a FUNCTION (`{t: t}`, `yui_tabulator_lang(t)`,
  `run(t)`) or to any method but those listed above (`keys.reduce(t)`,
  `keys.sort(t)`, an alias of a method, `Reflect.apply()`): only those
  methods, in those forms, and `.then()` / `.catch()` are read as calling it
  with what they walk or settle with;
- a translated text held in a `let`, marked or not (`let label = t(k);` ...
  `label`): the reader reads the literals of a `let`, not its translations;
  and one returned by a function (`{i18n: label_of(k)}`, `label_of` returning
  `t(k)`). A translated text written where the key is read fails, marked or
  not, and so does one a `const` holds (below);
- a key function reached through a parameter (`apply(fn)` calling
  `fn(shell, "k")`), a `let` given more than one function, a map in a `let`,
  or a computed member whose name the reader does not follow to one string
  (`API[name](...)` with `name` a parameter or a `let`). An `.apply()` of an
  array the source does not write out, or a spread of one, is not invisible:
  it FAILS the rule per call, since no position from it on is known;
- a `data-i18n*` attribute written through an alias of `dataset`
  (`const ds = el.dataset; ds.i18nTitle = k`), by `Object.assign()` into it,
  or named by a `let`;
- what is written INTO a `const` table after its declaration
  (`TABLE.k = "k"`, `LIST[0] = "k"`, `LIST.push("k")`): the reader follows a
  const to its value, and only a marked `let` is followed into what is
  written into it (a published list that is written into fails: above). An
  array used in any way but a read is read by every element written out, at
  any index (above), so an element read by its index is never one the array
  may no longer hold; what such a use PUTS into it is not read, whatever the
  use (`LIST.push("k")`, `Reflect.set(LIST, 0, "k")`, `fill(LIST)`). The same
  for a `let` of literal arrays, for what is written into it in a way the
  reader does not read (`Reflect.set(L, 0, "k")`, a function it is handed
  to), and for an array literal written inside another one, which is read by
  its index (`ROWS[0][1] = "k"`, `ROWS.forEach((row) => row.push("k"))`);
- what a module of a package exports (gobj-js, i18next), and an exported
  `let`;
- in the library's forwarder search, a key stored in a heap object or a DOM
  node and read back somewhere else (`$b._yui_label` was one), a parameter a
  CLOSURE returns (`const inner = () => key; t(inner())`), and what a caller
  puts in a gobj's attrs (a window's `title` given at `gobj_create()`);
- a published list mutated through a function it is handed to
  (`function add(list) { list.push(k); } add(X_I18N_KEYS)`), or by
  `Array.prototype.push.call(X_I18N_KEYS, k)`;
- in an app, a key its callers hand a wrapper of its own reaches the locales
  only through a list the module publishes: the wrapper's hand-off must be
  marked (the rule per call), and nothing ties its callers' literals to the
  list -- nor a key built at run time (a template) to the list its marker
  names, beyond the shape of the template (the app's own test does:
  gui_agent's `monitor_i18n_keys.test.js`); a marker over a parameter of such
  a wrapper (`title: /* i18n: L_I18N_KEYS */ title_key`) checks nothing at
  all, since what its callers hand it is not read.

**What fails the build, besides a key no locale defines:**

- a locale that cannot be parsed;
- a locale that cannot be loaded when it LOOKS like one: it holds a
  `translation` dict, it exports its own name (`es.js` exporting `es`), or it
  has a default export -- however the `translation` is built;
- a locale that looks like one and exports no `{<code>}` with a
  `translation` dict;
- a source file that cannot be parsed;
- a published list no consumer can read (above), declared with `let` or
  `var`, or mutated (also through an alias or a namespace member);
- a marker that is wrong (above): a `data` marker on what the reader follows
  to keys, or on what would hide a key (a call mixing keys and data, an array
  of string literals), a list marker on a template whose shape no key of the
  list has -- or whose every key of that shape a narrower marked template
  builds;
- a TRANSLATED text where a key is read, marked or not: given to `t()`, to an
  `i18n` / `data-i18n*` value (a `code` where it is a key) or to a
  `data-i18n*` attribute (since `7.26.42`; up to `7.26.41` only a marked one
  failed), or to a key position of a key function (the rule per call, above);
- a key position of a key function, in the app's own code, given what the
  reader cannot follow and unmarked (the rule per call, above); and so a
  translator handed as a callback to one of the methods above over an array
  the reader cannot follow, or to `.then()` / `.catch()`, unmarked;
- a value the reader GIVES UP on, with the file and the line (since
  `7.26.43`): a value read through more than 24 steps, a const that leads
  back to itself, an expression that can take more than 10000 values. A key
  behind it would go unasked. A STEP is each const, alias, call, property,
  element, and branch of `?:` / `||` / `??` the read goes through, so twelve
  consts that each branch (`const K1 = c()? K0 : "k1"`) are already 24; the
  real apps read nothing deeper than 10. Up to `7.26.42` the reader stopped
  there in silence -- a chain of 24 aliases of a const, or of 12 consts that
  branch, asked for nothing at its far end, and the build passed -- and a
  chain of consts that doubles at every link (`const O1 = c()? O0 : {...O0,
  ...O0}`) grew three times at every link until it died with a `RangeError`
  that named no file. A const is read once, wherever it is read, and a spread
  of the same object or array twice gives its values once.

  Since `7.26.45` the line said is the one of the READ, with the place the
  count went past 24 (`src/main.js:30: the reader gave up on \`J16\` (past
  \`K2\`, src/main.js:4), ...`): the first node the read reaches at step 25,
  the same whatever was read before (since `7.26.46`; in `7.26.45` it was the
  const read before, kept, when the count went past inside it -- `K10` with
  `t(K10)` above the read, `K2` without). The verdict does not depend on the
  order of the code either: a const, a property, an element and the returns of a
  function are read once and keep the steps they took, so a later read of them
  counts those steps too. Up to `7.26.44` a const kept what its FIRST read had
  reached -- with `J0 = K10` and `J16` 28 consts away from the key, `t(J16);
  t(K10)` failed and `t(K10); t(J16)` passed --, a call started the count
  again (thirty nested calls were read through), and the line said was the
  deepest link's. A chain of aliases of a FUNCTION, or of a published list
  written into, is followed to its end, and only one that can end in a
  translator, a key function (a function of gobj-ui) or a published list is a
  give-up: up to `7.26.44` thirty aliases of any function (`const f1 = f0;
  ... f30(1)`) failed the build with no i18n involved.

Up to `7.26.27` the locale cases were "skipped" with an OK: one language less
validated, and nobody told. A file of the locales directory with a locale's
name that does not look like one (`app.js`, a helper that needs a browser to
load) is said and skipped, as before. The script runs the same when it is
reached through a symlinked package with `--preserve-symlinks-main` (also from
`NODE_OPTIONS`): both sides of its "am I the script?" test are resolved. A
locale is IMPORTED, so its code runs -- and since `7.26.51` it runs in a
PROCESS OF ITS OWN, which reports what each locale exports (its keys and its
endonym, as JSON) and ends with `process.reallyExit(0)` before any timer of a
locale is due after the report and before any exit handler of one runs. The
run itself executes no code of the app, so it ends with the code of its own
verdict, whatever a locale does, and what it writes reaches a pipe whole. Up
to `7.26.50` the locales were imported into the run, and a locale could still
turn a failing run into exit code 0 -- `process.on("exit", () => {
process.exitCode = 0 })`, a `process.reallyExit(0)` at its top or in an exit
handler, `process.removeAllListeners("exit")` before a `process.exit(0)` --,
or end it with most of a long list still on its way to a pipe; `7.26.49` had
closed only the `process.exitCode` and `process.exit()` of a timer. A locale
that ends its process before the report -- `process.exit()` or
`process.reallyExit()` at its top or in a timer of 0, a signal -- fails the run,
saying so; so does one that holds it past 60 s (a loop). A promise a locale
rejects, or an exception it throws, with nothing to catch it, at its top or in
a timer of 0, fails the run with its stack (since `7.26.47` for a rejection).
What a timer of a locale due later, or an exit handler of one, would do is
never run: in a browser `process` does not even exist.

Up to `7.26.24` each app carried its own copy, and the copies had drifted into
three families: only one read the codes of the schema editor, only the other
two the barrel imports, and two read `t('topic') + ':'` as a key built by
concatenation and skipped it -- so the treedb node graph's (`C_G6_NODES_TREE`)
*"topic:"* went untranslated in two applications. No app keeps a copy
now. `test-app`, this library's own demo, has a catalog of another shape (one
`src/locales.js`, English as the source: a key IS the English text, Title Case
included), so its `test-app/scripts/validate-locales.mjs` loads that catalog
itself and takes everything else from the published reader
(`collect_used_keys()`, exported with the rest of the reader): it sees the key
functions, the consts, the lists and the markers like every app. Its rules: no
duplicate key in a bundle, every key the source asks for in `es`, and every key
of the library in `en` as well (they are lower-case keys, not English display
text).

### Dates: never hand-roll them again

Every date UI in the projects had grown its own copy of the same two things —
"epoch → the local wall clock" and "what are the bounds of this week" — and the
copies disagreed (one rendered UTC, another local; one closed a range on the
next bucket's first instant, another on its last). Both now live here, and
nothing else should.

**`yui_time.js` — the pure half** (no DOM, no dependency):

- `epoch_to_local_input` / `local_input_to_epoch` / `fmt_epoch` / `epoch_to_ms`
  / `ms_to_epoch` — every conversion crosses the producer's unit flag
  (`ms`: seconds unless a topic's `system_flag` says milliseconds).
- `fmt_date_time(date, locale)` and `safe_locale(locale)` are re-exported
  here, but they live in `yui_date_text.js`: import them from THERE (see
  *Dates: a time shown as text*).
- `period_bounds` / `period_shift` / `period_start` / `period_label` /
  `infer_period` / `is_current_period` — the algebra of **periods**.

A period is **`(unit, count)`**, not a name from a fixed list:

```js
{id: "quarter",  unit: "month",  count: 3}    // and semester is count 6,
{id: "bimester", unit: "month",  count: 2}    // bimester 2, decade year×10,
{id: "15min",    unit: "minute", count: 15}   // …
```

so an app that reports by quarter DECLARES a quarter — it does not ask for a new
component. `YUI_PERIODS` is the catalog of the named ones; anything an app
invents labels itself by its own edges (`1 jul – 31 aug 2026`).

Three invariants worth knowing before touching it:

- **Buckets are aligned**, never counted back from now: months to the year (so
  2/3/4/6/12 fall on calendar boundaries), weeks to Monday (ISO), hours to local
  midnight. A window that ends at `now` is a **rolling** window (`YUI_ROLLING`),
  a different animal — it has no previous, and its upper end stays **open**.
- **The upper bound is inclusive** — the bucket's last millisecond, not the next
  one's first. Both ends of a match condition are inclusive, and an exclusive end
  handed to one silently swallows the record that landed on the boundary.
- **Stepping is calendar arithmetic**, never `+86400000`: a DST day is 23 or 25
  hours long, and `31 jan + 1 month` is february, not "3 march".

**`C_YUI_PERIOD` — the UI half**: a granularity strip + `‹ label › >|` + a
calendar on the label (day / month / year grid, chosen by the granularity's own
unit). It publishes `EV_PERIOD_CHANGED {mode, anchor, from, to}` and mirrors
`from`/`to` in read-only attrs, in the consumer's unit, `0` = unbounded. Modes
that cannot be walked (`span`, `custom`, a rolling window) live in `ST_FLAT`, so
an arrow arriving there fails loudly. `with_custom` reveals a `$custom` slot the
HOST fills (its own from/to inputs): the component shows and hides it with the
mode, the host owns what is in it. Reference consumer: the Rows options of
`gui_treedb`'s `C_TRANGER_VIEW`; live demo in `test-app` (chapter **Period**).

The library asks the APP's i18next for its keys, so a consumer must define them
(`day`, `week`, `quarter`, `today`, `week {{n}}`, `quarter {{n}} {{y}}`,
`previous period`, …) — copy the block from `test-app/src/locales.js`, which is
the complete one: it is the only consumer that declares every mode, `rolling`
included (`last 24h`, `last 7 days`), and a missing key is **invisible** —
i18next answers it with the key itself. Since `7.26.28` an app's
`validate-locales` asks for the whole catalog, from `YUI_TIME_I18N_KEYS` and
`C_YUI_PERIOD_I18N_KEYS`: which of it a control offers is the host's data, out
of reach of a scan.
The picker subscribes ITSELF to the shell's `EV_LANGUAGE_CHANGED` (its labels
are composed at render time), so a host has nothing to forward — a host that
forwards the event anyway just repaints it twice, harmlessly. All Intl
formatting (month names, weekday initials, the parked-bucket label) follows
i18next's ACTIVE language, not `navigator.language` — the calendar never mixes
scripts with the UI around it.

### Dates: a time shown as text

**Every time a view shows as text is in the APP's language, with a clock of 24
hours** (7.26.52). One function writes it, `fmt_date_time(date, locale)` in
`yui_date_text.js` -- day, short month, year, then hours, minutes and seconds --,
and the views pass it `i18next.language`, never `navigator.language`. Import it
from `yui_date_text.js`, not from `yui_time.js`: `validate-locales` follows the
modules an app imports, and `yui_time.js` makes the app owe every key of the
period picker.

```js
import {fmt_date_time, safe_locale} from "@yuneta/gobj-ui/src/yui_date_text.js";
import i18next from "i18next";

fmt_date_time(new Date(2026, 9, 14, 15, 5, 9), safe_locale(i18next.language));
// es  "14 oct 2026, 15:05:09"
// en  "Oct 14, 2026, 15:05:09"      (en-US too: 24 hours, no AM/PM)
// midnight "00:00:00", never "24:00:00" (hourCycle "h23", not hour12: false)
// not a valid Date -> ""
```

Three facts the text does not show:

- **The zone is the browser's**, and the text names no zone and no offset. Two
  readers in two zones see two different clocks for the same record.
- **One formatter for each language and time zone** (`7.31.8`). The function
  builds an `Intl.DateTimeFormat` the first time, and uses it again after that.
  A new language or a new zone gets a new one. A filter over a time column of
  10 000 rows takes 16 ms for each key, and took 350 ms when each call built
  its own formatter.
- **The hour that repeats in autumn reads the same in its two passes**: in
  Europe/Madrid, `1792888200` and `1792891800` both read
  `25 oct 2026, 02:30:00`.
- **A locale the environment cannot use writes in the environment's
  language.** A well-formed one Intl does not know (`xx`, `cimode`, `dev`) does
  it by Intl's own rule, silently. A malformed one Intl refuses (`en_US`) does
  it through `date_time_format()` (`yui_date_text.js`), which says it once per
  locale in a WARNING. The ticks of a chart's time axis fall back the same way.

What writes it, and follows the language button (`EV_LANGUAGE_CHANGED`):

| View | Where | Up to 7.26.51 |
|---|---|---|
| `C_YUI_TREEDB_TOPIC_WITH_FORM` | the cells of a `time` / `now` column | browser's language, 12 h: `14 oct 2026, 03:05:09 p. m.`; did not change with the app |
| `C_YUI_FORM` | the cells of a `time` / `now` column of a table | `2026-10-14 15:05:09` |
| `C_YUI_JSON` | the reading beside a time field (`JSON_TIME`) | `toLocaleString()`; never changed |
| `C_YUI_UPLOT` | the ticks of a time axis and the legend | uPlot's English, 12 h |

`time_value_to_text(value, real_type, locale)` (`form_time_value.js`) is the
reader of a time COLUMN on top of it (an epoch in seconds, or an ISO text for a
`string` column; `""` for no time, a value that is not a time shown as it is),
and `format_epoch(value, locale)` (`json_view_helpers.js`) the reader of a
number that may be seconds or milliseconds.

The EDITORS are not text: the form's time field and the cell editor are
`datetime-local` boxes, drawn by the browser in the browser's language. In the
form, a cell whose editor is open when the language changes is left to it, and
written in the new language when it closes. Other times that are deliberately
not written this way: the bounds `C_YUI_PERIOD` resolves
(`2026-10-14 00:00:00 → 2026-10-14 23:59:59.999`, `fmt_epoch`: the exact range
a query will carry, with its milliseconds, under a label that is already in the
app's language), and the developer window's traffic (`hh:mm:ss.SSS` of arrival
and an ISO `Z` beside a timestamp field, to be matched against the backend's
logs).

### Inputs: a clear (✕) is the norm on free-text fields

Every editable free-text field carries a clear button — a big help on mobile,
and `C_YUI_FORM` wires it into its field factory automatically (text / password
/ url / tel and the text-backed numerics; excluded: color, datetime-local,
readonly). Build a bespoke one-off clear and it will look different from every
other one, so use the helper:

```js
import {attach_clear, refresh_clear} from "@yuneta/gobj-ui";

attach_clear($control, $input, on_clear);   // Bulma .delete inside the control
```

`attach_clear($control, $input, on_clear)` appends a Bulma `.delete` that is
visible only while the field has content, hides itself while the input is
`readonly`/`disabled`, dispatches a **synthetic `input` event** so existing
handlers re-run on their own (which is why a component rarely needs a dedicated
"cleared" event), then refocuses. Its tooltip carries `data-i18n-title` /
`data-i18n-aria-label`, so it re-translates on a language change.

`refresh_clear($input)` re-syncs the button's visibility after a change that
fires **no** `input` event — a value loaded into the form, or `readonly` toggled
by the form mode. No-op on an input that never got a clear.

### Indentation is always FOUR spaces

Anywhere structure is shown as indentation — the site map's tree, `C_YUI_JSON`
and the raw dump behind it, any `JSON.stringify` a view puts on screen — one
level is **four** characters. Not two here and four there: the reader is using
the indentation to see the shape, and a shape that changes width between two
panels of the same app is one more thing to decode.

- `JSON.stringify(value, null, 4)` — never `2`.
- Rendered trees indent in **`ch`** (`padding-left: 4ch`), not `rem`: it
  follows the row's own monospace font, so the guides stay lined up with the
  text they belong to instead of drifting at some zoom level.

### Logical class names on important DOM blocks

When a gclass builds DOM, tag its elements so the tree is self-describing in
the browser Inspector:

- **Root of the view:** the `GCLASS_NAME` class **plus** a logical card name,
  e.g. `class="C_AGENT_CONSOLE CONSOLE_CARD view-card"`.
- **Every meaningful child** (status line, response panel, input row, input,
  button, list…) gets a logical class **prefixed by the view/feature name**:
  `CONSOLE_STATUS`, `CONSOLE_COMMENT`, `CONSOLE_RESPONSE`, `CONSOLE_INPUT_ROW`,
  `CONSOLE_INPUT`, `CONSOLE_EXEC`, …

**Casing: `UPPER_SNAKE`, exactly like the gclass names** — `CONSOLE_COMMENT`,
never `console-comment`. CSS/styling classes stay lowercase (`view-card`,
`is-size-7`), so in a `class` attribute the case alone tells the two
namespaces apart: **uppercase = logical block name, lowercase = styling**.
Keep the existing Bulma/utility classes and **prepend** the logical name(s).

**Logical names are independent of whatever CSS class names each app uses.**
They form their own namespace: they identify blocks, they don't style them,
and they are tied to no CSS framework or app stylesheet. Each app keeps its
own styling classes alongside them — restyling or swapping the CSS layer never
renames a logical class, and adding a logical class never requires a CSS rule.

**Why:** a bare `<pre class="is-size-7 mb-2">` is unidentifiable in devtools —
you can't tell it's "the comment line". These are primarily debug aids, but
they **may** double as real CSS hooks; styling them is fine when useful.

#### Naming a window / modal from the app: `logical_class`

The library's own chrome carries its block names — a window is tagged
`WINDOW_HEADER` / `WINDOW_CONTROLS` / `WINDOW_MIN` / `WINDOW_MAX` /
`WINDOW_CLOSE` / `WINDOW_BODY` / `WINDOW_FOOTER` / `WINDOW_RESIZE` and its
default title bar `WINDOW_TITLE` / `WINDOW_TITLE_PREFIX` / `WINDOW_TITLE_KIND`,
a modal
`MODAL` / `MODAL_BACKDROP` / `MODAL_CONTENT` / `MODAL_HEADER` / `MODAL_BACK` /
`MODAL_TITLE` (+ `MODAL_TITLE_PREFIX` / `MODAL_TITLE_KIND`) / `MODAL_CLOSE` /
`MODAL_BODY`, a confirm `CONFIRM*` and a toast
`TOAST*`. Every button of that chrome -- each ✕, a dialog's back arrow, a
confirmation's answers (`CONFIRM_BTN`) -- carries a translatable `title` and
`aria-label` (7.25.10). An answer is named by its own label, so pass i18n
KEYS as `yes_label` / `confirm_label` / … (`{yes_label: "install"}`). The
defaults are keys too since 7.25.16 -- `"ok"`, `"yes"`, `"no"`, `"delete"`
and `"cancel"` (they were `"OK"`, `"Yes"`, … , which no validated locale can
hold) -- so an app that mounts these dialogs defines those five keys, and
its `validate-locales` asks for them. `yui_install_ask_once()` asks
`"install this app"` (was `"Install this app?"`), answered `"install"` /
`"not now"`.

Those names identify the *kind* of block, not the *instance*: every window in
the app is a `C_YUI_WINDOW`, every popup is a `MODAL`. To target **one**
exactly, the caller passes its own name:

```js
gobj_create_service("keys", "C_YUI_WINDOW",
    {logical_class: "TRANGER_KEYS_WINDOW", ...}, gobj);

yui_shell_show_modal(shell, $box,
    {logical_class: "TRANGER_KEYS_SHEET", dialog: true, ...});

yui_shell_confirm_yesno(shell, msg, {logical_class: "...", ...});
```

It lands on the root element, alongside `C_YUI_WINDOW` / `MODAL` / `CONFIRM`.

Copyright (c) 2024-2026, ArtGins. All Rights Reserved.

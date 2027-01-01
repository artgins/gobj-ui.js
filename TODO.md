# `gobj-ui`: pending work

Only open work is here. What is done leaves this file: its record is
[`CHANGELOG.md`](CHANGELOG.md). The move of the old GUIs to the shell ended
with `3.0.0`, and the Save of the graph that wrote one record per topic was
corrected in `7.23.186`.

## Acknowledged debt (not blocking anything)

- **Focus-trap unit tests use hand-rolled DOM stubs.**  Stubs cover
  every branch of the trap (Tab / Shift+Tab / non-Tab / focus-from-
  outside / release idempotency / missing panel / empty panel / LIFO
  stacking).  One real edge case has appeared (7.26.43): a control that
  is not drawn (`display:none`, the adaptive dialog's back arrow on a
  laptop) took the focus and no dialog could be reached from the
  keyboard.  It is covered with a `getClientRects` stub plus a check in
  Chromium; a stub cannot tell what CSS hides, so a change of the trap's
  "drawn" test is checked in a real browser.  Switch to `jsdom` or
  `happy-dom` if another such case appears (Shadow DOM, `inert`, native
  `<dialog>`, `tabindex` derived from CSS, etc.).

- **The banners of `set_submit_state()` / `set_active_state()` name the
  wrong colours.**  They say green and orange; `lib_graph.css`, which is
  what actually paints, gives them orange (`#fa8c16`, pending changes) and
  violet (`#722ed1`, undo/redo).  The doc page (`api/gobj-ui/dom.md`) was
  corrected at `7.23.12`; the source comments were left alone in that round
  because editing the file would have moved the line anchors the published
  doc links point at, and they are pinned to the tag.  Fix them in the next
  round that changes `lib_graph.js` for a real reason, and repin.

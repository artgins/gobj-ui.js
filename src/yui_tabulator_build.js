/****************************************************************************
 *          yui_tabulator_build.js
 *
 *          A table destroyed before it is built.
 *
 *          `new Tabulator()` only prepares the table: it is built on the
 *          next turn, by a `setTimeout` that calls `_create()`, and
 *          `destroy()` does not cancel it (Tabulator 6.6.0). A view left in
 *          the turn that made it got its table built after its end: the
 *          element was emptied and drawn again, and `tableBuilt` ran in a
 *          view that was gone.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ****************************************************************************/

/************************************************************
 *  Call it before `destroy()`: a table not built yet is not
 *  built. One already built is not touched.
 *
 *  Tabulator has no public way to ask for it: this takes the place
 *  of `_create()`, a name that yui_table.wiring.test.js pins
 *  against the installed Tabulator.
 ************************************************************/
function yui_tabulator_cancel_build(tabulator)
{
    if(tabulator.initialized !== true) {
        tabulator._create = function() {};
    }
}

export {
    yui_tabulator_cancel_build,
};

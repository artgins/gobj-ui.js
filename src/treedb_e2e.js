/***********************************************************************
 *          treedb_e2e.js
 *
 *      An `e2e` column of a treedb topic, for a view with no key: the
 *      client of its end user encrypted the value (e2e.js of gobj-js),
 *      and nobody else reads it. The views of gobj-ui say that there is
 *      a value, with a mask, and never show the stored text.
 *
 *      The raw json of a node does show it: that view is for what the
 *      store holds.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
const E2E_MASK = "\u2022\u2022\u2022\u2022\u2022\u2022";


/***************************************************************
 *  Is it a column flagged `e2e`? Asked to the flag itself, so it
 *  does not depend on the gobj-js that is installed.
 ***************************************************************/
function col_is_e2e(col)
{
    return !!col && Array.isArray(col.flag) && col.flag.indexOf("e2e") >= 0;
}

/***************************************************************
 *  The names of the `e2e` columns of a topic (`desc.cols`)
 ***************************************************************/
function e2e_columns(cols)
{
    return (Array.isArray(cols) ? cols : []).filter(col_is_e2e).map(col => col.id);
}

/***************************************************************
 *  What a view shows of the value: the mask when the column
 *  holds one, "" when it does not.
 ***************************************************************/
function e2e_mask(value)
{
    return (typeof value === "string" && value.length > 0) ? E2E_MASK : "";
}


export {col_is_e2e, e2e_columns, e2e_mask};

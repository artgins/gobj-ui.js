/***********************************************************************
 *          nav_back.js
 *
 *      The way back that a navigation declares, and where it is kept.
 *
 *      A backbar goes UP one level. A navigation that takes the reader
 *      from one page to another place of the same section can say that
 *      the "←" of the page it opens returns to the page it left:
 *
 *          yui_shell_navigate(shell, "/store/settings", {
 *              back: {route: "/store/map/north", text: "North store"}
 *          });
 *
 *      It belongs to the ENTRY of the session history that the
 *      navigation makes, so it is written in the state of that entry:
 *      Back, Forward and a reload find it again, and a route that the
 *      reader enters by another road has none.
 *
 *      Pure: no DOM, no gobj, no i18n key (its importers would hand
 *      their keys to every app).
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/

/*  Its key in the state of an entry, beside the shell's other marks.  */
const STATE_KEY = "__yui_back__";

function is_plain_object(value)
{
    /*  The state is a structured clone: a Map or a Date is an object
     *  too, and a copy of it with Object.assign() holds nothing.  */
    return value !== null && typeof value === "object" &&
        Object.getPrototypeOf(value) === Object.prototype;
}

/************************************************************
 *  Check a declared way back.
 *
 *      route   where the "←" goes
 *      label   its name, an i18n key
 *      text    its name, data (the name of a record): drawn as it is
 *
 *  Neither `label` nor `text`: the "←" is named "back".
 *
 *  -> {back, error}: `back` is a new {route, label, text}, all
 *  strings, or null with the reason in `error`.
 ************************************************************/
export function checked_nav_back(back)
{
    const refuse = (error) => ({back: null, error: error});

    if(!is_plain_object(back)) {
        return refuse("it must be an object {route, label} or {route, text}");
    }
    if(typeof back.route !== "string" || back.route === "") {
        return refuse("it has no 'route'");
    }
    for(const name of ["label", "text"]) {
        const value = back[name];
        if(value !== undefined && value !== null && typeof value !== "string") {
            return refuse(`its '${name}' is not a string`);
        }
    }
    if(back.label && back.text) {
        return refuse("it has a 'label' (an i18n key) and a 'text' (data): only one names it");
    }
    return {
        back: {route: back.route, label: back.label || "", text: back.text || ""},
        error: ""
    };
}

/************************************************************
 *  The way back that the state of an entry holds.
 *  -> {back, error}: `back` null and no error when it holds none.
 ************************************************************/
export function nav_back_of_state(state)
{
    if(!is_plain_object(state) || state[STATE_KEY] === undefined) {
        return {back: null, error: ""};
    }
    return checked_nav_back(state[STATE_KEY]);
}

/************************************************************
 *  A state with a way back in it, the rest of its keys kept. The
 *  state as it is when there is no way back to add. Null when the
 *  state is not a plain object: it is an app's own, and nothing
 *  can be added to it.
 ************************************************************/
export function state_with_nav_back(state, back)
{
    if(!back) {
        return state;
    }
    if(state !== null && state !== undefined && !is_plain_object(state)) {
        return null;
    }
    return Object.assign({}, state, {[STATE_KEY]: back});
}

/************************************************************
 *  Two ways back are the same one (or both none).
 ************************************************************/
export function same_nav_back(a, b)
{
    if(!a || !b) {
        return !a && !b;
    }
    return a.route === b.route && a.label === b.label && a.text === b.text;
}

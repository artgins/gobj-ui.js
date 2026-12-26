/***********************************************************************
 *          nav_back.test.js
 *
 *      The way back a navigation declares: what is accepted, and how it
 *      lives in the state of a history entry, beside the shell's marks.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {test, expect} from "vitest";
import {
    checked_nav_back, nav_back_of_state, state_with_nav_back, same_nav_back,
} from "./nav_back.js";

test("a route with a label, with a text, or alone, is accepted, and only its three fields go on", () => {
    expect(checked_nav_back({route: "/a", label: "home", gobj: {}})).toEqual(
        {back: {route: "/a", label: "home", text: ""}, error: ""});
    expect(checked_nav_back({route: "/a", text: "North"})).toEqual(
        {back: {route: "/a", label: "", text: "North"}, error: ""});
    expect(checked_nav_back({route: "/a"})).toEqual(
        {back: {route: "/a", label: "", text: ""}, error: ""});
});

test.each([
    ["a string", "/a"],
    ["a list", ["/a"]],
    ["a map", new Map([["route", "/a"]])],
    ["no route", {text: "North"}],
    ["an empty route", {route: ""}],
    ["a route that is not a string", {route: 7}],
    ["a label that is not a string", {route: "/a", label: {}}],
    ["a label and a text", {route: "/a", label: "home", text: "North"}],
])("%s is refused, with the reason", (name, back) => {
    const r = checked_nav_back(back);
    expect(r.back).toBe(null);
    expect(r.error).not.toBe("");
});

test("it goes in the state beside the keys that are there, and comes out of it", () => {
    const back = checked_nav_back({route: "/a", text: "North"}).back;
    const state = state_with_nav_back({__yui_below__: 7}, back);
    expect(state.__yui_below__).toBe(7);
    expect(nav_back_of_state(structuredClone(state))).toEqual({back: back, error: ""});
    expect(nav_back_of_state(state_with_nav_back(null, back)).back).toEqual(back);
});

test("a state with none, or an app's own, holds no way back", () => {
    for(const state of [null, undefined, 5, "x", {}, {other: 1}, new Date()]) {
        expect(nav_back_of_state(state)).toEqual({back: null, error: ""});
    }
    /*  Written by somebody else under our key: refused, and said.  */
    expect(nav_back_of_state({__yui_back__: 5}).back).toBe(null);
    expect(nav_back_of_state({__yui_back__: 5}).error).not.toBe("");
});

test("with no way back the state is untouched; a state that is no plain object takes none", () => {
    const state = {a: 1};
    expect(state_with_nav_back(state, null)).toBe(state);
    expect(state_with_nav_back(null, null)).toBe(null);
    expect(state_with_nav_back(new Date(), {route: "/a", label: "", text: ""})).toBe(null);
});

test("two ways back are the same by their fields", () => {
    const a = {route: "/a", label: "", text: "N"};
    expect(same_nav_back(a, Object.assign({}, a))).toBe(true);
    expect(same_nav_back(null, undefined)).toBe(true);
    expect(same_nav_back(a, null)).toBe(false);
    expect(same_nav_back(a, Object.assign({}, a, {text: "S"}))).toBe(false);
});

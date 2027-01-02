/***********************************************************************
 *          shell_dropdown_entry_shown.wiring.test.js
 *
 *      yui_shell_set_dropdown_entry_shown(): an entry of the account
 *      menu that depends on a choice of the reader. The config of the
 *      app is never written: a shell made later from it shows every
 *      entry again.
 *
 *          Copyright (c) 2027, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {test, expect, beforeAll, beforeEach} from "vitest";
import {install_dom_double} from "../test/dom_double.js";

install_dom_double();

const {
    gobj_start_up, gobj_create_yuno, gobj_create, gobj_start, gobj_read_attr,
    register_c_yuno, set_log_callback,
} = await import("@yuneta/gobj-js");
const {
    register_c_yui_shell, yui_shell_set_dropdown_entry_shown, yui_shell_nav_map,
} = await import("./c_yui_shell.js");

const logged = [];
let yuno;
let seq = 0;

const entry = (id) => ({id: id, name: id, action: {type: "event", event: `EV_${id.toUpperCase()}`}});

const CONFIG = {
    shell: {zones: {top: {host: "toolbar"}}, stages: {}},
    toolbar: {zone: "top", items: [
        {id: "help", icon: "yi-circle-question", action: {type: "event", event: "EV_HELP"}},
        {id: "user", type: "avatar", action: {type: "dropdown", items: [
            entry("preferences"),
            {type: "divider"},
            entry("developer"),
            {type: "divider"},
            entry("logout")
        ]}}
    ]}
};
const AS_WRITTEN = JSON.stringify(CONFIG);

beforeAll(async () => {
    const i18next = (await import("i18next")).default;
    await i18next.init({lng: "en", resources: {}});
    gobj_start_up(null, null, null, null, null, null, null);
    register_c_yuno();
    register_c_yui_shell();
    yuno = gobj_create_yuno("entries_yuno", "C_YUNO", {});
    set_log_callback((level, msg) => {
        if(level === "error") {
            logged.push(String(msg));
        }
    });
});

beforeEach(() => {
    logged.length = 0;
});

function new_shell()
{
    const shell = gobj_create(`shell${++seq}`, "C_YUI_SHELL", {config: CONFIG, use_hash: false}, yuno);
    gobj_start(shell);
    logged.length = 0;
    return shell;
}

/*  The rows of the account menu when it opens  */
function rows(shell)
{
    const $user = gobj_read_attr(shell, "$container").querySelector('[data-toolbar-item-id="user"]');
    $user.click();
    const $panel = document.querySelector('[data-toolbar-dropdown-for="user"]');
    const found = [...$panel.children].map(
        ($row) => $row.getAttribute("data-dropdown-item-id") || "-");
    $user.click();
    return found;
}

const in_the_map = (shell) => yui_shell_nav_map(shell).toolbar
    .find((node) => node.id === "user").children.map((node) => node.id);

test("every entry is shown until the app hides one, and it comes back", () => {
    const shell = new_shell();
    const all = ["preferences", "-", "developer", "-", "logout"];
    expect(rows(shell)).toEqual(all);

    expect(yui_shell_set_dropdown_entry_shown(shell, "user", "developer", false)).toBe(0);
    expect(rows(shell)).toEqual(["preferences", "-", "logout"]);
    expect(in_the_map(shell)).toEqual(["preferences", "logout"]);

    expect(yui_shell_set_dropdown_entry_shown(shell, "user", "developer", true)).toBe(0);
    expect(rows(shell)).toEqual(all);
    expect(in_the_map(shell)).toEqual(["preferences", "developer", "logout"]);
    expect(logged).toEqual([]);
});

test("the config of the app stays as it was, and so does another shell", () => {
    yui_shell_set_dropdown_entry_shown(new_shell(), "user", "developer", false);
    expect(JSON.stringify(CONFIG)).toBe(AS_WRITTEN);
    expect(rows(new_shell())).toContain("developer");
});

test("an entry that the config does not have is an error of the app", () => {
    const shell = new_shell();
    for(const [item, wrong] of [["user", "devel"], ["nobody", "developer"], ["help", "developer"]]) {
        expect(yui_shell_set_dropdown_entry_shown(shell, item, wrong, false)).toBe(-1);
    }
    expect(logged).toHaveLength(3);
    expect(rows(shell)).toContain("developer");
});

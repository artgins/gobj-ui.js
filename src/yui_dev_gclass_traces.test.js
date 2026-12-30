/***********************************************************************
 *          yui_dev_gclass_traces.test.js
 *
 *          The Developer window offers the trace levels that the app's
 *          gclasses have of their own (`s_user_trace_level`): a row per
 *          gclass, a chip per level, set through the yuno's
 *          `set-gclass-trace`, so they persist. Up to 7.44.0 it had
 *          chips for the levels of the framework only, and an app drew
 *          its own.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, it, expect, beforeAll} from "vitest";
import {install_dom_double} from "../test/dom_double.js";

let gobj_js;
let $panel;
const saved = [];

const gclass_with = (name, levels) => gobj_js.gclass_create(
    name, [], [["ST_IDLE", []]], {}, 0, [gobj_js.SDATA_END()], {}, 0, 0, levels, 0);

beforeAll(async () => {
    install_dom_double();
    gobj_js = await import("@yuneta/gobj-js");
    const {build_dev_panel} = await import("./yui_dev.js");

    gobj_js.gobj_start_up(null, null, (gobj, keys) => {
        saved.push(JSON.parse(JSON.stringify(gobj_js.gobj_read_attr(gobj, "trace_levels"))));
        return 0;
    }, null, null, null, null);
    gobj_js.register_c_yuno();
    gobj_js.register_c_timer();
    gobj_js.register_c_ievent_cli();
    gclass_with("C_TEST_PLAYER", [
        ["stores", "Trace the calls to the stores"],
        ["stores-time", ""]
    ]);
    gclass_with("C_TEST_PLAIN", 0);
    gobj_js.gobj_create_yuno("dev_yuno", "C_YUNO", {});

    const i18next = (await import("i18next")).default;
    await i18next.init({lng: "en", resources: {en: {translation: {}}}});

    $panel = build_dev_panel().$el;
    document.body.appendChild($panel);
});

const chip = (level) => $panel.querySelector(`[data-gclass="C_TEST_PLAYER"][data-level="${level}"]`);

describe("the trace levels of the app's gclasses", () => {
    it("has a row for each gclass that has levels, and not for the others", () => {
        const rows = [...$panel.querySelectorAll(".YDEV_GCLASS_TRACES")]
            .map(($r) => $r.querySelector(".YDEV_LABEL").textContent);
        expect(rows).toEqual(["C_TEST_PLAYER"]);
    });

    it("names each chip with its gclass and its level, and says what it traces", () => {
        expect(chip("stores").textContent).toBe("stores");
        expect(chip("stores").getAttribute("title")).toBe("Trace the calls to the stores");
        expect(chip("stores").getAttribute("aria-label")).toBe("C_TEST_PLAYER stores");
        expect(chip("stores-time").getAttribute("title")).toBe("stores-time");
    });

    it("turns the level on and off through the yuno, which saves it", () => {
        chip("stores").click();
        expect(gobj_js.gobj_get_gclass_trace_level2("C_TEST_PLAYER")).toEqual(["stores"]);
        expect(chip("stores").classList.contains("is-active")).toBe(true);
        expect(chip("stores-time").classList.contains("is-active")).toBe(false);
        expect(saved.at(-1).C_TEST_PLAYER).toEqual(["stores"]);

        chip("stores").click();
        expect(gobj_js.gobj_get_gclass_trace_level2("C_TEST_PLAYER")).toEqual([]);
        expect(chip("stores").classList.contains("is-active")).toBe(false);
        expect(saved.at(-1).C_TEST_PLAYER).toEqual([]);
    });
});

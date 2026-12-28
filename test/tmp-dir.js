/***********************************************************************
 *          tmp-dir.js
 *
 *      Global setup of vitest: one temporary directory for the whole run.
 *
 *      TMPDIR points to it, so os.tmpdir() gives it to every test, and to
 *      the programs that a test starts. The end of the run deletes it, also
 *      when a test fails or a Ctrl-C stops the run. A test makes its directories with
 *      mkdtempSync(join(tmpdir(), "xx-")) and deletes nothing.
 *
 *      Copyright (c) 2026, ArtGins.
 *      All Rights Reserved.
 ***********************************************************************/
import {mkdtempSync, rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";

export default function setup()
{
    const before = process.env.TMPDIR;
    const dir = mkdtempSync(join(tmpdir(), "gobj-ui-test-"));
    process.env.TMPDIR = dir;

    function remove() {
        rmSync(dir, {recursive: true, force: true});
    }
    process.once("exit", remove);   // a run that is stopped has no teardown

    return function teardown() {
        if(before === undefined) {
            delete process.env.TMPDIR;
        } else {
            process.env.TMPDIR = before;
        }
        remove();
    };
}

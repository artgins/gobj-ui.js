/***********************************************************************
 *          schema_validate.test.js
 *
 *      What must be caught BEFORE the restart, pinned.
 *
 *      Each of these is a way to spend an outage finding out something
 *      the records already said: a link that saves nothing, a topic
 *      that will not open, or — the expensive one — a restart that
 *      succeeds and changes nothing because the version did not move.
 ***********************************************************************/
import { describe, test, expect } from "vitest";
import { build_schema_model } from "./schema_model.js";
import { validate_schema, validate_model, has_errors } from "./schema_validate.js";


/*  A treedb of two topics linked by departments.users -> users.departments,
    which is the shape every test below breaks in one place.  */
function schema(overrides)
{
    let o = overrides || {};
    const records = {
        treedbs: [{id: "db", schema_version: 1}],
        topics: [
            {id: "db.departments", value: "departments", order: 1, pkey: "id",
             topic_version: o.dep_version === undefined ? 1 : o.dep_version,
             treedbs: ["treedbs^db^topics"]},
            {id: "db.users", value: "users", order: 2, pkey: o.users_pkey || "id",
             topic_version: 1, pkey2s: o.users_pkey2s, tkey: o.users_tkey,
             treedbs: ["treedbs^db^topics"]},
        ],
        cols: [
            {id: "db.departments.id", value: "id", order: 1, type: "string",
             flag: ["persistent"], topics: ["topics^db.departments^cols"]},
            {id: "db.departments.users", value: "users", order: 2,
             type: o.hook_type === undefined ? "dict" : o.hook_type,
             flag: ["hook"], hook: o.hook === undefined ? {users: "departments"} : o.hook,
             topics: ["topics^db.departments^cols"]},
            {id: "db.users.id", value: "id", order: 1, type: "string",
             flag: ["persistent"], topics: ["topics^db.users^cols"]},
            {id: "db.users.departments", value: "departments", order: 2,
             type: o.fkey_type === undefined ? "array" : o.fkey_type,
             flag: o.fkey_flag === undefined ? ["fkey"] : o.fkey_flag,
             topics: ["topics^db.users^cols"]},
        ],
    };
    if(o.extra_col) {
        records.cols.push(o.extra_col);
    }
    return build_schema_model(records).treedbs[0];
}

function codes(findings)
{
    return findings.map(f => f.code);
}


describe("a schema with nothing wrong", () => {
    test("says nothing", () => {
        expect(validate_schema(schema())).toEqual([]);
    });

    test("no treedb at all is not a crash", () => {
        expect(validate_schema(null)).toEqual([]);
        expect(validate_schema(undefined, {})).toEqual([]);
    });
});

describe("the topic will not open", () => {
    test("a pkey naming no column", () => {
        const f = validate_schema(schema({users_pkey: "user_id"}));
        expect(codes(f)).toContain("pkey names no column");
        expect(f[0].detail).toBe("user_id");
        expect(has_errors(f)).toBe(true);
    });

    test("a pkey2 naming no column", () => {
        expect(codes(validate_schema(schema({users_pkey2s: ["name"]}))))
            .toContain("pkey2 names no column");
    });

    test("a pkey2 declared as a bare string is read the same way", () => {
        expect(codes(validate_schema(schema({users_pkey2s: "name"}))))
            .toContain("pkey2 names no column");
    });

    test("a topic with no column", () => {
        const model = build_schema_model({
            treedbs: [{id: "db"}],
            topics:  [{id: "db.empty", value: "empty", treedbs: ["treedbs^db^topics"]}],
            cols:    [],
        });
        expect(codes(validate_schema(model.treedbs[0]))).toContain("topic has no column");
    });
});

describe("the main topic mark", () => {
    /*  departments hooked to itself: the one topic the mark can go on  */
    const self_hook = {
        id: "db.departments.departments", value: "departments", order: 3,
        type: "dict", flag: ["hook"], hook: {departments: "departments"},
        topics: ["topics^db.departments^cols"]
    };

    test("on a topic hooked to itself, says nothing", () => {
        const t = schema({extra_col: self_hook});
        t.topics[0].main_topic = true;
        const c = codes(validate_schema(t));
        expect(c).not.toContain("main topic not hooked to itself");
        expect(c).not.toContain("more than one main topic");
    });

    test("on a topic that is not hooked to itself", () => {
        const t = schema();
        t.topics[1].main_topic = true;
        const f = validate_schema(t);
        expect(codes(f)).toContain("main topic not hooked to itself");
        expect(has_errors(f)).toBe(true);
    });

    test("on two topics", () => {
        const t = schema({extra_col: self_hook});
        t.topics[0].main_topic = true;
        t.topics[1].main_topic = true;
        const f = validate_schema(t);
        expect(codes(f)).toContain("more than one main topic");
        expect(f.find((x) => x.code === "more than one main topic").detail)
            .toBe("departments, users");
    });

    test("the model reads the mark from the record", () => {
        const model = build_schema_model({
            treedbs: [{id: "db"}],
            topics:  [{id: "db.a", value: "a", main_topic: true, treedbs: ["treedbs^db^topics"]}],
            cols:    [],
        });
        expect(model.treedbs[0].topics[0].main_topic).toBe(true);
    });
});

describe("the history mark", () => {
    test("on a topic with no secondary keys, says nothing", () => {
        const t = schema();
        t.topics[1].history = true;
        expect(codes(validate_schema(t))).not.toContain("history with secondary keys");
    });

    test("on a topic with secondary keys", () => {
        const t = schema();
        t.topics[1].history = true;
        t.topics[1].pkey2s = "version";
        const f = validate_schema(t);
        expect(f.find((x) => x.code === "history with secondary keys").topic).toBe("users");
        expect(has_errors(f)).toBe(true);
    });

    test("the model reads the mark from the record", () => {
        const model = build_schema_model({
            treedbs: [{id: "db"}],
            topics:  [{id: "db.a", value: "a", history: true, treedbs: ["treedbs^db^topics"]}],
            cols:    [],
        });
        expect(model.treedbs[0].topics[0].history).toBe(true);
    });
});

describe("the link does nothing, and the write succeeded", () => {
    test("a hook with no mapping", () => {
        expect(codes(validate_schema(schema({hook: null})))).toContain("hook has no mapping");
        expect(codes(validate_schema(schema({hook: {}})))).toContain("hook has no mapping");
    });

    test("a hook naming a topic that is not in this treedb", () => {
        expect(codes(validate_schema(schema({hook: {clients: "departments"}}))))
            .toContain("hook names no topic");
    });

    test("a hook naming a column the child does not have", () => {
        const f = validate_schema(schema({hook: {users: "department_id"}}));
        expect(codes(f)).toContain("hook names no fkey column");
        expect(f[0].detail).toBe("users.department_id");
    });

    test("a hook whose target column is NOT flagged fkey", () => {
        expect(codes(validate_schema(schema({fkey_flag: ["persistent"]}))))
            .toContain("hook target is not a fkey");
    });

    test("a hook typed as a scalar cannot hold children", () => {
        expect(codes(validate_schema(schema({hook_type: "string"}))))
            .toContain("hook must be a collection");
    });

    test("a fkey typed as an integer", () => {
        expect(codes(validate_schema(schema({fkey_type: "integer"}))))
            .toContain("fkey has a bad type");
    });

    test("a fkey no hook names is a WARNING — the parent side went away", () => {
        const f = validate_schema(schema({hook: {users: "departments"},
            extra_col: {id: "db.users.boss", value: "boss", order: 3, type: "string",
                        flag: ["fkey"], topics: ["topics^db.users^cols"]}}));
        const orphan = f.filter(x => x.code === "fkey with no hook");
        expect(orphan.length).toBe(1);
        expect(orphan[0].col).toBe("boss");
        expect(orphan[0].severity).toBe("warning");
    });
});

describe("the column itself", () => {
    test("no type", () => {
        expect(codes(validate_schema(schema({
            extra_col: {id: "db.users.x", value: "x", order: 9,
                        topics: ["topics^db.users^cols"]}
        })))).toContain("column has no type");
    });

    test("a type the treedb's own validator does not know", () => {
        expect(codes(validate_schema(schema({
            extra_col: {id: "db.users.x", value: "x", order: 9, type: "text",
                        topics: ["topics^db.users^cols"]}
        })))).toContain("unknown column type");
    });

    test("flagged enum with no enum list", () => {
        expect(codes(validate_schema(schema({
            extra_col: {id: "db.users.x", value: "x", order: 9, type: "string",
                        flag: ["enum"], topics: ["topics^db.users^cols"]}
        })))).toContain("enum column has no enum");
    });

    test("an enum stored as JSON TEXT counts as an enum", () => {
        expect(codes(validate_schema(schema({
            extra_col: {id: "db.users.x", value: "x", order: 9, type: "string",
                        flag: ["enum"], enum: '["a","b"]',
                        topics: ["topics^db.users^cols"]}
        })))).not.toContain("enum column has no enum");
    });

    test("an e2e column that the treedb refuses, and why", () => {
        const CODE = "an e2e column is a plain string with no default, and no key";
        const why = (record, users_pkey2s, users_tkey) => {
            const f = validate_schema(schema({
                users_pkey2s: users_pkey2s,
                users_tkey: users_tkey,
                extra_col: Object.assign({id: "db.users.x", value: "x", order: 9, type: "string",
                    flag: ["persistent", "writable", "e2e"], topics: ["topics^db.users^cols"]}, record)
            }));
            return f.filter(x => x.code === CODE).map(x => `${x.severity} ${x.topic}.${x.col}: ${x.detail}`);
        };
        expect(why({})).toEqual([]);
        /*  The store answers a default that was never set with {}  */
        expect(why({default: {}})).toEqual([]);
        expect(why({default: ""})).toEqual([]);
        expect(why({default: "in clear"})).toEqual(["error users.x: default"]);
        expect(why({type: "integer"})).toEqual(["error users.x: integer"]);
        expect(why({flag: ["e2e", "time"]})).toEqual(["error users.x: time"]);
        expect(why({flag: ["e2e", "file"]})).toEqual(["error users.x: file"]);
        expect(why({}, ["x"])).toEqual(["error users.x: pkey2s"]);
        expect(why({}, "x")).toEqual(["error users.x: pkey2s"]);
        /*  The time of the record: the engine would read the ciphertext  */
        expect(why({}, undefined, "x")).toEqual(["error users.x: tkey"]);
        expect(why({}, undefined, "tm")).toEqual([]);
        expect(why({id: "db.users.id", value: "id"})).toEqual(["error users.id: id"]);
    });

    test("a hook stored as JSON TEXT is still a hook mapping", () => {
        expect(validate_schema(schema({hook: '{"users":"departments"}'}))).toEqual([]);
    });

    test("a flag stored as a bare string is still a flag", () => {
        expect(codes(validate_schema(schema({fkey_flag: "fkey"}))))
            .not.toContain("hook target is not a fkey");
    });
});

describe("a version is not the validator's", () => {
    test("a written topic whose topic_version did not move is NOT reported", () => {
        /*  An edit is a draft; save-schema raises the version.  */
        const f = validate_schema(schema(), {
            written_topics: ["db.departments"],
            baseline: {"db.departments": 1}
        });
        expect(f.filter(x => x.code === "topic version not bumped")).toEqual([]);
    });
});

describe("errors come first, and orphans are the model's business", () => {
    test("an error outranks a warning in the list", () => {
        const f = validate_schema(schema({users_pkey: "nope",
            extra_col: {id: "db.users.boss", value: "boss", order: 3, type: "string",
                        flag: ["fkey"], topics: ["topics^db.users^cols"]}}));
        expect(f[0].severity).toBe("error");
        expect(f[f.length - 1].severity).toBe("warning");
    });

    test("validate_model reports what belongs to nothing", () => {
        const model = build_schema_model({
            treedbs: [{id: "db"}],
            topics:  [{id: "gone.users", value: "users", treedbs: ["treedbs^gone^topics"]}],
            cols:    [{id: "db.gone.x", value: "x", topics: ["topics^db.gone^cols"]}],
        });
        const c = codes(validate_model(model));
        expect(c).toContain("topic belongs to no treedb");
        expect(c).toContain("column belongs to no topic");
    });

    test("has_errors ignores warnings", () => {
        expect(has_errors([{severity: "warning"}])).toBe(false);
        expect(has_errors([{severity: "warning"}, {severity: "error"}])).toBe(true);
        expect(has_errors(null)).toBe(false);
    });
});

describe("only one hook may name a fkey column", () => {
    test("two hooks on the same fkey is what the treedb refuses to open", () => {
        const model = build_schema_model({
            treedbs: [{id: "db"}],
            topics: [
                {id: "db.a", value: "a", order: 1, treedbs: ["treedbs^db^topics"]},
                {id: "db.b", value: "b", order: 2, treedbs: ["treedbs^db^topics"]},
                {id: "db.c", value: "c", order: 3, treedbs: ["treedbs^db^topics"]},
            ],
            cols: [
                {id: "db.a.id", value: "id", order: 1, type: "string", topics: ["topics^db.a^cols"]},
                {id: "db.a.cs", value: "cs", order: 2, type: "dict", flag: ["hook"],
                 hook: {c: "parent"}, topics: ["topics^db.a^cols"]},
                {id: "db.b.id", value: "id", order: 1, type: "string", topics: ["topics^db.b^cols"]},
                {id: "db.b.cs", value: "cs", order: 2, type: "dict", flag: ["hook"],
                 hook: {c: "parent"}, topics: ["topics^db.b^cols"]},
                {id: "db.c.id", value: "id", order: 1, type: "string", topics: ["topics^db.c^cols"]},
                {id: "db.c.parent", value: "parent", order: 2, type: "array", flag: ["fkey"],
                 topics: ["topics^db.c^cols"]},
            ],
        });
        const f = validate_schema(model.treedbs[0]);
        const dup = f.filter(x => x.code === "fkey named by two hooks");
        expect(dup.length).toBe(1);
        expect(dup[0].col).toBe("parent");
        expect(dup[0].severity).toBe("error");
    });
});


describe("the two name rules", () => {
    test("a column with the delimiter is an error; a '/' in a column is fine", () => {
        let bad = validate_schema(schema({extra_col:
            {id: "db.users.x`y", value: "x`y", order: 3, type: "string",
             flag: ["persistent"], topics: ["topics^db.users^cols"]}}));
        expect(codes(bad)).toContain("column name breaks the name rule");
        let fine = validate_schema(schema({extra_col:
            {id: "db.users.kids/all", value: "kids/all", order: 3, type: "string",
             flag: ["persistent"], topics: ["topics^db.users^cols"]}}));
        expect(codes(fine)).not.toContain("column name breaks the name rule");
    });

    test("a topic named with '/' or '..' is an error; a leading '.' is not", () => {
        for(let [name, wanted] of [["a/b", true], ["..", true], [".hidden", false]]) {
            let treedb = build_schema_model({
                treedbs: [{id: "db", schema_version: 1}],
                topics: [{id: `db.${name}`, value: name, order: 1, pkey: "id",
                          topic_version: 1, treedbs: ["treedbs^db^topics"]}],
                cols: [{id: `db.${name}.id`, value: "id", order: 1, type: "string",
                        flag: ["persistent"], topics: [`topics^db.${name}^cols`]}],
            }).treedbs[0];
            expect(codes(validate_schema(treedb)).includes("topic name breaks the name rule"))
                .toBe(wanted);
        }
    });

    test("a hook mapping to an fkey column with the delimiter is an error", () => {
        let found = validate_schema(schema({hook: {users: "dep`artments"}}));
        expect(codes(found)).toContain("column name breaks the name rule");
    });
});

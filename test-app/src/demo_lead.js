/***********************************************************************
 *          demo_lead.js
 *
 *      The explanatory paragraph every chapter carries, and what it
 *      becomes on a phone.
 *
 *      These leads are three or four lines of prose.  On a desktop they
 *      cost nothing; on a 360px screen they push the thing the chapter
 *      is actually demonstrating below the fold — the reader scrolls
 *      past an explanation to reach what it explains.
 *
 *      So: shown inline from tablet up, and behind the (i) of
 *      gobj-ui (yui_help_spec) on mobile: the browser's own popover,
 *      with nothing for the chapters or C_DEMO to handle.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/

import {yui_help_spec} from "@yuneta/gobj-ui/src/yui_help.js";


/*  One popover per lead built: its id is unique in the page  */
let leads_built = 0;

/************************************************************
 *  createElement2 descriptors for a chapter's lead.
 *
 *  `lead` is an i18n key, or an array of them for a paragraph
 *  built from several translatable halves.  Returns an ARRAY of
 *  descriptors — spread it where the paragraph used to be.
 ************************************************************/
export function lead_block(lead, extra_class)
{
    let keys = Array.isArray(lead) ? lead.filter(Boolean) : (lead ? [lead] : []);

    if(!keys.length) {
        return [];
    }

    let paragraph = ["p", {
        class: `DEMO_LEAD content is-hidden-mobile ${extra_class || ""}`.trim()
    }, keys.map((k, i) => ["span", {
        class: i ? "ml-1" : "",
        i18n: k
    }, k])];

    let help = ["div", {class: "is-hidden-tablet"}, [
        yui_help_spec("DEMO_LEAD_INFO", `demo-lead-${++leads_built}`,
            /* i18n: data */ keys, "what is this chapter about")
    ]];

    return [paragraph, help];
}

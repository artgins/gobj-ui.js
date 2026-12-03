/***********************************************************************
 *          sent_by_transport.js
 *
 *      Who may tell a treedb view what the backend holds? Its transport
 *      only: the `gobj_remote_yuno` that the host mounted it with.
 *
 *      A view that talks to a backend is a NAMED SERVICE, and its answer
 *      and the node events of the treedb are PUBLIC events: that is how
 *      C_IEVENT_CLI delivers an answer to it (gobj_find_service() of the
 *      name that the request carried). So a frame that a peer addresses
 *      to that name reaches the view too, by whatever transport the peer
 *      talks on. A control center hands a browser the answer of a node
 *      addressed to the name that the NODE wrote in it, and a browser
 *      with two backends hears each one on its own transport. Up to
 *      7.32.17 the views took the frame from any of them: a node painted
 *      its schema or its records in the view of another node, and an
 *      operator who wrote over them wrote into that other node.
 *
 *      What the transport delivers comes with the transport as `src`: a
 *      C_IEVENT_CLI sends what it reads with itself as the source, and a
 *      routing adapter (gui_agent's C_AGENT_TREEDB_LINK) sends and
 *      publishes as itself. Anything else is dropped, with a WARNING:
 *      one a minute per view, with the count of the drops since the last
 *      one, so a peer that sends many fills no log.
 *
 *      No i18n key and no CSS: three views of every app import it.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {
    log_warning,
    gobj_short_name,
    gobj_read_pointer_attr,
    is_gobj,
} from "@yuneta/gobj-js";


/***************************************************************
 *              Constants
 ***************************************************************/
const DROPS_WINDOW_MS = 60 * 1000;


/***************************************************************
 *              Data
 ***************************************************************/
/*  Per view: the drops since the last warning, and when it was.  */
const drops = new WeakMap();


/************************************************************
 *  True when `src` is the transport of the view `gobj`, so the
 *  event it brings (an answer, a node event) is the backend's.
 *  False, with a WARNING once a minute, for any other source.
 ************************************************************/
function sent_by_transport(gobj, event, src)
{
    let transport = gobj_read_pointer_attr(gobj, "gobj_remote_yuno");
    if(transport && src === transport) {
        return true;
    }

    let d = drops.get(gobj);
    if(!d) {
        d = {n: 0, at: -Infinity};
        drops.set(gobj, d);
    }
    d.n++;
    let now = performance.now();
    if(now - d.at < DROPS_WINDOW_MS) {
        return false;
    }
    let sender = is_gobj(src)? gobj_short_name(src) : "no gobj";
    log_warning(`${gobj_short_name(gobj)}: ${event} from '${sender}', which is not ` +
        `the transport of this view: dropped (${d.n} since the last warning)`);
    d.at = now;
    d.n = 0;
    return false;
}

export {sent_by_transport};

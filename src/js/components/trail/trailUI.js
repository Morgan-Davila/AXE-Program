//AI made
// Traînées de « AXE » qui suivent la souris (Text Cursor, mode stamp) dans le header et le footer :
// un mot déposé tous les `spacing` pixels, qui s'efface ensuite.

import { createDebug } from "../../debug.js";
import { safeQuery } from "../../utils/dom.js";
import { TextCursor } from "../../utils/textCursor.js";

const LOCAL_DEBUG = false;
const debug = createDebug(LOCAL_DEBUG);

debug("Chargement trailUI.js");


// réglages communs : petits mots discrets
const TRAIL_OPTIONS = {
    mode: "stamp",
    spacing: 60,
    maxPoints: 7,
    fontSize: 16,
    fontWeight: 400,              // regular
    fontFamily: '"Clash Grotesk"'
};


function setupTrail (selector, color) {
    const container = safeQuery(selector);
    if (!container) return;

    new TextCursor(container, { ...TRAIL_OPTIONS, text: window.AXE.NAME, color });
}


export function setupTextTrails () {
    // ni le header ni le footer n'ont de fond : on voit celui de la page, qui suit le thème.
    // une variable CSS comme couleur : elle se met à jour toute seule au changement de thème
    setupTrail(".header", "var(--ink-faint)");
    setupTrail(".footer", "var(--ink-faint)");
}
//end AI made

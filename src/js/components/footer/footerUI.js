//AI made
// « AXE » du footer en Tech Text : au survol, la lettre passe en pointillés.
// Seul cet effet est gardé : pas de cadre, d'étiquettes, de lignes, d'intro, ni de glisser-déposer.

import { createDebug } from "../../debug.js";
import { safeQuery } from "../../utils/dom.js";
import { TechText } from "../../utils/techText.js";

const LOCAL_DEBUG = false;
const debug = createDebug(LOCAL_DEBUG);

debug("Chargement footerUI.js");


// marge autour du texte : juste la place du contour en pointillés (épaisseur 1.5px, des deux côtés)
const OUTLINE_ROOM = 4;


// à appeler après updateFooter() (qui crée le <span> « AXE »)
export function setupFooterLogo () {
    const name = safeQuery(".footer__version__name");
    if (!name) return;

    new TechText(name, {
        text: window.AXE.NAME,
        fontFamily: '"Clash Grotesk"',
        fontStyle: "italic",
        fontWeight: 600,
        fontSize: 64,
        letterSpacing: 0,
        align: "left",
        autoSize: OUTLINE_ROOM,
        color: "currentColor",      // --ink, la couleur du footer (suit le thème)

        // ce qui compte : la lettre survolée passe en pointillés
        reveal: "letter",

        // tout le reste coupé (sweep tournerait en boucle quand la souris n'est pas là)
        selection: false,
        sweep: false,
        labels: false,
        specks: 0,
        guides: false,
        intro: "none",
        draggable: false,
        clickKick: false
    });
}
//end AI made

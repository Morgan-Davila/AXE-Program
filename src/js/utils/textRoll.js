// Text roll : au survol, le texte glisse vers le haut et laisse place à un autre
// (inspiré du StaggeredMenu de React Bits). Purement décoratif.
// Le JS ne fait que construire la structure : l'animation est une transition CSS
// (src/scss/components/_textRoll.scss).

import { createDebug } from "../debug.js";
import { safeQueryAll } from "./dom.js";

const LOCAL_DEBUG = false;
const debug = createDebug(LOCAL_DEBUG);

debug("Chargement textRoll.js");


function createLine (text) {
    const line = document.createElement("span");
    line.classList.add("text-roll__line");
    line.textContent = text;
    return line;
}


function initTextRoll (element, rollText) {
    const text = element.textContent.trim();

    // le lecteur d'écran lit le vrai texte, pas les deux lignes
    if (!element.getAttribute("aria-label")) element.setAttribute("aria-label", text);

    // structure : <span wrap> (fenêtre d'une ligne) > <span inner> (texte actuel, puis texte du survol)
    // les deux lignes sont là dès le départ : la largeur est déjà celle du plus long, la pastille ne bouge pas
    const wrap = document.createElement("span");
    wrap.classList.add("text-roll__wrap");
    wrap.setAttribute("aria-hidden", "true");

    const inner = document.createElement("span");
    inner.classList.add("text-roll__inner");
    inner.appendChild(createLine(text));
    inner.appendChild(createLine(rollText));

    wrap.appendChild(inner);
    element.replaceChildren(wrap);
    element.classList.add("text-roll");
}


// branche le text roll sur les éléments du sélecteur ; au survol, leur texte devient rollText
export function setupTextRoll (selector, rollText) {
    for (let element of safeQueryAll(selector)) {
        // la page actuelle est déjà ouverte : « Ouvrir » n'aurait pas de sens
        if (element.getAttribute("aria-current") === "page") continue;

        initTextRoll(element, rollText);
    }
}

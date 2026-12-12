import { createDebug, getAppName } from "../debug.js";

const LOCAL_DEBUG = false;
const debug = createDebug(LOCAL_DEBUG);

debug("Chargement date.js");

import {
    safeId
} from "./dom.js"


export function updateFooter() {
    // nom et version de l'app, tirés de window.AXE (debug.js) : « AXE » en gros, « App 2 » plus petit
    const versionText = safeId("footerVersion");
    if (versionText) {
        const name = document.createElement("span");
        name.classList.add("footer__version__name");
        name.textContent = window.AXE.NAME;

        const product = document.createElement("span");
        product.classList.add("footer__version__product");
        product.textContent = `${window.AXE.PRODUCT} ${window.AXE.ITERATION}`;

        versionText.replaceChildren(name, product);
        // le lecteur d'écran lit le nom d'un seul tenant
        versionText.setAttribute("aria-label", getAppName());
    }

    const yearSpan = safeId("year");
    if (!yearSpan) return;

    //AI made : « Décembre 2026 » (toLocaleDateString donne le mois en minuscule, on met la majuscule)
    const monthYear = new Date().toLocaleDateString('fr-FR', {
        month: 'long',
        year: 'numeric'
    });
    yearSpan.textContent = monthYear.charAt(0).toUpperCase() + monthYear.slice(1);
    //end AI made
}

//AI made
export function isSameDay(timestamp1, timestamp2) {
  const date1 = new Date(timestamp1);
  const date2 = new Date(timestamp2);

  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
}
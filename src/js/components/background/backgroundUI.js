//AI made
// Fond en rayons lumineux (Side Rays), sur toutes les pages (dans .fx), seulement en thème sombre :
// des rayons de lumière ne se voient pas sur un fond clair (le thème clair garde un fond uni).

import { createDebug } from "../../debug.js";
import { safeId } from "./../../utils/dom.js";
import { SideRays } from "./../../utils/sideRays.js";

const LOCAL_DEBUG = false;
const debug = createDebug(LOCAL_DEBUG);

debug("Chargement backgroundUI.js");

const raysContainer = safeId("backgroundRays");
let rays = null;

// rayons fixes : une apparition au chargement (~1,6 s), puis plus aucun dessin
// (sauf au redimensionnement ou au changement de thème). speed à 0 : pas de boucle
const CALM_RAYS = {
    origin: "top-right",
    speed: 0,
    intro: true,
    seed: 42,           // toujours la même forme de rayons, d'un chargement à l'autre
    intensity: 1.4,
    spread: 2,
    density: 5,
    blend: 0.3,         // part du vert (rayColor2) face à l'ocre (rayColor1) : 0.6 par défaut, plus bas = plus d'ocre
    glow: 2.5,          // halo au point de départ des rayons (le « core »), 1 par défaut
    dust: 0,
    followMouse: false
};


function isDarkTheme () {
    return document.documentElement.dataset.theme === "dark";
}


// couleurs du thème sombre. Le shader ne lit pas les variables CSS :
// on les lui donne nous-mêmes, comme pour Chart.js (cf. getChartColors)
function getRayColors () {
    const rootStyles = getComputedStyle(document.documentElement);
    const read = (name) => rootStyles.getPropertyValue(name).trim();

    return {
        rayColor1: read("--accent-secondary"),   // ocre
        rayColor2: read("--accent"),             // vert forêt
        opacity: 0.8
    };
}


// crée ou retire les rayons selon le thème courant
function syncRays () {
    if (!raysContainer) return;

    if (isDarkTheme() && !rays) {
        // l'apparition se rejoue aussi quand on passe en sombre
        rays = new SideRays(raysContainer, { ...CALM_RAYS, ...getRayColors() });
    } else if (!isDarkTheme() && rays) {
        // destroy() arrête tout et retire le canvas : rien ne tourne en thème clair
        rays.destroy();
        rays = null;
    }
}


export function setupBackgroundRays () {
    syncRays();
}


// à appeler après un changement de thème
export function updateBackgroundRaysTheme () {
    syncRays();
}
//end AI made

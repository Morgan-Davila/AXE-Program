// Fond en rayons lumineux (Side Rays), uniquement sur le dashboard :
// les autres pages gardent la tache floue (.blob).

import { createDebug } from "../../debug.js";
import { safeId } from "./../../utils/dom.js";
import { SideRays } from "./../../utils/sideRays.js";

const LOCAL_DEBUG = false;
const debug = createDebug(LOCAL_DEBUG);

debug("Chargement backgroundUI.js");

// conteneur des rayons : n'existe que dans index.html
const raysContainer = safeId("dashboardRays");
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
    glow: 0.8,
    dust: 0,
    followMouse: false
};


// couleurs du thème courant. Le shader ne lit pas les variables CSS :
// on les lui donne nous-mêmes, comme pour Chart.js (cf. getChartColors)
function getThemeRayOptions () {
    const isDark = document.documentElement.dataset.theme === "dark";
    const rootStyles = getComputedStyle(document.documentElement);
    const read = (name) => rootStyles.getPropertyValue(name).trim();

    return {
        rayColor1: read("--accent-secondary"),   // ocre
        rayColor2: read("--accent"),             // vert forêt
        // en clair, les rayons sont dessinés comme de l'encre (plus foncés que le fond) au lieu de lumière
        lightMode: !isDark,
        opacity: isDark ? 0.8 : 0.55
    };
}


export function setupBackgroundRays () {
    if (!raysContainer) return;

    rays = new SideRays(raysContainer, { ...CALM_RAYS, ...getThemeRayOptions() });
}


// à appeler après un changement de thème
export function updateBackgroundRaysTheme () {
    rays?.setOptions(getThemeRayOptions());
}

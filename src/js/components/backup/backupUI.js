import { createDebug } from "../../debug.js";
import { safeId } from "../../utils/dom.js";

const LOCAL_DEBUG = false;
const debug = createDebug(LOCAL_DEBUG);

debug("Chargement backupUI.js");


export const backupButton = safeId("backupButton");


// fait télécharger un fichier texte par le navigateur, sans serveur :
// 1. un Blob = un fichier en mémoire, créé à partir du texte
// 2. URL.createObjectURL lui donne une adresse temporaire (blob:…)
// 3. un lien <a download> vers cette adresse, cliqué par le code, lance le téléchargement
export function downloadTextFile (text, fileName) {
    const blob = new Blob([text], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;   // le nom du fichier téléchargé
    document.body.appendChild(link);
    link.click();

    // nettoyage : le lien ne sert plus, et l'adresse temporaire garderait le Blob en mémoire
    link.remove();
    URL.revokeObjectURL(url);
}

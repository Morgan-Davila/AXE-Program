import { createDebug } from "../../debug.js";

const LOCAL_DEBUG = false;
const debug = createDebug(LOCAL_DEBUG);

debug("Chargement backup.js");


// nom du fichier de sauvegarde, avec la date du jour : axe-sauvegarde-2026-12-12.json
export function getBackupFileName () {
    const today = new Date().toISOString().slice(0, 10);   // "2026-12-12T15:30:00.000Z" -> "2026-12-12"
    return `axe-sauvegarde-${today}.json`;
}


// transforme les données en texte JSON indenté (lisible si on ouvre le fichier)
export function backupToText (backupData) {
    return JSON.stringify(backupData, null, 2);
}

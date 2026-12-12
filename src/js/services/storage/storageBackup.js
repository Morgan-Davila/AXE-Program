import { createDebug, getAppName } from "../../debug.js";

const LOCAL_DEBUG = false;
const debug = createDebug(LOCAL_DEBUG);

debug("Chargement storageBackup.js");


// toutes les clés du localStorage utilisées par AXE (cf. les autres fichiers storage…)
// à compléter quand une nouvelle fonctionnalité ajoute une clé
const BACKUP_KEYS = [
    "habitArray",
    "deletedHabitsArray",
    "flashcardsArray",
    "deletedFlashcardsArray",
    "foldersArray",
    "deletedFoldersArray",
    "axeTheme"
];


// rassemble toutes les données dans un seul objet.
// Les valeurs sont gardées telles quelles (du texte) : pour restaurer, il suffira de les remettre
// avec localStorage.setItem, sans rien reconvertir. Une clé absente vaut null.
export function getBackupData () {
    const data = {};

    for (let key of BACKUP_KEYS) {
        data[key] = localStorage.getItem(key);
    }

    return {
        app: getAppName(),
        date: new Date().toISOString(),
        data: data
    };
}

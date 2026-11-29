//AI made
import { createDebug } from "../../debug.js";

const LOCAL_DEBUG = false;
const debug = createDebug(LOCAL_DEBUG);

debug("Chargement migrateIds.js");

/*
Migration des anciens identifiants Date.now() (nombres) vers des UUID (texte).

À appeler AVANT de charger le tableau correspondant. La migration est idempotente :
un élément déjà migré a un id en texte et n'est plus touché, donc la relancer ne change rien.
Avant la toute première migration d'une clé, son contenu d'origine est recopié dans
"<clé>_backupBeforeUUID" pour pouvoir revenir en arrière si besoin.
*/
export function migrateNumericIds(storageKey) {
    let items;

    try {
        items = JSON.parse(localStorage.getItem(storageKey));
    } catch (error) {
        debug(`Migration impossible, données illisibles : ${storageKey}`, error);
        return;
    }

    if (!Array.isArray(items)) return;
    if (!items.some(item => typeof item?.id === "number")) return;

    const backupKey = `${storageKey}_backupBeforeUUID`;
    if (localStorage.getItem(backupKey) === null) {
        localStorage.setItem(backupKey, localStorage.getItem(storageKey));
    }

    let migrated = 0;

    for (const item of items) {
        if (typeof item?.id !== "number") continue;

        // l'ancien id était la date de création : on la garde si elle manquait
        if (item.createdAt == null) item.createdAt = item.id;

        item.id = crypto.randomUUID();
        migrated++;
    }

    localStorage.setItem(storageKey, JSON.stringify(items));
    debug(`${migrated} id(s) migré(s) vers des UUID : ${storageKey}`);
}
//end AI made

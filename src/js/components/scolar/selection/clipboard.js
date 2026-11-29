import { createDebug } from "../../../debug.js";

const LOCAL_DEBUG = true;
const debug = createDebug(LOCAL_DEBUG);

debug("Chargement clipboard.js");

// presse-papier de l'explorateur : partagé par tous les modules qui l'importent
// (objet en const : les autres fichiers peuvent modifier ses propriétés, pas le réassigner)
export const clipboard = {
    mode: null,        // "cut" (plus tard "copy"), null = presse-papier vide
    folders: [],       // ids des dossiers
    flashcards: []     // ids des flashcards
};

export function setClipboard (mode, folders, flashcards) {
    clipboard.mode = mode;
    clipboard.folders = folders;
    clipboard.flashcards = flashcards;

    debug(clipboard);
}

export function clearClipboard () {
    clipboard.mode = null;
    clipboard.folders = [];
    clipboard.flashcards = [];
}

export function isClipboardEmpty () {
    return clipboard.mode === null;
}

export function getAllIds () {
    const ids = [];

    for (const id of clipboard.folders) {
        ids.push(id);
    }
    for (const id of clipboard.flashcards) {
        ids.push(id);
    }
    return ids;
}

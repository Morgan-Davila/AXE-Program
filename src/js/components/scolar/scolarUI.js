import { createDebug } from "../../debug.js";

const LOCAL_DEBUG = true;
const debug = createDebug(LOCAL_DEBUG);

debug("Chargement scolarUI.js");

import {
    safeQuery,
    exists
} from "../../utils/dom.js";

import {
    getFolderFlashcards,
    getSubFolders
} from "../../services/storage/storageFolders.js";

import {
    renderFlashcard
} from "./flashcards/flashcardsUI.js";

import {
    renderFolder
} from "./folders/foldersUI.js";

import {
    actualizeFolderBreadcrumb
} from "./navigation/navigationUI.js";

import {
    resetLastSelectedElement,
    updateDeleteButton
} from "./selection/selectionUI.js";

export const flashcardBox = safeQuery(".flashcardBox");

export function clearFlashcardsBox () {
    if (!exists(flashcardBox)) return;

    flashcardBox.innerHTML = "";
}

export function displayFolder (folderId) {
    //debug("displayFolder utilisée");
    //debug("avant translate " + folderId);
    if(folderId === undefined) {
        folderId = null 
    };

    //debug("apres translate " + folderId);

    const foldersFlashcards = getFolderFlashcards(folderId); //folders's flashcards
    const foldersFolders = getSubFolders(folderId); //folders's folders

    clearFlashcardsBox();

    flashcardBox.append(...renderFolder(foldersFolders));
    flashcardBox.append(...renderFlashcard(foldersFlashcards));
    flashcardBox.dataset.actualFolderId = folderId;

    
    actualizeFolderBreadcrumb();
    resetLastSelectedElement();
    // la grille vient d'être re-rendue, plus rien n'est sélectionné
    updateDeleteButton();
}



export function getActualFolderId () {
    if (!flashcardBox) return;

    let folderId = flashcardBox.dataset.actualFolderId;

    if (folderId === "null") {
        folderId = null;
    }

    return folderId ?? null;
}

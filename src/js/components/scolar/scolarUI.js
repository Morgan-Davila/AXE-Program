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

// éléments (dossiers, flashcards) affichés avant le dernier vidage : ils ne rejouent pas l'apparition.
// Dans le même dossier, après une modification, seuls les nouveaux éléments apparaissent en fondu ;
// en changeant de dossier, aucun id n'est en commun : tout apparaît.
let shownIds = new Set();

export function clearFlashcardsBox () {
    if (!exists(flashcardBox)) return;

    //AI made
    shownIds = new Set([...flashcardBox.querySelectorAll(".explorer--element")].map(element => element.dataset.explorerElementId));
    //end AI made

    flashcardBox.innerHTML = "";
}

// à appeler après un rendu : les nouveaux éléments apparaissent en fondu, en cascade
// (--explorer-index donne le délai, cf. _scolar-dashboard.scss)
export function playExplorerIntro () {
    if (!exists(flashcardBox)) return;

    let enterIndex = 0;

    for (let element of flashcardBox.querySelectorAll(".explorer--element")) {
        if (shownIds.has(element.dataset.explorerElementId)) continue;

        element.classList.add("explorer--entering");
        // plafonné : dans un gros dossier, les derniers éléments n'attendent pas trop
        element.style.setProperty("--explorer-index", Math.min(enterIndex, 12));
        enterIndex++;
    }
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
    playExplorerIntro();

    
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

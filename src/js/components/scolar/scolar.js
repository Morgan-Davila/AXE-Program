import { createDebug } from "../../debug.js";

const LOCAL_DEBUG = false;
const debug = createDebug(LOCAL_DEBUG);

debug("Chargement scolar.js");

import {
    getRootFlashcards
} from "../../services/storage/storageFlashcards.js";

import {
    getRootFolders
} from "../../services/storage/storageFolders.js";

import {
    exists
} from "../../utils/dom.js";

import {
    clearFlashcardsBox,
    flashcardBox,
    playExplorerIntro
} from "./scolarUI.js";

import {
    renderFlashcard
} from "./flashcards/flashcardsUI.js";

import {
    renderFolder
} from "./folders/foldersUI.js";

export function setupRootFlashcard () {
    //lancement des flashcards de test
    if (!exists(flashcardBox)) return;

    flashcardBox.append(...renderFlashcard(getRootFlashcards()))
}

export function setupRootFolders () {
    if (!exists(flashcardBox)) return;

    flashcardBox.append(...renderFolder(getRootFolders()))
}

export function setupRoot () {
    if (!exists(flashcardBox)) return;
    clearFlashcardsBox();
    
    setupRootFolders();
    setupRootFlashcard();
    playExplorerIntro();
    
}

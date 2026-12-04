import { createDebug } from "../../../debug.js";

const LOCAL_DEBUG = true;
const debug = createDebug(LOCAL_DEBUG);

debug("Chargement selectionUI.js");

import {
    safeQueryAll,
    exists
} from "../../../utils/dom.js";

import {
    flashcardBox
} from "../scolarUI.js";

export let lastSelectedElement;
export function selectElement (type, element, specialSelect = false) { 
    if (!specialSelect) {
        lastSelectedElement = {type, element};
        debug(lastSelectedElement)
    }

    clearUiSelection();
    switch (type) {
        case "folder" : {
            element.classList.add("folder--selected");
            break
        }
        case "flashcard" : {
            element.classList.add("flashcard--selected");
        }
    }
}

export function clearSelection () {
    const selectedFolders = safeQueryAll(".folder--selected");
    const selectedFlashcards = safeQueryAll(".flashcard--selected");

    selectedFolders.forEach((folder) => {
        folder.classList.remove("folder--selected");
    })
    selectedFlashcards.forEach((flashcard) => {
        flashcard.classList.remove("flashcard--selected");
    })
}

//AI made : specialSelect revient à false par défaut : comme sous Windows, un Ctrl+clic déplace l'ancre
export function toggleSelection (type, element, specialSelect = false) {
//end AI made
    if (!specialSelect) {
        lastSelectedElement = {type, element};
        debug(lastSelectedElement)
    }
    switch (type) {
        case "folder" : {
            element.classList.toggle("folder--selected");
            break
        }
        case "flashcard" : {
            element.classList.toggle("flashcard--selected");
        }
    }
}

export function getSelectedElements () {
    const selectedFolders = flashcardBox.querySelectorAll(".folder--selected");
    const selectedFlashcards = flashcardBox.querySelectorAll(".flashcard--selected")


    const selectedElements = {
        folders : selectedFolders,
        flashcards : selectedFlashcards
    }
    return selectedElements;
}



export function compareElementPosition (A, B) {
    debug("A :")
    debug(A);
    debug("B :")
    debug(B);
    
    const pos = A.compareDocumentPosition(B);
    
    
    debug(pos)
    return pos;
}

//AI made : c'est l'ancre (lastSelectedElement) qui peut être vide, pas l'élément cliqué
export function isLastSelected (element) {
    return hasAnchor() && element === lastSelectedElement.element;
}

// vrai si une ancre existe ET est encore dans la page (elle disparaît si on la supprime ou si la grille est re-rendue)
export function hasAnchor () {
    return exists(lastSelectedElement) && lastSelectedElement.element.isConnected;
}
//end AI made

export function browseNodes (departur, arrival, pos) {
    if (!exists(departur)) return;
    if (!exists(arrival)) return;

    let actualElement = departur;
    let actualElementType = actualElement.dataset.explorerElementType;

    selectElement(actualElementType, actualElement, true);

    //AI made : compareDocumentPosition renvoie un masque de bits : on teste le bit avec "&" au lieu de comparer à 2 ou 4
    let nextElement = null;
    if (pos & Node.DOCUMENT_POSITION_PRECEDING) {
        nextElement = actualElement.previousElementSibling;
    } else if (pos & Node.DOCUMENT_POSITION_FOLLOWING) {
        nextElement = actualElement.nextElementSibling;
    }

    // cas d'arrêt "pas trouvé" : bout de la liste atteint sans croiser l'arrivée
    if (!exists(nextElement)) return;
    //end AI made

    if (nextElement === arrival) {
        const nextElementType = nextElement.dataset.explorerElementType;
        selectElement(nextElementType, nextElement, true);

        return
    }
    browseNodes(nextElement, arrival, pos);
}

export function resetLastSelectedElement () {
    lastSelectedElement = null;
}


export function clearUiSelection () {
    safeQueryAll(".explorer--cut").forEach((el) => el.classList.remove("explorer--cut"));
}
import { createDebug } from "../../../debug.js";

const LOCAL_DEBUG = true;
const debug = createDebug(LOCAL_DEBUG);

debug("Chargement selectionUI.js");

import {
    safeQuery,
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

    switch (type) {
        case "folder" : {
            element.classList.add("folder--selected");
            break
        }
        case "flashcard" : {
            element.classList.add("flashcard--selected");
        }
    }

    updateDeleteButton();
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

    updateDeleteButton();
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

    updateDeleteButton();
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


// retire le grisé des éléments coupés (indépendant de la sélection)
export function clearCutStyle () {
    safeQueryAll(".explorer--cut").forEach((el) => el.classList.remove("explorer--cut"));
}

// vrai s'il y a au moins un dossier ou une flashcard sélectionné
export function hasSelection () {
    if (!exists(flashcardBox)) return false;

    const selectedElements = getSelectedElements();
    return selectedElements.folders.length + selectedElements.flashcards.length > 0;
}

export const selectionDeleteButton = safeQuery(".selectionDeleteButton");

// affiche le bouton "Supprimer (n)" s'il y a une sélection, le cache sinon.
// À appeler à chaque fois que la sélection change (sélection, désélection, re-rendu de la grille)
export function updateDeleteButton () {
    if (!exists(selectionDeleteButton)) return;

    const selectedElements = getSelectedElements();
    const count = selectedElements.folders.length + selectedElements.flashcards.length;

    selectionDeleteButton.hidden = count === 0;

    const text = safeQuery(".selectionDeleteButton__text", selectionDeleteButton);
    if (exists(text)) text.textContent = `Supprimer (${count})`;
}


// sélectionne tous les dossiers et flashcards affichés dans la grille
export function selectAll () {
    if (!exists(flashcardBox)) return;

    const elements = safeQueryAll(".explorer--element", flashcardBox);

    for (const element of elements) {
        // specialSelect = true : l'ancre (lastSelectedElement) ne bouge pas
        selectElement(element.dataset.explorerElementType, element, true);
    }
}

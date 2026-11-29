import { createDebug } from "../../../debug.js";

const LOCAL_DEBUG = true;
const debug = createDebug(LOCAL_DEBUG);

debug("Chargement selectionEvents.js");

import {
    flashcardBox
} from "../scolarUI.js";

import {
    selectElement,
    clearSelection,
    toggleSelection,
    isLastSelected,
    compareElementPosition,
    lastSelectedElement,
    browseNodes,
    hasAnchor,
    getSelectedElements
} from "./selectionUI.js";

import {
    exists
} from "../../../utils/dom.js";

export function setupElementsEvents () {
    if (!exists(flashcardBox)) return;
    
    flashcardBox.addEventListener("click", (e) => {
        //AI made : un clic sur un bouton d'action (modifier, supprimer, copier, Switch) ne touche pas à la sélection
        if (e.target.closest(".flashcard__commands, .folder__commands, .flashcard__switch")) return;
        //end AI made

        const element = e.target.closest(".explorer--element");
        if (!element) {
            clearSelection();
            return
        };
        const type = element.dataset.explorerElementType;

        //AI made : Ctrl+Shift testé AVANT Ctrl seul (sinon la branche Ctrl l'attrape) :
        // ajoute la plage depuis l'ancre sans effacer la sélection existante, l'ancre ne bouge pas
        if ((e.ctrlKey || e.metaKey) && e.shiftKey) {
            if (!hasAnchor() || isLastSelected(element)) {
                selectElement(type, element);
            } else {
                selectRange(element);
            }

            return;
        }
        //end AI made

        if (e.ctrlKey || e.metaKey) {
            toggleSelection(type, element);

            return;
        }
        if (e.shiftKey) {
            //AI made : sans ancre valide (aucun clic avant, dossier changé, ancre supprimée), on se comporte comme un clic simple
            if (!hasAnchor()) {
                clearSelection();
                selectElement(type, element);
            } else if (isLastSelected(element)) {
            //end AI made
                selectElement(type,element);
            } else {
                clearSelection();
                //AI made
                selectRange(element);
                //end AI made
            };


            return
        }

        clearSelection();
        selectElement(type, element);
    })

    //AI made : sélectionne de l'ancre jusqu'à l'élément cliqué (utilisé par Shift et Ctrl+Shift)
    function selectRange (element) {
        const anchor = lastSelectedElement.element;
        const pos = compareElementPosition(anchor, element);
        browseNodes(anchor, element, pos);
    }
    //end AI made
}

export function setupCtrlX () {
    document.addEventListener("cut", (e) => {
        const selectedElements = getSelectedElements();
        // debug(selectedElements);

        const elementsIds = [];
        for (const nodeList of Object.values(selectedElements)) {
            
            for (let el of nodeList) {
                elementsIds.push(el.dataset.explorerElementId);
                // debug(el)
            }
        }
        debug(elementsIds);
    })
}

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
import { getAllIds, isClipboardEmpty, setClipboard } from "./clipboard.js";
import { showErrorPopup } from "../../../utils/error.js";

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
    document.addEventListener("cut", () => {
        const selectedElements = getSelectedElements();
        debug(selectedElements);

        const flashcardsIds = [];
        const foldersIds = [];
            
        for (let el of selectedElements.flashcards) {
            flashcardsIds.push(el.dataset.explorerElementId);
            el.classList.add("explorer--cut")
            // debug(el)
        }
        for (let el of selectedElements.folders) {
            foldersIds.push(el.dataset.explorerElementId);
            el.classList.add("explorer--cut")
            // debug(el)
        }

        

        setClipboard("cut", foldersIds, flashcardsIds);
    })
}

export function setupCtrlV () {
    document.addEventListener("paste", () =>{
        if (!flashcardBox) {
            showErrorPopup("Vous ne pouvez pas coller")
            return
        }
        if (isClipboardEmpty()) {
            showErrorPopup("Le presse-papier est vide")
            return
        }

        const actualFolderId = flashcardBox.dataset.actualFolderId;
        const elementsIds = [];

        debug(getAllIds());
        
    })
}

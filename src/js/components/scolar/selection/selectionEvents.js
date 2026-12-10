import { createDebug } from "../../../debug.js";

const LOCAL_DEBUG = true;
const debug = createDebug(LOCAL_DEBUG);

debug("Chargement selectionEvents.js");

import {
    displayFolder,
    flashcardBox,
    getActualFolderId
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
    getSelectedElements,
    clearCutStyle,
    selectionDeleteButton,
    selectAll
} from "./selectionUI.js";

import {
    exists,
    safeQueryAll
} from "../../../utils/dom.js";
import { clearClipboard, clipboard, getAllIds, isClipboardEmpty, setClipboard } from "./clipboard.js";
import { showErrorPopup, showSuccessPopup } from "../../../utils/error.js";
import { moveFlashcard, moveFolder, deleteFolder } from "../../../services/storage/storageFolders.js";
import { duplicateFlashcard } from "../flashcards/flashcards.js";
import { addFlashcard, deleteFlashcard } from "../../../services/storage/storageFlashcards.js";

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

export function setupCut () {
    if (!exists(flashcardBox)) return;

    document.addEventListener("cut", (e) => {
        // couper du texte (éditeur, nom de dossier…) ne doit pas couper les éléments sélectionnés
        if (e.target.closest("input, textarea, [contenteditable]")) return;

        const selectedElements = getSelectedElements();
        debug(selectedElements);

        // rien de sélectionné : on garde le presse-papier tel quel
        if (selectedElements.folders.length === 0 && selectedElements.flashcards.length === 0) return;

        // un nouveau couper remplace l'ancien : les éléments coupés avant ne sont plus grisés
        clearCutStyle();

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
        showSuccessPopup("Elements coupés");
    })
}


export function setupCopy () {
    if (!exists(flashcardBox)) return;

    document.addEventListener("copy", (e) => {
        if (e.target.closest("input, textarea, [contenteditable]")) return;

        const selectedElements = getSelectedElements();

        if (selectedElements.folders.length === 0 && selectedElements.flashcards.length === 0) return;

        // la copie de dossiers n'existe pas encore
        const hasFolders = selectedElements.folders.length > 0;

        // que des dossiers : on ne copie rien et on garde le presse-papier tel quel
        if (selectedElements.flashcards.length === 0) {
            showErrorPopup("La copie de dossiers n'est pas encore disponible");
            return;
        }

        clearCutStyle();

        const flashcardsIds = [];

        for (let el of selectedElements.flashcards) {
            flashcardsIds.push(el.dataset.explorerElementId);
        }

        // seules les flashcards vont dans le presse-papier
        setClipboard("copy", [], flashcardsIds);

        // un seul message plutôt qu'une erreur et un succès empilés
        if (hasFolders) {
            showErrorPopup("La copie de dossiers n'est pas encore disponible : seules les flashcards ont été copiées");
        } else {
            showSuccessPopup("Elements copiés");
        }
    })
}


export function setupPaste () {
    if (!exists(flashcardBox)) return;

    document.addEventListener("paste", (e) =>{
        // coller du texte (éditeur, nom de dossier…) ne concerne pas l'explorateur
        if (e.target.closest("input, textarea, [contenteditable]")) return;

        if (isClipboardEmpty()) {
            showErrorPopup("Le presse-papier est vide")
            return
        }

        const actualFolderId = getActualFolderId();
        const flashcardsIds = clipboard.flashcards;
        const foldersIds = clipboard.folders

        switch (clipboard.mode) {
            case "cut" : {
                for (let folder of foldersIds) {
                    if(!moveFolder(folder, actualFolderId)) {
                        showErrorPopup("Le dossier de destination est un sous-dossier du dossier source. Le transfert est impossible.", 10000)
                    };
                }
                for (let flashcard of flashcardsIds) {
                    moveFlashcard(flashcard, actualFolderId);
                }

                displayFolder(actualFolderId);
                clearClipboard();

                break
            }

            case "copy" : {
                const newFlashcards = flashcardsIds
                    .map(id => duplicateFlashcard(id, actualFolderId))
                    .filter(flashcard => flashcard); // ignore les flashcards supprimées entre la copie et le collage
                newFlashcards.forEach((flashcard) => {
                    addFlashcard(flashcard);
                })
                displayFolder(actualFolderId);

                break
            }
        }
        
    })
}


// touche Suppr et bouton "Supprimer (n)" : les deux appellent deleteSelection
export function setupSupr () {
    if (!exists(flashcardBox)) return;

    document.addEventListener("keydown", (e) => {
        if (e.key !== "Delete") return;

        // effacer du texte (éditeur, nom de dossier…) ne doit pas supprimer les éléments sélectionnés
        if (e.target.closest("input, textarea, [contenteditable]")) return;

        deleteSelection();
    })

    if (!exists(selectionDeleteButton)) return;

    selectionDeleteButton.addEventListener("click", () => {
        deleteSelection();
    })
}

// supprime (en les archivant) tous les éléments sélectionnés, puis re-rend la grille
function deleteSelection () {
    const selectedElements = getSelectedElements();

    const foldersIds = [...selectedElements.folders].map(el => el.dataset.explorerElementId);
    const flashcardsIds = [...selectedElements.flashcards].map(el => el.dataset.explorerElementId);
    const count = foldersIds.length + flashcardsIds.length;

    if (count === 0) return;

    for (const id of foldersIds) {
        deleteFolder(id);
    }
    for (const id of flashcardsIds) {
        deleteFlashcard(id);
    }

    // re-rendre la grille vide aussi la sélection et cache le bouton (updateDeleteButton dans displayFolder)
    displayFolder(getActualFolderId());
    showSuccessPopup(`${count} élément(s) supprimé(s)`);
}


export function setupEscape () {
    document.addEventListener("keydown", (e) => {
        if (e.key !== "Escape") return;

        clearSelection();
    })
}


export function setupSelectAll () {
    if (!exists(flashcardBox)) return;
    
    document.addEventListener("keydown", (e) => {
        if (e.target.closest("input, textarea, [contenteditable]")) return;
        
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a") {
            e.preventDefault();
            selectAll();
        }

    })

    
}
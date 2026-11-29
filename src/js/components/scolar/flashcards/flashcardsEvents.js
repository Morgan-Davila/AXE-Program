import { createDebug } from "../../../debug.js";

const LOCAL_DEBUG = true;
const debug = createDebug(LOCAL_DEBUG);

debug("Chargement flashcardsEvents.js");

import {
    flashcardCreateButton,
    flashcardPopupOverlay,
    showFlashcardPopup,
    closeFlashcardPopup,
    isFlashcardPopupOpen,
    editableFlashcard,
    flashcardSwitchButton,
    flipFlashcard,
    saveFlashcardButton,
    flashcardLab,
    hideCommandsDuringFlip,
    removeFlashcardCard,
    getVisibleFlashcardFace,
    flashcardTestButton
} from "./flashcardsUI.js";

import {
    flashcardBox,
    displayFolder,
    getActualFolderId
} from "../scolarUI.js";

import {
    showEditorFace,
    editors,
    resetFlashcardEditor,
    checkIfNotEmpty
} from "./flashcardsEditor.js";

import {
    addFlashcard,
    deleteFlashcard,
    getFlashcard,
    updateFlashcard
} from "../../../services/storage/storageFlashcards.js";

import {
    createFlashcard,
    editDataFlashcard
} from "./flashcards.js";

import {
    showError,
    showErrorPopup,
    showSuccessPopup
} from "../../../utils/error.js";

//AI made : pas de bundler, donc chemin relatif vers node_modules (version française uniquement)
import { faker } from "../../../../../node_modules/@faker-js/faker/dist/locale/fr.js";
//end AI made

const EMPTY_FLASHCARD_MESSAGE = "Les deux faces de la flashcard doivent être remplies.";
let flashcardPopupMode = "create";

//AI made : le bouton "Switch" retourne la carte éditable et passe l'éditeur sur l'autre face
export function setupFlashcardSwitch() {
    if (!flashcardSwitchButton || !editableFlashcard) return;

    flashcardSwitchButton.addEventListener("click", () => {
        const isBack = flipFlashcard(editableFlashcard, "editableFlashcard");
        flashcardSwitchButton.setAttribute("aria-pressed", String(isBack));
        showEditorFace(isBack ? "back" : "front");
    });
}

export function setupFlashcardEvents() {
    if (!flashcardBox) return;

    flashcardBox.addEventListener("dblclick", (e) => {
        if (e.target.closest(".flashcard__commands")) return;
        //AI made : un double-clic sur le Switch a déjà retourné la carte deux fois via "click" : on ne la retourne pas une 3e fois
        if (e.target.closest(".flashcard__switch")) return;
        //end AI made

        const card = e.target.closest(".flashcard");
        if(!card) return;

        flipFlashcard(card);
        hideCommandsDuringFlip(card);
    })
}


//AI made : ouverture/fermeture de la popup flashcard
export function setupFlashcardPopup() {

    // ouvrir la popup
    if (flashcardCreateButton) {
        flashcardCreateButton.addEventListener("click", () => {
            flashcardPopupMode = "create";
        resetFlashcardEditor();
            showFlashcardPopup();
        });
    }

    // fermer la popup en cliquant sur l'overlay (pas sur la popup elle-même)
    if (!flashcardPopupOverlay) return;

    flashcardPopupOverlay.addEventListener("click", (event) => {
        if (event.target === flashcardPopupOverlay) {
            closeFlashcardPopup();
        }
    });

    // fermer la popup avec Échap
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && isFlashcardPopupOpen()) {
            closeFlashcardPopup();
        }
    });
}




export function setupFlashcardSaving () {
    if (!saveFlashcardButton) return;

    saveFlashcardButton.addEventListener("click", () => {
        const content = {
            front: editors.front.getContents(),
            back: editors.back.getContents()
        };

        const folderId = getActualFolderId();

        if (checkIfNotEmpty()) {

            switch (flashcardPopupMode) {
                case "create" : {
                    const flashcard = createFlashcard(content);
                    addFlashcard(flashcard);
                    closeFlashcardPopup();
                    resetFlashcardEditor();
                    displayFolder(folderId);

                    break;
                }

                case "edit" : {
                    //AI made : les ids sont des UUID (texte) : plus de conversion en nombre
                    const actualId = saveFlashcardButton.dataset.actualId;
                    //end AI made
                    const flashcard = editDataFlashcard(content);

                    updateFlashcard(actualId, flashcard);

                    displayFolder(folderId);
                    closeFlashcardPopup();
                    resetFlashcardEditor();


                    saveFlashcardButton.dataset.actualId = null;
                    flashcardPopupMode = "create";
                    break;
                }
            }
            
            
        } else {
            showError(flashcardLab, EMPTY_FLASHCARD_MESSAGE);
        }
        
    });
}


export function setupFlashcardsCommandsButton () {
    if (!flashcardBox) return;
    flashcardBox.addEventListener("click", (event) => {

        const button = event.target.closest(".flashcard__commands__button");
        if (!button) return;

        const card = event.target.closest(".flashcard");
        //AI made : UUID (texte), plus de Number()
        const id = card.dataset.explorerElementId;
        //end AI made
        const action = button.dataset.flashcardCommandAction;

        if (action === "edit") {
            flashcardPopupMode = "edit";

            const flashcard = getFlashcard(id);

            
            resetFlashcardEditor();
            editors.front.setContents(flashcard.content.front);
            editors.back.setContents(flashcard.content.back);

            showFlashcardPopup();
            saveFlashcardButton.dataset.actualId = id;
        }

        if (action === "del") {
            deleteFlashcard(id);
            //AI made : suppression animée ; les autres cartes ne sont pas re-rendues, elles gardent donc leurs listeners
            removeFlashcardCard(card);
            //end AI made
        }

        if (action === "copy") {
            //AI made
            copyFlashcardFace(card);
            //end AI made
        }
    })
}
export function setupFlashcardSwitchButton () {
    if (!flashcardBox) return;

    flashcardBox.addEventListener("click", (e) => {
        //AI made : "." ajouté, sans lui closest() cherche une balise <flashcard__switch> et ne trouve jamais rien
        const switchButton = e.target.closest(".flashcard__switch")
        //end AI made
        if (!switchButton) return;

        const card = e.target.closest(".flashcard");
        if(!card) return;

        flipFlashcard(card);
        hideCommandsDuringFlip(card);
    })
}
//AI made : copie la face visible de la carte dans le presse-papier, avec sa mise en forme quand c'est possible
async function copyFlashcardFace(card) {
    const { side, element } = getVisibleFlashcardFace(card);
    if (!element) return;

    const html = element.innerHTML;
    const text = element.innerText;

    try {
        if (window.ClipboardItem) {
            // text/html garde le gras, les couleurs… à coller dans un éditeur ; text/plain sert partout ailleurs
            await navigator.clipboard.write([
                new ClipboardItem({
                    "text/html": new Blob([html], { type: "text/html" }),
                    "text/plain": new Blob([text], { type: "text/plain" })
                })
            ]);
        } else {
            await navigator.clipboard.writeText(text);
        }

        showSuccessPopup(side === "back" ? "Verso copié" : "Recto copié");
    } catch (error) {
        // presse-papier refusé (page non sécurisée, permission refusée…)
        debug(error);
        showErrorPopup("Impossible de copier la flashcard.");
    }
}
//end AI made

export function setupTestFlashcardGeneration () {

    if (!flashcardTestButton) return;
    
    flashcardTestButton.addEventListener("click", (e) => {

        const content = {
            front : editors.front.setText(faker.word.noun()),
            back : editors.back.setText(faker.lorem.paragraph())
        }
        const folderId = getActualFolderId();
        const flashcard = createFlashcard(content);
        addFlashcard(flashcard);
        resetFlashcardEditor();
        displayFolder(folderId);
        
    });
}

import { createDebug } from "../../../debug.js";

const LOCAL_DEBUG = true;
const debug = createDebug(LOCAL_DEBUG);

debug("Chargement foldersEvents.js");

import {
    flashcardBox,
    displayFolder,
    getActualFolderId
} from "../scolarUI.js";

import {
    removeFolderElement,
    folderCreateButton,
    renderEditableFolder,
    setFocusOnInputs,
    collectDataEditableFolder,
    replaceChampofAFolder,
    knowEditableFolderType
} from "./foldersUI.js";

import {
    actualizeHistoricAndCursor
} from "../navigation/navigationUI.js";

import {
    addFolder,
    deleteFolder,
    updateFolder
} from "../../../services/storage/storageFolders.js";

import {
    createFolder,
    editFolderName
} from "./folders.js";

import {
    exists,
    safeQuery
} from "../../../utils/dom.js";

//gère l'entrée, l'edit et le del d'un folder
export function setupFolderEvents () {
    if (!exists(flashcardBox)) return;

    flashcardBox.addEventListener("click", (e) => {
        const folder = e.target.closest(".folder");
        if (!folder) return;

        if (e.target.closest('.folder__commands__button--edit')) {
            replaceChampofAFolder(folder);
            folder.dataset.isEditable = true;
            folder.dataset.isEditing = true;
            setFocusOnInputs(folder);

            return;
        } else if (e.target.closest('.folder__commands__button--del')){
            const folderId = folder.dataset.explorerElementId;
            deleteFolder(folderId);
            removeFolderElement(folder);
            return
        }
        
        return;
    })

    flashcardBox.addEventListener("dblclick", (e) => {
        const folder = e.target.closest(".folder");
        if (!folder) return;

        //si le click est réelement sur un dossier, alors on entre dedans
        const isEditable = folder.dataset.isEditable;
        if (isEditable === "true") return;

        const folderId = folder.dataset.explorerElementId;

        displayFolder(folderId);
        actualizeHistoricAndCursor(folderId); // trouver un moyen de distinguer les diplsayFolder de deplacement dans l'historic et ceux de nouvelles entrées
    })
}

export function setupFolderCreation () {
    if (!folderCreateButton) return;
    
    //on crée un dossier editable
    folderCreateButton.addEventListener("click", () =>{
        let button = renderEditableFolder()
        
        flashcardBox.append(button);
        
        setFocusOnInputs(button);
    })


    flashcardBox.addEventListener("click", (e) => {
        if (knowEditableFolderType() !== "create") return; //on verif que c'est bien en mode create
        
        
        const content = collectDataEditableFolder();
        if(content === null) return;

        const folder = createFolder(content);
        addFolder(folder);

        displayFolder(getActualFolderId());
    })
}

export function setupFolderSaving () {
    if (!exists(flashcardBox)) return;

    flashcardBox.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            switch(knowEditableFolderType()) {
                case "create" : {
                    const content = collectDataEditableFolder();
                    if(content === null) return;

                    const folder = createFolder(content);
                    addFolder(folder);

                    displayFolder(getActualFolderId());
                    break;
                }

                case "edit" : {
                    debug("salut")
                }
            }
        }
    })
}



export function setupFolderEdit () {
    if (!exists(flashcardBox)) return;

    flashcardBox.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            const folder = e.target.closest(".folder");
            const folderId = folder.dataset.explorerElementId;
            
            const champ = e.target.closest(".folder__champ");
            const text = champ.value;

            const content = editFolderName(text);
            updateFolder(folderId, content);

            displayFolder(getActualFolderId());
        }
    })

    flashcardBox.addEventListener("click", (e) =>{
        
        const folder = safeQuery(".folder[data-is-editable='true']");

        if (!folder || folder.contains(e.target)) return;
        
        const folderId = folder.dataset.explorerElementId;

        const champ = folder.querySelector(".folder__champ");
        const text = champ.value;

        const content = editFolderName(text);
        updateFolder(folderId, content);

        displayFolder(getActualFolderId());
    })
}

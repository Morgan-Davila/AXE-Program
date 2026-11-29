import { createDebug } from "../../../debug.js";

const LOCAL_DEBUG = true;
const debug = createDebug(LOCAL_DEBUG);

debug("Chargement foldersUI.js");

import {
    safeQuery
} from "../../../utils/dom.js";

import {
    getActualFolderId
} from "../scolarUI.js";

export const folderCreateButton = safeQuery(".folderCreateButton");

//AI made : même disparition en fondu que removeFlashcardCard, pour un dossier
export function removeFolderElement(folder) {
    if (!folder || folder.classList.contains("folder--removing")) return;   // déjà en train de disparaître

    let removed = false;

    const finish = () => {
        if (removed) return;
        removed = true;
        folder.remove();
    };

    // les transitions du SVG, du titre et des commandes remontent aussi : on attend celle du dossier lui-même
    folder.addEventListener("transitionend", (e) => {
        if (e.target === folder && e.propertyName === "opacity") finish();
    });

    folder.classList.add("folder--removing");

    // filet de sécurité si aucune transition ne se déclenche (ex. prefers-reduced-motion)
    setTimeout(finish, 400);
}
//end AI made

//AI made : formes du dossier (sans style ni couleur : tout est dans _folder.scss)
// gradientId doit être unique dans la page, d'où l'id du dossier dedans
function folderSvg(gradientId) {
    const frontShape = "M16 160 H224 A16 16 0 0 0 240 144 V4 A16 16 0 0 0 224 -12 H112 C98 -12 96 4 82 4 H16 A16 16 0 0 0 0 20 V144 A16 16 0 0 0 16 160 Z";

    return `
        <svg class="folder__svg" viewBox="-6 -20 252 184" aria-hidden="true">
            <defs>
                <linearGradient id="${gradientId}" x1="0" y1="1" x2="0" y2="0">
                    <stop offset="0" stop-color="#fff" stop-opacity="0"/>
                    <stop offset="1" stop-color="#fff" stop-opacity=".22"/>
                </linearGradient>
            </defs>
            <path class="folder__back" d="M16 160 H224 A16 16 0 0 0 240 144 V16 A16 16 0 0 0 224 0 H92 C78 0 78 -16 64 -16 H16 A16 16 0 0 0 0 0 V144 A16 16 0 0 0 16 160 Z"/>
            <rect class="folder__sheet folder__sheet--1" x="4" y="4" width="232" height="152" rx="16"/>
            <rect class="folder__sheet folder__sheet--2" x="4" y="4" width="232" height="152" rx="16"/>
            <rect class="folder__sheet folder__sheet--3" x="4" y="4" width="232" height="152" rx="16"/>
            <g class="folder__frontGroup">
                <path class="folder__front" d="${frontShape}"/>
                <path d="${frontShape}" fill="url(#${gradientId})"/>
            </g>
        </svg>`;
}
//end AI mad

// Crée le bouton d'un dossier ; le nom passe par textContent (jamais interprété comme du HTML)
export function renderFolder(packet) {
    let folders = [];
    for (let folder of packet) {
        const button = document.createElement("button");
        button.type = "button";
        button.classList.add("folder");
        button.classList.add("explorer--element");
        button.dataset.explorerElementId = folder.id;
        button.dataset.isEditable = false;
        button.dataset.isEditing = false;
        button.dataset.explorerElementType = "folder";
        button.innerHTML = folderSvg(`folder-reflet-${folder.id}`);

        const title = document.createElement("span");
        title.classList.add("folder__title");
        title.textContent = folder.name;
        // nom complet en info-bulle, utile quand il est tronqué
        button.title = folder.name;

        button.appendChild(title);

        //AI made : barre d'actions au survol (modifier / supprimer), même markup que flashcard__commands
        // des <div> et non des <button> : un bouton ne peut pas en contenir un autre
        const commands = document.createElement("div");
        commands.classList.add("folder__commands");

        const edit = document.createElement("div");
        edit.classList.add("folder__commands__button", "folder__commands__button--edit");
        edit.dataset.folderCommandAction = "edit";
        edit.title = "Renommer";
        edit.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"></path><path d="m15 5 4 4"></path></svg>';

        const del = document.createElement("div");
        del.classList.add("folder__commands__button", "folder__commands__button--del");
        del.dataset.folderCommandAction = "del";
        del.title = "Supprimer";
        del.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"></path><path d="M3 6h18"></path><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>';

        commands.appendChild(edit);
        commands.appendChild(del);
        button.appendChild(commands);
        //end AI made

        folders.push(button);
    }
    
    return folders;
}

export function renderEditableFolder () {
    const button = document.createElement("button");
    button.type = "button";
    button.classList.add("folder");
    button.innerHTML = folderSvg(`folder-reflet-${crypto.randomUUID()}`);
    button.dataset.isEditable = true;
    button.dataset.isEditing = false;

    const champ = document.createElement("input");
    champ.type = "text"
    champ.classList.add("folder__champ");
    

    button.appendChild(champ)
    return button;
}

export function setFocusOnInputs (button) {
    let champ = button.querySelector(".folder__champ");
    champ.focus();
}

export function collectDataEditableFolder () {
    const folder = safeQuery(".folder[data-is-editable='true']");
    if (folder === null) return null;
   
    //AI made : le dataset stocke "null" (une chaîne, donc truthy) : getActualFolderId le transforme en vrai null
    const actualId = getActualFolderId();
    //end AI made

    if (!folder) return;
    const champ = folder.querySelector("input");
    let name = champ.value.trim() || "Nouveau Dossier";

    const content = {
        name : name,
        parentId : actualId
    }

    return content;

}

export function replaceChampofAFolder (folder) {
    const lastChamp = folder.querySelector(".folder__title");
    const lastChampText = lastChamp.textContent;

    const newChamp = document.createElement("input");
    newChamp.type = "text"
    newChamp.classList.add("folder__champ");
    newChamp.value = lastChampText;

    lastChamp.replaceWith(newChamp);
}

export function knowEditableFolderType () {
    const folder = safeQuery(".folder[data-is-editable='true']");
    if (!folder) return;

    if (folder.dataset.isEditing !== "true") {
        return "create";
    } else {
        return "edit";
    }
}

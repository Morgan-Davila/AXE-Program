import { createDebug } from "../../../debug.js";

const LOCAL_DEBUG = true;
const debug = createDebug(LOCAL_DEBUG);

debug("Chargement navigationUI.js");

import {
    safeQuery
} from "../../../utils/dom.js";

import {
    getFolderTextualPath
} from "../../../utils/format.js";

import {
    flashcardBox
} from "../scolarUI.js";

export const HISTORIC = [null];
export let cursor = 0;

//humain made
export const breadcrumbPlaceholder = safeQuery(".scolarToolbar__breadcrumb");
export const scolarToolbar = safeQuery(".scolarToolbar")
export const scolarNavChevrons = {
    prev : safeQuery(".folderNavPrev"),
    next : safeQuery(".folderNavNext")
}

export function actualizeFolderBreadcrumb () {
    if (!breadcrumbPlaceholder) return;

    breadcrumbPlaceholder.innerText = ""

    const breadcrumb = document.createElement("ol");
    breadcrumb.classList.add("breadcrumb");

    const folderId = flashcardBox.dataset.actualFolderId;
    const folderPathBreadcrumb = getFolderTextualPath("array", folderId);
    

    for (let info of folderPathBreadcrumb) {
        const name = info.name;
        const id = info.id;

        const li = document.createElement("li");
        li.classList.add("breadcrumb__item");

        const button = document.createElement("button");
        button.classList.add("breadcrumb__link")
        button.type = "button";
        button.textContent = name;
        button.dataset.folderId = id;
        button.title = "Aller à " + name
    
        li.appendChild(button);

        breadcrumb.appendChild(li);
    }

    breadcrumbPlaceholder.appendChild(breadcrumb);
} 

export function actualizeHistoricAndCursor (folderId) {
    cursor ++;
    HISTORIC.length = cursor;
    HISTORIC.push(folderId);
}

export function setCursor (value) {
    cursor = value;
}

//verif si le nouveau folder !== du last folder
//AI made : on compare au dossier affiché (HISTORIC[cursor]) et non au dernier de l'historique,
// qui n'est plus le dossier affiché après un "précédent" ; renvoie toujours un booléen
export function isDuplicate (folderId) {
    return HISTORIC[cursor] === folderId;
}
//end AI made

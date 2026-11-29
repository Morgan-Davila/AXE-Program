import { createDebug } from "../../debug.js";

const LOCAL_DEBUG = true;
const debug = createDebug(LOCAL_DEBUG);

debug("Chargement scolarUI.js"); //test


import {
    safeQuery,
    safeQueryAll,
    safeId,
    exists
} from "../../utils/dom.js";

import {
    getFolderFlashcards,
    getFolderNames,
    getFolderPath,
    getSubFolders
} from "../../services/storage/storageFolders.js";

import { 
    getFolderTextualPath 
} from "../../utils/format.js";
import { createFolder } from "./scolar.js";

export const HISTORIC = [null];
export let cursor = 0;

export const flashcardBox = safeQuery(".flashcardBox");

export const saveFlashcardButton = safeQuery(".flashcardLab__saveButton");

//AI made : références de la popup flashcard
export const flashcardCreateButton = safeQuery(".flashcardCreateButton");
export const flashcardPopupOverlay = safeQuery(".overlayPopupFlashcardLab");

//human made
export const flashcardLab = safeQuery(".popupFlashcardLab");
export const flashcardTestButton = safeQuery(".flashcardTestButton");

//AI made : carte éditable de la popup et bouton qui la retourne
export const editableFlashcard = safeQuery(".editableFlashcard");
export const flashcardSwitchButton = safeQuery(".flashcardSwitch");

//humain made
export const breadcrumbPlaceholder = safeQuery(".scolarToolbar__breadcrumb");
export const scolarToolbar = safeQuery(".scolarToolbar")
export const scolarNavChevrons = {
    prev : safeQuery(".folderNavPrev"),
    next : safeQuery(".folderNavNext")
}

export const folderCreateButton = safeQuery(".folderCreateButton");



//AI made
export function showFlashcardPopup() {
    if (!flashcardPopupOverlay) return;
    flashcardPopupOverlay.classList.remove("overlayPopupFlashcardLab--hidden");
}

//AI made
export function closeFlashcardPopup() {
    if (!flashcardPopupOverlay) return;
    flashcardPopupOverlay.classList.add("overlayPopupFlashcardLab--hidden");
}

//AI made
export function isFlashcardPopupOpen() {
    return exists(flashcardPopupOverlay)
        && !flashcardPopupOverlay.classList.contains("overlayPopupFlashcardLab--hidden");
}


//humain made


//AI made : retourne une carte ; block = classe BEM de la carte ("flashcard" ou "editableFlashcard")
// renvoie true si la carte montre maintenant son verso
export function flipFlashcard(card, block = "flashcard") {
    return card.classList.toggle(`${block}--flipped`);
}

//AI made : cache les commandes pendant l'animation de retournement, puis les réaffiche
export function hideCommandsDuringFlip(card) {
    // pas d'animation (prefers-reduced-motion) : rien à cacher
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const inner = card.querySelector(".flashcard__inner");
    if (!inner) return;

    card.classList.add("flashcard--flipping");

    // les transitions des faces (bordure, ombre) remontent aussi jusqu'à inner : on attend celle du transform d'inner
    function onFlipEnd(e) {
        if (e.target !== inner || e.propertyName !== "transform") return;
        card.classList.remove("flashcard--flipping");
        inner.removeEventListener("transitionend", onFlipEnd);
    }

    inner.addEventListener("transitionend", onFlipEnd);
}
//end AI made

//AI made : renvoie la face actuellement visible de la carte ("front" ou "back") et son élément
export function getVisibleFlashcardFace(card) {
    const side = card.classList.contains("flashcard--flipped") ? "back" : "front";
    return { side, element: card.querySelector(`.flashcard__face--${side}`) };
}
//end AI made

//AI made : fait disparaître la carte en fondu avant de la retirer du DOM
export function removeFlashcardCard(card) {
    if (!card || card.classList.contains("flashcard--removing")) return;   // déjà en train de disparaître

    let removed = false;

    const finish = () => {
        if (removed) return;
        removed = true;
        card.remove();
    };

    // les transitions des faces et des commandes remontent aussi jusqu'à la carte : on attend celle de la carte elle-même
    card.addEventListener("transitionend", (e) => {
        if (e.target === card && e.propertyName === "opacity") finish();
    });

    card.classList.add("flashcard--removing");

    // filet de sécurité si aucune transition ne se déclenche (ex. prefers-reduced-motion)
    setTimeout(finish, 400);
}
//end AI made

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

// pour utiliser cette function il faut imperativement lui fournir un viewer tel que :
//  let element = document.createElement("div");
// let viewer = new Quill(element, { readOnly: true, modules: { toolbar: false } });
export function deltaToHTML (viewer, delta) {
    viewer.setContents(delta);

    const html = viewer.getSemanticHTML()
        .replaceAll("&nbsp;", " ");   // remet de vraies espaces, pour que le texte passe à la ligne

    return DOMPurify.sanitize(html);
}

export function renderFlashcard (packet) {
    let element = document.createElement("div");
    let viewer = new Quill(element, { readOnly: true, modules: { toolbar: false } });

    let flashcards = [];

    for (let data of packet) {
        const flashcardId = data.id
        const content = data.content;
        const frontDelta = content.front
        const backDelta = content.back


        const flashcard = document.createElement("article");
        flashcard.classList.add("flashcard");
        flashcard.classList.add("no-select")
        flashcard.classList.add("explorer--element");
        flashcard.dataset.explorerElementId = flashcardId
        flashcard.dataset.explorerElementType = "flashcard";

        const flashcardInner = document.createElement("div");
        flashcardInner.classList.add("flashcard__inner");

        const front = document.createElement("div");
        front.classList.add("flashcard__face")
        front.classList.add("flashcard__face--front")
        front.innerHTML = deltaToHTML(viewer, frontDelta)

        const back = document.createElement("div");
        back.classList.add("flashcard__face");
        back.classList.add("flashcard__face--back");
        back.innerHTML = deltaToHTML(viewer, backDelta)

        flashcardInner.appendChild(front);
        flashcardInner.appendChild(back);

        const command = document.createElement("div");
        command.classList.add("flashcard__commands");

        const edit = document.createElement("div");
        edit.classList.add("flashcard__commands__button");
        edit.classList.add("flashcard__commands__button--edit");
        edit.dataset.flashcardCommandAction = "edit";
        //AI made : info-bulle native du navigateur au survol
        edit.title = "Modifier";
        //end AI made
        edit.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class=""><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"></path><path d="m15 5 4 4"></path></svg>';

        const del = document.createElement("div");
        del.classList.add("flashcard__commands__button");
        del.classList.add("flashcard__commands__button--del");
        del.dataset.flashcardCommandAction = "del";
        //AI made
        del.title = "Supprimer";
        //end AI made
        del.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-trash2-icon lucide-trash-2"><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"></path><path d="M3 6h18"></path><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>';

        const copy = document.createElement("div");
        copy.classList.add("flashcard__commands__button");
        copy.classList.add("flashcard__commands__button--copy");
        copy.dataset.flashcardCommandAction = "copy";
        copy.title = "Copier";
        copy.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-copy preview-icon"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>';

        command.appendChild(edit);
        command.appendChild(del);
        command.appendChild(copy);

        //AI made : bouton "Switch" en haut à gauche, même bouton que dans l'éditeur (.flashcardSwitch)
        const flip = document.createElement("button");
        flip.type = "button";
        flip.classList.add("flashcardSwitch");
        flip.classList.add("flashcard__switch");
        flip.setAttribute("aria-label", "Retourner la carte");
        flip.dataset.tooltip = "Switch";
        flip.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/></svg>';
        //end AI made

        flashcard.appendChild(flashcardInner);
        flashcard.appendChild(command);
        //AI made
        flashcard.appendChild(flip);
        //end AI made

        flashcards.push(flashcard);
    }

    return flashcards;
}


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


export function clearFlashcardsBox () {
    if (!exists(flashcardBox)) return;

    flashcardBox.innerHTML = "";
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


export function displayFolder (folderId) {
    //debug("displayFolder utilisée");
    //debug("avant translate " + folderId);
    if(folderId === undefined) {
        folderId = null 
    };

    //debug("apres translate " + folderId);

    const foldersFlashcards = getFolderFlashcards(folderId); //folders's flashcards
    const foldersFolders = getSubFolders(folderId); //folders's folders

    clearFlashcardsBox();

    flashcardBox.append(...renderFolder(foldersFolders));
    flashcardBox.append(...renderFlashcard(foldersFlashcards));
    flashcardBox.dataset.actualFolderId = folderId;

    
    actualizeFolderBreadcrumb();
    resetLastSelectedElement();
}



export function getActualFolderId () {
    if (!flashcardBox) return;

    let folderId = flashcardBox.dataset.actualFolderId;

    if (folderId === "null") {
        folderId = null;
    }

    return folderId ?? null;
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
import { createDebug } from "../../../debug.js";

const LOCAL_DEBUG = true;
const debug = createDebug(LOCAL_DEBUG);

debug("Chargement navigationEvents.js");

import {
    displayFolder
} from "../scolarUI.js";

import {
    scolarToolbar,
    scolarNavChevrons,
    HISTORIC,
    cursor,
    setCursor,
    actualizeHistoricAndCursor,
    isDuplicate
} from "./navigationUI.js";

import {
    exists
} from "../../../utils/dom.js";

import {
    getFolder
} from "../../../services/storage/storageFolders.js";

// une entrée de l'historique est utilisable si le dossier existe encore (null = racine, toujours là)
// et si ce n'est pas le dossier déjà affiché (ex. [A, X, A] après la suppression de X)
function isReachable (folderId) {
    if (folderId === HISTORIC[cursor]) return false;
    return folderId === null || exists(getFolder(folderId));
}

export function setupBreadCrumbButtonEvents () {
    if (!exists(scolarToolbar)) return ;

    scolarToolbar.addEventListener("click", (e) => {
        const button = e.target.closest(".breadcrumb__link");
        if (!button) return;

        let folderId = button.dataset.folderId;
        if (folderId === "null") {
            folderId = null
        };

        //AI made : on vérifie avant d'afficher : si c'est le dossier déjà affiché, rien à re-rendre ni à ajouter à l'historique
        if (isDuplicate(folderId)) {
            return
        }

        displayFolder(folderId);
        actualizeHistoricAndCursor(folderId);
        //end AI made

    })
}

export function setupNavChevrons () {
    const prev = scolarNavChevrons.prev;
    const next = scolarNavChevrons.next;
    
    if (!prev) return;
    if (!next) return;

    
    
    prev.addEventListener("click", () => {
        // on recule jusqu'au premier dossier encore accessible (les dossiers supprimés sont sautés)
        let target = cursor - 1;
        while (target >= 0 && !isReachable(HISTORIC[target])) {
            target--;
        }
        if (target < 0) return;

        setCursor(target);
        displayFolder(HISTORIC[cursor]);
    })

    next.addEventListener("click", () => {
        // même chose vers l'avant
        let target = cursor + 1;
        while (target < HISTORIC.length && !isReachable(HISTORIC[target])) {
            target++;
        }
        if (target >= HISTORIC.length) return;

        setCursor(target);
        displayFolder(HISTORIC[cursor]);
    })
}

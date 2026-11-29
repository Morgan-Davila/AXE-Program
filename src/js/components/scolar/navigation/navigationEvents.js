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
    debug("debut stupNavChevrons")
    const prev = scolarNavChevrons.prev;
    const next = scolarNavChevrons.next;
    
    if (!prev) return;
    if (!next) return;

    
    
    prev.addEventListener("click", () => {
        if (HISTORIC[0] === null && cursor === 0) return;
 
        const value = cursor - 1;
        setCursor(value);

        let previousFolder = HISTORIC[cursor];
                
        displayFolder(previousFolder);
    })

    next.addEventListener("click", () => {
        if (cursor < (HISTORIC.length - 1))  {
            const value = cursor + 1;
            setCursor(value)
            
            displayFolder(HISTORIC[cursor]);
        }
    })
}

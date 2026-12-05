import { createDebug } from "../../../debug.js";
import { getFlashcard } from "../../../services/storage/storageFlashcards.js";

const LOCAL_DEBUG = false;
const debug = createDebug(LOCAL_DEBUG);

debug("Chargement flashcards.js");

import {
    getActualFolderId
} from "../scolarUI.js";

export function createFlashcard (content) {
    return {
        //AI made : UUID comme les dossiers (Date.now() peut donner deux fois le même id)
        id: crypto.randomUUID(),
        //end AI made
        createdAt: Date.now(),
        content : content,
        parentId : getActualFolderId()
    }
}

export function editDataFlashcard (content) {
    return {
        content : content
    }
}

export function duplicateFlashcard (id, parentId) {
    const data = getFlashcard(id);
    if(data == null ) return;
    
    const newFlashcard = {
        id: crypto.randomUUID(),
        createdAt: Date.now(),
        content : structuredClone(data.content),
        parentId : parentId
    }

    return newFlashcard;
}

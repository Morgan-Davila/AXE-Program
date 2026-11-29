import { createDebug } from "../../../debug.js";

const LOCAL_DEBUG = false;
const debug = createDebug(LOCAL_DEBUG);

debug("Chargement folders.js");

export function createFolder (content) {
    return {
        createdAt : Date.now(),
        editList : [],
        id : crypto.randomUUID(),
        name : content.name,
        parentId : content.parentId
    }
}
export function editFolderName (newName) {
    return {
        name : newName
    }
}

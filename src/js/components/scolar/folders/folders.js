import { 
    createDebug 
} from "../../../debug.js";

import { 
    getAllSubFolderIds,
    getFolder 
} from "../../../services/storage/storageFolders.js";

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

export function transformFolderData (data, parentId) {
    return {
        createdAt : Date.now(),
        editList : [],
        id : crypto.randomUUID(),
        name : data.name,
        parentId : parentId
    }
}

// TODO : à reprendre après duplicateFlashcard (copier les enfants niveau par niveau), puis à déplacer dans storageFolders.js
// export function duplicateFolder (folderId, parentId) {
//     const parentFolderData = getFolder(folderId);
//     const pack = []
//     const parentFolder = transformFolderData(parentFolderData, parentId)
//     pack.push(parentFolder);
//
//     const childrenIds = getAllSubFolderIds();
//     for (let childId of childrenIds) {
//         pack.push(getFolder(childId));
//     }
//     return pack;
// }



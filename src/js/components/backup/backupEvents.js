import { createDebug } from "../../debug.js";

const LOCAL_DEBUG = false;
const debug = createDebug(LOCAL_DEBUG);

debug("Chargement backupEvents.js");

import { getBackupData } from "../../services/storage/storageBackup.js";
import { getBackupFileName, backupToText } from "./backup.js";
import { backupButton, downloadTextFile } from "./backupUI.js";


// bouton « Sauvegarder mes données » du footer : télécharge toutes les données en JSON
export function setupBackupButton () {
    if (!backupButton) return;

    backupButton.addEventListener("click", () => {
        const backupData = getBackupData();
        debug("sauvegarde", backupData);

        downloadTextFile(backupToText(backupData), getBackupFileName());
    });
}

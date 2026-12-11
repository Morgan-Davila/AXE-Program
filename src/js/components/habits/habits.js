import { createDebug } from "../../debug.js";

const LOCAL_DEBUG = false;
const debug = createDebug(LOCAL_DEBUG);

debug("Chargement habits.js"); //test

import { habitArray } from "../../services/storage/storageHabits.js";
import {
    safeQuery,
    safeQueryAll,
    safeId,
    exists
} from "./../../utils/dom.js"
import { renderTypesProposition } from "./habitsUI.js";
//AI made
import { hasMissedOccurrence } from "../dashboard/dashboard.js";
//end AI made


let typesArray = [];


//cette fonction générique récupère tout les chceckbox:checked dans un espace donné (form) qui portent un selector précis (selector)
//Cette fonction doit etre mise dans un autre endroit a l'avenir
function getCheckedCheckboxValues(form, selector) {
    return [...safeQueryAll(selector + ":checked", form)]
        .map(checkbox => Number(checkbox.value));
}


export function getFrequency() {
    const tabs = {
        interval : safeId("tab1"),
        weekly : safeId("tab2"),
        monthly : safeId("tab3")
    }

    let frequency = {
        value: null,
        type: null
    };

    // Sécurité : pas de tabs de fréquence sur cette page
    if (!tabs.interval || !tabs.weekly || !tabs.monthly) return frequency;

    const tab = safeQuery(".tab.activeTabs")?.dataset.tab;

    debug(tab);

    switch (tab) {
        case tabs.interval.id : {
            frequency.value = Number(
                safeQuery(".frequency-interval__input").value
            );
            frequency.type = "interval"
            break;
        }

        case tabs.weekly.id : {
            const form = tabs.weekly;
            frequency.value = getCheckedCheckboxValues(form, ".inp-cbx")
            frequency.type = "weekly"
            break;
        }

        case tabs.monthly.id : {
            const form = tabs.monthly;
            frequency.value = getCheckedCheckboxValues(form, ".inp-cbx");
            frequency.type = "monthly";
            break;
        }
    }

    return frequency;
}








//cette fonction de charge de créer une habit
export function createHabit(data){
    typesArray.push(data.type);
    return {
        //AI made : UUID (Date.now() peut donner deux fois le même id)
        id: crypto.randomUUID(),
        //end AI made

        name: data.name,

        description: (data.description ?? "").trim(),

        type: data.type,

        frequency: getFrequency(),

        streak: 0,

        createdAt: Date.now(),

        executions : []
    };
    
}

export function editDataHabit (data) {
    return {
        name: data.name,

        description: (data.description ?? "").trim(),

        type: data.type,

        frequency: getFrequency(),

    };
}






export function setupTypePropositionSelection () {
    document.addEventListener("DOMContentLoaded", () => {
        

        for (let habit of habitArray) {
            if (!typesArray.includes(habit.type)) {
                typesArray.push(habit.type);
            }
        }
        debug(typesArray)


        renderTypesProposition(typesArray); //initial rendering
    })
}

export function getAllTypes() {
    debug(typesArray)
    return typesArray;
}

//AI made
// normalisation et standardisation du texte pour une recherche insensible aux accents/casse
function normalizeSearchText(text) {
    return text
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9\s]/g, "");
}

//AI made
export function searchTypes(search) {
    const input = normalizeSearchText(search);

    const results = typesArray
        .filter(type => normalizeSearchText(type).includes(input))
        .slice(0, 5);

    return results;
}

//AI made
// recherche d'habitudes par nom (texte libre) et par type (correspondance exacte, optionnelle)
export function searchHabits(name, type) {
    const input = normalizeSearchText(name || "");

    return habitArray.filter(habit => {
        const matchesName = normalizeSearchText(habit.name).includes(input);
        const matchesType = !type || habit.type === type;

        return matchesName && matchesType;
    });
}

//AI made
// critères de la recherche affichée dans la table (null = pas de recherche, on affiche tout)
let activeSearch = null;

//AI made
export function setActiveSearch(name, type) {
    activeSearch = { name, type };
}

//AI made
export function clearActiveSearch() {
    activeSearch = null;
}

//AI made
// habitudes à afficher dans la table : résultats de la recherche en cours (relancée pour refléter
// les dernières modifications), sinon toutes les habitudes
export function getVisibleHabits() {
    return activeSearch ? searchHabits(activeSearch.name, activeSearch.type) : habitArray;
}


// ----------------------
// Popup de détail
// ----------------------

//AI made
// Plus longue streak : on rejoue les exécutions dans l'ordre. La série continue tant qu'aucune
// échéance n'a été manquée entre deux exécutions (même règle que hasMissedOccurrence, qui remet
// la streak actuelle à 0), sinon elle repart à 1.
export function getBestStreak (habit) {
    const executions = (habit.executions ?? []).map(Number).sort((a, b) => a - b);

    let best = 0;
    let current = 0;
    let previous = null;

    for (const execution of executions) {
        if (previous === null) {
            current = 1;
        } else {
            // on fait comme si la dernière exécution était `previous` et qu'on était le jour de `execution`
            const missed = hasMissedOccurrence({ ...habit, executions: [previous] }, execution);
            current = missed ? 1 : current + 1;
        }

        best = Math.max(best, current);
        previous = execution;
    }

    // la streak actuelle est stockée à part : la meilleure ne peut pas être plus petite
    return Math.max(best, Number(habit.streak) || 0);
}

//AI made
// Jours affichés dans la grille façon GitHub : `weeks` semaines complètes (lundi -> dimanche),
// la dernière étant la semaine en cours. Renvoie un tableau dans l'ordre de la grille.
export function getExecutionDays (habit, weeks = 42, now = Date.now()) {
    // jours où l'habitude a été faite, sous forme de texte pour les comparer facilement
    const doneDays = new Set(
        (habit.executions ?? []).map(execution => new Date(Number(execution)).toDateString())
    );

    const today = new Date(now);
    today.setHours(0, 0, 0, 0);

    // lundi de la semaine en cours (getDay : 0 = dimanche, 1 = lundi…), puis on recule de weeks - 1 semaines
    const start = new Date(today);
    start.setDate(today.getDate() - ((today.getDay() + 6) % 7) - (weeks - 1) * 7);

    const days = [];

    for (let i = 0; i < weeks * 7; i++) {
        const date = new Date(start);
        date.setDate(start.getDate() + i); // setDate gère le passage au mois suivant

        days.push({
            date: date,
            done: doneDays.has(date.toDateString()),
            isToday: date.getTime() === today.getTime(),
            isFuture: date > today
        });
    }

    return days;
}
//end AI made

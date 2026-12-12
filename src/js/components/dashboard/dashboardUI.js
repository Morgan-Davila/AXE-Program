import {
    safeQuery,
    safeQueryAll,
    safeId
} from "./../../utils/dom.js"

//AI made
import { streakTier } from "./../../utils/format.js";
import { countUp, prefersReducedMotion } from "./../../utils/effects.js";

import { createDebug } from "../../debug.js";

const LOCAL_DEBUG = false;
const debug = createDebug(LOCAL_DEBUG);

debug("Chargement dashboardUI.js");

export const recallPlace = safeQuery(".habits");

// cartes statiques du dashboard (score et jauge)
const scoreDone = safeQuery(".habits__static__score");
const scoreTotal = safeQuery(".habits__static__score--out");
const gaugeCard = safeQuery(".habits__static--gauge");
const gaugeValue = safeQuery(".habits__static__gauge__value");

// met à jour le score (faites / total) et la jauge avec la progression du jour
export function renderTodayScore (doneCount, totalCount) {

    const ratio = totalCount === 0 ? 0 : doneCount / totalCount;

    // padStart : 7 -> "07", pour garder deux chiffres comme dans la maquette
    if (scoreDone) scoreDone.textContent = String(doneCount).padStart(2, "0");
    if (scoreTotal) scoreTotal.textContent = "/" + String(totalCount).padStart(2, "0");

    // la jauge lit --gauge dans le CSS (stroke-dashoffset)
    if (gaugeCard) gaugeCard.style.setProperty("--gauge", ratio);
    if (gaugeValue) gaugeValue.textContent = Math.round(ratio * 100) + "%";

}


// apparition en cascade : chaque carte reçoit sa place dans l'ordre d'affichage (--cell-index),
// que le CSS transforme en délai. La cascade se joue au premier affichage de la page,
// puis seulement quand on la redemande (dépliage de la grille, cf. replayCardsIntro) :
// dans ce cas, seules les cartes qui n'étaient pas déjà à l'écran s'animent.
let cardIndex = 0;
let introDone = false;
let replayIntro = false;
// ids des cartes déjà affichées avant le rendu en cours : elles ne rejouent pas l'apparition
let shownIds = new Set();

// le prochain rendu jouera la cascade sur les cartes qui apparaissent
export function replayCardsIntro () {
    replayIntro = true;
}

// id : celui de l'habitude (la carte « + N » n'en a pas, elle s'anime donc toujours avec la cascade)
function setCardAppearance (card, modifierClass, id) {
    if (introDone || shownIds.has(id)) {
        card.classList.add(modifierClass);
        return;
    }
    card.style.setProperty("--cell-index", cardIndex);
    cardIndex++;
}


export function renderRecalls (dataArray, isDone) {
    for (let data of dataArray) {
        const name = data.name;
        const streak = Number(data.streak);

        const recall = document.createElement("article");
        recall.classList.add("habits__cell");
        if (isDone) recall.classList.add("habits__cell--done");

        // haut : le titre
        const top = document.createElement("div");
        top.classList.add("habits__cell--top");

        const title = document.createElement("p");
        title.classList.add("habits__cell__title");
        title.innerText = name;

        top.appendChild(title);

        // milieu : la description (les anciennes habitudes n'en ont pas)
        const descriptionText = (data.description ?? "").trim();
        let description = null;
        if (descriptionText) {
            description = document.createElement("div");
            description.classList.add("habits__cell--description");
            description.innerText = descriptionText;
        }

        // bas : la série puis la case à cocher
        const bottom = document.createElement("div");
        bottom.classList.add("habits__cell--bottom");

        const streakBox = document.createElement("div");
        streakBox.classList.add("habits__cell__streak");
        //AI made
        streakBox.dataset.tier = streakTier(streak);

        const streakNumber = document.createElement("span");
        streakNumber.classList.add("habits__cell__streak--number");
        streakNumber.innerText = streak;

        const streakText = document.createElement("span");
        streakText.classList.add("habits__cell__streak--text");
        streakText.innerText = "streak";

        streakBox.appendChild(streakNumber);
        streakBox.appendChild(streakText);

        const checkmarkWrapper = document.createElement("div");
        checkmarkWrapper.classList.add("habits__cell__checkmark");

        const label = document.createElement("label");
        label.classList.add("container");

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = isDone;
        checkbox.disabled = isDone;

        const checkmark = document.createElement("div");
        checkmark.classList.add("checkmark");

        label.appendChild(checkbox);
        label.appendChild(checkmark);

        checkmarkWrapper.appendChild(label);

        bottom.appendChild(streakBox);
        bottom.appendChild(checkmarkWrapper);

        recall.appendChild(top);
        if (description) recall.appendChild(description);
        recall.appendChild(bottom);

        recall.dataset.habitId = data.id;
        setCardAppearance(recall, "habits__cell--no-intro", data.id);

        recallPlace?.appendChild(recall);
    }
}


//AI made
// repli de la grille : la carte « Réduire » part en premier, puis les cartes qui vont disparaître
// (celles qui ne sont pas dans keptIds), en cascade inversée (la dernière part en premier).
// Renvoie une Promise résolue quand l'animation est finie : on attend avant de re-rendre.
export function playCardsExit (keptIds) {
    if (!recallPlace) return Promise.resolve();

    const leavingCards = [...recallPlace.querySelectorAll("[data-habit-id]")]
        .filter(card => !keptIds.includes(card.dataset.habitId))
        .reverse();
    const moreCard = recallPlace.querySelector(".habits__more");

    // ordre de départ : « Réduire », puis les cartes de la dernière à la première
    const leaving = moreCard ? [moreCard, ...leavingCards] : leavingCards;

    if (leaving.length === 0 || prefersReducedMotion()) return Promise.resolve();

    leaving.forEach((element, index) => {
        element.style.setProperty("--exit-index", index);
        element.classList.add("habits__leaving");
    });

    return new Promise(resolve => {
        let finished = false;
        const finish = () => {
            if (finished) return;
            finished = true;
            resolve();
        };

        // le dernier de la liste part en dernier : la fin de son animation = la fin de tout
        leaving[leaving.length - 1].addEventListener("animationend", finish, { once: true });
        // filet de sécurité si l'animation ne se déclenche pas
        setTimeout(finish, 1000);
    });
}


// fait passer la zone des cartes de sa hauteur actuelle à celle d'après render(), en douceur.
// render() est appelée tout de suite : on mesure avant et après, puis on anime entre les deux.
// Renvoie une Promise résolue à la fin de l'animation.
export function animateGridHeight (render) {
    if (!recallPlace) {
        render();
        return Promise.resolve();
    }

    const fromHeight = recallPlace.offsetHeight;
    render();
    const toHeight = recallPlace.offsetHeight;

    if (fromHeight === toHeight || prefersReducedMotion()) return Promise.resolve();

    // pendant l'animation, ce qui dépasse de la hauteur en cours est caché
    recallPlace.style.overflow = "hidden";
    // .habits a flex: 1 dans .habits-box (flex en colonne) : la taille vient alors de flex-basis
    // et height est ignorée. On coupe flex le temps de l'animation pour que height compte
    recallPlace.style.flex = "none";

    const animation = recallPlace.animate(
        [{ height: `${fromHeight}px` }, { height: `${toHeight}px` }],
        { duration: 450, easing: "cubic-bezier(0.25, 0.1, 0.25, 1)" }
    );

    return animation.finished.then(() => {
        recallPlace.style.overflow = "";
        recallPlace.style.flex = "";
    });
}


// repli : fait rétrécir la zone jusqu'à la hauteur qu'elle aura une fois repliée, SANS re-rendre
// (les cartes en trop sont encore là, en train de partir en fondu).
// Cette hauteur = le bas de la dernière carte gardée (elle est sur la 2e ligne, comme la carte « + N »).
// Renvoie l'animation (ou null si rien à animer). fill: "forwards" garde la hauteur atteinte
// jusqu'au re-render : endGridShrink() la retire ensuite.
export function shrinkGridTo (keptIds) {
    if (!recallPlace || prefersReducedMotion()) return null;

    const keptCards = [...recallPlace.querySelectorAll("[data-habit-id]")]
        .filter(card => keptIds.includes(card.dataset.habitId));
    const lastKept = keptCards[keptCards.length - 1];
    if (!lastKept) return null;

    const gridStyles = getComputedStyle(recallPlace);
    const gridTop = recallPlace.getBoundingClientRect().top;
    const fromHeight = recallPlace.offsetHeight;
    const toHeight = Math.max(
        parseFloat(gridStyles.minHeight) || 0,
        lastKept.getBoundingClientRect().bottom - gridTop + parseFloat(gridStyles.paddingBottom)
    );

    if (toHeight >= fromHeight) return null;

    // mêmes réglages que animateGridHeight : on coupe flex pour que height compte
    recallPlace.style.overflow = "hidden";
    recallPlace.style.flex = "none";

    return recallPlace.animate(
        [{ height: `${fromHeight}px` }, { height: `${toHeight}px` }],
        { duration: 450, easing: "cubic-bezier(0.25, 0.1, 0.25, 1)", fill: "forwards" }
    );
}


// après le re-render : la zone reprend sa hauteur naturelle (la même que celle atteinte)
export function endGridShrink (animation) {
    if (!animation || !recallPlace) return;

    animation.cancel();
    recallPlace.style.overflow = "";
    recallPlace.style.flex = "";
}
//end AI made


// retire les cartes générées et la carte « + N autres », sans toucher aux cartes statiques
export function clearRecalls () {
    if (replayIntro) {
        // cascade redemandée : on retient les cartes encore à l'écran, avant de les retirer,
        // pour que seules les nouvelles s'animent
        //AI made
        shownIds = new Set([...recallPlace.querySelectorAll("[data-habit-id]")].map(card => card.dataset.habitId));
        //end AI made
        introDone = false;
        replayIntro = false;
    } else if (cardIndex > 0) {
        // des cartes ont déjà été affichées : c'est un re-render, plus de cascade
        introDone = true;
    }
    cardIndex = 0;

    recallPlace?.querySelectorAll(".habits__cell, .habits__more").forEach(element => element.remove());
}


//AI made
// nombre de places pour des cartes d'habitude : les deux premières lignes de la grille,
// moins les cartes statiques (score, jauge) qui y sont déjà
export function getCardCapacity () {
    if (!recallPlace) return 0;

    // la grille est en auto-fill : le nombre de colonnes dépend de la largeur de l'écran.
    // getComputedStyle renvoie les colonnes réelles, ex. "290px 290px 290px 290px"
    const columns = getComputedStyle(recallPlace).gridTemplateColumns.split(" ").length;
    const staticCount = recallPlace.querySelectorAll(".habits__static").length;

    return Math.max(0, columns * 2 - staticCount);
}
//end AI made


// carte « + N autres habitudes » (repliée) ou « Réduire » (dépliée), à la fin de la grille
export function renderMoreCard (hiddenCount, hiddenDoneCount, isExpanded) {
    if (!recallPlace) return;

    const moreCard = document.createElement("button");
    moreCard.type = "button";
    moreCard.classList.add("habits__more");
    moreCard.setAttribute("aria-expanded", String(isExpanded));

    const main = document.createElement("span");
    main.classList.add("habits__more__main");

    const sub = document.createElement("span");
    sub.classList.add("habits__more__sub");

    if (isExpanded) {
        main.innerText = "Réduire";
        sub.innerText = "Revenir à deux lignes";
    } else {
        main.innerText = `+ ${hiddenCount}`;
        const word = hiddenCount > 1 ? "autres habitudes" : "autre habitude";
        sub.innerText = hiddenDoneCount > 0 ? `${word}, dont ${hiddenDoneCount} faite${hiddenDoneCount > 1 ? "s" : ""}` : word;
    }

    moreCard.appendChild(main);
    moreCard.appendChild(sub);
    setCardAppearance(moreCard, "habits__more--no-intro");

    recallPlace.appendChild(moreCard);
}




//AI made
// ---- Effets visuels du redesign : chiffres clés, graphique de la semaine ----

const statDoneToday = safeId("statDoneToday");
const statTotalToday = safeId("statTotalToday");
const statWeekTotal = safeId("statWeekTotal");
const weeklyCanvas = safeId("dashboardWeeklyChart");

let weeklyChart = null;


//AI made
export function renderDashboardStats (doneCount, totalCount, weekTotal) {

    // le chiffre fait aujourd'hui est animé ; le « /total », en petit à côté, est juste écrit
    countUp(statDoneToday, doneCount);
    if (statTotalToday) statTotalToday.textContent = `/${totalCount}`;
    countUp(statWeekTotal, weekTotal);

}


//AI made
// crée le graphique au premier appel, puis se contente de mettre à jour ses données
export function renderWeeklyChart (dailyCounts) {

    if (!weeklyCanvas || !window.Chart) return;

    if (weeklyChart) {
        weeklyChart.data.datasets[0].data = dailyCounts;
        weeklyChart.update();
        return;
    }

    const labels = dailyCounts.map((_, index) => {
        const date = new Date();
        date.setDate(date.getDate() - (dailyCounts.length - 1 - index));

        return date.toLocaleDateString("fr-FR", { weekday: "short" }).replace(".", "");
    });

    const colors = getChartColors();

    weeklyChart = new window.Chart(weeklyCanvas, {
        type: "bar",
        data: {
            labels,
            datasets: [{
                data: dailyCounts,
                backgroundColor: colors.bar,
                borderRadius: 8,
                maxBarThickness: 28
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false }, tooltip: { enabled: true } },
            scales: {
                x: { grid: { display: false }, ticks: { color: colors.text } },
                y: { beginAtZero: true, ticks: { precision: 0, color: colors.text }, grid: { color: colors.grid } }
            }
        }
    });

}


//AI made
// couleurs du graphique lues dans les variables CSS du thème courant (cf. _tokens.scss)
function getChartColors () {
    const rootStyles = getComputedStyle(document.documentElement);
    const read = (name, fallback) => rootStyles.getPropertyValue(name).trim() || fallback;

    return {
        bar: read("--accent", "#2D6A4F"),
        grid: read("--border", "#E2E8E1"),
        text: read("--ink-soft", "#56645B")
    };
}


//AI made
// à appeler après un changement de thème : Chart.js ne suit pas les variables CSS tout seul
export function updateWeeklyChartColors () {

    if (!weeklyChart) return;

    const colors = getChartColors();

    weeklyChart.data.datasets[0].backgroundColor = colors.bar;
    weeklyChart.options.scales.x.ticks.color = colors.text;
    weeklyChart.options.scales.y.ticks.color = colors.text;
    weeklyChart.options.scales.y.grid.color = colors.grid;

    weeklyChart.update();

}


//AI made
// pulsation verte autour de la checkmark d'une carte (ajoutée à côté du .checkmark, jamais dedans)
export function playCheckPulse (habitId) {

    const label = safeQuery(`.habits__cell[data-habit-id="${habitId}"] .container`, recallPlace ?? document);

    if (!label) return;

    const pulse = document.createElement("span");
    pulse.classList.add("checkmark-pulse");
    pulse.addEventListener("animationend", () => pulse.remove(), { once: true });

    label.appendChild(pulse);

    // on laisse le navigateur peindre l'état initial avant de lancer l'animation
    requestAnimationFrame(() => pulse.classList.add("is-active"));

}

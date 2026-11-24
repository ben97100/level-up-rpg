/**
 * Règles du carrousel de cartes (D-05 étape 4), extraites de App.jsx.
 * Fonctions pures : pas de React, pas de son.
 */

/** Cartes de chaque côté du centre : 2 visibles + 1 cachée (pour l'animation d'entrée/sortie). */
export const VISIBLE_RANGE = 3;

/** Distance (en pixels) à glisser pour changer de carte. */
export const SWIPE_THRESHOLD = 100;

/**
 * Cartes affichées autour de la carte sélectionnée (positions -3 à +3).
 * Le carrousel boucle : après la dernière compétence revient la première.
 * `key` reste unique pendant les tours, pour que React anime le déplacement.
 */
export const visibleItems = (selectedIndex, data, range = VISIBLE_RANGE) => {
    const items = [];
    for (let offset = -range; offset <= range; offset++) {
        const key = selectedIndex + offset;
        const dataIndex = ((key % data.length) + data.length) % data.length;
        items.push({ ...data[dataIndex], offset, key });
    }
    return items;
};

/**
 * Sens du glissement : +1 (carte suivante, doigt vers la gauche), -1 (carte précédente)
 * ou 0 (pas assez loin).
 */
export const swipeStep = (startX, clientX, threshold = SWIPE_THRESHOLD) => {
    const diff = startX - clientX;
    if (Math.abs(diff) < threshold) return 0;
    return diff > 0 ? 1 : -1;
};

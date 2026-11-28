/**
 * Hasard injectable (D-12), sur le modèle de l'horloge (ADR 0003).
 *
 * Un générateur de hasard est une fonction qui renvoie un nombre entre 0 (inclus) et 1 (exclu),
 * comme Math.random. Le jeu utilise Math.random ; les tests passent leur propre fonction.
 */

/** Un élément au hasard dans une liste. Liste vide : undefined. */
export const pickRandom = (list, random = Math.random) => list[Math.floor(random() * list.length)];

/** Un entier au hasard entre min et max, bornes incluses. */
export const randomInt = (min, max, random = Math.random) => Math.floor(random() * (max - min + 1)) + min;

/**
 * Hasard rejouable : avec la même graine, toujours la même suite de nombres.
 * Méthode de Park et Miller : on multiplie, puis on garde le reste de la division par un grand nombre premier.
 */
export const createSeededRandom = (seed) => {
    const PRIME = 2147483647;
    let state = seed % PRIME;

    if (state <= 0) state += PRIME - 1; // la graine doit être positive et non nulle
    return () => {
        state = (state * 16807) % PRIME;
        return (state - 1) / (PRIME - 1);
    };
};

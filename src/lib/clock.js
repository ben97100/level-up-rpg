/**
 * Horloge injectable (D-13).
 *
 * Le code qui a besoin de l'heure reçoit une horloge en paramètre (par défaut systemClock)
 * au lieu d'appeler Date.now() lui-même. Les tests passent une fausse horloge :
 *   const fakeClock = { now: () => new Date('2026-11-17T12:00:00Z').getTime() };
 * Pas de réglage global : chaque appelant choisit son horloge.
 */

/** Horloge réelle. Interface : { now() -> millisecondes depuis l'epoch }. */
export const systemClock = {
    now: () => Date.now(),
};

/**
 * Date au format AAAA-MM-JJ, à l'heure locale du joueur (D-81 : avant, en UTC ; à La Réunion, jouer avant 4 h
 * comptait pour la veille).
 * @param {number} ms - Timestamp en millisecondes
 * @returns {string}
 */
export const toDayKey = (ms) => {
    const date = new Date(ms);
    const pad = (n) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

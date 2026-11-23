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
 * Date au format AAAA-MM-JJ, en UTC (comportement historique du jeu).
 * @param {number} ms - Timestamp en millisecondes
 * @returns {string}
 */
export const toDayKey = (ms) => new Date(ms).toISOString().split('T')[0];

/**
 * Règles de l'événement Phantom (D-15), extraites de PhantomEvent.jsx :
 * délai avant la prochaine apparition, côté de départ, lecture de l'heure sauvegardée.
 * Fonctions pures : pas de React, pas de minuterie, pas de stockage ; l'heure et le hasard sont passés en paramètres.
 */

/** Attente minimale entre deux apparitions. */
export const MIN_COOLDOWN_MS = 5 * 60 * 1000;
/** Le hasard ajoute jusqu'à (MAX - MIN) d'attente en plus. */
export const MAX_COOLDOWN_MS = 10 * 60 * 1000;
/** Durée de la traversée de l'écran (assez lente pour qu'un enfant puisse cliquer). */
export const FLIGHT_DURATION_MS = 8000;

/**
 * Heure de la dernière apparition, depuis le texte sauvegardé (null si jamais apparu → 0).
 * Un texte illisible donne NaN, et le Phantom apparaît alors tout de suite (comportement figé, D-33).
 */
export const readLastSpawn = (raw) => parseInt(raw || '0', 10);

/**
 * Délai avant la prochaine apparition, en ms : la fin des 5 minutes d'attente si elles ne sont pas écoulées,
 * plus de 0 à 5 minutes tirées au hasard (un seul tirage).
 */
export const nextSpawnDelay = ({ now, lastSpawn, random }) => {
    const timeSinceLastSpawn = now - lastSpawn;
    const extra = random() * (MAX_COOLDOWN_MS - MIN_COOLDOWN_MS);
    if (timeSinceLastSpawn >= MIN_COOLDOWN_MS) return extra;
    return MIN_COOLDOWN_MS - timeSinceLastSpawn + extra;
};

/** Le Phantom part-il de la gauche ? (un tirage : plus de 0.5 → gauche) */
export const startsFromLeft = (random) => random() > 0.5;

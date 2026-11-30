/**
 * Règles du mini-jeu Simon / Patterns (D-06 étape 2), extraites de SkillCard.jsx :
 * axolotls selon la difficulté, tirage des couleurs, séquence suivante, tempo, dégâts, position en cercle.
 * Fonctions pures, hasard injectable (D-12), appelé exactement comme l'ancien code.
 */
import { DIFFICULTY_CONTENT, BASE_ASSETS } from '../constants/gameData';

export const MAX_TEMPO_DELAY = 800; // tempo le plus lent (difficulté 1, manche 1)
export const MIN_TEMPO_DELAY = 200; // tempo le plus rapide (difficulté 7, toujours)
const DEFAULT_AXOLOTL_COUNT = 2;
const CIRCLE_CENTER = 120; // px (cercle de 240 px)
const CIRCLE_RADIUS = 85; // px
const HALF_AXOLOTL = 40; // px (axolotl de 80 px)

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const lerp = (start, end, t) => start + (end - start) * clamp(t, 0, 1);

/** Nombre d'axolotls et mode « séquence entièrement nouvelle » selon la difficulté. */
export const simonSettings = (difficulty) => {
    const config = DIFFICULTY_CONTENT.patterns[difficulty] || DIFFICULTY_CONTENT.patterns[1];
    return {
        axolotlCount: config.axolotlCount || DEFAULT_AXOLOTL_COUNT,
        resetSequence: config.resetSequence || false,
    };
};

/** Les `count` premières couleurs d'axolotl (au plus 8). */
export const axolotlColors = (count) => {
    const all = Object.keys(BASE_ASSETS.axolotls);
    return all.slice(0, Math.min(count, all.length));
};

/** Une couleur tirée au sort. */
export const randomColor = (colors, random = Math.random) => colors[Math.floor(random() * colors.length)];

/**
 * Séquence de la manche suivante : un axolotl de plus ; en mode `resetSequence` (difficulté 7),
 * une séquence entièrement nouvelle, plus longue d'un axolotl.
 */
export const nextSequence = (sequence, colors, resetSequence, random = Math.random) => {
    if (!resetSequence) return [...sequence, randomColor(colors, random)];
    const fresh = [];
    for (let i = 0; i < sequence.length + 1; i++) fresh.push(randomColor(colors, random));
    return fresh;
};

/** Dégâts d'une manche réussie : arrondi de (manches × 1,5). */
export const roundDamage = (rounds) => Math.round(rounds * 1.5);

/**
 * Tempo de la séquence montrée : durée allumée (onDelay) et éteinte (offDelay), en ms.
 * La difficulté règle la vitesse de départ et le nombre de manches pour atteindre le plus rapide.
 */
export const getTempoDelays = (completedRounds, difficulty) => {
    const round = completedRounds + 1;
    const startingDelay = lerp(MAX_TEMPO_DELAY, MIN_TEMPO_DELAY, (difficulty - 1) / 6); // 800 ms → 200 ms
    const maxRunwayRounds = lerp(10, 1, (difficulty - 1) / 6); // ~10 manches → 1 manche
    const runwayProgress = maxRunwayRounds > 1 ? (round - 1) / (maxRunwayRounds - 1) : 1;
    const onDelay = clamp(lerp(startingDelay, MIN_TEMPO_DELAY, runwayProgress), MIN_TEMPO_DELAY, MAX_TEMPO_DELAY);
    const offDelay = Math.max(100, Math.round(onDelay * 0.35)); // ~35 % du temps allumé, au moins 100 ms
    return { onDelay, offDelay };
};

/** Position (px) de l'axolotl n° `index` sur un cercle de `count` axolotls, le 1er en haut. */
export const axolotlPosition = (index, count) => {
    const anglePerAxolotl = 360 / count;
    const angle = (index * anglePerAxolotl - 90) * (Math.PI / 180);
    return {
        x: CIRCLE_CENTER + CIRCLE_RADIUS * Math.cos(angle) - HALF_AXOLOTL,
        y: CIRCLE_CENTER + CIRCLE_RADIUS * Math.sin(angle) - HALF_AXOLOTL,
    };
};

// Note jouée par chaque axolotl (son toujours le même pour une couleur).
const AXOLOTL_NOTES = {
    Pink: 'c4',
    Cyan: 'd4',
    Gold: 'e4',
    Brown: 'f4',
    Blue: 'g4',
    Red: 'a4',
    Green: 'b4',
    Black: 'g5',
};

/** Fichier de la note d'un axolotl, ou null si la couleur n'a pas de note. */
export const axolotlNoteFile = (color) =>
    AXOLOTL_NOTES[color] ? `assets/sounds/axolotl/${AXOLOTL_NOTES[color]}.mp3` : null;

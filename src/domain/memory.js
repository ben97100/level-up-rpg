/**
 * Règles du mini-jeu Memory (D-06 étape 1), extraites de SkillCard.jsx :
 * réglages selon la difficulté, création et mélange du jeu de cartes, paire trouvée.
 * Fonctions pures, hasard injectable (D-12). Le mélange appelle le hasard exactement
 * comme l'ancien code (même nombre de tirages, même ordre).
 */
import { DIFFICULTY_CONTENT, FRIENDLY_MOBS } from '../constants/gameData';

const DEFAULT_PAIRS = 3;
const DEFAULT_GRID_COLS = 4;

/** Nombre de paires et de colonnes de la grille selon la difficulté (difficulté inconnue : celle de 1). */
export const memorySettings = (difficulty) => {
    const config = DIFFICULTY_CONTENT.memory[difficulty] || DIFFICULTY_CONTENT.memory[1];
    return { pairs: config.pairs || DEFAULT_PAIRS, gridCols: config.gridCols || DEFAULT_GRID_COLS };
};

// Mélange (tri au hasard), comme l'ancien code.
const shuffle = (list, random) => [...list].sort(() => random() - 0.5);

/**
 * Jeu de cartes : `pairs` mobs amis tirés au sort, chacun en double, mélangés.
 * @returns {{ id: number, color: string, img: string }[]} color : nom du mob (identifie la paire)
 */
export const createMemoryDeck = (pairs, random = Math.random) => {
    const selectedMobs = shuffle(Object.keys(FRIENDLY_MOBS), random).slice(0, pairs);
    const deck = shuffle([...selectedMobs, ...selectedMobs], random);
    return deck.map((mobKey, i) => ({ id: i, color: mobKey, img: FRIENDLY_MOBS[mobKey] }));
};

/** Les deux cartes retournées forment-elles une paire ? */
export const isMatch = (cards, [first, second]) => cards[first].color === cards[second].color;

/**
 * Registre des composants de mini-jeu (D-06 étape 6) : nom du jeu → composant affiché en combat.
 * Les règles de chaque jeu sont dans src/domain/games.js. Ajouter un jeu : voir docs/guides/AJOUTER_UN_JEU.md.
 */
import {
    ReadingBattle,
    MathBattle,
    WritingBattle,
    CleaningBattle,
    MemoryBattle,
    SimonBattle,
    TriviaBattle,
} from './battles';

export const GAME_COMPONENTS = {
    reading: ReadingBattle,
    math: MathBattle,
    writing: WritingBattle,
    cleaning: CleaningBattle,
    memory: MemoryBattle,
    patterns: SimonBattle,
    trivia: TriviaBattle,
};

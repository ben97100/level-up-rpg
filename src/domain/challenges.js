/**
 * Questions des combats (D-05 étape 7), extraites de App.jsx (generateChallenge, startBattle).
 * Fonctions pures, hasard injectable (D-12) : pas de React, pas de son.
 */
import { generateMathProblem, getReadingWord, getWordForDifficulty, getEncounterType } from '../utils/gameUtils';

const DEFAULT_DIFFICULTY = 1;
const MAX_DIFFICULTY = 7;

// Mini-jeux sans question à générer : la carte gère la partie (SkillCard).
const FIXED_CHALLENGES = {
    patterns: { type: 'patterns', question: 'Simon Says!', answer: 'WIN' },
    memory: { type: 'memory', question: 'Find Pairs!', answer: 'WIN' },
};
const MANUAL_CHALLENGE = { type: 'manual', question: 'Task Complete?', answer: 'yes' }; // Cleaning et autres

/** Question d'un combat selon le type de mini-jeu et la difficulté. */
export const createChallenge = (type, difficulty, random = Math.random) => {
    if (type === 'math') return generateMathProblem(difficulty, random);
    if (type === 'reading') {
        const word = getReadingWord(difficulty, random);
        return { type, question: word, answer: word };
    }
    if (type === 'writing') {
        const wordData = getWordForDifficulty(difficulty, random);
        return {
            type,
            question: 'Spell it!',
            answer: wordData.displayName.toUpperCase(), // gère les noms en plusieurs mots
            images: [wordData.image],
            displayName: wordData.displayName,
        };
    }
    return { ...(FIXED_CHALLENGES[type] || MANUAL_CHALLENGE) };
};

/**
 * Difficulté des questions pour tout le combat : celle de la compétence,
 * +1 contre un mini-boss (plafonnée à 7).
 */
export const battleDifficultyFor = (skill) => {
    const difficulty = skill.difficulty || DEFAULT_DIFFICULTY;
    return getEncounterType(skill.level) === 'miniboss' ? Math.min(MAX_DIFFICULTY, difficulty + 1) : difficulty;
};

/** Texte affiché dans la case de la question (sans le préfixe « Write: ») ; pas de question : texte vide. */
export const questionText = (challenge) => challenge?.question.replace('Write: ', '') || '';

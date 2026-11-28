/**
 * Questions des combats (D-05 étape 7), extraites de App.jsx (generateChallenge, startBattle).
 * Fonctions pures, hasard injectable (D-12) : pas de React, pas de son.
 */
import { generateMathProblem, getReadingWord, getWordForDifficulty, getEncounterType } from '../utils/gameUtils';
import { fixedChallengeFor } from './games';

const DEFAULT_DIFFICULTY = 1;
const MAX_DIFFICULTY = 7;

// Mini-jeux sans question à générer (Memory, Simon) : question fixe de leur fiche (src/domain/games.js).
export const MANUAL_CHALLENGE = { type: 'manual', question: 'Task Complete?', answer: 'yes' }; // Cleaning et autres

/**
 * Question d'un combat selon le type de mini-jeu et la difficulté.
 * D-23 : `words` = mots de la langue du joueur (src/i18n/locales/, partie `words`) ; absent : les mots anglais.
 */
export const createChallenge = (type, difficulty, random = Math.random, words = undefined) => {
    if (type === 'math') return generateMathProblem(difficulty, random);
    if (type === 'reading') {
        const word = getReadingWord(difficulty, random, words);
        return { type, question: word, answer: word };
    }
    if (type === 'writing') {
        const wordData = getWordForDifficulty(difficulty, random, words?.writingNames);
        return {
            type,
            question: 'Spell it!',
            answer: wordData.displayName.toUpperCase(), // gère les noms en plusieurs mots
            images: [wordData.image],
            displayName: wordData.displayName,
        };
    }
    return { ...(fixedChallengeFor(type) || MANUAL_CHALLENGE) };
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

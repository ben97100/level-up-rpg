/**
 * Tests unitaires de src/domain/challenges.js (D-05 étape 7).
 * Fonctions pures : on les appelle directement, sans afficher le jeu.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { createChallenge, battleDifficultyFor, questionText } from '../../../domain/challenges';
import { generateMathProblem, getReadingWord, getWordForDifficulty } from '../../../domain/gameUtils';

const zero = () => 0;

afterEach(() => vi.restoreAllMocks());

describe('createChallenge', () => {
    it('math : un calcul selon la difficulté et le hasard reçus', () => {
        expect(createChallenge('math', 7, zero)).toEqual(generateMathProblem(7, zero));
    });

    it('lecture : le mot est la question et la réponse', () => {
        const word = getReadingWord(2, zero);
        expect(createChallenge('reading', 2, zero)).toEqual({ type: 'reading', question: word, answer: word });
    });

    it('écriture : réponse en majuscules, image et nom affiché', () => {
        const word = getWordForDifficulty(3, zero);
        expect(createChallenge('writing', 3, zero)).toEqual({
            type: 'writing',
            question: 'Spell it!',
            answer: word.displayName.toUpperCase(),
            images: [word.image],
            displayName: word.displayName,
        });
    });

    it.each([
        ['patterns', { type: 'patterns', question: 'Simon Says!', answer: 'WIN' }],
        ['memory', { type: 'memory', question: 'Find Pairs!', answer: 'WIN' }],
        ['manual', { type: 'manual', question: 'Task Complete?', answer: 'yes' }],
        ['inconnu', { type: 'manual', question: 'Task Complete?', answer: 'yes' }],
    ])('%s : question fixe', (type, expected) => {
        expect(createChallenge(type, 1)).toEqual(expected);
    });

    it('question fixe : un nouvel objet à chaque fois', () => {
        const first = createChallenge('memory', 1);
        first.answer = 'X';
        expect(createChallenge('memory', 1).answer).toBe('WIN');
    });

    it('utilise Math.random par défaut', () => {
        vi.spyOn(Math, 'random').mockReturnValue(0);
        expect(createChallenge('math', 1)).toEqual(generateMathProblem(1, zero));
    });
});

describe('battleDifficultyFor', () => {
    it.each([
        [{ level: 1, difficulty: 3 }, 3],
        [{ level: 1 }, 1], // difficulté absente
        [{ level: 10, difficulty: 1 }, 2], // mini-boss : +1
        [{ level: 30, difficulty: 6 }, 7], // mini-boss du cycle suivant
        [{ level: 10, difficulty: 7 }, 7], // plafond
        [{ level: 20, difficulty: 2 }, 2], // boss : normal
    ])('%o → %i', (skill, expected) => {
        expect(battleDifficultyFor(skill)).toBe(expected);
    });
});

describe('questionText', () => {
    it('texte de la question, sans le préfixe « Write: » ; pas de question : vide', () => {
        expect(questionText({ question: '5 + 7' })).toBe('5 + 7');
        expect(questionText({ question: 'Write: DOG' })).toBe('DOG');
        expect(questionText(null)).toBe('');
    });
});

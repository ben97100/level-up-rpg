/**
 * Injection du hasard (D-12) : une fonction de hasard passée en paramètre est bien utilisée,
 * sans toucher à Math.random. Tests classiques du nouveau code, pas de la caractérisation.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { getRandomAura } from '../../../domain/mobDisplayUtils';
import { createSeededRandom } from '../../../lib/rng';
import {
    HOSTILE_MOBS,
    FRIENDLY_MOBS,
    MINIBOSS_MOBS,
    BOSS_MOBS,
    FUNNY_LONG_WORDS,
    DIFFICULTY_CONTENT,
    WRITING_DIFFICULTY_POOLS,
} from '../../../constants/gameData';
import {
    getRandomMob,
    getRandomFriendlyMob,
    getRandomMiniboss,
    getRandomBoss,
    getMobForSkill,
    getReadingWord,
    generateMathProblem,
    getWordForDifficulty,
    getItemsForLength,
} from '../../../domain/gameUtils';

// Faux hasard : renvoie les valeurs données, dans l'ordre, en boucle.
const fakeRandom = (...values) => {
    let i = 0;
    return () => values[i++ % values.length];
};
const first = (obj) => Object.keys(obj)[0];

// Dans ce fichier, Math.random ne doit jamais être appelé : tout passe par le hasard injecté.
let mathRandom;
beforeEach(() => {
    mathRandom = vi.spyOn(Math, 'random');
});
afterEach(() => {
    expect(mathRandom).not.toHaveBeenCalled();
    vi.restoreAllMocks();
});

describe('gameUtils avec un hasard injecté', () => {
    it('mobs, mini-boss et boss', () => {
        expect(getRandomMob(null, fakeRandom(0))).toBe(first(HOSTILE_MOBS));
        expect(getRandomFriendlyMob(fakeRandom(0))).toBe(first(FRIENDLY_MOBS));
        expect(getRandomMiniboss(fakeRandom(0))).toBe(first(MINIBOSS_MOBS));
        expect(getRandomBoss(fakeRandom(0))).toBe(first(BOSS_MOBS));
    });

    it('getMobForSkill transmet le hasard à chaque type de rencontre', () => {
        const zero = fakeRandom(0);
        expect(getMobForSkill({ id: 'memory' }, { level: 1 }, zero)).toBe(first(FRIENDLY_MOBS));
        expect(getMobForSkill({ id: 'math' }, { level: 20 }, zero)).toBe(first(BOSS_MOBS));
        expect(getMobForSkill({ id: 'math' }, { level: 10 }, zero)).toBe(first(MINIBOSS_MOBS));
        expect(getMobForSkill({ id: 'math' }, { level: 1 }, zero)).toBe(first(HOSTILE_MOBS));
        expect(getMobForSkill({ id: 'other' }, { level: 1 }, zero)).toBe(first(HOSTILE_MOBS));
    });

    it('mots de lecture et d’écriture', () => {
        expect(getReadingWord(7, fakeRandom(0))).toBe(FUNNY_LONG_WORDS[0]);
        expect(getReadingWord(1, fakeRandom(0))).toEqual(expect.any(String));
        expect(getWordForDifficulty(1, fakeRandom(0)).word).toEqual(expect.any(String));
        expect(getItemsForLength(5, fakeRandom(0)).combinedAnswer).toHaveLength(5);
    });

    it('calculs : chaque opération utilise le hasard injecté', () => {
        // difficultés 1 à 5 avec plusieurs premiers tirages pour passer par +, -, × et ÷
        for (let difficulty = 1; difficulty <= 7; difficulty++) {
            for (const start of [0, 0.3, 0.6, 0.9]) {
                const problem = generateMathProblem(difficulty, fakeRandom(start, 0.5));
                expect(problem.type).toBe('math');
                expect(problem.answer).toEqual(expect.any(String));
            }
        }
    });

    it('cas de secours : opération inconnue -> addition de deux nombres entre 1 et 9', () => {
        // Mêmes valeurs que l'ancienne formule Math.floor(r * 9) + 1 : r = 0 -> 1, r = 0.999 -> 9.
        const original = DIFFICULTY_CONTENT.math[1].operations;
        DIFFICULTY_CONTENT.math[1].operations = ['?'];
        try {
            expect(generateMathProblem(1, fakeRandom(0, 0, 0.999))).toEqual({
                type: 'math',
                question: '1 + 9 = ?',
                answer: '10',
            });
        } finally {
            DIFFICULTY_CONTENT.math[1].operations = original;
        }
    });

    it('cas de secours : difficulté sans pool (0) -> pool de la difficulté 1', () => {
        expect(getWordForDifficulty(0, fakeRandom(0)).word).toBe(WRITING_DIFFICULTY_POOLS[1][0].word.toUpperCase());
    });

    it('même graine : même calcul', () => {
        const a = generateMathProblem(4, createSeededRandom(2026));
        const b = generateMathProblem(4, createSeededRandom(2026));
        expect(b).toEqual(a);
    });
});

describe('getRandomAura avec un hasard injecté', () => {
    it('utilise la fonction passée en paramètre, pas Math.random', () => {
        expect(getRandomAura(() => 0)).toBe('rainbow');
        expect(getRandomAura(() => 0.999)).toBe('nature');
    });

    it('même graine : même aura', () => {
        expect(getRandomAura(createSeededRandom(42))).toBe(getRandomAura(createSeededRandom(42)));
    });
});

/**
 * Outil : Vitest (pas Jest). Lancé par `npm test` / `npm run test:coverage`.
 * Type : tests unitaires de caractérisation de gameUtils.js.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { HOSTILE_MOBS, FUNNY_LONG_WORDS, WRITING_DIFFICULTY_POOLS } from '../../../constants/gameData';
import {
    getDifficultyMultiplier,
    calculateDamage,
    calculateMobHealth,
    getExpectedDifficulty,
    calculateXPReward,
    calculateXPToLevel,
    getEncounterType,
    getMobForSkill,
    getReadingWord,
    generateMathProblem,
    getWordForDifficulty,
    getRandomMob,
} from '../../../domain/gameUtils';
import { createSeededRandom } from '../../../lib/rng';

afterEach(() => {
    vi.restoreAllMocks();
});

// Evaluate a displayed problem such as "(8 - 3) × 2" with the same operator
// symbols the game uses, so we can check every hard-coded answer.
const evaluateQuestion = (question) => {
    const expression = question
        .replace(/ = \?$/, '')
        .replace(/×/g, '*')
        .replace(/÷/g, '/');
    return String(Function(`"use strict"; return (${expression});`)());
};

describe('difficulty scaling', () => {
    it('multiplies by 3 per difficulty step', () => {
        expect(getDifficultyMultiplier(1)).toBe(1);
        expect(getDifficultyMultiplier(2)).toBe(3);
        expect(getDifficultyMultiplier(3)).toBe(9);
        expect(getDifficultyMultiplier(7)).toBe(729);
    });

    it('keeps damage independent of player level (5 hits per mob)', () => {
        expect(calculateDamage(1, 1)).toBe(12);
        expect(calculateDamage(150, 1)).toBe(12);
        expect(calculateDamage(1, 2)).toBe(36);
    });

    it('sets mob health to 5 times the damage at the same difficulty', () => {
        for (const difficulty of [1, 2, 3, 7]) {
            expect(calculateMobHealth(difficulty)).toBe(5 * calculateDamage(1, difficulty));
        }
        expect(calculateMobHealth(1)).toBe(60);
        expect(calculateMobHealth(2)).toBe(180);
    });

    it('computes the expected difficulty every 20 levels, capped at 7', () => {
        expect(getExpectedDifficulty(1)).toBe(1);
        expect(getExpectedDifficulty(20)).toBe(1);
        expect(getExpectedDifficulty(21)).toBe(2);
        expect(getExpectedDifficulty(140)).toBe(7);
        expect(getExpectedDifficulty(500)).toBe(7);
    });
});

describe('XP', () => {
    it('uses the base formula when no player level is given', () => {
        expect(calculateXPReward(1)).toBe(100);
        expect(calculateXPReward(2)).toBe(300);
        expect(calculateXPToLevel(1)).toBe(100);
        expect(calculateXPToLevel(2)).toBe(300);
    });

    it('scales the reward with player level at expected difficulty', () => {
        // 100 * 1.035^(level - 1), floored
        expect(calculateXPReward(1, 1)).toBe(100);
        expect(calculateXPReward(1, 2)).toBe(103);
        expect(calculateXPReward(1, 11)).toBe(141);
    });

    it('gives the full reward at or above expected difficulty', () => {
        // Level 21 expects difficulty 2, so difficulty 2 and 3 are not penalised
        expect(calculateXPReward(2, 21)).toBe(596);
        expect(calculateXPReward(3, 21)).toBe(1790);
    });

    it('penalises playing below expected difficulty', () => {
        // Level 21 expects difficulty 2: playing difficulty 1 keeps 30% of the reward
        expect(calculateXPReward(1, 21)).toBe(59);
    });

    it('requires XP to level that matches one kill at expected difficulty', () => {
        expect(calculateXPToLevel(1, 1)).toBe(100);
        expect(calculateXPToLevel(2, 21)).toBe(596);
    });
});

describe('encounter cycle', () => {
    it('places a miniboss at level 10 and a boss at level 20, repeating every 20 levels', () => {
        expect(getEncounterType(1)).toBe('hostile');
        expect(getEncounterType(9)).toBe('hostile');
        expect(getEncounterType(10)).toBe('miniboss');
        expect(getEncounterType(20)).toBe('boss');
        expect(getEncounterType(21)).toBe('hostile');
        expect(getEncounterType(30)).toBe('miniboss');
        expect(getEncounterType(40)).toBe('boss');
    });

    it('returns the stored boss for a boss level, so it does not change on re-render', () => {
        const skill = { level: 20, currentBoss: 'Wither' };
        expect(getMobForSkill({ id: 'reading' }, skill)).toBe('Wither');
    });

    it('returns the stored miniboss for a miniboss level', () => {
        const skill = { level: 10, currentMiniboss: 'Wither Skeleton' };
        expect(getMobForSkill({ id: 'math' }, skill)).toBe('Wither Skeleton');
    });
});

describe('getMobForSkill', () => {
    it('gives cleaning its chest sequence (Ender Chest, Shulker Box, then standard chests)', () => {
        expect(getMobForSkill({ id: 'cleaning' }, { level: 20 })).toBe('Ender Chest');
        expect(getMobForSkill({ id: 'cleaning' }, { level: 5 })).toBe('Shulker Box');
    });

    it('returns the stored mob for each combat skill at hostile levels', () => {
        expect(getMobForSkill({ id: 'reading' }, { level: 2, readingMob: 'Zombie' })).toBe('Zombie');
        expect(getMobForSkill({ id: 'math' }, { level: 2, mathMob: 'Creeper' })).toBe('Creeper');
        expect(getMobForSkill({ id: 'writing' }, { level: 2, writingMob: 'Spider' })).toBe('Spider');
        expect(getMobForSkill({ id: 'patterns' }, { level: 2, patternMob: 'Skeleton' })).toBe('Skeleton');
    });

    it('keeps the current mob for other skills when it is a valid hostile mob', () => {
        const hostile = Object.keys(HOSTILE_MOBS)[0];
        expect(getMobForSkill({ id: 'unknown' }, { level: 2, currentMob: hostile })).toBe(hostile);
    });
});

describe('getRandomMob', () => {
    it('never returns the excluded mob', () => {
        const excluded = Object.keys(HOSTILE_MOBS)[0];
        for (let i = 0; i < 50; i++) {
            expect(getRandomMob(excluded)).not.toBe(excluded);
        }
    });

    it('returns a hostile mob key', () => {
        expect(Object.keys(HOSTILE_MOBS)).toContain(getRandomMob(null));
    });
});

describe('reading words', () => {
    it('returns a funny long word at difficulty 7', () => {
        expect(FUNNY_LONG_WORDS).toContain(getReadingWord(7));
    });

    it('returns a non-empty word at difficulties 1-6', () => {
        for (let difficulty = 1; difficulty <= 6; difficulty++) {
            expect(getReadingWord(difficulty)).toEqual(expect.any(String));
            expect(getReadingWord(difficulty).length).toBeGreaterThan(0);
        }
    });
});

describe('math problems', () => {
    it('produces standard addition problems in the configured range at difficulty 1', () => {
        vi.spyOn(Math, 'random').mockReturnValue(0);
        const problem = generateMathProblem(1);
        expect(problem.type).toBe('math');
        expect(problem.question).toMatch(/^\d+ [+\-×÷] \d+ = \?$/);
        expect(evaluateQuestion(problem.question)).toBe(problem.answer);
    });

    it('subtraction answers match the displayed expression', () => {
        for (let difficulty = 3; difficulty <= 5; difficulty++) {
            for (let i = 0; i < 200; i++) {
                const problem = generateMathProblem(difficulty);
                expect(evaluateQuestion(problem.question)).toBe(problem.answer);
            }
        }
    });

    // D-27 (corrigé, test modifié avec accord) : la plage [0, 20] permet a = 0 ; avant, b était forcé à 1
    // et le jeu posait « 0 - 1 = ? » (réponse -1), figé ici par un it.fails. Désormais b = 0 : « 0 - 0 = ? ».
    it('a = 0 : « 0 - 0 = ? », jamais de réponse négative (D-27)', () => {
        // 1st call picks the operation ('-' at index 1), 2nd call gives a = 0
        vi.spyOn(Math, 'random').mockReturnValueOnce(0.5).mockReturnValueOnce(0).mockReturnValue(0);
        const problem = generateMathProblem(3);
        expect(problem.question).toBe('0 - 0 = ?');
        expect(problem.answer).toBe('0');
    });

    it('produces clean divisions (integer answers)', () => {
        for (let i = 0; i < 200; i++) {
            const problem = generateMathProblem(5);
            expect(Number.isInteger(Number(problem.answer))).toBe(true);
            expect(evaluateQuestion(problem.question)).toBe(problem.answer);
        }
    });

    it('gives correct answers to every PEMDAS problem at difficulty 6', () => {
        const seen = new Set();
        for (let r = 0; r < 1; r += 0.001) {
            vi.spyOn(Math, 'random').mockReturnValue(r);
            const problem = generateMathProblem(6);
            expect(problem.isPemdas).toBe(true);
            seen.add(problem.question);
            expect(evaluateQuestion(problem.question)).toBe(problem.answer);
            vi.restoreAllMocks();
        }
        expect(seen.size).toBeGreaterThan(1);
    });

    it('gives correct answers to every nightmare problem at difficulty 7', () => {
        const seen = new Set();
        for (let r = 0; r < 1; r += 0.001) {
            vi.spyOn(Math, 'random').mockReturnValue(r);
            const problem = generateMathProblem(7);
            expect(problem.isNightmare).toBe(true);
            seen.add(problem.question);
            expect(evaluateQuestion(problem.question)).toBe(problem.answer);
            vi.restoreAllMocks();
        }
        expect(seen.size).toBeGreaterThan(1);
    });
});

// D-27 (caractérisation, avant correctif) : fige les soustractions qui ne posent pas problème (a de 1 à 20).
// Le correctif ne doit changer que le cas a = 0 : ce test ne doit pas être modifié.
describe('math problems : soustractions avec a de 1 à 20 (D-27)', () => {
    // Tirage qui choisit « - » dans la liste des opérations de chaque difficulté.
    const SUBTRACTION_DRAW = { 3: 0.5, 4: 0.5, 5: 0.3 };
    // Tirages de b : le plus petit (1), le milieu, le plus grand (a).
    const B_DRAWS = [
        { draw: 0, b: () => 1 },
        { draw: 0.5, b: (a) => Math.floor(a / 2) + 1 },
        { draw: 0.999, b: (a) => a },
    ];
    /** Hasard qui rend les valeurs données dans l'ordre. */
    const sequence = (...values) => {
        let index = 0;
        return () => values[index++];
    };
    const A_VALUES = Array.from({ length: 20 }, (_, index) => index + 1);

    it.each([3, 4, 5])('difficulté %i : « a - b » avec b entre 1 et a, réponse a - b', (difficulty) => {
        for (const a of A_VALUES) {
            for (const { draw, b } of B_DRAWS) {
                const random = sequence(SUBTRACTION_DRAW[difficulty], (a + 0.5) / 21, draw);
                expect(generateMathProblem(difficulty, random)).toEqual({
                    type: 'math',
                    question: `${a} - ${b(a)} = ?`,
                    answer: String(a - b(a)),
                });
            }
        }
    });

    it('2 000 calculs au hasard (difficultés 3 à 5) : aucune réponse négative (D-27, régression)', () => {
        const random = createSeededRandom(27);
        for (let i = 0; i < 2000; i++) {
            const problem = generateMathProblem(3 + (i % 3), random);
            expect(Number(problem.answer)).toBeGreaterThanOrEqual(0);
        }
    });
});

describe('writing words', () => {
    it('returns an upper-case word from the difficulty pool', () => {
        for (let difficulty = 1; difficulty <= 7; difficulty++) {
            const item = getWordForDifficulty(difficulty);
            const pool = WRITING_DIFFICULTY_POOLS[Math.min(difficulty, 5)];
            expect(item.word).toBe(item.word.toUpperCase());
            expect(pool.map((p) => p.word.toUpperCase())).toContain(item.word);
        }
    });
});

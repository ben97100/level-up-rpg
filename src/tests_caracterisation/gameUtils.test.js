/**
 * Outil : Vitest (pas Jest). Lancé par `npm test` / `npm run test:coverage`.
 * Type : tests unitaires de caractérisation de gameUtils.js.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { HOSTILE_MOBS, FUNNY_LONG_WORDS, WRITING_DIFFICULTY_POOLS } from '../constants/gameData';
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
} from '../utils/gameUtils';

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

    // KNOWN BUG (characterization): the range [0, 20] lets a = 0, then b is forced to 1,
    // so the expression becomes "0 - 1 = ?" with answer -1. it.fails documents the bug:
    // it passes while the bug exists and fails once it is fixed (then remove .fails).
    it.fails('KNOWN BUG: subtraction never produces a negative answer (a = 0 gives -1)', () => {
        // 1st call picks the operation ('-' at index 1), 2nd call gives a = 0
        vi.spyOn(Math, 'random').mockReturnValueOnce(0.5).mockReturnValueOnce(0).mockReturnValue(0);
        const problem = generateMathProblem(3);
        expect(problem.question).toBe('0 - 1 = ?');
        expect(Number(problem.answer)).toBeGreaterThanOrEqual(0);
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

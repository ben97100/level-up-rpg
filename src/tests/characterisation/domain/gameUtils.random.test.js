/**
 * Caractérisation des tirages au sort (D-12), avant de rendre le hasard injectable.
 * Math.random est remplacé par une suite de valeurs connue : on fige QUELLE valeur est choisie
 * et COMBIEN de tirages chaque fonction consomme. Un refactoring qui change l'un ou l'autre casse ces tests.
 * Ils ne doivent pas être modifiés pendant le refactoring.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import {
    HOSTILE_MOBS,
    FRIENDLY_MOBS,
    MINIBOSS_MOBS,
    BOSS_MOBS,
    FUNNY_LONG_WORDS,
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
import { getRandomAura } from '../../../domain/mobDisplayUtils';

// Math.random renvoie les valeurs données, dans l'ordre, en boucle. Renvoie l'espion pour compter les tirages.
const mockRandom = (...values) => {
    let i = 0;
    return vi.spyOn(Math, 'random').mockImplementation(() => values[i++ % values.length]);
};

const first = (obj) => Object.keys(obj)[0];
const last = (obj) => Object.keys(obj).at(-1);

afterEach(() => vi.restoreAllMocks());

describe('choix dans une liste : 0 donne le premier, 0.999 le dernier, 1 tirage', () => {
    it.each([
        ['getRandomFriendlyMob', getRandomFriendlyMob, FRIENDLY_MOBS],
        ['getRandomMiniboss', getRandomMiniboss, MINIBOSS_MOBS],
        ['getRandomBoss', getRandomBoss, BOSS_MOBS],
    ])('%s', (_name, pick, mobs) => {
        const spy = mockRandom(0);
        expect(pick()).toBe(first(mobs));
        expect(spy).toHaveBeenCalledTimes(1);

        mockRandom(0.999);
        expect(pick()).toBe(last(mobs));
    });

    it('getRandomMob choisit dans la liste privée du mob exclu', () => {
        const pool = Object.keys(HOSTILE_MOBS).filter((m) => m !== first(HOSTILE_MOBS));
        mockRandom(0);
        expect(getRandomMob(first(HOSTILE_MOBS))).toBe(pool[0]);
        mockRandom(0.999);
        expect(getRandomMob(first(HOSTILE_MOBS))).toBe(pool.at(-1));
    });

    it("getRandomAura : 0 donne 'rainbow', 0.999 donne 'nature'", () => {
        mockRandom(0);
        expect(getRandomAura()).toBe('rainbow');
        mockRandom(0.999);
        expect(getRandomAura()).toBe('nature');
    });

    it('getReadingWord(7) choisit dans FUNNY_LONG_WORDS', () => {
        mockRandom(0);
        expect(getReadingWord(7)).toBe(FUNNY_LONG_WORDS[0]);
        mockRandom(0.999);
        expect(getReadingWord(7)).toBe(FUNNY_LONG_WORDS.at(-1));
    });

    it('getWordForDifficulty choisit dans le pool de la difficulté (6 et 7 utilisent le pool 5)', () => {
        mockRandom(0);
        expect(getWordForDifficulty(2).word).toBe(WRITING_DIFFICULTY_POOLS[2][0].word.toUpperCase());
        expect(getWordForDifficulty(7).word).toBe(WRITING_DIFFICULTY_POOLS[5][0].word.toUpperCase());
    });
});

describe('getMobForSkill : tirage seulement si rien n’est mémorisé', () => {
    it('compétence inconnue sans mob valide : tire un mob hostile (1 tirage)', () => {
        const spy = mockRandom(0);
        expect(getMobForSkill({ id: 'other' }, { level: 1 })).toBe(first(HOSTILE_MOBS));
        expect(spy).toHaveBeenCalledTimes(1);
    });

    it('mob déjà mémorisé : aucun tirage', () => {
        const spy = mockRandom(0);
        const mob = first(HOSTILE_MOBS);
        expect(getMobForSkill({ id: 'other' }, { level: 1, currentMob: mob })).toBe(mob);
        expect(getMobForSkill({ id: 'math' }, { level: 1, mathMob: mob })).toBe(mob);
        expect(spy).not.toHaveBeenCalled();
    });
});

describe('résultats exacts avec la suite 0.1, 0.5, 0.9, 0.3, 0.7 (snapshots)', () => {
    it.each([1, 2, 3, 4, 5, 6, 7])('generateMathProblem(%i)', (difficulty) => {
        const spy = mockRandom(0.1, 0.5, 0.9, 0.3, 0.7);
        const problem = generateMathProblem(difficulty);
        expect({ problem, draws: spy.mock.calls.length }).toMatchSnapshot();
    });

    // Le 1er tirage choisit l'opération : en changeant la 1re valeur, on fige aussi -, × et ÷.
    const starts = [0.3, 0.5, 0.7, 0.9];
    const cases = [1, 2, 3, 4, 5, 6, 7].flatMap((d) => starts.map((s) => [d, s]));
    it.each(cases)('generateMathProblem(%i), suite commençant par %f', (difficulty, start) => {
        const spy = mockRandom(start, 0.5, 0.9, 0.3, 0.7);
        const problem = generateMathProblem(difficulty);
        expect({ problem, draws: spy.mock.calls.length }).toMatchSnapshot();
    });

    it.each([1, 3, 6])('getReadingWord(%i)', (difficulty) => {
        mockRandom(0.1, 0.5, 0.9, 0.3, 0.7);
        expect(getReadingWord(difficulty)).toMatchSnapshot();
    });

    it.each([1, 3, 5])('getWordForDifficulty(%i)', (difficulty) => {
        mockRandom(0.1, 0.5, 0.9, 0.3, 0.7);
        expect(getWordForDifficulty(difficulty)).toMatchSnapshot();
    });

    it.each([3, 5, 8, 99])('getItemsForLength(%i)', (length) => {
        const spy = mockRandom(0.1, 0.5, 0.9, 0.3, 0.7);
        const result = getItemsForLength(length);
        expect({ result, draws: spy.mock.calls.length }).toMatchSnapshot();
    });
});

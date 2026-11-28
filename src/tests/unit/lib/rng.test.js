/**
 * Tests unitaires du hasard injectable (D-12).
 * Ce ne sont pas des tests de caractérisation : rng.js est un nouveau module.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { pickRandom, randomInt, createSeededRandom } from '../../../lib/rng';

// Faux hasard : renvoie les valeurs données, dans l'ordre, en boucle.
const fakeRandom = (...values) => {
    let i = 0;
    return vi.fn(() => values[i++ % values.length]);
};

afterEach(() => vi.restoreAllMocks());

describe('pickRandom', () => {
    const list = ['a', 'b', 'c', 'd'];

    it('0 donne le premier élément, 0.999 le dernier', () => {
        expect(pickRandom(list, fakeRandom(0))).toBe('a');
        expect(pickRandom(list, fakeRandom(0.999))).toBe('d');
    });

    it('même calcul que Math.floor(r * longueur), avec un seul tirage', () => {
        const random = fakeRandom(0.5);
        expect(pickRandom(list, random)).toBe(list[Math.floor(0.5 * list.length)]);
        expect(random).toHaveBeenCalledTimes(1);
    });

    it('utilise Math.random par défaut, au moment du tirage (les espions des tests restent valables)', () => {
        vi.spyOn(Math, 'random').mockReturnValue(0);
        expect(pickRandom(list)).toBe('a');
    });

    it('renvoie undefined pour une liste vide (comme avant)', () => {
        expect(pickRandom([], fakeRandom(0.5))).toBeUndefined();
    });
});

describe('randomInt', () => {
    it('0 donne le minimum, 0.999 le maximum (bornes incluses)', () => {
        expect(randomInt(3, 7, fakeRandom(0))).toBe(3);
        expect(randomInt(3, 7, fakeRandom(0.999))).toBe(7);
    });

    it('même calcul que Math.floor(r * (max - min + 1)) + min, avec un seul tirage', () => {
        const random = fakeRandom(0.5);
        expect(randomInt(1, 12, random)).toBe(Math.floor(0.5 * 12) + 1);
        expect(random).toHaveBeenCalledTimes(1);
    });

    it('utilise Math.random par défaut', () => {
        vi.spyOn(Math, 'random').mockReturnValue(0);
        expect(randomInt(5, 9)).toBe(5);
    });
});

describe('createSeededRandom', () => {
    it('même graine : même suite de nombres', () => {
        const a = createSeededRandom(123);
        const b = createSeededRandom(123);
        expect([b(), b(), b()]).toEqual([a(), a(), a()]);
    });

    it('graines différentes : suites différentes', () => {
        expect(createSeededRandom(1)()).not.toBe(createSeededRandom(2)());
    });

    it('accepte une graine nulle ou négative', () => {
        expect(createSeededRandom(0)()).toBeGreaterThanOrEqual(0);
        expect(createSeededRandom(-5)()).toBeGreaterThanOrEqual(0);
    });

    it('reste entre 0 (inclus) et 1 (exclu) sur 1000 tirages', () => {
        const random = createSeededRandom(7);
        for (let i = 0; i < 1000; i++) {
            const value = random();
            expect(value).toBeGreaterThanOrEqual(0);
            expect(value).toBeLessThan(1);
        }
    });

    it('se branche directement dans pickRandom', () => {
        const list = ['a', 'b', 'c', 'd'];
        const tirage1 = pickRandom(list, createSeededRandom(42));
        expect(pickRandom(list, createSeededRandom(42))).toBe(tirage1);
    });
});

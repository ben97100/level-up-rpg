/**
 * Tests unitaires de src/domain/memory.js (D-06 étape 1).
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { memorySettings, createMemoryDeck, isMatch } from '../../../domain/memory';
import { FRIENDLY_MOBS } from '../../../constants/gameData';

afterEach(() => vi.restoreAllMocks());

describe('memorySettings', () => {
    it('paires et colonnes selon la difficulté', () => {
        expect(memorySettings(1)).toEqual({ pairs: 3, gridCols: 3 });
        expect(memorySettings(7)).toEqual({ pairs: 10, gridCols: 5 });
    });

    it('difficulté inconnue : réglages de la difficulté 1', () => {
        expect(memorySettings(99)).toEqual({ pairs: 3, gridCols: 3 });
    });
});

describe('createMemoryDeck', () => {
    it('chaque mob tiré une fois, en double ; numéros de 0 à n-1 ; image du mob', () => {
        const deck = createMemoryDeck(4, () => 0);
        expect(deck).toHaveLength(8);
        expect(deck.map((c) => c.id)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
        for (const card of deck) {
            expect(card.img).toBe(FRIENDLY_MOBS[card.color]);
            expect(deck.filter((c) => c.color === card.color)).toHaveLength(2);
        }
    });

    it('utilise uniquement le hasard injecté ; Math.random par défaut', () => {
        const spy = vi.spyOn(Math, 'random').mockReturnValue(0);
        const random = vi.fn(() => 0.3);
        createMemoryDeck(3, random);
        expect(random).toHaveBeenCalled();
        expect(spy).not.toHaveBeenCalled();
        createMemoryDeck(3);
        expect(spy).toHaveBeenCalled();
    });
});

describe('isMatch', () => {
    const cards = [{ color: 'Cow' }, { color: 'Pig' }, { color: 'Cow' }];

    it('même mob : paire ; mobs différents : pas de paire', () => {
        expect(isMatch(cards, [0, 2])).toBe(true);
        expect(isMatch(cards, [0, 1])).toBe(false);
    });
});

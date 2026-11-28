/**
 * Tests unitaires de src/domain/simon.js (D-06 étape 2).
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import {
    simonSettings,
    axolotlColors,
    randomColor,
    nextSequence,
    roundDamage,
    getTempoDelays,
    axolotlPosition,
    axolotlNoteFile,
    MAX_TEMPO_DELAY,
    MIN_TEMPO_DELAY,
} from '../../../domain/simon';

afterEach(() => vi.restoreAllMocks());

describe('réglages et couleurs', () => {
    it('simonSettings : nombre d’axolotls, séquence nouvelle seulement en difficulté 7 ; inconnue → difficulté 1', () => {
        expect(simonSettings(1)).toEqual({ axolotlCount: 2, resetSequence: false });
        expect(simonSettings(7)).toEqual({ axolotlCount: 8, resetSequence: true });
        expect(simonSettings(99)).toEqual({ axolotlCount: 2, resetSequence: false });
    });

    it('axolotlColors : les premières couleurs, au plus 8', () => {
        expect(axolotlColors(2)).toEqual(['Pink', 'Cyan']);
        expect(axolotlColors(20)).toHaveLength(8);
    });

    it('randomColor : selon le hasard ; Math.random par défaut', () => {
        expect(randomColor(['a', 'b'], () => 0.99)).toBe('b');
        vi.spyOn(Math, 'random').mockReturnValue(0);
        expect(randomColor(['a', 'b'])).toBe('a');
    });
});

describe('séquence et dégâts', () => {
    it('nextSequence : un axolotl de plus (1 tirage)', () => {
        const random = vi.fn(() => 0.99);
        expect(nextSequence(['a'], ['a', 'b'], false, random)).toEqual(['a', 'b']);
        expect(random).toHaveBeenCalledTimes(1);
    });

    it('nextSequence en mode nouvelle séquence : tout retiré au sort, un de plus (n + 1 tirages)', () => {
        const values = [0.99, 0, 0.99];
        const random = vi.fn(() => values.shift());
        expect(nextSequence(['a', 'a'], ['a', 'b'], true, random)).toEqual(['b', 'a', 'b']);
        expect(random).toHaveBeenCalledTimes(3);
    });

    it('roundDamage : arrondi de manches × 1,5', () => {
        expect([1, 2, 3, 4].map(roundDamage)).toEqual([2, 3, 5, 6]);
    });
});

describe('tempo et position', () => {
    it('getTempoDelays : 800/280 au départ en difficulté 1, s’accélère, plafonne à 200/100', () => {
        expect(getTempoDelays(0, 1)).toEqual({ onDelay: MAX_TEMPO_DELAY, offDelay: 280 });
        expect(getTempoDelays(1, 1).onDelay).toBeCloseTo(733.33, 1);
        expect(getTempoDelays(50, 1)).toEqual({ onDelay: MIN_TEMPO_DELAY, offDelay: 100 });
        expect(getTempoDelays(0, 7)).toEqual({ onDelay: 200, offDelay: 100 });
    });

    it('axolotlPosition : 1er en haut, puis dans le sens des aiguilles d’une montre', () => {
        const top = axolotlPosition(0, 4);
        const right = axolotlPosition(1, 4);
        expect(top.x).toBeCloseTo(80);
        expect(top.y).toBeCloseTo(-5);
        expect(right.x).toBeCloseTo(165);
        expect(right.y).toBeCloseTo(80);
    });
});

describe('axolotlNoteFile', () => {
    it('note de chaque couleur ; couleur inconnue : null', () => {
        expect(axolotlNoteFile('Pink')).toBe('assets/sounds/axolotl/c4.wav');
        expect(axolotlNoteFile('Black')).toBe('assets/sounds/axolotl/g5.wav');
        expect(axolotlNoteFile('Violet')).toBeNull();
    });
});

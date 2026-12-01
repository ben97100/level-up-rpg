/**
 * Tests unitaires de src/hooks/game/useMemoryGame.js (D-06 étape 1).
 * Hook testé seul (renderHook), sons et victoire factices, hasard fixé.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useMemoryGame } from '../../../hooks/game/useMemoryGame';

const setup = (initial = {}) => {
    const callbacks = { onWin: vi.fn(), onFlip: vi.fn(), onMatch: vi.fn(), onMismatch: vi.fn() };
    const hook = renderHook((props) => useMemoryGame({ ...callbacks, random: () => 0, ...props }), {
        initialProps: { enabled: true, isBattling: true, pairs: 2, ...initial },
    });
    const flip = (i) => act(() => hook.result.current.flipCard(i));
    const pairIndexes = () => {
        const { cards } = hook.result.current;
        const j = cards.findIndex((c, k) => k > 0 && c.color === cards[0].color);
        const other = cards.findIndex((c) => c.color !== cards[0].color);
        return { first: 0, partner: j, other };
    };
    return { ...callbacks, hook, flip, pairIndexes, state: () => hook.result.current };
};
const wait = (ms) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }));
afterEach(() => vi.useRealTimers());

describe('useMemoryGame : création et remise à zéro', () => {
    it('en combat : jeu de cartes créé ; pas Memory : aucune carte', () => {
        expect(setup().state().cards).toHaveLength(4);
        expect(setup({ enabled: false }).state().cards).toEqual([]);
    });

    it('sortie du combat : tout vidé ; retour : nouvelle partie ; déjà en combat : rien de recréé', () => {
        const { hook, flip, state } = setup();
        const first = state().cards;
        hook.rerender({ enabled: true, isBattling: true, pairs: 2 });
        expect(state().cards).toBe(first);
        flip(0);
        hook.rerender({ enabled: true, isBattling: false, pairs: 2 });
        expect(state()).toMatchObject({ cards: [], flippedIndices: [], matchedPairs: [] });
        hook.rerender({ enabled: true, isBattling: true, pairs: 2 });
        expect(state().cards).toHaveLength(4);
    });
});

describe('useMemoryGame : jouer', () => {
    it('paire trouvée : son, paire gardée, victoire 500 ms après la dernière paire', () => {
        const { flip, pairIndexes, state, onMatch, onWin, onFlip } = setup({ pairs: 1 });
        const { first, partner } = pairIndexes();
        flip(first);
        flip(partner);
        expect(onFlip).toHaveBeenCalledTimes(2);
        wait(300);
        expect(onMatch).toHaveBeenCalledTimes(1);
        expect(state().matchedPairs).toHaveLength(1);
        wait(500);
        expect(onWin).toHaveBeenCalledTimes(1);
    });

    it('paire ratée : son, secousse, cartes retournées 500 ms plus tard', () => {
        const { flip, pairIndexes, state, onMismatch } = setup();
        const { first, other } = pairIndexes();
        flip(first);
        flip(other);
        wait(300);
        expect(onMismatch).toHaveBeenCalledTimes(1);
        expect(state().mismatchShake).toBe(true);
        wait(500);
        expect(state()).toMatchObject({ mismatchShake: false, flippedIndices: [] });
    });

    it('clics ignorés : carte déjà retournée, vérification en cours, paire déjà trouvée', () => {
        const { flip, pairIndexes, state, onFlip } = setup();
        const { first, partner, other } = pairIndexes();
        flip(first);
        flip(first); // déjà retournée
        flip(partner);
        flip(other); // vérification en cours
        expect(onFlip).toHaveBeenCalledTimes(2);
        wait(300);
        flip(first); // paire déjà trouvée
        expect(onFlip).toHaveBeenCalledTimes(2);
        expect(state().flippedIndices).toEqual([]);
    });
});

describe('useMemoryGame : défauts corrigés', () => {
    it('D-66 : sortie du combat (démontage) juste après la dernière paire : pas de victoire', () => {
        const { flip, pairIndexes, hook, onWin } = setup({ pairs: 1 });
        const { first, partner } = pairIndexes();
        flip(first);
        flip(partner);
        wait(300);
        hook.unmount();
        wait(1000);
        expect(onWin).not.toHaveBeenCalled();
    });

    it('D-75 : victoire sans paire ratée : onWin(true) ; avec une paire ratée : onWin(false)', () => {
        const perfect = setup({ pairs: 1 });
        const p = perfect.pairIndexes();
        perfect.flip(p.first);
        perfect.flip(p.partner);
        wait(800);
        expect(perfect.onWin).toHaveBeenCalledWith(true);

        const withMistake = setup({ pairs: 2 });
        const { first, partner, other } = withMistake.pairIndexes();
        withMistake.flip(first);
        withMistake.flip(other);
        wait(800); // paire ratée
        const cards = withMistake.state().cards;
        withMistake.flip(first);
        withMistake.flip(partner);
        wait(300);
        const rest = cards.map((_, i) => i).filter((i) => i !== first && i !== partner);
        withMistake.flip(rest[0]);
        withMistake.flip(rest[1]);
        wait(800);
        expect(withMistake.onWin).toHaveBeenCalledWith(false);
    });
});

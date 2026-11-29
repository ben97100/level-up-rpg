/**
 * Tests unitaires de src/hooks/game/useTriviaGame.js (D-43) : minuteries simulées, sons et victoire injectés.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useTriviaGame, WIN_DELAY, WRONG_DELAY } from '../../../hooks/game/useTriviaGame';

const question = { question: 'Q ?', correct: 'B', answers: ['A', 'B', 'C', 'D'] };

const setup = () => {
    const calls = { onWin: vi.fn(), onWrong: vi.fn(), onMatch: vi.fn(), onMismatch: vi.fn() };
    const hook = renderHook(() => useTriviaGame({ question, ...calls }));
    return { ...hook, ...calls };
};

afterEach(() => vi.useRealTimers());

describe('useTriviaGame', () => {
    it('état de départ : rien de choisi, rien de bloqué', () => {
        const { result } = setup();
        expect(result.current).toMatchObject({ correctChoice: null, wrongChoices: [], locked: false });
    });

    it('bonne réponse : son, réponse en vert, puis le coup est porté après un court délai', () => {
        vi.useFakeTimers();
        const { result, onWin, onMatch, onWrong } = setup();
        act(() => result.current.choose('B'));
        expect(onMatch).toHaveBeenCalledOnce();
        expect(result.current).toMatchObject({ correctChoice: 'B', locked: true });
        expect(onWin).not.toHaveBeenCalled();
        act(() => vi.advanceTimersByTime(WIN_DELAY));
        expect(onWin).toHaveBeenCalledOnce();
        expect(onWrong).not.toHaveBeenCalled();
    });

    it('mauvaise réponse : son, un cœur perdu tout de suite, réponse grisée, blocage bref, puis on peut réessayer', () => {
        vi.useFakeTimers();
        const { result, onWin, onWrong, onMismatch } = setup();
        act(() => result.current.choose('A'));
        expect(onMismatch).toHaveBeenCalledOnce();
        expect(onWrong).toHaveBeenCalledOnce();
        expect(result.current).toMatchObject({ wrongChoices: ['A'], locked: true, correctChoice: null });
        act(() => result.current.choose('C')); // bloqué : ignoré
        expect(onWrong).toHaveBeenCalledOnce();
        act(() => vi.advanceTimersByTime(WRONG_DELAY));
        expect(result.current.locked).toBe(false);
        act(() => result.current.choose('C'));
        expect(result.current.wrongChoices).toEqual(['A', 'C']);
        expect(onWin).not.toHaveBeenCalled();
    });

    it('après une bonne réponse, plus aucun clic n’est pris en compte', () => {
        vi.useFakeTimers();
        const { result, onMatch } = setup();
        act(() => result.current.choose('B'));
        act(() => result.current.choose('A'));
        expect(onMatch).toHaveBeenCalledOnce();
        expect(result.current.wrongChoices).toEqual([]);
    });

    it('le joueur quitte le combat avant la fin du délai : le coup n’est jamais porté', () => {
        vi.useFakeTimers();
        const { result, unmount, onWin } = setup();
        act(() => result.current.choose('B'));
        unmount();
        act(() => vi.advanceTimersByTime(WIN_DELAY * 2));
        expect(onWin).not.toHaveBeenCalled();
    });
});

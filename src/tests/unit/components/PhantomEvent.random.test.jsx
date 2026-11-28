/**
 * Injection du hasard dans PhantomEvent (D-12) : le délai et le côté d'apparition
 * viennent de la fonction `random` passée en prop, jamais de Math.random.
 * Tests classiques du nouveau code, pas de la caractérisation.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, cleanup, act } from '@testing-library/react';
import PhantomEvent from '../../../components/app/PhantomEvent';

const MINUTE = 60 * 1000;
const renderPhantom = (random) =>
    render(<PhantomEvent battlingSkillId={null} onAwardLevel={vi.fn()} random={random} />);
const phantomBox = (container) => container.querySelector('div.fixed');

let mathRandom;
beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    mathRandom = vi.spyOn(Math, 'random');
});

afterEach(() => {
    expect(mathRandom).not.toHaveBeenCalled();
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
});

describe('PhantomEvent avec un hasard injecté', () => {
    it('le délai vient du hasard injecté (0.5 -> 2 min 30 sans apparition récente)', () => {
        const { container } = renderPhantom(() => 0.5);

        act(() => vi.advanceTimersByTime(2.5 * MINUTE - 1));
        expect(phantomBox(container)).toBeNull();

        act(() => vi.advanceTimersByTime(1));
        expect(phantomBox(container)).not.toBeNull();
    });

    it('le côté d’apparition vient du hasard injecté (> 0.5 : depuis la gauche)', () => {
        const { container } = renderPhantom(() => 0.9);
        act(() => vi.advanceTimersByTime(4.5 * MINUTE)); // 0.9 × 5 min de délai
        expect(phantomBox(container).style.left).toBe('-120px');
    });

    it('le côté d’apparition vient du hasard injecté (<= 0.5 : depuis la droite)', () => {
        const { container } = renderPhantom(() => 0);
        act(() => vi.advanceTimersByTime(0));
        expect(phantomBox(container).style.left).toBe('calc(100vw)');
    });
});

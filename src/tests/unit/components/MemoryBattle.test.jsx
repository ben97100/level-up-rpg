/**
 * Adaptateur de combat du Memory (D-75) : victoire parfaite (aucune paire ratée) : « WIN_PERFECT » ;
 * victoire avec au moins une paire ratée : « WIN ». Hasard fixé à 0, minuteries simulées.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { MemoryBattle } from '../../../components/skills/games/battles';
import { THEME_CONFIG } from '../../../constants/gameData';

const wait = (ms) => act(() => vi.advanceTimersByTime(ms));
const cards = () =>
    [...document.body.querySelectorAll('.perspective-1000')].filter((el) => el.querySelectorAll('img').length === 2);
const front = (card) => card.querySelectorAll('img')[1].getAttribute('src');

const play = ({ mistakeFirst }) => {
    const onMathSubmit = vi.fn();
    const sounds = { click: vi.fn(), match: vi.fn(), mismatch: vi.fn() };
    render(
        <MemoryBattle
            difficulty={1}
            isBattling
            onMathSubmit={onMathSubmit}
            sounds={sounds}
            themeData={THEME_CONFIG.minecraft}
        />,
    );
    if (mistakeFirst) {
        const [a] = cards();
        const b = cards().find((card) => front(card) !== front(a));
        fireEvent.click(a);
        fireEvent.click(b);
        wait(800); // paire ratée
    }
    for (const image of [...new Set(cards().map(front))]) {
        const [a, b] = cards().filter((card) => front(card) === image);
        fireEvent.click(a);
        fireEvent.click(b);
        wait(400);
    }
    wait(600);
    return onMathSubmit;
};

beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    vi.spyOn(Math, 'random').mockReturnValue(0);
});

afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
});

describe('MemoryBattle : victoire (D-75)', () => {
    it('aucune paire ratée : « WIN_PERFECT »', () => {
        expect(play({ mistakeFirst: false }).mock.calls).toEqual([['WIN_PERFECT']]);
    });

    it('une paire ratée : « WIN »', () => {
        expect(play({ mistakeFirst: true }).mock.calls).toEqual([['WIN']]);
    });
});

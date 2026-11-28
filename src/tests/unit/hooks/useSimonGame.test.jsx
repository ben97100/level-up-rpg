/**
 * Tests unitaires de src/hooks/game/useSimonGame.js (D-06 étape 2).
 * Hook testé seul (renderHook), note et sons factices, hasard fixé.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useSimonGame } from '../../../hooks/game/useSimonGame';

const setup = (initial = {}) => {
    const callbacks = { playNote: vi.fn(), onWin: vi.fn(), onMatch: vi.fn(), onMismatch: vi.fn() };
    const hook = renderHook((props) => useSimonGame({ ...callbacks, random: () => 0, ...props }), {
        initialProps: { enabled: true, isBattling: true, difficulty: 1, ...initial },
    });
    const click = (color) => act(() => hook.result.current.clickAxolotl(color));
    return { ...callbacks, hook, click, state: () => hook.result.current };
};
const wait = (ms) => act(() => vi.advanceTimersByTime(ms));
const showSequence = (length) => wait(500 + length * 1080);

beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }));
afterEach(() => vi.useRealTimers());

describe('useSimonGame', () => {
    it('en combat : partie lancée, séquence montrée avec la note ; pas Patterns : rien', () => {
        const { state, playNote } = setup();
        expect(state()).toMatchObject({ colors: ['Pink', 'Cyan'], isShowingSequence: true, isActive: true });
        wait(500);
        expect(state().litAxolotl).toBe('Pink');
        expect(playNote).toHaveBeenCalledWith('Pink');
        expect(setup({ enabled: false }).state().isActive).toBe(false);
    });

    it('clic pendant la séquence : ignoré ; bon clic ensuite : manche gagnée, dégâts 300 ms après', () => {
        const { click, state, onMatch, onWin, playNote } = setup();
        click('Pink');
        expect(playNote).toHaveBeenCalledTimes(0);
        showSequence(1);
        click('Pink');
        expect(onMatch).toHaveBeenCalledTimes(1);
        expect(state().completedRounds).toBe(1);
        wait(300);
        expect(onWin).toHaveBeenCalledWith(2);
    });

    it('séquence de 2 : le 1er bon clic avance seulement', () => {
        const { click, onMatch } = setup();
        showSequence(1);
        click('Pink');
        wait(800);
        showSequence(2);
        click('Pink');
        expect(onMatch).toHaveBeenCalledTimes(1);
    });

    it('mauvais clic : partie finie ; startGame relance à 0', () => {
        const { click, state, onMismatch } = setup();
        showSequence(1);
        click('Cyan');
        expect(onMismatch).toHaveBeenCalledTimes(1);
        expect(state().isActive).toBe(false);
        act(() => state().startGame());
        expect(state()).toMatchObject({ isActive: true, completedRounds: 0 });
    });

    it('sortie du combat : tout remis à zéro', () => {
        const { hook, state } = setup();
        showSequence(1);
        hook.rerender({ enabled: true, isBattling: false, difficulty: 1 });
        expect(state()).toMatchObject({
            isActive: false,
            completedRounds: 0,
            litAxolotl: null,
            isShowingSequence: false,
        });
    });
});

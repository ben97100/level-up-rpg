/**
 * Tests unitaires de src/hooks/game/useSimonGame.js (D-06 étape 2).
 * Hook testé seul (renderHook), note et sons factices, hasard fixé.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { StrictMode } from 'react';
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

    it('clic pendant la séquence : ignoré ; bon clic ensuite : manche gagnée, coup porté 300 ms après (sans dégâts, D-64)', () => {
        const { click, state, onMatch, onWin, playNote } = setup();
        click('Pink');
        expect(playNote).toHaveBeenCalledTimes(0);
        showSequence(1);
        click('Pink');
        expect(onMatch).toHaveBeenCalledTimes(1);
        expect(state().completedRounds).toBe(1);
        wait(300);
        expect(onWin).toHaveBeenCalledWith(); // D-64 : avant, onWin(2) (dégâts jamais appliqués)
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

describe('useSimonGame : défauts corrigés', () => {
    it('D-63 : erreur dès la manche 0 : partie finie (isGameOver), startGame la relance', () => {
        const { click, state, hook } = setup();
        expect(state().isGameOver).toBe(false);
        showSequence(1);
        click('Cyan');
        expect(state()).toMatchObject({ isActive: false, isGameOver: true, completedRounds: 0 });
        act(() => hook.result.current.startGame());
        expect(state()).toMatchObject({ isActive: true, isGameOver: false });
    });

    it('D-66 : sortie du combat (démontage) : plus de note ni de victoire après', () => {
        const { click, hook, playNote, onWin } = setup();
        showSequence(1);
        click('Pink');
        const notes = playNote.mock.calls.length;
        hook.unmount();
        wait(10000);
        expect(playNote).toHaveBeenCalledTimes(notes);
        expect(onWin).not.toHaveBeenCalled();
    });

    it('D-66 : sortie du combat sans démontage : la séquence en cours s’arrête', () => {
        const { click, hook, playNote } = setup();
        showSequence(1);
        click('Pink');
        wait(800 + 500); // 1re note de la séquence de 2 jouée
        hook.rerender({ enabled: true, isBattling: false, difficulty: 1 });
        const notes = playNote.mock.calls.length;
        hook.rerender({ enabled: true, isBattling: true, difficulty: 1 });
        wait(500 + 1080);
        expect(playNote).toHaveBeenCalledTimes(notes + 1); // seulement la note de la nouvelle partie
    });

    it('D-71 : difficulté changée en plein combat (partie déjà lancée) : la partie continue, sans repartir de zéro', () => {
        const { click, hook, state } = setup();
        showSequence(1);
        click('Pink');
        hook.rerender({ enabled: true, isBattling: true, difficulty: 2 });
        expect(state()).toMatchObject({ isActive: true, completedRounds: 1 });
    });
});

describe('useSimonGame : mode développement (D-87)', () => {
    // npm run dev : React.StrictMode (src/app/main.jsx) monte, démonte pour essai, puis remonte chaque composant.
    it.fails('D-87 : sous StrictMode, la 1re séquence est montrée et le joueur peut jouer', () => {
        const playNote = vi.fn();
        const options = { enabled: true, isBattling: true, difficulty: 1, playNote, random: () => 0 };
        const { result } = renderHook(
            () => useSimonGame({ ...options, onWin: vi.fn(), onMatch: vi.fn(), onMismatch: vi.fn() }),
            {
                wrapper: StrictMode,
            },
        );
        showSequence(1);
        expect(playNote).toHaveBeenCalledWith('Pink');
        expect(result.current).toMatchObject({ isShowingSequence: false, isActive: true });
    });
});

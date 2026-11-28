/**
 * Tests unitaires de src/hooks/game/useCarousel.js (D-05 étape 4).
 * Le hook est testé seul (renderHook), avec des sons factices.
 */
import { describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useCarousel } from '../../../hooks/game/useCarousel';

const setup = (locked = false) => {
    const onMoveLeft = vi.fn();
    const onMoveRight = vi.fn();
    const hook = renderHook((props) => useCarousel(props), { initialProps: { locked, onMoveLeft, onMoveRight } });
    const lock = (value) => hook.rerender({ locked: value, onMoveLeft, onMoveRight });
    const run = (name, ...args) => act(() => hook.result.current[name](...args));
    return { hook, run, lock, onMoveLeft, onMoveRight, state: () => hook.result.current };
};

describe('useCarousel : déplacement', () => {
    it('départ : index 0, pas de glissement', () => {
        const { state } = setup();
        expect(state()).toMatchObject({ selectedIndex: 0, isDragging: false });
    });

    it('next / previous : ±1 et le son du bon côté', () => {
        const { run, state, onMoveLeft, onMoveRight } = setup();
        run('next');
        expect(state().selectedIndex).toBe(1);
        expect(onMoveRight).toHaveBeenCalledTimes(1);
        run('previous');
        run('previous');
        expect(state().selectedIndex).toBe(-1);
        expect(onMoveLeft).toHaveBeenCalledTimes(2);
    });

    it('clickCard : saute du décalage ; carte du centre ignorée', () => {
        const { run, state, onMoveLeft, onMoveRight } = setup();
        run('clickCard', 2);
        run('clickCard', -3);
        run('clickCard', 0);
        expect(state().selectedIndex).toBe(-1);
        expect(onMoveRight).toHaveBeenCalledTimes(1);
        expect(onMoveLeft).toHaveBeenCalledTimes(1);
    });
});

describe('useCarousel : glissement', () => {
    it('un changement par geste, puis le geste s’arrête', () => {
        const { run, state } = setup();
        run('dragStart', 300);
        expect(state().isDragging).toBe(true);
        run('dragMove', 250);
        expect(state().selectedIndex).toBe(0);
        run('dragMove', 200);
        expect(state()).toMatchObject({ selectedIndex: 1, isDragging: false });
        run('dragMove', 0);
        expect(state().selectedIndex).toBe(1);
    });

    it('vers la droite : carte précédente', () => {
        const { run, state, onMoveLeft } = setup();
        run('dragStart', 300);
        run('dragMove', 400);
        expect(state().selectedIndex).toBe(-1);
        expect(onMoveLeft).toHaveBeenCalledTimes(1);
    });

    it('dragEnd arrête le geste ; bouger sans geste ne fait rien', () => {
        const { run, state } = setup();
        run('dragMove', 0);
        run('dragStart', 300);
        run('dragEnd');
        run('dragMove', 0);
        expect(state()).toMatchObject({ selectedIndex: 0, isDragging: false });
    });
});

describe('useCarousel : bloqué (combat)', () => {
    // D-29 (test modifié avec accord) : avant, les flèches restaient actives pendant un combat.
    it('glisser, cliquer une carte et les flèches sont ignorés (D-29)', () => {
        const { run, state, onMoveLeft, onMoveRight } = setup(true);
        run('dragStart', 300);
        expect(state().isDragging).toBe(false);
        run('clickCard', 1);
        run('next');
        run('previous');
        expect(state().selectedIndex).toBe(0);
        expect(onMoveRight).not.toHaveBeenCalled();
        expect(onMoveLeft).not.toHaveBeenCalled();
    });

    it('bloqué pendant un geste déjà commencé : le geste ne change plus de carte', () => {
        const { run, lock, state } = setup();
        run('dragStart', 300);
        lock(true);
        run('dragMove', 0);
        expect(state().selectedIndex).toBe(0);
    });
});

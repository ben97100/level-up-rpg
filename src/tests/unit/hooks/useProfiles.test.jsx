/**
 * Tests unitaires de src/hooks/app/useProfiles.js (D-05 étape 6).
 * Le hook est testé seul (renderHook), avec une sauvegarde en mémoire et un faux rechargement.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useProfiles } from '../../../hooks/app/useProfiles';
import { createSaveRepository } from '../../../services/saveRepository';
import { createMemoryStorage } from '../../../services/storage';

const setup = (initial = {}) => {
    const store = createMemoryStorage(initial);
    const saves = createSaveRepository(store);
    const reload = vi.fn();
    const hook = renderHook(() => useProfiles({ saves, reload }));
    const run = (name, ...args) => act(() => hook.result.current[name](...args));
    return { store, saves, reload, run, state: () => hook.result.current };
};

afterEach(() => vi.restoreAllMocks());

describe('useProfiles : chargement et sauvegarde', () => {
    it('valeurs par défaut, écrites tout de suite', () => {
        const { state, saves } = setup();
        expect(state()).toMatchObject({
            currentProfile: 1,
            profileNames: { 1: 'Player 1', 2: 'Player 2', 3: 'Player 3' },
            parentStatus: { 1: false, 2: false, 3: false },
        });
        expect(saves.readCurrentProfile()).toBe(1);
        expect(saves.readProfileNames()).toEqual(state().profileNames);
    });

    it('selectProfile : nouveau profil en cours, sauvegardé', () => {
        const { run, state, saves } = setup();
        run('selectProfile', 3);
        expect(state().currentProfile).toBe(3);
        expect(saves.readCurrentProfile()).toBe(3);
    });

    it('renameProfile et setParentVerified : un seul profil change, sauvegardé', () => {
        const { run, saves } = setup();
        run('renameProfile', 2, 'Léa');
        run('setParentVerified', 3, true);
        expect(saves.readProfileNames()).toEqual({ 1: 'Player 1', 2: 'Léa', 3: 'Player 3' });
        expect(saves.readParentStatus()).toEqual({ 1: false, 2: false, 3: true });
    });
});

describe('useProfiles : réinitialisation', () => {
    it('efface la progression du profil en cours, remet statut et nom, puis recharge', () => {
        const { run, store, saves, reload } = setup({
            currentProfile_v1: '2',
            heroProfileNames_v1: JSON.stringify({ 1: 'Tom', 2: 'Léa', 3: 'Zoé' }),
            heroParentStatus_v1: JSON.stringify({ 1: true, 2: true, 3: false }),
            heroSkills_v23_p2: JSON.stringify({ skills: {} }),
            heroSkills_v23_p1: JSON.stringify({ skills: {} }),
        });
        run('resetProfile');
        expect(store.get('heroSkills_v23_p2')).toBeNull();
        expect(store.get('heroSkills_v23_p1')).not.toBeNull();
        expect(saves.readParentStatus()).toEqual({ 1: true, 2: false, 3: false });
        expect(saves.readProfileNames()).toEqual({ 1: 'Tom', 2: 'Player 2', 3: 'Zoé' });
        expect(reload).toHaveBeenCalledTimes(1);
    });

    it('rechargement par défaut : window.location.reload', () => {
        const saves = createSaveRepository(createMemoryStorage());
        const realLocation = window.location;
        const reload = vi.fn();
        Object.defineProperty(window, 'location', { configurable: true, value: { ...realLocation, reload } });
        try {
            const { result } = renderHook(() => useProfiles({ saves }));
            act(() => result.current.resetProfile());
            expect(reload).toHaveBeenCalledTimes(1);
        } finally {
            Object.defineProperty(window, 'location', { configurable: true, value: realLocation });
        }
    });
});

describe('useProfiles : défauts corrigés', () => {
    it('D-80 : remettre un profil à zéro efface aussi sa bordure et sa couleur', () => {
        const { run, store } = setup({
            borderEffect_p1: 'rainbow',
            borderColor_p1: '#123456',
            borderEffect_p2: 'solid',
        });
        run('resetProfile');
        expect(store.get('borderEffect_p1')).toBeNull();
        expect(store.get('borderColor_p1')).toBeNull();
        expect(store.get('borderEffect_p2')).toBe('solid');
    });
});

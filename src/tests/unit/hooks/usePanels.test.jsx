/**
 * Tests unitaires de src/hooks/app/usePanels.js (D-05 étape 11).
 */
import { describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { usePanels } from '../../../hooks/app/usePanels';
import * as soundManager from '../../../services/soundManager';

vi.mock('../../../services/soundManager', () => ({ playClick: vi.fn() }));

const setup = () => {
    const onClick = vi.fn();
    const hook = renderHook(() => usePanels({ onClick }));
    const run = (name, ...args) => act(() => hook.result.current[name](...args));
    return { onClick, run, open: () => hook.result.current.isOpen };
};

describe('usePanels', () => {
    it('au départ : tout est fermé', () => {
        expect(setup().open()).toEqual({
            menu: false,
            settings: false,
            cosmetics: false,
            reset: false,
            bugReport: false,
        });
    });

    it('un seul tiroir à la fois, avec un clic ; le fond assombri le ferme, avec un clic', () => {
        const { run, open, onClick } = setup();
        run('openDrawer', 'settings');
        run('openDrawer', 'menu');
        expect(open()).toMatchObject({ menu: true, settings: false });
        run('closeDrawer');
        expect(open().menu).toBe(false);
        expect(onClick).toHaveBeenCalledTimes(3);
    });

    it('bug : ferme le tiroir, ouvre la fenêtre (clic) ; fermée sans clic', () => {
        const { run, open, onClick } = setup();
        run('openDrawer', 'cosmetics');
        run('openBugReport');
        expect(open()).toMatchObject({ cosmetics: false, bugReport: true });
        run('closeBugReport');
        expect(open().bugReport).toBe(false);
        expect(onClick).toHaveBeenCalledTimes(2);
    });

    it('réinitialisation : ouverte par-dessus les réglages, sans clic', () => {
        const { run, open, onClick } = setup();
        run('openDrawer', 'settings');
        run('openReset');
        expect(open()).toMatchObject({ settings: true, reset: true });
        run('closeReset');
        expect(open().reset).toBe(false);
        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('son par défaut : soundManager', () => {
        const { result } = renderHook(() => usePanels());
        act(() => result.current.openDrawer('menu'));
        expect(soundManager.playClick).toHaveBeenCalledTimes(1);
    });
});

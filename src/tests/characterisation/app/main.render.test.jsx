/**
 * Caractérisation D-24 (avant l'écran de chargement) : au lancement, le jeu s'affiche dans #root,
 * avec un vrai rendu React (main.test.jsx, lui, simule le rendu pour vérifier l'ordre migration → rendu).
 * Invariant à garder : le jeu finit toujours par s'afficher, au plus tard 10 s après le lancement,
 * même si des images ne se chargent pas (dans jsdom, les images ne se chargent jamais).
 * Ce test ne doit pas être modifié pendant D-24.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act } from '@testing-library/react';

vi.mock('../../../app/App.jsx', () => ({ default: () => <p>JEU AFFICHÉ</p> }));

beforeEach(() => {
    localStorage.clear();
    vi.resetModules();
    vi.useFakeTimers();
    document.body.innerHTML = '<div id="root"></div>';
});

afterEach(() => {
    vi.useRealTimers();
});

describe('main.jsx : lancement du jeu (caractérisation D-24)', () => {
    it('affiche le jeu dans #root, au plus tard 10 s après le lancement', async () => {
        await act(async () => {
            await import('../../../app/main.jsx');
        });
        await act(async () => {
            vi.advanceTimersByTime(10_000);
        });

        expect(document.getElementById('root').textContent).toContain('JEU AFFICHÉ');
    });
});

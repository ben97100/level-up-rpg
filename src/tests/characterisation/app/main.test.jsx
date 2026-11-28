/**
 * Démarrage (D-07) : la migration de la sauvegarde legacy a lieu avant le rendu.
 * Le rendu React est simulé : on vérifie seulement l'ordre « migration, puis rendu ».
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

const render = vi.fn();
vi.mock('react-dom/client', () => ({ default: { createRoot: () => ({ render }) } }));
vi.mock('../../../app/App.jsx', () => ({ default: () => null }));

beforeEach(() => {
    localStorage.clear();
    render.mockClear();
    vi.resetModules();
    document.body.innerHTML = '<div id="root"></div>';
});

describe('main.jsx', () => {
    it('migre heroSkills_v23 vers heroSkills_v23_p1 avant le rendu', async () => {
        const legacy = JSON.stringify({ skills: { math: { level: 4 } }, theme: 'kpop', stats: {} });
        localStorage.setItem('heroSkills_v23', legacy);
        render.mockImplementation(() => {
            // Au moment du rendu, la migration est déjà faite.
            expect(localStorage.getItem('heroSkills_v23_p1')).toBe(legacy);
            expect(localStorage.getItem('heroSkills_v23')).toBeNull();
        });

        await import('../../../app/main.jsx');

        expect(render).toHaveBeenCalledTimes(1);
    });
});

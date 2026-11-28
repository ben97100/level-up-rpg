/**
 * Caractérisation : que devient une progression abîmée au démarrage ? (D-17)
 * Aujourd'hui : readSkillsSave renvoie null, le jeu repart au niveau 1 et la sauvegarde automatique
 * écrit cette progression neuve PAR-DESSUS l'ancienne : la valeur abîmée est perdue, sans trace.
 * - Tests normaux : ce qui doit rester (le jeu démarre au niveau 1, une sauvegarde valide n'ajoute aucune clé).
 * - D-17 corrigé : la valeur abîmée est gardée (clé de secours) et l'avertissement cite la clé.
 *   (Écrits d'abord en `it.fails`, verts sur l'ancien code, puis passés en tests normaux avec le correctif.)
 * (Le niveau 1 réécrit est aussi figé par App.storage.test.jsx et App.corruptSave.test.jsx.)
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import App from '../../../app/App';

vi.mock('../../../services/soundManager', async (importOriginal) => {
    const original = await importOriginal();
    const mocked = {};
    for (const [name, value] of Object.entries(original)) {
        mocked[name] = typeof value === 'function' ? vi.fn() : value;
    }
    mocked.getBGMManager = vi.fn(() => ({ isPlaying: false, play: vi.fn(), setVolume: vi.fn() }));
    mocked.getSfxVolume = vi.fn(() => 0.5);
    return mocked;
});

const BROKEN = '{"skills":{"math":{"level":42,"xp":10'; // JSON coupé : la progression du niveau 42 est encore lisible à l'œil
const allValues = () => Object.keys(localStorage).map((key) => localStorage.getItem(key));
const level = (key, skill = 'math') => JSON.parse(localStorage.getItem(key)).skills[skill].level;
const start = () => {
    render(<App />);
    cleanup();
};
let warn;

beforeEach(() => {
    localStorage.clear();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.resolve());
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

describe('progression abîmée : ce qui doit rester (caractérisation)', () => {
    it.each([
        ['profil 1', '1', 'heroSkills_v23_p1'],
        ['profil 2', '2', 'heroSkills_v23_p2'],
    ])('%s : le jeu démarre et repart au niveau 1', (_label, profile, key) => {
        localStorage.setItem('currentProfile_v1', profile);
        localStorage.setItem(key, BROKEN);
        expect(start).not.toThrow();
        expect(level(key)).toBe(1);
    });

    it('sauvegarde valide : relue telle quelle, aucune clé de plus qu’un premier démarrage', () => {
        start();
        const keysOfFreshStart = Object.keys(localStorage).sort();
        localStorage.clear();
        localStorage.setItem('heroSkills_v23_p1', JSON.stringify({ skills: { math: { level: 7 } } }));
        start();
        expect(level('heroSkills_v23_p1')).toBe(7);
        expect(Object.keys(localStorage).sort()).toEqual(keysOfFreshStart);
    });
});

describe('progression abîmée : D-17 corrigé', () => {
    it.each([
        ['profil 1', '1', 'heroSkills_v23_p1'],
        ['profil 2', '2', 'heroSkills_v23_p2'],
    ])('D-17 : %s → la valeur abîmée est gardée (pas écrasée sans trace)', (_label, profile, key) => {
        localStorage.setItem('currentProfile_v1', profile);
        localStorage.setItem(key, BROKEN);
        start();
        expect(allValues()).toContain(BROKEN);
    });

    it('D-17 : la copie survit aux démarrages suivants', () => {
        localStorage.setItem('heroSkills_v23_p1', BROKEN);
        start();
        start();
        expect(allValues()).toContain(BROKEN);
    });

    it('D-17 : l’avertissement cite la clé abîmée', () => {
        localStorage.setItem('heroSkills_v23_p1', BROKEN);
        start();
        expect(warn.mock.calls.flat().join(' ')).toContain('heroSkills_v23_p1');
    });
});

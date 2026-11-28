/**
 * Caractérisation du démarrage du jeu avec une sauvegarde abîmée (D-08).
 * - Tests normaux : ce qui doit rester (sauvegarde valide, progression cassée déjà protégée).
 * - D-08 corrigé : le jeu démarre avec une sauvegarde abîmée (écrits d'abord en `it.fails`, puis passés en tests normaux).
 * (Les noms de profils cassés sont déjà couverts par App.storage.test.jsx.)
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

const read = (key) => localStorage.getItem(key);

beforeEach(() => {
    localStorage.clear();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.resolve());
    vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

describe('démarrage : ce qui doit rester (caractérisation)', () => {
    it('sauvegarde valide (profil 2, noms, statut parent) : relue telle quelle', () => {
        localStorage.setItem('currentProfile_v1', '2');
        localStorage.setItem('heroProfileNames_v1', JSON.stringify({ 1: 'Tom', 2: 'Léa', 3: 'Zoé' }));
        localStorage.setItem('heroParentStatus_v1', JSON.stringify({ 1: false, 2: true, 3: false }));
        render(<App />);
        expect(read('currentProfile_v1')).toBe('2');
        expect(JSON.parse(read('heroProfileNames_v1'))[2]).toBe('Léa');
        expect(JSON.parse(read('heroParentStatus_v1'))[2]).toBe(true);
    });

    it('progression cassée : déjà protégée, le jeu démarre avec des compétences neuves', () => {
        localStorage.setItem('heroSkills_v23_p1', '{pas du json');
        render(<App />);
        expect(JSON.parse(read('heroSkills_v23_p1')).skills.math.level).toBe(1);
    });
});

describe('démarrage : D-08 corrigé', () => {
    it('D-08 : statut parent cassé → le jeu démarre', () => {
        localStorage.setItem('heroParentStatus_v1', '{pas du json');
        expect(() => render(<App />)).not.toThrow();
        expect(JSON.parse(read('heroParentStatus_v1'))).toEqual({ 1: false, 2: false, 3: false });
    });

    it('D-08 : noms cassés → noms par défaut réécrits proprement', () => {
        localStorage.setItem('heroProfileNames_v1', '{pas du json');
        render(<App />);
        expect(JSON.parse(read('heroProfileNames_v1'))).toEqual({ 1: 'Player 1', 2: 'Player 2', 3: 'Player 3' });
    });

    it('D-08 : profil en cours illisible (« abc ») → profil 1', () => {
        localStorage.setItem('currentProfile_v1', 'abc');
        render(<App />);
        expect(read('currentProfile_v1')).toBe('1');
        expect(read('heroSkills_v23_pNaN')).toBeNull();
    });

    it('D-08 : profil en cours inexistant (« 9 ») → profil 1', () => {
        localStorage.setItem('currentProfile_v1', '9');
        render(<App />);
        expect(read('currentProfile_v1')).toBe('1');
        expect(read('heroSkills_v23_p9')).toBeNull();
    });
});

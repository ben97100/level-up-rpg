/**
 * Caractérisation D-57 : une sauvegarde dont le thème n'existe pas (thème retiré, valeur abîmée) s'affiche dans le
 * thème de base (Blockcraft), sans erreur. Écrit avant le retrait des thèmes fantasy et scifi : les joueurs qui les
 * avaient choisis retrouvent le thème de base (repli de App.jsx : `THEME_CONFIG[activeTheme] || THEME_CONFIG.minecraft`).
 * Les cartes sont remplacées par une version de test qui note le thème reçu.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import App from '../../../app/App';

const ui = { themes: {} };

vi.mock('../../../components/skills/SkillCard', () => ({
    default: (props) => {
        ui.themes[props.config.id] = props.themeData.name;
        return null;
    },
}));
vi.mock('../../../components/app/PhantomEvent', () => ({ default: () => null }));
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

const openWithTheme = (theme) => {
    localStorage.setItem('heroSkills_v23_p1', JSON.stringify({ skills: {}, theme, stats: {} }));
    render(<App />);
};

beforeEach(() => {
    localStorage.clear();
    ui.themes = {};
    vi.spyOn(Math, 'random').mockReturnValue(0);
    vi.spyOn(console, 'log').mockImplementation(() => {});
});
afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

describe('sauvegarde avec un thème qui n’existe pas', () => {
    it('le jeu s’affiche dans le thème de base (Blockcraft), pour toutes les cartes', () => {
        openWithTheme('theme-retire');
        expect(Object.values(ui.themes).length).toBeGreaterThan(0);
        expect(new Set(Object.values(ui.themes))).toEqual(new Set(['Blockcraft']));
    });

    it('témoin : un thème existant est bien appliqué', () => {
        openWithTheme('pokemon');
        expect(new Set(Object.values(ui.themes))).toEqual(new Set(['Creature Quest']));
    });
});

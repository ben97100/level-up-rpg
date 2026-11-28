/**
 * Fichiers de thème sur l'écran principal (D-39) : fond et logo du thème, et thème transmis au gestionnaire de sons.
 * Fichiers simulés (module src/themes/themeFiles remplacé) ; profil enregistré avec le thème « kpop ».
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import App from '../../../app/App';
import * as sounds from '../../../services/soundManager';
import { THEME_CONFIG } from '../../../constants/themes';

vi.mock('../../../themes/themeFiles', () => ({
    fileForTheme: (themeId, key, fallback = null) =>
        ({ 'kpop/fond': '/kpop/fond.png', 'kpop/logo': '/kpop/logo.png' })[`${themeId}/${key}`] ?? fallback,
    mobImageForTheme: () => null,
    mobNameForTheme: () => null,
    musicForTheme: () => [],
}));
vi.mock('../../../services/soundManager', async (importOriginal) => {
    const original = await importOriginal();
    const mocked = {};
    for (const [name, value] of Object.entries(original)) mocked[name] = typeof value === 'function' ? vi.fn() : value;
    mocked.getBGMManager = vi.fn(() => ({ isPlaying: false, play: vi.fn(), setVolume: vi.fn() }));
    mocked.getSfxVolume = vi.fn(() => 0.5);
    return mocked;
});

const saveTheme = (theme) =>
    localStorage.setItem('heroSkills_v23_p1', JSON.stringify({ skills: {}, theme, stats: {} }));

beforeEach(() => {
    localStorage.clear();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.resolve());
});
afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

describe('écran principal : fichiers du thème', () => {
    it('thème qui fournit fond et logo : les siens ; sons réglés sur ce thème', () => {
        saveTheme('kpop');
        const { container } = render(<App />);
        expect(container.firstChild.style.backgroundImage).toContain('/kpop/fond.png');
        expect(container.querySelector('img[src="/kpop/logo.png"]')).not.toBeNull();
        expect(sounds.setSoundTheme).toHaveBeenCalledWith('kpop');
    });

    it('thème qui ne fournit rien : fond et logo d’origine', () => {
        saveTheme('pokemon');
        const { container } = render(<App />);
        expect(container.firstChild.style.backgroundImage).toContain('assets/themes/pokemon.jpg');
        expect(container.querySelector(`img[src="${THEME_CONFIG.pokemon.assets.logo}"]`)).not.toBeNull();
    });
});

/**
 * Caractérisation des « petits » états d'App.jsx (D-05 étape 10, futurs petits hooks) :
 * volume de la musique et des effets, plein écran, coffre et toast qui se ferment seuls,
 * choix du toast d'achievement, bonus et capture du Phantom.
 * (La connexion du jour est déjà figée par App.loginDate.test.jsx.)
 * Le tiroir Réglages, le Phantom et le toast sont remplacés par des versions de test.
 * Ces tests ne doivent pas être modifiés pendant le refactoring.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import App from '../../../app/App';
import * as sounds from '../../../services/soundManager';

const ui = { settings: null, phantom: null };

vi.mock('../../../components/drawers/SettingsDrawer', () => ({
    default: (props) => {
        ui.settings = props;
        return null;
    },
}));
vi.mock('../../../components/app/PhantomEvent', () => ({
    default: (props) => {
        ui.phantom = props;
        return null;
    },
}));
vi.mock('../../../components/ui/AchievementToast', () => ({
    default: ({ achievementId, tierIndex }) => <span data-toast={`${achievementId}:${tierIndex}`} />,
}));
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

const seed = (data) =>
    localStorage.setItem('heroSkills_v23_p1', JSON.stringify({ skills: {}, theme: 'minecraft', stats: {}, ...data }));
const save = () => JSON.parse(localStorage.getItem('heroSkills_v23_p1'));
const call = (fn, ...args) => act(() => fn(...args));
const wait = (ms) => act(() => vi.advanceTimersByTime(ms));
const bgm = () => sounds.getBGMManager.mock.results[0].value; // le lecteur gardé par App
let container;
const toast = () => container.querySelector('[data-toast]')?.dataset.toast ?? null;
const fullscreenButton = () => container.querySelector('button[aria-label$="fullscreen"]');
const renderApp = () => ({ container } = render(<App />));

beforeEach(() => {
    localStorage.clear();
    ui.settings = null;
    ui.phantom = null;
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    vi.clearAllMocks();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.resolve());
    vi.spyOn(console, 'log').mockImplementation(() => {});
});

afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
    delete document.documentElement.requestFullscreen;
    delete document.exitFullscreen;
    delete document.fullscreenElement;
});

describe('volume (caractérisation)', () => {
    it('par défaut : musique 0,3 et effets 0,5, appliqués au démarrage', () => {
        renderApp();
        expect(ui.settings).toMatchObject({ bgmVol: 0.3, sfxVol: 0.5 });
        expect(bgm().setVolume).toHaveBeenLastCalledWith(0.3);
        expect(sounds.setSfxVolume).toHaveBeenLastCalledWith(0.5);
    });

    it('changer les volumes : appliqués au lecteur de musique et aux effets', () => {
        renderApp();
        call(ui.settings.setBgmVol, 0.8);
        call(ui.settings.setSfxVol, 0.1);
        expect(ui.settings).toMatchObject({ bgmVol: 0.8, sfxVol: 0.1 });
        expect(bgm().setVolume).toHaveBeenLastCalledWith(0.8);
        expect(sounds.setSfxVolume).toHaveBeenLastCalledWith(0.1);
    });

    it('D-82 : les volumes sont sauvegardés (gardés au redémarrage)', () => {
        renderApp();
        call(ui.settings.setBgmVol, 0.8);
        call(ui.settings.setSfxVol, 0.1);
        cleanup();
        renderApp();
        expect(ui.settings).toMatchObject({ bgmVol: 0.8, sfxVol: 0.1 });
    });

    it('musique déjà en cours : pas relancée au début d’un combat', () => {
        sounds.getBGMManager.mockReturnValue({ isPlaying: true, play: vi.fn(), setVolume: vi.fn() });
        renderApp();
        fireEvent.click(container.querySelector('[style*="translateX(320px)"]')); // carte à droite = Maths
        fireEvent.click(screen.getByText('Calculate!')); // début du combat
        expect(sounds.playClick).toHaveBeenCalled();
        expect(bgm().play).not.toHaveBeenCalled();
    });
});

describe('plein écran (caractérisation)', () => {
    it('bouton « Enter fullscreen » : demande le plein écran, son de clic', () => {
        document.documentElement.requestFullscreen = vi.fn(() => Promise.resolve());
        renderApp();
        expect(fullscreenButton().getAttribute('aria-label')).toBe('Enter fullscreen');
        fireEvent.click(fullscreenButton());
        expect(document.documentElement.requestFullscreen).toHaveBeenCalledTimes(1);
        expect(sounds.playClick).toHaveBeenCalledTimes(1);
    });

    it('le navigateur passe en plein écran : bouton « Exit fullscreen », qui quitte le plein écran', () => {
        document.exitFullscreen = vi.fn(() => Promise.resolve());
        renderApp();
        document.fullscreenElement = document.body;
        act(() => document.dispatchEvent(new Event('fullscreenchange')));
        expect(fullscreenButton().getAttribute('aria-label')).toBe('Exit fullscreen');
        fireEvent.click(fullscreenButton());
        expect(document.exitFullscreen).toHaveBeenCalledTimes(1);
    });

    it('refus du navigateur : avertissement dans la console, pas de plantage', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        document.documentElement.requestFullscreen = vi.fn(() => Promise.reject(new Error('refusé')));
        renderApp();
        fireEvent.click(fullscreenButton());
        await act(async () => {});
        expect(warn).toHaveBeenCalledWith('Failed to enter fullscreen:', expect.any(Error));
    });

    it('fermeture du jeu : l’écoute du plein écran est retirée', () => {
        const remove = vi.spyOn(document, 'removeEventListener');
        renderApp();
        cleanup();
        expect(remove).toHaveBeenCalledWith('fullscreenchange', expect.any(Function));
    });
});

describe('Phantom : bonus et capture (caractérisation)', () => {
    it('bonus : +1 niveau, coffre « Phantom Bonus! », sons, coffre fermé après 4 s', () => {
        seed({ skills: { math: { level: 4 } } });
        renderApp();
        call(ui.phantom.onAwardLevel, 'math');
        expect(save().skills.math.level).toBe(5);
        expect(screen.getByText('LEVEL 5 REACHED!')).toBeTruthy();
        expect(screen.getByText('Phantom Bonus!')).toBeTruthy();
        expect(sounds.playLevelUp).toHaveBeenCalledTimes(1);
        expect(sounds.playNotification).toHaveBeenCalledTimes(1);
        wait(4000);
        expect(screen.queryByText('Phantom Bonus!')).toBeNull();
    });

    it('bonus sans compétence : rien', () => {
        renderApp();
        call(ui.phantom.onAwardLevel, null);
        expect(sounds.playLevelUp).not.toHaveBeenCalled();
    });

    it('D-83 : un 2e coffre pendant le 1er reste affiché ses 4 s entières', () => {
        renderApp();
        call(ui.phantom.onAwardLevel, 'math');
        wait(3000);
        call(ui.phantom.onAwardLevel, 'reading');
        wait(3999);
        expect(screen.getByText('Phantom Bonus!')).toBeTruthy();
        wait(1);
        expect(screen.queryByText('Phantom Bonus!')).toBeNull();
    });

    it('D-74 : bonus au niveau d’un boss (20) : pas de niveau sauté, le boss reste à combattre (XP en plus)', () => {
        seed({ skills: { math: { level: 20, xp: 0 } } });
        renderApp();
        call(ui.phantom.onAwardLevel, 'math');
        expect(save().skills.math.level).toBe(20);
        expect(save().skills.math.xp).toBeGreaterThan(0);
    });

    it('capture : +1 Phantom attrapé, sauvegardé', () => {
        renderApp();
        call(ui.phantom.onPhantomCaught);
        expect(save().stats.phantomsCaught).toBe(1);
    });
});

describe('toast d’achievement (caractérisation)', () => {
    it('2e palier (10e Phantom) : toast avec le numéro du palier 100 ms après, son, fermé après 6 s', () => {
        seed({ stats: { phantomsCaught: 9 } });
        renderApp();
        call(ui.phantom.onPhantomCaught);
        expect(toast()).toBeNull();
        wait(100);
        expect(toast()).toBe('phantom_hunter:1');
        expect(sounds.playAchievement).toHaveBeenCalledTimes(1);
        wait(5999);
        expect(toast()).toBe('phantom_hunter:1');
        wait(1);
        expect(toast()).toBeNull();
    });

    it('D-84 : 1er palier (5e Phantom) : toast avec le numéro du palier (0)', () => {
        seed({ stats: { phantomsCaught: 4 } });
        renderApp();
        call(ui.phantom.onPhantomCaught);
        wait(100);
        expect(toast()).toBe('phantom_hunter:0');
    });

    it('aucun nouvel achievement : pas de toast', () => {
        renderApp();
        call(ui.phantom.onPhantomCaught);
        wait(100);
        expect(toast()).toBeNull();
        expect(sounds.playAchievement).not.toHaveBeenCalled();
    });
});

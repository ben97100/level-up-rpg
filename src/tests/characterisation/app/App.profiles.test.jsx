/**
 * Caractérisation des profils (D-05 étape 6, futur useProfiles), dans App.jsx :
 * profil en cours, noms, statut parent, changement de profil, renommage,
 * vérification parent (privilèges) et réinitialisation.
 * Le tiroir Réglages, la fenêtre de réinitialisation et les cartes sont remplacés par des versions
 * de test qui enregistrent ce qu'elles reçoivent ; on appelle leurs actions comme le joueur.
 * Le reste d'App.jsx est réel ; on lit la sauvegarde réécrite dans localStorage.
 * Ces tests ne doivent pas être modifiés pendant le refactoring.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, act, cleanup } from '@testing-library/react';
import App from '../../../app/App';
import * as sounds from '../../../services/soundManager';
import { calculateMobHealth } from '../../../domain/gameUtils';

const ui = { settings: null, reset: null, cards: {} };

vi.mock('../../../components/drawers/SettingsDrawer', () => ({
    default: (props) => {
        ui.settings = props;
        return null;
    },
}));
vi.mock('../../../components/modals/ResetModal', () => ({
    default: (props) => {
        ui.reset = props;
        return null;
    },
}));
vi.mock('../../../components/skills/SkillCard', () => ({
    default: (props) => {
        ui.cards[props.config.id] = props;
        return null;
    },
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

const seed = (id, data) => localStorage.setItem(`heroSkills_v23_p${id}`, JSON.stringify(data));
const read = (key) => JSON.parse(localStorage.getItem(key));
const save = (id) => read(`heroSkills_v23_p${id}`);
const call = (fn, ...args) => act(() => fn(...args));
const wait = (ms) => act(() => vi.advanceTimersByTime(ms));
const realLocation = window.location;
let reload;

beforeEach(() => {
    localStorage.clear();
    ui.settings = null;
    ui.reset = null;
    ui.cards = {};
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    vi.clearAllMocks();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.resolve());
    // jsdom ne sait pas recharger la page : on remplace reload() pour vérifier qu'il est appelé.
    reload = vi.fn();
    Object.defineProperty(window, 'location', { configurable: true, value: { ...realLocation, reload } });
});

afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
    Object.defineProperty(window, 'location', { configurable: true, value: realLocation });
});

describe('profils : démarrage (caractérisation)', () => {
    it('par défaut : profil 1, noms « Player N », aucun parent vérifié, tout est écrit', () => {
        render(<App />);
        expect(ui.settings).toMatchObject({
            currentProfile: 1,
            profileNames: { 1: 'Player 1', 2: 'Player 2', 3: 'Player 3' },
            parentStatus: { 1: false, 2: false, 3: false },
        });
        expect(localStorage.getItem('currentProfile_v1')).toBe('1');
        expect(read('heroProfileNames_v1')).toEqual({ 1: 'Player 1', 2: 'Player 2', 3: 'Player 3' });
        expect(read('heroParentStatus_v1')).toEqual({ 1: false, 2: false, 3: false });
    });

    it('profil en cours relu depuis la sauvegarde (texte → nombre)', () => {
        localStorage.setItem('currentProfile_v1', '3');
        render(<App />);
        expect(ui.settings.currentProfile).toBe(3);
    });
});

describe('profils : changement de profil (caractérisation)', () => {
    it('autre profil : son de clic, nouveau profil en cours et sauvegardé', () => {
        render(<App />);
        call(ui.settings.onSwitchProfile, 2);
        expect(sounds.playClick).toHaveBeenCalledTimes(1);
        expect(ui.settings.currentProfile).toBe(2);
        expect(localStorage.getItem('currentProfile_v1')).toBe('2');
    });

    it('même profil : rien (pas de son, rien de rechargé)', () => {
        seed(1, { skills: { math: { level: 5 } }, theme: 'minecraft', stats: {} });
        render(<App />);
        call(ui.settings.onSwitchProfile, 1);
        expect(sounds.playClick).not.toHaveBeenCalled();
        expect(ui.cards.math.data.level).toBe(5);
    });
});

describe('profils : renommage (caractérisation)', () => {
    it('le nom change et est sauvegardé ; les autres noms restent', () => {
        render(<App />);
        call(ui.settings.onRenameProfile, 2, 'Léa');
        expect(ui.settings.profileNames).toEqual({ 1: 'Player 1', 2: 'Léa', 3: 'Player 3' });
        expect(read('heroProfileNames_v1')).toEqual({ 1: 'Player 1', 2: 'Léa', 3: 'Player 3' });
    });

    it('nom vide accepté tel quel', () => {
        render(<App />);
        call(ui.settings.onRenameProfile, 1, '');
        expect(read('heroProfileNames_v1')[1]).toBe('');
    });
});

describe('profils : vérification parent (caractérisation)', () => {
    const privileged = {
        level: 200,
        difficulty: 7,
        earnedBadges: [1, 2, 3, 4, 5, 6, 7, 8],
        mobHealth: calculateMobHealth(7, 200),
        mobMaxHealth: calculateMobHealth(7, 200),
    };

    it('profil en cours vérifié : statut sauvegardé, toutes les compétences niveau 200, difficulté 7, 8 badges', () => {
        seed(1, { skills: { math: { level: 3, xp: 9 } }, theme: 'minecraft', stats: { totalDeaths: 2 } });
        render(<App />);
        call(ui.settings.onParentVerified, 1, true);
        expect(read('heroParentStatus_v1')).toEqual({ 1: true, 2: false, 3: false });
        expect(ui.settings.parentStatus[1]).toBe(true);
        const skills = save(1).skills;
        expect(Object.keys(skills)).toHaveLength(7);
        for (const skill of Object.values(skills)) expect(skill).toMatchObject(privileged);
        expect(skills.math.xp).toBe(9); // le reste de la compétence est gardé
        expect(save(1).stats.totalDeaths).toBe(2);
    });

    it('après le délai de 0 ms, les compétences sont toujours celles des privilèges', () => {
        render(<App />);
        call(ui.settings.onParentVerified, 1, true);
        wait(0);
        expect(ui.cards.math.data).toMatchObject(privileged);
    });

    it('autre profil vérifié : seul le statut change, pas les compétences en cours', () => {
        render(<App />);
        call(ui.settings.onParentVerified, 2, true);
        expect(read('heroParentStatus_v1')).toEqual({ 1: false, 2: true, 3: false });
        expect(save(1).skills.math.level).toBe(1);
        expect(save(2)).toBeNull();
    });

    it('vérification retirée (false) : statut à false, compétences gardées', () => {
        localStorage.setItem('heroParentStatus_v1', JSON.stringify({ 1: true, 2: false, 3: false }));
        seed(1, { skills: { math: { level: 200 } }, theme: 'minecraft', stats: {} });
        render(<App />);
        call(ui.settings.onParentVerified, 1, false);
        expect(read('heroParentStatus_v1')[1]).toBe(false);
        expect(save(1).skills.math.level).toBe(200);
    });
});

describe('profils : réinitialisation (caractérisation)', () => {
    it('efface la progression du profil en cours, remet son nom et son statut, puis recharge la page', () => {
        localStorage.setItem('currentProfile_v1', '2');
        localStorage.setItem('heroProfileNames_v1', JSON.stringify({ 1: 'Tom', 2: 'Léa', 3: 'Zoé' }));
        localStorage.setItem('heroParentStatus_v1', JSON.stringify({ 1: true, 2: true, 3: false }));
        seed(1, { skills: { math: { level: 8 } }, theme: 'minecraft', stats: {} });
        seed(2, { skills: { math: { level: 9 } }, theme: 'spy', stats: {} });
        render(<App />);
        call(ui.reset.onConfirm);
        expect(save(2)).toBeNull();
        expect(save(1).skills.math.level).toBe(8);
        expect(read('heroProfileNames_v1')).toEqual({ 1: 'Tom', 2: 'Player 2', 3: 'Zoé' });
        expect(read('heroParentStatus_v1')).toEqual({ 1: true, 2: false, 3: false });
        expect(reload).toHaveBeenCalledTimes(1);
    });

    it('D-80 : la bordure et la couleur du profil sont effacées (avant : gardées, même verrouillées)', () => {
        localStorage.setItem('borderEffect_p1', 'rainbow');
        localStorage.setItem('borderColor_p1', '#123456');
        render(<App />);
        call(ui.reset.onConfirm);
        expect(localStorage.getItem('borderEffect_p1')).toBeNull();
        expect(localStorage.getItem('borderColor_p1')).toBeNull();
    });
});

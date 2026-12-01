/**
 * Caractérisation de l'état du jeu (D-05 étape 5, futur useGameState), dans App.jsx :
 * compétences, thème, stats, cosmétiques, sauvegarde automatique, bordures et achievements débloqués,
 * changement de difficulté. Les tiroirs, les cartes et le toast sont remplacés par des versions de test
 * qui enregistrent ce qu'ils reçoivent ; on appelle leurs actions comme le ferait le joueur.
 * Le reste d'App.jsx est réel ; on lit la sauvegarde réécrite dans localStorage.
 * Ces tests ne doivent pas être modifiés pendant le refactoring.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, act, cleanup } from '@testing-library/react';
import App from '../../../app/App';
import * as sounds from '../../../services/soundManager';
import { calculateMobHealth } from '../../../domain/gameUtils';

// Dernières props reçues par les composants remplacés.
const ui = { cosmetics: null, settings: null, cards: {}, toast: null };

vi.mock('../../../components/drawers/CosmeticsDrawer', () => ({
    default: (props) => {
        ui.cosmetics = props;
        return null;
    },
}));
vi.mock('../../../components/drawers/SettingsDrawer', () => ({
    default: (props) => {
        ui.settings = props;
        return null;
    },
}));
vi.mock('../../../components/skills/SkillCard', () => ({
    default: (props) => {
        ui.cards[props.config.id] = props;
        return null;
    },
}));
vi.mock('../../../components/ui/AchievementToast', () => ({
    default: (props) => {
        ui.toast = props;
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
const save = (id = 1) => JSON.parse(localStorage.getItem(`heroSkills_v23_p${id}`));
const wait = (ms) => act(() => vi.advanceTimersByTime(ms));
const call = (fn, ...args) => act(() => fn(...args));

beforeEach(() => {
    localStorage.clear();
    ui.cosmetics = null;
    ui.settings = null;
    ui.cards = {};
    ui.toast = null;
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    vi.clearAllMocks();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.resolve());
});

afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
});

describe('état du jeu : chargement (caractérisation)', () => {
    it('cosmétiques par défaut : bordure « solid », couleur #FFD700, écrites au démarrage', () => {
        render(<App />);
        expect(ui.cosmetics).toMatchObject({
            activeTheme: 'minecraft',
            selectedBorder: 'solid',
            borderColor: '#FFD700',
        });
        expect(localStorage.getItem('borderEffect_p1')).toBe('solid');
        expect(localStorage.getItem('borderColor_p1')).toBe('#FFD700');
    });

    it('cosmétiques et thème relus depuis la sauvegarde du profil', () => {
        seed(1, { skills: {}, theme: 'kpop', stats: {} });
        localStorage.setItem('borderEffect_p1', 'rainbow');
        localStorage.setItem('borderColor_p1', '#00FF00');
        render(<App />);
        expect(ui.cosmetics).toMatchObject({ activeTheme: 'kpop', selectedBorder: 'rainbow', borderColor: '#00FF00' });
    });

    it('stats sauvegardées complétées avec les valeurs par défaut', () => {
        seed(1, { skills: {}, theme: 'minecraft', stats: { totalDeaths: 4 } });
        render(<App />);
        expect(save().stats).toMatchObject({ totalDeaths: 4, themeChanges: 0, borderChanges: 0, phantomsCaught: 0 });
    });
});

describe('état du jeu : thème (caractérisation)', () => {
    it('nouveau thème : sauvegardé, +1 changement de thème', () => {
        render(<App />);
        call(ui.cosmetics.setActiveTheme, 'kpop');
        expect(ui.cosmetics.activeTheme).toBe('kpop');
        expect(save()).toMatchObject({ theme: 'kpop', stats: { themeChanges: 1 } });
    });

    it('même thème : rien ne change', () => {
        render(<App />);
        call(ui.cosmetics.setActiveTheme, 'minecraft');
        expect(save().stats.themeChanges).toBe(0);
    });

    it('1er changement : achievement « fashion_forward » 100 ms plus tard, une seule fois', () => {
        render(<App />);
        call(ui.cosmetics.setActiveTheme, 'kpop');
        expect(sounds.playAchievement).not.toHaveBeenCalled();
        wait(100);
        expect(ui.toast).toEqual({ achievementId: 'fashion_forward', tierIndex: null });
        expect(sounds.playAchievement).toHaveBeenCalledTimes(1);
        call(ui.cosmetics.setActiveTheme, 'spy');
        wait(100);
        expect(sounds.playAchievement).toHaveBeenCalledTimes(1);
        expect(save().stats.themeChanges).toBe(2);
    });
});

describe('état du jeu : bordure et couleur (caractérisation)', () => {
    it('nouvelle bordure : sauvegardée, +1 changement, achievement « framed »', () => {
        render(<App />);
        call(ui.cosmetics.setSelectedBorder, 'rainbow');
        expect(localStorage.getItem('borderEffect_p1')).toBe('rainbow');
        expect(save().stats.borderChanges).toBe(1);
        wait(100);
        expect(ui.toast).toEqual({ achievementId: 'framed', tierIndex: null });
    });

    it('même bordure : rien ne change', () => {
        render(<App />);
        call(ui.cosmetics.setSelectedBorder, 'solid');
        expect(save().stats.borderChanges).toBe(0);
    });

    it('couleur : sauvegardée, sans compter de changement de bordure', () => {
        render(<App />);
        call(ui.cosmetics.setBorderColor, '#123456');
        expect(localStorage.getItem('borderColor_p1')).toBe('#123456');
        expect(save().stats.borderChanges).toBe(0);
    });
});

describe('état du jeu : difficulté d’une compétence (caractérisation)', () => {
    it('nouvelle difficulté : mob à pleine santé pour cette difficulté, niveau et XP inchangés', () => {
        seed(1, { skills: { math: { level: 30, xp: 7, difficulty: 1, mobHealth: 5 } }, theme: 'minecraft', stats: {} });
        render(<App />);
        call(ui.cards.math.setDifficulty, 3);
        expect(save().skills.math).toMatchObject({
            level: 30,
            xp: 7,
            difficulty: 3,
            mobHealth: calculateMobHealth(3),
            mobMaxHealth: calculateMobHealth(3),
        });
        expect(save().skills.reading.difficulty).toBe(1);
    });

    it('difficulté maximale proposée : 1 par tranche de 20 niveaux, plafonnée à 7', () => {
        seed(1, { skills: { math: { level: 45 }, reading: { level: 500 } }, theme: 'minecraft', stats: {} });
        render(<App />);
        expect(ui.cards.math.unlockedDifficulty).toBe(3);
        expect(ui.cards.reading.unlockedDifficulty).toBe(7);
        expect(ui.cards.writing.unlockedDifficulty).toBe(1);
    });
});

describe('état du jeu : bordures et achievements débloqués (caractérisation)', () => {
    it('nouveau profil : rien de débloqué', () => {
        render(<App />);
        expect(ui.cosmetics.unlockedBorders).toEqual([]);
        expect(ui.cosmetics.unlockedAchievements).toEqual([]);
    });

    it('bordures : un nom par badge (1 = Wood … 8 = Obsidian), Star au niveau 180, sans doublon', () => {
        const skills = {
            reading: { level: 1, earnedBadges: [2, 0, 9] },
            math: { level: 1, earnedBadges: [1, 2, 8] },
            writing: { level: 180 },
            cleaning: { level: 1, earnedBadges: 'pas un tableau' },
        };
        seed(1, { skills, theme: 'minecraft', stats: {} });
        render(<App />);
        expect(ui.cosmetics.unlockedBorders).toEqual(['Stone', 'Wood', 'Obsidian', 'Star']);
    });

    it('achievements des bordures spéciales : speed_demon (10 combats), full_set (8 badges)', () => {
        seed(1, {
            skills: { math: { level: 1, earnedBadges: [1, 2, 3, 4, 5, 6, 7, 8] } },
            theme: 'minecraft',
            stats: { battlesThisSession: 10 },
        });
        render(<App />);
        expect(ui.cosmetics.unlockedAchievements).toEqual(['speed_demon', 'full_set']);
    });
});

describe('état du jeu : changement de profil (caractérisation)', () => {
    it('compétences et thème du nouveau profil chargés et sauvegardés sous sa clé', () => {
        seed(2, { skills: { math: { level: 9 } }, theme: 'spy', stats: {} });
        render(<App />);
        call(ui.settings.onSwitchProfile, 2);
        expect(save(2)).toMatchObject({ theme: 'spy', skills: { math: { level: 9 } } });
        expect(localStorage.getItem('currentProfile_v1')).toBe('2');
    });

    it('D-72 : changer de profil charge les stats et la bordure du nouveau profil, sans les écraser', () => {
        seed(1, { skills: {}, theme: 'minecraft', stats: { totalDeaths: 4 } });
        seed(2, { skills: {}, theme: 'spy', stats: { totalDeaths: 99 } });
        localStorage.setItem('borderEffect_p1', 'rainbow');
        localStorage.setItem('borderEffect_p2', 'solid');
        render(<App />);
        call(ui.settings.onSwitchProfile, 2);
        expect(save(2).stats.totalDeaths).toBe(99);
        expect(localStorage.getItem('borderEffect_p2')).toBe('solid');
        expect(ui.cosmetics.selectedBorder).toBe('solid');
        expect(save(1).stats.totalDeaths).toBe(4);
    });

    it('D-77 : « Speed Demon » compte les victoires de la session : compteur remis à 0 au démarrage, meilleur score gardé', () => {
        seed(1, { skills: {}, theme: 'minecraft', stats: { battlesThisSession: 9 } });
        render(<App />);
        expect(save().stats.battlesThisSession).toBe(0);
        expect(save().stats.bestBattlesInSession).toBe(9);
    });
});

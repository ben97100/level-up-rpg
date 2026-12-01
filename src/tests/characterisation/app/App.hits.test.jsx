/**
 * Caractérisation des effets visibles d'un coup (D-05 étape 8, futur useBattle 2/2), dans App.jsx :
 * chiffres de dégâts, sons, cœurs du joueur, soin du boss, écrans « YOU DIED » et « LEVEL RESTORED! »,
 * coffre de récompense et achievements. Les règles du coup (PV, XP, niveaux) sont déjà figées par
 * App.combat.test.jsx. Les cartes, les cœurs, le Phantom et le toast sont remplacés par des versions
 * de test qui enregistrent ce qu'elles reçoivent. Hasard fixé à 0 ; minuteries simulées.
 * Ces tests ne doivent pas être modifiés pendant le refactoring.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act, cleanup } from '@testing-library/react';
import App from '../../../app/App';
import * as sounds from '../../../services/soundManager';
import { calculateXPToLevel } from '../../../domain/gameUtils';

const ui = { cards: {}, phantom: null, toast: null };

vi.mock('../../../components/skills/SkillCard', () => ({
    default: (props) => {
        ui.cards[props.config.id] = props;
        return null;
    },
}));
vi.mock('../../../components/ui/PixelHeart', () => ({
    default: ({ filled }) => <span data-heart={filled ? 'full' : 'empty'} />,
}));
vi.mock('../../../components/app/PhantomEvent', () => ({
    default: (props) => {
        ui.phantom = props;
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

const seed = (skills) =>
    localStorage.setItem('heroSkills_v23_p1', JSON.stringify({ skills, theme: 'minecraft', stats: {} }));
const call = (fn, ...args) => act(() => fn(...args));
const wait = (ms) => act(() => vi.advanceTimersByTime(ms));
const card = (id = 'math') => ui.cards[id];
const right = () => call(card().onMathSubmit, false); // bonne réponse
const wrong = (id = 'math') => call(card(id).onMathSubmit, 'WRONG');
let container;
const hearts = () => container.querySelectorAll('[data-heart="full"]').length;
const startMath = () => call(card().onStartBattle);

beforeEach(() => {
    localStorage.clear();
    ui.cards = {};
    ui.phantom = null;
    ui.toast = null;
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
});

const renderApp = () => ({ container } = render(<App />));

describe('bonne réponse : chiffres de dégâts et sons (caractérisation)', () => {
    it('coup non fatal : chiffre de dégâts sur la carte en combat, son « blessé », son de coup', () => {
        renderApp();
        startMath();
        const mob = card().data.mathMob; // D-16 : le mob affiché sur la carte Maths (avant : currentMob)
        right();
        expect(card().damageNumbers).toEqual([{ id: 1, skillId: 'math', val: 12, x: -50, y: -25 }]);
        expect(card('reading').damageNumbers).toEqual([]);
        expect(sounds.playMobHurt).toHaveBeenCalledWith(mob);
        expect(sounds.playMobDeath).not.toHaveBeenCalled();
        expect(sounds.playSuccessfulHit).toHaveBeenCalledTimes(1);
    });

    it('le chiffre disparaît 800 ms après le coup ; chaque coup a son numéro', () => {
        renderApp();
        startMath();
        right();
        wait(500);
        right();
        expect(card().damageNumbers.map((d) => d.id)).toEqual([1, 2]);
        wait(300);
        expect(card().damageNumbers.map((d) => d.id)).toEqual([2]);
        wait(500);
        expect(card().damageNumbers).toEqual([]);
    });

    it('coup fatal : son « mort du mob » (avec le mob d’avant le coup), dégâts non réduits aux PV restants', () => {
        seed({ math: { level: 1, mobHealth: 1, mobMaxHealth: 60 } });
        renderApp();
        startMath();
        const mob = card().data.mathMob; // D-16 : le mob affiché sur la carte Maths (avant : currentMob)
        right();
        expect(sounds.playMobDeath).toHaveBeenCalledWith(mob);
        expect(sounds.playMobHurt).not.toHaveBeenCalled();
        expect(card().damageNumbers[0].val).toBe(12);
    });

    it('Memory gagné : ni chiffre de dégâts, ni son de coup', () => {
        renderApp();
        call(card('memory').onStartBattle);
        call(card('memory').onMathSubmit, 'WIN');
        expect(card('memory').damageNumbers).toEqual([]);
        expect(sounds.playSuccessfulHit).not.toHaveBeenCalled();
    });
});

describe('bonne réponse : récompenses (caractérisation)', () => {
    it('1re victoire : achievement « first_steps » 100 ms plus tard', () => {
        seed({ math: { level: 1, mobHealth: 1, mobMaxHealth: 60 } });
        renderApp();
        startMath();
        right();
        expect(ui.toast).toBeNull();
        wait(100);
        expect(ui.toast).toEqual({ achievementId: 'first_steps', tierIndex: null });
        expect(sounds.playAchievement).toHaveBeenCalledTimes(1);
    });

    it('boss vaincu (nouveau badge) : coffre « LEVEL 20 REACHED! », disparaît après 4 s', () => {
        seed({ math: { level: 20, xp: calculateXPToLevel(1, 20), mobHealth: 1, mobMaxHealth: 60 } });
        renderApp();
        startMath();
        right();
        expect(screen.getByText('LEVEL 20 REACHED!')).toBeTruthy();
        expect(screen.getByText('New Rank!')).toBeTruthy();
        expect(screen.getByText('Spark Circuit')).toBeTruthy(); // nom « fantasy » de Maths
        expect(sounds.playNotification).toHaveBeenCalled();
        expect(sounds.playLevelUp).toHaveBeenCalledTimes(1);
        wait(4000);
        expect(screen.queryByText('LEVEL 20 REACHED!')).toBeNull();
    });

    it('niveau perdu récupéré : écran « LEVEL RESTORED! » pendant 2 s', () => {
        seed({ math: { level: 5, mobHealth: 1, mobMaxHealth: 60, lostLevel: true, recoveryDifficulty: 1 } });
        renderApp();
        startMath();
        right();
        expect(screen.getByText('LEVEL RESTORED!')).toBeTruthy();
        wait(1999);
        expect(screen.queryByText('LEVEL RESTORED!')).toBeTruthy();
        wait(1);
        expect(screen.queryByText('LEVEL RESTORED!')).toBeNull();
    });
});

describe('mauvaise réponse : cœurs et boss (caractérisation)', () => {
    it('10 cœurs au départ ; mob normal : un cœur en moins', () => {
        renderApp();
        expect(hearts()).toBe(10);
        startMath();
        wrong();
        expect(hearts()).toBe(9);
        expect(sounds.playFail).toHaveBeenCalledTimes(1);
    });

    it('boss : aucun cœur perdu, animation de soin sur la carte pendant 600 ms', () => {
        seed({ math: { level: 20, mobHealth: 5, mobMaxHealth: 60 } });
        renderApp();
        startMath();
        wrong();
        expect(hearts()).toBe(10);
        expect(card().bossHealing).toBe(true);
        expect(card('reading').bossHealing).toBe(false);
        wait(600);
        expect(card().bossHealing).toBe(false);
    });

    it('D-85 : mauvaise réponse hors combat : aucun cœur perdu', () => {
        renderApp();
        wrong('reading');
        expect(hearts()).toBe(10);
    });

    it('D-79 : cœurs pleins au début de chaque combat', () => {
        renderApp();
        startMath();
        wrong();
        wrong();
        expect(hearts()).toBe(8);
        call(card().onEndBattle);
        startMath();
        expect(hearts()).toBe(10);
    });
});

describe('mort du joueur (caractérisation)', () => {
    it('10e erreur : « YOU DIED », cœurs remis à 10, achievement « ouch », combat quitté après 2 s', () => {
        renderApp();
        startMath();
        for (let i = 0; i < 10; i++) wrong();
        expect(screen.getByText('YOU DIED')).toBeTruthy();
        expect(hearts()).toBe(10);
        expect(sounds.playDeath).toHaveBeenCalledTimes(1);
        wait(100);
        expect(ui.toast).toEqual({ achievementId: 'ouch', tierIndex: null });
        expect(ui.phantom.battlingSkillId).toBe('math');
        wait(1900);
        expect(screen.queryByText('YOU DIED')).toBeNull();
        expect(ui.phantom.battlingSkillId).toBeNull();
    });
});

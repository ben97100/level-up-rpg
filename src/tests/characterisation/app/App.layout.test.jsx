/**
 * Caractérisation de l'affichage d'App.jsx (D-05 étape 11, découpage du JSX en composants).
 * 1. Photos (snapshots) du DOM produit par App dans plusieurs situations : le découpage doit
 *    produire exactement le même DOM. Les composants enfants lourds (cartes, tiroirs, fenêtres,
 *    styles globaux, Phantom, toast) sont remplacés par des versions de test qui affichent
 *    seulement les props reçues : la photo capture le JSX propre à App et ce qu'il transmet.
 * 2. Comportement des boutons et fonds assombris (ouvrir/fermer les tiroirs, sons).
 * 3. Aura du mob donnée à chaque carte (getAuraForSkill).
 * Hasard fixé à 0, date fixée, minuteries simulées.
 * Ces tests ne doivent pas être modifiés pendant le refactoring.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import App from '../../../app/App';
import * as sounds from '../../../services/soundManager';

const { stub, ui } = vi.hoisted(() => {
    const ui = {};
    // Résumé lisible et stable des props (fonctions et gros objets abrégés).
    const levels = (skills) => Object.fromEntries(Object.entries(skills).map(([id, s]) => [id, s.level]));
    const shorten = {
        skills: levels,
        currentSkills: levels,
        data: (d) => ({ level: d.level, difficulty: d.difficulty, mobHealth: d.mobHealth }),
        themeData: (t) => t.name,
        config: (c) => c.id,
        stats: (st) => Object.keys(st).sort(),
    };
    const summarize = (key, value) => {
        if (typeof value === 'function') return '[fn]';
        if (value && value.$$typeof) return '[element]';
        return value && shorten[key] ? shorten[key](value) : value;
    };
    const stub = (name) => (props) => {
        ui[name] = ui[name] || {};
        ui[name][props.config?.id ?? 'last'] = props;
        return <div data-stub={name} data-props={JSON.stringify(props, summarize)} />;
    };
    return { stub, ui };
});

vi.mock('../../../components/ui/GlobalStyles', () => ({ default: stub('GlobalStyles') }));
vi.mock('../../../components/ui/PixelHeart', () => ({ default: stub('PixelHeart') }));
vi.mock('../../../components/skills/SkillCard', () => ({ default: stub('SkillCard') }));
vi.mock('../../../components/drawers/SettingsDrawer', () => ({ default: stub('SettingsDrawer') }));
vi.mock('../../../components/drawers/CosmeticsDrawer', () => ({ default: stub('CosmeticsDrawer') }));
vi.mock('../../../components/drawers/MenuDrawer', () => ({ default: stub('MenuDrawer') }));
vi.mock('../../../components/modals/ResetModal', () => ({ default: stub('ResetModal') }));
vi.mock('../../../components/modals/BugReportModal', () => ({ default: stub('BugReportModal') }));
vi.mock('../../../components/app/PhantomEvent', () => ({ default: stub('PhantomEvent') }));
vi.mock('../../../components/ui/AchievementToast', () => ({ default: stub('AchievementToast') }));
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
const props = (name, id = 'last') => ui[name][id];
let container;
const renderApp = () => ({ container } = render(<App />));
// Boutons repérés par leur icône (lucide-react ajoute la classe « lucide-<nom> »).
const iconButton = (name) => container.querySelector(`.lucide-${name}`).closest('button');
const settingsButton = () => iconButton('settings');
const cosmeticsButton = () => iconButton('sparkles');
const menuButton = () => iconButton('menu');
const bugButton = () => iconButton('bug');
const backdrops = () => container.querySelectorAll('.fixed.inset-0.bg-black\\/50');

beforeEach(() => {
    localStorage.clear();
    for (const key of Object.keys(ui)) delete ui[key];
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    vi.setSystemTime(new Date('2026-01-15T10:00:00Z'));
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

describe('affichage : photos du DOM (caractérisation)', () => {
    it('écran d’accueil', () => {
        renderApp();
        expect(container.firstChild).toMatchSnapshot();
    });

    it.each([
        ['réglages', () => settingsButton()],
        ['cosmétiques', () => cosmeticsButton()],
        ['menu', () => menuButton()],
        ['signalement de bug', () => bugButton()],
    ])('tiroir ouvert : %s', (_name, getButton) => {
        renderApp();
        fireEvent.click(getButton());
        expect(container.firstChild).toMatchSnapshot();
    });

    it('en combat (Maths), avec un chiffre de dégâts et un cœur perdu', () => {
        renderApp();
        call(props('SkillCard', 'math').onStartBattle);
        call(props('SkillCard', 'math').onMathSubmit, false);
        call(props('SkillCard', 'math').onMathSubmit, 'WRONG');
        expect(container.firstChild).toMatchSnapshot();
    });

    it('coffre, « LEVEL RESTORED! » et toast affichés', () => {
        seed({ math: { level: 5, mobHealth: 1, mobMaxHealth: 60, lostLevel: true, recoveryDifficulty: 1 } });
        renderApp();
        call(props('PhantomEvent').onAwardLevel, 'reading');
        call(props('SkillCard', 'math').onStartBattle);
        call(props('SkillCard', 'math').onMathSubmit, false);
        wait(100); // toast « first_steps »
        expect(container.firstChild).toMatchSnapshot();
    });

    it('« YOU DIED »', () => {
        renderApp();
        call(props('SkillCard', 'math').onStartBattle);
        for (let i = 0; i < 10; i++) call(props('SkillCard', 'math').onMathSubmit, 'WRONG');
        expect(screen.getByText('YOU DIED')).toBeTruthy();
        expect(container.firstChild).toMatchSnapshot();
    });

    it('carrousel tourné de 2 cartes vers la gauche, plein écran', () => {
        renderApp();
        fireEvent.click(container.querySelector('path[d="M 50 25 Q 15 225 50 425"]').closest('button'));
        fireEvent.click(container.querySelector('path[d="M 50 25 Q 15 225 50 425"]').closest('button'));
        document.fullscreenElement = document.body;
        act(() => document.dispatchEvent(new Event('fullscreenchange')));
        delete document.fullscreenElement;
        expect(container.firstChild).toMatchSnapshot();
    });
});

describe('tiroirs : ouvrir et fermer (caractérisation)', () => {
    it.each([
        ['SettingsDrawer', () => settingsButton()],
        ['CosmeticsDrawer', () => cosmeticsButton()],
        ['MenuDrawer', () => menuButton()],
    ])('%s : le bouton l’ouvre (son), le fond assombri le ferme (son)', (name, getButton) => {
        renderApp();
        fireEvent.click(getButton());
        expect(props(name).isOpen).toBe(true);
        expect(backdrops()).toHaveLength(1);
        fireEvent.click(backdrops()[0]);
        expect(props(name).isOpen).toBe(false);
        expect(sounds.playClick).toHaveBeenCalledTimes(2);
    });

    it('un seul tiroir à la fois : ouvrir l’un ferme les autres', () => {
        renderApp();
        fireEvent.click(settingsButton());
        fireEvent.click(cosmeticsButton());
        expect(props('SettingsDrawer').isOpen).toBe(false);
        expect(props('CosmeticsDrawer').isOpen).toBe(true);
        fireEvent.click(menuButton());
        expect(props('CosmeticsDrawer').isOpen).toBe(false);
        expect(props('MenuDrawer').isOpen).toBe(true);
        fireEvent.click(settingsButton());
        expect(props('MenuDrawer').isOpen).toBe(false);
    });

    it('bug : ferme tous les tiroirs et ouvre la fenêtre ; sa croix la ferme (sans son)', () => {
        renderApp();
        fireEvent.click(menuButton());
        fireEvent.click(bugButton());
        expect(props('MenuDrawer').isOpen).toBe(false);
        expect(props('BugReportModal').isOpen).toBe(true);
        vi.clearAllMocks();
        call(props('BugReportModal').onClose);
        expect(props('BugReportModal').isOpen).toBe(false);
        expect(sounds.playClick).not.toHaveBeenCalled();
    });

    it('réinitialisation : demandée depuis les réglages, fenêtre fermée par sa croix', () => {
        renderApp();
        call(props('SettingsDrawer').onReset);
        expect(props('ResetModal').isOpen).toBe(true);
        call(props('ResetModal').onClose);
        expect(props('ResetModal').isOpen).toBe(false);
    });
});

describe('aura du mob donnée aux cartes (caractérisation)', () => {
    const aura = (id) => props('SkillCard', id).mobAura;
    const auras = { readingMobAura: 'r', mathMobAura: 'm', writingMobAura: 'w', patternMobAura: 'p' };

    it('mob normal : l’aura propre à chaque compétence de combat ; Memory et Cleaning : aucune', () => {
        const extra = { ...auras, currentBossAura: 'B', currentMinibossAura: 'M' };
        seed({
            reading: { level: 1, ...extra },
            math: { level: 1, ...extra },
            writing: { level: 1, ...extra },
            patterns: { level: 1, ...extra },
            memory: { level: 20, ...extra },
            cleaning: { level: 10, ...extra },
        });
        renderApp();
        expect([aura('reading'), aura('math'), aura('writing'), aura('patterns')]).toEqual(['r', 'm', 'w', 'p']);
        expect([aura('memory'), aura('cleaning')]).toEqual([null, null]);
    });

    it('mini-boss (niveau 10) et boss (niveau 20) : leur propre aura', () => {
        seed({
            reading: { level: 10, readingMobAura: 'r', currentMinibossAura: 'M', currentBossAura: 'B' },
            math: { level: 20, mathMobAura: 'm', currentMinibossAura: 'M', currentBossAura: 'B' },
        });
        renderApp();
        expect([aura('reading'), aura('math')]).toEqual(['M', 'B']);
    });
});

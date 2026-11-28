/**
 * Caractérisation de la carte elle-même dans SkillCard.jsx (D-06 étape 5) :
 * couleur et bordure selon le niveau, bordure choisie, gemme, image et nom du mob, barre de PV, XP,
 * bouton de combat, carte de combat (portail + panneau « BATTLE »), sélecteur de difficulté.
 * Photos (snapshots) du DOM dans plusieurs situations + tests ciblés des règles.
 * Hasard fixé à 0, minuteries simulées (Simon). Ces tests ne doivent pas être modifiés pendant le refactoring.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import SkillCard from '../../../../components/skills/SkillCard';
import { SKILL_DATA, THEME_CONFIG, HOSTILE_MOBS, DIFFICULTY_IMAGES } from '../../../../constants/gameData';
import { calculateXPToLevel } from '../../../../domain/gameUtils';

vi.mock('../../../../services/soundManager', () => ({ playClick: vi.fn(), getSfxVolume: vi.fn(() => 0.5) }));

const skill = (id) => SKILL_DATA.find((s) => s.id === id);
const CHALLENGES = {
    reading: { type: 'reading', question: 'CAT', answer: 'CAT' },
    math: { type: 'math', question: '5 + 7', answer: '12' },
    writing: { type: 'writing', question: 'Spell it!', answer: 'CAKE', images: ['a.png'] },
    cleaning: { type: 'manual', question: 'Task Complete?', answer: 'yes' },
    memory: { type: 'memory', question: 'Find Pairs!', answer: 'WIN' },
    patterns: { type: 'patterns', question: 'Simon Says!', answer: 'WIN' },
};
let callbacks;
const props = (overrides = {}) => {
    const id = overrides.id ?? 'reading';
    return {
        config: skill(id),
        data: { level: 1, xp: 10, difficulty: 1, mobHealth: 60, mobMaxHealth: 60, earnedBadges: [] },
        themeData: THEME_CONFIG.minecraft,
        isCenter: true,
        isBattling: false,
        mobName: 'Zombie',
        mobAura: null,
        challenge: CHALLENGES[id],
        isListening: false,
        spokenText: '',
        damageNumbers: [],
        ...callbacks,
        difficulty: 1,
        unlockedDifficulty: 3,
        selectedBorder: 'solid',
        borderColor: '#FFD700',
        bossHealing: false,
        audioPlayer: { play: vi.fn() },
        ...overrides,
    };
};
let view;
const renderCard = (overrides = {}) => {
    const { id: _id, ...rest } = overrides;
    view = render(<SkillCard {...props({ ...rest, id: overrides.id })} />);
    return view;
};
const card = () => document.body.querySelector('.w-\\[300px\\].h-\\[600px\\]');

beforeEach(() => {
    callbacks = {
        onStartBattle: vi.fn(),
        onEndBattle: vi.fn(),
        onMathSubmit: vi.fn(),
        onMicClick: vi.fn(),
        setDifficulty: vi.fn(),
    };
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    vi.spyOn(Math, 'random').mockReturnValue(0);
});

afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
});

describe('carte : photos du DOM (caractérisation)', () => {
    it.each(['reading', 'math', 'writing', 'cleaning', 'memory', 'patterns'])('%s, au carrousel', (id) => {
        renderCard({ id });
        expect(view.container.firstChild).toMatchSnapshot();
    });

    it('carte de côté (pas au centre), niveau 45', () => {
        renderCard({ isCenter: false, data: { level: 45, xp: 0, difficulty: 2, mobHealth: 30, mobMaxHealth: 60 } });
        expect(view.container.firstChild).toMatchSnapshot();
    });

    it.each(['reading', 'memory', 'cleaning', 'patterns'])('%s, en combat (portail)', (id) => {
        renderCard({ id, isBattling: true, mobAura: id === 'reading' ? 'lava' : null });
        expect(document.body.lastElementChild).toMatchSnapshot();
    });
});

describe('carte : niveau, bordure, gemme (caractérisation)', () => {
    const levelBadge = () => screen.getByText(/^Lvl /);

    it.each([
        [1, 'text-white', 'border-stone-500'],
        [20, 'text-amber-700', 'border-wood'],
        [40, 'text-stone-400', 'border-stone'],
        [60, 'text-yellow-400', 'border-gold'],
        [80, 'text-gray-200', 'border-iron'],
        [100, 'text-emerald-400', 'border-emerald'],
        [120, 'text-cyan-300', 'border-diamond'],
        [140, 'text-gray-500', 'border-netherite'],
        [160, 'text-rainbow', 'border-netherite'],
    ])('niveau %i : texte %s, bordure %s (bordure « gradient », sans couleur fixe)', (level, text, border) => {
        renderCard({ data: { level, xp: 0, mobHealth: 60, mobMaxHealth: 60 }, selectedBorder: 'gradient' });
        expect(levelBadge().className).toContain(text);
        expect(card().className).not.toContain(border); // un effet de bordure remplace la bordure du niveau
        cleanup();
        renderCard({ data: { level, xp: 0, mobHealth: 60, mobMaxHealth: 60 }, selectedBorder: null });
        expect(card().className).toContain(border);
    });

    it('bordure « solid » : jaune fixe et halo ; « solid-picker » : couleur choisie', () => {
        renderCard({ selectedBorder: 'solid', borderColor: '#123456' });
        expect(card().style.borderColor).toBe('rgb(255, 215, 0)'); // #FFD700 (jsdom écrit en rgb)
        expect(card().style.boxShadow).toBe('rgb(255, 215, 0) 0px 0px 20px, rgb(255, 215, 0) 0px 0px 40px');
        cleanup();
        renderCard({ selectedBorder: 'solid-picker', borderColor: '#123456' });
        expect(card().style.borderColor).toBe('rgb(18, 52, 86)'); // #123456
    });

    it('bordures à effet : classe « border-effect-… » ; gradient et sparkle reçoivent la couleur', () => {
        renderCard({ selectedBorder: 'sparkle', borderColor: '#00ff00' });
        expect(card().className).toContain('border-effect-sparkle');
        expect(card().style.getPropertyValue('--border-color')).toBe('#00ff00');
        cleanup();
        renderCard({ selectedBorder: 'rainbow' });
        expect(card().className).toContain('border-effect-rainbow');
        expect(card().style.getPropertyValue('--border-color')).toBe('');
    });

    it('carte de côté : bordure grise, sans effet ni style', () => {
        renderCard({ isCenter: false, selectedBorder: 'rainbow' });
        expect(card().className).toContain('border-stone-700');
        expect(card().className).not.toContain('border-effect');
    });

    it('gemme : au centre, à partir du niveau 20 seulement', () => {
        renderCard({ data: { level: 19, xp: 0, mobHealth: 60, mobMaxHealth: 60 } });
        expect(document.body.querySelector('.gem-socket')).toBeNull();
        cleanup();
        renderCard({ data: { level: 20, xp: 0, mobHealth: 60, mobMaxHealth: 60 } });
        expect(document.body.querySelector('.gem-socket')).toBeTruthy();
        cleanup();
        renderCard({ isCenter: false, data: { level: 20, xp: 0, mobHealth: 60, mobMaxHealth: 60 } });
        expect(document.body.querySelector('.gem-socket')).toBeNull();
    });
});

describe('carte : mob, PV, XP (caractérisation)', () => {
    it('mob inconnu : remplacé par un Zombie (image et nom)', () => {
        renderCard({ mobName: 'Inconnu' });
        expect(screen.getByAltText('Zombie').getAttribute('src')).toBe(HOSTILE_MOBS.Zombie);
        expect(screen.getByText('Zombie')).toBeTruthy();
    });

    it('Memory : icône de ferme ; Nettoyage : coffre du thème', () => {
        renderCard({ id: 'memory', mobName: 'Bee' });
        expect(screen.getByAltText('Bee').getAttribute('src')).toBe('assets/skills/farm_icon.png');
        cleanup();
        renderCard({ id: 'cleaning', mobName: 'Chest' });
        expect(screen.getByAltText('Chest').getAttribute('src')).toBeTruthy();
    });

    it('aura en combat : adjectif devant le nom (panneau BATTLE) ; hors combat : nom seul', () => {
        renderCard({ isBattling: true, mobAura: 'lava' });
        const target = screen.getByText('Target').nextElementSibling.textContent;
        expect(target).not.toBe('Zombie');
        expect(target.endsWith('Zombie')).toBe(true);
    });

    it('PV : pourcentage arrondi ; PV absents : 100 %', () => {
        renderCard({ data: { level: 1, xp: 0, mobHealth: 20, mobMaxHealth: 60 } });
        expect(screen.getByText('33%')).toBeTruthy();
        cleanup();
        renderCard({ data: { level: 1, xp: 0 } });
        expect(screen.getByText('100%')).toBeTruthy();
    });

    it('chiffres de dégâts : affichés à leur position autour du mob', () => {
        renderCard({ damageNumbers: [{ id: 1, skillId: 'reading', val: 12, x: -50, y: 10 }] });
        const dmg = screen.getByText('-12');
        expect(dmg.style.left).toBe('calc(50% - 50px)'); // « + -50px » simplifié par jsdom
        expect(dmg.style.top).toBe('calc(50% + 10px)');
    });

    it('XP en combat : xp / XP du niveau, barre plafonnée à 100 %', () => {
        renderCard({ isBattling: true, data: { level: 1, xp: 5, mobHealth: 60, mobMaxHealth: 60 } });
        expect(screen.getByText(`5 / ${calculateXPToLevel(1, 1)}`)).toBeTruthy();
        cleanup();
        renderCard({ isBattling: true, data: { level: 1, xp: 99999, mobHealth: 60, mobMaxHealth: 60 } });
        expect(document.body.querySelector('.from-green-600').style.width).toBe('100%');
    });
});

describe('carte : boutons et combat (caractérisation)', () => {
    it('bouton de combat : nom de l’action, couleurs tirées du fond de la carte ; clic : onStartBattle', () => {
        renderCard({ id: 'math' });
        const button = screen.getByText(skill('math').actionName);
        expect(button.style.background).toContain('linear-gradient');
        fireEvent.click(button);
        expect(callbacks.onStartBattle).toHaveBeenCalledTimes(1);
    });

    it('fond sans dégradé : bouton violet par défaut', () => {
        renderCard({ config: { ...skill('math'), colorStyle: { background: 'red' } } });
        const button = screen.getByText(skill('math').actionName);
        expect(button.style.borderColor).toBe('rgb(168, 85, 247)'); // #a855f7
    });

    it('combat : clic sur le fond → onEndBattle ; clic dans la carte → rien', () => {
        renderCard({ isBattling: true });
        fireEvent.click(card());
        expect(callbacks.onEndBattle).not.toHaveBeenCalled();
        fireEvent.click(document.body.querySelector('.fixed.inset-0.z-50'));
        expect(callbacks.onEndBattle).toHaveBeenCalledTimes(1);
    });

    it('panneau « BATTLE » : pas pour Memory ni Nettoyage', () => {
        for (const id of ['memory', 'cleaning']) {
            renderCard({ id, isBattling: true });
            expect(screen.queryByText('⚔ BATTLE ⚔')).toBeNull();
            cleanup();
        }
    });
});

describe('carte : sélecteur de difficulté (caractérisation)', () => {
    const minus = () => document.body.querySelector('svg.lucide-minus')?.closest('button');
    const plus = () => document.body.querySelector('svg.lucide-plus')?.closest('button');

    it('− et + : bornés entre 1 et la difficulté débloquée', () => {
        renderCard({ difficulty: 1, unlockedDifficulty: 3 });
        fireEvent.click(minus());
        expect(callbacks.setDifficulty).toHaveBeenLastCalledWith(1);
        fireEvent.click(plus());
        expect(callbacks.setDifficulty).toHaveBeenLastCalledWith(2);
        cleanup();
        renderCard({ difficulty: 3, unlockedDifficulty: 3 });
        fireEvent.click(plus());
        expect(callbacks.setDifficulty).toHaveBeenLastCalledWith(3);
    });

    it('image et numéro de la difficulté ; difficulté inconnue : image de la difficulté 1', () => {
        renderCard({ difficulty: 2 });
        expect(screen.getByAltText('Difficulty 2')).toBeTruthy();
        cleanup();
        renderCard({ difficulty: 9, unlockedDifficulty: 9 });
        expect(screen.getByAltText('Difficulty 9').getAttribute('src')).toBe(DIFFICULTY_IMAGES[1]);
    });

    it.each([
        ['Nettoyage', { id: 'cleaning' }],
        ['difficulté 2 pas encore débloquée', { unlockedDifficulty: 1 }],
        ['en combat (carte du centre)', { isBattling: true }],
    ])('caché : %s', (_label, overrides) => {
        renderCard(overrides);
        expect(minus()).toBeUndefined();
    });
});

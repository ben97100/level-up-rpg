/**
 * Caractérisation du mini-jeu Memory dans SkillCard.jsx (D-06 étape 1) :
 * jeu de cartes créé (paires selon la difficulté, mélange au hasard), retourner une carte,
 * paire trouvée ou ratée, blocage pendant la vérification, victoire, sortie du combat.
 * On affiche SkillCard seule (la carte en combat est dans un portail React : document.body).
 * Sons : soundManager remplacé par des espions, lecteur de sons injecté (faux).
 * Ces tests ne doivent pas être modifiés pendant le refactoring.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, act, cleanup } from '@testing-library/react';
import SkillCard from '../../../../components/skills/SkillCard';
import * as sounds from '../../../../services/soundManager';
import { SKILL_DATA, THEME_CONFIG, FRIENDLY_MOBS, BASE_ASSETS } from '../../../../constants/gameData';

vi.mock('../../../../services/soundManager', () => ({ playClick: vi.fn(), getSfxVolume: vi.fn(() => 0.5) }));

const memory = SKILL_DATA.find((s) => s.id === 'memory');
let audioPlayer;
let onMathSubmit;

const props = (overrides = {}) => ({
    config: memory,
    data: { level: 1, xp: 0, difficulty: 1, mobHealth: 60, mobMaxHealth: 60, earnedBadges: [] },
    themeData: THEME_CONFIG.minecraft,
    isCenter: true,
    isBattling: true,
    mobName: 'Bee',
    mobAura: null,
    challenge: { type: 'memory', question: 'Find Pairs!', answer: 'WIN' },
    isListening: false,
    spokenText: '',
    damageNumbers: [],
    onStartBattle: vi.fn(),
    onEndBattle: vi.fn(),
    onMathSubmit,
    onMicClick: vi.fn(),
    difficulty: 1,
    setDifficulty: vi.fn(),
    unlockedDifficulty: 7,
    selectedBorder: 'solid',
    borderColor: '#FFD700',
    bossHealing: false,
    audioPlayer,
    ...overrides,
});

let view;
const renderCard = (overrides) => (view = render(<SkillCard {...props(overrides)} />));
const rerender = (overrides) => view.rerender(<SkillCard {...props(overrides)} />);
const wait = (ms) => act(() => vi.advanceTimersByTime(ms));

// Grille et cartes (une carte a 2 images : le dos et la face ; une carte trouvée devient une case vide).
const grid = () => document.body.querySelector('.grid');
const slots = () => [...grid().children];
const isCard = (el) => el.querySelectorAll('img').length === 2;
const cards = () => slots().filter(isCard);
const face = (el) => el.querySelectorAll('img')[1].getAttribute('src');
const deck = () => slots().map((el) => (isCard(el) ? face(el) : null));
const pairOf = (el) => cards().filter((c) => c !== el && face(c) === face(el))[0];
const otherThan = (el) => cards().find((c) => face(c) !== face(el));
const played = () => audioPlayer.play.mock.calls.map(([src]) => src);

beforeEach(() => {
    audioPlayer = { play: vi.fn() };
    onMathSubmit = vi.fn();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    vi.clearAllMocks();
    vi.spyOn(Math, 'random').mockReturnValue(0);
});

afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
});

describe('Memory : jeu de cartes (caractérisation)', () => {
    it.each([
        [1, 3, 3],
        [2, 4, 4],
        [3, 5, 5],
        [4, 6, 4],
        [5, 7, 4],
        [6, 8, 4],
        [7, 10, 5],
    ])('difficulté %i : %i paires, grille de %i colonnes', (difficulty, pairs, cols) => {
        renderCard({ difficulty });
        expect(cards()).toHaveLength(pairs * 2);
        expect(grid().style.gridTemplateColumns).toBe(`repeat(${cols}, 1fr)`);
        for (const card of cards()) expect(pairOf(card)).toBeTruthy();
        expect(new Set(deck()).size).toBe(pairs);
        for (const src of deck()) expect(Object.values(FRIENDLY_MOBS)).toContain(src);
    });

    it('ordre des cartes et des tirages figés, avec un hasard qui varie (snapshot)', () => {
        let seed = 7;
        const calls = [];
        Math.random.mockImplementation(() => {
            seed = (seed * 16807) % 2147483647;
            calls.push(seed);
            return seed / 2147483647;
        });
        renderCard({ difficulty: 2 });
        expect({ deck: deck(), randomCalls: calls.length }).toMatchSnapshot();
    });

    it('pas en combat : pas de grille ; autre compétence : pas de cartes', () => {
        renderCard({ isBattling: false });
        expect(grid()).toBeNull();
        cleanup();
        renderCard({ config: SKILL_DATA.find((s) => s.id === 'math'), challenge: null });
        expect(document.body.querySelector('.grid')).toBeNull();
    });
});

describe('Memory : retourner les cartes (caractérisation)', () => {
    it('une carte : retournée, clic ; la recliquer : rien', () => {
        renderCard();
        const [a] = cards();
        fireEvent.click(a);
        expect(a.className).toContain('rotate-y-180');
        expect(sounds.playClick).toHaveBeenCalledTimes(1);
        fireEvent.click(a);
        expect(sounds.playClick).toHaveBeenCalledTimes(1);
    });

    it('paire trouvée : son « match » 300 ms après, les 2 cartes deviennent des cases vides', () => {
        renderCard();
        const [a] = cards();
        const b = pairOf(a);
        fireEvent.click(a);
        fireEvent.click(b);
        expect(played()).toEqual([]);
        wait(300);
        expect(played()).toEqual([BASE_ASSETS.audio.match]);
        expect(cards()).toHaveLength(4);
        expect(deck().filter((src) => src === null)).toHaveLength(2);
    });

    it('pendant la vérification (300 ms) : une 3e carte est bloquée', () => {
        renderCard();
        const [a] = cards();
        fireEvent.click(a);
        fireEvent.click(otherThan(a));
        const third = cards().find((c) => !c.className.includes('rotate-y-180'));
        fireEvent.click(third);
        expect(sounds.playClick).toHaveBeenCalledTimes(2);
        expect(third.className).not.toContain('rotate-y-180');
    });

    it('paire ratée : son « mismatch » et secousse 300 ms après, cartes retournées 500 ms plus tard', () => {
        renderCard();
        const [a] = cards();
        const b = otherThan(a);
        fireEvent.click(a);
        fireEvent.click(b);
        wait(300);
        expect(played()).toEqual([BASE_ASSETS.audio.mismatch]);
        expect(a.className).toContain('animate-shake-flipped');
        expect(b.className).toContain('animate-shake-flipped');
        wait(499);
        expect(a.className).toContain('rotate-y-180');
        wait(1);
        expect(a.className).not.toContain('rotate-y-180');
        expect(a.className).not.toContain('animate-shake-flipped');
        fireEvent.click(a); // de nouveau cliquable
        expect(a.className).toContain('rotate-y-180');
    });
});

describe('Memory : fin de partie (caractérisation)', () => {
    const findAllPairs = () => {
        while (cards().length) {
            const [a] = cards();
            const b = pairOf(a);
            fireEvent.click(a);
            fireEvent.click(b);
            wait(300);
        }
    };

    it('toutes les paires sans erreur : victoire parfaite (« WIN_PERFECT », D-75) 500 ms après la dernière paire', () => {
        renderCard();
        findAllPairs();
        expect(onMathSubmit).not.toHaveBeenCalled();
        wait(500);
        expect(onMathSubmit).toHaveBeenCalledWith('WIN_PERFECT'); // D-75 : avant, « WIN » (partie parfaite non comptée)
        expect(onMathSubmit).toHaveBeenCalledTimes(1);
    });

    it('sortie du combat : grille vidée ; retour en combat : nouveau jeu de cartes, tout remis à zéro', () => {
        renderCard();
        const [a] = cards();
        fireEvent.click(a);
        fireEvent.click(pairOf(a));
        wait(300);
        rerender({ isBattling: false });
        expect(grid()).toBeNull();
        const callsBefore = Math.random.mock.calls.length;
        rerender({ isBattling: true });
        expect(cards()).toHaveLength(6);
        expect(cards().some((c) => c.className.includes('rotate-y-180'))).toBe(false);
        expect(Math.random.mock.calls.length).toBeGreaterThan(callsBefore);
    });

    it('QUIRK : difficulté changée en pleine partie : cartes gardées, mais il faut plus de paires pour gagner (jamais)', () => {
        renderCard({ difficulty: 1 });
        rerender({ difficulty: 2 });
        expect(cards()).toHaveLength(6); // toujours 3 paires
        findAllPairs();
        wait(500);
        expect(onMathSubmit).not.toHaveBeenCalled(); // 3 paires trouvées sur 4 attendues
    });
});

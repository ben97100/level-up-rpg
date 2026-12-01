/**
 * Caractérisation des champs de réponse de SkillCard.jsx (D-06 étape 3) : Maths et Écriture.
 * Cases par caractère, filtrage de la saisie, bonne réponse, réponse fausse (case rouge, tremblement,
 * blocage 500 ms, champ vidé, focus rendu), images de l'objet à écrire.
 * On affiche SkillCard seule (carte en combat dans un portail : document.body).
 * Ces tests ne doivent pas être modifiés pendant le refactoring.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, act, cleanup } from '@testing-library/react';
import SkillCard from '../../../../components/skills/SkillCard';
import { SKILL_DATA, THEME_CONFIG, BASE_ASSETS } from '../../../../constants/gameData';

vi.mock('../../../../services/soundManager', () => ({ playClick: vi.fn(), getSfxVolume: vi.fn(() => 0.5) }));

const skill = (id) => SKILL_DATA.find((s) => s.id === id);
let onMathSubmit;
let audioPlayer;
const props = (overrides = {}) => ({
    config: skill('math'),
    data: { level: 1, xp: 0, difficulty: 1, mobHealth: 60, mobMaxHealth: 60, earnedBadges: [] },
    themeData: THEME_CONFIG.minecraft,
    isCenter: true,
    isBattling: true,
    mobName: 'Zombie',
    mobAura: null,
    challenge: { type: 'math', question: '5 + 7', answer: '12' },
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
const renderCard = (overrides) => render(<SkillCard {...props(overrides)} />);
const wait = (ms) => act(() => vi.advanceTimersByTime(ms));
const played = () => audioPlayer.play.mock.calls.map(([src]) => src);

beforeEach(() => {
    onMathSubmit = vi.fn();
    audioPlayer = { play: vi.fn() };
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    vi.spyOn(Math, 'random').mockReturnValue(0);
});

afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
});

describe('Maths : champ de réponse (caractérisation)', () => {
    const input = () => document.body.querySelector('input[inputmode="numeric"]');
    const boxes = () => [...input().nextElementSibling.children];
    const type = (value) => fireEvent.change(input(), { target: { value } });

    it('une case par chiffre de la réponse, longueur maximale = longueur de la réponse', () => {
        renderCard();
        expect(boxes()).toHaveLength(2);
        expect(input().getAttribute('maxLength')).toBe('2');
        expect(input().getAttribute('pattern')).toBe('[0-9]*');
    });

    it('saisie : chiffres et « - » seulement ; cases remplies en vert, les autres en gris', () => {
        renderCard();
        type('1a');
        expect(input().value).toBe('1');
        expect(boxes().map((b) => b.textContent)).toEqual(['1', '']);
        expect(boxes()[0].className).toContain('border-green-500');
        expect(boxes()[1].className).toContain('border-gray-600');
    });

    it('bonne réponse : envoyée, champ vidé', () => {
        renderCard();
        type('12');
        expect(onMathSubmit).toHaveBeenCalledWith('12');
        expect(input().value).toBe('');
    });

    it('réponse numérique (pas une chaîne) : comparée comme du texte', () => {
        renderCard({ challenge: { type: 'math', question: '6 × 2', answer: 12 } });
        type('12');
        expect(onMathSubmit).toHaveBeenCalledWith('12');
    });

    it('réponse négative : le « - » est accepté', () => {
        renderCard({ challenge: { type: 'math', question: '0 - 1', answer: '-1' } });
        type('-1');
        expect(onMathSubmit).toHaveBeenCalledWith('-1');
    });
});

describe('Maths : réponse fausse (caractérisation)', () => {
    const input = () => document.body.querySelector('input[inputmode="numeric"]');
    const boxes = () => [...input().nextElementSibling.children];
    const type = (value) => fireEvent.change(input(), { target: { value } });

    it('réponse incomplète : rien', () => {
        renderCard();
        type('1');
        expect(onMathSubmit).not.toHaveBeenCalled();
        expect(played()).toEqual([]);
    });

    it('réponse fausse complète : « WRONG » (cœur perdu), son raté, cases rouges, tremblement, champ bloqué', () => {
        renderCard();
        type('13');
        expect(onMathSubmit).toHaveBeenCalledWith('WRONG');
        expect(played()).toEqual([BASE_ASSETS.audio.mismatch]);
        expect(input().disabled).toBe(true);
        expect(input().nextElementSibling.className).toContain('animate-shake');
        expect(boxes()[0].className).toContain('border-red-500');
    });

    it('500 ms après une erreur : champ vidé et débloqué, puis le focus revient 10 ms plus tard', () => {
        renderCard();
        type('13');
        wait(499);
        expect(input().disabled).toBe(true);
        wait(1);
        expect(input().disabled).toBe(false);
        expect(input().value).toBe('');
        expect(input().nextElementSibling.className).not.toContain('animate-shake');
        input().blur();
        wait(10);
        expect(document.activeElement).toBe(input());
    });
});

describe('Écriture : champ de réponse (caractérisation)', () => {
    const writing = (answer, images = ['assets/items/cake.png']) => ({
        config: skill('writing'),
        challenge: { type: 'writing', question: 'Spell it!', answer, images, displayName: answer.toLowerCase() },
    });
    const input = () => document.body.querySelector('input[type="text"]:not([inputmode])');
    const slots = () => [...input().nextElementSibling.children];
    const type = (value) => fireEvent.change(input(), { target: { value } });

    it('une case par lettre ; espace dans la réponse = case vide sans bordure ; longueur max sans les espaces', () => {
        renderCard(writing('ICE CREAM'));
        expect(slots()).toHaveLength(9);
        expect(slots()[3].className).toBe('w-7'); // espace (réponse de plus de 6 lettres)
        expect(input().getAttribute('maxLength')).toBe('8');
    });

    it('taille des cases : grandes jusqu’à 6 lettres, petites au-delà', () => {
        renderCard(writing('CAKE'));
        expect(slots()[0].className).toContain('w-10 h-12 text-2xl');
        cleanup();
        renderCard(writing('PINEAPPLE'));
        expect(slots()[0].className).toContain('w-7 h-9 text-lg');
    });

    it('saisie : mise en majuscules, espaces retirés, lettres placées en sautant les espaces', () => {
        renderCard(writing('ICE CREAM'));
        type('ic e c');
        expect(input().value).toBe('ICEC');
        expect(slots().map((s) => s.textContent)).toEqual(['I', 'C', 'E', '', 'C', '', '', '', '']);
        expect(slots()[4].className).toContain('border-green-500');
    });

    it('bonne réponse (sans les espaces) : envoyée, champ vidé', () => {
        renderCard(writing('ICE CREAM'));
        type('icecream');
        expect(onMathSubmit).toHaveBeenCalledWith('ICECREAM');
        expect(input().value).toBe('');
    });

    it('réponse fausse complète : son raté, cases rouges, champ bloqué, « WRONG » (D-68 : avant, pas de cœur perdu)', () => {
        renderCard(writing('CAKE'));
        type('CAKX');
        expect(played()).toEqual([BASE_ASSETS.audio.mismatch]);
        expect(onMathSubmit).toHaveBeenCalledWith('WRONG');
        expect(input().disabled).toBe(true);
        expect(slots()[0].className).toContain('border-red-500');
        wait(500);
        expect(input().value).toBe('');
        expect(input().disabled).toBe(false);
        wait(10);
        expect(document.activeElement).toBe(input());
    });

    it('D-68 : réponse fausse complète : « WRONG » (cœur perdu), comme en Maths', () => {
        renderCard(writing('CAKE'));
        type('CAKX');
        expect(onMathSubmit.mock.calls).toEqual([['WRONG']]);
    });

    it('images de l’objet : une seule, ou plusieurs séparées par « + »', () => {
        renderCard(writing('CAKE', ['a.png', 'b.png']));
        const box = document.body.querySelector('.flex-1.bg-black\\/40.rounded.border-2');
        expect([...box.querySelectorAll('img')].map((img) => img.getAttribute('src'))).toEqual(['a.png', 'b.png']);
        expect(box.textContent).toContain('+');
    });
});

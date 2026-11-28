/**
 * Caractérisation de 3 effets visuels de SkillCard.jsx (D-06), avant leur réécriture sans `setState` dans un effet :
 * 1. le champ de réponse (Maths, Écriture) est vidé quand la question change ;
 * 2. le mob « recule » (animate-knockback) 400 ms quand un chiffre de dégâts arrive ;
 * 3. la case du mot (Lecture) tremble en rouge 500 ms quand le mot dit au micro est faux.
 * On affiche SkillCard seule et on change ses props (rerender), comme le ferait App.
 * Ces tests ne doivent pas être modifiés pendant le refactoring.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, act, cleanup } from '@testing-library/react';
import SkillCard from '../../../../components/skills/SkillCard';
import { SKILL_DATA, THEME_CONFIG } from '../../../../constants/gameData';

vi.mock('../../../../services/soundManager', () => ({ playClick: vi.fn(), getSfxVolume: vi.fn(() => 0.5) }));

const skill = (id) => SKILL_DATA.find((s) => s.id === id);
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
    onMathSubmit: vi.fn(),
    onMicClick: vi.fn(),
    difficulty: 1,
    setDifficulty: vi.fn(),
    unlockedDifficulty: 7,
    selectedBorder: 'solid',
    borderColor: '#FFD700',
    bossHealing: false,
    audioPlayer: { play: vi.fn() },
    ...overrides,
});

let view;
let current;
const renderCard = (overrides) => {
    current = props(overrides);
    view = render(<SkillCard {...current} />);
};
const update = (overrides) => {
    current = { ...current, ...overrides };
    view.rerender(<SkillCard {...current} />);
};
const wait = (ms) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    vi.spyOn(Math, 'random').mockReturnValue(0);
});

afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
});

describe('champ de réponse vidé quand la question change (caractérisation)', () => {
    const numeric = () => document.body.querySelector('input[inputmode="numeric"]');
    const text = () => document.body.querySelector('input[type="text"]:not([inputmode])');

    it('Maths : chiffre tapé gardé tant que la question est la même ; nouvelle question : champ vide', () => {
        renderCard();
        fireEvent.change(numeric(), { target: { value: '1' } });
        expect(numeric().value).toBe('1');
        update({}); // même question (même objet)
        expect(numeric().value).toBe('1');
        update({ challenge: { type: 'math', question: '30 + 4', answer: '34' } });
        expect(numeric().value).toBe('');
    });

    it('Écriture : même chose', () => {
        renderCard({ config: skill('writing'), challenge: { type: 'writing', question: 'Spell it!', answer: 'CAKE' } });
        fireEvent.change(text(), { target: { value: 'CA' } });
        expect(text().value).toBe('CA');
        update({ challenge: { type: 'writing', question: 'Spell it!', answer: 'BOAT' } });
        expect(text().value).toBe('');
    });

    it('nouvel objet question avec le même contenu : champ vidé aussi', () => {
        renderCard();
        fireEvent.change(numeric(), { target: { value: '1' } });
        update({ challenge: { type: 'math', question: '5 + 7', answer: '12' } });
        expect(numeric().value).toBe('');
    });
});

describe('mob qui recule quand il reçoit des dégâts (caractérisation)', () => {
    const mob = () => document.body.querySelector('img[alt="Zombie"]');
    const hits = (n) => Array.from({ length: n }, (_, i) => ({ id: i + 1, skillId: 'math', val: 12, x: 0, y: 0 }));

    it('nouveau chiffre de dégâts : « animate-knockback » pendant 400 ms, puis « animate-bob »', () => {
        renderCard({ isBattling: false });
        expect(mob().className).toContain('animate-bob');
        update({ damageNumbers: hits(1) });
        expect(mob().className).toContain('animate-knockback');
        wait(399);
        expect(mob().className).toContain('animate-knockback');
        wait(1);
        expect(mob().className).toContain('animate-bob');
    });

    it('2e coup pendant le recul : le recul s’arrête 400 ms après le 1er coup', () => {
        renderCard({ isBattling: false });
        update({ damageNumbers: hits(1) });
        wait(200);
        update({ damageNumbers: hits(2) });
        wait(200);
        expect(mob().className).toContain('animate-bob');
    });

    it('chiffre qui disparaît : pas de recul ; nouveau chiffre ensuite : recul', () => {
        renderCard({ isBattling: false, damageNumbers: hits(1) });
        wait(400);
        update({ damageNumbers: [] });
        expect(mob().className).toContain('animate-bob');
        update({ damageNumbers: hits(1) });
        expect(mob().className).toContain('animate-knockback');
    });

    it('carte affichée avec déjà un chiffre de dégâts : recul dès le départ', () => {
        renderCard({ isBattling: false, damageNumbers: hits(1) });
        expect(mob().className).toContain('animate-knockback');
    });

    it('même nombre de chiffres (nouvel objet) : pas de nouveau recul', () => {
        renderCard({ isBattling: false, damageNumbers: hits(1) });
        wait(400);
        update({ damageNumbers: hits(1) });
        expect(mob().className).toContain('animate-bob');
    });
});

describe('case du mot qui tremble quand le mot dit est faux (caractérisation)', () => {
    const box = () => document.body.querySelector('.flex-1.bg-black\\/40.rounded.border-2');
    const shaking = () => box().className.includes('animate-shake');
    const reading = (answer = 'CAT') => ({
        config: skill('reading'),
        challenge: { type: 'reading', question: answer, answer },
    });

    it('mot faux (2 lettres ou plus) : case rouge qui tremble 500 ms, texte en rouge', () => {
        renderCard(reading());
        expect(shaking()).toBe(false);
        update({ spokenText: 'DOG' });
        expect(shaking()).toBe(true);
        expect(box().className).toContain('border-red-500');
        expect(document.body.querySelector('.text-red-400').textContent).toBe('DOG');
        wait(499);
        expect(shaking()).toBe(true);
        wait(1);
        expect(shaking()).toBe(false);
    });

    it.each([
        ['bon mot', 'CAT', 'CAT'],
        ['homophone', 'SUN', 'SON'],
        ['une seule lettre', 'CAT', 'D'],
        ['« Listening... »', 'CAT', 'Listening...'],
        ['« Mic Off »', 'CAT', 'Mic Off'],
    ])('%s : pas de tremblement', (_label, answer, spokenText) => {
        renderCard(reading(answer));
        update({ spokenText });
        expect(shaking()).toBe(false);
    });

    it('même mot répété (affichage suivant) : pas de nouveau tremblement', () => {
        renderCard(reading());
        update({ spokenText: 'DOG' });
        wait(500);
        update({ challenge: current.challenge, spokenText: 'DOG' });
        expect(shaking()).toBe(false);
    });

    it('autre jeu que Lecture : jamais de tremblement', () => {
        renderCard({ config: skill('writing'), challenge: { type: 'writing', question: 'Spell it!', answer: 'CAT' } });
        update({ spokenText: 'DOG' });
        expect(shaking()).toBe(false);
    });

    it('QUIRK : mot faux entendu hors combat, puis combat avec ce même mot : tremblement au début du combat', () => {
        renderCard({ ...reading(), isBattling: false, spokenText: 'DOG' });
        update({ isBattling: true });
        expect(shaking()).toBe(true);
    });

    it('pas de question (réponse absente) : pas de tremblement, mais le mot est mémorisé', () => {
        renderCard({ config: skill('reading'), challenge: null });
        update({ spokenText: 'DOG' });
        expect(shaking()).toBe(false);
        update({ challenge: { type: 'reading', question: 'CAT', answer: 'CAT' } });
        expect(shaking()).toBe(false); // même mot que la dernière fois : rien
    });
});

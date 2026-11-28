/**
 * Caractérisation de la Lecture, du Nettoyage et de la case de la question dans SkillCard.jsx (D-06 étape 4) :
 * - case de la question : mot ou calcul affiché (préfixe « Write: » retiré) ;
 * - Lecture : texte entendu, bouton micro (écoute ou non), bouton « Skip / Manual Success » ;
 * - Nettoyage : bouton « Complete! » qui ouvre la vérification parentale ; tâche validée seulement si elle réussit.
 * On affiche SkillCard seule (carte en combat dans un portail : document.body).
 * Ces tests ne doivent pas être modifiés pendant le refactoring.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import SkillCard from '../../../../components/skills/SkillCard';
import { SKILL_DATA, THEME_CONFIG } from '../../../../constants/gameData';

vi.mock('../../../../services/soundManager', () => ({ playClick: vi.fn(), getSfxVolume: vi.fn(() => 0.5) }));

const skill = (id) => SKILL_DATA.find((s) => s.id === id);
let onMathSubmit;
let onMicClick;
const props = (overrides = {}) => ({
    config: skill('reading'),
    data: { level: 1, xp: 0, difficulty: 1, mobHealth: 60, mobMaxHealth: 60, earnedBadges: [] },
    themeData: THEME_CONFIG.minecraft,
    isCenter: true,
    isBattling: true,
    mobName: 'Zombie',
    mobAura: null,
    challenge: { type: 'reading', question: 'CAT', answer: 'CAT' },
    isListening: false,
    spokenText: '',
    damageNumbers: [],
    onStartBattle: vi.fn(),
    onEndBattle: vi.fn(),
    onMathSubmit,
    onMicClick,
    difficulty: 1,
    setDifficulty: vi.fn(),
    unlockedDifficulty: 7,
    selectedBorder: 'solid',
    borderColor: '#FFD700',
    bossHealing: false,
    audioPlayer: { play: vi.fn() },
    ...overrides,
});
const renderCard = (overrides) => render(<SkillCard {...props(overrides)} />);
const questionBox = () => document.body.querySelector('.flex-1.bg-black\\/40.rounded.border-2');
const word = () => questionBox().querySelector('span');
const heard = () => questionBox().querySelector('.absolute.bottom-1');
const micButton = () => document.body.querySelector('button svg.lucide-mic')?.closest('button');
const skipButton = () => screen.queryByText('Skip / Manual Success');

beforeEach(() => {
    onMathSubmit = vi.fn();
    onMicClick = vi.fn();
    vi.spyOn(Math, 'random').mockReturnValue(0);
});

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

describe('case de la question (caractérisation)', () => {
    it('Lecture : le mot, en gras, taille qui s’adapte à la place', () => {
        renderCard();
        expect(word().textContent).toBe('CAT');
        expect(word().style.fontSize).toBe('clamp(1rem, 8vw, 2.5rem)');
        expect(word().style.wordBreak).toBe('break-word');
    });

    it('Maths : le calcul ; le préfixe « Write: » est retiré ; pas de question : rien', () => {
        renderCard({ config: skill('math'), challenge: { type: 'math', question: '5 + 7', answer: '12' } });
        expect(word().textContent).toBe('5 + 7');
        cleanup();
        renderCard({ challenge: { type: 'reading', question: 'Write: DOG', answer: 'DOG' } });
        expect(word().textContent).toBe('DOG');
        cleanup();
        renderCard({ config: skill('math'), challenge: null });
        expect(word().textContent).toBe('');
    });
});

describe('Lecture : micro et texte entendu (caractérisation)', () => {
    it('micro coupé : « Mic Off », bouton gris « Tap to Speak »', () => {
        renderCard();
        expect(heard().textContent).toBe('Mic Off');
        expect(heard().className).toContain('text-gray-400');
        expect(micButton().className).toContain('border-gray-600');
        expect(micButton().textContent).toBe('Tap to Speak');
    });

    it('micro à l’écoute : « Listening... », bouton rouge qui pulse, sans texte', () => {
        renderCard({ isListening: true });
        expect(heard().textContent).toBe('Listening...');
        expect(micButton().className).toContain('border-red-500');
        expect(micButton().querySelector('svg').getAttribute('class')).toContain('animate-pulse');
        expect(micButton().textContent).toBe('');
    });

    it('texte entendu affiché tel quel ; clic sur le bouton : onMicClick', () => {
        renderCard({ spokenText: 'CAT' });
        expect(heard().textContent).toBe('CAT');
        fireEvent.click(micButton());
        expect(onMicClick).toHaveBeenCalledTimes(1);
    });

    it('« Skip / Manual Success » : envoie la bonne réponse', () => {
        renderCard();
        fireEvent.click(skipButton());
        expect(onMathSubmit).toHaveBeenCalledWith('CAT');
    });

    it('Maths, Écriture, Nettoyage : ni texte entendu, ni micro, ni « Skip »', () => {
        const others = [
            ['math', { type: 'math', question: '5 + 7', answer: '12' }],
            ['writing', { type: 'writing', question: 'Spell it!', answer: 'CAKE', images: [] }],
            ['cleaning', { type: 'manual', question: 'Task Complete?', answer: 'yes' }],
        ];
        for (const [id, challenge] of others) {
            renderCard({ config: skill(id), challenge });
            expect(heard()).toBeNull();
            expect(micButton()).toBeUndefined();
            expect(skipButton()).toBeNull();
            cleanup();
        }
    });
});

describe('Nettoyage : tâche validée par un parent (caractérisation)', () => {
    const cleaning = () => ({
        config: skill('cleaning'),
        challenge: { type: 'manual', question: 'Task Complete?', answer: 'yes' },
    });
    const parentInput = () => document.body.querySelector('form input');
    const submitParent = (value) => {
        fireEvent.change(parentInput(), { target: { value } });
        fireEvent.submit(parentInput().closest('form'));
    };

    it('« Complete! » ouvre la vérification parentale (la tâche n’est pas encore validée)', () => {
        renderCard(cleaning());
        expect(parentInput()).toBeNull();
        fireEvent.click(screen.getByText('Complete!'));
        expect(parentInput()).toBeTruthy();
        expect(onMathSubmit).not.toHaveBeenCalled();
    });

    it('bonne réponse du parent : fenêtre fermée, tâche validée (réponse « yes » envoyée)', () => {
        renderCard(cleaning());
        fireEvent.click(screen.getByText('Complete!'));
        submitParent('floppy disk');
        expect(onMathSubmit).toHaveBeenCalledWith('yes');
        expect(parentInput()).toBeNull();
    });

    it('mauvaise réponse : fenêtre gardée, rien d’envoyé ; croix : fenêtre fermée sans valider', () => {
        renderCard(cleaning());
        fireEvent.click(screen.getByText('Complete!'));
        submitParent('cd');
        expect(onMathSubmit).not.toHaveBeenCalled();
        expect(parentInput()).toBeTruthy();
        fireEvent.click(document.body.querySelector('svg.lucide-x').closest('button'));
        expect(parentInput()).toBeNull();
        expect(onMathSubmit).not.toHaveBeenCalled();
    });

    it('carte hors combat : la fenêtre existe aussi (fermée)', () => {
        renderCard({ ...cleaning(), isBattling: false });
        expect(parentInput()).toBeNull();
        expect(screen.queryByText('Complete!')).toBeNull();
    });
});

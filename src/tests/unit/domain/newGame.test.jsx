/**
 * Preuve du critère de l'issue #14 (D-06 étape 6) : ajouter un mini-jeu = une fiche de règles
 * (src/domain/games.js) + un composant (registre), sans toucher au cœur du code.
 * Ici, un faux jeu « dance » est ajouté seulement par ces deux entrées ; le domaine et la carte l'acceptent.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';

vi.mock('../../../domain/games', async (importOriginal) => {
    const original = await importOriginal();
    const GAMES = {
        ...original.GAMES,
        dance: { mobField: 'danceMob', auraField: 'danceMobAura', questionBox: false, battlePanel: false },
    };
    return { ...original, GAMES, gameRules: (id) => ({ ...original.DEFAULT_RULES, ...GAMES[id] }) };
});
vi.mock('../../../services/soundManager', () => ({ playClick: vi.fn(), getSfxVolume: vi.fn(() => 0.5) }));

const { createInitialSkill, repairSavedSkill } = await import('../../../domain/skills');
const { planHit, applyHit } = await import('../../../domain/combat');
const { auraForSkill } = await import('../../../domain/cards');
const { default: SkillCard } = await import('../../../components/skills/SkillCard');
const { THEME_CONFIG } = await import('../../../constants/gameData');

const zero = () => 0;
const dance = {
    id: 'dance',
    name: 'Dance',
    fantasyName: 'Ballroom',
    challengeType: 'dance',
    hasChallenge: true,
    actionName: 'Dance!',
    taskDescription: 'Follow the steps',
    colorStyle: { background: 'linear-gradient(#ff0000, #00ff00)' },
};
const FakeDance = ({ rules, onMathSubmit }) => (
    <button onClick={() => onMathSubmit('WIN')}>pas de danse ({rules.mobField})</button>
);

afterEach(() => cleanup());

describe('nouveau jeu « dance » (fiche + composant seulement)', () => {
    it('domaine : ses propres champs de mob et d’aura sont créés, réparés, retirés au sort après une victoire', () => {
        const fresh = createInitialSkill('dance', zero);
        expect(fresh.danceMob).toBeTruthy();
        expect(fresh.danceMobAura).toBeTruthy();
        expect(repairSavedSkill('dance', {}, zero)).toMatchObject({ danceMob: fresh.danceMob });
        const skill = { ...fresh, danceMob: 'X', danceMobAura: 'X', mobHealth: 1 };
        const won = applyHit('dance', skill, planHit('dance', skill), zero).skill;
        expect(won.danceMob).not.toBe('X');
        expect(auraForSkill(dance, { level: 1, danceMobAura: 'lava' })).toBe('lava');
    });

    it('carte : en combat, affiche le composant du jeu avec sa fiche ; sans composant : rien, sans erreur', () => {
        const props = {
            config: dance,
            data: { level: 1, xp: 0, mobHealth: 60, mobMaxHealth: 60 },
            themeData: { ...THEME_CONFIG.minecraft, skills: {} },
            isCenter: true,
            isBattling: true,
            mobName: 'Zombie',
            mobAura: null,
            challenge: { type: 'dance', question: '', answer: 'WIN' },
            isListening: false,
            spokenText: '',
            damageNumbers: [],
            onStartBattle: vi.fn(),
            onEndBattle: vi.fn(),
            onMathSubmit: vi.fn(),
            onMicClick: vi.fn(),
            difficulty: 1,
            setDifficulty: vi.fn(),
            unlockedDifficulty: 1,
            selectedBorder: 'solid',
            borderColor: '#FFD700',
            bossHealing: false,
            audioPlayer: { play: vi.fn() },
        };
        render(<SkillCard {...props} gameComponents={{ dance: FakeDance }} />);
        expect(screen.getByText('pas de danse (danceMob)')).toBeTruthy();
        expect(screen.queryByText('⚔ BATTLE ⚔')).toBeNull(); // battlePanel: false dans sa fiche
        cleanup();
        render(<SkillCard {...props} gameComponents={{}} />);
        expect(screen.queryByText(/pas de danse/)).toBeNull();
    });
});

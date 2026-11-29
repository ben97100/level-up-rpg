/**
 * Caractérisation « fiche par jeu » (D-06 étape 6, registre de jeux) : pour chacun des 6 mini-jeux,
 * tout ce qui dépend aujourd'hui de son nom (`config.id`, `challengeType`) dans le code :
 * - domain/skills.js : champs propres créés et réparés, mini-boss et boss ;
 * - domain/combat.js : vaincu en un coup, badges, mobs retirés au sort après une victoire ;
 * - domain/cards.js : aura affichée ; domain/challenges.js : type de question ;
 * - utils/gameUtils.js : mob affiché ; domain/cardAppearance.js : image du mob ;
 * - hooks/useHits.js : après une bonne réponse (chiffre de dégâts, question suivante, fin de combat) ;
 * - SkillCard.jsx : composant affiché en combat, « Skip », panneau BATTLE, mob, PV, sélecteur de difficulté.
 * Chaque fiche est figée dans une photo (snapshot) lisible. Hasard fixé à 0.
 * Ces tests ne doivent pas être modifiés pendant le refactoring.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { useState } from 'react';
import { render, renderHook, screen, act, cleanup } from '@testing-library/react';
import SkillCard from '../../../components/skills/SkillCard';
import { SKILL_DATA, THEME_CONFIG } from '../../../constants/gameData';
import { createInitialSkill, repairSavedSkill } from '../../../domain/skills';
import { planHit, applyHit } from '../../../domain/combat';
import { auraForSkill } from '../../../domain/cards';
import { createChallenge } from '../../../domain/challenges';
import { mobImage } from '../../../domain/cardAppearance';
import { getMobForSkill, calculateXPToLevel } from '../../../domain/gameUtils';
import { useHits } from '../../../hooks/game/useHits';

vi.mock('../../../services/soundManager', () => ({
    playClick: vi.fn(),
    getSfxVolume: vi.fn(() => 0.5),
    playDeath: vi.fn(),
    playFail: vi.fn(),
    playLevelUp: vi.fn(),
    playNotification: vi.fn(),
    playSuccessfulHit: vi.fn(),
    playMobHurt: vi.fn(),
    playMobDeath: vi.fn(),
}));

const zero = () => 0;
const theme = THEME_CONFIG.minecraft;
const MOB_FIELDS = [
    'memoryMob',
    'patternMob',
    'patternMobAura',
    'readingMob',
    'readingMobAura',
    'mathMob',
    'mathMobAura',
    'writingMob',
    'writingMobAura',
];
const ENCOUNTER_FIELDS = ['currentMiniboss', 'currentBoss', 'currentMinibossAura', 'currentBossAura'];
const skill = (overrides = {}) => ({
    level: 1,
    xp: 0,
    difficulty: 1,
    mobHealth: 60,
    mobMaxHealth: 60,
    earnedBadges: [],
    lostLevel: false,
    recoveryDifficulty: null,
    currentMob: 'Zombie',
    ...overrides,
});
const filled = (obj, fields) => fields.filter((f) => obj[f] !== null && obj[f] !== undefined);

// --- règles (domaine) ---
const rulesFiche = (config) => {
    const id = config.id;
    const marked = Object.fromEntries([...MOB_FIELDS, ...ENCOUNTER_FIELDS].map((f) => [f, 'X']));
    const victory = applyHit(id, skill({ ...marked, mobHealth: 1 }), planHit(id, skill({ mobHealth: 1 })), zero);
    const bossLevel = skill({ level: 20, mobHealth: 1, xp: calculateXPToLevel(1, 20) });
    const allAuras = { readingMobAura: 'r', mathMobAura: 'm', writingMobAura: 'w', patternMobAura: 'p' };
    return {
        challengeType: config.challengeType,
        hasChallenge: config.hasChallenge,
        champsCrees: filled(createInitialSkill(id, zero), MOB_FIELDS),
        champsRepares: filled(repairSavedSkill(id, {}, zero), [...MOB_FIELDS, ...ENCOUNTER_FIELDS]),
        vaincuEnUnCoup: planHit(id, skill({ mobHealth: 999 })).isInstantDefeat,
        vaincuEnUnCoupMiniBoss: planHit(id, skill({ level: 10, mobHealth: 999 })).isInstantDefeat,
        mobsRetiresApresVictoire: MOB_FIELDS.filter((f) => victory.skill[f] !== 'X'),
        bossVaincu: (({ difficulty, earnedBadges }) => ({ difficulty, earnedBadges }))(
            applyHit(id, bossLevel, planHit(id, bossLevel), zero).skill,
        ),
        aura: auraForSkill(config, { level: 1, ...allAuras }),
        typeDeQuestion: createChallenge(config.challengeType, 1, zero).type,
        mobAffiche: [1, 5, 20].map((level) =>
            getMobForSkill(config, { level, memoryMob: 'Bee', currentBoss: 'Wither', currentMob: 'Zombie' }, zero),
        ),
        imageDuMob: mobImage({ skillId: id, mobName: 'Inconnu', themeData: theme }),
    };
};

// --- après une bonne réponse (useHits) ---
const hitFiche = (config) => {
    const battle = { battlingSkillId: config.id, nextChallenge: vi.fn(), finishBattle: vi.fn(), leaveBattle: vi.fn() };
    const onReadingChallenge = vi.fn();
    const { result } = renderHook(() => {
        const [skills, setSkills] = useState({ [config.id]: skill() });
        return useHits({
            skills,
            setSkills,
            setStats: vi.fn(),
            battle,
            onAchievementCheck: vi.fn(),
            showLootBox: vi.fn(),
            onReadingChallenge,
            random: zero,
        });
    });
    act(() => result.current.handleSuccessHit(config.id, false));
    return {
        chiffreDeDegats: result.current.damageNumbers.length > 0,
        questionSuivante: battle.nextChallenge.mock.calls,
        finDuCombat: battle.finishBattle.mock.calls.length > 0,
        texteEntenduEfface: onReadingChallenge.mock.calls.length > 0,
    };
};

// --- carte (SkillCard) ---
const cardProps = (config, overrides) => ({
    config,
    data: skill({ memoryMob: 'Bee' }),
    themeData: theme,
    isCenter: true,
    isBattling: false,
    mobName: config.id === 'memory' ? 'Bee' : 'Zombie',
    mobAura: null,
    challenge: createChallenge(config.challengeType, 1, zero),
    isListening: false,
    spokenText: '',
    damageNumbers: [],
    onStartBattle: vi.fn(),
    onEndBattle: vi.fn(),
    onMathSubmit: vi.fn(),
    onMicClick: vi.fn(),
    difficulty: 1,
    setDifficulty: vi.fn(),
    unlockedDifficulty: 3,
    selectedBorder: 'solid',
    borderColor: '#FFD700',
    bossHealing: false,
    audioPlayer: { play: vi.fn() },
    ...overrides,
});
const gameShown = () => {
    const markers = [
        ['MemoryGame', () => document.body.querySelector('.grid')],
        ['SimonGame', () => screen.queryByText(/^Round:/)],
        ['MathGame', () => document.body.querySelector('input[inputmode="numeric"]')],
        ['WritingGame', () => document.body.querySelector('input[type="text"]:not([inputmode])')],
        ['ReadingGame', () => screen.queryByText('Tap to Speak')],
        ['CleaningGame', () => screen.queryByText('Complete!')],
    ];
    return markers.filter(([, find]) => find()).map(([name]) => name);
};
const cardFiche = (config) => {
    render(<SkillCard {...cardProps(config)} />);
    const carrousel = {
        boutonDeCombat: screen.queryByText(config.actionName) !== null,
        nomDuMob: document.body.querySelector('.bottom-4.rounded-full') !== null,
        selecteurDeDifficulte: document.body.querySelector('svg.lucide-minus') !== null,
    };
    cleanup();
    render(<SkillCard {...cardProps(config, { isBattling: true })} />);
    const combat = {
        jeuAffiche: gameShown(),
        questionAffichee: document.body.querySelector('.flex-1.bg-black\\/40.rounded.border-2') !== null,
        skip: screen.queryByText('Skip / Manual Success') !== null,
        panneauBattle: screen.queryByText('⚔ BATTLE ⚔') !== null,
        mob: document.body.querySelector('.max-h-\\[200px\\]') !== null,
        barreDePV: screen.queryByText('HP') !== null,
    };
    cleanup();
    return { carrousel, combat };
};

beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    vi.spyOn(Math, 'random').mockReturnValue(0);
});

afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
});

describe('fiche par jeu (caractérisation)', () => {
    it('les 7 jeux, dans l’ordre du carrousel', () => {
        expect(SKILL_DATA.map((s) => s.id)).toEqual([
            'reading',
            'math',
            'writing',
            'cleaning',
            'memory',
            'patterns',
            'trivia',
        ]);
    });

    it.each(SKILL_DATA.map((s) => [s.id, s]))('%s', (_id, config) => {
        expect({
            regles: rulesFiche(config),
            apresBonneReponse: hitFiche(config),
            carte: cardFiche(config),
        }).toMatchSnapshot();
    });
});

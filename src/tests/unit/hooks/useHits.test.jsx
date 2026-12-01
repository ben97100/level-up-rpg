/**
 * Tests unitaires de src/hooks/game/useHits.js (D-05 étape 8).
 * Le hook est testé seul (renderHook) dans un petit harnais qui garde compétences et stats,
 * avec un combat factice, des sons factices et un hasard fixé.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { useState } from 'react';
import { renderHook, act } from '@testing-library/react';
import { useHits } from '../../../hooks/game/useHits';
import * as soundManager from '../../../services/soundManager';
import { calculateXPToLevel } from '../../../domain/gameUtils';

vi.mock('../../../services/soundManager', () => ({
    playDeath: vi.fn(),
    playFail: vi.fn(),
    playLevelUp: vi.fn(),
    playNotification: vi.fn(),
    playSuccessfulHit: vi.fn(),
    playMobHurt: vi.fn(),
    playMobDeath: vi.fn(),
}));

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
const fakeSounds = () => ({
    playDeath: vi.fn(),
    playFail: vi.fn(),
    playLevelUp: vi.fn(),
    playNotification: vi.fn(),
    playSuccessfulHit: vi.fn(),
    playMobHurt: vi.fn(),
    playMobDeath: vi.fn(),
});

const setup = ({ skills = { math: skill() }, battlingSkillId = 'math', withSounds = true } = {}) => {
    const battle = { battlingSkillId, nextChallenge: vi.fn(), finishBattle: vi.fn(), leaveBattle: vi.fn() };
    const fakes = {
        onAchievementCheck: vi.fn(),
        showLootBox: vi.fn(),
        onReadingChallenge: vi.fn(),
        sounds: withSounds ? fakeSounds() : undefined,
    };
    const hook = renderHook(() => {
        const [current, setSkills] = useState(skills);
        const [stats, setStats] = useState({});
        const options = { skills: current, setSkills, setStats, battle, ...fakes, random: () => 0 };
        if (!withSounds) delete options.sounds;
        return { ...useHits(options), skills: current, stats };
    });
    const hit = (...args) => act(() => hook.result.current.handleSuccessHit(...args));
    return { battle, ...fakes, hit, state: () => hook.result.current };
};
const wait = (ms) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }));
afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
});

describe('useHits : départ', () => {
    it('10 cœurs, aucun chiffre, aucun écran', () => {
        expect(setup().state()).toMatchObject({
            playerHealth: 10,
            damageNumbers: [],
            bossHealing: null,
            showDeathOverlay: false,
            showLevelRestored: false,
        });
    });

    it('bonne réponse sans compétence : rien', () => {
        const { hit, state, sounds } = setup();
        hit(undefined, false);
        expect(state().damageNumbers).toEqual([]);
        expect(sounds.playSuccessfulHit).not.toHaveBeenCalled();
    });
});

describe('useHits : bonne réponse', () => {
    it('coup non fatal : chiffre de dégâts (800 ms), son « blessé », question suivante', () => {
        const { hit, state, sounds, battle } = setup({ skills: { math: skill({ mathMob: 'Creeper' }) } });
        hit('math', false);
        expect(state().damageNumbers).toEqual([{ id: 1, skillId: 'math', val: 12, x: -50, y: -25 }]);
        expect(state().skills.math.mobHealth).toBe(48);
        expect(sounds.playMobHurt).toHaveBeenCalledWith('Creeper'); // D-16 : le mob affiché (avant : currentMob)
        expect(sounds.playSuccessfulHit).toHaveBeenCalledTimes(1);
        expect(battle.nextChallenge).toHaveBeenCalledWith('math', 1);
        wait(800);
        expect(state().damageNumbers).toEqual([]);
    });

    it('victoire : son « mort du mob », stats, achievements 100 ms plus tard, passage de niveau', () => {
        const { hit, state, sounds, onAchievementCheck } = setup({
            skills: { math: skill({ mobHealth: 1, xp: calculateXPToLevel(1, 1), mathMob: 'Creeper' }) },
        });
        hit('math', false);
        expect(sounds.playMobDeath).toHaveBeenCalledWith('Creeper'); // D-16 : le mob affiché (avant : currentMob)
        expect(sounds.playLevelUp).toHaveBeenCalledTimes(1);
        expect(state().stats).toMatchObject({ totalMobsDefeated: 1, battlesThisSession: 1 });
        wait(100);
        expect(onAchievementCheck).toHaveBeenCalledWith(
            {},
            expect.objectContaining({ totalMobsDefeated: 1 }),
            expect.anything(),
            expect.objectContaining({ math: expect.objectContaining({ level: 2 }) }),
        );
    });
});

describe('useHits : récompenses et fin de partie', () => {
    it('boss vaincu : coffre « New Rank! » avec le nom « fantasy », son de notification', () => {
        const { hit, showLootBox, sounds } = setup({
            skills: { math: skill({ level: 20, mobHealth: 1, xp: calculateXPToLevel(1, 20) }) },
        });
        hit('math', false);
        expect(showLootBox).toHaveBeenCalledWith(
            expect.objectContaining({ level: 20, item: 'New Rank!', skillName: 'Spark Circuit' }),
        );
        expect(sounds.playNotification).toHaveBeenCalledTimes(1);
    });

    it('niveau perdu récupéré : écran pendant 2 s, son de notification', () => {
        const { hit, state, sounds } = setup({ skills: { math: skill({ level: 5, mobHealth: 1, lostLevel: true }) } });
        hit('math', false);
        expect(state().showLevelRestored).toBe(true);
        expect(sounds.playNotification).toHaveBeenCalledTimes(1);
        wait(2000);
        expect(state().showLevelRestored).toBe(false);
    });

    it('Memory : pas de chiffre ni de son de coup, fin du combat', () => {
        const { hit, state, sounds, battle } = setup({ skills: { memory: skill() }, battlingSkillId: 'memory' });
        hit('memory', 'WIN');
        expect(state().damageNumbers).toEqual([]);
        expect(sounds.playSuccessfulHit).not.toHaveBeenCalled();
        expect(battle.finishBattle).toHaveBeenCalledTimes(1);
    });

    it('lecture : question suivante et texte parlé effacé ; autres jeux : texte parlé gardé', () => {
        const reading = setup({ skills: { reading: skill() }, battlingSkillId: 'reading' });
        reading.hit('reading', false);
        expect(reading.battle.nextChallenge).toHaveBeenCalledWith('reading', 1);
        expect(reading.onReadingChallenge).toHaveBeenCalledTimes(1);
        const cleaning = setup({ skills: { cleaning: skill() }, battlingSkillId: 'cleaning' });
        cleaning.hit('cleaning', 'yes');
        expect(cleaning.battle.nextChallenge).toHaveBeenCalledWith('cleaning', 1);
        expect(cleaning.onReadingChallenge).not.toHaveBeenCalled();
    });
});

describe('useHits : mauvaise réponse et mort', () => {
    it('mob normal : un cœur en moins, son d’échec', () => {
        const { hit, state, sounds } = setup();
        hit('math', 'WRONG');
        expect(state().playerHealth).toBe(9);
        expect(sounds.playFail).toHaveBeenCalledTimes(1);
    });

    it('boss : soigné, animation pendant 600 ms, aucun cœur perdu', () => {
        const { hit, state } = setup({ skills: { math: skill({ level: 20, mobHealth: 5 }) } });
        hit('math', 'WRONG');
        expect(state()).toMatchObject({ playerHealth: 10, bossHealing: 'math' });
        expect(state().skills.math.mobHealth).toBe(60);
        wait(600);
        expect(state().bossHealing).toBeNull();
    });

    it('dernier cœur : mort, un niveau perdu, combat quitté et écran retiré après 2 s', () => {
        const { hit, state, sounds, battle, onAchievementCheck } = setup({ skills: { math: skill({ level: 5 }) } });
        for (let i = 0; i < 10; i++) hit('math', 'WRONG');
        expect(state()).toMatchObject({ playerHealth: 10, showDeathOverlay: true });
        expect(state().skills.math.level).toBe(4);
        expect(state().stats.totalDeaths).toBe(1);
        expect(sounds.playDeath).toHaveBeenCalledTimes(1);
        wait(100);
        expect(onAchievementCheck).toHaveBeenCalledTimes(1);
        wait(1900);
        expect(battle.leaveBattle).toHaveBeenCalledTimes(1);
        expect(state().showDeathOverlay).toBe(false);
    });

    it('D-85 : mauvaises réponses hors combat : ignorées (aucun cœur perdu, pas de mort, aucun niveau perdu)', () => {
        const { hit, state } = setup({ skills: { math: skill({ level: 5 }) }, battlingSkillId: null });
        for (let i = 0; i < 10; i++) hit(null, 'WRONG');
        expect(state().skills.math.level).toBe(5);
        expect(state().showDeathOverlay).toBe(false);
        expect(state().playerHealth).toBe(10);
    });
});

describe('useHits : sons par défaut', () => {
    it('sans sons fournis : utilise soundManager', () => {
        const { hit } = setup({ withSounds: false });
        hit('math', 'WRONG');
        expect(soundManager.playFail).toHaveBeenCalledTimes(1);
    });
});

describe('useHits : cœurs par profil (D-79)', () => {
    it('un autre profil repart avec tous ses cœurs ; resetHealth remplit les cœurs', () => {
        const battle = { battlingSkillId: 'math', nextChallenge: vi.fn(), finishBattle: vi.fn(), leaveBattle: vi.fn() };
        const hook = renderHook(
            ({ profileId }) => {
                const [skills, setSkills] = useState({ math: skill() });
                const [, setStats] = useState({});
                const fakes = { onAchievementCheck: vi.fn(), showLootBox: vi.fn(), onReadingChallenge: vi.fn() };
                return useHits({ skills, setSkills, setStats, battle, ...fakes, sounds: fakeSounds(), profileId });
            },
            { initialProps: { profileId: 1 } },
        );
        const wrongAnswer = () => act(() => hook.result.current.handleSuccessHit('math', 'WRONG'));
        wrongAnswer();
        expect(hook.result.current.playerHealth).toBe(9);
        hook.rerender({ profileId: 2 });
        expect(hook.result.current.playerHealth).toBe(10);
        wrongAnswer();
        wrongAnswer();
        expect(hook.result.current.playerHealth).toBe(8);
        act(() => hook.result.current.resetHealth());
        expect(hook.result.current.playerHealth).toBe(10);
    });
});

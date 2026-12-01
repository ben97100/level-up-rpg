/**
 * Hooks du combat et des compteurs en mode développement (D-88).
 * `npm run dev` rend le jeu dans React.StrictMode (src/app/main.jsx) : React y appelle deux fois chaque fonction
 * de mise à jour d'état (`setX((prev) => …)`) pour repérer celles qui font autre chose que calculer.
 * Une victoire doit compter une fois, une mort coûter un niveau, un son être joué une fois.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { StrictMode, useState } from 'react';
import { renderHook, act } from '@testing-library/react';
import { useHits } from '../../../hooks/game/useHits';
import { useGameState } from '../../../hooks/app/useGameState';
import { usePhantomRewards } from '../../../hooks/game/usePhantomRewards';
import { createSaveRepository } from '../../../services/saveRepository';
import { createMemoryStorage } from '../../../services/storage';
import { calculateXPToLevel } from '../../../domain/gameUtils';

const strict = { wrapper: StrictMode };
const wait = (ms) => act(() => vi.advanceTimersByTime(ms));
const fakeSounds = () => ({
    playDeath: vi.fn(),
    playFail: vi.fn(),
    playLevelUp: vi.fn(),
    playNotification: vi.fn(),
    playSuccessfulHit: vi.fn(),
    playMobHurt: vi.fn(),
    playMobDeath: vi.fn(),
});
const skill = (overrides = {}) => ({
    level: 5,
    xp: 0,
    difficulty: 1,
    mobHealth: 1,
    mobMaxHealth: 60,
    earnedBadges: [],
    lostLevel: false,
    recoveryDifficulty: null,
    currentMob: 'Zombie',
    ...overrides,
});

// useHits dans un harnais qui garde compétences et stats, rendu sous StrictMode.
const setupHits = (initialSkill) => {
    const battle = { battlingSkillId: 'math', nextChallenge: vi.fn(), finishBattle: vi.fn(), leaveBattle: vi.fn() };
    const fakes = {
        onAchievementCheck: vi.fn(),
        showLootBox: vi.fn(),
        onReadingChallenge: vi.fn(),
        sounds: fakeSounds(),
    };
    const hook = renderHook(() => {
        const [skills, setSkills] = useState({ math: initialSkill });
        const [stats, setStats] = useState({});
        return { ...useHits({ skills, setSkills, setStats, battle, ...fakes, random: () => 0 }), skills, stats };
    }, strict);
    const hit = (...args) => act(() => hook.result.current.handleSuccessHit(...args));
    return { ...fakes, hit, state: () => hook.result.current };
};

beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }));
afterEach(() => vi.useRealTimers());

describe('combat sous StrictMode (D-88)', () => {
    it.fails('D-88 : victoire : un seul mob compté, un seul son, une seule vérification des succès', () => {
        const { hit, state, sounds, onAchievementCheck } = setupHits(skill({ xp: calculateXPToLevel(1, 5) - 1 }));
        hit('math');
        wait(100);
        expect(state().stats.totalMobsDefeated).toBe(1);
        expect(sounds.playMobDeath).toHaveBeenCalledTimes(1);
        expect(sounds.playLevelUp).toHaveBeenCalledTimes(1);
        expect(onAchievementCheck).toHaveBeenCalledTimes(1);
    });

    it.fails('D-88 : mauvaise réponse : un seul son d’échec', () => {
        const { hit, state, sounds } = setupHits(skill({ mobHealth: 60 }));
        hit('math', 'WRONG');
        expect(state().playerHealth).toBe(9);
        expect(sounds.playFail).toHaveBeenCalledTimes(1);
    });

    it.fails('D-88 : mort : un seul niveau perdu, une seule mort comptée, un seul son', () => {
        const { hit, state, sounds } = setupHits(skill({ mobHealth: 60 }));
        for (let i = 0; i < 10; i++) hit('math', 'WRONG');
        expect(state().skills.math.level).toBe(4);
        expect(state().stats.totalDeaths).toBe(1);
        expect(sounds.playDeath).toHaveBeenCalledTimes(1);
    });
});

describe('compteurs sous StrictMode (D-88)', () => {
    it.fails('D-88 : changement de bordure : une seule vérification des succès', () => {
        const saves = createSaveRepository(createMemoryStorage());
        const onAchievementCheck = vi.fn();
        const hook = renderHook(() => useGameState(1, { saves, onAchievementCheck }), strict);
        act(() => hook.result.current.changeBorder('rainbow'));
        wait(100);
        expect(hook.result.current.stats.borderChanges).toBe(1);
        expect(onAchievementCheck).toHaveBeenCalledTimes(1);
    });

    it.fails('D-88 : Phantom attrapé : une seule vérification des succès', () => {
        const onAchievementCheck = vi.fn();
        const hook = renderHook(() => {
            const [stats, setStats] = useState({});
            const rewards = usePhantomRewards({
                skills: {},
                setSkills: vi.fn(),
                setStats,
                showLootBox: vi.fn(),
                onAchievementCheck,
                sounds: fakeSounds(),
            });
            return { ...rewards, stats };
        }, strict);
        act(() => hook.result.current.recordCatch());
        wait(100);
        expect(hook.result.current.stats.phantomsCaught).toBe(1);
        expect(onAchievementCheck).toHaveBeenCalledTimes(1);
    });
});

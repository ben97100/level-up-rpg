/**
 * Tests unitaires de src/hooks/app/useGameState.js (D-05 étape 5).
 * Le hook est testé seul (renderHook), avec une sauvegarde en mémoire (pas de localStorage).
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useGameState } from '../../../hooks/app/useGameState';
import { createSaveRepository } from '../../../services/saveRepository';
import { createMemoryStorage } from '../../../services/storage';
import { getDefaultStats } from '../../../domain/achievementUtils';
import { calculateMobHealth } from '../../../domain/gameUtils';

const setup = (initial = {}, profileId = 1) => {
    const saves = createSaveRepository(createMemoryStorage(initial));
    const onAchievementCheck = vi.fn();
    const hook = renderHook(({ id }) => useGameState(id, { saves, onAchievementCheck }), {
        initialProps: { id: profileId },
    });
    const run = (name, ...args) => act(() => hook.result.current[name](...args));
    return { saves, onAchievementCheck, run, state: () => hook.result.current, hook };
};
const saved = (data) => ({ heroSkills_v23_p1: JSON.stringify(data) });

beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    vi.spyOn(Math, 'random').mockReturnValue(0);
});

afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
});

describe('useGameState : chargement et sauvegarde', () => {
    it('nouveau profil : valeurs par défaut, sauvegardées tout de suite', () => {
        const { state, saves } = setup();
        expect(state()).toMatchObject({
            activeTheme: 'minecraft',
            stats: getDefaultStats(),
            selectedBorder: 'solid',
            borderColor: '#FFD700',
            unlockedBorders: [],
            unlockedAchievements: [],
        });
        expect(Object.keys(state().skills)).toHaveLength(7);
        expect(saves.readSkillsSave(1)).toEqual({
            skills: state().skills,
            theme: 'minecraft',
            stats: getDefaultStats(),
        });
        expect(saves.readBorderEffect(1)).toBe('solid');
    });

    it('profil existant : thème, stats complétées et cosmétiques relus', () => {
        const { state } = setup({
            ...saved({ skills: { math: { level: 180 } }, theme: 'kpop', stats: { totalDeaths: 3 } }),
            borderEffect_p1: 'rainbow',
            borderColor_p1: '#000000',
        });
        expect(state()).toMatchObject({ activeTheme: 'kpop', selectedBorder: 'rainbow', borderColor: '#000000' });
        expect(state().stats).toEqual({ ...getDefaultStats(), totalDeaths: 3 });
        expect(state().unlockedBorders).toEqual(['Star']);
    });

    it('couleur de bordure : sauvegardée', () => {
        const { run, saves } = setup();
        run('setBorderColor', '#123456');
        expect(saves.readBorderColor(1)).toBe('#123456');
    });
});

describe('useGameState : thème et bordure', () => {
    it('changeTheme : nouveau thème, +1, vérification des achievements 100 ms plus tard', () => {
        const { run, state, onAchievementCheck } = setup();
        const skills = state().skills;
        run('changeTheme', 'spy');
        expect(state()).toMatchObject({ activeTheme: 'spy', stats: { themeChanges: 1 } });
        expect(onAchievementCheck).not.toHaveBeenCalled();
        act(() => vi.advanceTimersByTime(100));
        expect(onAchievementCheck).toHaveBeenCalledWith(
            expect.objectContaining({ themeChanges: 0 }),
            expect.objectContaining({ themeChanges: 1 }),
            skills,
            skills,
        );
    });

    it('changeTheme avec le même thème : rien', () => {
        const { run, state } = setup();
        run('changeTheme', 'minecraft');
        expect(state().stats.themeChanges).toBe(0);
    });

    it('changeBorder : nouvelle bordure sauvegardée, +1 ; même bordure : rien', () => {
        const { run, state, saves, onAchievementCheck } = setup();
        run('changeBorder', 'rainbow');
        run('changeBorder', 'rainbow');
        expect(state().stats.borderChanges).toBe(1);
        expect(saves.readBorderEffect(1)).toBe('rainbow');
        act(() => vi.advanceTimersByTime(100));
        expect(onAchievementCheck).toHaveBeenCalledTimes(1);
    });
});

describe('useGameState : compétences et profil', () => {
    it('setSkillDifficulty : seule la compétence visée change', () => {
        const { run, state } = setup();
        run('setSkillDifficulty', 'math', 4);
        expect(state().skills.math).toMatchObject({ difficulty: 4, mobHealth: calculateMobHealth(4) });
        expect(state().skills.reading.difficulty).toBe(1);
    });

    it('loadProfile : compétences, thème et stats du profil demandé (D-72 : avant, stats de l’ancien profil gardées)', () => {
        const { run, state } = setup({
            ...saved({ skills: {}, theme: 'minecraft', stats: { totalDeaths: 3 } }),
            heroSkills_v23_p2: JSON.stringify({
                skills: { math: { level: 9 } },
                theme: 'spy',
                stats: { totalDeaths: 99 },
            }),
        });
        run('loadProfile', 2);
        expect(state().skills.math.level).toBe(9);
        expect(state().activeTheme).toBe('spy');
        expect(state().stats.totalDeaths).toBe(99);
    });

    it('loadProfile vers un profil vide : valeurs par défaut', () => {
        const { run, state } = setup();
        run('loadProfile', 3);
        expect(state().activeTheme).toBe('minecraft');
        expect(state().skills.math.level).toBe(1);
    });

    it('setSkills et setStats restent disponibles pour le reste du jeu', () => {
        const { run, state, saves } = setup();
        run('setStats', (s) => ({ ...s, totalDeaths: 5 }));
        expect(saves.readSkillsSave(1).stats.totalDeaths).toBe(5);
        expect(state().unlockedAchievements).toEqual([]);
    });
});

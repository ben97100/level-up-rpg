/**
 * Tests unitaires des petits hooks de D-05 étape 10 :
 * useAutoDismiss, useAchievementToast, useAudioSettings, useFullscreen, useLoginTracking, usePhantomRewards.
 * Chaque hook est testé seul (renderHook), avec ses dépendances injectées.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { useState, StrictMode } from 'react';
import { renderHook, act } from '@testing-library/react';
import { useAutoDismiss } from '../../../hooks/app/useAutoDismiss';
import { useAchievementToast } from '../../../hooks/app/useAchievementToast';
import { useAudioSettings } from '../../../hooks/app/useAudioSettings';
import { useFullscreen } from '../../../hooks/app/useFullscreen';
import { useLoginTracking } from '../../../hooks/app/useLoginTracking';
import { usePhantomRewards } from '../../../hooks/game/usePhantomRewards';
import { recordLoginDate } from '../../../domain/achievementUtils';
import * as soundManager from '../../../services/soundManager';

vi.mock('../../../services/soundManager', () => ({
    getBGMManager: vi.fn(() => ({ isPlaying: false, play: vi.fn(), setVolume: vi.fn() })),
    setSfxVolume: vi.fn(),
    playAchievement: vi.fn(),
    playLevelUp: vi.fn(),
    playNotification: vi.fn(),
}));

const wait = (ms) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }));
afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
});

describe('useAutoDismiss', () => {
    it('efface la valeur après le délai ; rien à effacer si vide', () => {
        const { result } = renderHook(() => {
            const [value, setValue] = useState(null);
            useAutoDismiss(value, setValue, 1000);
            return { value, setValue };
        });
        act(() => result.current.setValue('coffre'));
        wait(999);
        expect(result.current.value).toBe('coffre');
        wait(1);
        expect(result.current.value).toBeNull();
    });
});

describe('useAchievementToast', () => {
    it('nouvel achievement : toast et son, fermé après 6 s ; rien de nouveau : rien', () => {
        const playSound = vi.fn();
        const { result } = renderHook(() => useAchievementToast({ playSound }));
        act(() => result.current.checkAchievements({}, {}, {}, {}));
        expect(result.current.achievementToast).toBeNull();
        act(() => result.current.checkAchievements({}, { themeChanges: 1 }, {}, {}));
        expect(result.current.achievementToast).toEqual({ achievementId: 'fashion_forward', tierIndex: null });
        expect(playSound).toHaveBeenCalledTimes(1);
        wait(6000);
        expect(result.current.achievementToast).toBeNull();
    });

    it('son par défaut : soundManager', () => {
        const { result } = renderHook(() => useAchievementToast());
        act(() => result.current.checkAchievements({}, { themeChanges: 1 }, {}, {}));
        expect(soundManager.playAchievement).toHaveBeenCalledTimes(1);
    });
});

describe('useAudioSettings', () => {
    beforeEach(() => localStorage.clear()); // D-82 : les volumes sont sauvegardés dans le stockage du navigateur
    it('volumes par défaut appliqués ; changements appliqués', () => {
        const manager = { isPlaying: false, play: vi.fn(), setVolume: vi.fn() };
        const applySfxVolume = vi.fn();
        const { result } = renderHook(() => useAudioSettings({ getManager: () => manager, applySfxVolume }));
        expect(result.current).toMatchObject({ bgmVol: 0.3, sfxVol: 0.5 });
        expect(manager.setVolume).toHaveBeenLastCalledWith(0.3);
        expect(applySfxVolume).toHaveBeenLastCalledWith(0.5);
        act(() => result.current.setBgmVol(0.9));
        act(() => result.current.setSfxVol(0.2));
        expect(manager.setVolume).toHaveBeenLastCalledWith(0.9);
        expect(applySfxVolume).toHaveBeenLastCalledWith(0.2);
    });

    it('startBGM : lance la musique seulement si elle ne joue pas', () => {
        const manager = { isPlaying: false, play: vi.fn(), setVolume: vi.fn() };
        const { result } = renderHook(() => useAudioSettings({ getManager: () => manager }));
        act(() => result.current.startBGM());
        manager.isPlaying = true;
        act(() => result.current.startBGM());
        expect(manager.play).toHaveBeenCalledTimes(1);
    });

    it('par défaut : soundManager', () => {
        renderHook(() => useAudioSettings());
        expect(soundManager.getBGMManager).toHaveBeenCalled();
        expect(soundManager.setSfxVolume).toHaveBeenCalledWith(0.5);
    });
});

describe('useFullscreen', () => {
    const fakeDoc = () => {
        const listeners = {};
        return {
            fullscreenElement: null,
            documentElement: { requestFullscreen: vi.fn(() => Promise.resolve()) },
            exitFullscreen: vi.fn(() => Promise.resolve()),
            addEventListener: vi.fn((type, fn) => (listeners[type] = fn)),
            removeEventListener: vi.fn(),
            emit: (type) => listeners[type](),
        };
    };

    it('suit le navigateur ; entre puis quitte le plein écran ; écoute retirée à la fin', () => {
        const doc = fakeDoc();
        const { result, unmount } = renderHook(() => useFullscreen({ doc }));
        act(() => result.current.toggleFullscreen());
        expect(doc.documentElement.requestFullscreen).toHaveBeenCalledTimes(1);
        doc.fullscreenElement = {};
        act(() => doc.emit('fullscreenchange'));
        expect(result.current.isFullscreen).toBe(true);
        act(() => result.current.toggleFullscreen());
        expect(doc.exitFullscreen).toHaveBeenCalledTimes(1);
        unmount();
        expect(doc.removeEventListener).toHaveBeenCalledWith('fullscreenchange', expect.any(Function));
    });

    it('refus : avertissement dans la console', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const doc = fakeDoc();
        doc.documentElement.requestFullscreen = vi.fn(() => Promise.reject(new Error('non')));
        doc.exitFullscreen = vi.fn(() => Promise.reject(new Error('non')));
        const { result } = renderHook(() => useFullscreen({ doc }));
        await act(async () => result.current.toggleFullscreen());
        doc.fullscreenElement = {};
        await act(async () => result.current.toggleFullscreen());
        expect(warn).toHaveBeenCalledWith('Failed to enter fullscreen:', expect.any(Error));
        expect(warn).toHaveBeenCalledWith('Failed to exit fullscreen:', expect.any(Error));
        warn.mockRestore();
    });

    it('document par défaut', () => {
        expect(renderHook(() => useFullscreen()).result.current.isFullscreen).toBe(false);
    });
});

describe('useLoginTracking', () => {
    const run = (loginDates) =>
        renderHook(() => {
            const [stats, setStats] = useState({ loginDates });
            useLoginTracking({ stats, setStats });
            return stats;
        });

    it('ajoute la date du jour une seule fois, même après un nouvel affichage', () => {
        const { result, rerender } = run([]);
        expect(result.current.loginDates).toHaveLength(1);
        rerender();
        expect(result.current.loginDates).toHaveLength(1);
    });

    it('mode strict de React (effet lancé deux fois) : enregistrée une seule fois', () => {
        const { result } = renderHook(
            () => {
                const [stats, setStats] = useState({ loginDates: [] });
                useLoginTracking({ stats, setStats });
                return stats;
            },
            { wrapper: StrictMode },
        );
        expect(result.current.loginDates).toHaveLength(1);
    });

    it('date du jour déjà là : rien ; dates absentes : traitées comme vides', () => {
        const today = recordLoginDate([]);
        expect(run(today).result.current.loginDates).toBe(today);
        expect(run(undefined).result.current.loginDates).toEqual(today);
    });
});

describe('usePhantomRewards', () => {
    const setup = () => {
        const fakes = { showLootBox: vi.fn(), onAchievementCheck: vi.fn() };
        const sounds = { playLevelUp: vi.fn(), playNotification: vi.fn() };
        const hook = renderHook(() => {
            const [skills, setSkills] = useState({ math: { level: 4 } });
            const [stats, setStats] = useState({});
            return { skills, stats, ...usePhantomRewards({ skills, setSkills, setStats, sounds, ...fakes }) };
        });
        return { ...fakes, sounds, state: () => hook.result.current };
    };

    it('awardLevel : +1 niveau, coffre, sons ; sans compétence : rien', () => {
        const { state, showLootBox, sounds } = setup();
        act(() => state().awardLevel(null));
        expect(sounds.playLevelUp).not.toHaveBeenCalled();
        act(() => state().awardLevel('math'));
        expect(state().skills.math.level).toBe(5);
        expect(showLootBox).toHaveBeenCalledWith(expect.objectContaining({ level: 5, item: 'Phantom Bonus!' }));
        expect(sounds.playNotification).toHaveBeenCalledTimes(1);
    });

    it('awardLevel sur une compétence inconnue : niveau +1, pas de coffre', () => {
        const fakes = { showLootBox: vi.fn(), onAchievementCheck: vi.fn() };
        const { result } = renderHook(() => {
            const [skills, setSkills] = useState({ dance: { level: 1 } });
            return { skills, ...usePhantomRewards({ skills, setSkills, setStats: vi.fn(), ...fakes }) };
        });
        act(() => result.current.awardLevel('dance'));
        expect(result.current.skills.dance.level).toBe(2);
        expect(fakes.showLootBox).not.toHaveBeenCalled();
        expect(soundManager.playLevelUp).toHaveBeenCalledTimes(1); // sons par défaut
    });

    it('recordCatch : +1 Phantom, vérification des achievements 100 ms plus tard', () => {
        const { state, onAchievementCheck } = setup();
        act(() => state().recordCatch());
        expect(state().stats.phantomsCaught).toBe(1);
        wait(100);
        expect(onAchievementCheck).toHaveBeenCalledWith({}, { phantomsCaught: 1 }, state().skills, state().skills);
    });
});

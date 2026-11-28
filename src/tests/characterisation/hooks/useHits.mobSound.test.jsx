/**
 * Caractérisation : quel cri de mob est joué quand on frappe ? (D-16)
 * L'image de la carte vient de getMobForSkill (mob propre au jeu, boss, mini-boss, coffre),
 * mais le son lit toujours `currentMob`, un autre mob jamais affiché : on peut entendre un Zombie en voyant un Creeper.
 * - Tests normaux : ce qui doit rester (cri « hurt » sur un coup, « death » sur le coup fatal, aucun cri en Memory).
 * - D-16 corrigé : le cri joué est celui du mob affiché.
 *   (Écrits d'abord en `it.fails`, verts sur l'ancien code, puis passés en tests normaux avec le correctif.)
 * Faux sons et hasard fixé : aucun vrai son.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { useState } from 'react';
import { renderHook, act } from '@testing-library/react';
import { useHits } from '../../../hooks/game/useHits';
import { getMobForSkill } from '../../../domain/gameUtils';
import { SKILL_DATA } from '../../../constants/gameData';

// Aucun vrai son : les sons sont injectés ; le module est remplacé pour ne rien jouer par accident.
vi.mock('../../../services/soundManager', () => ({
    playDeath: vi.fn(),
    playFail: vi.fn(),
    playLevelUp: vi.fn(),
    playNotification: vi.fn(),
    playSuccessfulHit: vi.fn(),
    playMobHurt: vi.fn(),
    playMobDeath: vi.fn(),
}));

const HIDDEN = 'Zombie'; // `currentMob` : jamais affiché dans ces cas
const skill = (overrides = {}) => ({
    level: 1,
    xp: 0,
    difficulty: 1,
    mobHealth: 1000, // un coup ne suffit pas : cri « hurt »
    mobMaxHealth: 1000,
    earnedBadges: [],
    lostLevel: false,
    recoveryDifficulty: null,
    currentMob: HIDDEN,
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

// Frappe une fois la compétence `id` et renvoie les faux sons.
const hitOnce = (id, state) => {
    const sounds = fakeSounds();
    const battle = { battlingSkillId: id, nextChallenge: vi.fn(), finishBattle: vi.fn(), leaveBattle: vi.fn() };
    const { result } = renderHook(() => {
        const [skills, setSkills] = useState({ [id]: state });
        const [, setStats] = useState({});
        return useHits({
            skills,
            setSkills,
            setStats,
            battle,
            sounds,
            onAchievementCheck: vi.fn(),
            showLootBox: vi.fn(),
            onReadingChallenge: vi.fn(),
            random: () => 0,
        });
    });
    act(() => result.current.handleSuccessHit(id, false));
    return sounds;
};
const displayedMob = (id, state) =>
    getMobForSkill(
        SKILL_DATA.find((s) => s.id === id),
        state,
        () => 0,
    );

beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }));
afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
});

describe('cri du mob : ce qui doit rester (caractérisation)', () => {
    it('un coup qui ne tue pas : un seul cri « hurt », aucun cri « death »', () => {
        const sounds = hitOnce('math', skill());
        expect(sounds.playMobHurt).toHaveBeenCalledTimes(1);
        expect(sounds.playMobDeath).not.toHaveBeenCalled();
    });

    it('le coup fatal : un seul cri « death », aucun cri « hurt »', () => {
        const sounds = hitOnce('math', skill({ mobHealth: 1 }));
        expect(sounds.playMobDeath).toHaveBeenCalledTimes(1);
        expect(sounds.playMobHurt).not.toHaveBeenCalled();
    });

    it('Memory : aucun cri de mob', () => {
        const sounds = hitOnce('memory', skill({ memoryMob: 'Cow' }));
        expect(sounds.playMobHurt).not.toHaveBeenCalled();
        expect(sounds.playMobDeath).not.toHaveBeenCalled();
    });
});

describe('cri du mob : D-16 corrigé', () => {
    it.each([
        ['Maths', 'math', { mathMob: 'Creeper' }],
        ['Lecture', 'reading', { readingMob: 'Skeleton' }],
        ['Écriture', 'writing', { writingMob: 'Spider' }],
        ['Simon', 'patterns', { patternMob: 'Blaze' }],
        ['boss (niveau 20)', 'math', { level: 20, mathMob: 'Creeper', currentBoss: 'Wither' }],
    ])('D-16 : %s → cri « hurt » du mob affiché', (_label, id, overrides) => {
        const state = skill(overrides);
        expect(displayedMob(id, state)).not.toBe(HIDDEN); // le mob affiché n'est pas `currentMob`
        expect(hitOnce(id, state).playMobHurt).toHaveBeenCalledWith(displayedMob(id, state));
    });

    it.each([
        [
            'mini-boss (niveau 10, vaincu en un coup)',
            'math',
            { level: 10, mathMob: 'Creeper', currentMiniboss: 'Ravager' },
        ],
        ['Nettoyage (coffre, vaincu en un coup)', 'cleaning', {}],
    ])('D-16 : %s → cri « death » du mob affiché', (_label, id, overrides) => {
        const state = skill(overrides);
        expect(displayedMob(id, state)).not.toBe(HIDDEN);
        expect(hitOnce(id, state).playMobDeath).toHaveBeenCalledWith(displayedMob(id, state));
    });
});

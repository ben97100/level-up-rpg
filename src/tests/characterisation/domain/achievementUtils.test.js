/**
 * Outil : Vitest (pas Jest). Lancé par `npm test` / `npm run test:coverage`.
 * Type : tests unitaires de caractérisation de achievementUtils.js.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import {
    getDefaultStats,
    isAchievementUnlocked,
    getCurrentTier,
    getNextTier,
    getTierProgress,
    getNewlyUnlockedAchievements,
    getNewTierAchievements,
    addUniqueToArray,
    recordLoginDate,
    getAchievementDisplayName,
} from '../../../domain/achievementUtils';
import { ACHIEVEMENTS } from '../../../constants/achievements';

afterEach(() => {
    vi.useRealTimers();
});

// Skills with a given level for each of the 6 mini-games
const skillsAt = (level) => ({
    reading: { level },
    math: { level },
    writing: { level },
    cleaning: { level },
    memory: { level },
    patterns: { level },
});

describe('getDefaultStats', () => {
    it('starts every counter at zero and every list empty', () => {
        expect(getDefaultStats()).toEqual({
            phantomsCaught: 0,
            totalMobsDefeated: 0,
            totalBossesDefeated: 0,
            totalMinibossesDefeated: 0,
            totalDeaths: 0,
            uniqueMobsDefeated: [],
            uniqueBossesDefeated: [],
            uniqueMinibossesDefeated: [],
            themeChanges: 0,
            borderChanges: 0,
            battlesThisSession: 0,
            loginDates: [],
            perfectMemoryGames: 0,
            achievementsUnlocked: [],
        });
    });

    it('returns a new object on each call (no shared mutable state)', () => {
        const a = getDefaultStats();
        a.uniqueMobsDefeated.push('Zombie');
        expect(getDefaultStats().uniqueMobsDefeated).toEqual([]);
    });
});

describe('tiered achievements', () => {
    it('phantom_hunter unlocks at the first tier (5 phantoms)', () => {
        expect(isAchievementUnlocked('phantom_hunter', { phantomsCaught: 4 }, {})).toBe(false);
        expect(isAchievementUnlocked('phantom_hunter', { phantomsCaught: 5 }, {})).toBe(true);
    });

    it('getCurrentTier returns -1 before the first tier and the highest reached tier after', () => {
        const tier = (phantomsCaught) => getCurrentTier('phantom_hunter', { phantomsCaught }, {});
        expect(tier(0)).toBe(-1);
        expect(tier(4)).toBe(-1);
        expect(tier(5)).toBe(0);
        expect(tier(9)).toBe(0);
        expect(tier(10)).toBe(1);
        expect(tier(100)).toBe(7);
    });

    it('getCurrentTier returns -1 for untiered or unknown achievements', () => {
        expect(getCurrentTier('level_up', {}, {})).toBe(-1);
        expect(getCurrentTier('does_not_exist', {}, {})).toBe(-1);
    });

    it('getNextTier gives the next tier object, or null at the last tier', () => {
        expect(getNextTier('phantom_hunter', { phantomsCaught: 0 }, {})).toEqual({
            level: 5,
            tierName: 'Bronze Ghost Buster',
        });
        expect(getNextTier('phantom_hunter', { phantomsCaught: 100 }, {})).toBeNull();
    });

    it('getTierProgress is the percentage towards the next tier', () => {
        const progress = (phantomsCaught) => getTierProgress('phantom_hunter', { phantomsCaught }, {});
        expect(progress(0)).toBe(0); // 0 / 5
        expect(progress(7)).toBe(40); // (7 - 5) / (10 - 5)
        expect(progress(100)).toBe(100); // max tier
    });

    it('combined_levels sums the level of every skill', () => {
        const skills = { reading: { level: 50 }, math: { level: 50 } };
        expect(getCurrentTier('combined_levels', {}, skills)).toBe(0); // 100 = Bronze Power
    });

    it('skill_mastery uses the lowest skill level', () => {
        const skills = { ...skillsAt(40), reading: { level: 20 } };
        expect(getCurrentTier('skill_mastery', {}, skills)).toBe(0); // min 20 = Bronze Apprentice
    });

    // D-28 (corrigé, test modifié avec accord) : avant, Math.min() d'une liste vide valait Infinity,
    // et le succès était débloqué au palier max sans aucune compétence (test qui attendait `true`).
    it('skill_mastery without any skill: progress 0, not unlocked, no tier (D-28)', () => {
        expect(isAchievementUnlocked('skill_mastery', {}, {})).toBe(false);
        expect(getCurrentTier('skill_mastery', {}, {})).toBe(-1);
        expect(getTierProgress('skill_mastery', {}, {})).toBe(0);
    });
});

describe('one-time achievements', () => {
    it('first_steps unlocks after the first mob defeat', () => {
        expect(isAchievementUnlocked('first_steps', { totalMobsDefeated: 0 }, {})).toBe(false);
        expect(isAchievementUnlocked('first_steps', { totalMobsDefeated: 1 }, {})).toBe(true);
    });

    it('level_up unlocks when any skill reaches level 2', () => {
        expect(isAchievementUnlocked('level_up', {}, skillsAt(1))).toBe(false);
        expect(isAchievementUnlocked('level_up', {}, { ...skillsAt(1), math: { level: 2 } })).toBe(true);
    });

    it('returns false for an unknown achievement id', () => {
        expect(isAchievementUnlocked('does_not_exist', {}, {})).toBe(false);
    });
});

describe('unlock and tier change detection', () => {
    it('getNewlyUnlockedAchievements reports achievements unlocked by the change', () => {
        const newlyUnlocked = getNewlyUnlockedAchievements({ phantomsCaught: 4 }, { phantomsCaught: 5 }, {}, {});
        expect(newlyUnlocked).toContain('phantom_hunter');
    });

    it('getNewlyUnlockedAchievements is empty when nothing changes', () => {
        const stats = { phantomsCaught: 5 };
        expect(getNewlyUnlockedAchievements(stats, stats, {}, {})).toEqual([]);
    });

    it('getNewTierAchievements reports the tier index reached', () => {
        expect(getNewTierAchievements({ phantomsCaught: 4 }, { phantomsCaught: 5 }, {}, {})).toContainEqual({
            achievementId: 'phantom_hunter',
            tierIndex: 0,
        });
        expect(getNewTierAchievements({ phantomsCaught: 5 }, { phantomsCaught: 10 }, {}, {})).toContainEqual({
            achievementId: 'phantom_hunter',
            tierIndex: 1,
        });
    });

    it('getNewTierAchievements ignores a change that does not reach a new tier', () => {
        const tiers = getNewTierAchievements({ phantomsCaught: 5 }, { phantomsCaught: 9 }, {}, {});
        expect(tiers.map((t) => t.achievementId)).not.toContain('phantom_hunter');
    });
});

describe('helpers', () => {
    it('addUniqueToArray appends only values not already present', () => {
        expect(addUniqueToArray(['a'], 'b')).toEqual(['a', 'b']);
        expect(addUniqueToArray(['a'], 'a')).toEqual(['a']);
    });

    it('addUniqueToArray does not mutate its input', () => {
        const input = ['a'];
        addUniqueToArray(input, 'b');
        expect(input).toEqual(['a']);
    });

    it('recordLoginDate adds today as YYYY-MM-DD once per day', () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date('2026-11-17T12:00:00Z'));

        expect(recordLoginDate([])).toEqual(['2026-11-17']);

        const existing = ['2026-11-17'];
        expect(recordLoginDate(existing)).toBe(existing);
    });

    it('getAchievementDisplayName uses the tier name once a tier is reached', () => {
        expect(getAchievementDisplayName('phantom_hunter', { phantomsCaught: 0 }, {})).toBe('Ghost Buster');
        expect(getAchievementDisplayName('phantom_hunter', { phantomsCaught: 5 }, {})).toBe('Bronze Ghost Buster');
        expect(getAchievementDisplayName('level_up', {}, {})).toBe('Level Up!');
        expect(getAchievementDisplayName('does_not_exist', {}, {})).toBe('');
    });
});

// D-28 (caractérisation, avant correctif) : fige « Jack of All Trades » quand il y a des compétences.
// Le correctif ne doit changer que le cas « aucune compétence » : ces tests ne doivent pas être modifiés.
describe('skill_mastery avec des compétences (D-28)', () => {
    const mastery = ACHIEVEMENTS.skill_mastery;
    const uneven = { ...skillsAt(40), reading: { level: 25 } };

    it('progression : le niveau le plus bas ; un niveau absent compte pour 0', () => {
        expect(mastery.getProgress({}, uneven)).toBe(25);
        expect(mastery.getProgress({}, { ...skillsAt(50), math: {} })).toBe(0);
    });

    it('débloqué à partir du niveau 20 pour toutes les compétences', () => {
        expect(isAchievementUnlocked('skill_mastery', {}, skillsAt(19))).toBe(false);
        expect(isAchievementUnlocked('skill_mastery', {}, skillsAt(20))).toBe(true);
        expect(isAchievementUnlocked('skill_mastery', {}, { ...skillsAt(50), math: {} })).toBe(false);
    });

    it('paliers et pourcentage : intermédiaire et maximum', () => {
        expect(getCurrentTier('skill_mastery', {}, skillsAt(85))).toBe(3); // 80 = Platinum Expert
        expect(getTierProgress('skill_mastery', {}, skillsAt(30))).toBe(50); // entre 20 et 40
        expect(getCurrentTier('skill_mastery', {}, skillsAt(200))).toBe(7); // 160 = Mythic Transcendent
        expect(getTierProgress('skill_mastery', {}, skillsAt(200))).toBe(100);
    });

    it('texte de progression (inutilisé dans le jeu) : compte toujours toutes les compétences', () => {
        expect(mastery.getProgressText({}, uneven)).toBe('6/6 skills at level 25+');
    });
});

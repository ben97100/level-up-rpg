/**
 * Tests unitaires de src/domain/cosmetics.js (D-05 étape 5).
 * Fonctions pures : on les appelle directement, sans afficher le jeu.
 */
import { describe, it, expect, vi } from 'vitest';
import {
    BADGE_BORDER_NAMES,
    STAR_BORDER_LEVEL,
    BORDER_ACHIEVEMENT_IDS,
    unlockedBorderNames,
    unlockedAchievementIds,
    countChange,
} from '../../../domain/cosmetics';

describe('unlockedBorderNames', () => {
    it('aucun badge : aucune bordure', () => {
        expect(unlockedBorderNames({ math: { level: 1, earnedBadges: [] } })).toEqual([]);
    });

    it('badge 1 = Wood … badge 8 = Obsidian', () => {
        const skills = { math: { level: 1, earnedBadges: [1, 2, 3, 4, 5, 6, 7, 8] } };
        expect(unlockedBorderNames(skills)).toEqual(BADGE_BORDER_NAMES);
    });

    it('badges invalides ignorés, sans doublon, dans l’ordre trouvé', () => {
        const skills = { a: { level: 1, earnedBadges: [3, 0, 9, 1] }, b: { level: 1, earnedBadges: [1] } };
        expect(unlockedBorderNames(skills)).toEqual(['Gold', 'Wood']);
    });

    it('badges qui ne sont pas un tableau : ignorés', () => {
        expect(unlockedBorderNames({ a: { level: 1, earnedBadges: 'x' }, b: { level: 1 } })).toEqual([]);
    });

    it('Star à partir du niveau 180, une seule fois', () => {
        expect(STAR_BORDER_LEVEL).toBe(180);
        expect(unlockedBorderNames({ a: { level: 179 } })).toEqual([]);
        expect(unlockedBorderNames({ a: { level: 180 }, b: { level: 300 } })).toEqual(['Star']);
    });
});

describe('unlockedAchievementIds', () => {
    it('garde les achievements débloqués, dans l’ordre de BORDER_ACHIEVEMENT_IDS', () => {
        const isUnlocked = vi.fn((id) => id === 'full_set' || id === 'speed_demon');
        expect(unlockedAchievementIds({ s: 1 }, { k: 2 }, isUnlocked)).toEqual(['speed_demon', 'full_set']);
        expect(isUnlocked).toHaveBeenCalledTimes(BORDER_ACHIEVEMENT_IDS.length);
        expect(isUnlocked).toHaveBeenCalledWith('world_ender', { s: 1 }, { k: 2 });
    });

    it('utilise les vraies règles par défaut', () => {
        expect(unlockedAchievementIds({ battlesThisSession: 10 }, {})).toEqual(['speed_demon']);
    });
});

describe('countChange', () => {
    it('+1 sans modifier l’objet reçu ; compteur absent = 0', () => {
        const stats = { themeChanges: 2 };
        expect(countChange(stats, 'themeChanges')).toEqual({ themeChanges: 3 });
        expect(countChange(stats, 'borderChanges')).toEqual({ themeChanges: 2, borderChanges: 1 });
        expect(stats).toEqual({ themeChanges: 2 });
    });
});

/**
 * Cosmétiques (D-05 étape 5), extraits de App.jsx : bordures débloquées,
 * achievements des bordures spéciales, compteurs de changements.
 * Fonctions pures : pas de React, pas de sauvegarde.
 */
import { isAchievementUnlocked } from '../utils/achievementUtils';

/** Nom de bordure de chaque badge : badge 1 = Wood … badge 8 = Obsidian. */
export const BADGE_BORDER_NAMES = ['Wood', 'Stone', 'Gold', 'Iron', 'Emerald', 'Diamond', 'Black Titanium', 'Obsidian'];

/** Niveau qui débloque la bordure Star. */
export const STAR_BORDER_LEVEL = 180;

/** Achievements qui débloquent une bordure spéciale (dans l'ordre d'affichage). */
export const BORDER_ACHIEVEMENT_IDS = ['speed_demon', 'world_ender', 'monster_manual', 'perfectionist', 'full_set'];

/**
 * Bordures débloquées par les badges gagnés (et Star au niveau 180), sans doublon,
 * dans l'ordre où on les trouve. Les badges invalides sont ignorés.
 */
export const unlockedBorderNames = (skills) => {
    const names = new Set();
    Object.values(skills).forEach((skill) => {
        if (Array.isArray(skill.earnedBadges)) {
            skill.earnedBadges.forEach((tier) => {
                if (tier >= 1 && tier <= BADGE_BORDER_NAMES.length) names.add(BADGE_BORDER_NAMES[tier - 1]);
            });
        }
        if (skill.level >= STAR_BORDER_LEVEL) names.add('Star');
    });
    return Array.from(names);
};

/** Achievements des bordures spéciales déjà débloqués. */
export const unlockedAchievementIds = (stats, skills, isUnlocked = isAchievementUnlocked) =>
    BORDER_ACHIEVEMENT_IDS.filter((id) => isUnlocked(id, stats, skills));

/** Stats avec un changement de plus dans le compteur donné (ex. 'themeChanges'). */
export const countChange = (stats, field) => ({ ...stats, [field]: (stats[field] || 0) + 1 });

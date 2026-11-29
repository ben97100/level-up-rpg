/**
 * Calculs du menu (D-48 : sortis de MenuDrawer.jsx, fonctions pures) : totaux de l'en-tête, badges légendaires,
 * état d'un succès (palier, progression, couleur) et classes CSS qui en dépendent.
 */
import { BADGE_TIERS } from '../../../constants/gameData';
import { ACHIEVEMENTS, TIER_COLORS } from '../../../constants/achievements';
import { isAchievementUnlocked, getCurrentTier, getNextTier, getTierProgress } from '../../../domain/achievementUtils';

// Achievement grid constants
const ACHIEVEMENT_GRID_COLUMNS = 6;
const TOOLTIP_POSITION_THRESHOLD = 4; // Columns >= this show tooltip on left

/** Badges légendaires d'une compétence : un tous les 20 niveaux à partir du niveau 180. */
export const legendaryCount = (level) => (level >= 180 ? Math.floor((level - 160) / 20) : 0);

/** Totaux de l'en-tête : niveaux, badges (paliers atteints et légendaires), succès débloqués sur le total. */
export const menuTotals = (skills, stats) => ({
    totalLevels: Object.values(skills).reduce((acc, s) => acc + s.level, 0),
    totalBadges: Object.values(skills).reduce(
        (acc, skill) =>
            acc + BADGE_TIERS.filter((tier) => skill.level >= tier.level).length + legendaryCount(skill.level),
        0,
    ),
    unlockedAchievements: Object.keys(ACHIEVEMENTS).filter((id) => isAchievementUnlocked(id, stats, skills)).length,
    totalAchievements: Object.keys(ACHIEVEMENTS).length,
});

/**
 * État d'un succès : débloqué ou non ; pour un succès à paliers, palier atteint (-1 : aucun), palier suivant,
 * progression et pourcentage vers le suivant, couleur du palier atteint (seulement s'il est débloqué).
 */
export const achievementState = (achievement, stats, skills) => {
    const unlocked = isAchievementUnlocked(achievement.id, stats, skills);
    if (!achievement.isTiered) {
        return { unlocked, currentTierIndex: -1, nextTier: null, progress: 0, tierProgress: 0, tierColor: null };
    }
    const currentTierIndex = getCurrentTier(achievement.id, stats, skills);
    return {
        unlocked,
        currentTierIndex,
        nextTier: getNextTier(achievement.id, stats, skills),
        progress: achievement.getProgress(stats, skills),
        tierProgress: getTierProgress(achievement.id, stats, skills),
        tierColor: unlocked && currentTierIndex >= 0 ? TIER_COLORS[currentTierIndex + 1] : null,
    };
};

/** Fenêtre au survol à gauche pour les 2 dernières colonnes de la grille, à droite sinon. */
export const achievementTooltipSide = (index) =>
    index % ACHIEVEMENT_GRID_COLUMNS >= TOOLTIP_POSITION_THRESHOLD ? 'right-full mr-2' : 'left-full ml-2';

/** Couleur du texte et des icônes : celle du palier, sinon jaune si débloqué, sinon `lockedClass`. */
export const accentClass = (unlocked, tierColor, lockedClass) => {
    if (!unlocked) return lockedClass;
    return tierColor ? tierColor.text : 'text-yellow-400';
};

/** Case d'un succès : classe et style (couleurs du palier quand il est débloqué). */
export const tileLook = (unlocked, tierColor) => {
    if (!unlocked) return { className: 'border-stone-600 bg-stone-900/50 opacity-60 hover:opacity-80', style: {} };
    if (!tierColor) return { className: 'border-yellow-500 bg-yellow-900/20 hover:scale-110', style: {} };
    return {
        className: 'hover:scale-110',
        style: { borderColor: tierColor.border, backgroundColor: tierColor.bg },
    };
};

/** Fond de la petite icône de la fenêtre au survol : classe et style. */
export const popupIconLook = (unlocked, tierColor) => {
    if (!unlocked) return { className: 'bg-slate-700', style: {} };
    return tierColor
        ? { className: 'bg-opacity-20', style: { backgroundColor: tierColor.bg } }
        : { className: 'bg-yellow-400/20', style: {} };
};

/**
 * Choix du toast d'achievement (D-05 étape 10), extrait de checkAchievements dans App.jsx.
 * Fonction pure : pas de React, pas de son.
 */
import { getNewlyUnlockedAchievements, getNewTierAchievements, getCurrentTier } from './achievementUtils';
import { ACHIEVEMENTS } from '../constants/achievements';

/**
 * Toast à afficher après un changement de stats ou de compétences, ou null.
 * Priorité au 1er achievement nouvellement débloqué (sans palier), sinon au 1er nouveau palier.
 * D-84 : le 1er palier d'un achievement à paliers compte comme « nouvellement débloqué », avec son numéro de palier
 * (avant : tierIndex null, toast sans palier).
 */
export const pickAchievementToast = (oldStats, newStats, oldSkills, newSkills) => {
    const newlyUnlocked = getNewlyUnlockedAchievements(oldStats, newStats, oldSkills, newSkills);
    if (newlyUnlocked.length > 0) {
        const achievementId = newlyUnlocked[0];
        const tierIndex = ACHIEVEMENTS[achievementId].isTiered
            ? getCurrentTier(achievementId, newStats, newSkills)
            : null;
        return { achievementId, tierIndex };
    }
    const newTiers = getNewTierAchievements(oldStats, newStats, oldSkills, newSkills);
    if (newTiers.length > 0) return { achievementId: newTiers[0].achievementId, tierIndex: newTiers[0].tierIndex };
    return null;
};

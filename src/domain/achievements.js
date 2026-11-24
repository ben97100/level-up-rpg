/**
 * Choix du toast d'achievement (D-05 étape 10), extrait de checkAchievements dans App.jsx.
 * Fonction pure : pas de React, pas de son.
 */
import { getNewlyUnlockedAchievements, getNewTierAchievements } from '../utils/achievementUtils';

/**
 * Toast à afficher après un changement de stats ou de compétences, ou null.
 * Priorité au 1er achievement nouvellement débloqué (sans palier), sinon au 1er nouveau palier.
 * Le 1er palier d'un achievement à paliers compte comme « nouvellement débloqué » (tierIndex null).
 */
export const pickAchievementToast = (oldStats, newStats, oldSkills, newSkills) => {
    const newlyUnlocked = getNewlyUnlockedAchievements(oldStats, newStats, oldSkills, newSkills);
    if (newlyUnlocked.length > 0) return { achievementId: newlyUnlocked[0], tierIndex: null };
    const newTiers = getNewTierAchievements(oldStats, newStats, oldSkills, newSkills);
    if (newTiers.length > 0) return { achievementId: newTiers[0].achievementId, tierIndex: newTiers[0].tierIndex };
    return null;
};

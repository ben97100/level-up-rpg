/**
 * Règles des profils (D-05 étape 6), extraites de App.jsx :
 * privilèges parent et remise à zéro d'un profil.
 * Fonctions pures : pas de React, pas de sauvegarde.
 */
import { calculateMobHealth } from '../utils/gameUtils';

// Privilèges donnés quand un parent est vérifié sur le profil en cours.
export const PARENT_PRIVILEGE_LEVEL = 200;
export const PARENT_PRIVILEGE_DIFFICULTY = 7;
export const PARENT_PRIVILEGE_BADGES = [1, 2, 3, 4, 5, 6, 7, 8];

/** Toutes les compétences au niveau 200, difficulté 7, avec les 8 badges ; le reste est gardé. */
export const applyParentPrivileges = (skills) => {
    const mobHealth = calculateMobHealth(PARENT_PRIVILEGE_DIFFICULTY, PARENT_PRIVILEGE_LEVEL);
    const updated = {};
    Object.keys(skills).forEach((skillId) => {
        updated[skillId] = {
            ...skills[skillId],
            level: PARENT_PRIVILEGE_LEVEL,
            difficulty: PARENT_PRIVILEGE_DIFFICULTY,
            earnedBadges: [...PARENT_PRIVILEGE_BADGES],
            mobHealth,
            mobMaxHealth: mobHealth,
        };
    });
    return updated;
};

/** Nom par défaut d'un profil : « Player 2 ». */
export const defaultProfileName = (id) => `Player ${id}`;

/** Statut parent du profil remis à « non vérifié » (copie). */
export const resetParentStatus = (status, id) => ({ ...status, [id]: false });

/** Nom du profil remis à « Player N » (copie). */
export const resetProfileName = (names, id) => ({ ...names, [id]: defaultProfileName(id) });

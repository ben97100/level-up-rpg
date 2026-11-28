/**
 * Tests unitaires de src/domain/profiles.js (D-05 étape 6).
 * Fonctions pures : on les appelle directement, sans afficher le jeu.
 */
import { describe, it, expect } from 'vitest';
import {
    PARENT_PRIVILEGE_LEVEL,
    PARENT_PRIVILEGE_DIFFICULTY,
    PARENT_PRIVILEGE_BADGES,
    applyParentPrivileges,
    defaultProfileName,
    resetParentStatus,
    resetProfileName,
} from '../../../domain/profiles';
import { calculateMobHealth } from '../../../domain/gameUtils';

describe('applyParentPrivileges', () => {
    it('chaque compétence : niveau 200, difficulté 7, 8 badges, mob à pleine santé ; le reste est gardé', () => {
        const skills = { math: { level: 3, xp: 9, earnedBadges: [1] }, reading: { level: 1 } };
        const result = applyParentPrivileges(skills);
        const mobHealth = calculateMobHealth(7, 200);
        expect([PARENT_PRIVILEGE_LEVEL, PARENT_PRIVILEGE_DIFFICULTY]).toEqual([200, 7]);
        expect(result.math).toEqual({
            level: 200,
            xp: 9,
            difficulty: 7,
            earnedBadges: [1, 2, 3, 4, 5, 6, 7, 8],
            mobHealth,
            mobMaxHealth: mobHealth,
        });
        expect(result.reading.level).toBe(200);
    });

    it('ne modifie ni les compétences reçues ni la liste de badges partagée', () => {
        const skills = { math: { level: 3 } };
        const result = applyParentPrivileges(skills);
        result.math.earnedBadges.push(99);
        expect(skills.math).toEqual({ level: 3 });
        expect(PARENT_PRIVILEGE_BADGES).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    });

    it('aucune compétence : objet vide', () => {
        expect(applyParentPrivileges({})).toEqual({});
    });
});

describe('remise à zéro d’un profil', () => {
    it('defaultProfileName : « Player N »', () => {
        expect(defaultProfileName(2)).toBe('Player 2');
    });

    it('resetParentStatus : le profil repasse à false, les autres restent, sans modifier l’objet reçu', () => {
        const status = { 1: true, 2: true };
        expect(resetParentStatus(status, 2)).toEqual({ 1: true, 2: false });
        expect(status[2]).toBe(true);
    });

    it('resetProfileName : le profil reprend son nom par défaut, sans modifier l’objet reçu', () => {
        const names = { 1: 'Tom', 2: 'Léa' };
        expect(resetProfileName(names, 1)).toEqual({ 1: 'Player 1', 2: 'Léa' });
        expect(names[1]).toBe('Tom');
    });
});

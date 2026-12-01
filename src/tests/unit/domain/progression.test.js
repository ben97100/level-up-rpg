/**
 * Progression sur toute une partie (revue du 2026-11-30) : un joueur qui choisit toujours la difficulté
 * la plus haute débloquée (sélecteur : niveau ÷ 20 + 1) ne doit sauter aucun mini-boss ni boss (D-73),
 * et le succès « Full Set » doit être atteignable avec les 7 badges des boss (D-76).
 * Hasard fixé (0) ; règles réelles (planHit, applyHit, isAchievementUnlocked).
 */
import { describe, it, expect } from 'vitest';
import { planHit, applyHit, phantomBonus } from '../../../domain/combat';
import { createInitialSkill } from '../../../domain/skills';
import { getEncounterType, calculateMobHealth, calculateXPToLevel } from '../../../domain/gameUtils';
import { isAchievementUnlocked } from '../../../domain/achievementUtils';

const zero = () => 0;
const unlockedDifficulty = (level) => Math.min(7, Math.floor(level / 20) + 1); // comme SkillCarousel

// Bat un mob (autant de coups que nécessaire) ; renvoie la compétence après la victoire.
const defeatMob = (id, skill) => {
    let current = skill;
    for (;;) {
        const result = applyHit(id, current, planHit(id, current), zero);
        if (result.events.defeated) return result.skill;
        current = result.skill;
    }
};

// Joue jusqu'au niveau `target` ; renvoie les niveaux de rencontre combattus et la compétence finale.
const playUntil = (id, target, { chooseMax }) => {
    let skill = createInitialSkill(id, zero);
    const fought = [];
    while (skill.level < target) {
        if (chooseMax) skill = { ...skill, difficulty: Math.max(skill.difficulty, unlockedDifficulty(skill.level)) };
        if (getEncounterType(skill.level) !== 'hostile') fought.push(skill.level);
        skill = defeatMob(id, skill);
    }
    return { fought, skill };
};

const ENCOUNTER_LEVELS = Array.from({ length: 14 }, (_, i) => (i + 1) * 10); // 10, 20 … 140

describe('progression (D-73)', () => {
    it('difficulté choisie par le jeu : tous les mini-boss et boss sont combattus', () => {
        expect(playUntil('math', 141, { chooseMax: false }).fought).toEqual(ENCOUNTER_LEVELS);
    });

    it('D-73 : difficulté la plus haute choisie à chaque fois : tous les mini-boss et boss sont combattus', () => {
        expect(playUntil('math', 141, { chooseMax: true }).fought).toEqual(ENCOUNTER_LEVELS);
    });

    it('D-73 : boss battu en difficulté déjà au-dessus de l’attendue : la difficulté ne monte pas en plus', () => {
        const health = calculateMobHealth(2);
        const atBoss = {
            ...createInitialSkill('math', zero),
            level: 20,
            difficulty: 2,
            mobHealth: health,
            mobMaxHealth: health,
        };
        const after = defeatMob('math', atBoss);
        expect(after.difficulty).toBe(2);
        expect(after.earnedBadges).toEqual([1]);
    });

    it('parcours normal (difficulté choisie par le jeu) : difficulté 2 après le boss du niveau 20, comme avant', () => {
        const atBoss = { ...createInitialSkill('math', zero), level: 20, difficulty: 1 }; // mob à pleine vie
        expect(defeatMob('math', atBoss).difficulty).toBe(2);
    });
});

describe('« Full Set » (D-76)', () => {
    it('D-76 : les 7 badges des boss sur une compétence suffisent', () => {
        const skills = { math: { level: 141, earnedBadges: [1, 2, 3, 4, 5, 6, 7] } };
        expect(isAchievementUnlocked('full_set', {}, skills)).toBe(true);
    });

    it('D-76 : une partie complète (jusqu’au niveau 141) débloque « Full Set »', () => {
        const { skill } = playUntil('math', 141, { chooseMax: false });
        expect(isAchievementUnlocked('full_set', {}, { math: skill })).toBe(true);
    });
});

describe('règles annexes (D-73, D-74)', () => {
    it('D-73 : Nettoyage (sans mini-boss ni boss) : un gain de plusieurs niveaux n’est pas limité', () => {
        const cleaning = { ...createInitialSkill('cleaning', zero), level: 8, xp: 10_000 };
        const after = applyHit('cleaning', cleaning, planHit('cleaning', cleaning), zero).skill;
        expect(after.level).toBeGreaterThan(10);
    });

    it('D-73 : difficulté bien au-dessus (ancienne sauvegarde) : le gain s’arrête au boss du niveau 20, XP en trop perdue', () => {
        const health = calculateMobHealth(4);
        const skill = {
            ...createInitialSkill('math', zero),
            level: 18,
            difficulty: 4,
            mobHealth: health,
            mobMaxHealth: health,
        };
        const after = defeatMob('math', skill);
        expect(after).toMatchObject({ level: 20, xp: 0 });
    });

    it('D-74 : bonus du Phantom : +1 niveau hors mini-boss et boss ; XP d’un niveau sur un niveau de boss', () => {
        expect(phantomBonus('math', { level: 7, xp: 5 })).toEqual({ skill: { level: 8, xp: 5 }, leveledUp: true });
        const atBoss = phantomBonus('math', { level: 20 }); // ni difficulté ni XP enregistrées : valeurs par défaut
        expect(atBoss.leveledUp).toBe(false);
        expect(atBoss.skill).toEqual({ level: 20, xp: calculateXPToLevel(1, 20) });
        expect(phantomBonus('cleaning', { level: 10 }).skill.level).toBe(11); // Nettoyage : toujours un niveau
    });
});

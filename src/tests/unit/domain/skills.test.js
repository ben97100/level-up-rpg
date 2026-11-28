/**
 * Tests unitaires de src/domain/skills.js (D-05 étape 1).
 * Fonctions pures : on les appelle directement, sans afficher le jeu.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import {
    createInitialSkill,
    createInitialSkills,
    repairSavedSkill,
    buildSkills,
    summarizeSkills,
    profileSummaryFromSave,
    withDifficulty,
} from '../../../domain/skills';
import { SKILL_DATA, HOSTILE_MOBS, FRIENDLY_MOBS, MINIBOSS_MOBS, BOSS_MOBS } from '../../../constants/gameData';
import { calculateMobHealth } from '../../../domain/gameUtils';

const zero = () => 0;
const first = (obj) => Object.keys(obj)[0];

afterEach(() => vi.restoreAllMocks());

describe('createInitialSkill', () => {
    it('crée une compétence neuve, avec le mob propre à sa compétence', () => {
        expect(createInitialSkill('memory', zero)).toMatchObject({
            level: 1,
            xp: 0,
            difficulty: 1,
            mobHealth: calculateMobHealth(1),
            memoryMob: first(FRIENDLY_MOBS),
            readingMob: null,
        });
        expect(createInitialSkill('reading', zero)).toMatchObject({
            readingMob: first(HOSTILE_MOBS),
            readingMobAura: 'rainbow',
            memoryMob: null,
        });
    });

    it('utilise uniquement le hasard injecté', () => {
        const spy = vi.spyOn(Math, 'random');
        createInitialSkill('patterns', zero);
        expect(spy).not.toHaveBeenCalled();
    });
});

describe('createInitialSkills', () => {
    it('crée les 6 compétences dans l’ordre de SKILL_DATA', () => {
        expect(Object.keys(createInitialSkills(zero))).toEqual(SKILL_DATA.map((s) => s.id));
    });
});

describe('repairSavedSkill', () => {
    it('ne modifie pas l’objet reçu (renvoie une copie)', () => {
        const skill = { difficulty: 'x' };
        repairSavedSkill('cleaning', skill, zero);
        expect(skill).toEqual({ difficulty: 'x' });
    });

    it('répare les champs d’état invalides', () => {
        expect(repairSavedSkill('cleaning', { difficulty: '2', earnedBadges: 'a', lostLevel: 1 }, zero)).toMatchObject({
            difficulty: 1,
            earnedBadges: [],
            lostLevel: false,
            recoveryDifficulty: null,
        });
    });

    it('recalcule les PV selon la difficulté', () => {
        expect(repairSavedSkill('cleaning', { difficulty: 4 }, zero)).toMatchObject({
            mobHealth: calculateMobHealth(4),
            mobMaxHealth: calculateMobHealth(4),
        });
    });

    it('difficulté 0 : les PV sont calculés comme en difficulté 1', () => {
        expect(repairSavedSkill('cleaning', { difficulty: 0 }, zero).mobHealth).toBe(calculateMobHealth(1));
    });

    it('garde les valeurs valides', () => {
        const skill = { difficulty: 3, earnedBadges: [1], mobHealth: 5, lostLevel: true, recoveryDifficulty: 2 };
        expect(repairSavedSkill('cleaning', skill, zero)).toMatchObject(skill);
    });

    it.each([
        ['memory', { memoryMob: first(FRIENDLY_MOBS) }],
        ['patterns', { patternMob: first(HOSTILE_MOBS), patternMobAura: 'rainbow' }],
        ['reading', { readingMob: first(HOSTILE_MOBS), readingMobAura: 'rainbow' }],
        ['math', { mathMob: first(HOSTILE_MOBS), mathMobAura: 'rainbow' }],
        ['writing', { writingMob: first(HOSTILE_MOBS), writingMobAura: 'rainbow' }],
    ])('retire au sort le mob et l’aura manquants de %s', (id, expected) => {
        expect(repairSavedSkill(id, {}, zero)).toMatchObject(expected);
    });

    it('retire au sort mini-boss et boss manquants, sauf pour cleaning et memory', () => {
        expect(repairSavedSkill('math', {}, zero)).toMatchObject({
            currentMiniboss: first(MINIBOSS_MOBS),
            currentBoss: first(BOSS_MOBS),
            currentMinibossAura: 'rainbow',
            currentBossAura: 'rainbow',
        });
        expect(repairSavedSkill('memory', {}, zero).currentBoss).toBeUndefined();
        expect(repairSavedSkill('cleaning', {}, zero).currentBoss).toBeUndefined();
    });
});

describe('buildSkills', () => {
    it('sans sauvegarde : compétences neuves', () => {
        expect(buildSkills(null, zero)).toEqual(createInitialSkills(zero));
    });

    it('fusionne la sauvegarde (format { skills } ou ancien format)', () => {
        expect(buildSkills({ skills: { math: { level: 6 } } }, zero).math.level).toBe(6);
        expect(buildSkills({ math: { level: 6 } }, zero).math.level).toBe(6);
    });

    it('conserve une compétence inconnue', () => {
        expect(buildSkills({ skills: { dance: { level: 2 } } }, zero).dance.level).toBe(2);
    });

    it('utilise Math.random par défaut', () => {
        vi.spyOn(Math, 'random').mockReturnValue(0);
        expect(buildSkills(null).math.mathMob).toBe(first(HOSTILE_MOBS));
    });
});

describe('summarizeSkills', () => {
    it('niveau total et niveau le plus haut, avec les compétences et le thème', () => {
        const skills = { math: { level: 3 }, reading: { level: 5 } };
        expect(summarizeSkills(skills, 'kpop')).toEqual({ totalLevel: 8, highestLevel: 5, skills, theme: 'kpop' });
    });

    it('ignore les compétences vides et les niveaux non numériques', () => {
        expect(summarizeSkills({ a: null, b: { level: '9' }, c: {}, d: { level: 2 } }, 'spy')).toMatchObject({
            totalLevel: 2,
            highestLevel: 2,
        });
    });

    it('le niveau le plus haut ne baisse pas quand une compétence suivante est plus basse', () => {
        expect(summarizeSkills({ math: { level: 9 }, reading: { level: 2 } }, 'spy')).toMatchObject({
            totalLevel: 11,
            highestLevel: 9,
        });
    });

    it('aucune compétence : 0 et 0', () => {
        expect(summarizeSkills({}, 'spy')).toMatchObject({ totalLevel: 0, highestLevel: 0 });
    });
});

describe('profileSummaryFromSave', () => {
    it('pas de sauvegarde : null', () => {
        expect(profileSummaryFromSave(null)).toBeNull();
    });

    it('format { skills, theme }', () => {
        expect(profileSummaryFromSave({ skills: { math: { level: 4 } }, theme: 'kpop' })).toMatchObject({
            totalLevel: 4,
            theme: 'kpop',
        });
    });

    it('ancien format sans enveloppe ni thème : thème minecraft', () => {
        expect(profileSummaryFromSave({ math: { level: 4 } })).toEqual({
            totalLevel: 4,
            highestLevel: 4,
            skills: { math: { level: 4 } },
            theme: 'minecraft',
        });
    });
});

describe('withDifficulty', () => {
    it('nouvelle difficulté, mob à pleine santé, le reste inchangé, sans modifier l’objet reçu', () => {
        const skill = { level: 30, xp: 7, difficulty: 1, mobHealth: 5, mobMaxHealth: 60 };
        expect(withDifficulty(skill, 3)).toEqual({
            level: 30,
            xp: 7,
            difficulty: 3,
            mobHealth: calculateMobHealth(3),
            mobMaxHealth: calculateMobHealth(3),
        });
        expect(skill.difficulty).toBe(1);
    });
});

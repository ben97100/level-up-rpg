/**
 * Tests unitaires de src/domain/combat.js (D-05 étape 2).
 * Fonctions pures : on les appelle directement, sans afficher le jeu.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import {
    planHit,
    applyHit,
    recordDefeat,
    healBoss,
    loseLevel,
    recordDeath,
    damageNumberOffset,
    loseHeart,
    MAX_HEALTH,
} from '../../../domain/combat';
import { calculateDamage, calculateMobHealth, calculateXPToLevel } from '../../../domain/gameUtils';
import { HOSTILE_MOBS, FRIENDLY_MOBS, MINIBOSS_MOBS, BOSS_MOBS } from '../../../constants/gameData';

const zero = () => 0;
const first = (obj) => Object.keys(obj)[0];
const skill = (overrides = {}) => ({
    level: 1,
    xp: 0,
    difficulty: 1,
    mobHealth: 60,
    mobMaxHealth: 60,
    earnedBadges: [],
    lostLevel: false,
    recoveryDifficulty: null,
    currentMob: 'Zombie',
    ...overrides,
});
const hit = (id, s) => applyHit(id, s, planHit(id, s), zero);

afterEach(() => vi.restoreAllMocks());

describe('planHit', () => {
    it('mob normal : dégâts selon niveau et difficulté', () => {
        const plan = planHit('math', skill());
        expect(plan).toMatchObject({ damage: calculateDamage(1, 1), isInstantDefeat: false, willDefeatMob: false });
        expect(plan.actualDamage).toBe(plan.damage);
    });

    it.each([
        ['memory', 1],
        ['cleaning', 1],
        ['math', 10], // mini-boss
    ])('%s au niveau %i : vaincu en un coup', (id, level) => {
        const plan = planHit(id, skill({ level, mobHealth: 999 }));
        expect(plan).toMatchObject({ isInstantDefeat: true, actualDamage: 999, willDefeatMob: true });
    });

    it('difficulté absente : 1 par défaut', () => {
        expect(planHit('math', skill({ difficulty: undefined })).difficulty).toBe(1);
    });
});

describe('applyHit : coup non fatal', () => {
    it('retire des PV, donne une part de l’XP, aucun événement', () => {
        const { skill: s, events } = hit('math', skill());
        expect(s).toMatchObject({ mobHealth: 48, xp: 20, level: 1 });
        expect(events).toEqual({ defeated: false });
    });

    it('normalise difficulté et badges sans modifier l’objet reçu', () => {
        const current = skill({ difficulty: undefined, earnedBadges: undefined });
        const { skill: s } = hit('math', current);
        expect(s).toMatchObject({ difficulty: 1, earnedBadges: [] });
        expect(current.difficulty).toBeUndefined();
    });
});

describe('applyHit : mob vaincu (XP et niveau)', () => {
    it('sans assez d’XP : pas de niveau, nouveau mob à pleine santé', () => {
        const { skill: s, events } = hit('math', skill({ mobHealth: 1, xp: 0 }));
        expect(s).toMatchObject({ level: 1, mobHealth: 60, mobMaxHealth: 60, currentMob: first(HOSTILE_MOBS) });
        expect(events).toMatchObject({
            defeated: true,
            encounterType: 'hostile',
            leveledUp: false,
            levelRestored: false,
        });
    });

    it('avec assez d’XP : passage de niveau', () => {
        const { skill: s, events } = hit('math', skill({ mobHealth: 1, xp: calculateXPToLevel(1, 1) }));
        expect(s.level).toBe(2);
        expect(events.leveledUp).toBe(true);
    });

    it('niveau perdu : récupéré à la victoire', () => {
        const { skill: s, events } = hit(
            'math',
            skill({ level: 5, mobHealth: 1, lostLevel: true, recoveryDifficulty: 1 }),
        );
        expect(s).toMatchObject({ level: 6, lostLevel: false, recoveryDifficulty: null });
        expect(events.levelRestored).toBe(true);
    });
});

// D-48 : bloc séparé du précédent (80 lignes), sans changer les tests.
describe('applyHit : boss, mini-boss et paliers', () => {
    it('boss vaincu : difficulté +1, nouveau badge, boss retiré au sort', () => {
        const current = skill({ level: 20, mobHealth: 1, xp: calculateXPToLevel(1, 20), currentBoss: 'X' });
        const { skill: s, events } = hit('math', current);
        expect(s).toMatchObject({ level: 21, difficulty: 2, earnedBadges: [1], currentBoss: first(BOSS_MOBS) });
        expect(events).toMatchObject({ encounterType: 'boss', newRankLevels: [20] });
    });

    it('boss vaincu : difficulté plafonnée à 7, badge déjà gagné non redonné', () => {
        const current = skill({
            level: 20,
            difficulty: 7,
            earnedBadges: [1],
            mobHealth: 1,
            xp: calculateXPToLevel(7, 20),
        });
        const { skill: s, events } = hit('math', current);
        expect(s.difficulty).toBe(7);
        expect(s.earnedBadges).toEqual([1]);
        expect(events.newRankLevels).toEqual([]);
    });

    it('Cleaning : pas de badge ni de difficulté en plus', () => {
        const current = skill({ level: 20, mobHealth: 1, xp: calculateXPToLevel(1, 20) });
        const { skill: s } = hit('cleaning', current);
        expect(s).toMatchObject({ difficulty: 1, earnedBadges: [] });
    });

    it('palier au-delà de 7 : pas de badge', () => {
        const current = skill({ level: 160, difficulty: 7, mobHealth: 1, xp: calculateXPToLevel(7, 160) });
        expect(hit('math', current).events.newRankLevels).toEqual([]);
    });

    it('mini-boss vaincu : mini-boss et aura retirés au sort', () => {
        const { skill: s, events } = hit('math', skill({ level: 10, currentMiniboss: 'X' }));
        expect(s).toMatchObject({ currentMiniboss: first(MINIBOSS_MOBS), currentMinibossAura: 'rainbow' });
        expect(events.encounterType).toBe('miniboss');
    });

    it('arrivée sur un niveau de boss : le boss reste en place (pas de nouveau mob)', () => {
        const current = skill({ level: 19, mobHealth: 1, xp: calculateXPToLevel(1, 19), currentMob: 'Zombie' });
        expect(hit('math', current).skill).toMatchObject({ level: 20, currentMob: 'Zombie' });
    });

    it.each([
        ['memory', { memoryMob: first(FRIENDLY_MOBS) }],
        ['patterns', { patternMob: first(HOSTILE_MOBS), patternMobAura: 'rainbow' }],
        ['reading', { readingMob: first(HOSTILE_MOBS), readingMobAura: 'rainbow' }],
        ['math', { mathMob: first(HOSTILE_MOBS), mathMobAura: 'rainbow' }],
        ['writing', { writingMob: first(HOSTILE_MOBS), writingMobAura: 'rainbow' }],
    ])('%s : le mob de la carte est retiré au sort', (id, expected) => {
        expect(hit(id, skill({ mobHealth: 1 })).skill).toMatchObject(expected);
    });

    it('utilise Math.random par défaut', () => {
        vi.spyOn(Math, 'random').mockReturnValue(0);
        const s = skill({ mobHealth: 1 });
        expect(applyHit('math', s, planHit('math', s)).skill.currentMob).toBe(first(HOSTILE_MOBS));
    });

    it('les PV du nouveau mob suivent la nouvelle difficulté', () => {
        const current = skill({ level: 20, mobHealth: 1, xp: calculateXPToLevel(1, 20) });
        expect(hit('math', current).skill.mobMaxHealth).toBe(calculateMobHealth(2));
    });
});

describe('recordDefeat', () => {
    const defeated = { currentMob: 'Zombie', currentMiniboss: 'Ravager', currentBoss: 'Wither' };

    it.each([
        ['hostile', { totalMobsDefeated: 1, uniqueMobsDefeated: ['Zombie'] }],
        ['miniboss', { totalMinibossesDefeated: 1, uniqueMinibossesDefeated: ['Ravager'] }],
        ['boss', { totalBossesDefeated: 1, uniqueBossesDefeated: ['Wither'] }],
    ])('%s : compteur et liste des mobs uniques', (type, expected) => {
        expect(recordDefeat({}, type, defeated)).toMatchObject({ battlesThisSession: 1, ...expected });
    });

    it('ajoute aux compteurs existants sans doublon', () => {
        const stats = { battlesThisSession: 2, totalMobsDefeated: 3, uniqueMobsDefeated: ['Zombie'] };
        expect(recordDefeat(stats, 'hostile', defeated)).toMatchObject({
            battlesThisSession: 3,
            totalMobsDefeated: 4,
            uniqueMobsDefeated: ['Zombie'],
        });
    });
});

describe('mauvaise réponse et mort', () => {
    it('healBoss : le boss retrouve tous ses PV', () => {
        expect(healBoss(skill({ mobHealth: 5 })).mobHealth).toBe(60);
    });

    it('loseLevel : un niveau perdu, difficulté de récupération = difficulté - 1', () => {
        expect(loseLevel(skill({ level: 5, difficulty: 3 }))).toMatchObject({
            level: 4,
            lostLevel: true,
            recoveryDifficulty: 2,
        });
    });

    it('loseLevel au niveau 1 : reste au niveau 1, lostLevel faux', () => {
        expect(loseLevel(skill({ level: 1, difficulty: undefined }))).toMatchObject({
            level: 1,
            lostLevel: false,
            recoveryDifficulty: 1,
        });
    });

    it('recordDeath : une mort de plus', () => {
        expect(recordDeath({}).totalDeaths).toBe(1);
        expect(recordDeath({ totalDeaths: 2 }).totalDeaths).toBe(3);
    });
});

describe('damageNumberOffset', () => {
    it('x entre -50 et 50, puis y entre -25 et 25 (x tiré en premier)', () => {
        const values = [0, 0.999];
        let i = 0;
        expect(damageNumberOffset(() => values[i++])).toEqual({ x: -50, y: 0.999 * 50 - 25 });
    });

    it('utilise Math.random par défaut', () => {
        vi.spyOn(Math, 'random').mockReturnValue(0.5);
        expect(damageNumberOffset()).toEqual({ x: 0, y: 0 });
    });
});

describe('loseHeart', () => {
    it('un cœur en moins tant qu’il en reste', () => {
        expect(loseHeart(10)).toEqual({ health: 9, died: false });
        expect(loseHeart(2)).toEqual({ health: 1, died: false });
    });

    it('dernier cœur perdu : mort, et tous les cœurs reviennent', () => {
        expect(MAX_HEALTH).toBe(10);
        expect(loseHeart(1)).toEqual({ health: 10, died: true });
        expect(loseHeart(0)).toEqual({ health: 10, died: true });
    });
});

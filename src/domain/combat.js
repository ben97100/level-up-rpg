/**
 * Règles du combat (D-05 étape 2), extraites de handleSuccessHit dans App.jsx.
 * Fonctions pures : elles calculent le nouvel état et la liste des événements ;
 * App.jsx joue les sons, lance les minuteries et met à jour l'état React.
 * Hasard injectable (D-12). L'ordre des tirages est celui de l'ancien code.
 */
import {
    calculateDamage,
    calculateMobHealth,
    calculateXPReward,
    calculateXPToLevel,
    getEncounterType,
    getRandomMob,
    getRandomFriendlyMob,
    getRandomMiniboss,
    getRandomBoss,
} from '../utils/gameUtils';
import { getRandomAura } from '../utils/mobDisplayUtils';
import { addUniqueToArray } from '../utils/achievementUtils';

const DEFAULT_DIFFICULTY = 1;
const MAX_DIFFICULTY = 7;
const BOSS_EVERY = 20; // un boss tous les 20 niveaux

/**
 * Prépare un coup : dégâts et mob vaincu ou non.
 * Cleaning, Memory et les mini-boss sont vaincus en un seul coup.
 */
export const planHit = (skillId, skill) => {
    const difficulty = skill.difficulty || DEFAULT_DIFFICULTY;
    const damage = calculateDamage(skill.level, difficulty);
    const isMiniboss = getEncounterType(skill.level) === 'miniboss' && skillId !== 'cleaning';
    const isInstantDefeat = skillId === 'cleaning' || skillId === 'memory' || isMiniboss;
    const actualDamage = isInstantDefeat ? skill.mobHealth : damage;
    return {
        difficulty,
        playerLevel: skill.level,
        damage,
        actualDamage,
        isInstantDefeat,
        willDefeatMob: skill.mobHealth - actualDamage <= 0,
    };
};

/** XP après le coup : une part à chaque coup, le reste quand le mob est vaincu. */
const xpAfterHit = (current, plan, defeated) => {
    const totalXP = calculateXPReward(plan.difficulty, plan.playerLevel);
    const effectiveDamage = plan.isInstantDefeat ? current.mobMaxHealth : plan.damage;
    const xpPerHit = Math.floor(totalXP / Math.ceil(current.mobMaxHealth / effectiveDamage));
    if (!defeated) return current.xp + xpPerHit;
    const hitsDealt = Math.ceil((current.mobMaxHealth - current.mobHealth) / effectiveDamage);
    return current.xp + (totalXP - hitsDealt * xpPerHit);
};

// Mob et aura affichés sur la carte des compétences de combat.
const CARD_MOB_FIELDS = {
    reading: ['readingMob', 'readingMobAura'],
    math: ['mathMob', 'mathMobAura'],
    writing: ['writingMob', 'writingMobAura'],
};

/** Nouveaux mobs tirés au sort après une victoire (dans l'ordre de l'ancien code). */
const rerollDefeatedMobs = (skillId, current, random) => {
    const mobs = {};
    if (skillId === 'memory') mobs.memoryMob = getRandomFriendlyMob(random);
    if (skillId === 'patterns') {
        mobs.patternMob = getRandomMob(current.currentMob, random);
        mobs.patternMobAura = getRandomAura(random);
    }
    const cardFields = CARD_MOB_FIELDS[skillId];
    if (cardFields) {
        const [mobField, auraField] = cardFields;
        mobs[mobField] = getRandomMob(current[mobField], random);
        mobs[auraField] = getRandomAura(random);
    }
    const encounterType = getEncounterType(current.level);
    if (encounterType === 'miniboss') {
        mobs.currentMiniboss = getRandomMiniboss(random);
        mobs.currentMinibossAura = getRandomAura(random);
    }
    if (encounterType === 'boss') {
        mobs.currentBoss = getRandomBoss(random);
        mobs.currentBossAura = getRandomAura(random);
    }
    return mobs;
};

/** Récupère un niveau perdu à la mort (si besoin). */
const restoreLostLevel = (progress) =>
    progress.lostLevel
        ? { ...progress, level: progress.level + 1, lostLevel: false, recoveryDifficulty: null }
        : progress;

/**
 * Chaque boss vaincu (niveau multiple de 20 dépassé) : difficulté +1 (max 7) et nouveau badge.
 * Cleaning n'est pas concerné. Renvoie les niveaux des boss qui ont donné un nouveau badge.
 */
const rewardBosses = (skillId, progress, fromLevel) => {
    const newRankLevels = [];
    if (skillId === 'cleaning') return { progress, newRankLevels };
    let { difficulty } = progress;
    const badges = [...progress.badges];
    for (let lvl = fromLevel; lvl < progress.level; lvl++) {
        if (lvl % BOSS_EVERY !== 0 || lvl <= 0) continue;
        const tier = Math.floor(lvl / BOSS_EVERY);
        if (difficulty < MAX_DIFFICULTY) difficulty++;
        if (!badges.includes(tier) && tier <= MAX_DIFFICULTY) {
            badges.push(tier);
            newRankLevels.push(lvl);
        }
    }
    return { progress: { ...progress, difficulty, badges }, newRankLevels };
};

/** Passage de niveau si l'XP suffit (plusieurs niveaux possibles). */
const levelUp = (skillId, progress, current, random) => {
    const xpToLevel = calculateXPToLevel(progress.difficulty, progress.level);
    if (progress.xp < xpToLevel) return { progress, leveledUp: false, newRankLevels: [] };
    const fromLevel = progress.level;
    const leveled = {
        ...progress,
        level: progress.level + Math.floor(progress.xp / xpToLevel),
        xp: progress.xp % xpToLevel,
    };
    const rewarded = rewardBosses(skillId, leveled, fromLevel);
    let { currentMob } = rewarded.progress;
    const { level } = rewarded.progress;
    // Nouveau mob, sauf autour d'un niveau de boss
    if (level % BOSS_EVERY !== 0 && (level - 1) % BOSS_EVERY !== 0)
        currentMob = getRandomMob(current.currentMob, random);
    return { progress: { ...rewarded.progress, currentMob }, leveledUp: true, newRankLevels: rewarded.newRankLevels };
};

/**
 * Applique un coup à une compétence.
 * @returns {{ skill: object, events: { defeated: boolean, encounterType?: string,
 *   levelRestored?: boolean, leveledUp?: boolean, newRankLevels?: number[] } }}
 */
export const applyHit = (skillId, current, plan, random = Math.random) => {
    const mobHealth = current.mobHealth - plan.actualDamage;
    const defeated = mobHealth <= 0;
    const progress = {
        level: current.level,
        xp: xpAfterHit(current, plan, defeated),
        difficulty: current.difficulty || DEFAULT_DIFFICULTY,
        badges: [...(current.earnedBadges || [])],
        lostLevel: current.lostLevel,
        recoveryDifficulty: current.recoveryDifficulty,
        currentMob: current.currentMob,
    };
    if (!defeated) return { skill: toSkill(current, progress, { mobHealth }), events: { defeated } };

    const encounterType = getEncounterType(current.level);
    const mobs = rerollDefeatedMobs(skillId, current, random);
    const restored = restoreLostLevel(progress);
    const result = levelUp(skillId, restored, current, random);
    const next = result.progress;
    const mobMaxHealth = calculateMobHealth(next.difficulty);
    // Nouveau mob à pleine santé (le boss reste en place aux niveaux de boss)
    if (next.level % BOSS_EVERY !== 0) next.currentMob = getRandomMob(current.currentMob, random);
    return {
        skill: toSkill(current, next, { mobHealth: mobMaxHealth, mobMaxHealth, ...mobs }),
        events: {
            defeated,
            encounterType,
            levelRestored: restored !== progress,
            leveledUp: result.leveledUp,
            newRankLevels: result.newRankLevels,
        },
    };
};

/** Recompose la compétence à partir de la progression calculée. */
const toSkill = (current, progress, extra) => ({
    ...current,
    level: progress.level,
    xp: progress.xp,
    currentMob: progress.currentMob,
    difficulty: progress.difficulty,
    earnedBadges: progress.badges,
    lostLevel: progress.lostLevel,
    recoveryDifficulty: progress.recoveryDifficulty,
    ...extra,
});

/** Statistiques après une victoire, selon le type de rencontre. */
export const recordDefeat = (stats, encounterType, defeatedSkill) => {
    const next = { ...stats, battlesThisSession: (stats.battlesThisSession || 0) + 1 };
    if (encounterType === 'boss') {
        next.totalBossesDefeated = (next.totalBossesDefeated || 0) + 1;
        next.uniqueBossesDefeated = addUniqueToArray(next.uniqueBossesDefeated || [], defeatedSkill.currentBoss);
    } else if (encounterType === 'miniboss') {
        next.totalMinibossesDefeated = (next.totalMinibossesDefeated || 0) + 1;
        next.uniqueMinibossesDefeated = addUniqueToArray(
            next.uniqueMinibossesDefeated || [],
            defeatedSkill.currentMiniboss,
        );
    } else {
        next.totalMobsDefeated = (next.totalMobsDefeated || 0) + 1;
        next.uniqueMobsDefeated = addUniqueToArray(next.uniqueMobsDefeated || [], defeatedSkill.currentMob);
    }
    return next;
};

/** Mauvaise réponse contre un boss : le boss se soigne entièrement. */
export const healBoss = (skill) => ({ ...skill, mobHealth: skill.mobMaxHealth });

/** Mort du joueur : un niveau perdu (minimum 1), difficulté de récupération proposée. */
export const loseLevel = (skill) => ({
    ...skill,
    level: Math.max(1, skill.level - 1),
    lostLevel: skill.level > 1, // vrai seulement si un niveau a vraiment été perdu
    recoveryDifficulty: Math.max(1, (skill.difficulty || DEFAULT_DIFFICULTY) - 1),
});

/** Statistiques après une mort. */
export const recordDeath = (stats) => ({ ...stats, totalDeaths: (stats.totalDeaths || 0) + 1 });

/** Position aléatoire d'un chiffre de dégâts autour du mob (x puis y, comme l'ancien code). */
export const damageNumberOffset = (random = Math.random) => ({ x: random() * 100 - 50, y: random() * 50 - 25 });

/** Cœurs du joueur au départ et après une mort. */
export const MAX_HEALTH = 10;

/** Mauvaise réponse : un cœur en moins ; à 0, le joueur meurt et repart avec tous ses cœurs (D-05 étape 8). */
export const loseHeart = (health) => {
    const left = health - 1;
    return left <= 0 ? { health: MAX_HEALTH, died: true } : { health: left, died: false };
};

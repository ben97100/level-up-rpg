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
} from './gameUtils';
import { getRandomAura } from './mobDisplayUtils';
import { addUniqueToArray } from './achievementUtils';
import { gameRules } from './games';

const DEFAULT_DIFFICULTY = 1;
const MAX_DIFFICULTY = 7;
const BOSS_EVERY = 20; // un boss tous les 20 niveaux
const ENCOUNTER_EVERY = 10; // un mini-boss ou un boss tous les 10 niveaux (D-73)

/**
 * Prépare un coup : dégâts et mob vaincu ou non.
 * Cleaning, Memory et les mini-boss sont vaincus en un seul coup.
 */
export const planHit = (skillId, skill) => {
    const difficulty = skill.difficulty || DEFAULT_DIFFICULTY;
    const damage = calculateDamage(skill.level, difficulty);
    const rules = gameRules(skillId);
    const isMiniboss = getEncounterType(skill.level) === 'miniboss' && !rules.exemptFromCycles;
    const isInstantDefeat = rules.instantDefeat || isMiniboss;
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

/** Nouveaux mobs tirés au sort après une victoire (dans l'ordre de l'ancien code). */
const rerollDefeatedMobs = (skillId, current, random) => {
    const mobs = {};
    const { mobField, auraField, mobKind, rerollExcludeField } = gameRules(skillId);
    if (mobField) {
        mobs[mobField] =
            mobKind === 'friendly'
                ? getRandomFriendlyMob(random)
                : getRandomMob(current[rerollExcludeField || mobField], random);
    }
    if (auraField) mobs[auraField] = getRandomAura(random);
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
 * Chaque boss vaincu (niveau multiple de 20 dépassé) : nouveau badge, et difficulté montée au moins à celle du palier
 * suivant (D-73 : avant, +1 ajouté au choix du joueur, qui pouvait alors dépasser la difficulté attendue).
 * Cleaning n'est pas concerné. Renvoie les niveaux des boss qui ont donné un nouveau badge.
 */
const rewardBosses = (skillId, progress, fromLevel) => {
    const newRankLevels = [];
    if (gameRules(skillId).exemptFromCycles) return { progress, newRankLevels };
    let { difficulty } = progress;
    const badges = [...progress.badges];
    for (let lvl = fromLevel; lvl < progress.level; lvl++) {
        if (lvl % BOSS_EVERY !== 0 || lvl <= 0) continue;
        const tier = Math.floor(lvl / BOSS_EVERY);
        difficulty = Math.max(difficulty, Math.min(MAX_DIFFICULTY, tier + 1));
        if (!badges.includes(tier) && tier <= MAX_DIFFICULTY) {
            badges.push(tier);
            newRankLevels.push(lvl);
        }
    }
    return { progress: { ...progress, difficulty, badges }, newRankLevels };
};

/** Prochain niveau de mini-boss ou de boss (multiple de 10) après `level`. */
const nextEncounterLevel = (level) => (Math.floor(level / ENCOUNTER_EVERY) + 1) * ENCOUNTER_EVERY;

/**
 * Passage de niveau si l'XP suffit (plusieurs niveaux possibles).
 * D-73 : un gain de plusieurs niveaux s'arrête au prochain mini-boss ou boss (il faut le combattre) ; l'XP en trop
 * est alors perdue. Cleaning (sans mini-boss ni boss) n'est pas limité.
 */
const levelUp = (skillId, progress, current, random) => {
    const xpToLevel = calculateXPToLevel(progress.difficulty, progress.level);
    if (progress.xp < xpToLevel) return { progress, leveledUp: false, newRankLevels: [] };
    const fromLevel = progress.level;
    const gained = progress.level + Math.floor(progress.xp / xpToLevel);
    const cap = gameRules(skillId).exemptFromCycles ? Infinity : nextEncounterLevel(progress.level);
    const leveled = {
        ...progress,
        level: Math.min(gained, cap),
        xp: gained > cap ? 0 : progress.xp % xpToLevel,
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

/**
 * Statistiques après une victoire, selon le type de rencontre.
 * D-78 : `mobName` = monstre affiché sur la carte (par défaut currentMob) ; seul un monstre hostile (`hostile`)
 * entre au « Monster Manual » (Memory et Nettoyage comptent une victoire, sans monstre hostile).
 * D-75 : `perfectMemory` = partie de Memory gagnée sans erreur (succès « Perfectionist »).
 */
export const recordDefeat = (stats, encounterType, defeatedSkill, options = {}) => {
    const next = countBattle(stats, options.perfectMemory);
    if (encounterType === 'boss') return countDefeat(next, 'Bosses', defeatedSkill.currentBoss);
    if (encounterType === 'miniboss') return countDefeat(next, 'Minibosses', defeatedSkill.currentMiniboss);
    return countDefeat(next, 'Mobs', hostileMobName(defeatedSkill, options));
};

// Une victoire de plus dans la session ; une partie de Memory parfaite de plus si `perfectMemory` (D-75).
const countBattle = (stats, perfectMemory) => ({
    ...stats,
    battlesThisSession: (stats.battlesThisSession || 0) + 1,
    ...(perfectMemory && { perfectMemoryGames: (stats.perfectMemoryGames || 0) + 1 }),
});

// Monstre vaincu à ajouter au « Monster Manual » (D-78) : celui affiché, seulement s'il est hostile ; sinon null.
const hostileMobName = (skill, { mobName = skill.currentMob, hostile = true }) => (hostile ? mobName : null);

// Une victoire de plus dans total<Kind>Defeated ; `name` ajouté à unique<Kind>Defeated (null : rien d'ajouté).
const countDefeat = (stats, kind, name) => {
    const next = { ...stats, [`total${kind}Defeated`]: (stats[`total${kind}Defeated`] || 0) + 1 };
    if (name !== null) next[`unique${kind}Defeated`] = addUniqueToArray(stats[`unique${kind}Defeated`] || [], name);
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

/**
 * Bonus du Phantom (D-74) : +1 niveau, sauf sur un niveau de mini-boss ou de boss (multiple de 10) : le combat
 * ne doit pas être sauté. Le bonus donne alors l'XP d'un niveau (le passage de niveau se fera après la victoire).
 * Cleaning (sans mini-boss ni boss) gagne toujours son niveau.
 * @returns {{ skill: object, leveledUp: boolean }}
 */
export const phantomBonus = (skillId, skill) => {
    const onEncounter = !gameRules(skillId).exemptFromCycles && skill.level % ENCOUNTER_EVERY === 0;
    if (!onEncounter) return { skill: { ...skill, level: skill.level + 1 }, leveledUp: true };
    const xpToLevel = calculateXPToLevel(skill.difficulty || DEFAULT_DIFFICULTY, skill.level);
    return { skill: { ...skill, xp: (skill.xp || 0) + xpToLevel }, leveledUp: false };
};

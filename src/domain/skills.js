/**
 * Compétences d'un profil : création et réparation des sauvegardes (D-05 étape 1).
 * Extrait de loadSkills dans App.jsx. Fonctions pures : aucune lecture de localStorage,
 * hasard injectable (D-12). L'ordre des tirages est celui de l'ancien code.
 */
import { SKILL_DATA } from '../constants/gameData';
import {
    calculateMobHealth,
    getRandomMob,
    getRandomFriendlyMob,
    getRandomMiniboss,
    getRandomBoss,
} from '../utils/gameUtils';
import { getRandomAura } from '../utils/mobDisplayUtils';
import { gameRules } from './games';

const START_DIFFICULTY = 1;

// Champs de mob et d'aura déjà prévus dans la sauvegarde (dans cet ordre).
const KNOWN_FIELDS = [
    'memoryMob',
    'patternMob',
    'readingMob',
    'mathMob',
    'writingMob',
    'readingMobAura',
    'mathMobAura',
    'writingMobAura',
    'patternMobAura',
];

// Tire au sort seulement si ce champ est le mob ou l'aura propre au jeu (src/domain/games.js), sinon null.
const onlyFor = (id, field, draw) => {
    const { mobField, auraField } = gameRules(id);
    return mobField === field || auraField === field ? draw() : null;
};

// Mob propre au jeu : ami (Memory) ou hostile.
const drawOwnMob = (id, random) =>
    gameRules(id).mobKind === 'friendly' ? getRandomFriendlyMob(random) : getRandomMob(null, random);

// Nouveau jeu avec ses propres champs (pas encore dans KNOWN_FIELDS) : ajoutés à la fin.
const newGameFields = (id, random) => {
    const { mobField, auraField } = gameRules(id);
    const fields = {};
    if (mobField && !KNOWN_FIELDS.includes(mobField)) fields[mobField] = drawOwnMob(id, random);
    if (auraField && !KNOWN_FIELDS.includes(auraField)) fields[auraField] = getRandomAura(random);
    return fields;
};

/** Une compétence neuve. Les mobs propres à une compétence valent null pour les autres. */
export const createInitialSkill = (id, random = Math.random) => ({
    level: 1,
    xp: 0,
    currentMob: getRandomMob(null, random),
    difficulty: START_DIFFICULTY, // 1 à 7
    earnedBadges: [], // paliers de badge obtenus
    mobHealth: calculateMobHealth(START_DIFFICULTY),
    mobMaxHealth: calculateMobHealth(START_DIFFICULTY),
    lostLevel: false, // le joueur est mort et a perdu un niveau
    recoveryDifficulty: null, // difficulté proposée pour récupérer
    memoryMob: onlyFor(id, 'memoryMob', () => getRandomFriendlyMob(random)),
    patternMob: onlyFor(id, 'patternMob', () => getRandomMob(null, random)),
    currentMiniboss: getRandomMiniboss(random),
    currentBoss: getRandomBoss(random),
    readingMob: onlyFor(id, 'readingMob', () => getRandomMob(null, random)),
    mathMob: onlyFor(id, 'mathMob', () => getRandomMob(null, random)),
    writingMob: onlyFor(id, 'writingMob', () => getRandomMob(null, random)),
    readingMobAura: onlyFor(id, 'readingMobAura', () => getRandomAura(random)),
    mathMobAura: onlyFor(id, 'mathMobAura', () => getRandomAura(random)),
    writingMobAura: onlyFor(id, 'writingMobAura', () => getRandomAura(random)),
    patternMobAura: onlyFor(id, 'patternMobAura', () => getRandomAura(random)),
    currentMinibossAura: getRandomAura(random),
    currentBossAura: getRandomAura(random),
    ...newGameFields(id, random),
});

/** Les 6 compétences d'un nouveau profil, dans l'ordre de SKILL_DATA. */
export const createInitialSkills = (random = Math.random) => {
    const skills = {};
    SKILL_DATA.forEach((skill) => {
        skills[skill.id] = createInitialSkill(skill.id, random);
    });
    return skills;
};

// Mini-boss et boss, retirés au sort s'ils manquent, sauf pour les jeux sans rencontres (dans cet ordre).
const ENCOUNTER_REPAIRS = [
    ['currentMiniboss', getRandomMiniboss],
    ['currentBoss', getRandomBoss],
    ['currentMinibossAura', getRandomAura],
    ['currentBossAura', getRandomAura],
];

/** Remet des valeurs valides dans les champs d'état (anciennes sauvegardes). */
const repairState = (skill) => {
    if (typeof skill.difficulty !== 'number') skill.difficulty = START_DIFFICULTY;
    if (!Array.isArray(skill.earnedBadges)) skill.earnedBadges = [];
    if (typeof skill.mobHealth !== 'number') {
        const difficulty = skill.difficulty || START_DIFFICULTY;
        skill.mobHealth = calculateMobHealth(difficulty);
        skill.mobMaxHealth = calculateMobHealth(difficulty);
    }
    if (typeof skill.lostLevel !== 'boolean') skill.lostLevel = false;
    if (skill.recoveryDifficulty === undefined) skill.recoveryDifficulty = null;
};

/** Retire au sort les mobs manquants. */
const repairMobs = (id, skill, random) => {
    const { mobField, auraField, hasEncounters } = gameRules(id);
    if (mobField && !skill[mobField]) skill[mobField] = drawOwnMob(id, random);
    if (auraField && !skill[auraField]) skill[auraField] = getRandomAura(random);
    if (!hasEncounters) return;
    for (const [field, draw] of ENCOUNTER_REPAIRS) {
        if (!skill[field]) skill[field] = draw(random);
    }
};

/**
 * Répare une compétence lue dans une sauvegarde (renvoie une copie).
 * @param {string} id - identifiant de la compétence (reading, math…)
 * @param {object} skill - compétence fusionnée (valeurs neuves + valeurs sauvegardées)
 */
export const repairSavedSkill = (id, skill, random = Math.random) => {
    const repaired = { ...skill };
    repairState(repaired);
    repairMobs(id, repaired, random);
    return repaired;
};

/**
 * Compétences d'un profil : neuves, puis complétées par la sauvegarde si elle existe.
 * Accepte l'ancien format sans enveloppe { skills }. Une compétence inconnue est conservée.
 * @param {object|null} saved - sauvegarde lue par saveRepository.readSkillsSave
 */
export const buildSkills = (saved, random = Math.random) => {
    const skills = createInitialSkills(random);
    if (!saved) return skills;
    const data = saved.skills || saved;
    Object.keys(data).forEach((id) => {
        skills[id] = repairSavedSkill(id, { ...skills[id], ...data[id] }, random);
    });
    return skills;
};

/**
 * Résumé d'un profil pour l'écran de choix des profils : niveau total et niveau le plus haut.
 * Les compétences vides ou sans niveau numérique sont ignorées.
 * (D-05 étape 3, extrait de getProfileStats dans App.jsx)
 */
export const summarizeSkills = (skills, theme) => {
    let totalLevel = 0;
    let highestLevel = 0;
    Object.values(skills).forEach((skill) => {
        if (skill && typeof skill.level === 'number') {
            totalLevel += skill.level;
            if (skill.level > highestLevel) highestLevel = skill.level;
        }
    });
    return { totalLevel, highestLevel, skills, theme };
};

/**
 * Résumé d'un profil sauvegardé, ou null s'il n'a pas de sauvegarde.
 * Accepte l'ancien format sans enveloppe { skills } ; thème par défaut : minecraft.
 * @param {object|null} saved - sauvegarde lue par saveRepository.readSkillsSave
 */
export const profileSummaryFromSave = (saved) => {
    if (!saved) return null;
    return summarizeSkills(saved.skills || saved, saved.theme || 'minecraft');
};

/**
 * Change la difficulté d'une compétence (D-05 étape 5) : le mob repart à pleine santé
 * pour cette difficulté. Niveau, XP et le reste ne bougent pas.
 */
export const withDifficulty = (skill, difficulty) => {
    const mobMaxHealth = calculateMobHealth(difficulty);
    return { ...skill, difficulty, mobHealth: mobMaxHealth, mobMaxHealth };
};

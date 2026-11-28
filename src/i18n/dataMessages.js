/**
 * Clés anglaises des textes venus des données du jeu (D-23, PR 3), générées depuis les fichiers de données :
 * l'anglais reste écrit une seule fois (dans src/constants/…), et chaque autre langue doit traduire chaque clé
 * (le test « mêmes clés que l'anglais » le vérifie). Ajouter un succès, une bordure… ajoute donc ses clés à traduire.
 * Les noms propres des mobs et boss ne sont pas traduits (ADR 0011, D-30) ; les noms des thèmes, neutres, le sont (D-39).
 */
import { ACHIEVEMENTS, TIER_NAMES } from '../constants/achievements';
import { BADGE_TIERS, THEME_CONFIG } from '../constants/themes';
import { SKILL_DATA } from '../constants/skills';
import { BORDER_EFFECTS, ACHIEVEMENT_EFFECTS } from '../constants/borderEffects';
import { AURA_ADJECTIVES } from '../domain/mobDisplayUtils';
import { MANUAL_CHALLENGE } from '../domain/challenges';

const achievementMessages = () =>
    Object.values(ACHIEVEMENTS).flatMap((achievement) => [
        [`achievements.${achievement.id}.name`, achievement.name],
        [`achievements.${achievement.id}.description`, achievement.description],
        ...(achievement.tiers || []).map((tier, index) => [
            `achievements.${achievement.id}.tiers.${index}`,
            tier.tierName,
        ]),
    ]);

/** Noms des badges : ceux des paliers de niveau, et ceux demandés par les bordures (ex. Star). */
const badgeMessages = () => {
    const titles = new Set([...BADGE_TIERS.map((tier) => tier.title), ...BORDER_EFFECTS.map((e) => e.badge)]);
    return [...titles].filter(Boolean).map((title) => [`badges.${title}`, title]);
};

const skillMessages = () =>
    SKILL_DATA.flatMap((skill) => [
        [`skills.${skill.id}.name`, skill.name],
        [`skills.${skill.id}.fantasyName`, skill.fantasyName],
        [`skills.${skill.id}.actionName`, skill.actionName],
        [`skills.${skill.id}.taskDescription`, skill.taskDescription],
    ]);

/** Nom de chaque thème (D-39) et de chaque compétence dans chaque thème. */
const themeSkillMessages = () =>
    Object.entries(THEME_CONFIG).flatMap(([themeId, theme]) => [
        [`themes.${themeId}.name`, theme.name],
        ...Object.entries(theme.skills)
            .filter(([, skill]) => skill.name)
            .map(([skillId, skill]) => [`themes.${themeId}.skills.${skillId}`, skill.name]),
    ]);

const borderMessages = () =>
    [...BORDER_EFFECTS, ...ACHIEVEMENT_EFFECTS].flatMap((effect) => [
        [`borders.${effect.id}.name`, effect.name],
        [`borders.${effect.id}.description`, effect.description],
    ]);

/** Nom d'un mob avec son aura : un gabarit par langue, pour l'ordre des mots (« Frozen {mob} », « {mob} gelé »). */
const auraMessages = () =>
    Object.entries(AURA_ADJECTIVES).map(([aura, adjective]) => [`aura.${aura}`, `${adjective} {mob}`]);

export const dataMessages = () =>
    Object.fromEntries([
        ...achievementMessages(),
        ...TIER_NAMES.map((name, index) => [`tiers.${index}`, name]),
        ...badgeMessages(),
        ...skillMessages(),
        ...themeSkillMessages(),
        ...borderMessages(),
        ...auraMessages(),
        // Question affichée pour les jeux sans question générée (Nettoyage) (D-23, PR 4).
        ['challenges.manual', MANUAL_CHALLENGE.question],
    ]);

/**
 * Cartes du carrousel (D-05 étape 11), extrait de App.jsx :
 * position et apparence de chaque carte, aura du mob affiché.
 * Fonctions pures : pas de React.
 */
import { getEncounterType } from '../utils/gameUtils';

export const CARD_SPACING = 320; // px entre deux cartes
// Selon la distance au centre (0 = carte du centre, 3 = carte cachée pour l'animation).
const VERTICAL_OFFSETS = [-55, -30, 20, 75]; // courbe en parabole
const ROTATIONS = [0, -4, -8, -12]; // léger effet 3D
const OPACITIES = [1, 0.6, 0.3, 0];

/**
 * Style d'une carte selon sa position (offset de -3 à +3).
 * @param {number} offset position par rapport au centre
 * @param {{ isBattling: boolean, locked: boolean }} state carte en combat ; carrousel bloqué (combat en cours)
 */
export const cardStyle = (offset, { isBattling, locked }) => {
    const distance = Math.abs(offset);
    const isCenter = offset === 0;
    return {
        transform: `translateX(${offset * CARD_SPACING}px) translateY(${VERTICAL_OFFSETS[distance]}px) rotateX(${ROTATIONS[distance]}deg) scale(${isCenter ? 1.1 : 0.85})`,
        opacity: OPACITIES[distance],
        zIndex: isBattling ? 50 : isCenter ? 20 : 10 - distance,
        filter: isCenter ? 'none' : 'brightness(0.5) blur(1px)',
        cursor: !isCenter && !locked ? 'pointer' : 'default',
        transitionTimingFunction: 'cubic-bezier(0.4, 0.0, 0.2, 1)', // entrée/sortie en douceur le long de la courbe
    };
};

// Aura du mob normal de chaque compétence de combat.
const MOB_AURA_FIELDS = {
    reading: 'readingMobAura',
    math: 'mathMobAura',
    writing: 'writingMobAura',
    patterns: 'patternMobAura',
};

/** Aura du mob affiché sur la carte : boss, mini-boss ou mob normal ; Memory et Cleaning n'en ont pas. */
export const auraForSkill = (skillConfig, skill) => {
    if (skillConfig.id === 'memory' || skillConfig.id === 'cleaning') return null;
    const encounterType = getEncounterType(skill.level);
    if (encounterType === 'boss') return skill.currentBossAura;
    if (encounterType === 'miniboss') return skill.currentMinibossAura;
    return skill[MOB_AURA_FIELDS[skillConfig.id]] || null;
};

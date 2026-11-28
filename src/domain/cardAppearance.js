/**
 * Apparence d'une carte de compétence (D-06 étape 5), extraite de SkillCard.jsx :
 * couleur et bordure selon le niveau, bordure choisie, couleurs du bouton, image du mob, PV, XP.
 * Fonctions pures : pas de React.
 */
import {
    BASE_ASSETS,
    HOSTILE_MOBS,
    CHEST_BLOCKS,
    BOSS_MOBS,
    MINIBOSS_MOBS,
    DIFFICULTY_IMAGES,
} from '../constants/gameData';
import { calculateXPToLevel } from '../utils/gameUtils';
import { AURA_ADJECTIVES } from '../utils/mobDisplayUtils';
import { gameRules } from './games';

export const PRESTIGE_LEVEL = 20; // niveau à partir duquel la carte a une gemme
const LOCKED_YELLOW = '#FFD700';
const FALLBACK_MOB = 'Zombie';

// Paliers de niveau, du plus haut au plus bas : couleur du niveau et bordure de la carte.
const LEVEL_STYLES = [
    { from: 160, textColor: 'text-rainbow', borderClass: 'border-netherite' },
    { from: 140, textColor: 'text-gray-500', borderClass: 'border-netherite' },
    { from: 120, textColor: 'text-cyan-300', borderClass: 'border-diamond' },
    { from: 100, textColor: 'text-emerald-400', borderClass: 'border-emerald' },
    { from: 80, textColor: 'text-gray-200', borderClass: 'border-iron' },
    { from: 60, textColor: 'text-yellow-400', borderClass: 'border-gold' },
    { from: 40, textColor: 'text-stone-400', borderClass: 'border-stone' },
    { from: 20, textColor: 'text-amber-700', borderClass: 'border-wood' },
];
const BASE_LEVEL_STYLE = { textColor: 'text-white', borderClass: 'border-stone-500' };

/** Couleur du niveau et bordure de la carte selon le niveau. */
export const levelStyle = (level) => {
    const { textColor, borderClass } = LEVEL_STYLES.find((s) => level >= s.from) ?? BASE_LEVEL_STYLE;
    return { textColor, borderClass };
};

/**
 * Bordure choisie (cosmétiques), seulement pour la carte du centre :
 * « solid » jaune fixe, « solid-picker » couleur choisie (avec halo) ; sinon classe `border-effect-…`.
 */
export const borderEffect = ({ isCenter, selectedBorder, borderColor }) => {
    if (!isCenter || !selectedBorder) return { effectClass: '', style: {} };
    if (selectedBorder === 'solid' || selectedBorder === 'solid-picker') {
        const color = selectedBorder === 'solid' ? LOCKED_YELLOW : borderColor || LOCKED_YELLOW;
        return { effectClass: '', style: { borderColor: color, boxShadow: `0 0 20px ${color}, 0 0 40px ${color}` } };
    }
    const style =
        selectedBorder === 'gradient' || selectedBorder === 'sparkle'
            ? { '--border-color': borderColor || LOCKED_YELLOW }
            : {};
    return { effectClass: `border-effect-${selectedBorder}`, style };
};

// Couleur plus sombre (−40 sur chaque composante) pour l'ombre du bouton.
const darkenColor = (hex) => {
    const channel = (from) => Math.max(0, parseInt(hex.slice(from, from + 2), 16) - 40);
    return `#${[1, 3, 5].map((i) => channel(i).toString(16).padStart(2, '0')).join('')}`;
};

/** Couleurs du bouton de combat, tirées du dégradé du fond de la carte (violet par défaut). */
export const buttonStyleFrom = (colorStyle) => {
    const colors = colorStyle?.background?.match(/#([a-fA-F0-9]{6})/g);
    if (colors && colors.length >= 2) {
        const [fromColor, toColor] = colors;
        return {
            background: `linear-gradient(to bottom, ${fromColor}, ${toColor})`,
            boxShadow: `0 6px 0 ${darkenColor(toColor)}`,
            borderColor: fromColor,
        };
    }
    return {
        background: 'linear-gradient(to bottom, #7e22ce, #581c87)',
        boxShadow: '0 6px 0 #581c87',
        borderColor: '#a855f7',
    };
};

/**
 * Image et nom du mob affiché : icône de ferme (Memory), coffre (Nettoyage), sinon mob hostile, boss ou
 * mini-boss ; nom inconnu : Zombie (ne devrait pas arriver).
 */
// Image d'origine (thème par défaut), selon le type de mob.
const defaultMobImage = (mobKind, mobName, themeData) => {
    if (mobKind === 'chest') {
        const src = CHEST_BLOCKS[mobName] || themeData.assets.mobs[mobName] || BASE_ASSETS.axolotls.Pink;
        return { src, displayName: mobName };
    }
    const src = HOSTILE_MOBS[mobName] || BOSS_MOBS[mobName] || MINIBOSS_MOBS[mobName] || themeData.assets.mobs[mobName];
    if (src) return { src, displayName: mobName };
    return { src: HOSTILE_MOBS[FALLBACK_MOB] || BASE_ASSETS.axolotls.Pink, displayName: FALLBACK_MOB };
};

// D-39 : `themeMob(nom)` donne l'image fournie par le thème (src/assets/themes/), prioritaire ; null : image d'origine.
export const mobImage = ({ skillId, mobName, themeData, themeMob = () => null }) => {
    const { mobKind } = gameRules(skillId);
    if (mobKind === 'friendly') return { src: 'assets/skills/farm_icon.png', displayName: mobName };
    const themed = themeMob(mobName);
    if (themed) return { src: themed, displayName: mobName };
    return defaultMobImage(mobKind, mobName, themeData);
};

/** En combat, l'aura ajoute un adjectif devant le nom du mob. */
export const mobNameWithAura = (name, aura, isBattling) =>
    isBattling && aura && AURA_ADJECTIVES[aura] ? `${AURA_ADJECTIVES[aura]} ${name}` : name;

/** PV du mob en pourcentage arrondi (100 % si inconnus). */
export const hpPercent = ({ mobHealth, mobMaxHealth }) =>
    Math.round(((mobHealth || 100) / (mobMaxHealth || 100)) * 100);

/** XP du niveau en cours : XP à atteindre et pourcentage (plafonné à 100). */
export const xpProgress = (difficulty, level, xp) => {
    const xpToLevel = calculateXPToLevel(difficulty, level);
    return { xpToLevel, percent: Math.min(100, (xp / xpToLevel) * 100) };
};

/** Image de la difficulté (difficulté inconnue : celle de la difficulté 1). */
export const difficultyImage = (difficulty) => DIFFICULTY_IMAGES[difficulty] || DIFFICULTY_IMAGES[1];

/** Classes du cadre de la carte (texte identique à l'ancien code). */
export const cardFrameClass = ({ isCenter, effectClass, borderClass, isBattlingCenter }) =>
    `bg-[#2b2b2b] border-4 rounded-lg overflow-visible flex flex-col transition-all duration-500 ${isCenter ? `${effectClass} ${!effectClass ? borderClass : ''}` : 'border-stone-700'} w-[300px] h-[600px] ${!isBattlingCenter ? 'relative' : ''}`;

/**
 * Tout ce que la carte affiche, calculé depuis ses props : cadre, gemme, nom de la compétence, niveau, mob.
 * @returns {{ frameClass, frameStyle, showGem, skillName, levelTextColor, mobSrc, mobName, mobNameWithAura }}
 */
export const cardLook = ({
    config,
    data,
    themeData,
    isCenter,
    isBattling,
    mobName,
    mobAura,
    selectedBorder,
    borderColor,
    themeMob,
}) => {
    const { textColor, borderClass } = levelStyle(data.level);
    const { effectClass, style } = borderEffect({ isCenter, selectedBorder, borderColor });
    const { src, displayName } = mobImage({ skillId: config.id, mobName, themeData, themeMob });
    return {
        frameClass: cardFrameClass({ isCenter, effectClass, borderClass, isBattlingCenter: isBattling && isCenter }),
        frameStyle: isCenter ? style : {},
        showGem: isCenter && data.level >= PRESTIGE_LEVEL,
        skillName: (themeData.skills[config.id] || {}).name || config.name,
        levelTextColor: textColor,
        mobSrc: src,
        mobName: displayName,
        mobNameWithAura: mobNameWithAura(displayName, mobAura, isBattling),
    };
};

/**
 * Apparence de la carte d'un profil (D-40), extraite de components/profile/ProfileCard.jsx :
 * fond du thème sauvegardé, cadre selon le profil (en cours, parent), couleur du niveau d'une compétence.
 * Fonctions pures : pas de React.
 */
import { THEMES_LIST } from '../constants/themes';
import { SKILL_DATA } from '../constants/skills';

/** Bande des compétences qui défile : chaque compétence répétée 10 fois (défilement continu). */
export const SKILL_STRIP = Array.from({ length: 10 }, () => SKILL_DATA).flat();

/** Image de fond : la vignette du thème sauvegardé dans les stats ; thème absent ou inconnu : null. */
export const themeBackground = (stats) => THEMES_LIST.find((theme) => theme.id === stats?.theme)?.img ?? null;

/** Niveau d'une compétence dans les stats du profil (1 si inconnu). */
export const skillLevel = (stats, skillId) => stats?.skills?.[skillId]?.level || 1;

// Paliers, du plus haut au plus bas : couleur du texte et de la bordure du badge de niveau.
const LEVEL_COLORS = [
    { from: 160, colors: 'text-rainbow border-purple-500' },
    { from: 100, colors: 'text-emerald-400 border-emerald-500' },
    { from: 60, colors: 'text-yellow-400 border-yellow-500' },
    { from: 20, colors: 'text-amber-700 border-amber-800' },
];

/** Classes de couleur du badge de niveau d'une compétence. */
export const levelBadgeColors = (level) =>
    LEVEL_COLORS.find((tier) => level >= tier.from)?.colors ?? 'text-white border-slate-600';

const BASE_CLASSES =
    'relative w-full h-[100px] rounded-xl overflow-hidden transition-all cursor-pointer group select-none';

/** Classes du cadre : anneau (arc-en-ciel si parent) sur le profil en cours ; les autres, réduits et pâlis. */
export const profileCardClasses = ({ isCurrent, isParent }) => {
    if (!isCurrent) return `${BASE_CLASSES} scale-[0.98] hover:scale-[0.99] opacity-70 hover:opacity-100`;
    return `${BASE_CLASSES} ${isParent ? 'ring-rainbow' : 'ring-4 ring-yellow-400'} z-10`;
};

/** Style du cadre : fond sombre, halo doré sur le profil en cours (plus fort si parent), ombre sinon. */
export const profileCardStyle = ({ isCurrent, isParent }) => {
    if (!isCurrent) return { backgroundColor: '#0f172a', boxShadow: '0 4px 6px rgba(0,0,0,0.5)' };
    const glow = isParent ? '0 0 30px rgba(255, 215, 0, 0.5)' : '0 0 20px rgba(250, 204, 21, 0.3)';
    return { backgroundColor: '#0f172a', boxShadow: glow };
};

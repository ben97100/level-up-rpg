/**
 * Styles des boutons de bordure du tiroir des cosmétiques (D-48 : sortis de CosmeticsDrawer.jsx, fonctions pures).
 */

/** Classe du bouton d'une bordure : verrouillée, choisie, ou disponible. */
export const borderButtonClass = (unlocked, isSelected) => {
    if (!unlocked) return 'bg-slate-800/50 border-slate-600 opacity-70 cursor-not-allowed';
    return isSelected
        ? 'bg-yellow-900/30 border-yellow-400 ring-2 ring-yellow-400/20'
        : 'bg-slate-800/70 border-slate-600 hover:border-yellow-400/50 hover:scale-105';
};

/** Infobulle à gauche pour la 3e colonne de la grille (sinon elle sortirait du tiroir), à droite sinon. */
export const tooltipSide = (gridIndex) => (gridIndex % 3 === 2 ? 'right-full mr-2' : 'left-full ml-2');

/** Bordure unie (« Default » et sa version personnalisable) : couleur fixe dorée ou couleur choisie. */
export const isSolidBorder = (effectId) => effectId === 'solid' || effectId === 'solid-picker';

/** Style de l'aperçu : bordure unie et lueur pour les bordures unies, couleur choisie pour Copper et Cloudy. */
export const previewStyle = (effectId, borderColor) => {
    if (isSolidBorder(effectId)) {
        const color = effectId === 'solid' ? '#FFD700' : borderColor;
        return { borderColor: color, boxShadow: `0 0 20px ${color}` };
    }
    return effectId === 'gradient' || effectId === 'sparkle' ? { '--border-color': borderColor } : {};
};

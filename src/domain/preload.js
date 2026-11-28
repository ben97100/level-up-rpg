/**
 * Écran de chargement (D-24) : quelles images précharger au démarrage, et où en est le chargement.
 * Fonctions pures : pas de React, pas de navigateur ; le thème et les compteurs sont passés en paramètres.
 */
import { BASE_ASSETS } from '../constants/baseAssets';
import { THEME_CONFIG, THEMES_LIST } from '../constants/themes';

export const DEFAULT_THEME_ID = 'minecraft';

/** Chemin d'une image écrite en CSS : `url('assets/x.png')` → `assets/x.png` ; rien → null. */
export const cssUrl = (value) => {
    const match = /url\(\s*['"]?([^'")]+)['"]?\s*\)/.exec(value || '');
    return match ? match[1].trim() : null;
};

/**
 * Images de l'écran principal, connues sans lancer le jeu : fond et logo du thème actif,
 * vignettes des thèmes (panneau des réglages), icônes des compétences. Sans doublon, dans cet ordre.
 * Les mobs des cartes, tirés au hasard par le jeu, ne sont pas dans la liste.
 * Thème inconnu : celui par défaut.
 * D-39 : `themeFile(clé, origine)` donne le fichier fourni par le thème (fond, logo), sinon celui d'origine.
 */
export const startupImages = (themeId, themeFile = (key, original) => original) => {
    const theme = THEME_CONFIG[themeId] || THEME_CONFIG[DEFAULT_THEME_ID];
    const images = [
        themeFile('fond', cssUrl(theme.style?.backgroundImage)),
        themeFile('logo', theme.assets?.logo),
        ...THEMES_LIST.map((item) => item.img),
        ...Object.values(BASE_ASSETS.skillIcons),
    ];
    return [...new Set(images.filter(Boolean))];
};

/** Pourcentage entier (0 à 100) d'images terminées ; rien à charger : 100. */
export const progressPercent = (done, total) => {
    if (total <= 0) return 100;
    return Math.min(100, Math.max(0, Math.floor((done / total) * 100)));
};

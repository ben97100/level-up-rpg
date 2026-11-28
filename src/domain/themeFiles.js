/**
 * Fichiers propres à un thème (D-39) : quels fichiers un thème peut fournir, où les trouver, et lequel utiliser.
 * Fonctions pures : l'index des fichiers présents est passé en paramètre (construit par src/themes/themeFiles.js).
 * Règle : le fichier du thème s'il existe, sinon celui d'origine (thème par défaut, dans public/assets/).
 */
import SPEC from '../themes/themeSpec.json';

export const THEME_SPEC = SPEC;

/** Identifiant d'un emplacement de mob : nom interne en minuscules, espaces → tirets (« Ender Dragon » → « ender-dragon »). */
export const mobSlug = (mobName) => String(mobName).toLowerCase().replace(/\s+/g, '-');

/**
 * Index des fichiers présents, par thème et par clé sans extension.
 * `files` : chemins relatifs au dossier des thèmes (« kpop/mobs/zombie.gif ») → adresse utilisable.
 * @returns {{ [themeId: string]: { [key: string]: string } }} ex. { kpop: { 'mobs/zombie': '/assets/zombie-1a2b.gif' } }
 */
export const indexThemeFiles = (files) => {
    const index = {};
    for (const [path, url] of Object.entries(files)) {
        const match = /^([^/]+)\/(.+)\.([a-z0-9]+)$/i.exec(path);
        if (!match) continue;
        const [, themeId, key] = match;
        index[themeId] ??= {};
        index[themeId][key] = url;
    }
    return index;
};

/** Chemins sans leur préfixe (« ../assets/themes/kpop/fond.png » → « kpop/fond.png »). */
export const withoutPrefix = (files, prefix) =>
    Object.fromEntries(Object.entries(files).map(([path, value]) => [path.replace(prefix, ''), value]));

/** Fichiers noms.json par thème : { 'kpop/noms.json': {…} } → { kpop: {…} }. */
export const namesByTheme = (files) =>
    Object.fromEntries(Object.entries(files).map(([path, names]) => [path.split('/')[0], names]));

/** Adresse du fichier `key` du thème, ou null s'il n'en a pas fourni. */
export const themeFile = (index, themeId, key) => index[themeId]?.[key] ?? null;

/** Musiques du thème (« musique-1 », « musique-2 »…), dans l'ordre ; aucune : liste vide. */
export const themeMusic = (index, themeId) =>
    Object.keys(index[themeId] ?? {})
        .filter((key) => key.startsWith(`sons/${SPEC.musique}`))
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
        .map((key) => index[themeId][key]);

/**
 * Nom affiché d'un mob dans un thème (fichier noms.json du thème) : par langue ({ "fr": { "zombie": "…" } })
 * ou pour toutes les langues ({ "zombie": "…" }) ; absent : null (le nom d'origine est gardé).
 */
export const themeMobName = (names, themeId, mobName, language) => {
    const themeNames = names[themeId];
    if (!themeNames) return null;
    const slug = mobSlug(mobName);
    return themeNames[language]?.[slug] ?? (typeof themeNames[slug] === 'string' ? themeNames[slug] : null);
};

/** Liste complète des fichiers qu'un thème peut fournir : { key, kind: 'image'|'son', size?: [largeur, hauteur] }. */
export const expectedThemeFiles = () => [
    ...Object.entries(SPEC.images).map(([key, size]) => ({ key, kind: 'image', size })),
    ...Object.keys(SPEC.mobs).map((slug) => ({ key: `mobs/${slug}`, kind: 'image', size: SPEC.tailleMob })),
    ...Object.values(SPEC.sonsInterface).map((name) => ({ key: `sons/${name}`, kind: 'son' })),
    ...Object.keys(SPEC.mobs).flatMap((slug) =>
        Object.values(SPEC.sonsMob).map((name) => ({ key: `sons/mobs/${slug}-${name}`, kind: 'son' })),
    ),
    { key: `sons/${SPEC.musique}1`, kind: 'son' },
];

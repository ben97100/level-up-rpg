/**
 * Fichiers déposés par l'équipe dans src/assets/themes/<thème>/ (D-39), trouvés automatiquement au build par Vite :
 * déposer un fichier suffit, sans toucher au code. Règles et noms des fichiers : src/themes/themeSpec.json,
 * docs/guides/AJOUTER_UN_THEME.md. Vérifier : npm run themes:check.
 */
import {
    indexThemeFiles,
    mobSlug,
    namesByTheme,
    themeFile,
    themeMobName,
    themeMusic,
    withoutPrefix,
} from '../domain/themeFiles';

const assets = import.meta.glob('../assets/themes/*/**/*.{png,gif,jpg,jpeg,webp,mp3,ogg,wav}', {
    eager: true,
    query: '?url',
    import: 'default',
});
const nameFiles = import.meta.glob('../assets/themes/*/noms.json', { eager: true, import: 'default' });

const PREFIX = '../assets/themes/';

/** Fichiers présents, par thème (voir indexThemeFiles). */
export const THEME_FILES = indexThemeFiles(withoutPrefix(assets, PREFIX));
/** Noms affichés des mobs, par thème (noms.json). */
export const THEME_NAMES = namesByTheme(withoutPrefix(nameFiles, PREFIX));

/** Fichier `key` du thème (« fond », « mobs/zombie », « sons/clic »…), ou `fallback` s'il n'est pas fourni. */
export const fileForTheme = (themeId, key, fallback = null) => themeFile(THEME_FILES, themeId, key) ?? fallback;
/** Image du mob dans le thème, ou null. */
export const mobImageForTheme = (themeId, mobName) => themeFile(THEME_FILES, themeId, `mobs/${mobSlug(mobName)}`);
/** Musiques du thème (vide : celles d'origine). */
export const musicForTheme = (themeId) => themeMusic(THEME_FILES, themeId);
/** Nom affiché du mob dans le thème et la langue, ou null. */
export const mobNameForTheme = (themeId, mobName, language) => themeMobName(THEME_NAMES, themeId, mobName, language);

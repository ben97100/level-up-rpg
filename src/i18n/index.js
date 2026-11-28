/**
 * Traduction (D-23, ADR 0011) : fonctions pures, sans React.
 * Les langues sont les fichiers de `src/i18n/locales/` : en ajouter une = ajouter un fichier (docs/guides/AJOUTER_UNE_LANGUE.md).
 */
import { logger } from '../services/logger';

export const DEFAULT_LANGUAGE = 'en';

const files = import.meta.glob('./locales/*.js', { eager: true, import: 'default' });

/** Langues disponibles, par code (`{ en: { code, name, messages }, fr: … }`). */
export const LOCALES = Object.fromEntries(Object.values(files).map((locale) => [locale.code, locale]));

/** Ordre de la liste des langues : la langue par défaut d'abord, puis les autres par nom. */
export const compareLanguages = (a, b) => {
    if (a.code === DEFAULT_LANGUAGE) return -1;
    if (b.code === DEFAULT_LANGUAGE) return 1;
    return a.name.localeCompare(b.name);
};

/** Liste affichée dans les Réglages (`[{ code, name }]`). */
export const LANGUAGES = Object.values(LOCALES)
    .map(({ code, name }) => ({ code, name }))
    .sort(compareLanguages);

/** Langue à utiliser pour une valeur sauvegardée : connue → elle ; absente → défaut ; inconnue → défaut, avec avertissement. */
export const resolveLanguage = (saved) => {
    if (saved && LOCALES[saved]) return saved;
    if (saved) logger.warn(`[i18n] langue sauvegardée inconnue (« ${saved} ») : ${DEFAULT_LANGUAGE} utilisée`);
    return DEFAULT_LANGUAGE;
};

/**
 * Texte d'une clé dans une langue, avec les `{valeurs}` remplacées.
 * Clé absente de la langue : texte de la langue par défaut ; absente partout : la clé elle-même (visible, donc repérable).
 */
export const translate = (language, key, values = {}) => {
    const text = LOCALES[language]?.messages[key] ?? LOCALES[DEFAULT_LANGUAGE].messages[key] ?? key;
    return text.replace(/\{(\w+)\}/g, (match, name) => (name in values ? String(values[name]) : match));
};

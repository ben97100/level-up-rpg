/**
 * Dépôt des sauvegardes du jeu (D-07, étape 3).
 *
 * Seul module autorisé à connaître les clés et le format JSON de sauvegarde.
 * Il s'appuie sur une couche de stockage injectée (voir storage.js).
 *
 * Migration : `migrateLegacySave()` déplace la clé legacy `heroSkills_v23` vers
 * `heroSkills_v23_p1` au démarrage (appelée dans main.jsx). Le repli de lecture sur la
 * legacy (profil 1, clé `_p1` absente) est conservé comme filet si la migration échoue.
 */
import { createLocalStorageAdapter } from './storage';
import { logger } from './logger';

export const LEGACY_SKILLS_KEY = 'heroSkills_v23';
export const CURRENT_PROFILE_KEY = 'currentProfile_v1';
export const PROFILE_NAMES_KEY = 'heroProfileNames_v1';
export const PARENT_STATUS_KEY = 'heroParentStatus_v1';
export const PHANTOM_COOLDOWN_KEY = 'phantomEvent_lastSpawn_v1';
export const LANGUAGE_KEY = 'language_v1';

export const skillsKey = (profileId) => `heroSkills_v23_p${profileId}`;
/** D-17 : copie de secours d'une progression illisible, gardée au lieu d'être écrasée. */
export const corruptSkillsKey = (profileId) => `${skillsKey(profileId)}_corrupt`;
export const borderEffectKey = (profileId) => `borderEffect_p${profileId}`;
export const borderColorKey = (profileId) => `borderColor_p${profileId}`;
/** Volume de la musique (`bgm`) ou des effets (`sfx`), commun aux profils (D-82). */
export const volumeKey = (kind) => `${kind}Volume_v1`;

export const DEFAULT_PROFILE_NAMES = { 1: 'Player 1', 2: 'Player 2', 3: 'Player 3' };
export const DEFAULT_PARENT_STATUS = { 1: false, 2: false, 3: false };
const PROFILE_IDS = ['1', '2', '3']; // profils existants, tels qu'écrits dans la sauvegarde

const isPlainObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

/**
 * Lit un objet JSON sans jamais lever d'erreur (D-08). Absent : copie des valeurs par défaut.
 * Illisible (JSON cassé) ou pas un objet (`null`, `42`, `[]`…) : copie des valeurs par défaut
 * et avertissement qui cite la clé. La lecture n'écrit rien (pas d'effet de bord).
 */
const readJsonObject = (store, key, defaults) => {
    const raw = store.get(key);
    if (!raw) return { ...defaults };
    try {
        const value = JSON.parse(raw);
        if (isPlainObject(value)) return value;
        logger.warn(`[saveRepository] « ${key} » n'est pas un objet : valeurs par défaut utilisées`);
    } catch (e) {
        logger.warn(`[saveRepository] « ${key} » illisible : valeurs par défaut utilisées`, e);
    }
    return { ...defaults };
};

/**
 * @param {{get: Function, set: Function, remove: Function}} store - implémentation de storage.js
 */
// Vrai si le texte est du JSON lisible.
const isReadableJson = (raw) => {
    try {
        JSON.parse(raw);
        return true;
    } catch {
        return false;
    }
};

// D-48 : le dépôt est assemblé à partir de 4 groupes de méthodes (mêmes méthodes, même ordre qu'avant).
const migrationMethods = (store) => ({
    /**
     * Migration explicite de la clé legacy `heroSkills_v23` vers `heroSkills_v23_p1`.
     * Idempotente, à lancer au démarrage. Ne supprime la legacy qu'après une écriture relue,
     * et ne touche à rien en cas de doute (voir docs/SAVE_FORMAT.md §4).
     * @returns {'none'|'migrated'|'cleaned'|'kept'|'failed'}
     */
    migrateLegacySave() {
        const legacy = store.get(LEGACY_SKILLS_KEY);
        if (legacy === null) return 'none';

        const current = store.get(skillsKey(1));
        if (current !== null) {
            // _p1 existe déjà : la legacy n'est qu'une vieille copie, sauf si _p1 est illisible.
            if (!isReadableJson(current)) return 'kept';
            store.remove(LEGACY_SKILLS_KEY);
            return 'cleaned';
        }

        if (!isReadableJson(legacy)) return 'kept';
        const written = store.set(skillsKey(1), legacy);
        if (!written || store.get(skillsKey(1)) !== legacy) return 'failed';
        store.remove(LEGACY_SKILLS_KEY);
        return 'migrated';
    },
});

const skillsMethods = (store) => {
    // Lit la sauvegarde brute d'un profil, avec repli sur la clé legacy pour le profil 1.
    const readRawSkills = (profileId) => {
        let saved = store.get(skillsKey(profileId));
        if (!saved && profileId === 1) saved = store.get(LEGACY_SKILLS_KEY);
        return saved;
    };

    // Garde la valeur illisible une seule fois : une copie déjà présente est plus ancienne, donc plus précieuse.
    const keepCorruptCopy = (profileId, raw, error) => {
        const key = skillsKey(profileId);
        const backupKey = corruptSkillsKey(profileId);
        const kept = store.get(backupKey) !== null || store.set(backupKey, raw);
        const where = kept ? `copie gardée dans « ${backupKey} »` : 'copie impossible';
        logger.warn(`[saveRepository] « ${key} » illisible : ${where}, progression neuve utilisée`, error);
    };

    return {
        // --- progression d'un profil : { skills, theme, stats } ---

        /**
         * Renvoie l'objet sauvegardé, ou null si absent ou illisible.
         * D-17 : une progression illisible est d'abord copiée dans `corruptSkillsKey` (si cette clé est vide),
         * car la sauvegarde automatique va écrire une progression neuve par-dessus.
         */
        readSkillsSave(profileId) {
            const raw = readRawSkills(profileId);
            if (!raw) return null;
            try {
                return JSON.parse(raw);
            } catch (e) {
                keepCorruptCopy(profileId, raw, e);
                return null;
            }
        },

        writeSkillsSave(profileId, data) {
            return store.set(skillsKey(profileId), JSON.stringify(data));
        },

        /** Supprime la progression du profil ; la clé legacy est aussi supprimée pour le profil 1. */
        removeSkillsSave(profileId) {
            store.remove(skillsKey(profileId));
            if (profileId === 1) store.remove(LEGACY_SKILLS_KEY);
        },
    };
};

const profileMethods = (store) => ({
    // --- profil courant ---

    /** Profil en cours : 1, 2 ou 3 ; absent ou invalide (D-08) : profil 1, avec avertissement si invalide. */
    readCurrentProfile() {
        const raw = store.get(CURRENT_PROFILE_KEY);
        if (!raw) return 1;
        if (PROFILE_IDS.includes(raw)) return Number(raw);
        logger.warn(`[saveRepository] « ${CURRENT_PROFILE_KEY} » invalide (« ${raw} ») : profil 1 utilisé`);
        return 1;
    },

    writeCurrentProfile(profileId) {
        return store.set(CURRENT_PROFILE_KEY, profileId);
    },

    // --- noms et statut parental ---

    /** Noms des profils ; absents ou illisibles (D-08) : noms par défaut. */
    readProfileNames() {
        return readJsonObject(store, PROFILE_NAMES_KEY, DEFAULT_PROFILE_NAMES);
    },

    writeProfileNames(names) {
        return store.set(PROFILE_NAMES_KEY, JSON.stringify(names));
    },

    /** Statut parent de chaque profil ; absent ou illisible (D-08) : aucun parent vérifié. */
    readParentStatus() {
        return readJsonObject(store, PARENT_STATUS_KEY, DEFAULT_PARENT_STATUS);
    },

    writeParentStatus(status) {
        return store.set(PARENT_STATUS_KEY, JSON.stringify(status));
    },
});

const settingsMethods = (store) => ({
    // --- cosmétiques (par profil, chaînes brutes) ---

    readBorderEffect(profileId) {
        return store.get(borderEffectKey(profileId));
    },

    writeBorderEffect(profileId, value) {
        return store.set(borderEffectKey(profileId), value);
    },

    readBorderColor(profileId) {
        return store.get(borderColorKey(profileId));
    },

    writeBorderColor(profileId, value) {
        return store.set(borderColorKey(profileId), value);
    },

    /** Efface la bordure et la couleur du profil (remise à zéro du profil, D-80). */
    removeBorderSettings(profileId) {
        store.remove(borderEffectKey(profileId));
        store.remove(borderColorKey(profileId));
    },

    // --- volumes (D-82, communs aux 3 profils) ---

    /** Volume enregistré (`'bgm'` ou `'sfx'`), entre 0 et 1 ; absent ou illisible : null. */
    readVolume(kind) {
        const value = Number.parseFloat(store.get(volumeKey(kind)));
        return Number.isFinite(value) && value >= 0 && value <= 1 ? value : null;
    },

    writeVolume(kind, value) {
        return store.set(volumeKey(kind), value);
    },

    // --- événement Phantom ---

    readPhantomCooldown() {
        return store.get(PHANTOM_COOLDOWN_KEY);
    },

    writePhantomCooldown(timestamp) {
        return store.set(PHANTOM_COOLDOWN_KEY, timestamp);
    },

    // --- langue (D-23, commune aux 3 profils) ---

    /** Code de la langue choisie (`'en'`, `'fr'`…), tel qu'écrit ; absent : null. Validée par `src/i18n`. */
    readLanguage() {
        return store.get(LANGUAGE_KEY);
    },

    writeLanguage(code) {
        return store.set(LANGUAGE_KEY, code);
    },

    // --- rapport de bug (D-22) ---

    /** Toutes les clés de sauvegarde présentes, telles qu'écrites (texte brut), pour un rapport de bug. */
    exportAll() {
        const keys = [
            LEGACY_SKILLS_KEY,
            CURRENT_PROFILE_KEY,
            PROFILE_NAMES_KEY,
            PARENT_STATUS_KEY,
            PHANTOM_COOLDOWN_KEY,
            LANGUAGE_KEY,
            volumeKey('bgm'),
            volumeKey('sfx'),
        ];
        for (const id of PROFILE_IDS) {
            keys.push(skillsKey(id), corruptSkillsKey(id), borderEffectKey(id), borderColorKey(id));
        }
        return Object.fromEntries(
            keys.map((key) => [key, store.get(key)]).filter(([, value]) => value !== null && value !== undefined),
        );
    },
});

export const createSaveRepository = (store) => ({
    ...migrationMethods(store),
    ...skillsMethods(store),
    ...profileMethods(store),
    ...settingsMethods(store),
});

/** Dépôt par défaut, adossé au localStorage du navigateur. */
export const defaultSaves = createSaveRepository(createLocalStorageAdapter());

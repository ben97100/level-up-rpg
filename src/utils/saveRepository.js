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

export const LEGACY_SKILLS_KEY = 'heroSkills_v23';
export const CURRENT_PROFILE_KEY = 'currentProfile_v1';
export const PROFILE_NAMES_KEY = 'heroProfileNames_v1';
export const PARENT_STATUS_KEY = 'heroParentStatus_v1';
export const PHANTOM_COOLDOWN_KEY = 'phantomEvent_lastSpawn_v1';

export const skillsKey = (profileId) => `heroSkills_v23_p${profileId}`;
export const borderEffectKey = (profileId) => `borderEffect_p${profileId}`;
export const borderColorKey = (profileId) => `borderColor_p${profileId}`;

export const DEFAULT_PROFILE_NAMES = { 1: 'Player 1', 2: 'Player 2', 3: 'Player 3' };
export const DEFAULT_PARENT_STATUS = { 1: false, 2: false, 3: false };

/**
 * @param {{get: Function, set: Function, remove: Function}} store - implémentation de storage.js
 */
export const createSaveRepository = (store) => {
    // Lit la sauvegarde brute d'un profil, avec repli sur la clé legacy pour le profil 1.
    const readRawSkills = (profileId) => {
        let saved = store.get(skillsKey(profileId));
        if (!saved && profileId === 1) saved = store.get(LEGACY_SKILLS_KEY);
        return saved;
    };

    const isReadableJson = (raw) => {
        try {
            JSON.parse(raw);
            return true;
        } catch {
            return false;
        }
    };

    return {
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

        // --- progression d'un profil : { skills, theme, stats } ---

        /** Renvoie l'objet sauvegardé, ou null si absent ou illisible. */
        readSkillsSave(profileId) {
            const raw = readRawSkills(profileId);
            if (!raw) return null;
            try {
                return JSON.parse(raw);
            } catch (e) {
                console.warn('Failed to parse saved data:', e);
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

        // --- profil courant ---

        readCurrentProfile() {
            const raw = store.get(CURRENT_PROFILE_KEY);
            return raw ? parseInt(raw) : 1;
        },

        writeCurrentProfile(profileId) {
            return store.set(CURRENT_PROFILE_KEY, profileId);
        },

        // --- noms et statut parental ---

        /** Lève une erreur si le JSON est invalide (comportement actuel, voir D-08). */
        readProfileNames() {
            const raw = store.get(PROFILE_NAMES_KEY);
            return raw ? JSON.parse(raw) : { ...DEFAULT_PROFILE_NAMES };
        },

        writeProfileNames(names) {
            return store.set(PROFILE_NAMES_KEY, JSON.stringify(names));
        },

        /** Lève une erreur si le JSON est invalide (comportement actuel, voir D-08). */
        readParentStatus() {
            const raw = store.get(PARENT_STATUS_KEY);
            return raw ? JSON.parse(raw) : { ...DEFAULT_PARENT_STATUS };
        },

        writeParentStatus(status) {
            return store.set(PARENT_STATUS_KEY, JSON.stringify(status));
        },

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

        // --- événement Phantom ---

        readPhantomCooldown() {
            return store.get(PHANTOM_COOLDOWN_KEY);
        },

        writePhantomCooldown(timestamp) {
            return store.set(PHANTOM_COOLDOWN_KEY, timestamp);
        },
    };
};

/** Dépôt par défaut, adossé au localStorage du navigateur. */
export const defaultSaves = createSaveRepository(createLocalStorageAdapter());

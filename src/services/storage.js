/**
 * Couche de stockage injectable (D-07).
 *
 * Interface commune, chaque implémentation expose :
 *   get(key)        -> string | null
 *   set(key, value) -> boolean   (false si l'écriture a échoué)
 *   remove(key)     -> void
 *
 * Les erreurs du navigateur (accès bloqué, navigation privée, quota dépassé) ne remontent
 * jamais : get renvoie null, set renvoie false. L'appelant décide quoi faire.
 */

/**
 * Implémentation adossée à localStorage.
 * @param {Storage} [storage] - injectable pour les tests ; par défaut le localStorage global.
 */
export const createLocalStorageAdapter = (storage = globalThis.localStorage) => ({
    get(key) {
        try {
            return storage.getItem(key);
        } catch {
            return null;
        }
    },
    set(key, value) {
        try {
            storage.setItem(key, String(value));
            return true;
        } catch {
            return false;
        }
    },
    remove(key) {
        try {
            storage.removeItem(key);
        } catch {
            // Rien à faire : la clé reste en place, l'appelant n'a pas de moyen de récupérer.
        }
    },
});

/**
 * Implémentation en mémoire, pour les tests. Même interface, aucun effet de bord.
 * @param {Record<string, string>} [initial] - valeurs de départ.
 */
export const createMemoryStorage = (initial = {}) => {
    const data = new Map(Object.entries(initial).map(([k, v]) => [k, String(v)]));
    return {
        get(key) {
            return data.has(key) ? data.get(key) : null;
        },
        set(key, value) {
            data.set(key, String(value));
            return true;
        },
        remove(key) {
            data.delete(key);
        },
    };
};

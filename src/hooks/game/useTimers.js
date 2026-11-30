/**
 * Minuteries d'un mini-jeu (D-66) : `schedule` remplace `setTimeout` et garde chaque minuterie,
 * `clearAll` les annule toutes. Elles sont aussi annulées quand le jeu disparaît (sortie du combat),
 * pour qu'aucune note, victoire ou erreur n'arrive après.
 */
import { useRef, useEffect, useCallback } from 'react';

/** @returns {{ schedule: (callback: () => void, ms: number) => void, clearAll: () => void }} */
export const useTimers = () => {
    const timers = useRef(new Set());

    const clearAll = useCallback(() => {
        timers.current.forEach(clearTimeout);
        timers.current.clear();
    }, []);

    const schedule = useCallback((callback, ms) => {
        const id = setTimeout(() => {
            timers.current.delete(id);
            callback();
        }, ms);
        timers.current.add(id);
    }, []);

    useEffect(() => clearAll, [clearAll]);

    return { schedule, clearAll };
};

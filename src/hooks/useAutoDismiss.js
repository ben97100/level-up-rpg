/**
 * Efface une valeur affichée (coffre, toast) après un délai (D-05 étape 10).
 * Comme l'ancien code, la minuterie n'est pas annulée : une 2e valeur arrivée pendant
 * le délai est effacée à l'heure prévue pour la 1re.
 */
import { useEffect } from 'react';

export const useAutoDismiss = (value, setValue, delay) => {
    useEffect(() => {
        if (value) setTimeout(() => setValue(null), delay);
    }, [value, setValue, delay]);
};

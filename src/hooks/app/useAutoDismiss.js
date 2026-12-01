/**
 * Efface une valeur affichée (coffre, toast) après un délai (D-05 étape 10).
 * D-83 : chaque nouvelle valeur repart pour le délai entier (avant, la minuterie n'était pas annulée : une 2e valeur
 * arrivée pendant le délai était effacée à l'heure prévue pour la 1re).
 */
import { useEffect } from 'react';

export const useAutoDismiss = (value, setValue, delay) => {
    useEffect(() => {
        if (!value) return undefined;
        const timer = setTimeout(() => setValue(null), delay);
        return () => clearTimeout(timer);
    }, [value, setValue, delay]);
};

/**
 * Effets lancés une seule fois depuis une fonction de mise à jour d'état (D-88).
 * React peut appeler `setX((prev) => …)` plusieurs fois pour une même mise à jour : toujours deux fois sous
 * React.StrictMode (`npm run dev`), et parfois en production quand un rendu est repris. Le calcul de l'état est
 * refait sans risque ; un son, une minuterie ou une autre mise à jour lancés depuis là ne doivent l'être qu'une fois.
 *
 * Usage : créer `once` avant d'appeler le setter (une par mise à jour), puis `once(() => effet)` dans la fonction.
 * @returns {(effect: () => void) => void}
 */
export const createOnce = () => {
    let done = false;
    return (effect) => {
        if (done) return;
        done = true;
        effect();
    };
};

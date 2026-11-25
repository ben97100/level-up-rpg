/**
 * Affiche le composant du mini-jeu de la carte (D-06 étape 6), pris dans le registre (registry.js)
 * ou dans `gameComponents` s'il est fourni (ex. un nouveau jeu dans un test). Jeu sans composant : rien.
 */
import { GAME_COMPONENTS } from './registry';

const GameSlot = ({ gameComponents = GAME_COMPONENTS, ...props }) => {
    const Game = gameComponents[props.config.id];
    return Game ? <Game {...props} /> : null;
};

export default GameSlot;

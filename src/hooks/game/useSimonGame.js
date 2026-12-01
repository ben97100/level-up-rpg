/**
 * Hook du mini-jeu Simon / Patterns (D-06 étape 2), extrait de SkillCard.jsx :
 * séquence montrée, tour du joueur, manches, erreur, Retry, entrée et sortie du combat.
 * Règles : src/domain/simon.js. Note, sons, victoire et hasard sont passés en paramètres.
 * D-71 : chaque séquence prend le tempo de sa manche (avant : celui de la manche précédente, défaut figé par D-06).
 * D-63 : une erreur dès la manche 0 termine aussi la partie (`isGameOver`, donc « Game Over » et « Retry »).
 * D-64 : une manche réussie appelle onWin() sans dégâts (le combat calcule les siens).
 * D-66 : minuteries annulées à la sortie du combat (plus de note ni de victoire après).
 * D-87 : la partie repart après un démontage (React.StrictMode en développement).
 */
import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { simonSettings, axolotlColors, randomColor, nextSequence, getTempoDelays } from '../../domain/simon';
import { useTimers } from './useTimers';

const START_DELAY = 500; // ms avant le 1er axolotl de la séquence
const WIN_DELAY = 300; // ms entre la manche réussie et le coup porté
const NEXT_SEQUENCE_DELAY = 800; // ms avant de montrer la séquence suivante

// Bon dernier axolotl : manche réussie, coup porté, séquence suivante.
const completeRound = (game) => {
    game.onMatch();
    const newRounds = game.completedRounds + 1;
    game.setCompletedRounds(newRounds);
    game.schedule(() => game.onWin(), WIN_DELAY);
    const newSequence = nextSequence(game.sequence, game.colors, game.resetSequence, game.random);
    game.setSequence(newSequence);
    game.setPlayerIndex(0);
    game.schedule(() => game.playSequence(newSequence, newRounds), NEXT_SEQUENCE_DELAY);
};

// Clic sur un axolotl (hors séquence montrée, partie en cours).
const handleClick = (game, color) => {
    game.playNote(color);
    if (color !== game.sequence[game.playerIndex]) {
        game.onMismatch(); // mauvais axolotl : partie finie (les dégâts déjà donnés restent)
        game.setIsActive(false);
        game.setIsGameOver(true);
    } else if (game.playerIndex === game.sequence.length - 1) {
        completeRound(game);
    } else {
        game.setPlayerIndex(game.playerIndex + 1);
    }
};

// Hors combat : tout remis à zéro, minuteries annulées.
const resetGame = (state, clearAll) => {
    clearAll();
    state.setSequence([]);
    state.setPlayerIndex(0);
    state.setIsShowingSequence(false);
    state.setCompletedRounds(0);
    state.setLitAxolotl(null);
    state.setIsActive(false);
    state.setIsGameOver(false);
};

// État de la partie (valeurs et setters).
const useSimonState = () => {
    const [sequence, setSequence] = useState([]);
    const [playerIndex, setPlayerIndex] = useState(0);
    const [isShowingSequence, setIsShowingSequence] = useState(false);
    const [completedRounds, setCompletedRounds] = useState(0);
    const [litAxolotl, setLitAxolotl] = useState(null);
    const [isActive, setIsActive] = useState(false);
    const [isGameOver, setIsGameOver] = useState(false);
    return {
        ...{ sequence, playerIndex, isShowingSequence, completedRounds, litAxolotl, isActive, isGameOver },
        ...{ setSequence, setPlayerIndex, setIsShowingSequence, setCompletedRounds, setLitAxolotl, setIsActive },
        setIsGameOver,
    };
};

/**
 * @param {{ enabled: boolean, isBattling: boolean, difficulty: number, playNote: (color) => void,
 *   onWin: () => void, onMatch: () => void, onMismatch: () => void, random?: () => number }} options
 */
export const useSimonGame = ({ enabled, isBattling, difficulty, playNote, onWin, onMatch, onMismatch, random }) => {
    const state = useSimonState();
    const { setIsShowingSequence, setPlayerIndex, setLitAxolotl } = state;
    const { schedule, clearAll } = useTimers();
    const sessionStartedRef = useRef(false); // partie déjà lancée pour ce combat

    const { axolotlCount, resetSequence } = simonSettings(difficulty);
    // Mémorisé : sinon startGame changerait à chaque affichage (boucle d'effets)
    const colors = useMemo(() => axolotlColors(axolotlCount), [axolotlCount]);

    // Montre la séquence au tempo de sa manche (`rounds` : manches déjà réussies, D-71).
    const playSequence = useCallback(
        (seq, rounds) => {
            setIsShowingSequence(true);
            setPlayerIndex(0);
            let i = 0;
            const { onDelay, offDelay } = getTempoDelays(rounds, difficulty);
            const playNext = () => {
                if (i >= seq.length) return setIsShowingSequence(false);
                setLitAxolotl(seq[i]);
                playNote(seq[i]);
                schedule(() => {
                    setLitAxolotl(null);
                    i++;
                    schedule(playNext, offDelay);
                }, onDelay);
            };
            schedule(playNext, START_DELAY);
        },
        [difficulty, playNote, schedule, setIsShowingSequence, setPlayerIndex, setLitAxolotl],
    );

    const startGame = useCallback(() => {
        const newSequence = [randomColor(colors, random)];
        state.setSequence(newSequence);
        state.setPlayerIndex(0);
        state.setCompletedRounds(0);
        state.setIsActive(true);
        state.setIsGameOver(false);
        playSequence(newSequence, 0);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [colors, playSequence]); // comme l'ancien code : ni le hasard ni les setters (sinon boucle d'effets)

    const clickAxolotl = (color) => {
        if (state.isShowingSequence || !state.isActive) return;
        const game = { ...state, colors, resetSequence, random, playNote, onMatch, onMismatch, onWin, playSequence };
        handleClick({ ...game, schedule }, color);
    };

    useEffect(() => {
        if (!enabled) return;
        if (isBattling && !sessionStartedRef.current) {
            sessionStartedRef.current = true; // nouvelle partie seulement en entrant en combat
            startGame();
        } else if (!isBattling) {
            sessionStartedRef.current = false;
            resetGame(state, clearAll);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isBattling, enabled, startGame]); // comme l'ancien code ; les setters ne changent jamais

    // D-87 : au démontage, useTimers annule la séquence ; la partie devra repartir au prochain montage.
    // Sinon, sous React.StrictMode (npm run dev : montage, démontage d'essai, remontage), la 1re séquence
    // était annulée et jamais relancée : Simon restait bloqué.
    useEffect(
        () => () => {
            sessionStartedRef.current = false;
        },
        [],
    );

    const { completedRounds, isShowingSequence, isActive, isGameOver, litAxolotl } = state;
    return { colors, completedRounds, isShowingSequence, isActive, isGameOver, litAxolotl, clickAxolotl, startGame };
};

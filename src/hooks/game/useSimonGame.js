/**
 * Hook du mini-jeu Simon / Patterns (D-06 étape 2), extrait de SkillCard.jsx :
 * séquence montrée, tour du joueur, manches, erreur, Retry, entrée et sortie du combat.
 * Règles : src/domain/simon.js. Note, sons, victoire et hasard sont passés en paramètres.
 * Comportement identique à l'ancien code, y compris deux défauts connus (voir D-06) :
 * la séquence suivante garde le tempo de la manche précédente ; une erreur à la manche 0 n'affiche pas Game Over.
 */
import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
    simonSettings,
    axolotlColors,
    randomColor,
    nextSequence,
    roundDamage,
    getTempoDelays,
} from '../../domain/simon';

const START_DELAY = 500; // ms avant le 1er axolotl de la séquence
const WIN_DELAY = 300; // ms entre la manche réussie et les dégâts
const NEXT_SEQUENCE_DELAY = 800; // ms avant de montrer la séquence suivante

// Bon dernier axolotl : manche réussie, dégâts, séquence suivante.
const completeRound = (game) => {
    game.onMatch();
    const newRounds = game.completedRounds + 1;
    game.setCompletedRounds(newRounds);
    const damage = roundDamage(newRounds);
    setTimeout(() => game.onWin(damage), WIN_DELAY);
    const newSequence = nextSequence(game.sequence, game.colors, game.resetSequence, game.random);
    game.setSequence(newSequence);
    game.setPlayerIndex(0);
    setTimeout(() => game.playSequence(newSequence), NEXT_SEQUENCE_DELAY);
};

// Clic sur un axolotl (hors séquence montrée, partie en cours).
const handleClick = (game, color) => {
    game.playNote(color);
    if (color !== game.sequence[game.playerIndex]) {
        game.onMismatch(); // mauvais axolotl : partie finie (les dégâts déjà donnés restent)
        game.setIsActive(false);
    } else if (game.playerIndex === game.sequence.length - 1) {
        completeRound(game);
    } else {
        game.setPlayerIndex(game.playerIndex + 1);
    }
};

// Hors combat : tout remis à zéro.
const resetGame = (state) => {
    state.setSequence([]);
    state.setPlayerIndex(0);
    state.setIsShowingSequence(false);
    state.setCompletedRounds(0);
    state.setLitAxolotl(null);
    state.setIsActive(false);
};

// État de la partie (valeurs et setters).
const useSimonState = () => {
    const [sequence, setSequence] = useState([]);
    const [playerIndex, setPlayerIndex] = useState(0);
    const [isShowingSequence, setIsShowingSequence] = useState(false);
    const [completedRounds, setCompletedRounds] = useState(0);
    const [litAxolotl, setLitAxolotl] = useState(null);
    const [isActive, setIsActive] = useState(false);
    return {
        ...{ sequence, playerIndex, isShowingSequence, completedRounds, litAxolotl, isActive },
        ...{ setSequence, setPlayerIndex, setIsShowingSequence, setCompletedRounds, setLitAxolotl, setIsActive },
    };
};

/**
 * @param {{ enabled: boolean, isBattling: boolean, difficulty: number, playNote: (color) => void,
 *   onWin: (damage: number) => void, onMatch: () => void, onMismatch: () => void, random?: () => number }} options
 */
export const useSimonGame = ({ enabled, isBattling, difficulty, playNote, onWin, onMatch, onMismatch, random }) => {
    const state = useSimonState();
    const { setIsShowingSequence, setPlayerIndex, setLitAxolotl } = state;
    const sessionStartedRef = useRef(false); // partie déjà lancée pour ce combat

    const { axolotlCount, resetSequence } = simonSettings(difficulty);
    // Mémorisé : sinon startGame changerait à chaque affichage (boucle d'effets)
    const colors = useMemo(() => axolotlColors(axolotlCount), [axolotlCount]);

    // Montre la séquence (tempo calculé avec les manches connues quand la fonction a été créée).
    const playSequence = useCallback(
        (seq) => {
            setIsShowingSequence(true);
            setPlayerIndex(0);
            let i = 0;
            const { onDelay, offDelay } = getTempoDelays(state.completedRounds, difficulty);
            const playNext = () => {
                if (i >= seq.length) return setIsShowingSequence(false);
                setLitAxolotl(seq[i]);
                playNote(seq[i]);
                setTimeout(() => {
                    setLitAxolotl(null);
                    i++;
                    setTimeout(playNext, offDelay);
                }, onDelay);
            };
            setTimeout(playNext, START_DELAY);
        },
        [state.completedRounds, difficulty, playNote, setIsShowingSequence, setPlayerIndex, setLitAxolotl],
    );

    const startGame = useCallback(() => {
        const newSequence = [randomColor(colors, random)];
        state.setSequence(newSequence);
        state.setPlayerIndex(0);
        state.setCompletedRounds(0);
        state.setIsActive(true);
        playSequence(newSequence);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [colors, playSequence]); // comme l'ancien code : ni le hasard ni les setters (sinon boucle d'effets)

    const clickAxolotl = (color) => {
        if (state.isShowingSequence || !state.isActive) return;
        handleClick(
            { ...state, colors, resetSequence, random, playNote, onMatch, onMismatch, onWin, playSequence },
            color,
        );
    };

    useEffect(() => {
        if (!enabled) return;
        if (isBattling && !sessionStartedRef.current) {
            sessionStartedRef.current = true; // nouvelle partie seulement en entrant en combat
            startGame();
        } else if (!isBattling) {
            sessionStartedRef.current = false;
            resetGame(state);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isBattling, enabled, startGame]); // comme l'ancien code ; les setters ne changent jamais

    const { completedRounds, isShowingSequence, isActive, litAxolotl } = state;
    return { colors, completedRounds, isShowingSequence, isActive, litAxolotl, clickAxolotl, startGame };
};

/**
 * Hook du mini-jeu Memory (D-06 étape 1), extrait de SkillCard.jsx :
 * jeu de cartes, cartes retournées, paires trouvées, vérification (300 ms), secousse (500 ms), victoire (500 ms).
 * Règles : src/domain/memory.js. Sons, victoire et hasard sont passés en paramètres.
 * Comportement identique à l'ancien code, y compris le défaut connu : la victoire lit `pairs`
 * au moment du clic (changer la difficulté en pleine partie empêche de gagner).
 */
import { useState, useEffect, useRef } from 'react';
import { createMemoryDeck, isMatch } from '../../domain/memory';

const CHECK_DELAY = 300; // ms avant de vérifier la paire
const MISMATCH_DELAY = 500; // ms de secousse avant de retourner les cartes
const WIN_DELAY = 500; // ms entre la dernière paire et la victoire

// Vérifie les deux cartes retournées (appelée 300 ms après le 2e clic).
const checkPair = (game, flipped) => {
    if (isMatch(game.cards, flipped)) {
        game.onMatch();
        const newMatched = [...game.matchedPairs, game.cards[flipped[0]].color];
        game.setMatchedPairs(newMatched);
        game.setFlippedIndices([]);
        game.setIsProcessingMatch(false);
        if (newMatched.length === game.pairs) setTimeout(game.onWin, WIN_DELAY);
    } else {
        game.onMismatch();
        game.setMismatchShake(true);
        setTimeout(() => {
            game.setMismatchShake(false);
            game.setFlippedIndices([]);
            game.setIsProcessingMatch(false);
        }, MISMATCH_DELAY);
    }
};

/**
 * @param {{ enabled: boolean, isBattling: boolean, pairs: number, onWin: () => void, onFlip: () => void,
 *   onMatch: () => void, onMismatch: () => void, random?: () => number }} options
 *   enabled : la carte est celle de Memory.
 */
export const useMemoryGame = ({ enabled, isBattling, pairs, onWin, onFlip, onMatch, onMismatch, random }) => {
    const [cards, setCards] = useState([]);
    const [flippedIndices, setFlippedIndices] = useState([]);
    const [matchedPairs, setMatchedPairs] = useState([]);
    const [isProcessingMatch, setIsProcessingMatch] = useState(false);
    const [mismatchShake, setMismatchShake] = useState(false);
    const sessionStartedRef = useRef(false); // partie déjà créée pour ce combat

    useEffect(() => {
        if (!enabled) return;
        if (isBattling && !sessionStartedRef.current) {
            // Nouveau jeu de cartes seulement en entrant en combat
            sessionStartedRef.current = true;
            setCards(createMemoryDeck(pairs, random));
        } else if (!isBattling) {
            sessionStartedRef.current = false;
            setCards([]);
        } else {
            return;
        }
        setFlippedIndices([]);
        setMatchedPairs([]);
        setIsProcessingMatch(false);
        setMismatchShake(false);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isBattling, enabled, pairs]); // comme l'ancien code : le hasard n'est pas une dépendance

    // Ce dont checkPair a besoin (valeurs du moment du clic, comme l'ancien code)
    const game = {
        cards,
        matchedPairs,
        pairs,
        onWin,
        onMatch,
        onMismatch,
        setMatchedPairs,
        setFlippedIndices,
        setIsProcessingMatch,
        setMismatchShake,
    };

    const flipCard = (index) => {
        if (isProcessingMatch || flippedIndices.includes(index) || matchedPairs.includes(cards[index].color)) return;
        const newFlipped = [...flippedIndices, index];
        setFlippedIndices(newFlipped);
        onFlip();
        if (newFlipped.length === 2) {
            setIsProcessingMatch(true);
            setTimeout(() => checkPair(game, newFlipped), CHECK_DELAY);
        }
    };

    return { cards, flippedIndices, matchedPairs, mismatchShake, flipCard };
};

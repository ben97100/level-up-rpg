/**
 * Hook du mini-jeu Trivia (D-43) : une question à 4 réponses ; bonne réponse en vert puis coup porté, mauvaise
 * réponse grisée (un cœur perdu) avec un bref blocage. La question est choisie par le composant parent (réserve
 * `triviaPool`) : ce hook ne gère que le tour en cours, qui est recréé à chaque question (clé du composant).
 * Sons et victoire sont passés en paramètres (comme Memory et Motifs).
 */
import { useState, useRef, useEffect } from 'react';
import { isCorrect } from '../../domain/trivia';

export const WIN_DELAY = 500; // ms pendant lesquelles la bonne réponse reste visible avant le coup
export const WRONG_DELAY = 600; // ms de blocage après une mauvaise réponse

/**
 * @param {{ question: { correct: string, answers: string[] }, onWin: () => void, onWrong: () => void,
 *   onMatch: () => void, onMismatch: () => void }} options
 * @returns {{ correctChoice: string|null, wrongChoices: string[], locked: boolean, choose: (answer: string) => void }}
 */
export const useTriviaGame = ({ question, onWin, onWrong, onMatch, onMismatch }) => {
    const [correctChoice, setCorrectChoice] = useState(null);
    const [wrongChoices, setWrongChoices] = useState([]);
    const [locked, setLocked] = useState(false);
    const timer = useRef(null);

    // Le joueur quitte le combat (ou meurt) : plus rien ne doit se déclencher.
    useEffect(() => () => clearTimeout(timer.current), []);

    const choose = (answer) => {
        if (locked) return;
        setLocked(true);
        if (isCorrect(question, answer)) {
            setCorrectChoice(answer);
            onMatch();
            timer.current = setTimeout(onWin, WIN_DELAY);
        } else {
            setWrongChoices((list) => [...list, answer]);
            onMismatch();
            onWrong();
            timer.current = setTimeout(() => setLocked(false), WRONG_DELAY);
        }
    };

    return { correctChoice, wrongChoices, locked, choose };
};

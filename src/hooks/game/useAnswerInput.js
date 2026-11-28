/**
 * Champ de réponse tapé au clavier (D-06 étape 3), extrait de SkillCard.jsx : Maths et Écriture.
 * Saisie, erreur (champ bloqué 500 ms puis vidé, focus rendu 10 ms plus tard), champ vidé à chaque question.
 * Ce qu'on fait d'une bonne ou d'une mauvaise réponse est passé en paramètre.
 */
import { useState, useRef } from 'react';
import { checkAnswer } from '../../domain/answers';
import { useResetOnChange } from './useCardFeedback';

const WRONG_DURATION = 500; // ms de blocage après une erreur
const REFOCUS_DELAY = 10; // ms avant de rendre le focus au champ

/**
 * @param {{ challenge: object, onCorrect: (value: string) => void, onWrong: () => void }} options
 */
export const useAnswerInput = ({ challenge, onCorrect, onWrong }) => {
    const [value, setValue] = useState('');
    const [isWrong, setIsWrong] = useState(false);
    const inputRef = useRef(null);
    useResetOnChange(challenge, () => setValue('')); // nouvelle question : champ vidé

    // Saisie déjà nettoyée, comparée à la réponse attendue.
    const submit = (typed, expected) => {
        setValue(typed);
        const verdict = checkAnswer(typed, expected);
        if (verdict === 'correct') {
            onCorrect(typed);
            setValue('');
        } else if (verdict === 'wrong') {
            setIsWrong(true);
            onWrong();
            setTimeout(() => {
                setIsWrong(false);
                setValue('');
                setTimeout(() => inputRef.current?.focus(), REFOCUS_DELAY);
            }, WRONG_DURATION);
        }
    };

    return { value, isWrong, inputRef, submit };
};

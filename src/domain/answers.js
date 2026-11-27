/**
 * Règles des réponses tapées au clavier (D-06 étape 3), extraites de SkillCard.jsx : Maths et Écriture.
 * Fonctions pures : pas de React.
 */
import { sameWithoutAccents, withoutAccents } from '../utils/text';

/** Taille max d'une réponse d'Écriture affichée en grandes cases (au-delà : petites cases). */
export const LARGE_SLOTS_MAX = 6;

/** Maths : on ne garde que les chiffres et le signe « - ». */
export const cleanMathInput = (text) => text.replace(/[^0-9-]/g, '');

/** Écriture : en majuscules, sans espaces. */
export const cleanWritingInput = (text) => text.toUpperCase().replace(/\s/g, '');

/** Réponse sans ses espaces (« ICE CREAM » → « ICECREAM »). */
export const withoutSpaces = (answer) => answer.replace(/\s/g, '');

/**
 * Verdict sur la saisie : 'correct' (égale à la réponse), 'wrong' (même longueur, mais différente)
 * ou 'incomplete' (le joueur n'a pas fini de taper).
 * D-23 : accents ignorés (« GATEAU » pour « GÂTEAU ») ; sans effet sur les mots anglais (sans accents).
 */
export const checkAnswer = (value, expected) => {
    if (sameWithoutAccents(value, expected)) return 'correct';
    return withoutAccents(value).length === withoutAccents(expected).length ? 'wrong' : 'incomplete';
};

/**
 * Cases de l'Écriture : une par caractère de la réponse. Un espace donne une case vide ;
 * chaque lettre reçoit sa position dans la saisie (qui n'a pas d'espaces).
 * @returns {{ key: number, isSpace: boolean, inputIndex?: number }[]}
 */
export const writingSlots = (answer) => {
    let inputIndex = 0;
    return answer
        .split('')
        .map((char, key) =>
            char === ' ' ? { key, isSpace: true } : { key, isSpace: false, inputIndex: inputIndex++ },
        );
};

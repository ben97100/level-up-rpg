/**
 * Règles du micro (D-09, D-05 étape 9), extraites de App.jsx :
 * nettoyage du texte entendu et verdict sur la réponse dite.
 * Fonctions pures : pas de React, pas de micro.
 */
import { HOMOPHONES } from '../constants/gameData';
import { sameWithoutAccents } from '../lib/text';

/** Longueur minimale d'un mot entendu pour compter comme une mauvaise réponse. */
export const MIN_SPOKEN_TEXT_LENGTH = 2;

/**
 * Texte entendu en majuscules, sans ponctuation.
 * D-67 : sans espaces autour ni en double (Chrome, en écoute continue, met une espace devant les mots suivants).
 */
export const normalizeTranscript = (text) =>
    text
        .toUpperCase()
        .replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, '')
        .replace(/\s+/g, ' ')
        .trim();

/**
 * Le mot dit est-il la réponse attendue, ou un de ses homophones (« SON » pour « SUN ») ?
 * D-23 : accents ignorés (« ELEPHANT » pour « ÉLÉPHANT ») ; `homophones` de la langue du joueur, anglais par défaut.
 */
export const isCorrectWord = (text, answer, homophones = HOMOPHONES) =>
    sameWithoutAccents(text, answer) || Boolean(homophones[answer]?.some((word) => sameWithoutAccents(word, text)));

/**
 * Mot dit faux (D-06) : une réponse est attendue, le mot n'est ni elle ni un homophone, et il a 2 lettres ou plus.
 */
export const isWrongWord = (text, answer, homophones = HOMOPHONES) =>
    Boolean(answer) && !isCorrectWord(text, answer, homophones) && text.length >= MIN_SPOKEN_TEXT_LENGTH;

/**
 * Verdict sur un mot dit pendant une question de lecture :
 * 'correct' (le mot ou un homophone), 'wrong' (2 lettres ou plus) ou 'ignore' (trop court, ou pas de lecture).
 */
export const judgeSpokenAnswer = (text, challenge, homophones = HOMOPHONES) => {
    if (!challenge || challenge.type !== 'reading') return 'ignore';
    if (isCorrectWord(text, challenge.answer, homophones)) return 'correct';
    if (text && text.length >= MIN_SPOKEN_TEXT_LENGTH) return 'wrong';
    return 'ignore';
};

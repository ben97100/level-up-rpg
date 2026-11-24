/**
 * Règles du micro (D-09, D-05 étape 9), extraites de App.jsx :
 * nettoyage du texte entendu et verdict sur la réponse dite.
 * Fonctions pures : pas de React, pas de micro.
 */
import { HOMOPHONES } from '../constants/gameData';

/** Longueur minimale d'un mot entendu pour compter comme une mauvaise réponse. */
export const MIN_SPOKEN_TEXT_LENGTH = 2;

/** Texte entendu en majuscules, sans ponctuation. */
export const normalizeTranscript = (text) => text.toUpperCase().replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, '');

/**
 * Verdict sur un mot dit pendant une question de lecture :
 * 'correct' (le mot ou un homophone), 'wrong' (2 lettres ou plus) ou 'ignore' (trop court, ou pas de lecture).
 */
export const judgeSpokenAnswer = (text, challenge) => {
    if (!challenge || challenge.type !== 'reading') return 'ignore';
    if (text === challenge.answer || HOMOPHONES[challenge.answer]?.includes(text)) return 'correct';
    if (text && text.length >= MIN_SPOKEN_TEXT_LENGTH) return 'wrong';
    return 'ignore';
};

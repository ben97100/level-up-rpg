/**
 * Outils de texte (D-23, PR 4).
 */

/** Texte sans ses accents (« ÉLÉPHANT » → « ELEPHANT ») : une réponse est acceptée qu'on tape ou dise les accents ou non. */
export const withoutAccents = (text) =>
    String(text ?? '')
        .normalize('NFD')
        .replace(/\p{M}/gu, '');

/** Deux textes égaux, accents mis à part. */
export const sameWithoutAccents = (a, b) => withoutAccents(a) === withoutAccents(b);

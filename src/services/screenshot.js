/**
 * Capture d'écran du jeu pour un rapport de bug (D-22, ADR 0012), avec html-to-image (page dessinée en image).
 * D-95 : en JPEG (qualité 0,8) et non plus en PNG : la capture PNG du jeu (fond photo, dégradés) occupait 2,2 Mo sur
 * les 2,2 Mo d'un rapport réel (1900x1058), fichier à joindre à la main à l'e-mail quand l'envoi automatique échoue.
 * Les éléments marqués `data-bug-report` (la fenêtre de rapport) sont exclus : on capture le jeu, pas la fenêtre.
 * Le moteur de rendu est injectable (tests) ; en cas d'échec, pas de capture (null) plutôt qu'une erreur.
 */
import { toJpeg } from 'html-to-image';
import { logger } from './logger';

export const JPEG_QUALITY = 0.8; // texte et cartes lisibles ; plus bas, les lettres pixelisées bavent
const BACKGROUND = '#000000'; // le JPEG n'a pas de transparence : zones vides en noir, comme le fond du jeu

const notBugReport = (node) => !(node instanceof Element && node.hasAttribute('data-bug-report'));

/** @returns {Promise<string|null>} image JPEG en « data URL », ou null si la capture échoue. */
export const captureScreenshot = async ({ node = document.body, render = toJpeg } = {}) => {
    try {
        return await render(node, {
            pixelRatio: 1,
            quality: JPEG_QUALITY,
            backgroundColor: BACKGROUND,
            filter: notBugReport,
        });
    } catch (error) {
        logger.warn('[bugReport] capture d’écran impossible : rapport sans capture', error);
        return null;
    }
};

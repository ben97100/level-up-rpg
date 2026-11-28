/**
 * Capture d'écran du jeu pour un rapport de bug (D-22, ADR 0012), avec html-to-image (page dessinée en PNG).
 * Les éléments marqués `data-bug-report` (la fenêtre de rapport) sont exclus : on capture le jeu, pas la fenêtre.
 * Le moteur de rendu est injectable (tests) ; en cas d'échec, pas de capture (null) plutôt qu'une erreur.
 */
import { toPng } from 'html-to-image';
import { logger } from './logger';

const notBugReport = (node) => !(node instanceof Element && node.hasAttribute('data-bug-report'));

/** @returns {Promise<string|null>} image PNG en « data URL », ou null si la capture échoue. */
export const captureScreenshot = async ({ node = document.body, render = toPng } = {}) => {
    try {
        return await render(node, { pixelRatio: 1, filter: notBugReport });
    } catch (error) {
        logger.warn('[bugReport] capture d’écran impossible : rapport sans capture', error);
        return null;
    }
};

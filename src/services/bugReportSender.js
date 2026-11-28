/**
 * Envoi d'un rapport de bug (D-22, ADR 0012) : POST JSON vers l'URL configurée ; si elle manque ou que l'envoi échoue,
 * le rapport est téléchargé en fichier et un e-mail prérempli s'ouvre vers le contact (le parent joint le fichier).
 * Réseau, téléchargement et ouverture de lien sont injectés : testable sans navigateur ni serveur.
 */
import { mailtoUrl, reportFileName } from '../domain/bugReport';
import { logger } from './logger';

/** Télécharge un objet en fichier JSON (lien temporaire cliqué). */
export const downloadJson = (fileName, data, doc = document) => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const link = doc.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
};

const postReport = async (report, url, fetchImpl) => {
    try {
        const response = await fetchImpl(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(report),
        });
        if (response.ok) return true;
        logger.warn(`[bugReport] envoi refusé (${response.status}) : rapport téléchargé à la place`);
    } catch (error) {
        logger.warn('[bugReport] envoi impossible : rapport téléchargé à la place', error);
    }
    return false;
};

/**
 * @param {object} report rapport (src/domain/bugReport.js)
 * @param {{ config: { url: string, email: string }, mail: { subject: string, body: (fileName: string) => string },
 *   fetchImpl?: typeof fetch, download?: typeof downloadJson, openUrl?: (url: string) => void }} options
 * @returns {Promise<{ status: 'sent' } | { status: 'downloaded' | 'fallback', fileName: string, mailto: string|null }>}
 *   sent : reçu par le serveur ; downloaded : pas d'URL configurée ; fallback : l'envoi a échoué.
 */
export const sendBugReport = async (
    report,
    {
        config,
        mail,
        fetchImpl = globalThis.fetch,
        download = downloadJson,
        openUrl = (url) => window.open(url, '_blank'),
    },
) => {
    if (config.url && (await postReport(report, config.url, fetchImpl))) return { status: 'sent' };
    const fileName = reportFileName(report);
    download(fileName, report);
    const mailto = mailtoUrl({ email: config.email, subject: mail.subject, body: mail.body(fileName) });
    if (mailto) openUrl(mailto);
    return { status: config.url ? 'fallback' : 'downloaded', fileName, mailto };
};

/**
 * Envoi d'un rapport de bug (D-22, ADR 0012) : POST JSON vers l'URL configurée ; si elle manque ou que l'envoi échoue,
 * le rapport est téléchargé en fichier et un e-mail prérempli s'ouvre vers le contact (le parent joint le fichier).
 * D-96 : une copie lisible en PDF est téléchargée après le JSON (le JSON d'abord : c'est lui qui sert à reproduire le
 * bug ; si le PDF échoue, le JSON est déjà enregistré).
 * Réseau, téléchargements, PDF et ouverture de lien sont injectés : testable sans navigateur ni serveur.
 */
import { mailtoUrl, reportFileName } from '../domain/bugReport';
import { reportPdfFileName } from '../domain/bugReportPdf';
import { buildReportPdf } from './bugReportPdf';
import { logger } from './logger';

/** Télécharge un fichier (lien temporaire cliqué). */
export const downloadBlob = (fileName, blob, doc = document) => {
    const url = URL.createObjectURL(blob);
    const link = doc.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
};

/** Télécharge un objet en fichier JSON. */
export const downloadJson = (fileName, data, doc = document) =>
    downloadBlob(fileName, new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), doc);

/** D-96 : copie PDF du rapport ; renvoie son nom, ou null si elle n'a pas pu être faite (le JSON suffit). */
const downloadPdf = async (report, { buildPdf, download }) => {
    const fileName = reportPdfFileName(report);
    try {
        download(fileName, await buildPdf(report));
        return fileName;
    } catch (error) {
        logger.warn('[bugReport] PDF du rapport impossible : seul le JSON est enregistré', error);
        return null;
    }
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
 *   fetchImpl?: typeof fetch, download?: typeof downloadJson, downloadFile?: typeof downloadBlob,
 *   buildPdf?: typeof buildReportPdf, openUrl?: (url: string) => void }} options
 * @returns {Promise<{ status: 'sent' } | { status: 'downloaded' | 'fallback', fileName: string, mailto: string|null }>}
 *   sent : reçu par le serveur ; downloaded : pas d'URL configurée ; fallback : l'envoi a échoué.
 *   fileName : les fichiers enregistrés, séparés par une virgule (JSON, puis PDF s'il a pu être fait).
 */
export const sendBugReport = async (
    report,
    {
        config,
        mail,
        fetchImpl = globalThis.fetch,
        download = downloadJson,
        downloadFile = downloadBlob,
        buildPdf = buildReportPdf,
        openUrl = (url) => window.open(url, '_blank'),
    },
) => {
    if (config.url && (await postReport(report, config.url, fetchImpl))) return { status: 'sent' };
    const jsonName = reportFileName(report);
    download(jsonName, report);
    const pdfName = await downloadPdf(report, { buildPdf, download: downloadFile });
    const fileName = [jsonName, pdfName].filter(Boolean).join(', ');
    const mailto = mailtoUrl({ email: config.email, subject: mail.subject, body: mail.body(fileName) });
    if (mailto) openUrl(mailto);
    return { status: config.url ? 'fallback' : 'downloaded', fileName, mailto };
};

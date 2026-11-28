/**
 * Rapport de bug (D-22) : assemblage du rapport, anonymisation, nom de fichier, e-mail de secours.
 * Fonctions pures : la capture, les journaux, la sauvegarde, l'heure et le contexte sont passés en paramètres.
 * Format : JSON versionné (`format`), lisible par un humain et par le serveur de test (scripts/bug-report-server.js).
 */
import { PROFILE_NAMES_KEY } from '../services/saveRepository';

export const REPORT_FORMAT = 'level-up-bug-report/1';
export const MAX_DESCRIPTION_LENGTH = 2000;
export const MAX_LOGS = 200;

/**
 * Sauvegarde sans les noms des profils (souvent des prénoms d'enfants) : remplacés par « Player 1/2/3 ».
 * Une liste de noms illisible est retirée. Les autres clés sont gardées telles qu'écrites.
 */
export const anonymizeSaves = (saves) => {
    if (!(PROFILE_NAMES_KEY in saves)) return { ...saves };
    let names;
    try {
        names = JSON.parse(saves[PROFILE_NAMES_KEY]);
    } catch {
        names = null;
    }
    const anonymous =
        names && typeof names === 'object'
            ? JSON.stringify(Object.fromEntries(Object.keys(names).map((id) => [id, `Player ${id}`])))
            : '[removed]';
    return { ...saves, [PROFILE_NAMES_KEY]: anonymous };
};

/**
 * Rapport complet. `include` dit ce que le parent a accepté de joindre (capture, sauvegarde, journaux).
 * @param {{ description: string, include: { screenshot: boolean, saves: boolean, logs: boolean },
 *   screenshot?: string|null, saves?: object, logs?: object[], context: object, now: number }} input
 */
export const buildBugReport = ({ description, include, screenshot = null, saves = {}, logs = [], context, now }) => ({
    format: REPORT_FORMAT,
    createdAt: new Date(now).toISOString(),
    description: String(description ?? '')
        .trim()
        .slice(0, MAX_DESCRIPTION_LENGTH),
    context,
    screenshot: include.screenshot ? screenshot : null,
    saves: include.saves ? anonymizeSaves(saves) : null,
    logs: include.logs ? logs.slice(-MAX_LOGS) : null,
});

/** Ce que contient le rapport, pour l'aperçu montré au parent avant l'envoi. */
export const reportSummary = (report) => ({
    hasScreenshot: Boolean(report.screenshot),
    saveKeys: report.saves ? Object.keys(report.saves).length : 0,
    logCount: report.logs ? report.logs.length : 0,
});

/** Nom du fichier téléchargé : « level-up-bug-report-2026-11-27T20-15-00Z.json ». */
export const reportFileName = (report) =>
    `level-up-bug-report-${report.createdAt.replace(/\.\d+Z$/, 'Z').replace(/:/g, '-')}.json`;

/** Lien « mailto: » vers le contact, avec l'objet et le texte (déjà traduits) ; sans contact : null. */
export const mailtoUrl = ({ email, subject, body }) =>
    email ? `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}` : null;

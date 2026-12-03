/**
 * Version lisible du rapport de bug (D-96) : ce que contient le PDF téléchargé à côté du fichier JSON.
 * Le JSON reste le rapport de référence (relu par le code, sauvegarde rechargeable pour reproduire le bug) ; le PDF
 * se lit sans outil. Fonctions pures : le dessin du PDF est fait par services/bugReportPdf.js.
 * Textes en français, comme le journal : le PDF est lu par l'équipe qui corrige, pas par le joueur.
 */
import { reportFileName } from './bugReport';

const EMPTY = '—';

/** Nom du PDF : celui du JSON avec l'extension .pdf (« level-up-bug-report-2026-11-27T20-15-00Z.pdf »). */
export const reportPdfFileName = (report) => reportFileName(report).replace(/\.json$/, '.pdf');

const asText = (value) => {
    if (value === null || value === undefined || value === '') return EMPTY;
    return typeof value === 'object' ? JSON.stringify(value) : String(value);
};

// Une ligne par champ ; un objet (ex. `where`) est déplié d'un niveau : « where.screen : game ».
const contextLines = (context) =>
    Object.entries(context ?? {}).flatMap(([key, value]) =>
        value && typeof value === 'object' && !Array.isArray(value)
            ? Object.entries(value).map(([sub, subValue]) => `${key}.${sub} : ${asText(subValue)}`)
            : [`${key} : ${asText(value)}`],
    );

const count = (n, word) => `${n} ${word}${n > 1 ? 's' : ''}`;

const logLine = ({ level, message, time }) => `${new Date(time).toISOString()} [${level}] ${message}`;

/**
 * Sections du PDF, dans l'ordre : titre et lignes de texte. La capture est dessinée à part (`screenshot`).
 * @param {object} report rapport (domain/bugReport.js)
 * @returns {{ title: string, lines: string[] }[]}
 */
export const reportPdfSections = (report) => [
    { title: 'Rapport de bug', lines: [`Créé le : ${report.createdAt}`, `Format : ${report.format}`] },
    { title: 'Description', lines: [report.description || EMPTY] },
    { title: 'Contexte', lines: contextLines(report.context) },
    report.logs
        ? { title: `Journal (${count(report.logs.length, 'entrée')})`, lines: report.logs.map(logLine) }
        : { title: 'Journal', lines: ['Non joint.'] },
    report.saves
        ? {
              title: `Sauvegarde (${count(Object.keys(report.saves).length, 'clé')})`,
              lines: Object.entries(report.saves).map(([key, value]) => `${key} : ${asText(value)}`),
          }
        : { title: 'Sauvegarde', lines: ['Non jointe.'] },
];

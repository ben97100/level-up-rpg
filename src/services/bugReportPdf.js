/**
 * Dessin du rapport de bug en PDF (D-96), avec jsPDF : sections de domain/bugReportPdf.js et capture d'écran, en A4.
 * jsPDF n'est chargé qu'au premier PDF (import dynamique) : il ne pèse pas sur le démarrage du jeu.
 * La bibliothèque est injectable (tests).
 */
import { reportPdfSections } from '../domain/bugReportPdf';

const MARGIN = 15; // mm
const TITLE_SIZE = 13;
const TEXT_SIZE = 9;
const LINE_HEIGHT = 4.2; // mm, pour TEXT_SIZE
const TITLE_HEIGHT = 8;
const SCREENSHOT_AFTER = 3; // capture après « Rapport », « Description », « Contexte »

const loadJsPdf = async () => (await import('jspdf')).jsPDF;

// Les polices de base du PDF ne connaissent que le latin (Windows-1252) : un autre caractère (flèche, emoji) devient « ? ».
const CP1252_EXTRAS = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
export const toPdfText = (text) =>
    Array.from(String(text), (char) => (char <= 'ÿ' || CP1252_EXTRAS.includes(char) ? char : '?')).join('');

/** Page en cours et position verticale ; passe à la page suivante quand la hauteur demandée ne tient pas. */
const createCursor = (doc) => {
    const bottom = doc.internal.pageSize.getHeight() - MARGIN;
    let y = MARGIN;
    return {
        width: doc.internal.pageSize.getWidth() - 2 * MARGIN,
        height: bottom - MARGIN,
        take(height) {
            if (y + height > bottom && y > MARGIN) {
                doc.addPage();
                y = MARGIN;
            }
            const top = y;
            y += height;
            return top;
        },
    };
};

const drawSection = (doc, cursor, { title, lines }) => {
    doc.setFont('helvetica', 'bold').setFontSize(TITLE_SIZE);
    doc.text(toPdfText(title), MARGIN, cursor.take(TITLE_HEIGHT) + TITLE_HEIGHT - 2);
    doc.setFont('helvetica', 'normal').setFontSize(TEXT_SIZE);
    for (const line of lines.flatMap((text) => doc.splitTextToSize(toPdfText(text), cursor.width))) {
        doc.text(line, MARGIN, cursor.take(LINE_HEIGHT) + LINE_HEIGHT - 1);
    }
};

// Capture sur toute la largeur, réduite si elle est plus haute que la page ; titre et image restent sur la même page.
const drawScreenshot = (doc, cursor, image) => {
    const { width, height } = doc.getImageProperties(image);
    const scale = Math.min(cursor.width / width, (cursor.height - TITLE_HEIGHT) / height);
    const top = cursor.take(TITLE_HEIGHT + height * scale);
    doc.setFont('helvetica', 'bold').setFontSize(TITLE_SIZE);
    doc.text(toPdfText('Capture d’écran'), MARGIN, top + TITLE_HEIGHT - 2);
    const format = image.startsWith('data:image/png') ? 'PNG' : 'JPEG';
    doc.addImage(image, format, MARGIN, top + TITLE_HEIGHT, width * scale, height * scale);
};

/**
 * @param {object} report rapport (domain/bugReport.js)
 * @param {{ load?: () => Promise<Function> }} [options] load : renvoie la classe jsPDF (injectable)
 * @returns {Promise<Blob>} le PDF
 */
export const buildReportPdf = async (report, { load = loadJsPdf } = {}) => {
    const JsPdf = await load();
    const doc = new JsPdf({ unit: 'mm', format: 'a4' });
    const cursor = createCursor(doc);
    const sections = reportPdfSections(report);
    sections.slice(0, SCREENSHOT_AFTER).forEach((section) => drawSection(doc, cursor, section));
    if (report.screenshot) drawScreenshot(doc, cursor, report.screenshot);
    sections.slice(SCREENSHOT_AFTER).forEach((section) => drawSection(doc, cursor, section));
    return doc.output('blob');
};

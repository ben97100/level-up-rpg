/**
 * D-96 : copie PDF du rapport de bug, téléchargée après le JSON.
 * Contenu (domain/bugReportPdf.js), dessin avec la vraie bibliothèque jsPDF (services/bugReportPdf.js), et envoi qui
 * garde le JSON quand le PDF échoue.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { jsPDF } from 'jspdf';
import { reportPdfFileName, reportPdfSections } from '../../../domain/bugReportPdf';
import { buildReportPdf, toPdfText } from '../../../services/bugReportPdf';
import { downloadBlob, sendBugReport } from '../../../services/bugReportSender';
import { buildBugReport, REPORT_FORMAT } from '../../../domain/bugReport';

// JPEG 1x1 valide (jsPDF lit ses dimensions dans l'en-tête).
const JPEG =
    'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////' +
    '////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';
// PNG 1x1 transparent.
const PNG =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

const report = (overrides = {}) => ({
    ...buildBugReport({
        description: 'La carte Maths reste figée',
        include: { screenshot: true, saves: true, logs: true },
        screenshot: JPEG,
        saves: { level: '3' },
        logs: [{ level: 'error', message: '[erreur] TypeError: x', time: 0 }],
        context: { commit: 'abc1234', where: { screen: 'game', battle: null }, window: '800x600' },
        now: Date.UTC(2026, 11, 3, 10, 0, 0),
    }),
    ...overrides,
});

const textOf = async (blob) => new TextDecoder('latin1').decode(await blob.arrayBuffer());

beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
    vi.restoreAllMocks();
});

describe('contenu du PDF (D-96)', () => {
    it('nom : celui du JSON en .pdf', () => {
        expect(reportPdfFileName(report())).toBe('level-up-bug-report-2026-12-03T10-00-00Z.pdf');
    });

    it('sections : en-tête, description, contexte déplié, journal daté, sauvegarde', () => {
        expect(reportPdfSections(report())).toEqual([
            {
                title: 'Rapport de bug',
                lines: ['Créé le : 2026-12-03T10:00:00.000Z', `Format : ${REPORT_FORMAT}`],
            },
            { title: 'Description', lines: ['La carte Maths reste figée'] },
            {
                title: 'Contexte',
                lines: ['commit : abc1234', 'where.screen : game', 'where.battle : —', 'window : 800x600'],
            },
            { title: 'Journal (1 entrée)', lines: ['1970-01-01T00:00:00.000Z [error] [erreur] TypeError: x'] },
            { title: 'Sauvegarde (1 clé)', lines: ['level : 3'] },
        ]);
    });

    it('rien de joint, description vide, contexte absent, tableau et objet en JSON', () => {
        const sections = reportPdfSections(
            report({ description: '', logs: null, saves: { list: { a: 1 } }, context: { tags: ['a'] } }),
        );
        expect(sections[1].lines).toEqual(['—']);
        expect(sections[2].lines).toEqual(['tags : ["a"]']);
        expect(sections[3]).toEqual({ title: 'Journal', lines: ['Non joint.'] });
        expect(sections[4].lines).toEqual(['list : {"a":1}']);
        expect(reportPdfSections(report({ saves: null, context: undefined }))[4]).toEqual({
            title: 'Sauvegarde',
            lines: ['Non jointe.'],
        });
        expect(reportPdfSections(report({ context: undefined }))[2].lines).toEqual([]);
        const two = reportPdfSections(report({ logs: [{ time: 0 }, { time: 0 }], saves: { a: '1', b: '2' } }));
        expect([two[3].title, two[4].title]).toEqual(['Journal (2 entrées)', 'Sauvegarde (2 clés)']);
    });

    it('texte hors latin remplacé (polices de base du PDF), accents et apostrophe gardés', () => {
        expect(toPdfText('é à ’ — → 🐛')).toBe('é à ’ — ? ?');
    });
});

describe('dessin du PDF avec jsPDF (D-96)', () => {
    it('un vrai PDF : textes, capture JPEG intégrée', async () => {
        const blob = await buildReportPdf(report(), { load: async () => jsPDF });
        const text = await textOf(blob);
        expect(text.startsWith('%PDF-')).toBe(true);
        expect(text).toContain('Rapport de bug');
        expect(text).toContain('where.screen : game');
        expect(text).toContain('/DCTDecode'); // image JPEG
    });

    it('capture PNG (ancien rapport) et sans capture', async () => {
        expect(await textOf(await buildReportPdf(report({ screenshot: PNG }), { load: async () => jsPDF }))).toContain(
            '/Subtype /Image',
        );
        expect(
            await textOf(await buildReportPdf(report({ screenshot: null }), { load: async () => jsPDF })),
        ).not.toContain('/Subtype /Image');
    });

    it('long journal : plusieurs pages ; capture plus haute que la page réduite pour tenir', async () => {
        const logs = Array.from({ length: 150 }, (_, i) => ({ level: 'debug', message: `étape ${i}`, time: 0 }));
        const addImage = vi.spyOn(jsPDF.API, 'addImage');
        vi.spyOn(jsPDF.API, 'getImageProperties').mockReturnValue({ width: 100, height: 1000 });
        const text = await textOf(await buildReportPdf(report({ logs }), { load: async () => jsPDF }));
        expect(text.match(/\/Type \/Page\b/g).length).toBeGreaterThan(2);
        const [, , , , width, height] = addImage.mock.calls[0];
        expect(height).toBeLessThanOrEqual(297 - 30);
        expect(width / height).toBeCloseTo(0.1);
    });

    it('jsPDF chargé à la demande par défaut', async () => {
        const blob = await buildReportPdf(report({ screenshot: null }));
        expect(blob.size).toBeGreaterThan(0);
    });
});

describe('envoi : JSON puis PDF (D-96)', () => {
    const options = (overrides) => ({
        config: { url: '', email: 'a@b.c' },
        mail: { subject: 'Bug', body: (files) => `Attach ${files}` },
        download: vi.fn(),
        downloadFile: vi.fn(),
        openUrl: vi.fn(),
        ...overrides,
    });

    it('les deux fichiers enregistrés, cités dans le message et l’e-mail', async () => {
        const opts = options({ buildPdf: vi.fn(async () => 'pdf') });
        const result = await sendBugReport(report(), opts);
        const json = 'level-up-bug-report-2026-12-03T10-00-00Z.json';
        const pdf = 'level-up-bug-report-2026-12-03T10-00-00Z.pdf';
        expect(result.fileName).toBe(`${json}, ${pdf}`);
        expect(opts.downloadFile).toHaveBeenCalledWith(pdf, 'pdf');
        expect(decodeURIComponent(opts.openUrl.mock.calls[0][0])).toContain(`Attach ${json}, ${pdf}`);
    });

    it('PDF impossible : le JSON reste enregistré, avertissement dans le journal', async () => {
        const opts = options({
            buildPdf: vi.fn(async () => {
                throw new Error('jsPDF absent');
            }),
        });
        const result = await sendBugReport(report(), opts);
        expect(result.fileName).toBe('level-up-bug-report-2026-12-03T10-00-00Z.json');
        expect(opts.download).toHaveBeenCalledTimes(1);
        expect(opts.downloadFile).not.toHaveBeenCalled();
        expect(console.warn).toHaveBeenCalledWith(
            expect.stringContaining('PDF du rapport impossible'),
            expect.any(Error),
        );
    });

    it('downloadBlob : lien vers le fichier cliqué, puis adresse libérée', () => {
        URL.createObjectURL = vi.fn(() => 'blob:pdf');
        URL.revokeObjectURL = vi.fn();
        const link = { click: vi.fn() };
        downloadBlob('r.pdf', new Blob(['x']), { createElement: () => link });
        expect(link).toMatchObject({ href: 'blob:pdf', download: 'r.pdf' });
        expect(link.click).toHaveBeenCalled();
        expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:pdf');
    });
});

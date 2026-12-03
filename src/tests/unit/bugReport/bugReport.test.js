/**
 * Rapport de bug (D-22) : configuration du contact, assemblage du rapport, export de la sauvegarde, envoi.
 * Réseau, téléchargement et ouverture de lien sont remplacés par des fonctions factices.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { bugReportConfig, DEFAULT_BUG_REPORT_CONFIG } from '../../../config/bugReport';
import {
    MAX_DESCRIPTION_LENGTH,
    MAX_LOGS,
    REPORT_FORMAT,
    anonymizeSaves,
    buildBugReport,
    mailtoUrl,
    reportFileName,
    reportSummary,
} from '../../../domain/bugReport';
import { downloadJson, sendBugReport } from '../../../services/bugReportSender';
import { createSaveRepository, PROFILE_NAMES_KEY } from '../../../services/saveRepository';
import { createMemoryStorage } from '../../../services/storage';

const NOW = Date.UTC(2026, 10, 27, 20, 15, 0, 123);
const ALL = { screenshot: true, saves: true, logs: true };
const context = { version: '0.0.0', language: 'fr', theme: 'minecraft', profile: 1, userAgent: 'test' };
const report = (overrides = {}) =>
    buildBugReport({
        description: '  La carte Maths ne répond plus  ',
        include: ALL,
        screenshot: 'data:image/png;base64,AAA',
        saves: { [PROFILE_NAMES_KEY]: JSON.stringify({ 1: 'Léa', 2: 'Tom', 3: 'Player 3' }), currentProfile_v1: '1' },
        logs: [{ level: 'warn', message: '[audio] son introuvable', time: NOW }],
        context,
        now: NOW,
        ...overrides,
    });

beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
    vi.restoreAllMocks();
});

describe('configuration du contact', () => {
    it('par défaut : pas d’URL (pas d’envoi automatique), adresse de l’équipe', () => {
        expect(bugReportConfig({})).toEqual(DEFAULT_BUG_REPORT_CONFIG);
        expect(DEFAULT_BUG_REPORT_CONFIG.url).toBe('');
        expect(DEFAULT_BUG_REPORT_CONFIG.email).toBe('benoit.maillot@epitech.eu');
    });

    it('variables d’environnement prioritaires', () => {
        const env = {
            VITE_BUG_REPORT_URL: 'http://localhost:4300/bug-reports',
            VITE_BUG_REPORT_EMAIL: 'team@test.dev',
        };
        expect(bugReportConfig(env)).toEqual({ url: env.VITE_BUG_REPORT_URL, email: env.VITE_BUG_REPORT_EMAIL });
    });

    it('sans argument : lit import.meta.env (aucune variable en test : valeurs par défaut)', () => {
        expect(bugReportConfig()).toEqual(DEFAULT_BUG_REPORT_CONFIG);
    });
});

describe('assemblage du rapport', () => {
    it('format, date, description nettoyée, contexte, capture, sauvegarde anonymisée, journaux', () => {
        const r = report();
        expect(r).toMatchObject({
            format: REPORT_FORMAT,
            createdAt: '2026-11-27T20:15:00.123Z',
            description: 'La carte Maths ne répond plus',
            context,
            screenshot: 'data:image/png;base64,AAA',
            logs: [{ level: 'warn', message: '[audio] son introuvable', time: NOW }],
        });
        expect(JSON.parse(r.saves[PROFILE_NAMES_KEY])).toEqual({ 1: 'Player 1', 2: 'Player 2', 3: 'Player 3' });
        expect(r.saves.currentProfile_v1).toBe('1');
    });

    it('ce que le parent n’a pas coché n’est pas joint', () => {
        const r = report({ include: { screenshot: false, saves: false, logs: false } });
        expect(r).toMatchObject({ screenshot: null, saves: null, logs: null });
        expect(reportSummary(r)).toEqual({ hasScreenshot: false, saveKeys: 0, logCount: 0 });
    });

    it('description limitée ; journaux limités aux plus récents ; description absente : vide', () => {
        const logs = Array.from({ length: MAX_LOGS + 5 }, (_, i) => ({ level: 'log', message: `m${i}`, time: i }));
        const r = report({ description: 'x'.repeat(MAX_DESCRIPTION_LENGTH + 10), logs });
        expect(r.description).toHaveLength(MAX_DESCRIPTION_LENGTH);
        expect(r.logs).toHaveLength(MAX_LOGS);
        expect(r.logs[0].message).toBe('m5');
        expect(report({ description: undefined }).description).toBe('');
    });

    it('valeurs par défaut : pas de capture, sauvegarde vide, aucun journal', () => {
        const r = buildBugReport({ description: 'x', include: ALL, context, now: NOW });
        expect(r).toMatchObject({ screenshot: null, saves: {}, logs: [] });
    });

    it('aperçu : capture, nombre de clés de sauvegarde et de messages', () => {
        expect(reportSummary(report())).toEqual({ hasScreenshot: true, saveKeys: 2, logCount: 1 });
    });
});

describe('anonymisation de la sauvegarde', () => {
    it('noms des profils remplacés ; noms illisibles retirés ; sans noms : inchangée', () => {
        expect(anonymizeSaves({ [PROFILE_NAMES_KEY]: '{oops' })[PROFILE_NAMES_KEY]).toBe('[removed]');
        expect(anonymizeSaves({ [PROFILE_NAMES_KEY]: '42' })[PROFILE_NAMES_KEY]).toBe('[removed]');
        expect(anonymizeSaves({ a: '1' })).toEqual({ a: '1' });
    });
});

describe('nom du fichier et e-mail de secours', () => {
    it('nom de fichier daté, sans « : » ni millisecondes', () => {
        expect(reportFileName(report())).toBe('level-up-bug-report-2026-11-27T20-15-00Z.json');
    });

    it('mailto avec objet et texte encodés ; sans contact : null', () => {
        expect(mailtoUrl({ email: 'a@b.c', subject: 'Bug : Maths', body: 'Ligne 1\nfichier.json' })).toBe(
            'mailto:a@b.c?subject=Bug%20%3A%20Maths&body=Ligne%201%0Afichier.json',
        );
        expect(mailtoUrl({ email: '', subject: 's', body: 'b' })).toBeNull();
    });
});

describe('export de la sauvegarde (saveRepository.exportAll)', () => {
    it('toutes les clés présentes, telles qu’écrites ; les absentes sont omises', () => {
        const store = createMemoryStorage({
            heroSkills_v23_p1: '{"skills":{}}',
            heroProfileNames_v1: '{"1":"Léa"}',
            borderEffect_p2: 'frost',
            language_v1: 'fr',
            unrelated_key: 'x',
        });
        expect(createSaveRepository(store).exportAll()).toEqual({
            heroSkills_v23_p1: '{"skills":{}}',
            heroProfileNames_v1: '{"1":"Léa"}',
            borderEffect_p2: 'frost',
            language_v1: 'fr',
        });
    });
});

describe('envoi du rapport', () => {
    const mail = { subject: 'Bug report', body: (fileName) => `Attach ${fileName}` };
    // D-96 : PDF et son téléchargement remplacés aussi (le vrai PDF est testé dans bugReportPdf.test.js)
    const fakes = () => ({
        download: vi.fn(),
        downloadFile: vi.fn(),
        buildPdf: vi.fn(async () => 'pdf'),
        openUrl: vi.fn(),
    });

    it('URL configurée et serveur d’accord : envoyé (POST JSON), rien téléchargé', async () => {
        const fetchImpl = vi.fn(async () => ({ ok: true }));
        const { download, openUrl } = fakes();
        const r = report();
        const result = await sendBugReport(r, {
            config: { url: 'http://x/r', email: 'a@b.c' },
            mail,
            fetchImpl,
            download,
            openUrl,
        });
        expect(result).toEqual({ status: 'sent' });
        expect(fetchImpl).toHaveBeenCalledWith('http://x/r', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(r),
        });
        expect(download).not.toHaveBeenCalled();
        expect(openUrl).not.toHaveBeenCalled();
    });

    it('serveur qui refuse (500) : secours, fichier téléchargé et e-mail ouvert, avertissement', async () => {
        const fetchImpl = vi.fn(async () => ({ ok: false, status: 500 }));
        const { download, openUrl, ...pdf } = fakes();
        const result = await sendBugReport(report(), {
            config: { url: 'http://x/r', email: 'a@b.c' },
            mail,
            fetchImpl,
            download,
            openUrl,
            ...pdf,
        });
        expect(result.status).toBe('fallback');
        const [jsonName, pdfName] = result.fileName.split(', ');
        expect(download).toHaveBeenCalledWith(jsonName, expect.objectContaining({ format: REPORT_FORMAT }));
        expect(pdf.downloadFile).toHaveBeenCalledWith(pdfName, 'pdf');
        expect(pdfName).toBe(jsonName.replace(/\.json$/, '.pdf'));
        expect(openUrl).toHaveBeenCalledWith(
            expect.stringMatching(/^mailto:a@b\.c\?subject=Bug%20report&body=Attach%20level-up/),
        );
        expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('(500)'));
    });
});

describe('envoi du rapport : sans serveur', () => {
    const mail = { subject: 'Bug report', body: (fileName) => `Attach ${fileName}` };
    // D-96 : PDF et son téléchargement remplacés aussi (le vrai PDF est testé dans bugReportPdf.test.js)
    const fakes = () => ({
        download: vi.fn(),
        downloadFile: vi.fn(),
        buildPdf: vi.fn(async () => 'pdf'),
        openUrl: vi.fn(),
    });

    it('réseau en panne : secours aussi', async () => {
        const fetchImpl = vi.fn(async () => {
            throw new Error('offline');
        });
        const result = await sendBugReport(report(), {
            config: { url: 'http://x/r', email: '' },
            mail,
            fetchImpl,
            ...fakes(),
        });
        expect(result).toMatchObject({ status: 'fallback', mailto: null });
    });

    it('pas d’URL : aucun envoi, fichier téléchargé et e-mail ouvert', async () => {
        const fetchImpl = vi.fn();
        const { openUrl, ...others } = fakes();
        const result = await sendBugReport(report(), {
            config: { url: '', email: 'a@b.c' },
            mail,
            fetchImpl,
            openUrl,
            ...others,
        });
        expect(result.status).toBe('downloaded');
        expect(fetchImpl).not.toHaveBeenCalled();
        expect(openUrl).toHaveBeenCalledTimes(1);
    });

    it('ouverture du lien par défaut : window.open dans un nouvel onglet', async () => {
        const open = vi.spyOn(window, 'open').mockImplementation(() => null);
        const { download, downloadFile, buildPdf } = fakes(); // sans openUrl : celle par défaut
        await sendBugReport(report(), { config: { url: '', email: 'a@b.c' }, mail, download, downloadFile, buildPdf });
        expect(open).toHaveBeenCalledWith(expect.stringMatching(/^mailto:/), '_blank');
    });
});

describe('téléchargement du fichier (downloadJson)', () => {
    it('crée un lien vers un fichier JSON, le clique, puis libère l’adresse', () => {
        URL.createObjectURL = vi.fn(() => 'blob:fake');
        URL.revokeObjectURL = vi.fn();
        const click = vi.fn();
        const link = { click };
        const doc = { createElement: vi.fn(() => link) };
        downloadJson('r.json', { a: 1 }, doc);
        expect(doc.createElement).toHaveBeenCalledWith('a');
        expect(link).toMatchObject({ href: 'blob:fake', download: 'r.json' });
        expect(click).toHaveBeenCalledTimes(1);
        expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:fake');
        const blob = URL.createObjectURL.mock.calls[0][0];
        expect(blob.type).toBe('application/json');
    });

    it('document par défaut : celui de la page', () => {
        URL.createObjectURL = vi.fn(() => 'blob:fake');
        URL.revokeObjectURL = vi.fn();
        const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
        downloadJson('r.json', {});
        expect(click).toHaveBeenCalledTimes(1);
    });
});

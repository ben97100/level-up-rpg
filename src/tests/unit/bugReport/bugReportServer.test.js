// @vitest-environment node
/**
 * Serveur de test des rapports de bug (D-22), scripts/bug-report-server.js : démarré pour de vrai sur un port libre,
 * dans un dossier temporaire ; on lui envoie des rapports comme le ferait le jeu.
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Buffer } from 'node:buffer';
import {
    DEFAULT_HOST,
    DEFAULT_PORT,
    REPORT_FORMAT,
    allowedOrigin,
    ROUTE,
    baseName,
    createBugReportServer,
    decodeScreenshot,
    parseArgs,
} from '../../../../scripts/bug-report-server.js';
import { REPORT_FORMAT as GAME_FORMAT } from '../../../domain/bugReport';

const PNG = Buffer.from('89504e470d0a1a0a', 'hex'); // en-tête PNG (rapports d'avant D-95)
const JPEG = Buffer.from('ffd8ffe000104a464946', 'hex'); // en-tête JPEG (capture du jeu depuis D-95)
const report = (overrides = {}) => ({
    format: REPORT_FORMAT,
    createdAt: '2026-11-27T21:00:00.000Z',
    description: 'La carte Calcul ne répond plus',
    context: { language: 'fr' },
    screenshot: `data:image/jpeg;base64,${JPEG.toString('base64')}`,
    saves: { language_v1: 'fr' },
    logs: [],
    ...overrides,
});

let outDir;
let server;
let url;
let received;

const start = async (options = {}) => {
    received = [];
    server = createBugReportServer({ outDir, onReport: (event) => received.push(event), ...options });
    await new Promise((resolve) => server.listen(0, resolve));
    url = `http://127.0.0.1:${server.address().port}${ROUTE}`;
};
const post = (body) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });

beforeEach(() => {
    outDir = mkdtempSync(join(tmpdir(), 'bug-server-test-'));
});
afterEach(async () => {
    await new Promise((resolve) => server?.close(resolve));
    rmSync(outDir, { recursive: true, force: true });
});

describe('réception d’un rapport', () => {
    it('201 ; rapport en JSON, capture à part en JPEG (le JSON garde le nom de l’image)', async () => {
        await start();
        const response = await post(JSON.stringify(report()));
        expect(response.status).toBe(201);
        const { saved } = await response.json();
        expect(saved).toEqual(['2026-11-27T21-00-00.000Z-001.json', '2026-11-27T21-00-00.000Z-001.jpg']);
        expect(readdirSync(outDir).sort()).toEqual([...saved].sort());
        const stored = JSON.parse(readFileSync(join(outDir, saved[0]), 'utf8'));
        expect(stored).toMatchObject({ description: 'La carte Calcul ne répond plus', screenshot: saved[1] });
        expect(readFileSync(join(outDir, saved[1]))).toEqual(JPEG);
        expect(received).toHaveLength(1);
    });

    it('rapport d’avant D-95 (capture PNG) : image enregistrée en .png', async () => {
        await start();
        const png = `data:image/png;base64,${PNG.toString('base64')}`;
        const { saved } = await (await post(JSON.stringify(report({ screenshot: png })))).json();
        expect(saved[1]).toBe('2026-11-27T21-00-00.000Z-001.png');
        expect(readFileSync(join(outDir, saved[1]))).toEqual(PNG);
    });

    it('rapport sans capture : un seul fichier ; numéro d’arrivée incrémenté', async () => {
        await start();
        await post(JSON.stringify(report()));
        const { saved } = await (await post(JSON.stringify(report({ screenshot: null })))).json();
        expect(saved).toEqual(['2026-11-27T21-00-00.000Z-002.json']);
    });

    it('le format attendu est celui que produit le jeu', () => {
        expect(REPORT_FORMAT).toBe(GAME_FORMAT);
    });
});

describe('refus et autres routes', () => {
    it('JSON illisible : 400 ; mauvais format : 400 ; rien d’enregistré', async () => {
        await start();
        expect((await post('{pas du json')).status).toBe(400);
        const wrong = await post(JSON.stringify({ format: 'autre/1' }));
        expect(wrong.status).toBe(400);
        expect((await wrong.json()).error).toContain(REPORT_FORMAT);
        expect(readdirSync(outDir)).toEqual([]);
    });

    it('rapport trop gros : 413', async () => {
        await start({ maxBytes: 100 });
        const response = await post(JSON.stringify(report({ description: 'x'.repeat(500) })));
        expect(response.status).toBe(413);
        expect(readdirSync(outDir)).toEqual([]);
    });

    it('OPTIONS (demande préalable du navigateur) : 204 avec les en-têtes CORS', async () => {
        await start();
        const response = await fetch(url, { method: 'OPTIONS', headers: { Origin: 'http://localhost:5173' } });
        expect(response.status).toBe(204);
        expect(response.headers.get('access-control-allow-origin')).toBe('http://localhost:5173');
        expect(response.headers.get('access-control-allow-headers')).toBe('Content-Type');
    });

    it('GET : liste des fichiers reçus ; autre adresse : 404 ; autre méthode : 405', async () => {
        await start();
        await post(JSON.stringify(report({ screenshot: null })));
        expect(await (await fetch(url)).json()).toEqual({ files: ['2026-11-27T21-00-00.000Z-001.json'] });
        expect((await fetch(url.replace(ROUTE, '/autre'))).status).toBe(404);
        expect((await fetch(url, { method: 'DELETE' })).status).toBe(405);
    });

    it('sans onReport : le serveur enregistre quand même', async () => {
        server = createBugReportServer({ outDir });
        await new Promise((resolve) => server.listen(0, resolve));
        url = `http://127.0.0.1:${server.address().port}${ROUTE}`;
        expect((await post(JSON.stringify(report()))).status).toBe(201);
    });
});

describe('fonctions du serveur', () => {
    it('options : par défaut port 4300 et dossier temporaire ; --port, --out, variables d’environnement', () => {
        expect(parseArgs([])).toEqual({
            port: DEFAULT_PORT,
            outDir: join(tmpdir(), 'level-up-bug-reports'),
            host: DEFAULT_HOST,
        });
        expect(parseArgs(['--port=5000', '--out=/tmp/r'])).toMatchObject({ port: 5000, outDir: '/tmp/r' });
        expect(parseArgs([], { BUG_SERVER_PORT: '4400', BUG_SERVER_OUT: '/x' })).toMatchObject({
            port: 4400,
            outDir: '/x',
        });
        expect(parseArgs(['--port=-1', '--out='])).toMatchObject({ port: DEFAULT_PORT });
    });

    it('nom de base : date sans « : », numéro sur 3 chiffres ; date absente : 1970', () => {
        expect(baseName({ createdAt: '2026-11-27T21:00:00.000Z' }, 7)).toBe('2026-11-27T21-00-00.000Z-007');
        expect(baseName({}, 1)).toBe('1970-01-01T00-00-00.000Z-001');
    });

    it('capture : JPEG ou PNG en base64 décodé, avec son extension ; autre chose : null', () => {
        const jpeg = decodeScreenshot(`data:image/jpeg;base64,${JPEG.toString('base64')}`);
        expect(jpeg).toEqual({ bytes: JPEG, extension: 'jpg' });
        expect(decodeScreenshot(`data:image/png;base64,${PNG.toString('base64')}`)).toEqual({
            bytes: PNG,
            extension: 'png',
        });
        expect(decodeScreenshot('data:image/gif;base64,AAA')).toBeNull();
        expect(decodeScreenshot(null)).toBeNull();
    });
});

describe('sécurité du serveur (D-61)', () => {
    it('date du rapport avec « ../ » : les fichiers restent dans le dossier de sortie', async () => {
        const parent = outDir;
        outDir = join(parent, 'out');
        try {
            await start();
            await post(JSON.stringify(report({ createdAt: '../evil' })));
            expect(readdirSync(parent)).toEqual(['out']);
        } finally {
            rmSync(parent, { recursive: true, force: true });
        }
    });

    it('nom de base : ni « / », ni « \\ », ni « .. », quelle que soit la date reçue', () => {
        for (const createdAt of ['../../x', '..\\..\\x', '/etc/x']) {
            expect(baseName({ createdAt }, 1)).not.toMatch(/[/\\]|\.\./);
        }
    });

    it('par défaut, le serveur n’écoute que la machine elle-même (127.0.0.1)', () => {
        expect(parseArgs([])).toMatchObject({ host: '127.0.0.1' });
        expect(parseArgs(['--host=0.0.0.0'])).toMatchObject({ host: '0.0.0.0' });
        expect(parseArgs([], { BUG_SERVER_HOST: '::1' })).toMatchObject({ host: '::1' });
        expect(parseArgs(['--host='])).toMatchObject({ host: DEFAULT_HOST });
    });

    it('nom de base : une date ISO valide est gardée, avec ou sans millisecondes', () => {
        expect(baseName({ createdAt: '2026-11-27T21:00:00Z' }, 1)).toBe('2026-11-27T21-00-00Z-001');
        expect(baseName({ createdAt: 'pas une date' }, 1)).toBe('1970-01-01T00-00-00.000Z-001');
    });

    it('CORS : origines locales et exe Electron (« null ») autorisées ; autre site ou sans origine : rien', () => {
        for (const origin of ['http://localhost:5173', 'http://127.0.0.1:4173', 'http://localhost', 'null']) {
            expect(allowedOrigin(origin)).toEqual({ 'Access-Control-Allow-Origin': origin });
        }
        for (const origin of [
            'https://localhost.example',
            'http://localhost.evil:80',
            'https://site.example',
            undefined,
        ]) {
            expect(allowedOrigin(origin)).toEqual({});
        }
    });

    it('une page d’un autre site ne reçoit pas l’autorisation CORS', async () => {
        await start();
        const response = await fetch(url, {
            method: 'OPTIONS',
            headers: { Origin: 'https://site-quelconque.example' },
        });
        expect(response.headers.get('access-control-allow-origin')).toBeNull();
    });
});

/**
 * Serveur de test des rapports de bug (D-22) : `npm run bug:server`.
 * Reçoit les rapports envoyés par le jeu (POST JSON sur /bug-reports) et les enregistre sur le disque :
 * le rapport en JSON, et la capture d'écran à part en PNG. Sans dépendance (module http de Node).
 * Les rapports sont écrits HORS du dépôt (dossier temporaire du système), sauf si --out est donné.
 * Voir docs/BUG_REPORTING.md.
 *
 * Options : --port=4300   --out=dossier   (ou variables BUG_SERVER_PORT, BUG_SERVER_OUT)
 */
import { createServer } from 'node:http';
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Buffer } from 'node:buffer';

export const REPORT_FORMAT = 'level-up-bug-report/1'; // même valeur que src/domain/bugReport.js
export const ROUTE = '/bug-reports';
export const DEFAULT_PORT = 4300;
export const DEFAULT_MAX_BYTES = 20 * 1024 * 1024; // une capture fait ~1,5 Mo ; large marge
const CORS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
};

/** Options de la ligne de commande et de l'environnement. */
export const parseArgs = (argv, env = {}) => {
    const options = {
        port: Number(env.BUG_SERVER_PORT) || DEFAULT_PORT,
        outDir: env.BUG_SERVER_OUT || join(tmpdir(), 'level-up-bug-reports'),
    };
    for (const arg of argv) {
        const [key, value] = arg.replace(/^--/, '').split('=');
        if (key === 'port' && Number(value) >= 0) options.port = Number(value);
        if (key === 'out' && value) options.outDir = value;
    }
    return options;
};

/** Nom de base des fichiers d'un rapport : date du rapport (sans « : »), puis un numéro d'arrivée. */
export const baseName = (report, count) =>
    `${String(report.createdAt || new Date(0).toISOString()).replace(/:/g, '-')}-${String(count).padStart(3, '0')}`;

/** Capture « data:image/png;base64,… » → octets PNG ; autre chose : null. */
export const decodeScreenshot = (dataUrl) => {
    const match = /^data:image\/png;base64,(.+)$/.exec(dataUrl || '');
    return match ? Buffer.from(match[1], 'base64') : null;
};

/** Enregistre un rapport : JSON (capture remplacée par le nom du fichier PNG) et PNG à part. Renvoie les noms. */
export const saveReport = (report, outDir, count) => {
    const base = baseName(report, count);
    const png = decodeScreenshot(report.screenshot);
    const files = [`${base}.json`];
    if (png) {
        files.push(`${base}.png`);
        writeFileSync(join(outDir, `${base}.png`), png);
    }
    const stored = { ...report, screenshot: png ? `${base}.png` : report.screenshot };
    writeFileSync(join(outDir, `${base}.json`), JSON.stringify(stored, null, 2));
    return files;
};

const reply = (response, status, body) => {
    response.writeHead(status, { 'Content-Type': 'application/json', ...CORS });
    response.end(JSON.stringify(body));
};

/** Lit le corps de la requête ; au-delà de maxBytes, le reste est ignoré et la lecture échoue (réponse 413). */
const readBody = (request, maxBytes) =>
    new Promise((resolve, reject) => {
        const chunks = [];
        let size = 0;
        request.on('data', (chunk) => {
            size += chunk.length;
            if (size <= maxBytes) chunks.push(chunk);
        });
        request.on('end', () => {
            if (size > maxBytes) reject(new Error('too-large'));
            else resolve(Buffer.concat(chunks).toString('utf8'));
        });
        request.on('error', reject);
    });

const receive = async (request, response, { outDir, maxBytes, onReport, counter }) => {
    let report;
    try {
        report = JSON.parse(await readBody(request, maxBytes));
    } catch (error) {
        if (error.message === 'too-large') return reply(response, 413, { error: 'rapport trop gros' });
        return reply(response, 400, { error: 'JSON illisible' });
    }
    if (report?.format !== REPORT_FORMAT) return reply(response, 400, { error: `format attendu : ${REPORT_FORMAT}` });
    counter.value += 1;
    const files = saveReport(report, outDir, counter.value);
    onReport({ report, files });
    return reply(response, 201, { saved: files });
};

/**
 * Serveur HTTP des rapports (non démarré : appeler .listen).
 * @param {{ outDir: string, maxBytes?: number, onReport?: (event: { report: object, files: string[] }) => void }} options
 */
export const createBugReportServer = ({ outDir, maxBytes = DEFAULT_MAX_BYTES, onReport = () => {} }) => {
    mkdirSync(outDir, { recursive: true });
    const counter = { value: 0 };
    return createServer((request, response) => {
        const path = new URL(request.url, 'http://localhost').pathname;
        if (path !== ROUTE) return reply(response, 404, { error: `seule l'adresse ${ROUTE} existe` });
        if (request.method === 'OPTIONS') return reply(response, 204, {});
        if (request.method === 'GET') return reply(response, 200, { files: readdirSync(outDir).sort() });
        if (request.method === 'POST') return receive(request, response, { outDir, maxBytes, onReport, counter });
        return reply(response, 405, { error: 'méthode non prise en charge' });
    });
};

const main = () => {
    const { port, outDir } = parseArgs(process.argv.slice(2), process.env);
    const onReport = ({ report, files }) => {
        const description = (report.description || '(sans description)').slice(0, 80);
        process.stdout.write(
            `Rapport reçu (${report.context?.language ?? '?'}) : « ${description} » → ${files.join(', ')}\n`,
        );
    };
    createBugReportServer({ outDir, onReport }).listen(port, () => {
        process.stdout.write(`Rapports de bug : http://localhost:${port}${ROUTE}\nEnregistrés dans : ${outDir}\n`);
        process.stdout.write(`Jeu à lancer avec : VITE_BUG_REPORT_URL=http://localhost:${port}${ROUTE} npm run dev\n`);
    });
};

// Lancé directement (npm run bug:server), pas importé par un test.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();

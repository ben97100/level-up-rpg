/**
 * Mesure du démarrage du jeu (D-24) : `npm run perf:startup` (après `npm run build`).
 * Sert le build (`vite preview`), lance Chrome sans fenêtre et le pilote par le protocole DevTools
 * (WebSocket natif de Node, aucune dépendance en plus). Pour chaque scénario (en ligne, 10 Mbit/s, hors ligne),
 * plusieurs essais sans cache ; affiche la médiane. Voir docs/PERFORMANCE.md.
 *
 * Les fonctions de pilotage (Chrome, onglet, serveur) sont réutilisées par measure-fps.js (D-52).
 *
 * Options : --runs=3   --url=http://…  (mesure une page déjà servie, sans lancer vite preview)
 *           --json=fichier.json (écrit aussi tous les essais)   CHROME_PATH=… (chemin de Chrome)
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const SCENARIOS = [
    { name: 'en ligne', mbps: 0, offline: false },
    { name: '10 Mbit/s', mbps: 10, offline: false },
    { name: 'hors ligne', mbps: 0, offline: true },
];
const PAGE_TIMEOUT_MS = 20_000;
export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Options de la ligne de commande : `--runs=5 --url=… --json=…`. */
export const parseArgs = (argv) => {
    const options = { runs: 3, url: null, json: null };
    for (const arg of argv) {
        const [key, value] = arg.replace(/^--/, '').split('=');
        if (key === 'runs') options.runs = Math.max(1, Number(value) || 3);
        if (key === 'url' || key === 'json') options[key] = value || null;
    }
    return options;
};

/** Médiane d'une liste de nombres (valeurs absentes ignorées) ; liste vide : null. */
export const median = (values) => {
    const sorted = values.filter((v) => typeof v === 'number').sort((a, b) => a - b);
    if (!sorted.length) return null;
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[middle] : Math.round((sorted[middle - 1] + sorted[middle]) / 2);
};

/** Chemin de Chrome : CHROME_PATH, sinon l'emplacement habituel du système ; introuvable : null. */
export const findChrome = (env = process.env, platform = process.platform, exists = existsSync) => {
    const candidates = {
        darwin: ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'],
        win32: [
            'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
            'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
        ],
        linux: [
            '/usr/bin/google-chrome',
            '/usr/bin/google-chrome-stable',
            '/usr/bin/chromium',
            '/usr/bin/chromium-browser',
        ],
    };
    return [env.CHROME_PATH, ...(candidates[platform] || [])].find((path) => path && exists(path)) || null;
};

/** Résumé d'un scénario : médiane de chaque mesure sur les essais. */
export const summarize = (name, runs) => ({
    scénario: name,
    essais: runs.length,
    'écran de chargement (ms)': median(runs.map((r) => r.loadingScreen)),
    'jeu affiché (ms)': median(runs.map((r) => r.mainScreen)),
    'images terminées (ms)': median(runs.map((r) => r.imagesDone)),
    'requêtes externes (tentées)': median(runs.map((r) => r.external)),
    'Mo transférés': median(runs.map((r) => Math.round(r.bytes / 1e5) / 10)),
});

/** Lance Chrome sans fenêtre, avec un profil vide ; renvoie le port DevTools et de quoi l'arrêter. */
export const launchChrome = async (chromePath) => {
    const profile = mkdtempSync(join(tmpdir(), 'perf-startup-'));
    const chrome = spawn(chromePath, [
        '--headless=new',
        '--remote-debugging-port=0',
        `--user-data-dir=${profile}`,
        '--no-first-run',
        '--disable-gpu',
        'about:blank',
    ]);
    const portFile = join(profile, 'DevToolsActivePort');
    for (let i = 0; i < 100 && !existsSync(portFile); i++) await sleep(100);
    if (!existsSync(portFile)) throw new Error('Chrome ne répond pas (DevToolsActivePort absent)');
    const port = Number(readFileSync(portFile, 'utf8').split('\n')[0]);
    // Attend que Chrome soit arrêté avant d'effacer son profil (il y écrit jusqu'à la fin).
    const stop = async () => {
        const exited = new Promise((resolve) => chrome.once('exit', resolve));
        chrome.kill();
        await exited;
        rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    };
    return { port, stop };
};

/** Ouvre un onglet et renvoie `send` (commande DevTools) et la liste des événements reçus. */
export const openTab = async (port) => {
    const response = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' });
    const { webSocketDebuggerUrl } = await response.json();
    const socket = new WebSocket(webSocketDebuggerUrl);
    await new Promise((resolve) => socket.addEventListener('open', resolve));
    let lastId = 0;
    const pending = new Map();
    const events = [];
    socket.addEventListener('message', (message) => {
        const data = JSON.parse(message.data);
        if (pending.has(data.id)) pending.get(data.id)(data);
        else if (data.method) events.push(data);
    });
    const send = (method, params = {}) =>
        new Promise((resolve) => {
            lastId += 1;
            pending.set(lastId, (data) => resolve(data.result));
            socket.send(JSON.stringify({ id: lastId, method, params }));
        });
    return { send, events, close: () => socket.close() };
};

// Injecté dans la page avant tout script : note quand l'écran de chargement HTML et le jeu apparaissent.
const PAGE_PROBE = `window.__startup = {};
new MutationObserver(() => {
  const s = window.__startup;
  if (!s.loadingScreen && document.querySelector('.boot-loading')) s.loadingScreen = performance.now();
  if (!s.mainScreen && [...document.querySelectorAll('h1')].some((h) => /Level Up/.test(h.textContent))) s.mainScreen = performance.now();
}).observe(document, { childList: true, subtree: true });`;

/** Attend que le réseau soit calme : 1 s sans nouvelle réponse (au plus 15 s). */
const waitForQuietNetwork = async (events) => {
    const count = () => events.filter((e) => e.method === 'Network.loadingFinished').length;
    let last = count();
    for (let quiet = 0, waited = 0; quiet < 1000 && waited < 15_000; waited += 100) {
        await sleep(100);
        quiet = count() === last ? quiet + 100 : 0;
        last = count();
    }
};

/** Fin de la dernière image (png, jpg, gif, webp), en ms depuis la première requête ; aucune : null. */
export const lastImageDone = (requests, finished) => {
    if (!requests.length) return null;
    const start = requests[0].params.timestamp;
    const images = new Set(
        requests
            .filter((e) => /\.(png|jpe?g|gif|webp)(\?|$)/i.test(e.params.request.url))
            .map((e) => e.params.requestId),
    );
    const ends = finished.filter((e) => images.has(e.params.requestId)).map((e) => e.params.timestamp);
    return ends.length ? Math.round((Math.max(...ends) - start) * 1000) : null;
};

/** Un essai : page vide, sans cache, conditions du scénario, puis les temps et les octets. */
const measureOnce = async (port, url, scenario) => {
    const tab = await openTab(port);
    await tab.send('Page.enable'); // nécessaire pour que la sonde soit injectée dans chaque nouvelle page
    await tab.send('Runtime.enable');
    await tab.send('Network.enable');
    await tab.send('Network.setCacheDisabled', { cacheDisabled: true });
    if (scenario.mbps) {
        const bytesPerSecond = (scenario.mbps * 1e6) / 8;
        const conditions = { offline: false, latency: 20, downloadThroughput: bytesPerSecond, uploadThroughput: 1e6 };
        await tab.send('Network.emulateNetworkConditions', conditions);
    }
    if (scenario.offline) await tab.send('Network.setBlockedURLs', { urls: ['*://*.*/*'] }); // tout sauf localhost
    await tab.send('Page.addScriptToEvaluateOnNewDocument', { source: PAGE_PROBE });
    await tab.send('Page.navigate', { url });
    const read = async () =>
        (await tab.send('Runtime.evaluate', { expression: 'window.__startup', returnByValue: true })).result.value;
    let times = {};
    for (let waited = 0; waited < PAGE_TIMEOUT_MS && !times?.mainScreen; waited += 100) {
        await sleep(100);
        times = (await read()) || {};
    }
    await waitForQuietNetwork(tab.events);
    const finished = tab.events.filter((e) => e.method === 'Network.loadingFinished');
    const requests = tab.events.filter((e) => e.method === 'Network.requestWillBeSent');
    const external = requests.filter((e) => !e.params.request.url.startsWith(new URL(url).origin)).length;
    tab.close();
    return {
        loadingScreen: times.loadingScreen ? Math.round(times.loadingScreen) : null,
        mainScreen: times.mainScreen ? Math.round(times.mainScreen) : null,
        imagesDone: lastImageDone(requests, finished),
        external,
        bytes: finished.reduce((sum, e) => sum + e.params.encodedDataLength, 0),
    };
};

/** Sert dist/ avec vite preview (sauf si --url est donné) ; renvoie l'adresse et de quoi arrêter. */
export const servePage = async (url) => {
    if (url) return { url, stop: () => {} };
    if (!existsSync('dist/index.html')) throw new Error('dist/ absent : lancer d’abord npm run build');
    const { preview } = await import('vite');
    const server = await preview({ preview: { port: 4180 }, logLevel: 'silent' });
    return { url: server.resolvedUrls.local[0], stop: () => server.close() };
};

const main = async () => {
    const options = parseArgs(process.argv.slice(2));
    const chromePath = findChrome();
    if (!chromePath) throw new Error('Chrome introuvable : installer Google Chrome ou donner CHROME_PATH');
    const page = await servePage(options.url);
    const chrome = await launchChrome(chromePath);
    const all = {};
    try {
        for (const scenario of SCENARIOS) {
            all[scenario.name] = [];
            for (let i = 0; i < options.runs; i++)
                all[scenario.name].push(await measureOnce(chrome.port, page.url, scenario));
        }
    } finally {
        await chrome.stop();
        await page.stop();
    }
    process.stdout.write(`Démarrage de ${page.url} (médiane de ${options.runs} essais, sans cache)\n`);
    console.table(SCENARIOS.map((s) => summarize(s.name, all[s.name])));
    if (options.json) writeFileSync(options.json, JSON.stringify(all, null, 2));
};

// Lancé directement (npm run perf:startup), pas importé par un test.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    main().catch((error) => {
        console.error(`perf:startup : ${error.message}`);
        process.exit(1);
    });
}

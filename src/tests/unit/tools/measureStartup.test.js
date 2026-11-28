/**
 * Outil de mesure du démarrage (D-24), scripts/measure-startup.js : tests des fonctions pures.
 * Le pilotage de Chrome n'est pas testé ici (il faut Chrome) ; il est vérifié en lançant `npm run perf:startup`.
 */
import { describe, it, expect } from 'vitest';
import {
    SCENARIOS,
    findChrome,
    lastImageDone,
    median,
    parseArgs,
    summarize,
} from '../../../../scripts/measure-startup.js';

describe('parseArgs', () => {
    it('par défaut : 3 essais, build servi par vite preview, pas de JSON', () => {
        expect(parseArgs([])).toEqual({ runs: 3, url: null, json: null });
    });

    it('--runs, --url, --json ; un nombre d’essais invalide revient à 3, au moins 1', () => {
        expect(parseArgs(['--runs=5', '--url=http://localhost:4174/', '--json=out.json'])).toEqual({
            runs: 5,
            url: 'http://localhost:4174/',
            json: 'out.json',
        });
        expect(parseArgs(['--runs=abc']).runs).toBe(3);
        expect(parseArgs(['--runs=-2']).runs).toBe(1);
        expect(parseArgs(['--url=']).url).toBeNull();
    });
});

describe('median', () => {
    it('nombre impair : valeur du milieu ; pair : moyenne arrondie des deux du milieu', () => {
        expect(median([300, 100, 200])).toBe(200);
        expect(median([100, 201, 300, 400])).toBe(251); // (201 + 300) / 2 = 250,5
    });

    it('valeurs absentes ignorées ; rien : null', () => {
        expect(median([null, 50, undefined])).toBe(50);
        expect(median([])).toBeNull();
        expect(median([null])).toBeNull();
    });
});

describe('findChrome', () => {
    const only = (path) => (candidate) => candidate === path;

    it('CHROME_PATH en premier, s’il existe', () => {
        expect(findChrome({ CHROME_PATH: '/opt/chrome' }, 'linux', only('/opt/chrome'))).toBe('/opt/chrome');
    });

    it('sinon l’emplacement habituel du système', () => {
        const mac = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
        expect(findChrome({}, 'darwin', only(mac))).toBe(mac);
        expect(findChrome({}, 'linux', only('/usr/bin/chromium'))).toBe('/usr/bin/chromium');
        const win = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
        expect(findChrome({}, 'win32', only(win))).toBe(win);
    });

    it('introuvable ou système inconnu : null', () => {
        expect(findChrome({}, 'darwin', () => false)).toBeNull();
        expect(findChrome({}, 'plan9', () => true)).toBeNull();
    });
});

describe('lastImageDone', () => {
    const sent = (id, url, timestamp) => ({ params: { requestId: id, request: { url }, timestamp } });
    const done = (id, timestamp) => ({ params: { requestId: id, timestamp } });

    it('fin de la dernière image (png, jpg, gif, webp), en ms depuis la première requête', () => {
        const requests = [
            sent('1', 'http://x/', 10),
            sent('2', 'http://x/a.png', 10.1),
            sent('3', 'http://x/b.GIF?v=1', 10.1),
            sent('4', 'http://x/app.js', 10.1),
        ];
        const finished = [done('1', 10.05), done('2', 10.4), done('3', 10.9), done('4', 11.5)];
        expect(lastImageDone(requests, finished)).toBe(900); // le .js, plus tard, ne compte pas
    });

    it('aucune requête ou aucune image terminée : null', () => {
        expect(lastImageDone([], [])).toBeNull();
        expect(lastImageDone([sent('1', 'http://x/a.png', 1)], [])).toBeNull();
    });
});

describe('summarize et SCENARIOS', () => {
    it('médiane de chaque mesure, octets en Mo arrondis au dixième', () => {
        const runs = [
            { loadingScreen: 8, mainScreen: 80, imagesDone: 500, external: 2, bytes: 2_340_000 },
            { loadingScreen: 10, mainScreen: 90, imagesDone: 520, external: 2, bytes: 2_360_000 },
            { loadingScreen: null, mainScreen: 70, imagesDone: 510, external: 2, bytes: 2_350_000 },
        ];
        expect(summarize('en ligne', runs)).toEqual({
            scénario: 'en ligne',
            essais: 3,
            'écran de chargement (ms)': 9,
            'jeu affiché (ms)': 80,
            'images terminées (ms)': 510,
            'requêtes externes (tentées)': 2,
            'Mo transférés': 2.4,
        });
    });

    it('trois scénarios : en ligne, 10 Mbit/s, hors ligne', () => {
        expect(SCENARIOS.map((s) => s.name)).toEqual(['en ligne', '10 Mbit/s', 'hors ligne']);
    });
});

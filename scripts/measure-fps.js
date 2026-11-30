/**
 * Mesure de la fluidité en jeu (D-52) : `npm run perf:fps` (après `npm run build`).
 * Même principe que measure-startup.js (dont il réutilise le pilotage de Chrome) : sert le build, lance Chrome sans
 * fenêtre, joue un parcours fixe et compte les images affichées. Phases : écran principal au repos, carrousel
 * (7 clics sur la flèche droite), combat (carte du centre). Deux processeurs : normal et ralenti 4 fois (machine
 * modeste). Affiche la médiane des essais. Voir docs/PERFORMANCE.md.
 *
 * Options : --runs=3   --url=http://…   --json=fichier.json   CHROME_PATH=…
 */
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { findChrome, launchChrome, median, openTab, parseArgs, servePage, sleep } from './measure-startup.js';

export const CPU_PROFILES = [
    { name: 'processeur normal', rate: 1 },
    { name: 'processeur ÷4', rate: 4 },
];
export const PHASES = ['repos', 'carrousel', 'combat'];

/** Une image plus longue que ce seuil (2 images à 60 Hz) se voit : c'est une saccade. */
export const JANK_MS = 1000 / 30;
const PAGE_TIMEOUT_MS = 20_000;

/** Centile `p` (0 à 100) d'une liste de nombres, par rang ; liste vide : null. */
export const percentile = (values, p) => {
    if (!values.length) return null;
    const sorted = [...values].sort((a, b) => a - b);
    const rank = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
    return sorted[rank];
};

/**
 * Images d'une phase, à partir des horodatages `requestAnimationFrame` (ms) : images par seconde, durée d'image au
 * 95e centile, part des saccades (%) et pire image. Moins de deux images dans la phase : tout à null.
 */
export const frameStats = (frames, start, end) => {
    const inside = frames.filter((t) => t >= start && t <= end);
    if (inside.length < 2) return { fps: null, p95Ms: null, jankPct: null, worstMs: null };
    const gaps = inside.slice(1).map((t, i) => t - inside[i]);
    const seconds = (inside[inside.length - 1] - inside[0]) / 1000;
    return {
        fps: Math.round(gaps.length / seconds),
        p95Ms: Math.round(percentile(gaps, 95)),
        jankPct: Math.round((gaps.filter((g) => g > JANK_MS).length / gaps.length) * 1000) / 10,
        worstMs: Math.round(Math.max(...gaps)),
    };
};

/** Tâches longues (> 50 ms, `[début, durée]`) qui commencent dans la phase : nombre et durée totale (ms). */
export const longTaskStats = (tasks, start, end) => {
    const inside = tasks.filter(([at]) => at >= start && at <= end);
    return { count: inside.length, totalMs: Math.round(inside.reduce((sum, [, duration]) => sum + duration, 0)) };
};

/** Mesures d'un essai : pour chaque phase `{ nom: [début, fin] }`, images et tâches longues. */
export const measurePhases = ({ frames, longTasks }, phases) =>
    Object.fromEntries(
        Object.entries(phases).map(([name, [start, end]]) => [
            name,
            { ...frameStats(frames, start, end), longTasks: longTaskStats(longTasks, start, end) },
        ]),
    );

/** Ligne du tableau : médiane des essais pour un processeur et une phase. */
export const summarize = (cpu, phase, runs) => {
    const values = runs.map((run) => run[phase]).filter(Boolean);
    return {
        processeur: cpu,
        phase,
        essais: values.length,
        'images/s': median(values.map((v) => v.fps)),
        'image au 95e centile (ms)': median(values.map((v) => v.p95Ms)),
        'saccades > 33 ms (%)': median(values.map((v) => v.jankPct)),
        'pire image (ms)': median(values.map((v) => v.worstMs)),
        'tâches longues': median(values.map((v) => v.longTasks.count)),
        'tâches longues (ms)': median(values.map((v) => v.longTasks.totalMs)),
    };
};

// Injecté dans la page avant tout script : horodate chaque image et note les tâches longues.
const PAGE_PROBE = `window.__fps = { frames: [], longTasks: [] };
const tick = (t) => { window.__fps.frames.push(t); requestAnimationFrame(tick); };
requestAnimationFrame(tick);
try {
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) window.__fps.longTasks.push([e.startTime, e.duration]);
  }).observe({ type: 'longtask', buffered: true });
} catch (e) { /* navigateur sans longtask : seules les images sont mesurées */ }`;

// Actions du joueur, exécutées dans la page. Chacune renvoie true si elle a trouvé son bouton.
const CLICK_NEXT = `(() => { const b = document.querySelector('button.right-0.z-30'); if (b) b.click(); return !!b; })()`;
// Bouton de combat de la carte la plus proche du centre de l'écran (chaque carte a le sien).
const CLICK_FIGHT = `(() => {
  const middle = window.innerWidth / 2;
  const buttons = [...document.querySelectorAll('button.uppercase.tracking-wider')];
  const distance = (b) => { const r = b.getBoundingClientRect(); return Math.abs(r.left + r.width / 2 - middle); };
  const best = buttons.sort((a, b) => distance(a) - distance(b))[0];
  if (best) best.click();
  return !!best;
})()`;
// Le cadre du combat (BattleFrame) couvre l'écran.
const IN_BATTLE = `!!document.querySelector('div.fixed.inset-0.z-50')`;
const MAIN_SHOWN = `[...document.querySelectorAll('h1')].some((h) => /Level Up/.test(h.textContent))`;

/** Un essai : ouvre le jeu, attend l'écran principal, joue les trois phases, renvoie leurs mesures. */
const measureOnce = async (port, url, cpu) => {
    const tab = await openTab(port);
    const evaluate = async (expression) =>
        (await tab.send('Runtime.evaluate', { expression, returnByValue: true })).result.value;
    await tab.send('Page.enable');
    await tab.send('Runtime.enable');
    await tab.send('Emulation.setDeviceMetricsOverride', {
        width: 1280,
        height: 800,
        deviceScaleFactor: 1,
        mobile: false,
    });
    await tab.send('Page.addScriptToEvaluateOnNewDocument', { source: PAGE_PROBE });
    await tab.send('Page.navigate', { url });
    for (let waited = 0; waited < PAGE_TIMEOUT_MS && !(await evaluate(MAIN_SHOWN)); waited += 100) await sleep(100);
    if (!(await evaluate(MAIN_SHOWN))) throw new Error('écran principal non affiché');
    await sleep(1500); // fin du chargement des images
    await tab.send('Emulation.setCPUThrottlingRate', { rate: cpu.rate });
    const now = () => evaluate('performance.now()');
    const phases = {};
    let start = await now();
    await sleep(3000);
    phases.repos = [start, await now()];
    start = await now();
    for (let i = 0; i < 7; i++) {
        if (!(await evaluate(CLICK_NEXT))) throw new Error('flèche du carrousel introuvable');
        await sleep(600); // la rotation dure 500 ms
    }
    phases.carrousel = [start, await now()];
    if (!(await evaluate(CLICK_FIGHT))) throw new Error('bouton de combat introuvable');
    await sleep(300);
    if (!(await evaluate(IN_BATTLE))) throw new Error('le combat n’a pas démarré');
    start = await now();
    await sleep(4000);
    phases.combat = [start, await now()];
    const recorded = await evaluate('window.__fps');
    tab.close();
    return measurePhases(recorded, phases);
};

const main = async () => {
    const options = parseArgs(process.argv.slice(2));
    const chromePath = findChrome();
    if (!chromePath) throw new Error('Chrome introuvable : installer Google Chrome ou donner CHROME_PATH');
    const page = await servePage(options.url);
    const chrome = await launchChrome(chromePath);
    const all = {};
    try {
        for (const cpu of CPU_PROFILES) {
            all[cpu.name] = [];
            for (let i = 0; i < options.runs; i++) all[cpu.name].push(await measureOnce(chrome.port, page.url, cpu));
        }
    } finally {
        await chrome.stop();
        await page.stop();
    }
    process.stdout.write(`Fluidité de ${page.url} (médiane de ${options.runs} essais, fenêtre 1280 × 800)\n`);
    console.table(CPU_PROFILES.flatMap((cpu) => PHASES.map((phase) => summarize(cpu.name, phase, all[cpu.name]))));
    if (options.json) writeFileSync(options.json, JSON.stringify(all, null, 2));
};

// Lancé directement (npm run perf:fps), pas importé par un test.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    main().catch((error) => {
        console.error(`perf:fps : ${error.message}`);
        process.exit(1);
    });
}

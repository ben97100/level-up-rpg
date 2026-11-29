/**
 * Outil de mesure de la fluidité (D-52), scripts/measure-fps.js : tests des fonctions pures.
 * Le pilotage de Chrome n'est pas testé ici (il faut Chrome) ; il est vérifié en lançant `npm run perf:fps`.
 */
import { describe, it, expect } from 'vitest';
import {
    CPU_PROFILES,
    JANK_MS,
    PHASES,
    frameStats,
    longTaskStats,
    measurePhases,
    percentile,
    summarize,
} from '../../../../scripts/measure-fps.js';

/** Horodatages d'images régulières : `count` images espacées de `gap` ms à partir de `start`. */
const frames = (count, gap, start = 0) => Array.from({ length: count }, (_, i) => start + i * gap);

describe('profils et phases', () => {
    it('processeur normal puis ralenti 4 fois ; trois phases dans l’ordre du parcours', () => {
        expect(CPU_PROFILES.map((p) => p.rate)).toEqual([1, 4]);
        expect(PHASES).toEqual(['repos', 'carrousel', 'combat']);
    });

    it('une saccade est une image de plus de 2 images à 60 Hz (33,3 ms)', () => {
        expect(JANK_MS).toBeCloseTo(33.33, 2);
    });
});

describe('percentile', () => {
    it('par rang, sur une copie triée (la liste reçue ne bouge pas)', () => {
        const values = [40, 10, 30, 20];
        expect(percentile(values, 50)).toBe(20);
        expect(percentile(values, 95)).toBe(40);
        expect(percentile(values, 0)).toBe(10);
        expect(values).toEqual([40, 10, 30, 20]);
    });

    it('liste vide : null', () => {
        expect(percentile([], 95)).toBeNull();
    });
});

describe('frameStats', () => {
    it('images régulières à 60 Hz : 60 images/s, aucune saccade', () => {
        expect(frameStats(frames(61, 1000 / 60), 0, 1000)).toEqual({ fps: 60, p95Ms: 17, jankPct: 0, worstMs: 17 });
    });

    it('compte les saccades (> 33,3 ms) et la pire image', () => {
        // 9 images de 16 ms puis une de 50 ms : 10 écarts, 1 saccade.
        const times = [...frames(10, 16), 144 + 50];
        expect(frameStats(times, 0, 1000)).toEqual({ fps: 52, p95Ms: 50, jankPct: 10, worstMs: 50 });
    });

    it('ne garde que les images de la phase (bornes comprises)', () => {
        const times = [...frames(5, 100, 0), ...frames(11, 10, 1000)]; // phase lente puis phase rapide
        expect(frameStats(times, 1000, 1100).fps).toBe(100);
    });

    it('moins de deux images dans la phase : tout à null', () => {
        const empty = { fps: null, p95Ms: null, jankPct: null, worstMs: null };
        expect(frameStats([], 0, 1000)).toEqual(empty);
        expect(frameStats([500], 0, 1000)).toEqual(empty);
    });
});

describe('longTaskStats', () => {
    it('tâches qui commencent dans la phase : nombre et durée totale arrondie', () => {
        const tasks = [
            [50, 60.4],
            [500, 120.3],
            [1500, 80],
        ];
        expect(longTaskStats(tasks, 0, 1000)).toEqual({ count: 2, totalMs: 181 });
        expect(longTaskStats([], 0, 1000)).toEqual({ count: 0, totalMs: 0 });
    });
});

describe('measurePhases', () => {
    it('une entrée par phase, avec images et tâches longues de sa fenêtre', () => {
        const recorded = { frames: [...frames(11, 100, 0), ...frames(11, 10, 2000)], longTasks: [[2050, 70]] };
        const result = measurePhases(recorded, { repos: [0, 1000], combat: [2000, 2100] });
        expect(Object.keys(result)).toEqual(['repos', 'combat']);
        expect(result.repos.fps).toBe(10);
        expect(result.repos.longTasks).toEqual({ count: 0, totalMs: 0 });
        expect(result.combat.fps).toBe(100);
        expect(result.combat.longTasks).toEqual({ count: 1, totalMs: 70 });
    });
});

describe('summarize', () => {
    const phase = (fps, jankPct, count) => ({
        fps,
        p95Ms: 20,
        jankPct,
        worstMs: 40,
        longTasks: { count, totalMs: count * 60 },
    });

    it('médiane de chaque mesure sur les essais', () => {
        const runs = [{ combat: phase(40, 15, 0) }, { combat: phase(50, 5, 2) }, { combat: phase(45, 10, 1) }];
        expect(summarize('processeur normal', 'combat', runs)).toEqual({
            processeur: 'processeur normal',
            phase: 'combat',
            essais: 3,
            'images/s': 45,
            'image au 95e centile (ms)': 20,
            'saccades > 33 ms (%)': 10,
            'pire image (ms)': 40,
            'tâches longues': 1,
            'tâches longues (ms)': 60,
        });
    });

    it('un essai sans cette phase est ignoré', () => {
        const summary = summarize('processeur ÷4', 'repos', [{ repos: phase(60, 0, 0) }, {}]);
        expect(summary.essais).toBe(1);
        expect(summary['images/s']).toBe(60);
    });
});

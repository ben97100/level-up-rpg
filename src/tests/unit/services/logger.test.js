/**
 * Tests unitaires du journal central src/services/logger.js (D-17).
 * Sortie et horloge factices : rien dans la vraie console.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { createLogger, logger, getRecentLogs, LEVELS } from '../../../services/logger';

const fakeSink = () => Object.fromEntries(LEVELS.map((level) => [level, vi.fn()]));
const fakeClock = (start = 1000) => {
    let t = start;
    return { now: () => t++ };
};

afterEach(() => {
    vi.restoreAllMocks();
    logger.clear();
});

describe('createLogger : écrire', () => {
    it.each(LEVELS)('%s : écrit dans la sortie au même niveau, avec les mêmes arguments', (level) => {
        const sink = fakeSink();
        const err = new Error('x');
        createLogger({ sink })[level]('[Test]', 42, err);
        expect(sink[level]).toHaveBeenCalledWith('[Test]', 42, err);
        LEVELS.filter((other) => other !== level).forEach((other) => expect(sink[other]).not.toHaveBeenCalled());
    });
});

describe('createLogger : garder en mémoire', () => {
    it('chaque message : niveau, texte et heure, du plus ancien au plus récent', () => {
        const log = createLogger({ sink: fakeSink(), clock: fakeClock() });
        log.warn('a');
        log.error('b');
        expect(log.getRecentLogs()).toEqual([
            { level: 'warn', message: 'a', time: 1000 },
            { level: 'error', message: 'b', time: 1001 },
        ]);
    });

    it.each([
        ['texte et nombre', ['Score :', 3], 'Score : 3'],
        ['erreur : nom et message', ['Échec :', new TypeError('boum')], 'Échec : TypeError: boum'],
        ['objet : JSON', [{ a: 1 }], '{"a":1}'],
        ['booléen', [false], 'false'],
        ['undefined', [undefined], 'undefined'],
    ])('texte gardé (%s)', (_label, args, message) => {
        const log = createLogger({ sink: fakeSink() });
        log.log(...args);
        expect(log.getRecentLogs()[0].message).toBe(message);
    });

    it('objet circulaire : gardé sans planter', () => {
        const loop = {};
        loop.self = loop;
        const log = createLogger({ sink: fakeSink() });
        expect(() => log.log(loop)).not.toThrow();
        expect(log.getRecentLogs()[0].message).toBe('[object Object]');
    });

    it('ne garde que les `max` derniers', () => {
        const log = createLogger({ sink: fakeSink(), max: 2 });
        ['1', '2', '3'].forEach((m) => log.log(m));
        expect(log.getRecentLogs().map((e) => e.message)).toEqual(['2', '3']);
    });

    it('getRecentLogs renvoie une copie : la modifier ne change pas le journal', () => {
        const log = createLogger({ sink: fakeSink() });
        log.log('a');
        log.getRecentLogs()[0].message = 'changé';
        log.getRecentLogs().push({});
        expect(log.getRecentLogs()).toEqual([expect.objectContaining({ message: 'a' })]);
    });

    it('clear vide la mémoire', () => {
        const log = createLogger({ sink: fakeSink() });
        log.log('a');
        log.clear();
        expect(log.getRecentLogs()).toEqual([]);
    });
});

describe('journal par défaut', () => {
    it('écrit dans la vraie console (lue au moment de l’appel) et garde le message', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        logger.warn('[Test] attention');
        expect(warn).toHaveBeenCalledWith('[Test] attention');
        expect(getRecentLogs()).toEqual([expect.objectContaining({ level: 'warn', message: '[Test] attention' })]);
        expect(typeof getRecentLogs()[0].time).toBe('number');
    });
});

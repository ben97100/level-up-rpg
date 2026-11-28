/**
 * Tests unitaires de l'horloge injectable (D-13).
 * Ce ne sont pas des tests de caractérisation : clock.js est un nouveau module.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { systemClock, toDayKey } from '../../../lib/clock';

afterEach(() => vi.useRealTimers());

describe('systemClock', () => {
    it("renvoie l'heure réelle en millisecondes", () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date('2026-11-17T12:00:00Z'));
        expect(systemClock.now()).toBe(new Date('2026-11-17T12:00:00Z').getTime());
    });

    it('avance avec le temps', () => {
        vi.useFakeTimers();
        vi.setSystemTime(0);
        const before = systemClock.now();
        vi.advanceTimersByTime(1000);
        expect(systemClock.now() - before).toBe(1000);
    });
});

describe('toDayKey', () => {
    it('donne la date au format AAAA-MM-JJ', () => {
        expect(toDayKey(new Date('2026-11-17T12:00:00Z').getTime())).toBe('2026-11-17');
    });

    it('complète le mois et le jour avec un zéro', () => {
        expect(toDayKey(new Date('2026-01-05T08:00:00Z').getTime())).toBe('2026-01-05');
    });

    it("utilise l'UTC, pas l'heure locale (1 h du matin à La Réunion = veille)", () => {
        expect(toDayKey(new Date('2026-11-18T01:00:00+04:00').getTime())).toBe('2026-11-17');
    });

    it('fonctionne avec une fausse horloge injectée', () => {
        const fakeClock = { now: () => new Date('2026-12-25T10:00:00Z').getTime() };
        expect(toDayKey(fakeClock.now())).toBe('2026-12-25');
    });
});

/**
 * Règles du Phantom (D-15), src/domain/phantom.js : tests unitaires des fonctions pures.
 * Tests classiques du nouveau code, pas de la caractérisation.
 */
import { describe, it, expect, vi } from 'vitest';
import {
    FLIGHT_DURATION_MS,
    MAX_COOLDOWN_MS,
    MIN_COOLDOWN_MS,
    isUnreadableSpawn,
    nextSpawnDelay,
    readLastSpawn,
    startsFromLeft,
} from '../../../domain/phantom';

const MINUTE = 60 * 1000;
const NOW = 1_000_000_000;

describe('constantes du Phantom', () => {
    it('5 à 10 minutes entre deux apparitions, 8 s de vol', () => {
        expect(MIN_COOLDOWN_MS).toBe(5 * MINUTE);
        expect(MAX_COOLDOWN_MS).toBe(10 * MINUTE);
        expect(FLIGHT_DURATION_MS).toBe(8000);
    });
});

describe('readLastSpawn', () => {
    it('jamais apparu (null ou vide) : 0', () => {
        expect(readLastSpawn(null)).toBe(0);
        expect(readLastSpawn('')).toBe(0);
    });

    it('lit l’heure sauvegardée', () => {
        expect(readLastSpawn('1763380800000')).toBe(1763380800000);
    });

    it('texte illisible : 0, comme « jamais apparu » (D-33)', () => {
        expect(readLastSpawn('abc')).toBe(0);
    });
});

describe('isUnreadableSpawn (D-33)', () => {
    it('texte présent qui n’est pas un nombre : illisible', () => {
        expect(isUnreadableSpawn('abc')).toBe(true);
    });

    it('absent, vide ou nombre : lisible', () => {
        expect(isUnreadableSpawn(null)).toBe(false);
        expect(isUnreadableSpawn('')).toBe(false);
        expect(isUnreadableSpawn('1763380800000')).toBe(false);
    });
});

describe('nextSpawnDelay', () => {
    it('attente écoulée : seulement le hasard (0 à 5 minutes)', () => {
        expect(nextSpawnDelay({ now: NOW, lastSpawn: 0, random: () => 0 })).toBe(0);
        expect(nextSpawnDelay({ now: NOW, lastSpawn: 0, random: () => 0.5 })).toBe(2.5 * MINUTE);
    });

    it('apparu il y a exactement 5 minutes : attente écoulée', () => {
        expect(nextSpawnDelay({ now: NOW, lastSpawn: NOW - 5 * MINUTE, random: () => 0.2 })).toBe(1 * MINUTE);
    });

    it('apparu il y a 1 minute : la fin des 5 minutes, plus le hasard', () => {
        expect(nextSpawnDelay({ now: NOW, lastSpawn: NOW - MINUTE, random: () => 0 })).toBe(4 * MINUTE);
        expect(nextSpawnDelay({ now: NOW, lastSpawn: NOW - MINUTE, random: () => 0.5 })).toBe(6.5 * MINUTE);
    });

    it('tire le hasard une seule fois', () => {
        const random = vi.fn(() => 0.5);
        nextSpawnDelay({ now: NOW, lastSpawn: NOW - MINUTE, random });
        expect(random).toHaveBeenCalledTimes(1);
    });
});

describe('startsFromLeft', () => {
    it('plus de 0.5 : part de la gauche ; 0.5 ou moins : de la droite', () => {
        expect(startsFromLeft(() => 0.9)).toBe(true);
        expect(startsFromLeft(() => 0.5)).toBe(false);
        expect(startsFromLeft(() => 0)).toBe(false);
    });
});

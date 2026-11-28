/**
 * Caractérisation de l'événement Phantom (D-13). Ces tests figent le calcul du délai
 * d'apparition et l'heure enregistrée, avant de rendre l'horloge injectable.
 * L'heure est fixée avec les faux timers de Vitest ; le hasard (D-12) est fixé à 0.
 * Ils ne doivent pas être modifiés pendant le refactoring.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act, cleanup } from '@testing-library/react';
import PhantomEvent from '../../../components/app/PhantomEvent';

const T0 = new Date('2026-11-17T12:00:00Z').getTime();
const MINUTE = 60 * 1000;
const COOLDOWN_KEY = 'phantomEvent_lastSpawn_v1';

const renderPhantom = () => render(<PhantomEvent battlingSkillId={null} onAwardLevel={vi.fn()} />);
const phantomVisible = () => screen.queryByAltText('Phantom') !== null;
const advance = (ms) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(T0);
    vi.spyOn(Math, 'random').mockReturnValue(0);
});

afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
});

describe('PhantomEvent : délai et heure enregistrée (caractérisation)', () => {
    it("sans apparition précédente, apparaît tout de suite et enregistre l'heure", () => {
        renderPhantom();
        expect(phantomVisible()).toBe(false);

        advance(0);

        expect(phantomVisible()).toBe(true);
        expect(localStorage.getItem(COOLDOWN_KEY)).toBe(String(T0));
    });

    it('apparu il y a 1 minute : attend la fin des 5 minutes (4 minutes), pas avant', () => {
        localStorage.setItem(COOLDOWN_KEY, String(T0 - MINUTE));
        renderPhantom();

        advance(4 * MINUTE - 1);
        expect(phantomVisible()).toBe(false);

        advance(1);
        expect(phantomVisible()).toBe(true);
        expect(localStorage.getItem(COOLDOWN_KEY)).toBe(String(T0 + 4 * MINUTE));
    });

    it("le hasard ajoute jusqu'à 5 minutes de plus (Math.random = 0.5 -> 2 min 30)", () => {
        Math.random.mockReturnValue(0.5);
        renderPhantom();

        advance(2.5 * MINUTE - 1);
        expect(phantomVisible()).toBe(false);

        advance(1);
        expect(phantomVisible()).toBe(true);
    });

    it("après son vol de 8 s, disparaît et ne revient que 5 minutes après l'apparition", () => {
        renderPhantom();
        advance(0); // apparition à T0

        advance(8000);
        expect(phantomVisible()).toBe(false);

        advance(5 * MINUTE - 8000 - 1);
        expect(phantomVisible()).toBe(false);

        advance(1);
        expect(phantomVisible()).toBe(true);
        expect(localStorage.getItem(COOLDOWN_KEY)).toBe(String(T0 + 5 * MINUTE));
    });
});

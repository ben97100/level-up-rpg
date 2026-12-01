/**
 * Caractérisation de l'enregistrement de la date de connexion (D-13), dans App.jsx.
 * Sert au succès « Dedicated » (jouer 3 jours différents).
 * Seule la date est simulée (toFake: ['Date']) : les autres timers du jeu restent réels.
 * Ces tests ne doivent pas être modifiés pendant le refactoring.
 */
import process from 'node:process';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import App from '../../../app/App';

const loginDates = () => JSON.parse(localStorage.getItem('heroSkills_v23_p1')).stats.loginDates;
const seedLoginDates = (dates) =>
    localStorage.setItem(
        'heroSkills_v23_p1',
        JSON.stringify({ skills: {}, theme: 'minecraft', stats: { loginDates: dates } }),
    );

beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-17T12:00:00Z'));
});

afterEach(() => {
    cleanup();
    vi.useRealTimers();
});

describe('date de connexion (caractérisation)', () => {
    it('enregistre la date du jour au format AAAA-MM-JJ au premier démarrage', () => {
        render(<App />);
        expect(loginDates()).toEqual(['2026-11-17']);
    });

    it('ajoute la date du jour à la suite des jours précédents', () => {
        seedLoginDates(['2026-11-15', '2026-11-16']);
        render(<App />);
        expect(loginDates()).toEqual(['2026-11-15', '2026-11-16', '2026-11-17']);
    });

    it("n'ajoute pas de doublon si la date du jour est déjà enregistrée", () => {
        seedLoginDates(['2026-11-17']);
        render(<App />);
        expect(loginDates()).toEqual(['2026-11-17']);
    });

    it("D-81 : la date est celle de l'heure locale (1 h du matin à La Réunion = ce jour-là)", () => {
        const previousTz = process.env.TZ;
        process.env.TZ = 'Indian/Reunion';
        try {
            // 18 novembre 01:00 à La Réunion (UTC+4) = 17 novembre 21:00 UTC.
            vi.setSystemTime(new Date('2026-11-18T01:00:00+04:00'));
            render(<App />);
            expect(loginDates()).toEqual(['2026-11-18']);
        } finally {
            if (previousTz === undefined) delete process.env.TZ;
            else process.env.TZ = previousTz;
        }
    });
});

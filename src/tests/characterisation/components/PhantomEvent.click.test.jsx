/**
 * Caractérisation D-15 : complète PhantomEvent.test.jsx avant d'extraire les règles du Phantom vers le domaine.
 * - le clic : prise comptée, niveau gagné seulement en combat, double clic ignoré, disparition après 200 ms,
 *   retour 5 minutes après l'apparition ;
 * - la limite exacte des 5 minutes ;
 * - une valeur sauvegardée illisible.
 * Fichier à part : le son est remplacé ici, sans toucher à l'environnement des tests existants.
 * Ils ne doivent pas être modifiés pendant le refactoring.
 * D-33 (correctif, avec accord) : le test de la valeur illisible figeait une apparition immédiate quel que soit
 * le hasard ; il attend désormais le comportement corrigé (traitée comme « jamais apparu », avertissement écrit).
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act, cleanup, fireEvent } from '@testing-library/react';
import PhantomEvent from '../../../components/app/PhantomEvent';
import { playSuccessfulHit } from '../../../services/soundManager';

vi.mock('../../../services/soundManager', () => ({ playSuccessfulHit: vi.fn() }));

const T0 = new Date('2026-11-17T12:00:00Z').getTime();
const MINUTE = 60 * 1000;
const COOLDOWN_KEY = 'phantomEvent_lastSpawn_v1';

const phantom = () => screen.queryByAltText('Phantom');
const advance = (ms) => act(() => vi.advanceTimersByTime(ms));
const clickPhantom = () => fireEvent.click(phantom());

/** Affiche le Phantom avec le hasard à 0 et des espions ; `caught: false` n'envoie pas `onPhantomCaught`. */
const renderPhantom = ({ skill = null, random = () => 0, caught = true } = {}) => {
    const onAwardLevel = vi.fn();
    const onPhantomCaught = caught ? vi.fn() : undefined;
    render(
        <PhantomEvent
            battlingSkillId={skill}
            onAwardLevel={onAwardLevel}
            onPhantomCaught={onPhantomCaught}
            random={random}
        />,
    );
    return { onAwardLevel, onPhantomCaught };
};

beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(T0);
    playSuccessfulHit.mockClear();
});

afterEach(() => {
    cleanup();
    vi.useRealTimers();
});

describe('PhantomEvent : clic, récompenses (caractérisation)', () => {
    it('en combat : son, prise comptée, un niveau pour la compétence en combat, « +1 Level! »', () => {
        const { onAwardLevel, onPhantomCaught } = renderPhantom({ skill: 'math' });
        advance(0);

        clickPhantom();

        expect(playSuccessfulHit).toHaveBeenCalledTimes(1);
        expect(onPhantomCaught).toHaveBeenCalledTimes(1);
        expect(onAwardLevel).toHaveBeenCalledTimes(1);
        expect(onAwardLevel).toHaveBeenCalledWith('math');
        expect(screen.getByText('+1 Level!')).toBeTruthy();
    });

    it('hors combat : prise comptée, aucun niveau donné', () => {
        const { onAwardLevel, onPhantomCaught } = renderPhantom();
        advance(0);

        clickPhantom();

        expect(onPhantomCaught).toHaveBeenCalledTimes(1);
        expect(onAwardLevel).not.toHaveBeenCalled();
    });

    it('sans onPhantomCaught : le clic ne plante pas', () => {
        renderPhantom({ caught: false });
        advance(0);

        expect(() => clickPhantom()).not.toThrow();
        expect(playSuccessfulHit).toHaveBeenCalledTimes(1);
    });

    it('un deuxième clic est ignoré', () => {
        const { onAwardLevel, onPhantomCaught } = renderPhantom({ skill: 'reading' });
        advance(0);

        clickPhantom();
        clickPhantom();

        expect(playSuccessfulHit).toHaveBeenCalledTimes(1);
        expect(onPhantomCaught).toHaveBeenCalledTimes(1);
        expect(onAwardLevel).toHaveBeenCalledTimes(1);
    });
});

describe('PhantomEvent : clic, disparition et retour (caractérisation)', () => {
    it("disparaît 200 ms après le clic, puis revient 5 minutes après l'apparition", () => {
        renderPhantom();
        advance(0); // apparition à T0
        clickPhantom();

        advance(199);
        expect(phantom()).not.toBeNull();
        advance(1);
        expect(phantom()).toBeNull();

        advance(5 * MINUTE - 200 - 1);
        expect(phantom()).toBeNull();
        advance(1);
        expect(phantom()).not.toBeNull();
        expect(localStorage.getItem(COOLDOWN_KEY)).toBe(String(T0 + 5 * MINUTE));
    });

    it('cliqué, le Phantom ne revient pas à la fin de son vol de 8 s', () => {
        renderPhantom();
        advance(0);
        clickPhantom();
        advance(200);

        advance(8000 - 200);
        expect(phantom()).toBeNull();
        expect(localStorage.getItem(COOLDOWN_KEY)).toBe(String(T0));
    });
});

describe('PhantomEvent : délai, cas limites (caractérisation)', () => {
    it('apparu il y a exactement 5 minutes : seul le hasard compte (0.5 -> 2 min 30)', () => {
        localStorage.setItem(COOLDOWN_KEY, String(T0 - 5 * MINUTE));
        renderPhantom({ random: () => 0.5 });

        advance(2.5 * MINUTE - 1);
        expect(phantom()).toBeNull();
        advance(1);
        expect(phantom()).not.toBeNull();
    });

    it('valeur sauvegardée illisible : traitée comme « jamais apparu » (0.5 -> 2 min 30), avec un avertissement (D-33)', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        localStorage.setItem(COOLDOWN_KEY, 'abc');
        renderPhantom({ random: () => 0.5 });

        advance(2.5 * MINUTE - 1);
        expect(phantom()).toBeNull();
        advance(1);
        expect(phantom()).not.toBeNull();
        expect(localStorage.getItem(COOLDOWN_KEY)).toBe(String(T0 + 2.5 * MINUTE));
        expect(warn).toHaveBeenCalledWith(expect.stringMatching(/illisible.*« abc »/));
        warn.mockRestore();
    });
});

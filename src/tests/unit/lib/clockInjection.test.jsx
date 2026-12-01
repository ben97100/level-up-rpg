/**
 * Injection de l'horloge (D-13) : une fausse horloge passée en paramètre est bien utilisée,
 * sans faux timers sur Date. Tests classiques du nouveau code, pas de la caractérisation.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, cleanup, act } from '@testing-library/react';
import PhantomEvent from '../../../components/app/PhantomEvent';
import { recordLoginDate } from '../../../domain/achievementUtils';

const fakeClockAt = (iso) => ({ now: () => new Date(iso).getTime() });

describe('recordLoginDate avec une horloge injectée', () => {
    it("utilise la date de l'horloge passée en paramètre", () => {
        expect(recordLoginDate([], fakeClockAt('2030-02-01T09:00:00Z'))).toEqual(['2030-02-01']);
    });

    it('renvoie le même tableau si la date est déjà enregistrée', () => {
        const dates = ['2030-02-01'];
        expect(recordLoginDate(dates, fakeClockAt('2030-02-01T12:00:00Z'))).toBe(dates); // midi : même jour partout
    });
});

describe('PhantomEvent avec une horloge injectée', () => {
    beforeEach(() => {
        localStorage.clear();
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }); // Date reste réelle
        vi.spyOn(Math, 'random').mockReturnValue(0);
    });

    afterEach(() => {
        cleanup();
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it("enregistre l'heure de l'horloge injectée, pas l'heure réelle", () => {
        const clock = fakeClockAt('2030-02-01T09:00:00Z');
        render(<PhantomEvent battlingSkillId={null} onAwardLevel={vi.fn()} clock={clock} />);

        act(() => vi.advanceTimersByTime(0));

        expect(localStorage.getItem('phantomEvent_lastSpawn_v1')).toBe(String(clock.now()));
    });

    it("calcule le délai depuis l'heure de l'horloge injectée", () => {
        const clock = fakeClockAt('2030-02-01T09:00:00Z');
        // Dernière apparition 2 minutes avant l'heure de l'horloge : il reste 3 minutes.
        localStorage.setItem('phantomEvent_lastSpawn_v1', String(clock.now() - 2 * 60 * 1000));
        const { container } = render(<PhantomEvent battlingSkillId={null} onAwardLevel={vi.fn()} clock={clock} />);

        act(() => vi.advanceTimersByTime(3 * 60 * 1000 - 1));
        expect(container.querySelector('img')).toBeNull();

        act(() => vi.advanceTimersByTime(1));
        expect(container.querySelector('img')).not.toBeNull();
    });
});

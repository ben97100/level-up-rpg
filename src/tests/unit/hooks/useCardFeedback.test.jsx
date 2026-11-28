/**
 * Tests unitaires de src/hooks/game/useCardFeedback.js (D-06).
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { useState } from 'react';
import { renderHook, act } from '@testing-library/react';
import {
    useTemporaryFlag,
    useResetOnChange,
    useHitFlash,
    useReadingWrongFlash,
} from '../../../hooks/game/useCardFeedback';

const wait = (ms) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }));
afterEach(() => vi.useRealTimers());

describe('useTemporaryFlag', () => {
    it('vrai pendant la durée ; un 2e raise ne prolonge pas ; minuterie nettoyée à la fin', () => {
        const { result, unmount } = renderHook(() => useTemporaryFlag(100));
        act(() => result.current[1]());
        expect(result.current[0]).toBe(true);
        wait(50);
        act(() => result.current[1]());
        wait(50);
        expect(result.current[0]).toBe(false);
        act(() => result.current[1]());
        unmount(); // pas d'erreur : la minuterie est annulée
        wait(100);
    });
});

describe('useResetOnChange', () => {
    it('appelle reset quand la valeur change, pas sinon', () => {
        const reset = vi.fn();
        const { rerender } = renderHook(({ value }) => useResetOnChange(value, reset), {
            initialProps: { value: 'a' },
        });
        rerender({ value: 'a' });
        expect(reset).not.toHaveBeenCalled();
        rerender({ value: 'b' });
        expect(reset).toHaveBeenCalledTimes(1);
    });

    it('peut vider un état du même composant', () => {
        const { result, rerender } = renderHook(
            ({ value }) => {
                const [text, setText] = useState('x');
                useResetOnChange(value, () => setText(''));
                return text;
            },
            { initialProps: { value: 1 } },
        );
        expect(result.current).toBe('x');
        rerender({ value: 2 });
        expect(result.current).toBe('');
    });
});

describe('useHitFlash', () => {
    it('vrai 400 ms quand le compte augmente ; pas quand il baisse', () => {
        const { result, rerender } = renderHook(({ count }) => useHitFlash(count), { initialProps: { count: 0 } });
        expect(result.current).toBe(false);
        rerender({ count: 1 });
        expect(result.current).toBe(true);
        wait(400);
        expect(result.current).toBe(false);
        rerender({ count: 0 });
        expect(result.current).toBe(false);
    });
});

describe('useReadingWrongFlash', () => {
    const setup = (initial) =>
        renderHook((props) => useReadingWrongFlash(props), {
            initialProps: { enabled: true, spokenText: '', answer: 'CAT', ...initial },
        });

    it('nouveau mot faux : vrai 500 ms ; bon mot, texte du micro, désactivé : rien', () => {
        const { result, rerender } = setup();
        rerender({ enabled: true, spokenText: 'DOG', answer: 'CAT' });
        expect(result.current).toBe(true);
        wait(500);
        rerender({ enabled: true, spokenText: 'CAT', answer: 'CAT' });
        rerender({ enabled: true, spokenText: 'Mic Off', answer: 'CAT' });
        rerender({ enabled: false, spokenText: 'PIG', answer: 'CAT' });
        expect(result.current).toBe(false);
    });

    it('même mot répété : pas de nouveau tremblement', () => {
        const { result, rerender } = setup({ spokenText: 'DOG' });
        wait(500);
        rerender({ enabled: true, spokenText: 'DOG', answer: 'CAT' });
        expect(result.current).toBe(false);
    });
});

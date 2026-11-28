/**
 * Tests unitaires de src/hooks/app/useParentalCheck.js (D-06 étape 4).
 */
import { describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useParentalCheck } from '../../../hooks/app/useParentalCheck';

describe('useParentalCheck', () => {
    it('fermée au départ ; open / close ; verified ferme puis valide la tâche', () => {
        const onConfirm = vi.fn();
        const { result } = renderHook(() => useParentalCheck({ onConfirm }));
        expect(result.current.isOpen).toBe(false);
        act(() => result.current.open());
        expect(result.current.isOpen).toBe(true);
        act(() => result.current.close());
        expect(result.current.isOpen).toBe(false);
        expect(onConfirm).not.toHaveBeenCalled();
        act(() => result.current.open());
        act(() => result.current.verified());
        expect(result.current.isOpen).toBe(false);
        expect(onConfirm).toHaveBeenCalledTimes(1);
    });
});

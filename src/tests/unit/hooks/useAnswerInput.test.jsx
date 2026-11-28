/**
 * Tests unitaires de src/hooks/game/useAnswerInput.js (D-06 étape 3).
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useAnswerInput } from '../../../hooks/game/useAnswerInput';

const setup = () => {
    const onCorrect = vi.fn();
    const onWrong = vi.fn();
    const challenge = { answer: '12' };
    const hook = renderHook((props) => useAnswerInput({ onCorrect, onWrong, ...props }), {
        initialProps: { challenge },
    });
    const submit = (typed) => act(() => hook.result.current.submit(typed, '12'));
    return { onCorrect, onWrong, hook, submit, state: () => hook.result.current };
};
const wait = (ms) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }));
afterEach(() => vi.useRealTimers());

describe('useAnswerInput', () => {
    it('saisie incomplète : gardée ; bonne réponse : onCorrect puis champ vidé', () => {
        const { submit, state, onCorrect } = setup();
        submit('1');
        expect(state().value).toBe('1');
        submit('12');
        expect(onCorrect).toHaveBeenCalledWith('12');
        expect(state().value).toBe('');
    });

    it('réponse fausse : onWrong, bloqué 500 ms, puis vidé, focus rendu 10 ms plus tard', () => {
        const { submit, state, onWrong } = setup();
        const focus = vi.fn();
        state().inputRef.current = { focus };
        submit('13');
        expect(onWrong).toHaveBeenCalledTimes(1);
        expect(state()).toMatchObject({ isWrong: true, value: '13' });
        wait(500);
        expect(state()).toMatchObject({ isWrong: false, value: '' });
        wait(10);
        expect(focus).toHaveBeenCalledTimes(1);
    });

    it('focus sans champ affiché : pas d’erreur', () => {
        const { submit } = setup();
        submit('13');
        expect(() => wait(510)).not.toThrow();
    });

    it('nouvelle question : champ vidé', () => {
        const { submit, state, hook } = setup();
        submit('1');
        hook.rerender({ challenge: { answer: '34' } });
        expect(state().value).toBe('');
    });
});

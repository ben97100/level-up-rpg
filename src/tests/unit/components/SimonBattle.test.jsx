/**
 * Adaptateur de combat de Simon (D-62) : un mauvais axolotl joue le son « raté » et, si la fiche du jeu
 * le dit (`wrongAnswerCostsHeart`), prévient le combat avec « WRONG » (un cœur perdu, ou le boss soigné).
 * Hasard fixé à 0 : la séquence est « Pink », « Cyan » est donc faux.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { SimonBattle } from '../../../components/skills/games/battles';

const sounds = () => ({ note: vi.fn(), match: vi.fn(), mismatch: vi.fn(), click: vi.fn() });

const playWrongAxolotl = (rules) => {
    const onMathSubmit = vi.fn();
    const played = sounds();
    render(<SimonBattle difficulty={1} isBattling onMathSubmit={onMathSubmit} sounds={played} rules={rules} />);
    act(() => vi.advanceTimersByTime(5000)); // séquence montrée
    fireEvent.click(document.body.querySelector('img[alt="Cyan"]'));
    return { onMathSubmit, played };
};

beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    vi.spyOn(Math, 'random').mockReturnValue(0);
});

afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
});

describe('SimonBattle : mauvais axolotl (D-62)', () => {
    it('fiche avec wrongAnswerCostsHeart : son « raté » et « WRONG »', () => {
        const { onMathSubmit, played } = playWrongAxolotl({ wrongAnswerCostsHeart: true });
        expect(played.mismatch).toHaveBeenCalledTimes(1);
        expect(onMathSubmit.mock.calls).toEqual([['WRONG']]);
    });

    it('fiche sans wrongAnswerCostsHeart : son « raté » seulement, le combat n’est pas prévenu', () => {
        const { onMathSubmit, played } = playWrongAxolotl({ wrongAnswerCostsHeart: false });
        expect(played.mismatch).toHaveBeenCalledTimes(1);
        expect(onMathSubmit).not.toHaveBeenCalled();
    });
});

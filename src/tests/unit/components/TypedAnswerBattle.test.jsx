/**
 * Jeux à réponse tapée (Maths, Écriture) dans un combat (D-68) : une réponse fausse joue le son « raté » et,
 * si la fiche du jeu le dit (`wrongAnswerCostsHeart`), prévient le combat avec « WRONG » (un cœur perdu).
 * Depuis D-68, Maths et Écriture coûtent un cœur ; la fiche garde le choix pour un futur jeu.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { MathBattle, WritingBattle } from '../../../components/skills/games/battles';
import { gameRules } from '../../../domain/games';

afterEach(cleanup);

const typeWrong = (Battle, challenge, typed, rules) => {
    const onMathSubmit = vi.fn();
    const sounds = { mismatch: vi.fn() };
    const { container } = render(
        <Battle challenge={challenge} onMathSubmit={onMathSubmit} sounds={sounds} rules={rules} />,
    );
    fireEvent.change(container.querySelector('input'), { target: { value: typed } });
    return { onMathSubmit, sounds };
};

describe('réponse tapée fausse (D-68)', () => {
    it.each([
        ['Maths', MathBattle, { type: 'math', question: '2 + 2', answer: '4' }, '5', 'math'],
        ['Écriture', WritingBattle, { type: 'writing', question: 'Spell it!', answer: 'CAT' }, 'CAX', 'writing'],
    ])('%s : son « raté » et « WRONG » (fiche du jeu)', (_, Battle, challenge, typed, id) => {
        const { onMathSubmit, sounds } = typeWrong(Battle, challenge, typed, gameRules(id));
        expect(sounds.mismatch).toHaveBeenCalledTimes(1);
        expect(onMathSubmit.mock.calls).toEqual([['WRONG']]);
    });

    it('fiche sans wrongAnswerCostsHeart : son « raté » seulement', () => {
        const challenge = { type: 'writing', question: 'Spell it!', answer: 'CAT' };
        const { onMathSubmit, sounds } = typeWrong(WritingBattle, challenge, 'CAX', { wrongAnswerCostsHeart: false });
        expect(sounds.mismatch).toHaveBeenCalledTimes(1);
        expect(onMathSubmit).not.toHaveBeenCalled();
    });
});

/**
 * Tests unitaires de TriviaGame et de TriviaBattle (D-43) : réserve, sons et victoire injectés, minuteries simulées.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import TriviaGame from '../../../components/skills/games/TriviaGame';
import { TriviaBattle } from '../../../components/skills/games/battles';
import { I18nContext } from '../../../i18n/context';
import { WIN_DELAY } from '../../../hooks/game/useTriviaGame';

afterEach(() => {
    cleanup();
    vi.useRealTimers();
});

const q = (n, source = 'fallback') => ({
    question: `Question ${n} ?`,
    correct: `Bonne ${n}`,
    answers: [`Bonne ${n}`, `Fausse ${n}a`, `Fausse ${n}b`, `Fausse ${n}c`],
    source,
});
const idle = { correctChoice: null, wrongChoices: [], locked: false, choose: vi.fn() };

describe('TriviaGame : affichage', () => {
    it('la question et ses 4 réponses, en texte', () => {
        render(<TriviaGame question={q(1)} game={idle} />);
        expect(screen.getByText('Question 1 ?')).toBeTruthy();
        expect(screen.getAllByRole('button')).toHaveLength(4);
    });

    it('un texte venu de l’API n’est jamais interprété comme du HTML', () => {
        const hostile = { ...q(1), question: '<img src=x onerror=alert(1)>', answers: ['<b>gras</b>', 'b', 'c', 'd'] };
        const { container } = render(<TriviaGame question={hostile} game={idle} />);
        expect(container.querySelector('img')).toBeNull();
        expect(container.querySelector('b')).toBeNull();
        expect(screen.getByText('<b>gras</b>')).toBeTruthy();
    });

    it('un clic transmet la réponse choisie', () => {
        const choose = vi.fn();
        render(<TriviaGame question={q(1)} game={{ ...idle, choose }} />);
        fireEvent.click(screen.getByText('Fausse 1a'));
        expect(choose).toHaveBeenCalledWith('Fausse 1a');
    });

    it('bonne réponse en vert, mauvaise grisée et désactivée, tout bloqué pendant le délai', () => {
        render(
            <TriviaGame
                question={q(1)}
                game={{ ...idle, correctChoice: 'Bonne 1', wrongChoices: ['Fausse 1a'], locked: true }}
            />,
        );
        expect(screen.getByText('Bonne 1').className).toContain('bg-green-700');
        expect(screen.getByText('Fausse 1a').className).toContain('line-through');
        screen.getAllByRole('button').forEach((button) => expect(button.disabled).toBe(true));
    });

    it('la source des questions de l’API est citée (anglais, puis français) ; pas pour la banque de secours', () => {
        const { rerender } = render(<TriviaGame question={q(1, 'api')} game={idle} />);
        expect(screen.getByText('Questions: Open Trivia DB (CC BY-SA 4.0)')).toBeTruthy();
        rerender(<TriviaGame question={q(1)} game={idle} />);
        expect(screen.queryByText(/Open Trivia DB/)).toBeNull();
        rerender(
            <I18nContext.Provider value={{ language: 'fr', setLanguage: () => {} }}>
                <TriviaGame question={q(1, 'api')} game={idle} />
            </I18nContext.Provider>,
        );
        expect(screen.getByText('Questions : Open Trivia DB (CC BY-SA 4.0)')).toBeTruthy();
    });
});

describe('TriviaBattle : le jeu dans un combat', () => {
    const setup = (language = 'en') => {
        const pool = { next: vi.fn(({ difficulty }) => q(difficulty * 100 + pool.next.mock.calls.length)) };
        const onMathSubmit = vi.fn();
        const sounds = { match: vi.fn(), mismatch: vi.fn() };
        render(
            <I18nContext.Provider value={{ language, setLanguage: () => {} }}>
                <TriviaBattle difficulty={3} onMathSubmit={onMathSubmit} sounds={sounds} pool={pool} />
            </I18nContext.Provider>,
        );
        return { pool, onMathSubmit, sounds };
    };

    it('première question de la réserve, avec la difficulté et la langue du joueur', () => {
        const { pool } = setup('fr');
        expect(pool.next).toHaveBeenCalledWith({ difficulty: 3, language: 'fr' });
        expect(screen.getByText('Question 301 ?')).toBeTruthy();
    });

    it('bonne réponse : victoire après le délai, puis la question suivante, sans rien garder de la précédente', () => {
        vi.useFakeTimers();
        const { pool, onMathSubmit, sounds } = setup();
        fireEvent.click(screen.getByText('Bonne 301'));
        expect(sounds.match).toHaveBeenCalledOnce();
        act(() => vi.advanceTimersByTime(WIN_DELAY));
        expect(onMathSubmit).toHaveBeenCalledWith('WIN');
        expect(pool.next).toHaveBeenCalledTimes(2);
        expect(screen.getByText('Question 302 ?')).toBeTruthy();
        screen.getAllByRole('button').forEach((button) => expect(button.disabled).toBe(false));
    });

    it('mauvaise réponse : un cœur perdu (WRONG), la même question reste affichée', () => {
        const { pool, onMathSubmit, sounds } = setup();
        fireEvent.click(screen.getByText('Fausse 301a'));
        expect(sounds.mismatch).toHaveBeenCalledOnce();
        expect(onMathSubmit).toHaveBeenCalledWith('WRONG');
        expect(pool.next).toHaveBeenCalledOnce();
        expect(screen.getByText('Question 301 ?')).toBeTruthy();
    });
});

describe('TriviaBattle : défauts corrigés', () => {
    const renderBattle = (pool, props = {}) => {
        const onMathSubmit = vi.fn();
        render(
            <I18nContext.Provider value={{ language: 'en', setLanguage: () => {} }}>
                <TriviaBattle
                    difficulty={3}
                    onMathSubmit={onMathSubmit}
                    sounds={{ match: vi.fn(), mismatch: vi.fn() }}
                    pool={pool}
                    {...props}
                />
            </I18nContext.Provider>,
        );
        return onMathSubmit;
    };

    it.fails('D-65 : la même question deux fois de suite : le 2e tour repart de zéro (pas de blocage)', () => {
        vi.useFakeTimers();
        const onMathSubmit = renderBattle({ next: vi.fn(() => q(1)) });
        fireEvent.click(screen.getByText('Bonne 1'));
        act(() => vi.advanceTimersByTime(WIN_DELAY));
        screen.getAllByRole('button').forEach((button) => expect(button.disabled).toBe(false));
        fireEvent.click(screen.getByText('Bonne 1'));
        act(() => vi.advanceTimersByTime(WIN_DELAY));
        expect(onMathSubmit.mock.calls).toEqual([['WIN'], ['WIN']]);
    });

    it.fails('D-69 : la difficulté du combat passe avant celle de la carte (mini-boss : +1)', () => {
        const pool = { next: vi.fn(() => q(1)) };
        renderBattle(pool, { battleDifficulty: 4 });
        expect(pool.next).toHaveBeenCalledWith({ difficulty: 4, language: 'en' });
    });
});

/**
 * Tests unitaires de src/hooks/game/useBattle.js (D-05 étape 7).
 * Le hook est testé seul (renderHook), avec des effets factices et un hasard fixé.
 */
import { describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useBattle } from '../../../hooks/game/useBattle';
import { generateMathProblem } from '../../../domain/gameUtils';

const zero = () => 0;
const math = { id: 'math', challengeType: 'math' };
const memory = { id: 'memory', challengeType: 'memory' };

const setup = () => {
    const onStarted = vi.fn();
    const onEnded = vi.fn();
    const hook = renderHook(() => useBattle({ onStarted, onEnded, random: zero }));
    const run = (name, ...args) => act(() => hook.result.current[name](...args));
    return { onStarted, onEnded, run, state: () => hook.result.current };
};

describe('useBattle : démarrer et quitter', () => {
    it('au départ : pas de combat, pas de question', () => {
        expect(setup().state()).toMatchObject({ battlingSkillId: null, challengeData: null });
    });

    it('startBattle : compétence en combat, question à la difficulté du combat, puis onStarted', () => {
        const { run, state, onStarted } = setup();
        run('startBattle', math, { level: 10, difficulty: 1 }); // mini-boss : difficulté 2
        expect(state()).toMatchObject({ battlingSkillId: 'math', challengeData: generateMathProblem(2, zero) });
        expect(onStarted).toHaveBeenCalledWith(math);
    });

    it('endBattle : tout est effacé, puis onEnded', () => {
        const { run, state, onEnded } = setup();
        vi.spyOn(console, 'log').mockImplementation(() => {});
        run('startBattle', math, { level: 1 });
        run('endBattle');
        expect(state()).toMatchObject({ battlingSkillId: null, challengeData: null });
        expect(onEnded).toHaveBeenCalledTimes(1);
        vi.restoreAllMocks();
    });
});

describe('useBattle : pendant et fin du combat', () => {
    it('nextChallenge : garde la difficulté du début du combat', () => {
        const { run, state } = setup();
        run('startBattle', math, { level: 1, difficulty: 7 });
        run('nextChallenge', 'math', 1);
        expect(state().challengeData).toEqual(generateMathProblem(7, zero));
    });

    it('nextChallenge sans combat commencé : difficulté de repli', () => {
        const { run, state } = setup();
        run('nextChallenge', 'math', 7);
        expect(state().challengeData).toEqual(generateMathProblem(7, zero));
    });

    it('leaveBattle (mort) : seule la compétence en combat est retirée', () => {
        const { run, state } = setup();
        run('startBattle', math, { level: 1, difficulty: 7 });
        run('leaveBattle');
        expect(state().battlingSkillId).toBeNull();
        expect(state().challengeData).toEqual(generateMathProblem(7, zero));
        run('nextChallenge', 'math', 1); // la difficulté du combat est gardée aussi
        expect(state().challengeData).toEqual(generateMathProblem(7, zero));
    });

    it('finishBattle (Memory gagné) : compétence et difficulté retirées, question gardée', () => {
        const { run, state } = setup();
        run('startBattle', memory, { level: 1, difficulty: 7 });
        run('finishBattle');
        expect(state()).toMatchObject({ battlingSkillId: null, challengeData: { type: 'memory' } });
        run('nextChallenge', 'math', 1); // difficulté du combat oubliée : repli
        expect(state().challengeData).toEqual(generateMathProblem(1, zero));
    });
});

/**
 * Caractérisation du déroulé d'un combat (D-05 étape 7, futur useBattle 1/2), dans App.jsx :
 * démarrage (startBattle), question selon le mini-jeu et la difficulté (generateChallenge),
 * difficulté gardée pendant tout le combat, fin du combat (endBattle).
 * Les cartes et le Phantom sont remplacés par des versions de test qui enregistrent ce qu'elles reçoivent ;
 * on appelle leurs actions comme le joueur. Hasard fixé à 0 : les questions sont prévisibles.
 * Ces tests ne doivent pas être modifiés pendant le refactoring.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, act, cleanup } from '@testing-library/react';
import App from '../../../app/App';
import * as sounds from '../../../services/soundManager';
import { generateMathProblem, getReadingWord, getWordForDifficulty } from '../../../domain/gameUtils';

const ui = { cards: {}, phantom: null };

vi.mock('../../../components/skills/SkillCard', () => ({
    default: (props) => {
        ui.cards[props.config.id] = props;
        return null;
    },
}));
vi.mock('../../../components/app/PhantomEvent', () => ({
    default: (props) => {
        ui.phantom = props;
        return null;
    },
}));
vi.mock('../../../services/soundManager', async (importOriginal) => {
    const original = await importOriginal();
    const mocked = {};
    for (const [name, value] of Object.entries(original)) {
        mocked[name] = typeof value === 'function' ? vi.fn() : value;
    }
    mocked.getBGMManager = vi.fn(() => ({ isPlaying: false, play: vi.fn(), setVolume: vi.fn() }));
    mocked.getSfxVolume = vi.fn(() => 0.5);
    return mocked;
});

const zero = () => 0;
const seed = (skills) =>
    localStorage.setItem('heroSkills_v23_p1', JSON.stringify({ skills, theme: 'minecraft', stats: {} }));
const call = (fn, ...args) => act(() => fn(...args));
const wait = (ms) => act(() => vi.advanceTimersByTime(ms));
const battling = () => ui.phantom.battlingSkillId;
const challenge = () => ui.cards.math.challenge; // la même question est donnée à toutes les cartes
const start = (id) => call(ui.cards[id].onStartBattle);
const bgm = () => sounds.getBGMManager.mock.results[0].value; // le lecteur de musique gardé par App

beforeEach(() => {
    localStorage.clear();
    ui.cards = {};
    ui.phantom = null;
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    vi.clearAllMocks();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.resolve());
    vi.spyOn(console, 'log').mockImplementation(() => {});
});

afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
});

describe('combat : démarrage (caractérisation)', () => {
    it('avant le combat : aucune compétence en combat, aucune question', () => {
        render(<App />);
        expect(battling()).toBeNull();
        expect(challenge()).toBeNull();
    });

    it('démarrer : compétence en combat, question créée, son de clic, musique lancée', () => {
        render(<App />);
        start('math');
        expect(battling()).toBe('math');
        expect(challenge()).toEqual(generateMathProblem(1, zero));
        expect(sounds.playClick).toHaveBeenCalledTimes(1);
        expect(bgm().play).toHaveBeenCalledTimes(1);
    });

    it('démarrer une autre compétence pendant un combat : le combat change de compétence', () => {
        render(<App />);
        start('math');
        start('writing');
        expect(battling()).toBe('writing');
        expect(challenge().question).toBe('Spell it!');
    });
});

describe('combat : question selon le mini-jeu (caractérisation)', () => {
    it('lecture : un mot à lire (sans micro dans jsdom, rien d’autre ne démarre)', () => {
        render(<App />);
        start('reading');
        const word = getReadingWord(1, zero);
        expect(challenge()).toEqual({ type: 'reading', question: word, answer: word });
    });

    it('écriture : mot à épeler, réponse en majuscules, image et nom affiché', () => {
        render(<App />);
        start('writing');
        const word = getWordForDifficulty(1, zero);
        expect(challenge()).toEqual({
            type: 'writing',
            question: 'Spell it!',
            answer: word.displayName.toUpperCase(),
            images: [word.image],
            displayName: word.displayName,
        });
    });

    it.each([
        ['patterns', { type: 'patterns', question: 'Simon Says!', answer: 'WIN' }],
        ['memory', { type: 'memory', question: 'Find Pairs!', answer: 'WIN' }],
        ['cleaning', { type: 'manual', question: 'Task Complete?', answer: 'yes' }],
    ])('%s : question fixe', (id, expected) => {
        render(<App />);
        start(id);
        expect(challenge()).toEqual(expected);
    });
});

describe('combat : difficulté de la question (caractérisation)', () => {
    it('suit la difficulté choisie pour la compétence', () => {
        seed({ math: { level: 1, difficulty: 3 } });
        render(<App />);
        start('math');
        expect(challenge()).toEqual(generateMathProblem(3, zero));
    });

    it.each([
        [1, 2],
        [6, 7],
        [7, 7], // plafonnée à 7
    ])('mini-boss (niveau 10), difficulté %i : question en difficulté %i', (difficulty, expected) => {
        seed({ math: { level: 10, difficulty } });
        render(<App />);
        start('math');
        expect(challenge()).toEqual(generateMathProblem(expected, zero));
    });

    it('boss (niveau 20) : difficulté normale', () => {
        seed({ math: { level: 20, difficulty: 2 } });
        render(<App />);
        start('math');
        expect(challenge()).toEqual(generateMathProblem(2, zero));
    });

    it('la difficulté du début reste celle des questions suivantes, même si on la change pendant le combat', () => {
        // Hasard changé avant la réponse : prouve qu'une NOUVELLE question est créée.
        // Difficulté 7 (questions « cauchemar ») : forcément différente de la difficulté 1.
        const half = () => 0.5;
        expect(generateMathProblem(1, half)).not.toEqual(generateMathProblem(1, zero));
        expect(generateMathProblem(1, half)).not.toEqual(generateMathProblem(7, half));
        render(<App />);
        start('math');
        call(ui.cards.math.setDifficulty, 7);
        Math.random.mockReturnValue(0.5);
        call(ui.cards.math.onMathSubmit, false); // bonne réponse
        wait(2000);
        expect(battling()).toBe('math');
        expect(challenge()).toEqual(generateMathProblem(1, half));
    });
});

describe('combat : fin (caractérisation)', () => {
    it('quitter : plus de combat, plus de question, son de clic', () => {
        render(<App />);
        start('math');
        vi.clearAllMocks();
        call(ui.cards.math.onEndBattle);
        expect(battling()).toBeNull();
        expect(challenge()).toBeNull();
        expect(sounds.playClick).toHaveBeenCalledTimes(1);
    });

    it('clic sur le fond assombri : quitte aussi le combat', () => {
        const { container } = render(<App />);
        start('math');
        act(() => container.querySelector('.fixed.inset-0.bg-black\\/50').click());
        expect(battling()).toBeNull();
    });

    it('QUIRK : Memory gagné termine le combat sans effacer la question ni jouer de clic', () => {
        render(<App />);
        start('memory');
        vi.clearAllMocks();
        call(ui.cards.memory.onMathSubmit, false); // partie gagnée
        wait(2000);
        expect(battling()).toBeNull();
        expect(challenge()).toEqual({ type: 'memory', question: 'Find Pairs!', answer: 'WIN' });
        expect(sounds.playClick).not.toHaveBeenCalled();
    });
});

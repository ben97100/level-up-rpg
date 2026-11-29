/**
 * Tests unitaires de src/services/triviaPool.js et de la banque de secours (D-43).
 * Réseau, horloge et hasard simulés : aucun accès à internet, aucune attente réelle.
 */
import { describe, it, expect, vi } from 'vitest';
import { createTriviaPool, triviaPool, MIN_INTERVAL_MS } from '../../../services/triviaPool';
import { FALLBACK_QUESTIONS } from '../../../constants/triviaFallback';

vi.mock('../../../services/logger', () => ({ logger: { warn: vi.fn() } }));

const first = () => 0;
const apiQuestion = (n) => ({ question: `API ${n}`, correct: 'A', answers: ['A', 'B', 'C', 'D'], category: 'x' });
const batch = (from, count) => ({
    ok: true,
    questions: Array.from({ length: count }, (_, i) => apiQuestion(from + i)),
});

const setup = (options = {}) => {
    let time = 1000;
    const clock = { now: () => time };
    const fetchQuestions = options.fetchQuestions ?? vi.fn(async () => batch(1, 5));
    const pool = createTriviaPool({ fetchQuestions, clock, random: first, ...options });
    return { pool, fetchQuestions, advance: (ms) => (time += ms) };
};

describe('banque de secours', () => {
    it('12 questions par difficulté, chacune en français et en anglais, 4 réponses distinctes', () => {
        expect(FALLBACK_QUESTIONS).toHaveLength(36);
        ['easy', 'medium', 'hard'].forEach((level) =>
            expect(FALLBACK_QUESTIONS.filter((q) => q.difficulty === level)).toHaveLength(12),
        );
        FALLBACK_QUESTIONS.forEach(({ en, fr }) =>
            [en, fr].forEach((text) => {
                expect(text.wrong).toHaveLength(3);
                expect(new Set([text.correct, ...text.wrong]).size).toBe(4);
                expect(text.question.length).toBeGreaterThan(5);
            }),
        );
    });
});

describe('réserve : question tout de suite, API en arrière-plan', () => {
    it('réserve vide : banque de secours dans la langue du joueur, et un appel à l’API est lancé', () => {
        const { pool, fetchQuestions } = setup();
        const fr = pool.next({ difficulty: 1, language: 'fr' });
        expect(fr.answers).toHaveLength(4);
        expect(fr.answers).toContain(fr.correct);
        expect(FALLBACK_QUESTIONS.some((q) => q.fr.question === fr.question)).toBe(true);
        expect(fetchQuestions).toHaveBeenCalledOnce();
        expect(fetchQuestions).toHaveBeenCalledWith({ amount: 10, difficulty: 1, random: first });
    });

    it('langue inconnue : anglais', () => {
        const { pool } = setup();
        const q = pool.next({ difficulty: 1, language: 'xx' });
        expect(FALLBACK_QUESTIONS.some((item) => item.en.question === q.question)).toBe(true);
    });

    it('les questions de l’API arrivées sont servies dans l’ordre, avant la banque de secours', async () => {
        const { pool } = setup();
        pool.next({ difficulty: 1, language: 'en' });
        await vi.waitFor(() => expect(pool.next({ difficulty: 1, language: 'en' }).question).toBe('API 1'));
        expect(pool.next({ difficulty: 1, language: 'en' }).question).toBe('API 2');
    });

    it('une réserve par difficulté de l’API', async () => {
        const { pool, advance } = setup();
        await pool.prefetch(1);
        advance(MIN_INTERVAL_MS);
        expect(pool.next({ difficulty: 6, language: 'en' }).question).not.toMatch(/^API/);
        expect(pool.next({ difficulty: 2, language: 'en' }).question).toBe('API 1'); // 1 et 2 : « easy »
    });

    it('toute la banque est servie avant de recommencer', () => {
        const { pool } = setup({ fetchQuestions: vi.fn(async () => ({ ok: false, reason: 'network' })) });
        const served = Array.from({ length: 12 }, () => pool.next({ difficulty: 1, language: 'en' }).question);
        expect(new Set(served).size).toBe(12);
        expect(served).toContain(pool.next({ difficulty: 1, language: 'en' }).question); // 13e : nouveau tour
    });

    it('aucune question à cette difficulté dans la banque : n’importe laquelle', () => {
        const only = [FALLBACK_QUESTIONS.find((q) => q.difficulty === 'easy')];
        const { pool } = setup({ fallback: only });
        const q = pool.next({ difficulty: 7, language: 'en' });
        expect(q.question).toBe(only[0].en.question);
    });
});

describe('réserve : limites de l’API', () => {
    it('un seul appel à la fois', () => {
        const { pool, fetchQuestions } = setup({ fetchQuestions: vi.fn(() => new Promise(() => {})) });
        pool.next({ difficulty: 1, language: 'en' });
        pool.next({ difficulty: 1, language: 'en' });
        expect(fetchQuestions).toHaveBeenCalledOnce();
    });

    it('pas deux appels à moins de 5 s, puis un nouvel appel ensuite', async () => {
        const { pool, fetchQuestions, advance } = setup();
        await pool.prefetch(1);
        advance(MIN_INTERVAL_MS - 1);
        await pool.prefetch(1);
        expect(fetchQuestions).toHaveBeenCalledOnce();
        advance(1);
        await pool.prefetch(1);
        expect(fetchQuestions).toHaveBeenCalledTimes(2);
    });

    it('recharge quand il reste moins de 3 questions', async () => {
        const { pool, fetchQuestions, advance } = setup();
        await pool.prefetch(1); // 5 questions
        advance(MIN_INTERVAL_MS);
        pool.next({ difficulty: 1, language: 'en' }); // reste 4 : pas de recharge
        expect(fetchQuestions).toHaveBeenCalledOnce();
        pool.next({ difficulty: 1, language: 'en' }); // reste 3 : pas de recharge
        pool.next({ difficulty: 1, language: 'en' }); // reste 2 : recharge
        expect(fetchQuestions).toHaveBeenCalledTimes(2);
    });
});

describe('réserve : échecs', () => {
    it('échec de l’API : la banque de secours continue, un nouvel essai est possible après 5 s', async () => {
        const fetchQuestions = vi.fn(async () => ({ ok: false, reason: 'rate-limit' }));
        const { pool, advance } = setup({ fetchQuestions });
        await pool.prefetch(1);
        expect(pool.next({ difficulty: 1, language: 'en' }).answers).toHaveLength(4);
        advance(MIN_INTERVAL_MS);
        await pool.prefetch(1);
        expect(fetchQuestions).toHaveBeenCalledTimes(2);
    });

    it('appel qui lève une exception : attrapé, le jeu continue et peut réessayer', async () => {
        const fetchQuestions = vi.fn(async () => {
            throw new Error('boom');
        });
        const { pool, advance } = setup({ fetchQuestions });
        await expect(pool.prefetch(1)).resolves.toBeUndefined();
        advance(MIN_INTERVAL_MS);
        await pool.prefetch(1);
        expect(fetchQuestions).toHaveBeenCalledTimes(2);
    });
});

describe('réserve de l’application', () => {
    it('une réserve existe, avec la même interface', () => {
        expect(typeof triviaPool.next).toBe('function');
        expect(typeof triviaPool.prefetch).toBe('function');
    });
});

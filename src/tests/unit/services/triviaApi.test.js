/**
 * Tests unitaires de src/services/triviaApi.js (D-43) : `fetch` simulé, aucun accès à internet.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { fetchQuestions, TIMEOUT_MS } from '../../../services/triviaApi';
import { logger } from '../../../services/logger';

vi.mock('../../../services/logger', () => ({ logger: { warn: vi.fn() } }));

const raw = {
    category: 'Science',
    question: 'What%20is%202%2B2%3F',
    correct_answer: '4',
    incorrect_answers: ['3', '5', '22'],
};
const answer = (body, init = {}) => ({ ok: true, status: 200, json: async () => body, ...init });
const last = () => 0.999;

afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
});

describe('fetchQuestions : succès', () => {
    it('appelle l’API avec la difficulté du jeu et renvoie les questions décodées', async () => {
        const fetchImpl = vi.fn(async () => answer({ response_code: 0, results: [raw] }));
        const result = await fetchQuestions({ amount: 5, difficulty: 6, random: last, fetchImpl });
        expect(fetchImpl).toHaveBeenCalledOnce();
        const [url, options] = fetchImpl.mock.calls[0];
        expect(url).toBe('https://opentdb.com/api.php?amount=5&difficulty=hard&type=multiple&encode=url3986');
        expect(options.signal).toBeInstanceOf(AbortSignal);
        expect(result.ok).toBe(true);
        expect(result.questions[0].question).toBe('What is 2+2?');
        expect(logger.warn).not.toHaveBeenCalled();
    });
});

describe('fetchQuestions : échecs, sans jamais lever d’exception', () => {
    it.each([
        ['code 5 de l’API', async () => answer({ response_code: 5, results: [] }), 'rate-limit'],
        ['HTTP 429', async () => answer({}, { ok: false, status: 429 }), 'rate-limit'],
        ['HTTP 500', async () => answer({}, { ok: false, status: 500 }), 'http-error'],
        ['aucune question', async () => answer({ response_code: 1, results: [] }), 'no-results'],
        [
            'JSON illisible',
            async () => answer(null, { json: async () => Promise.reject(new Error('x')) }),
            'invalid-response',
        ],
        ['réseau coupé', async () => Promise.reject(new TypeError('Failed to fetch')), 'network'],
    ])('%s : %s', async (_label, fetchImpl, reason) => {
        const result = await fetchQuestions({ random: last, fetchImpl });
        expect(result).toEqual({ ok: false, reason });
        expect(logger.warn).toHaveBeenCalledOnce();
    });

    it('pas de fetch disponible : network', async () => {
        expect(await fetchQuestions({ random: last, fetchImpl: null })).toEqual({ ok: false, reason: 'network' });
    });

    it('trop lent : abandon après le délai, résultat « timeout »', async () => {
        vi.useFakeTimers();
        const fetchImpl = (_url, { signal }) =>
            new Promise((_resolve, reject) =>
                signal.addEventListener('abort', () =>
                    reject(Object.assign(new Error('aborted'), { name: 'AbortError' })),
                ),
            );
        const pending = fetchQuestions({ random: last, fetchImpl });
        await vi.advanceTimersByTimeAsync(TIMEOUT_MS);
        expect(await pending).toEqual({ ok: false, reason: 'timeout' });
    });

    it('délai configurable', async () => {
        vi.useFakeTimers();
        const fetchImpl = (_url, { signal }) =>
            new Promise((_resolve, reject) =>
                signal.addEventListener('abort', () =>
                    reject(Object.assign(new Error('aborted'), { name: 'AbortError' })),
                ),
            );
        const pending = fetchQuestions({ random: last, fetchImpl, timeoutMs: 100 });
        await vi.advanceTimersByTimeAsync(100);
        expect(await pending).toEqual({ ok: false, reason: 'timeout' });
    });
});

/**
 * Appel à Open Trivia DB (D-43, https://opentdb.com/) : le réseau (`fetch`), le délai maximum et le hasard sont injectés,
 * donc testable sans internet. Ne lève JAMAIS d'exception : le résultat est `{ ok: true, questions }` ou
 * `{ ok: false, reason }` (rate-limit, timeout, network, http-error, invalid-response, no-results…), et l'appelant
 * se replie sur la banque de secours. Aucune donnée du joueur n'est envoyée : l'adresse ne contient que la quantité
 * et la difficulté. La limite de l'API (1 appel / 5 s) est gérée par l'appelant, pas ici.
 */
import { triviaUrl, parseResponse } from '../domain/trivia';
import { logger } from './logger';

export const TIMEOUT_MS = 5000;
const TOO_MANY_REQUESTS = 429;

const failure = (reason, detail) => {
    logger.warn(`[trivia] questions indisponibles (${reason}) : banque de secours`, detail);
    return { ok: false, reason };
};

// Corps illisible : null, que `parseResponse` range dans « invalid-response ».
const readJson = async (response) => {
    try {
        return await response.json();
    } catch {
        return null;
    }
};

/**
 * @param {{ amount?: number, difficulty?: number, random: () => number, fetchImpl?: typeof fetch, timeoutMs?: number }} options
 *   difficulty : celle du jeu (1 à 7) ; random : hasard pour mélanger les réponses.
 * @returns {Promise<{ ok: true, questions: object[] } | { ok: false, reason: string }>}
 */
export const fetchQuestions = async ({
    amount,
    difficulty,
    random,
    fetchImpl = globalThis.fetch,
    timeoutMs = TIMEOUT_MS,
}) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const response = await fetchImpl(triviaUrl({ amount, difficulty }), { signal: controller.signal });
        if (response.status === TOO_MANY_REQUESTS) return failure('rate-limit');
        if (!response.ok) return failure('http-error', response.status);
        const result = parseResponse(await readJson(response), random);
        return result.ok ? result : failure(result.reason);
    } catch (error) {
        return failure(error?.name === 'AbortError' ? 'timeout' : 'network', error);
    } finally {
        clearTimeout(timer);
    }
};

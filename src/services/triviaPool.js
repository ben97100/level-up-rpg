/**
 * Réserve de questions du trivia (D-43) : la question suivante est toujours donnée TOUT DE SUITE (jamais d'attente
 * dans le combat). Elle vient de l'API (Open Trivia DB) si des questions sont déjà arrivées, sinon de la banque de
 * secours écrite par l'équipe (src/constants/triviaFallback.js), dans la langue du joueur.
 * La réserve se remplit en arrière-plan : au premier appel, puis quand il reste moins de `refillAt` questions.
 * Limite de l'API : un seul appel en cours, et au plus un appel toutes les 5 s (le code 5 est évité, pas subi).
 * Réseau, horloge et hasard sont injectés (ADR 0003) : testable sans internet.
 * L'API ne fournit que de l'anglais : elle n'est appelée ni servie que pour les langues de `apiLanguages`. Dans les autres
 * langues (le français), seule la banque de secours est utilisée, sans aucun appel réseau : jamais de mélange de langues.
 */
import { apiDifficulty, shuffle } from '../domain/trivia';
import { FALLBACK_QUESTIONS } from '../constants/triviaFallback';
import { systemClock } from '../lib/clock';
import { fetchQuestions as defaultFetchQuestions } from './triviaApi';
import { logger } from './logger';

export const MIN_INTERVAL_MS = 5000; // limite de l'API : 1 appel toutes les 5 s par adresse
const REFILL_AT = 3;
const AMOUNT = 10;
const API_LANGUAGES = ['en']; // langues des questions de l'API

/**
 * @param {{ fetchQuestions?: typeof defaultFetchQuestions, clock?: { now: () => number }, random?: () => number,
 *   fallback?: typeof FALLBACK_QUESTIONS, amount?: number, refillAt?: number, minIntervalMs?: number,
 *   apiLanguages?: string[] }} [options]
 */
export const createTriviaPool = ({
    fetchQuestions = defaultFetchQuestions,
    clock = systemClock,
    random = Math.random,
    fallback = FALLBACK_QUESTIONS,
    amount = AMOUNT,
    refillAt = REFILL_AT,
    minIntervalMs = MIN_INTERVAL_MS,
    apiLanguages = API_LANGUAGES,
} = {}) => {
    const queues = { easy: [], medium: [], hard: [] }; // questions de l'API, par difficulté de l'API
    const decks = {}; // questions de secours restantes, par difficulté et langue (toutes servies avant de recommencer)
    let loading = false;
    let lastCall = null;

    // Remplit la réserve en arrière-plan ; ne fait rien si un appel est en cours ou trop récent.
    const prefetch = async (difficulty) => {
        const now = clock.now();
        if (loading || (lastCall !== null && now - lastCall < minIntervalMs)) return;
        loading = true;
        lastCall = now;
        try {
            const result = await fetchQuestions({ amount, difficulty, random });
            if (result.ok)
                queues[apiDifficulty(difficulty)].push(...result.questions.map((q) => ({ ...q, source: 'api' })));
        } catch (error) {
            logger.warn('[trivia] appel inattendu en échec : banque de secours', error);
        } finally {
            loading = false;
        }
    };

    const fromFallback = (level, language) => {
        const key = `${level}:${language}`;
        if (!decks[key]) decks[key] = [];
        if (decks[key].length === 0) {
            const sameLevel = fallback.filter((item) => item.difficulty === level);
            decks[key] = shuffle(sameLevel.length > 0 ? sameLevel : fallback, random);
        }
        const item = decks[key].pop();
        const text = item[language] ?? item.en;
        return {
            question: text.question,
            correct: text.correct,
            answers: shuffle([text.correct, ...text.wrong], random),
            category: '',
            source: 'fallback',
        };
    };

    /**
     * Question suivante, sans attendre. `difficulty` : 1 à 7 ; `language` : code de la langue du joueur.
     * @returns {{ question: string, correct: string, answers: string[], category: string, source: 'api'|'fallback' }}
     */
    const next = ({ difficulty, language }) => {
        const level = apiDifficulty(difficulty);
        if (!apiLanguages.includes(language)) return fromFallback(level, language);
        const question = queues[level].shift();
        if (queues[level].length < refillAt) prefetch(difficulty);
        return question ?? fromFallback(level, language);
    };

    return { next, prefetch };
};

/** Réserve du jeu : une seule pour toute l'application (l'API limite les appels par adresse). */
export const triviaPool = createTriviaPool();

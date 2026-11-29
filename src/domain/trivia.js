/**
 * Règles du jeu de trivia (D-43) : fonctions pures, sans réseau ni hasard caché (le hasard est un paramètre, D-12).
 * Les questions viennent d'Open Trivia DB (https://opentdb.com/, licence CC BY-SA 4.0 : la source doit être citée).
 * On demande l'encodage `url3986` : les textes se décodent avec `decodeURIComponent`, jamais comme du HTML.
 */

export const API_URL = 'https://opentdb.com/api.php';
export const MAX_AMOUNT = 50; // limite de l'API par appel
const DEFAULT_AMOUNT = 10;

// Codes de réponse de l'API (autres que 0 = succès) → raison lisible par le reste du jeu.
const FAILURES = { 1: 'no-results', 2: 'invalid-parameter', 3: 'token-not-found', 4: 'token-empty', 5: 'rate-limit' };

/** Difficulté du jeu (1 à 7) → difficulté de l'API : 1-2 facile, 3-5 moyen, 6-7 difficile. Inconnue : facile. */
export const apiDifficulty = (difficulty) => {
    const level = Number.isFinite(difficulty) ? difficulty : 1;
    if (level <= 2) return 'easy';
    return level <= 5 ? 'medium' : 'hard';
};

/** Adresse de l'appel : questions à 4 choix, `amount` bornée entre 1 et 50. */
export const triviaUrl = ({ amount = DEFAULT_AMOUNT, difficulty } = {}) => {
    const count = Number.isFinite(amount) ? Math.min(MAX_AMOUNT, Math.max(1, Math.trunc(amount))) : DEFAULT_AMOUNT;
    return `${API_URL}?amount=${count}&difficulty=${apiDifficulty(difficulty)}&type=multiple&encode=url3986`;
};

/** Texte décodé ; un texte mal encodé est gardé tel quel (jamais d'erreur). */
export const decodeText = (text) => {
    try {
        return decodeURIComponent(String(text));
    } catch {
        return String(text);
    }
};

/** Copie mélangée (Fisher-Yates) avec le hasard donné. */
export const shuffle = (list, random) => {
    const result = [...list];
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
};

const isText = (value) => typeof value === 'string' && value.length > 0;

/**
 * Question de l'API → { question, correct, answers (mélangées), category } ; question incomplète : null.
 * Les réponses en double sont retirées ; il en faut au moins deux.
 */
export const toQuestion = (raw, random) => {
    if (!raw || !isText(raw.question) || !isText(raw.correct_answer)) return null;
    const wrong = raw.incorrect_answers;
    if (!Array.isArray(wrong) || !wrong.every(isText)) return null;
    const correct = decodeText(raw.correct_answer);
    const answers = [...new Set([correct, ...wrong.map(decodeText)])];
    if (answers.length < 2) return null;
    return {
        question: decodeText(raw.question),
        correct,
        answers: shuffle(answers, random),
        category: decodeText(raw.category ?? ''),
    };
};

/**
 * Réponse JSON de l'API → { ok: true, questions } ou { ok: false, reason }.
 * `reason` : « rate-limit » (code 5), « no-results », « invalid-parameter »… ou « invalid-response » (JSON inattendu).
 */
export const parseResponse = (json, random) => {
    if (!json || typeof json !== 'object') return { ok: false, reason: 'invalid-response' };
    if (json.response_code !== 0) return { ok: false, reason: FAILURES[json.response_code] ?? 'invalid-response' };
    if (!Array.isArray(json.results)) return { ok: false, reason: 'invalid-response' };
    const questions = json.results.map((raw) => toQuestion(raw, random)).filter(Boolean);
    return questions.length > 0 ? { ok: true, questions } : { ok: false, reason: 'no-results' };
};

/** La réponse choisie est-elle la bonne ? */
export const isCorrect = (question, answer) => question.correct === answer;

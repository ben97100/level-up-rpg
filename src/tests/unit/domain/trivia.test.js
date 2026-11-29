/**
 * Tests unitaires de src/domain/trivia.js (D-43) : fonctions pures, sans réseau. Le hasard est fixé.
 * Les questions sont inventées, au format de l'API Open Trivia DB (encodage url3986).
 */
import { describe, it, expect } from 'vitest';
import {
    API_URL,
    MAX_AMOUNT,
    apiDifficulty,
    triviaUrl,
    decodeText,
    shuffle,
    toQuestion,
    parseResponse,
    isCorrect,
} from '../../../domain/trivia';

const first = () => 0; // toujours le premier tirage
const last = () => 0.999;

const raw = {
    type: 'multiple',
    difficulty: 'easy',
    category: 'Science%20%26%20Nature',
    question: 'What%20is%20the%20color%20of%20the%20sky%3F',
    correct_answer: 'Blue',
    incorrect_answers: ['Red', 'Green', 'Caf%C3%A9'],
};

describe('apiDifficulty : difficulté du jeu → difficulté de l’API', () => {
    it.each([
        [1, 'easy'],
        [2, 'easy'],
        [3, 'medium'],
        [5, 'medium'],
        [6, 'hard'],
        [7, 'hard'],
    ])('%s → %s', (level, expected) => expect(apiDifficulty(level)).toBe(expected));

    it('inconnue ou absente : facile', () => {
        expect(apiDifficulty(undefined)).toBe('easy');
        expect(apiDifficulty(NaN)).toBe('easy');
    });
});

describe('triviaUrl', () => {
    it('questions à 4 choix, encodage url3986, difficulté du jeu', () => {
        expect(triviaUrl({ amount: 5, difficulty: 4 })).toBe(
            `${API_URL}?amount=5&difficulty=medium&type=multiple&encode=url3986`,
        );
    });

    it('quantité par défaut, et bornée entre 1 et 50', () => {
        expect(triviaUrl({ difficulty: 1 })).toContain('amount=10&');
        expect(triviaUrl()).toContain('amount=10&difficulty=easy');
        expect(triviaUrl({ amount: 999 })).toContain(`amount=${MAX_AMOUNT}&`);
        expect(triviaUrl({ amount: 0 })).toContain('amount=1&');
        expect(triviaUrl({ amount: 3.9 })).toContain('amount=3&');
        expect(triviaUrl({ amount: NaN })).toContain('amount=10&');
    });
});

describe('decodeText', () => {
    it('décode les caractères spéciaux', () => {
        expect(decodeText('Caf%C3%A9%20%26%20th%C3%A9')).toBe('Café & thé');
    });

    it('texte mal encodé : gardé tel quel, sans erreur', () => {
        expect(decodeText('100%')).toBe('100%');
        expect(decodeText(42)).toBe('42');
    });

    it('ne traite jamais le texte comme du HTML (rien n’est interprété)', () => {
        expect(decodeText('%3Cscript%3Ealert(1)%3C%2Fscript%3E')).toBe('<script>alert(1)</script>');
    });
});

describe('shuffle', () => {
    it('même éléments, liste d’origine intacte', () => {
        const list = [1, 2, 3, 4];
        expect([...shuffle(list, last)].sort()).toEqual([1, 2, 3, 4]);
        expect(list).toEqual([1, 2, 3, 4]);
    });

    it('hasard fixé : résultat reproductible', () => {
        expect(shuffle(['a', 'b', 'c', 'd'], first)).toEqual(['b', 'c', 'd', 'a']);
        expect(shuffle(['a', 'b', 'c', 'd'], last)).toEqual(['a', 'b', 'c', 'd']);
    });

    it('liste vide ou d’un élément', () => {
        expect(shuffle([], first)).toEqual([]);
        expect(shuffle(['x'], first)).toEqual(['x']);
    });
});

describe('toQuestion', () => {
    it('décode, mélange les 4 réponses et garde la bonne', () => {
        const question = toQuestion(raw, last);
        expect(question).toEqual({
            question: 'What is the color of the sky?',
            correct: 'Blue',
            answers: ['Blue', 'Red', 'Green', 'Café'],
            category: 'Science & Nature',
        });
        expect([...question.answers].sort()).toEqual(['Blue', 'Café', 'Green', 'Red']);
    });

    it('catégorie absente : texte vide', () => {
        expect(toQuestion({ ...raw, category: undefined }, last).category).toBe('');
    });

    it('réponses en double retirées', () => {
        const question = toQuestion({ ...raw, incorrect_answers: ['Blue', 'Red', 'Red'] }, last);
        expect(question.answers).toEqual(['Blue', 'Red']);
    });

    it.each([
        ['absente', undefined],
        ['null', null],
        ['sans question', { ...raw, question: '' }],
        ['sans bonne réponse', { ...raw, correct_answer: undefined }],
        ['mauvaises réponses absentes', { ...raw, incorrect_answers: undefined }],
        ['une mauvaise réponse vide', { ...raw, incorrect_answers: ['Red', ''] }],
        ['une seule réponse possible', { ...raw, incorrect_answers: ['Blue'] }],
        ['aucune mauvaise réponse', { ...raw, incorrect_answers: [] }],
    ])('question incomplète (%s) : null', (_label, input) => expect(toQuestion(input, last)).toBeNull());
});

describe('parseResponse', () => {
    it('succès : les questions valides, les incomplètes sont ignorées', () => {
        const result = parseResponse({ response_code: 0, results: [raw, { ...raw, question: '' }] }, last);
        expect(result.ok).toBe(true);
        expect(result.questions).toHaveLength(1);
        expect(result.questions[0].correct).toBe('Blue');
    });

    it.each([
        [1, 'no-results'],
        [2, 'invalid-parameter'],
        [3, 'token-not-found'],
        [4, 'token-empty'],
        [5, 'rate-limit'],
        [9, 'invalid-response'],
    ])('code %s : %s', (code, reason) =>
        expect(parseResponse({ response_code: code, results: [] }, last)).toEqual({ ok: false, reason }),
    );

    it('réponse inattendue : invalid-response, sans erreur', () => {
        expect(parseResponse(null, last)).toEqual({ ok: false, reason: 'invalid-response' });
        expect(parseResponse('texte', last)).toEqual({ ok: false, reason: 'invalid-response' });
        expect(parseResponse({ response_code: 0 }, last)).toEqual({ ok: false, reason: 'invalid-response' });
    });

    it('succès sans aucune question valide : no-results', () => {
        expect(parseResponse({ response_code: 0, results: [{}] }, last)).toEqual({ ok: false, reason: 'no-results' });
        expect(parseResponse({ response_code: 0, results: [] }, last)).toEqual({ ok: false, reason: 'no-results' });
    });
});

describe('isCorrect', () => {
    it('compare la réponse choisie à la bonne', () => {
        const question = toQuestion(raw, last);
        expect(isCorrect(question, 'Blue')).toBe(true);
        expect(isCorrect(question, 'Red')).toBe(false);
    });
});

/**
 * Tests unitaires de src/domain/voice.js (D-09, D-05 étape 9).
 * Fonctions pures : on les appelle directement, sans micro.
 */
import { describe, it, expect } from 'vitest';
import {
    normalizeTranscript,
    judgeSpokenAnswer,
    isCorrectWord,
    isWrongWord,
    MIN_SPOKEN_TEXT_LENGTH,
} from '../../../domain/voice';

const reading = (answer) => ({ type: 'reading', question: answer, answer });

describe('normalizeTranscript', () => {
    it('majuscules, ponctuation retirée, espaces gardés', () => {
        expect(normalizeTranscript('Hello, world! (yes)')).toBe('HELLO WORLD YES');
        expect(normalizeTranscript('...')).toBe('');
    });
});

describe('judgeSpokenAnswer', () => {
    it('pas de question de lecture : ignoré', () => {
        expect(judgeSpokenAnswer('CAT', null)).toBe('ignore');
        expect(judgeSpokenAnswer('CAT', { type: 'math', answer: 'CAT' })).toBe('ignore');
    });

    it('le bon mot ou un homophone : correct', () => {
        expect(judgeSpokenAnswer('CAT', reading('CAT'))).toBe('correct');
        expect(judgeSpokenAnswer('SON', reading('SUN'))).toBe('correct');
        expect(judgeSpokenAnswer('2', reading('TO'))).toBe('correct');
    });

    it('autre mot de 2 lettres ou plus : faux ; plus court : ignoré', () => {
        expect(MIN_SPOKEN_TEXT_LENGTH).toBe(2);
        expect(judgeSpokenAnswer('DO', reading('CAT'))).toBe('wrong');
        expect(judgeSpokenAnswer('D', reading('CAT'))).toBe('ignore');
        expect(judgeSpokenAnswer('', reading('CAT'))).toBe('ignore');
    });
});

describe('isCorrectWord et isWrongWord', () => {
    it('bon mot ou homophone : correct', () => {
        expect(isCorrectWord('CAT', 'CAT')).toBe(true);
        expect(isCorrectWord('SON', 'SUN')).toBe(true);
        expect(isCorrectWord('DOG', 'CAT')).toBe(false);
        expect(isCorrectWord('DOG', 'ZZZ')).toBe(false); // réponse sans homophones
    });

    it('faux : réponse attendue, mot différent, 2 lettres ou plus', () => {
        expect(isWrongWord('DOG', 'CAT')).toBe(true);
        expect(isWrongWord('D', 'CAT')).toBe(false);
        expect(isWrongWord('SON', 'SUN')).toBe(false);
        expect(isWrongWord('DOG', undefined)).toBe(false);
    });
});

describe('défauts corrigés', () => {
    it.fails('D-67 : espaces autour du mot entendu retirés (Chrome en écoute continue : « ␣cat »)', () => {
        expect(normalizeTranscript(' cat')).toBe('CAT');
        expect(normalizeTranscript('  i   love mom ')).toBe('I LOVE MOM');
    });
});

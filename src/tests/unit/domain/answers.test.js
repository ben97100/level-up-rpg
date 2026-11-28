/**
 * Tests unitaires de src/domain/answers.js (D-06 étape 3).
 */
import { describe, it, expect } from 'vitest';
import {
    cleanMathInput,
    cleanWritingInput,
    withoutSpaces,
    checkAnswer,
    writingSlots,
    LARGE_SLOTS_MAX,
} from '../../../domain/answers';

describe('nettoyage de la saisie', () => {
    it('Maths : chiffres et « - » seulement', () => {
        expect(cleanMathInput('1a-2 b')).toBe('1-2');
    });

    it('Écriture : majuscules, sans espaces ; réponse sans espaces', () => {
        expect(cleanWritingInput('ice cr eam')).toBe('ICECREAM');
        expect(withoutSpaces('ICE CREAM')).toBe('ICECREAM');
        expect(LARGE_SLOTS_MAX).toBe(6);
    });
});

describe('checkAnswer', () => {
    it('égale : correct ; même longueur : faux ; plus courte : incomplète', () => {
        expect(checkAnswer('12', '12')).toBe('correct');
        expect(checkAnswer('13', '12')).toBe('wrong');
        expect(checkAnswer('1', '12')).toBe('incomplete');
    });
});

describe('writingSlots', () => {
    it('une case par caractère ; espace = case vide ; position dans la saisie sans espaces', () => {
        expect(writingSlots('AB C')).toEqual([
            { key: 0, isSpace: false, inputIndex: 0 },
            { key: 1, isSpace: false, inputIndex: 1 },
            { key: 2, isSpace: true },
            { key: 3, isSpace: false, inputIndex: 2 },
        ]);
    });
});

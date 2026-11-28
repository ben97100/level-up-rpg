/**
 * Caractérisation D-23 (avant la traduction des mots, PR 4) : mots du jeu en anglais, tels que tirés et vérifiés aujourd'hui.
 * - lecture et écriture : 12 questions par difficulté (1 à 7), hasard à graine fixe ;
 * - toutes les listes de mots (lecture par longueur, mots longs, mots d'écriture et leurs images) ;
 * - verdicts du micro (mot, homophone, mauvais mot, mot trop court, texte nettoyé) ;
 * - verdicts des réponses écrites (correct, faux, incomplet).
 * Déjà figé ailleurs : la langue du micro `en-US` (useVoice.test.jsx).
 * Sans langue choisie, le jeu doit tirer et accepter exactement les mêmes mots. Ces tests ne doivent pas être modifiés pendant D-23.
 */
import { describe, it, expect } from 'vitest';
import { createChallenge } from '../../../domain/challenges';
import { judgeSpokenAnswer, normalizeTranscript, isCorrectWord } from '../../../domain/voice';
import { checkAnswer, cleanWritingInput, withoutSpaces } from '../../../domain/answers';
import { createSeededRandom } from '../../../lib/rng';
import { READING_WORDS, FUNNY_LONG_WORDS, WRITING_WORD_INDEX, HOMOPHONES } from '../../../constants/words';

const DIFFICULTIES = [1, 2, 3, 4, 5, 6, 7];
const draw = (type, difficulty, count = 12) => {
    const random = createSeededRandom(2300 + difficulty);
    return Array.from({ length: count }, () => createChallenge(type, difficulty, random));
};

describe('mots tirés, en anglais (caractérisation D-23)', () => {
    it.each(DIFFICULTIES)('lecture, difficulté %i', (difficulty) => {
        expect(draw('reading', difficulty).map((c) => c.answer)).toMatchSnapshot();
    });

    it.each(DIFFICULTIES)('écriture, difficulté %i : réponse, image, nom affiché', (difficulty) => {
        const questions = draw('writing', difficulty).map(({ question, answer, images, displayName }) => ({
            question,
            answer,
            image: images[0],
            displayName,
        }));
        expect(questions).toMatchSnapshot();
    });
});

describe('listes de mots, en anglais (caractérisation D-23)', () => {
    it('lecture par longueur, mots longs, homophones', () => {
        expect({ READING_WORDS, FUNNY_LONG_WORDS, HOMOPHONES }).toMatchSnapshot();
    });

    it('écriture : chaque mot, son nom affiché, sa longueur et son image', () => {
        expect(
            WRITING_WORD_INDEX.map((w) => `${w.word} | ${w.displayName} | ${w.length} | ${w.imagePath}`),
        ).toMatchSnapshot();
    });
});

describe('micro : verdict sur le mot dit, en anglais (caractérisation D-23)', () => {
    const reading = (answer) => ({ type: 'reading', question: answer, answer });

    it('le mot attendu, ou un homophone : correct', () => {
        expect(judgeSpokenAnswer('SUN', reading('SUN'))).toBe('correct');
        expect(judgeSpokenAnswer('SON', reading('SUN'))).toBe('correct');
        expect(judgeSpokenAnswer('2', reading('TO'))).toBe('correct');
        expect(isCorrectWord('READ', 'RED')).toBe(true);
    });

    it('un autre mot de 2 lettres ou plus : faux ; plus court : ignoré ; hors lecture : ignoré', () => {
        expect(judgeSpokenAnswer('DOG', reading('CAT'))).toBe('wrong');
        expect(judgeSpokenAnswer('A', reading('CAT'))).toBe('ignore');
        expect(judgeSpokenAnswer('CAT', { type: 'math', answer: 'CAT' })).toBe('ignore');
    });

    it('texte entendu : en majuscules, sans ponctuation', () => {
        expect(normalizeTranscript('Sun.')).toBe('SUN');
        expect(normalizeTranscript('cat!')).toBe('CAT');
        expect(normalizeTranscript('ice-cream,')).toBe('ICECREAM');
    });
});

describe('écriture : verdict sur la saisie, en anglais (caractérisation D-23)', () => {
    it('correct, faux (même longueur), incomplet', () => {
        expect(checkAnswer('CAKE', 'CAKE')).toBe('correct');
        expect(checkAnswer('CAKF', 'CAKE')).toBe('wrong');
        expect(checkAnswer('CA', 'CAKE')).toBe('incomplete');
    });

    it('saisie en majuscules sans espaces, réponse sans espaces', () => {
        expect(cleanWritingInput('copper golem')).toBe('COPPERGOLEM');
        expect(withoutSpaces('COPPER GOLEM')).toBe('COPPERGOLEM');
        expect(checkAnswer(cleanWritingInput('copper golem'), withoutSpaces('COPPER GOLEM'))).toBe('correct');
    });
});

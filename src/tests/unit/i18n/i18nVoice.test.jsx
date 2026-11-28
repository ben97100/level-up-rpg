/**
 * Micro et accents (D-23, PR 4) : langue du micro selon la langue du joueur, homophones de la langue,
 * réponses dites ou tapées acceptées sans les accents, états du micro affichés traduits.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, cleanup, render, renderHook } from '@testing-library/react';
import I18nProvider from '../../../i18n/I18nProvider';
import { LOCALES } from '../../../i18n';
import {
    useVoice,
    MIC_OFF_TEXT,
    LISTENING_TEXT,
    MIC_DENIED_TEXT,
    MIC_UNAVAILABLE_TEXT,
} from '../../../hooks/app/useVoice';
import { isCorrectWord, isWrongWord, judgeSpokenAnswer } from '../../../domain/voice';
import { checkAnswer } from '../../../domain/answers';
import { withoutAccents, sameWithoutAccents } from '../../../lib/text';
import QuestionBox from '../../../components/skills/games/QuestionBox';
import { createSaveRepository, LANGUAGE_KEY } from '../../../services/saveRepository';
import { createMemoryStorage } from '../../../services/storage';

const fr = LOCALES.fr.words;
const reading = (answer) => ({ type: 'reading', question: answer, answer });
const wrapperIn = (language) => {
    const saves = createSaveRepository(createMemoryStorage({ [LANGUAGE_KEY]: language }));
    return ({ children }) => <I18nProvider saves={saves}>{children}</I18nProvider>;
};

let mics;
class FakeRecognition {
    constructor() {
        this.start = vi.fn();
        this.stop = vi.fn();
        mics.push(this);
    }
}

beforeEach(() => {
    mics = [];
    for (const level of ['log', 'warn', 'error']) vi.spyOn(console, level).mockImplementation(() => {});
});
afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    document.documentElement.lang = 'en';
});

describe('withoutAccents', () => {
    it('retire les accents, garde les lettres ; rien : texte vide', () => {
        expect(withoutAccents('ÉLÉPHANT')).toBe('ELEPHANT');
        expect(withoutAccents('GÂTEAU')).toBe('GATEAU');
        expect(withoutAccents('ZÈBRE')).toBe('ZEBRE');
        expect(withoutAccents(null)).toBe('');
        expect(sameWithoutAccents('CHÂTEAU', 'CHATEAU')).toBe(true);
        expect(sameWithoutAccents('CHAT', 'CHIEN')).toBe(false);
    });
});

describe('micro : verdict avec accents et homophones français', () => {
    it('mot dit sans ou avec les accents : correct', () => {
        expect(judgeSpokenAnswer('ELEPHANT', reading('ÉLÉPHANT'), fr.homophones)).toBe('correct');
        expect(judgeSpokenAnswer('ÉLÉPHANT', reading('ÉLÉPHANT'), fr.homophones)).toBe('correct');
    });

    it('homophones français : « MÈRE », « MERE » ou « MAIRE » pour « MER » ; un autre mot est faux', () => {
        expect(isCorrectWord('MÈRE', 'MER', fr.homophones)).toBe(true);
        expect(isCorrectWord('MERE', 'MER', fr.homophones)).toBe(true);
        expect(isCorrectWord('MAIRE', 'MER', fr.homophones)).toBe(true);
        expect(isWrongWord('LAC', 'MER', fr.homophones)).toBe(true);
        expect(judgeSpokenAnswer('LAC', reading('MER'), fr.homophones)).toBe('wrong');
    });

    it('sans homophones donnés : ceux de l’anglais', () => {
        expect(isCorrectWord('SON', 'SUN')).toBe(true);
        expect(isWrongWord('DOG', 'CAT')).toBe(true);
    });
});

describe('écriture : réponse tapée sans les accents', () => {
    it('« GATEAU » pour « GÂTEAU » : correct ; même longueur mais faux : faux ; trop court : incomplet', () => {
        expect(checkAnswer('GATEAU', 'GÂTEAU')).toBe('correct');
        expect(checkAnswer('GÂTEAU', 'GÂTEAU')).toBe('correct');
        expect(checkAnswer('BATEAU', 'GÂTEAU')).toBe('wrong');
        expect(checkAnswer('GAT', 'GÂTEAU')).toBe('incomplete');
    });
});

describe('useVoice dans la langue du joueur', () => {
    const start = (language, challengeData) => {
        const onAnswer = vi.fn();
        const { result } = renderHook(
            () =>
                useVoice({
                    battlingSkillId: 'reading',
                    challengeData,
                    onAnswer,
                    getRecognition: () => FakeRecognition,
                }),
            { wrapper: wrapperIn(language) },
        );
        act(() => result.current.startListening('reading'));
        return { onAnswer, mic: mics.at(-1) };
    };

    it('en français : micro réglé sur fr-FR ; « mère » entendu pour « MER » : bonne réponse', () => {
        const { onAnswer, mic } = start('fr', reading('MER'));
        expect(mic.lang).toBe('fr-FR');
        act(() => mic.onresult({ results: [[{ transcript: 'mère' }]] }));
        expect(onAnswer).toHaveBeenCalledWith('reading');
    });

    it('en anglais : micro réglé sur en-US, comme avant', () => {
        expect(start('en', reading('CAT')).mic.lang).toBe('en-US');
    });
});

describe('états du micro affichés traduits (QuestionBox)', () => {
    const shown = (spokenText) =>
        render(<QuestionBox challengeType="reading" challenge={reading('CHAT')} spokenText={spokenText} />, {
            wrapper: wrapperIn('fr'),
        }).container.textContent;

    it.each([
        [MIC_OFF_TEXT, 'Micro coupé'],
        [LISTENING_TEXT, 'Écoute...'],
        [MIC_DENIED_TEXT, 'Micro non autorisé'],
        [MIC_UNAVAILABLE_TEXT, 'Micro indisponible'],
    ])('« %s » → « %s »', (state, french) => {
        expect(shown(state)).toContain(french);
    });

    it('un mot entendu est affiché tel quel', () => {
        expect(shown('CHIEN')).toContain('CHIEN');
    });
});

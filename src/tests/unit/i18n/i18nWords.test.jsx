/**
 * Mots par langue (D-23, PR 4) : partie `words` des fichiers de langue, tirage des mots dans la langue du joueur,
 * question traduite du Nettoyage. Sans partie `words` (anglais), les mots par défaut (src/constants/words.js).
 */
import { describe, it, expect, afterEach } from 'vitest';
import { cleanup, render, renderHook, act } from '@testing-library/react';
import { LOCALES } from '../../../i18n';
import I18nProvider from '../../../i18n/I18nProvider';
import { createChallenge } from '../../../domain/challenges';
import { getWordForDifficulty } from '../../../domain/gameUtils';
import { createSeededRandom } from '../../../lib/rng';
import { WRITING_WORD_INDEX } from '../../../constants/words';
import { useBattle } from '../../../hooks/game/useBattle';
import QuestionBox from '../../../components/skills/games/QuestionBox';
import { createSaveRepository, LANGUAGE_KEY } from '../../../services/saveRepository';
import { createMemoryStorage } from '../../../services/storage';

const fr = LOCALES.fr.words;
const withWords = Object.values(LOCALES).filter((locale) => locale.words);
const savesIn = (language) => createSaveRepository(createMemoryStorage({ [LANGUAGE_KEY]: language }));

afterEach(() => {
    cleanup();
    document.documentElement.lang = 'en';
});

describe('partie `words` de chaque langue qui en a une', () => {
    it('l’anglais n’en a pas (mots par défaut) ; le français en a une', () => {
        expect(LOCALES.en.words).toBeUndefined();
        expect(withWords.map((locale) => locale.code)).toEqual(['fr']);
    });

    it.each(withWords.map((l) => [l.code, l.words]))(
        '%s : lecture, 3 à 8 lettres, chaque mot de la bonne longueur',
        (code, words) => {
            expect(Object.keys(words.reading).map(Number)).toEqual([3, 4, 5, 6, 7, 8]);
            for (const [length, list] of Object.entries(words.reading)) {
                expect(list.length, `${code} ${length} lettres`).toBeGreaterThan(0);
                for (const word of list) expect(word, `${code} : « ${word} »`).toHaveLength(Number(length));
            }
            expect(words.funnyLong.length).toBeGreaterThan(0);
        },
    );

    it.each(withWords.map((l) => [l.code, l.words]))(
        '%s : un nom pour chaque image d’écriture, lettres et espaces seulement',
        (code, words) => {
            expect(Object.keys(words.writingNames).sort()).toEqual(WRITING_WORD_INDEX.map((item) => item.word).sort());
            for (const name of Object.values(words.writingNames))
                expect(name, `${code} : « ${name} »`).toMatch(/^[\p{L} ]+$/u);
        },
    );

    it.each(withWords.map((l) => [l.code, l.words]))(
        '%s : chaque niveau d’écriture (1 à 7) a des mots',
        (code, words) => {
            for (let difficulty = 1; difficulty <= 7; difficulty++) {
                const item = getWordForDifficulty(difficulty, () => 0, words.writingNames);
                expect(item.displayName, `${code} niveau ${difficulty}`).toBeTruthy();
            }
        },
    );

    it.each(withWords.map((l) => [l.code, l.words]))(
        '%s : homophones de mots qui existent en lecture, langue du micro',
        (code, words) => {
            const readingWords = Object.values(words.reading).flat();
            for (const word of Object.keys(words.homophones)) expect(readingWords, `${code} : ${word}`).toContain(word);
            expect(words.speech).toMatch(/^[a-z]{2}-[A-Z]{2}$/);
        },
    );
});

describe('tirage des mots en français', () => {
    it('lecture : un mot de la liste française de la bonne longueur ; niveau 7 : un mot très long', () => {
        const random = createSeededRandom(7);
        for (let difficulty = 1; difficulty <= 6; difficulty++) {
            const { answer } = createChallenge('reading', difficulty, random, fr);
            expect(fr.reading[difficulty + 2]).toContain(answer);
        }
        expect(fr.funnyLong).toContain(createChallenge('reading', 7, random, fr).answer);
    });

    it('écriture : nom français en majuscules, même image que le mot anglais, longueur du niveau', () => {
        const random = createSeededRandom(8);
        const imageOf = Object.fromEntries(WRITING_WORD_INDEX.map((item) => [item.word, item.imagePath]));
        for (let i = 0; i < 30; i++) {
            const challenge = createChallenge('writing', 1, random, fr);
            const id = Object.keys(fr.writingNames).find((word) => fr.writingNames[word] === challenge.displayName);
            expect(challenge.answer).toBe(challenge.displayName.toUpperCase());
            expect(challenge.images).toEqual([imageOf[id]]);
            expect(challenge.answer.replace(/\s/g, '').length).toBeLessThanOrEqual(5); // niveau 1 : 3 à 5 lettres
        }
    });

    it('le niveau dépend de la longueur du nom français : « Poulet » (6 lettres) au niveau 2 (5 à 7), pas au niveau 1 (3 à 5)', () => {
        const names = (difficulty) =>
            Array.from(
                { length: 200 },
                (_, i) => getWordForDifficulty(difficulty, () => i / 200, fr.writingNames).displayName,
            );
        expect(names(2)).toContain('Poulet');
        expect(names(1)).not.toContain('Poulet');
    });
});

describe('écriture : cas de repli (langue incomplète)', () => {
    it('image sans nom dans la langue : nom anglais ; niveau sans mot : mots du niveau 1', () => {
        // Tous les noms donnés font 4 lettres : le niveau 5 (9 à 15 lettres) n'a que les images sans nom (anglais long).
        const onlyCat = Object.fromEntries(WRITING_WORD_INDEX.slice(0, 5).map((item) => [item.word, 'Chat']));
        const fallbackName = getWordForDifficulty(5, () => 0, onlyCat).displayName;
        expect(fallbackName).not.toBe('Chat');
        const allShort = Object.fromEntries(WRITING_WORD_INDEX.map((item) => [item.word, 'Chat']));
        expect(getWordForDifficulty(5, () => 0, allShort)).toMatchObject({ word: 'CHAT', displayName: 'Chat' });
    });
});

describe('combat dans la langue du joueur (useBattle)', () => {
    const reading = { id: 'reading', challengeType: 'reading' };
    const run = (language) => {
        const wrapper = ({ children }) => <I18nProvider saves={savesIn(language)}>{children}</I18nProvider>;
        const { result } = renderHook(() => useBattle({ onStarted: () => {}, onEnded: () => {}, random: () => 0 }), {
            wrapper,
        });
        act(() => result.current.startBattle(reading, { difficulty: 1, level: 1 }));
        return result.current.challengeData.answer;
    };

    it('en français : premier mot de lecture de 3 lettres en français ; en anglais : le mot anglais', () => {
        expect(run('fr')).toBe(fr.reading[3][0]);
        expect(run('en')).toBe('CAT');
    });
});

describe('question du Nettoyage traduite', () => {
    it('« Task Complete? » en anglais, « Tâche terminée ? » en français', () => {
        const manual = { type: 'manual', question: 'Task Complete?', answer: 'yes' };
        const shown = (language) =>
            render(
                <I18nProvider saves={savesIn(language)}>
                    <QuestionBox challengeType="cleaning" challenge={manual} />
                </I18nProvider>,
            ).container.textContent;
        expect(shown('en')).toContain('Task Complete?');
        cleanup();
        expect(shown('fr')).toContain('Tâche terminée ?');
    });
});

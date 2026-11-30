/**
 * D-60 : valeurs de secours du domaine quand les données du jeu sont vides ou incomplètes (listes de monstres vides,
 * palier de difficulté inconnu ou sans réglage, objet d'écriture sans image). Avec les vraies données, ces cas
 * n'arrivent pas : les données sont remplacées ici pour vérifier que le jeu retombe sur une valeur sûre.
 */
import { describe, it, expect, vi } from 'vitest';
import {
    generateMathProblem,
    getItemsForLength,
    getMobForSkill,
    getRandomBoss,
    getRandomFriendlyMob,
    getRandomMiniboss,
    getRandomMob,
    getReadingWord,
} from '../../../domain/gameUtils';
import { memorySettings } from '../../../domain/memory';
import { simonSettings } from '../../../domain/simon';
import { mobImage } from '../../../domain/cardAppearance';
import { BASE_ASSETS, READING_WORDS } from '../../../constants/gameData';

vi.mock('../../../constants/gameData', async (importOriginal) => {
    const original = await importOriginal();
    return {
        ...original,
        HOSTILE_MOBS: {},
        FRIENDLY_MOBS: {},
        MINIBOSS_MOBS: {},
        BOSS_MOBS: {},
        DIFFICULTY_CONTENT: {
            ...original.DIFFICULTY_CONTENT,
            reading: { 1: {}, 2: { charLength: 99 } },
            math: { 1: {}, 2: { operations: ['/'] } },
            memory: { 1: {} },
            patterns: { 1: {} },
        },
        WRITING_WORD_INDEX: [{ word: 'longlonglonglong', displayName: 'Long', length: 16, imagePath: 'long.png' }],
        SPELLING_ITEMS: [
            { word: 'AB', length: 2 },
            { word: 'XYZW', length: 4 },
            { word: 'CDE', length: 3 },
        ],
        BASE_ASSETS: { ...original.BASE_ASSETS, items: { AB: 'ab.png', TNT: 'tnt.png' } },
    };
});

const zero = () => 0;

describe('listes de monstres vides : un monstre de secours', () => {
    it('hostile, ami, mini-boss, boss', () => {
        expect(getRandomMob(null, zero)).toBe('Zombie');
        expect(getRandomFriendlyMob(zero)).toBe('Allay');
        expect(getRandomMiniboss(zero)).toBe('Wither Skeleton');
        expect(getRandomBoss(zero)).toBe('Wither');
    });

    it('compétence hors combat (trivia) sans monstre hostile : Zombie', () => {
        expect(getMobForSkill({ id: 'trivia' }, { level: 1 }, zero)).toBe('Zombie');
    });

    it('image d’un monstre inconnu sans Zombie disponible : l’axolotl rose', () => {
        expect(mobImage({ skillId: 'math', mobName: 'Inconnu', themeData: { assets: { mobs: {} } } })).toEqual({
            src: BASE_ASSETS.axolotls.Pink,
            displayName: 'Zombie',
        });
    });
});

describe('palier de difficulté inconnu ou sans réglage', () => {
    it('lecture : palier inconnu → palier 1 ; sans longueur → 3 lettres ; longueur sans mots → 3 lettres', () => {
        expect(getReadingWord(5, zero)).toBe(READING_WORDS[3][0]);
        expect(getReadingWord(1, zero)).toBe(READING_WORDS[3][0]);
        expect(getReadingWord(2, zero)).toBe(READING_WORDS[3][0]);
    });

    it('maths : palier inconnu → palier 1 ; sans opérations ni bornes → addition entre 1 et 9', () => {
        const problem = generateMathProblem(42, zero);
        expect(problem.question).toBe('1 + 1 = ?');
        expect(generateMathProblem(1, zero).question).toBe('1 + 1 = ?');
    });

    it('maths : division sans bornes réglées → diviseur entre 1 et 12', () => {
        const problem = generateMathProblem(2, zero);
        expect(problem.question).toMatch(/^\d+ ÷ 1 = \?$/);
    });

    it('memory et motifs : réglages absents → valeurs par défaut', () => {
        expect(memorySettings(9)).toEqual({ pairs: 3, gridCols: 4 });
        expect(simonSettings(9)).toEqual({ axolotlCount: 2, resetSequence: false });
    });
});

describe('jeu d’écriture : aucun mot de la bonne longueur', () => {
    it('deux objets combinés ; image manquante → TNT', () => {
        expect(getItemsForLength(5, zero)).toEqual({
            items: [
                { word: 'AB', length: 2 },
                { word: 'CDE', length: 3 },
            ],
            combinedAnswer: 'ABCDE',
            images: ['ab.png', 'tnt.png'],
        });
        expect(getItemsForLength(7, zero).images).toEqual(['tnt.png', 'tnt.png']); // XYZW + CDE
    });
});

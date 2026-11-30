/**
 * Tests unitaires de src/domain/games.js (D-06 étape 6) : fiches de règles des mini-jeux.
 */
import { describe, it, expect } from 'vitest';
import { GAMES, DEFAULT_RULES, gameRules, fixedChallengeFor, cardFlags } from '../../../domain/games';
import { SKILL_DATA } from '../../../constants/gameData';

describe('gameRules', () => {
    it('une fiche par jeu du carrousel', () => {
        expect(Object.keys(GAMES).sort()).toEqual(SKILL_DATA.map((s) => s.id).sort());
    });

    it('fiche = règles par défaut + ce qui change ; jeu inconnu : règles par défaut', () => {
        expect(gameRules('math')).toEqual({ ...DEFAULT_RULES, ...GAMES.math });
        expect(gameRules('math').wrongAnswerCostsHeart).toBe(true);
        expect(gameRules('patterns').wrongAnswerCostsHeart).toBe(true); // D-62
        expect(gameRules('writing').wrongAnswerCostsHeart).toBe(true); // D-68
        expect(gameRules('inconnu')).toEqual(DEFAULT_RULES);
    });
});

describe('fixedChallengeFor', () => {
    it('question fixe de Memory et Simon ; sinon null', () => {
        expect(fixedChallengeFor('memory')).toEqual({ type: 'memory', question: 'Find Pairs!', answer: 'WIN' });
        expect(fixedChallengeFor('patterns').question).toBe('Simon Says!');
        expect(fixedChallengeFor('math')).toBeNull();
    });
});

describe('cardFlags', () => {
    it('Memory en combat : mob caché, pas de sélecteur ; au carrousel : nom du mob caché', () => {
        expect(cardFlags(gameRules('memory'), { isBattling: true, unlockedDifficulty: 3 })).toEqual({
            hidesMob: true,
            showMobName: false,
            showDifficulty: false,
            listensToVoice: false,
        });
        expect(cardFlags(gameRules('memory'), { isBattling: false, unlockedDifficulty: 3 }).showDifficulty).toBe(true);
    });

    it('Lecture en combat : micro ; au carrousel : nom du mob, sélecteur dès la difficulté 2 débloquée', () => {
        expect(cardFlags(gameRules('reading'), { isBattling: true, unlockedDifficulty: 1 }).listensToVoice).toBe(true);
        expect(cardFlags(gameRules('reading'), { isBattling: false, unlockedDifficulty: 2 })).toMatchObject({
            showMobName: true,
            showDifficulty: true,
        });
        expect(cardFlags(gameRules('reading'), { isBattling: false, unlockedDifficulty: 1 }).showDifficulty).toBe(
            false,
        );
        expect(cardFlags(gameRules('cleaning'), { isBattling: false, unlockedDifficulty: 7 }).showDifficulty).toBe(
            false,
        );
    });
});

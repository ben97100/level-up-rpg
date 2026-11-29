/**
 * D-43 : le trivia ne compte pas pour « Jack of All Trades » (skill_mastery). Ce succès garde son comportement :
 * il suit le niveau le plus bas des 6 autres compétences, quel que soit le niveau du trivia.
 */
import { describe, it, expect } from 'vitest';
import { ACHIEVEMENTS } from '../../../constants/achievements';
import { gameRules } from '../../../domain/games';

const skills = (levels) => Object.fromEntries(Object.entries(levels).map(([id, level]) => [id, { level }]));
const six = { reading: 20, math: 30, writing: 25, cleaning: 40, memory: 22, patterns: 35 };

describe('skill_mastery et le trivia', () => {
    const progress = (levels) => ACHIEVEMENTS.skill_mastery.getProgress({}, skills(levels));

    it('le trivia est la seule fiche qui ne compte pas pour la maîtrise', () => {
        expect(gameRules('trivia').countsForMastery).toBe(false);
        ['reading', 'math', 'writing', 'cleaning', 'memory', 'patterns'].forEach((id) =>
            expect(gameRules(id).countsForMastery).not.toBe(false),
        );
    });

    it('niveau 1 au trivia : la progression ne baisse pas', () => {
        expect(progress(six)).toBe(20);
        expect(progress({ ...six, trivia: 1 })).toBe(20);
    });

    it('trivia très haut : la progression ne monte pas non plus', () => {
        expect(progress({ ...six, trivia: 200 })).toBe(20);
    });

    it('un autre jeu au niveau le plus bas continue de compter', () => {
        expect(progress({ ...six, memory: 3, trivia: 50 })).toBe(3);
    });

    it('seulement le trivia : aucune compétence comptée, progression 0', () => {
        expect(progress({ trivia: 99 })).toBe(0);
    });
});

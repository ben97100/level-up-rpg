/**
 * Tests unitaires de src/domain/cards.js (D-05 étape 11).
 */
import { describe, it, expect } from 'vitest';
import { cardStyle, auraForSkill, CARD_SPACING } from '../../../domain/cards';

const free = { isBattling: false, locked: false };

describe('cardStyle', () => {
    it('carte du centre : agrandie, nette, au premier plan', () => {
        expect(cardStyle(0, free)).toEqual({
            transform: 'translateX(0px) translateY(-55px) rotateX(0deg) scale(1.1)',
            opacity: 1,
            zIndex: 20,
            filter: 'none',
            cursor: 'default',
            transitionTimingFunction: 'cubic-bezier(0.4, 0.0, 0.2, 1)',
        });
    });

    it.each([
        [1, 'translateX(320px) translateY(-30px) rotateX(-4deg) scale(0.85)', 0.6, 9],
        [-2, 'translateX(-640px) translateY(20px) rotateX(-8deg) scale(0.85)', 0.3, 8],
        [3, 'translateX(960px) translateY(75px) rotateX(-12deg) scale(0.85)', 0, 7],
    ])(
        'position %i : courbe, rotation, transparence et plan selon la distance',
        (offset, transform, opacity, zIndex) => {
            expect(cardStyle(offset, free)).toMatchObject({
                transform,
                opacity,
                zIndex,
                filter: 'brightness(0.5) blur(1px)',
                cursor: 'pointer',
            });
            expect(CARD_SPACING).toBe(320);
        },
    );

    it('carte en combat : tout devant ; carrousel bloqué : plus de main sur les côtés', () => {
        expect(cardStyle(0, { isBattling: true, locked: true }).zIndex).toBe(50);
        expect(cardStyle(1, { isBattling: false, locked: true }).cursor).toBe('default');
    });
});

describe('auraForSkill', () => {
    const skill = (level) => ({
        level,
        readingMobAura: 'r',
        mathMobAura: 'm',
        writingMobAura: 'w',
        patternMobAura: 'p',
        currentMinibossAura: 'M',
        currentBossAura: 'B',
    });

    it('Memory et Cleaning : pas d’aura', () => {
        expect(auraForSkill({ id: 'memory' }, skill(20))).toBeNull();
        expect(auraForSkill({ id: 'cleaning' }, skill(10))).toBeNull();
    });

    it('boss (niveau 20) et mini-boss (niveau 10) : leur aura', () => {
        expect(auraForSkill({ id: 'math' }, skill(20))).toBe('B');
        expect(auraForSkill({ id: 'math' }, skill(10))).toBe('M');
    });

    it('mob normal : l’aura propre à chaque compétence ; absente ou inconnue : null', () => {
        expect(['reading', 'math', 'writing', 'patterns'].map((id) => auraForSkill({ id }, skill(1)))).toEqual([
            'r',
            'm',
            'w',
            'p',
        ]);
        expect(auraForSkill({ id: 'reading' }, { level: 1 })).toBeNull();
        expect(auraForSkill({ id: 'dance' }, skill(1))).toBeNull();
    });
});

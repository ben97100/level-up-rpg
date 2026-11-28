/**
 * Tests unitaires de src/domain/cardAppearance.js (D-06 étape 5).
 */
import { describe, it, expect } from 'vitest';
import {
    PRESTIGE_LEVEL,
    levelStyle,
    borderEffect,
    buttonStyleFrom,
    mobImage,
    mobNameWithAura,
    hpPercent,
    xpProgress,
    difficultyImage,
} from '../../../domain/cardAppearance';
import { THEME_CONFIG, HOSTILE_MOBS, BOSS_MOBS, DIFFICULTY_IMAGES } from '../../../constants/gameData';
import { calculateXPToLevel } from '../../../domain/gameUtils';
import { AURA_ADJECTIVES } from '../../../domain/mobDisplayUtils';

const theme = THEME_CONFIG.minecraft;

describe('levelStyle', () => {
    it('paliers : base sous 20, puis un style tous les 20 niveaux ; niveau inconnu : base', () => {
        expect(levelStyle(19)).toEqual({ textColor: 'text-white', borderClass: 'border-stone-500' });
        expect(levelStyle(20)).toEqual({ textColor: 'text-amber-700', borderClass: 'border-wood' });
        expect(levelStyle(159)).toEqual({ textColor: 'text-gray-500', borderClass: 'border-netherite' });
        expect(levelStyle(500)).toEqual({ textColor: 'text-rainbow', borderClass: 'border-netherite' });
        expect(levelStyle(undefined)).toEqual({ textColor: 'text-white', borderClass: 'border-stone-500' });
        expect(PRESTIGE_LEVEL).toBe(20);
    });
});

describe('borderEffect', () => {
    it('pas au centre, ou aucune bordure : rien', () => {
        expect(borderEffect({ isCenter: false, selectedBorder: 'rainbow' })).toEqual({ effectClass: '', style: {} });
        expect(borderEffect({ isCenter: true, selectedBorder: null })).toEqual({ effectClass: '', style: {} });
    });

    it('solid : jaune fixe ; solid-picker : couleur choisie, jaune si aucune', () => {
        expect(
            borderEffect({ isCenter: true, selectedBorder: 'solid', borderColor: '#000000' }).style.borderColor,
        ).toBe('#FFD700');
        expect(borderEffect({ isCenter: true, selectedBorder: 'solid-picker', borderColor: '#123456' }).style).toEqual({
            borderColor: '#123456',
            boxShadow: '0 0 20px #123456, 0 0 40px #123456',
        });
        expect(borderEffect({ isCenter: true, selectedBorder: 'solid-picker' }).style.borderColor).toBe('#FFD700');
    });

    it('effets : classe ; gradient et sparkle reçoivent la couleur (jaune par défaut)', () => {
        expect(borderEffect({ isCenter: true, selectedBorder: 'gradient' })).toEqual({
            effectClass: 'border-effect-gradient',
            style: { '--border-color': '#FFD700' },
        });
        expect(borderEffect({ isCenter: true, selectedBorder: 'rainbow', borderColor: '#111111' })).toEqual({
            effectClass: 'border-effect-rainbow',
            style: {},
        });
    });
});

describe('buttonStyleFrom', () => {
    it('dégradé de 2 couleurs : bouton du même dégradé, ombre assombrie (−40, plancher 0)', () => {
        expect(buttonStyleFrom({ background: 'linear-gradient(#ff8040, #102030)' })).toEqual({
            background: 'linear-gradient(to bottom, #ff8040, #102030)',
            boxShadow: '0 6px 0 #000008',
            borderColor: '#ff8040',
        });
    });

    it('sans dégradé (ou sans fond) : violet', () => {
        expect(buttonStyleFrom({ background: 'red' }).borderColor).toBe('#a855f7');
        expect(buttonStyleFrom(undefined).borderColor).toBe('#a855f7');
    });
});

describe('mob affiché', () => {
    it('mobImage : ferme (Memory), coffre ou axolotl (Nettoyage), boss connu, sinon Zombie', () => {
        expect(mobImage({ skillId: 'memory', mobName: 'Bee', themeData: theme })).toEqual({
            src: 'assets/skills/farm_icon.png',
            displayName: 'Bee',
        });
        expect(mobImage({ skillId: 'cleaning', mobName: 'Inconnu', themeData: theme }).displayName).toBe('Inconnu');
        expect(mobImage({ skillId: 'math', mobName: 'Wither', themeData: theme }).src).toBe(BOSS_MOBS.Wither);
        expect(mobImage({ skillId: 'patterns', mobName: 'Inconnu', themeData: theme })).toEqual({
            src: HOSTILE_MOBS.Zombie,
            displayName: 'Zombie',
        });
    });

    it('mobNameWithAura : adjectif seulement en combat et pour une aura connue', () => {
        const aura = Object.keys(AURA_ADJECTIVES)[0];
        expect(mobNameWithAura('Zombie', aura, true)).toBe(`${AURA_ADJECTIVES[aura]} Zombie`);
        expect(mobNameWithAura('Zombie', aura, false)).toBe('Zombie');
        expect(mobNameWithAura('Zombie', 'inconnue', true)).toBe('Zombie');
        expect(mobNameWithAura('Zombie', null, true)).toBe('Zombie');
    });
});

describe('PV, XP, difficulté', () => {
    it('hpPercent : arrondi ; inconnus : 100 %', () => {
        expect(hpPercent({ mobHealth: 20, mobMaxHealth: 60 })).toBe(33);
        expect(hpPercent({})).toBe(100);
    });

    it('xpProgress : XP à atteindre et pourcentage plafonné', () => {
        const xpToLevel = calculateXPToLevel(1, 1);
        expect(xpProgress(1, 1, 0)).toEqual({ xpToLevel, percent: 0 });
        expect(xpProgress(1, 1, xpToLevel * 3).percent).toBe(100);
    });

    it('difficultyImage : image de la difficulté, ou de la difficulté 1 si inconnue', () => {
        expect(difficultyImage(3)).toBe(DIFFICULTY_IMAGES[3]);
        expect(difficultyImage(42)).toBe(DIFFICULTY_IMAGES[1]);
    });
});

/**
 * Caractérisation D-20 : fige les libellés « Minecraft » affichés en jeu AVANT leur remplacement
 * par des noms neutres. Les libellés changeront (avec accord) ; le lien palier → badge doit rester.
 */
import { describe, it, expect } from 'vitest';
import {
    BADGE_TIERS,
    BASE_ASSETS,
    SKILL_DATA,
    SPELLING_ITEMS,
    THEME_CONFIG,
    THEMES_LIST,
} from '../../../constants/gameData';
import { BADGE_BORDER_NAMES } from '../../../domain/cosmetics';

const skill = (id) => SKILL_DATA.find((s) => s.id === id);

describe('thème minecraft : libellé', () => {
    it('affiche « Blockcraft » dans la config et dans la liste des thèmes', () => {
        expect(THEME_CONFIG.minecraft.name).toBe('Blockcraft');
        expect(THEMES_LIST.find((t) => t.id === 'minecraft').name).toBe('Blockcraft');
    });
});

describe('skills : libellés de fantaisie', () => {
    it('reading : Rune Table / Cast!', () => {
        expect(skill('reading').fantasyName).toBe('Rune Table');
        expect(skill('reading').actionName).toBe('Cast!');
    });

    it('math : Spark Circuit et sa description', () => {
        expect(skill('math').fantasyName).toBe('Spark Circuit');
        expect(skill('math').taskDescription).toContain('spark circuits');
    });
});

describe('paliers et bordures', () => {
    it("le 7e palier s'appelle Netherite", () => {
        expect(BADGE_TIERS.map((t) => t.title)).toEqual([
            'Wood',
            'Stone',
            'Gold',
            'Iron',
            'Emerald',
            'Diamond',
            'Black Titanium',
            'Obsidian',
        ]);
        expect(BADGE_BORDER_NAMES[6]).toBe('Black Titanium');
    });

    it('chaque palier a son badge ; les bordures suivent les paliers (lien à garder après renommage)', () => {
        BADGE_TIERS.forEach((tier, i) => {
            expect(BASE_ASSETS.badges[tier.title]).toMatch(/^assets\/badges\//);
            expect(BADGE_BORDER_NAMES[i]).toBe(tier.title);
        });
    });
});

describe("jeu d'écriture : mots Minecraft", () => {
    it('contient CIRCUITS (8) et ALUMINIUM (9)', () => {
        expect(SPELLING_ITEMS).toContainEqual({ word: 'CIRCUITS', length: 8 });
        expect(SPELLING_ITEMS).toContainEqual({ word: 'ALUMINIUM', length: 9 });
    });
});

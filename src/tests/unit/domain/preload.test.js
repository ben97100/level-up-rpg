/**
 * Écran de chargement (D-24), src/domain/preload.js : tests unitaires des fonctions pures.
 */
import { describe, it, expect } from 'vitest';
import { DEFAULT_THEME_ID, cssUrl, progressPercent, startupImages } from '../../../domain/preload';
import { BASE_ASSETS } from '../../../constants/baseAssets';
import { THEME_CONFIG, THEMES_LIST } from '../../../constants/themes';

describe('cssUrl', () => {
    it("extrait le chemin d'un url(...) CSS, avec ou sans guillemets", () => {
        expect(cssUrl("url('assets/themes/kpop.jpg')")).toBe('assets/themes/kpop.jpg');
        expect(cssUrl('url("assets/a.png")')).toBe('assets/a.png');
        expect(cssUrl('url( assets/b.png )')).toBe('assets/b.png');
    });

    it('rien ou pas de url(...) : null', () => {
        expect(cssUrl(undefined)).toBeNull();
        expect(cssUrl('')).toBeNull();
        expect(cssUrl('none')).toBeNull();
    });
});

describe('startupImages', () => {
    it('thème actif : fond, logo, vignettes des thèmes, icônes des compétences, dans cet ordre', () => {
        const images = startupImages('kpop');
        expect(images[0]).toBe('assets/themes/kpop.jpg');
        expect(images[1]).toBe(THEME_CONFIG.kpop.assets.logo);
        expect(images).toEqual(expect.arrayContaining(THEMES_LIST.map((item) => item.img)));
        expect(images.slice(-6)).toEqual(Object.values(BASE_ASSETS.skillIcons));
    });

    it('sans doublon : le fond de Blockcraft est aussi sa vignette', () => {
        const images = startupImages('minecraft');
        expect(new Set(images).size).toBe(images.length);
        expect(images.filter((url) => url === 'assets/themes/minecraft.png')).toHaveLength(1);
        expect(images).toHaveLength(1 + 1 + 3 + 6); // fond, logo, 3 autres vignettes, 6 icônes (D-39 PR 2 : 3 → 5 ; D-57 : 5 → 3)
    });

    it('thème absent ou inconnu : celui par défaut', () => {
        expect(startupImages(undefined)).toEqual(startupImages(DEFAULT_THEME_ID));
        expect(startupImages('nope')).toEqual(startupImages(DEFAULT_THEME_ID));
    });

    it('chaque thème donne une liste de chemins non vides', () => {
        for (const id of Object.keys(THEME_CONFIG)) {
            const images = startupImages(id);
            expect(images.length).toBeGreaterThan(6);
            for (const url of images) expect(url).toMatch(/^assets\//);
        }
    });
});

describe('progressPercent', () => {
    it('pourcentage entier, arrondi vers le bas', () => {
        expect(progressPercent(0, 11)).toBe(0);
        expect(progressPercent(1, 3)).toBe(33);
        expect(progressPercent(2, 3)).toBe(66);
        expect(progressPercent(11, 11)).toBe(100);
    });

    it('rien à charger : 100 ; jamais hors de 0 à 100', () => {
        expect(progressPercent(0, 0)).toBe(100);
        expect(progressPercent(5, 3)).toBe(100);
        expect(progressPercent(-1, 3)).toBe(0);
    });
});

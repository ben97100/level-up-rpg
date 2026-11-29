/**
 * D-39 PR 2 : chaque thème est complet. Un thème ajouté dans THEME_CONFIG doit avoir sa vignette dans le choix des
 * thèmes, et chaque image qu'il déclare (fond, logo, dos des cartes, vignette) doit exister dans public/.
 * Ses traductions sont vérifiées par le test « mêmes clés que l'anglais » (clés themes.<id>.*).
 */
import { existsSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { THEME_CONFIG, THEMES_LIST } from '../../../constants/themes';
import { cssUrl } from '../../../domain/preload';
import { LOCALES } from '../../../i18n';

describe('chaque thème est complet (D-39)', () => {
    it('chaque thème de THEME_CONFIG est dans la liste des thèmes, une seule fois', () => {
        expect(THEMES_LIST.map((t) => t.id).sort()).toEqual(Object.keys(THEME_CONFIG).sort());
    });

    // D-39 PR 2 : les 4 fichiers déclarés mais absents (kpop/pokemon/spy) pointent vers ceux du thème par défaut.
    it.each(THEMES_LIST.map((t) => [t.id, t]))('thème %s : ses images existent', (id, { img }) => {
        const { style, assets } = THEME_CONFIG[id];
        [img, cssUrl(style.backgroundImage), assets.logo, assets.cardBack].forEach((path) =>
            expect(existsSync(`public/${path}`), path).toBe(true),
        );
    });

    it.each(['fantasy', 'scifi'])('nouveau thème %s : 7 compétences, nommées et traduites', (id) => {
        const skills = THEME_CONFIG[id].skills;
        expect(Object.keys(skills)).toEqual(['reading', 'math', 'writing', 'cleaning', 'memory', 'patterns', 'trivia']);
        Object.entries(skills).forEach(([skillId, { name, boss }]) => {
            expect(name && boss).toBeTruthy();
            expect(LOCALES.fr.messages[`themes.${id}.skills.${skillId}`]).toBeTruthy();
        });
        expect(LOCALES.fr.messages[`themes.${id}.name`]).toBeTruthy();
    });
});

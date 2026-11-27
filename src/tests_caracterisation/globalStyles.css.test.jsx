/**
 * Caractérisation D-11 : fige le CSS global de `GlobalStyles`, écrit à l'origine dans une chaîne injectée au rendu.
 * - le texte complet des règles, espaces normalisés (l'indentation a changé), sans la ligne `@import` de la police ;
 * - la liste ordonnée des blocs de premier niveau (sélecteurs et @keyframes) : l'ordre compte pour la cascade ;
 * - la police VT323 est aussi chargée par `index.css` (l'`@import` de GlobalStyles était un doublon).
 * Étape 2 de D-11, avec accord : le CSS est déplacé dans `src/styles/*.css` ; seule `readGlobalCss` a changé
 * (elle lit les fichiers au lieu de la balise <style> rendue). Le fichier .snap est resté identique :
 * c'est la preuve que le CSS n'a pas changé.
 * Puis, avec accord, pour passer `npm run format` sur ces fichiers : comparaison en forme canonique (`canonical`),
 * snapshot régénéré sur les fichiers encore non formatés, et resté identique après Prettier.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';

// Lu sur le disque, depuis la racine du projet (comme sounds.files.test.js) :
// dans Vitest, l'import `?raw` d'un fichier .css renvoie une chaîne vide.
const indexCss = readFileSync(resolve('src/index.css'), 'utf8');

/** Fichiers importés par GlobalStyles.jsx, dans le même ordre. */
const GLOBAL_CSS_FILES = ['base', 'card-borders', 'carousel', 'auras', 'achievement-borders'];

/** Lit le CSS global : les fichiers de `src/styles/`, mis bout à bout dans l'ordre des imports. */
const readGlobalCss = () =>
    GLOBAL_CSS_FILES.map((name) => readFileSync(resolve(`src/styles/${name}.css`), 'utf8')).join('\n');

const FONT_IMPORT = /^@import url\('https:\/\/fonts\.googleapis\.com\/css2\?family=VT323&display=swap'\);$/;

/**
 * Forme canonique d'un morceau de CSS : ignore ce que Prettier change sans changer le sens.
 * Espaces (réduits à un seul, retirés autour de la ponctuation), guillemets (`'` → `"`),
 * casse des couleurs hexadécimales, guillemets des valeurs d'attribut (`[type=range]` → `[type="range"]`).
 */
const canonical = (text) =>
    text
        .replace(/\s+/g, ' ')
        .replace(/\s*([{}:;,()>])\s*/g, '$1')
        .replace(/'/g, '"')
        .replace(/#[0-9a-fA-F]{3,8}\b/g, (hex) => hex.toLowerCase())
        .replace(/\[([\w-]+)=([\w-]+)\]/g, '[$1="$2"]')
        .trim();

/** Met de côté l'`@import` de la police, passe en forme canonique, puis coupe après `{`, `}` et `;` pour la lecture. */
const normalize = (css) =>
    canonical(
        css
            .split('\n')
            .filter((line) => !FONT_IMPORT.test(line.trim()))
            .join('\n'),
    )
        .replace(/([{};])/g, '$1\n')
        .trim();

/** Blocs de premier niveau, dans l'ordre : ce qui précède chaque `{` hors de tout bloc (commentaires retirés). */
const topLevelBlocks = (css) => {
    const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const blocks = [];
    let depth = 0;
    let prelude = '';
    for (const char of text) {
        if (char === '{') {
            if (depth === 0) blocks.push(canonical(prelude));
            depth += 1;
            prelude = '';
        } else if (char === '}') {
            depth -= 1;
            prelude = '';
        } else if (char === ';' && depth === 0) {
            prelude = '';
        } else if (depth === 0) {
            prelude += char;
        }
    }
    return blocks;
};

describe('CSS global : contenu', () => {
    it('le texte des règles est inchangé', () => {
        expect(normalize(readGlobalCss())).toMatchSnapshot();
    });

    it('les blocs de premier niveau sont inchangés, dans le même ordre', () => {
        expect(topLevelBlocks(readGlobalCss())).toMatchSnapshot();
    });

    it('définit 32 animations @keyframes', () => {
        const keyframes = topLevelBlocks(readGlobalCss()).filter((block) => block.startsWith('@keyframes'));
        expect(keyframes).toHaveLength(32);
        expect(new Set(keyframes).size).toBe(32);
    });
});

describe('CSS global : police', () => {
    it('index.css charge la police VT323 en première ligne', () => {
        expect(indexCss.split('\n')[0]).toMatch(FONT_IMPORT);
    });
});

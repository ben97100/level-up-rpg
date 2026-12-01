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
 * D-32 : fige aussi les déclarations qui s'appliquent vraiment à `body` et `.scrollbar-hide`, écrites à la fois
 * dans `index.css` (dans une `@layer`) et dans `base.css` (hors couche). Ne doit pas changer quand on retire le doublon.
 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';

// Lu sur le disque, depuis la racine du projet (comme sounds.files.test.js) :
// dans Vitest, l'import `?raw` d'un fichier .css renvoie une chaîne vide.
const indexCss = readFileSync(resolve('src/app/index.css'), 'utf8');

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

    // D-52 : + aura-glow et aura-glow-zap (32 → 34). D-54 : - 7 animations mortes des classes .aura-* (34 → 27).
    it('définit 27 animations @keyframes', () => {
        const keyframes = topLevelBlocks(readGlobalCss()).filter((block) => block.startsWith('@keyframes'));
        expect(keyframes).toHaveLength(27);
        expect(new Set(keyframes).size).toBe(27);
    });
});

/**
 * La police VT323 est-elle fournie par ce CSS ? (D-24) Soit par un `@import` (Google Fonts, avant D-24),
 * soit par un `@font-face` qui la déclare (fichier dans le dépôt, après D-24).
 */
const providesVT323 = (css) =>
    /@import url\([^)]*family=VT323/.test(css) || /@font-face\s*\{[^}]*font-family:\s*['"]?VT323['"]?/.test(css);

describe('CSS global : police', () => {
    // D-24 (régression) : un @import placé après une règle est ignoré par le navigateur ; avec le @font-face
    // écrit avant `@import 'tailwindcss'`, tout Tailwind disparaissait du build (CSS 80 → 23 kB) sans test rouge.
    it('index.css : aucune règle avant ses @import (sinon Tailwind est ignoré)', () => {
        const css = indexCss.replace(/\/\*[\s\S]*?\*\//g, ''); // commentaires retirés
        const imports = [...css.matchAll(/@import\s+([^;]+);/g)];
        expect(imports.map((m) => m[1].trim())).toEqual(["'tailwindcss'"]);
        const firstRule = css.indexOf('{');
        for (const m of imports) expect(m.index).toBeLessThan(firstRule);
    });

    it('index.css fournit la police VT323, utilisée par body (caractérisation D-24)', () => {
        expect(providesVT323(indexCss)).toBe(true);
        expect(effectiveDeclarations('body')['font-family']).toBe('"VT323",monospace');
    });

    // D-24 (test modifié avec accord) : attendait l'`@import` Google Fonts en première ligne ;
    // la police est maintenant un fichier du dépôt, déclarée par `@font-face`, sans appel à Google.
    // Police (2026-12-01, test modifié) : il figeait l'adresse `./assets/fonts/`, fausse depuis le déplacement
    // d'index.css dans src/app/ ; l'adresse est relative à src/app/, donc `../assets/fonts/` (voir cssUrls.files.test.js).
    it('index.css déclare la police VT323 depuis le dépôt, sans Google Fonts (D-24)', () => {
        expect(indexCss).not.toMatch(/fonts\.googleapis\.com|fonts\.gstatic\.com/);
        const sources = [...indexCss.matchAll(/url\('\.\.\/assets\/fonts\/([\w-]+\.woff2)'\)/g)].map((m) => m[1]);
        expect(sources).toEqual(['VT323-latin-ext.woff2', 'VT323-latin.woff2']);
        for (const file of sources) expect(existsSync(resolve(`src/assets/fonts/${file}`))).toBe(true);
        expect(existsSync(resolve('src/assets/fonts/OFL.txt'))).toBe(true);
    });
});

/**
 * Règles d'un sélecteur dans un fichier CSS, dans l'ordre : `{ layered, declarations }`.
 * Ne lit que les blocs sans bloc imbriqué (règles simples) ; `layered` vaut vrai si la règle est à l'intérieur
 * d'un autre bloc (dans `index.css`, seulement des `@layer`).
 */
const rulesFor = (css, selector) => {
    const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const rules = [];
    for (const match of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        if (canonical(match[1]) !== selector) continue;
        const before = text.slice(0, match.index);
        const layered = before.split('{').length > before.split('}').length;
        const declarations = match[2]
            .split(';')
            .map((declaration) => declaration.split(':').map((part) => canonical(part)))
            .filter(([property]) => property);
        rules.push({ layered, declarations });
    }
    return rules;
};

/**
 * Déclarations qui s'appliquent à un sélecteur, d'après `index.css` puis le CSS global :
 * une règle hors couche l'emporte sur une règle dans une `@layer`, quel que soit l'ordre ; sinon la dernière gagne.
 */
const effectiveDeclarations = (selector) => {
    const rules = [...rulesFor(indexCss, selector), ...rulesFor(readGlobalCss(), selector)];
    const ordered = [...rules.filter((rule) => rule.layered), ...rules.filter((rule) => !rule.layered)];
    return Object.fromEntries(ordered.flatMap((rule) => rule.declarations));
};

describe('CSS global : règles écrites dans index.css et base.css (D-32)', () => {
    it('body : marge, police, défilement, fond, sélection', () => {
        expect(effectiveDeclarations('body')).toEqual({
            margin: '0',
            'font-family': '"VT323",monospace',
            overflow: 'hidden',
            'background-color': '#1c1917',
            'user-select': 'none',
        });
    });

    it('.scrollbar-hide : barre de défilement cachée', () => {
        expect(effectiveDeclarations('.scrollbar-hide')).toEqual({
            '-ms-overflow-style': 'none',
            'scrollbar-width': 'none',
        });
        expect(effectiveDeclarations('.scrollbar-hide::-webkit-scrollbar')).toEqual({ display: 'none' });
    });
});

describe('CSS global : pas de règle en double (D-32, régression)', () => {
    it.each(['body', '.scrollbar-hide', '.scrollbar-hide::-webkit-scrollbar'])(
        '%s est écrit une seule fois',
        (selector) => {
            const rules = [...rulesFor(indexCss, selector), ...rulesFor(readGlobalCss(), selector)];
            expect(rules).toHaveLength(1);
        },
    );
});

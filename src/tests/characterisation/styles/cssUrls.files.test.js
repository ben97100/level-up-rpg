/**
 * Chaque fichier demandé par une feuille de style (`url(...)`) existe-t-il à l'adresse écrite ?
 * Une adresse relative se lit depuis le dossier du fichier CSS. Si le fichier n'y est pas, Vite le laisse tel quel
 * (« didn't resolve at build time ») et le navigateur le cherche à côté du CSS construit : introuvable.
 * Police VT323 : `src/app/index.css` demandait `./assets/fonts/…` depuis son déplacement dans `src/app/` (commit d35fc19),
 * alors que les fichiers sont dans `src/assets/fonts/` ; tout le jeu s'affichait avec une police de secours.
 */
import { describe, it, expect } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

// Les tests sont lancés depuis la racine du projet (npm test).
const CSS_FILES = [
    'src/app/index.css',
    ...readdirSync('src/styles')
        .filter((name) => name.endsWith('.css'))
        .map((name) => join('src/styles', name)),
];

// Adresses relatives (ni http(s):, ni data:) de chaque feuille, avec le fichier qu'elles désignent.
const relativeUrls = CSS_FILES.flatMap((file) =>
    [...readFileSync(file, 'utf8').matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)]
        .map((match) => match[1])
        .filter((url) => !/^(https?:|data:|#)/.test(url))
        .map((url) => [file, url, resolve(dirname(file), url)]),
);

describe('fichiers demandés par les feuilles de style', () => {
    it('les polices VT323 sont bien demandées par index.css', () => {
        expect(relativeUrls.map(([, url]) => url.split('/').pop())).toEqual(
            expect.arrayContaining(['VT323-latin-ext.woff2', 'VT323-latin.woff2']),
        );
    });

    it.each(relativeUrls)('%s : « %s » existe', (_file, _url, path) => {
        expect(existsSync(path)).toBe(true);
    });
});

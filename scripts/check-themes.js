/**
 * Vérification des fichiers des thèmes (D-39) : `npm run themes:check` (ou `npm run themes:check -- --theme=kpop`).
 * Pour chaque thème de src/assets/themes/, liste les fichiers fournis, manquants (le thème par défaut les remplace)
 * et ceux qui n'ont pas la taille attendue. Lit lui-même les dimensions des PNG, GIF et JPEG (aucune dépendance).
 * Liste des fichiers attendus : src/themes/themeSpec.json. Guide : docs/guides/AJOUTER_UN_THEME.md.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';

const SPEC = JSON.parse(readFileSync(new URL('../src/themes/themeSpec.json', import.meta.url), 'utf8'));

/** Dimensions d'une image PNG, GIF ou JPEG (octets du fichier) ; format non reconnu : null. */
export const imageSize = (bytes) => {
    if (bytes.length >= 24 && bytes.readUInt32BE(0) === 0x89504e47) {
        return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)]; // PNG : en-tête IHDR
    }
    if (bytes.length >= 10 && bytes.toString('ascii', 0, 3) === 'GIF') {
        return [bytes.readUInt16LE(6), bytes.readUInt16LE(8)];
    }
    if (bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8) return jpegSize(bytes);
    return null;
};

// JPEG : parcourt les segments jusqu'à l'en-tête d'image (SOF0 à SOF15, sauf DHT, JPG, DAC).
const jpegSize = (bytes) => {
    let offset = 2;
    while (offset + 9 < bytes.length) {
        if (bytes[offset] !== 0xff) return null;
        const marker = bytes[offset + 1];
        const length = bytes.readUInt16BE(offset + 2);
        if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
            return [bytes.readUInt16BE(offset + 7), bytes.readUInt16BE(offset + 5)];
        }
        offset += 2 + length;
    }
    return null;
};

/** Tous les fichiers d'un dossier, chemins relatifs (« mobs/zombie.gif »). */
const listFiles = (dir, base = dir) =>
    readdirSync(dir).flatMap((name) => {
        const path = join(dir, name);
        return statSync(path).isDirectory() ? listFiles(path, base) : [relative(base, path).split('\\').join('/')];
    });

/** Liste des fichiers attendus : { key, kind, size? } (même règle que src/domain/themeFiles.js). */
export const expectedFiles = () => [
    ...Object.entries(SPEC.images).map(([key, size]) => ({ key, kind: 'image', size })),
    ...Object.keys(SPEC.mobs).map((slug) => ({ key: `mobs/${slug}`, kind: 'image', size: SPEC.tailleMob })),
    ...Object.values(SPEC.sonsInterface).map((name) => ({ key: `sons/${name}`, kind: 'son' })),
    ...Object.keys(SPEC.mobs).flatMap((slug) =>
        Object.values(SPEC.sonsMob).map((name) => ({ key: `sons/mobs/${slug}-${name}`, kind: 'son' })),
    ),
    { key: `sons/${SPEC.musique}1`, kind: 'son' },
];

/**
 * État d'un thème : fichiers fournis, manquants, de mauvaise taille, et fichiers inconnus (mal nommés).
 * @returns {{ provided: string[], missing: string[], wrongSize: { file, size, expected }[], unknown: string[] }}
 */
export const checkTheme = (themeDir) => {
    const files = listFiles(themeDir).filter((file) => file !== SPEC.noms && !file.startsWith('.'));
    const byKey = Object.fromEntries(files.map((file) => [file.replace(/\.[^.]+$/, ''), file]));
    const result = { provided: [], missing: [], wrongSize: [], unknown: [] };
    for (const { key, kind, size } of expectedFiles()) {
        const file = byKey[key];
        if (!file || !SPEC.extensions[kind].includes(file.split('.').pop().toLowerCase())) {
            result.missing.push(key);
            continue;
        }
        result.provided.push(file);
        const actual = size && imageSize(readFileSync(join(themeDir, file)));
        if (actual && (actual[0] !== size[0] || actual[1] !== size[1])) {
            result.wrongSize.push({ file, size: actual, expected: size });
        }
    }
    // Fichiers que le jeu n'utilisera pas : nom inconnu, ou extension non prise en charge (ex. « fond.bmp »).
    const used = new Set(result.provided);
    const isMusic = (file) =>
        file.startsWith(`sons/${SPEC.musique}`) && SPEC.extensions.son.includes(file.split('.').pop().toLowerCase());
    result.unknown = files.filter((file) => !used.has(file) && !isMusic(file));
    return result;
};

/** Texte lisible du résultat d'un thème. */
export const formatReport = (themeId, result) => {
    const total = result.provided.length + result.missing.length;
    const lines = [`Thème « ${themeId} » : ${result.provided.length} fichiers fournis sur ${total}`];
    for (const { file, size, expected } of result.wrongSize) {
        lines.push(`  ✗ taille : ${file} fait ${size.join('×')}, attendu ${expected.join('×')}`);
    }
    for (const file of result.unknown) lines.push(`  ? ignoré par le jeu (nom ou extension non reconnus) : ${file}`);
    if (result.missing.length) {
        lines.push(`  · manquants (remplacés par le thème par défaut) : ${result.missing.length}`);
        lines.push(...result.missing.map((key) => `      ${key}`));
    }
    return lines.join('\n');
};

const main = () => {
    const root = new URL('../src/assets/themes/', import.meta.url);
    const only = process.argv.find((arg) => arg.startsWith('--theme='))?.split('=')[1];
    if (!existsSync(root)) {
        process.stdout.write(
            'Aucun thème dans src/assets/themes/ : tous les thèmes utilisent les fichiers par défaut.\n',
        );
        return;
    }
    const themes = readdirSync(root).filter(
        (name) => statSync(new URL(name, root)).isDirectory() && (!only || name === only),
    );
    if (!themes.length)
        process.stdout.write(`Aucun dossier de thème${only ? ` « ${only} »` : ''} dans src/assets/themes/.\n`);
    for (const themeId of themes) {
        process.stdout.write(`${formatReport(themeId, checkTheme(new URL(`${themeId}/`, root).pathname))}\n\n`);
    }
};

// Lancé directement (npm run themes:check), pas importé par un test.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();

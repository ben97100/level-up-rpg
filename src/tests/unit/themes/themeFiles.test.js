// @vitest-environment node
/**
 * Fichiers propres aux thèmes (D-39) : spécification, index des fichiers, image et nom d'un mob, sons du thème,
 * images du démarrage, et l'outil `npm run themes:check` (scripts/check-themes.js).
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Buffer } from 'node:buffer';
import {
    THEME_SPEC,
    expectedThemeFiles,
    indexThemeFiles,
    mobSlug,
    namesByTheme,
    withoutPrefix,
    themeFile,
    themeMobName,
    themeMusic,
} from '../../../domain/themeFiles';
import { checkTheme, expectedFiles, formatReport, imageSize } from '../../../../scripts/check-themes.js';
import { HOSTILE_MOBS, BOSS_MOBS, MINIBOSS_MOBS, CHEST_BLOCKS } from '../../../constants/mobs';
import { THEME_CONFIG } from '../../../constants/themes';
import { mobImage } from '../../../domain/cardAppearance';
import { createSoundManager } from '../../../services/soundManager';
import { startupImages } from '../../../domain/preload';
import {
    THEME_FILES,
    THEME_NAMES,
    fileForTheme,
    mobImageForTheme,
    mobNameForTheme,
    musicForTheme,
} from '../../../themes/themeFiles';

const png = (width, height) => {
    const bytes = Buffer.alloc(24);
    bytes.writeUInt32BE(0x89504e47, 0);
    bytes.writeUInt32BE(width, 16);
    bytes.writeUInt32BE(height, 20);
    return bytes;
};
const gif = (width, height) => {
    const bytes = Buffer.alloc(10);
    bytes.write('GIF89a', 0, 'ascii');
    bytes.writeUInt16LE(width, 6);
    bytes.writeUInt16LE(height, 8);
    return bytes;
};
const jpeg = (width, height) =>
    Buffer.from([
        0xff,
        0xd8,
        0xff,
        0xe0,
        0x00,
        0x04,
        0x00,
        0x00,
        0xff,
        0xc0,
        0x00,
        0x11,
        0x08,
        height >> 8,
        height & 255,
        width >> 8,
        width & 255,
        0x03,
    ]);

describe('spécification des fichiers d’un thème', () => {
    it('un emplacement par mob du jeu (hostiles, coffres, boss, mini-boss), nommé d’après le nom interne', () => {
        const names = [HOSTILE_MOBS, CHEST_BLOCKS, BOSS_MOBS, MINIBOSS_MOBS].flatMap(Object.keys);
        expect(THEME_SPEC.mobs).toEqual(Object.fromEntries(names.map((name) => [mobSlug(name), name])));
    });

    it('mobSlug : minuscules, espaces → tirets', () => {
        expect(mobSlug('Ender Dragon')).toBe('ender-dragon');
        expect(mobSlug('Zombie')).toBe('zombie');
    });

    it('liste attendue : la même dans le jeu et dans l’outil de vérification', () => {
        expect(expectedThemeFiles()).toEqual(expectedFiles());
        expect(expectedThemeFiles()).toContainEqual({ key: 'fond', kind: 'image', size: [1920, 1080] });
        expect(expectedThemeFiles()).toContainEqual({ key: 'mobs/zombie', kind: 'image', size: [256, 256] });
        expect(expectedThemeFiles()).toContainEqual({ key: 'sons/clic', kind: 'son' });
        expect(expectedThemeFiles()).toContainEqual({ key: 'sons/mobs/zombie-blesse', kind: 'son' });
    });
});

describe('index des fichiers déposés', () => {
    const index = indexThemeFiles({
        'kpop/fond.jpg': '/a/fond.jpg',
        'kpop/mobs/zombie.gif': '/a/z.gif',
        'kpop/sons/musique-10.mp3': '/a/m10.mp3',
        'kpop/sons/musique-2.mp3': '/a/m2.mp3',
        'sans-dossier.png': '/ignore.png',
    });

    it('par thème et par clé sans extension ; fichier hors d’un dossier de thème ignoré', () => {
        expect(index).toEqual({
            kpop: {
                fond: '/a/fond.jpg',
                'mobs/zombie': '/a/z.gif',
                'sons/musique-10': '/a/m10.mp3',
                'sons/musique-2': '/a/m2.mp3',
            },
        });
        expect(themeFile(index, 'kpop', 'mobs/zombie')).toBe('/a/z.gif');
        expect(themeFile(index, 'kpop', 'logo')).toBeNull();
        expect(themeFile(index, 'spy', 'fond')).toBeNull();
    });

    it('musiques dans l’ordre des numéros (2 avant 10) ; thème sans musique : liste vide', () => {
        expect(themeMusic(index, 'kpop')).toEqual(['/a/m2.mp3', '/a/m10.mp3']);
        expect(themeMusic(index, 'spy')).toEqual([]);
    });

    it('nom affiché d’un mob : par langue, pour toutes les langues, ou absent', () => {
        const names = {
            kpop: { fr: { zombie: 'Démon' }, en: { zombie: 'Demon' } },
            spy: { 'ender-dragon': 'Mega Robot' },
        };
        expect(themeMobName(names, 'kpop', 'Zombie', 'fr')).toBe('Démon');
        expect(themeMobName(names, 'kpop', 'Zombie', 'en')).toBe('Demon');
        expect(themeMobName(names, 'kpop', 'Creeper', 'fr')).toBeNull();
        expect(themeMobName(names, 'spy', 'Ender Dragon', 'fr')).toBe('Mega Robot');
        expect(themeMobName(names, 'pokemon', 'Zombie', 'fr')).toBeNull();
    });
});

describe('chemins trouvés par Vite', () => {
    it('préfixe retiré ; noms.json rangés par thème', () => {
        expect(withoutPrefix({ '../assets/themes/kpop/fond.png': '/u.png' }, '../assets/themes/')).toEqual({
            'kpop/fond.png': '/u.png',
        });
        expect(namesByTheme({ 'kpop/noms.json': { zombie: 'Démon' } })).toEqual({ kpop: { zombie: 'Démon' } });
    });
});

describe('fichiers réellement déposés (src/assets/themes/)', () => {
    it('seul pokemon a des fichiers (D-42 : 34 monstres et coffres, sa musique, ses noms) ; les autres thèmes utilisent ceux d’origine', () => {
        expect(Object.keys(THEME_FILES)).toEqual(['pokemon']);
        expect(Object.keys(THEME_FILES.pokemon).sort()).toEqual([
            'mobs/barrel',
            'mobs/blaze',
            'mobs/bogged',
            'mobs/breeze',
            'mobs/bundle',
            'mobs/chest',
            'mobs/creaking',
            'mobs/creeper',
            'mobs/drowned',
            'mobs/elder-guardian',
            'mobs/ender-chest',
            'mobs/ender-dragon',
            'mobs/enderman',
            'mobs/evoker',
            'mobs/ghast',
            'mobs/guardian',
            'mobs/herobrine',
            'mobs/hoglin',
            'mobs/magma-cube',
            'mobs/parched',
            'mobs/phantom',
            'mobs/piglin',
            'mobs/pillager',
            'mobs/ravager',
            'mobs/shulker-box',
            'mobs/skeleton',
            'mobs/slime',
            'mobs/spider',
            'mobs/trapped-chest',
            'mobs/warden',
            'mobs/witch',
            'mobs/wither',
            'mobs/wither-skeleton',
            'mobs/zombie',
            'sons/musique-1',
        ]);
        expect(Object.keys(THEME_NAMES)).toEqual(['pokemon']);
        expect(Object.keys(THEME_NAMES.pokemon.fr)).toHaveLength(34);
        expect(THEME_NAMES.pokemon.fr.zombie).toBe('Rattata');
        expect(THEME_NAMES.pokemon.en.zombie).toBe('Rattata');
        expect(musicForTheme('pokemon')).toHaveLength(1);
        expect(mobNameForTheme('pokemon', 'Zombie', 'fr')).toBe('Rattata');
        expect(mobNameForTheme('pokemon', 'Creeper', 'en')).toBe('Pikachu');
        expect(fileForTheme('kpop', 'logo', 'assets/themes/kpop_logo.png')).toBe('assets/themes/kpop_logo.png');
        expect(fileForTheme('kpop', 'logo')).toBeNull();
        expect(mobImageForTheme('kpop', 'Zombie')).toBeNull();
        expect(musicForTheme('kpop')).toEqual([]);
        expect(mobNameForTheme('kpop', 'Zombie', 'fr')).toBeNull();
    });
});

describe('image d’un mob : celle du thème d’abord', () => {
    const themeMob = (name) => (name === 'Zombie' ? '/kpop/zombie.gif' : null);

    it('fournie par le thème : utilisée (même pour un coffre) ; sinon celle d’origine', () => {
        const themeData = THEME_CONFIG.kpop;
        expect(mobImage({ skillId: 'math', mobName: 'Zombie', themeData, themeMob })).toEqual({
            src: '/kpop/zombie.gif',
            displayName: 'Zombie',
        });
        expect(mobImage({ skillId: 'math', mobName: 'Creeper', themeData, themeMob }).src).toBe(HOSTILE_MOBS.Creeper);
        const chestMob = (name) => (name === 'Chest' ? '/kpop/chest.gif' : null);
        expect(mobImage({ skillId: 'cleaning', mobName: 'Chest', themeData, themeMob: chestMob }).src).toBe(
            '/kpop/chest.gif',
        );
    });

    it('Memory (mob ami) : toujours son icône', () => {
        expect(mobImage({ skillId: 'memory', mobName: 'Zombie', themeData: THEME_CONFIG.kpop, themeMob }).src).toBe(
            'assets/skills/farm_icon.png',
        );
    });
});

describe('sons : ceux du thème d’abord', () => {
    const files = { 'sons/clic': '/kpop/clic.mp3', 'sons/mobs/zombie-blesse': '/kpop/zombie-blesse.mp3' };
    const themeSounds = {
        file: vi.fn((themeId, key) => (themeId === 'kpop' ? (files[key] ?? null) : null)),
        music: vi.fn((themeId) => (themeId === 'kpop' ? ['/kpop/musique-1.mp3'] : [])),
        replacesMob: () => false, // D-44 : ce thème de test ne remplace aucun monstre
    };
    let played;
    let sounds;
    const audioPlayer = {
        play: (path) => played.push(path),
        load: vi.fn(() => ({ addEventListener: vi.fn() })),
        start: vi.fn(),
    };

    beforeEach(() => {
        played = [];
        sounds = createSoundManager({ audioPlayer, random: () => 0, themeSounds });
    });

    it('sans thème : sons d’origine, aucune recherche dans les thèmes', () => {
        sounds.playClick();
        expect(played).toEqual(['assets/sounds/ui/click.mp3']);
        expect(themeSounds.file).not.toHaveBeenCalled();
    });

    it('thème avec ses sons : les siens ; ceux qu’il n’a pas : d’origine', () => {
        sounds.setSoundTheme('kpop');
        sounds.playClick();
        sounds.playMobHurt('Zombie');
        sounds.playFail();
        sounds.playMobDeath('Zombie');
        expect(played).toEqual([
            '/kpop/clic.mp3',
            '/kpop/zombie-blesse.mp3',
            'assets/sounds/ui/fail.mp3',
            'assets/sounds/mob/zombie/death.mp3',
        ]);
    });

    it('musiques : celles du thème, y compris si le lecteur existait avant ; retour aux musiques d’origine', () => {
        const bgm = sounds.getBGMManager();
        sounds.setSoundTheme('kpop');
        expect(bgm.tracks).toEqual(['/kpop/musique-1.mp3']);
        sounds.setSoundTheme('spy');
        expect(bgm.tracks).toHaveLength(6);
        expect(bgm.tracks[0]).toBe('assets/sounds/bgm/calm1.mp3');
    });

    it('lecteur créé après le choix du thème : musiques du thème ; même thème redonné : rien ne change', () => {
        sounds.setSoundTheme('kpop');
        expect(sounds.getBGMManager().tracks).toEqual(['/kpop/musique-1.mp3']);
        themeSounds.music.mockClear();
        sounds.setSoundTheme('kpop');
        expect(themeSounds.music).not.toHaveBeenCalled();
    });
});

describe('images du démarrage', () => {
    it('fond et logo du thème s’ils sont fournis ; sinon ceux d’origine (comportement par défaut inchangé)', () => {
        const themeFile = (key, original) => (key === 'fond' ? '/kpop/fond.png' : original);
        const images = startupImages('kpop', themeFile);
        expect(images[0]).toBe('/kpop/fond.png');
        expect(images[1]).toBe(THEME_CONFIG.kpop.assets.logo);
        expect(startupImages('kpop')[0]).toBe('assets/themes/kpop.jpg');
    });
});

describe('outil de vérification (npm run themes:check)', () => {
    let dir;
    beforeEach(() => {
        dir = mkdtempSync(join(tmpdir(), 'theme-check-'));
    });
    afterEach(() => rmSync(dir, { recursive: true, force: true }));

    it('dimensions lues dans les PNG, GIF et JPEG ; autre format : null', () => {
        expect(imageSize(png(1920, 1080))).toEqual([1920, 1080]);
        expect(imageSize(gif(256, 256))).toEqual([256, 256]);
        expect(imageSize(jpeg(300, 200))).toEqual([300, 200]);
        expect(imageSize(Buffer.from('pas une image'))).toBeNull();
        expect(imageSize(Buffer.from([0xff, 0xd8, 0x00, 0x01, 0, 0, 0, 0, 0, 0, 0]))).toBeNull();
    });

    it('fichiers fournis, manquants, mauvaise taille, nom inconnu ; musiques et noms.json acceptés', () => {
        mkdirSync(join(dir, 'mobs'));
        mkdirSync(join(dir, 'sons'));
        writeFileSync(join(dir, 'fond.png'), png(1920, 1080));
        writeFileSync(join(dir, 'logo.png'), png(500, 100));
        writeFileSync(join(dir, 'mobs', 'zombie.gif'), gif(256, 256));
        writeFileSync(join(dir, 'mobs', 'zombi.gif'), gif(256, 256));
        writeFileSync(join(dir, 'sons', 'clic.mp3'), 'son');
        writeFileSync(join(dir, 'sons', 'musique-1.mp3'), 'son');
        writeFileSync(join(dir, 'sons', 'musique-2.mp3'), 'son');
        writeFileSync(join(dir, 'noms.json'), '{}');
        writeFileSync(join(dir, 'dos-de-carte.txt'), 'mauvaise extension');

        const result = checkTheme(dir);
        expect(result.provided.sort()).toEqual([
            'fond.png',
            'logo.png',
            'mobs/zombie.gif',
            'sons/clic.mp3',
            'sons/musique-1.mp3',
        ]);
        expect(result.wrongSize).toEqual([{ file: 'logo.png', size: [500, 100], expected: [960, 360] }]);
        expect(result.missing).toContain('dos-de-carte');
        expect(result.missing).toContain('mobs/creeper');
        expect(result.unknown.sort()).toEqual(['dos-de-carte.txt', 'mobs/zombi.gif']);

        const report = formatReport('kpop', result);
        expect(report).toContain('Thème « kpop » : 5 fichiers fournis sur');
        expect(report).toContain('✗ taille : logo.png fait 500×100, attendu 960×360');
        expect(report).toContain('? ignoré par le jeu (nom ou extension non reconnus) : mobs/zombi.gif');
        expect(report).toContain('mobs/creeper');
    });
});

describe('outil de vérification : thème complet', () => {
    let dir;
    beforeEach(() => {
        dir = mkdtempSync(join(tmpdir(), 'theme-check-'));
    });
    afterEach(() => rmSync(dir, { recursive: true, force: true }));

    it('thème complet : rien de manquant', () => {
        for (const { key, kind } of expectedFiles()) {
            mkdirSync(join(dir, key, '..'), { recursive: true });
            writeFileSync(
                join(dir, `${key}.${kind === 'image' ? 'png' : 'mp3'}`),
                kind === 'image'
                    ? png(
                          ...(key === 'fond'
                              ? [1920, 1080]
                              : key === 'logo'
                                ? [960, 360]
                                : key === 'dos-de-carte'
                                  ? [300, 300]
                                  : [256, 256]),
                      )
                    : 'son',
            );
        }
        const result = checkTheme(dir);
        expect(result.missing).toEqual([]);
        expect(result.wrongSize).toEqual([]);
        expect(formatReport('kpop', result)).not.toContain('manquants');
    });
});

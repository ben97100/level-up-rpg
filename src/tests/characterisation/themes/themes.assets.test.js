/**
 * Caractérisation D-39 (avant la structure des thèmes) : ce que chaque thème affiche et joue aujourd'hui.
 * - fond, logo et dos des cartes de Memory : propres à chaque thème (avec 4 fichiers manquants) ;
 * - images des mobs : `mobImage` cherche d'abord les mobs communs (Minecraft), donc tous les thèmes affichent les mêmes ;
 * - sons : `soundManager` ne connaît pas le thème, donc musiques, sons de mobs et d'interface identiques partout.
 * Ces tests ne doivent pas être modifiés pendant D-39 : les images et sons d'origine restent ceux du thème par défaut,
 * utilisés tant qu'un thème n'a pas fourni les siens.
 */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect, vi } from 'vitest';
import { THEME_CONFIG } from '../../../constants/themes';
import { HOSTILE_MOBS, BOSS_MOBS, MINIBOSS_MOBS, CHEST_BLOCKS } from '../../../constants/mobs';
import { mobImage } from '../../../domain/cardAppearance';
import { createSoundManager } from '../../../services/soundManager';

const THEMES = Object.keys(THEME_CONFIG);
const cssUrl = (value) => /url\('([^']+)'\)/.exec(value)?.[1];

describe('fond, logo, dos des cartes (caractérisation D-39)', () => {
    it.each(THEMES)('thème %s', (theme) => {
        const { style, assets } = THEME_CONFIG[theme];
        const files = { fond: cssUrl(style.backgroundImage), logo: assets.logo, dosDeCarte: assets.cardBack };
        const missing = Object.entries(files)
            .filter(([, path]) => !existsSync(resolve('public', path)))
            .map(([name]) => name);
        expect({ files, missing }).toMatchSnapshot();
    });
});

describe('images des mobs : les mêmes dans tous les thèmes (caractérisation D-39)', () => {
    const mobs = [
        ...Object.keys(HOSTILE_MOBS).map((name) => ['math', name]),
        ...Object.keys(BOSS_MOBS).map((name) => ['math', name]),
        ...Object.keys(MINIBOSS_MOBS).map((name) => ['math', name]),
        ...Object.keys(CHEST_BLOCKS).map((name) => ['cleaning', name]),
        ['memory', 'Axolotl'],
        ['math', 'Mob inconnu'],
    ];
    const imagesOf = (theme) =>
        Object.fromEntries(
            mobs.map(([skillId, mobName]) => [
                `${skillId}/${mobName}`,
                mobImage({ skillId, mobName, themeData: THEME_CONFIG[theme] }),
            ]),
        );

    it('thème par défaut (minecraft) : chaque mob et son image', () => {
        expect(imagesOf('minecraft')).toMatchSnapshot();
    });

    it.each(THEMES.filter((theme) => theme !== 'minecraft'))('thème %s : exactement les mêmes images', (theme) => {
        expect(imagesOf(theme)).toEqual(imagesOf('minecraft'));
    });
});

describe('sons : les mêmes dans tous les thèmes (caractérisation D-39)', () => {
    it('sons joués par chaque action (aucune ne dépend du thème)', () => {
        const played = [];
        const audioPlayer = {
            play: vi.fn((path) => played.push(path)),
            createLoop: vi.fn(() => ({ play: vi.fn(), pause: vi.fn() })),
        };
        const sounds = createSoundManager({ audioPlayer, random: () => 0 });
        sounds.playClick();
        sounds.playSuccessfulHit();
        sounds.playFail();
        sounds.playDeath();
        sounds.playLevelUp();
        sounds.playNotification();
        sounds.playActionCardLeft();
        sounds.playActionCardRight();
        sounds.playMobHurt('Zombie');
        sounds.playMobDeath('Ender Dragon');
        sounds.playMobSay('Axolotl');
        sounds.playMobHurt('Mob inconnu');
        expect(played).toMatchSnapshot();
    });
});

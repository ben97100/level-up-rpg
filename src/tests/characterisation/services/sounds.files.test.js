/**
 * Caractérisation : chaque son demandé par le code existe-t-il dans public/ ? (D-16, PR 2)
 * La liste des sons est relevée en faisant jouer le vrai code avec un faux lecteur (aucun vrai son) :
 * musique, sons d'interface, cris des mobs qu'on peut frapper, sons de Memory, notes de l'axolotl.
 * - Tests normaux : les sons qui se trouvent déjà au bon endroit (musique, notes).
 * - D-16 corrigé : les sons rangés dans un dossier en double (`ui/ui/`, `mob/mob/`) ont été déplacés ; Memory réutilise
 *   les sons de coup et d'échec (match_success.mp3 et mismatch.mp3 n'existaient pas).
 *   (Écrits d'abord en `it.fails`, verts sur l'ancien code, puis passés en tests normaux avec le correctif.)
 * - D-16 corrigé (modifié avec accord) : les 11 cris de mobs qui manquaient sont fournis (sons CC0 du pack
 *   « 80 CC0 creature SFX » de rubberduck, OpenGameArt) ; les `it.fails` qui figeaient leur absence sont passés en tests normaux.
 */
import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createSoundManager } from '../../../services/soundManager';
import { HOSTILE_MOBS, BOSS_MOBS, MINIBOSS_MOBS, CHEST_BLOCKS, BASE_ASSETS } from '../../../constants/gameData';
import { axolotlNoteFile } from '../../../domain/simon';

// Les tests sont lancés depuis la racine du projet (npm test).
const existsInPublic = (src) => existsSync(resolve('public', src));

// Mobs qu'on peut frapper (cri « hurt » ou « death ») : combat, mini-boss, boss, coffres du Nettoyage.
const HITTABLE = [HOSTILE_MOBS, BOSS_MOBS, MINIBOSS_MOBS, CHEST_BLOCKS].flatMap(Object.keys);

const requestedSounds = () => {
    const asked = new Set();
    const audioPlayer = { play: (src) => asked.add(src), load: (src) => ({ src }), start: () => {} };
    const sounds = createSoundManager({ audioPlayer });
    Object.entries(sounds)
        .filter(([name]) => /^play(?!Mob|UISound)/.test(name)) // sons d'interface (clic, mort, niveau…)
        .forEach(([, play]) => play());
    sounds.getBGMManager().tracks.forEach((track) => asked.add(track));
    HITTABLE.forEach((mob) => {
        sounds.playMobHurt(mob);
        sounds.playMobDeath(mob);
    });
    asked.add(BASE_ASSETS.audio.match).add(BASE_ASSETS.audio.mismatch); // Memory, Simon, mauvaise réponse
    Object.keys(BASE_ASSETS.axolotls).forEach((color) => asked.add(axolotlNoteFile(color)));
    return [...asked].sort();
};

// Cris de mobs absents du dépôt jusqu'à D-16 (aucun fichier, même dans les dossiers en double), fournis depuis (CC0).
const NOT_IN_REPO = [
    'assets/sounds/mob/creaking/death.mp3',
    'assets/sounds/mob/creaking/hurt.mp3',
    'assets/sounds/mob/enderdragon/death.mp3',
    'assets/sounds/mob/magmacube/death.mp3',
    'assets/sounds/mob/phantom/hurt.mp3',
    'assets/sounds/mob/slime/death.mp3',
    'assets/sounds/mob/spider/hurt.mp3',
    'assets/sounds/mob/warden/death.mp3',
    'assets/sounds/mob/warden/hurt.mp3',
    'assets/sounds/mob/witch/death.mp3',
    'assets/sounds/mob/witch/hurt.mp3',
];

const REQUESTED = requestedSounds();
const MEMORY = [BASE_ASSETS.audio.match, BASE_ASSETS.audio.mismatch];
const inDoubledFolder = (src) => /^assets\/sounds\/(ui|mob)\//.test(src) && !NOT_IN_REPO.includes(src);
const DOUBLED = REQUESTED.filter((src) => inDoubledFolder(src) && !MEMORY.includes(src));
const ALREADY_OK = REQUESTED.filter(
    (src) => !inDoubledFolder(src) && !MEMORY.includes(src) && !NOT_IN_REPO.includes(src),
);

describe('sons demandés par le code : ce qui doit rester (caractérisation)', () => {
    it('le relevé trouve la musique, les sons d’interface, les cris des mobs et les notes', () => {
        expect(REQUESTED).toContain('assets/sounds/bgm/calm1.mp3');
        expect(REQUESTED).toContain('assets/sounds/ui/click.mp3');
        expect(REQUESTED).toContain('assets/sounds/mob/zombie/hurt.mp3');
        expect(REQUESTED).toContain('assets/sounds/axolotl/c4.mp3');
        expect(REQUESTED).toEqual(expect.arrayContaining(NOT_IN_REPO)); // la liste des absents n'est pas périmée
    });

    it.each(ALREADY_OK)('%s : existe déjà', (src) => {
        expect(existsInPublic(src)).toBe(true);
    });
});

describe('sons demandés par le code : D-16 corrigé', () => {
    it.each(DOUBLED)('D-16 : %s existe (avant : dans un dossier en double)', (src) => {
        expect(existsInPublic(src)).toBe(true);
    });

    it.each(['match', 'mismatch'])('D-16 : le son « %s » de Memory existe', (name) => {
        expect(existsInPublic(BASE_ASSETS.audio[name])).toBe(true);
    });
});

describe('sons demandés par le code : cris de mobs fournis (D-16 corrigé)', () => {
    it.each(NOT_IN_REPO)('D-16 corrigé : %s existe (cri fourni, CC0)', (src) => {
        expect(existsInPublic(src)).toBe(true);
    });
});

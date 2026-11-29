/**
 * Caractérisation de src/services/soundManager.js (D-14) : sons de l'interface, sons des mobs,
 * volume des effets, musique de fond (lecteur unique, morceaux au hasard, enchaînement, pause).
 * jsdom ne joue pas de son : on remplace `Audio` par un faux qui enregistre ce qu'on lui demande.
 * Le module garde un état global (lecteur de musique, volume) : il est rechargé avant chaque test.
 * Ces tests ne doivent pas être modifiés pendant le refactoring.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

let created;
let refusePlay; // simule un navigateur qui refuse la lecture (autoplay bloqué)
class FakeAudio {
    constructor(src) {
        this.src = src;
        this.volume = 1;
        this.play = vi.fn(() => (refusePlay ? Promise.reject(new Error('autoplay')) : Promise.resolve()));
        this.pause = vi.fn();
        this.listeners = {};
        created.push(this);
    }
    addEventListener(type, fn) {
        this.listeners[type] = fn;
    }
}
const last = () => created.at(-1);
// Vitest fait échouer la suite s'il reste une promesse rejetée non attrapée :
// attendre un tour suffit à prouver que l'erreur de lecture est bien ignorée.
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

let sm;
beforeEach(async () => {
    created = [];
    refusePlay = false;
    vi.stubGlobal('Audio', FakeAudio);
    vi.spyOn(Math, 'random').mockReturnValue(0);
    vi.resetModules();
    sm = await import('../../../services/soundManager');
});

afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

describe('sons de l’interface (caractérisation)', () => {
    it.each([
        ['playActionCardLeft', 'actioncard_left'],
        ['playActionCardRight', 'actioncard_right'],
        ['playClick', 'click'],
        ['playDeath', 'death'],
        ['playFail', 'fail'],
        ['playLevelUp', 'levelup'],
        ['playNotification', 'notification'],
        ['playSuccessfulHit', 'successful_hit'],
        ['playAchievement', 'notification'], // même son que la notification
    ])('%s : un nouveau son « %s », au volume des effets, joué', (fn, name) => {
        sm[fn]();
        expect(created).toHaveLength(1);
        expect(last().src).toBe(`assets/sounds/ui/${name}.mp3`);
        expect(last().volume).toBe(0.5);
        expect(last().play).toHaveBeenCalledTimes(1);
    });

    it('un nouvel objet son à chaque lecture', () => {
        sm.playClick();
        sm.playClick();
        expect(created).toHaveLength(2);
    });

    it('nom inconnu : rien', () => {
        sm.playUISound('inconnu');
        expect(created).toHaveLength(0);
    });

    it('liste des noms de sons', () => {
        expect(sm.UI_SOUND_NAMES).toEqual([
            'actioncard_left',
            'actioncard_right',
            'click',
            'death',
            'fail',
            'levelup',
            'notification',
            'successful_hit',
        ]);
    });
});

describe('volume des effets (caractérisation)', () => {
    it('0,5 par défaut ; le nouveau volume s’applique aux sons suivants', () => {
        expect(sm.getSfxVolume()).toBe(0.5);
        sm.setSfxVolume(0.2);
        expect(sm.getSfxVolume()).toBe(0.2);
        sm.playClick();
        sm.playMobHurt('Zombie');
        expect(created.map((a) => a.volume)).toEqual([0.2, 0.2]);
    });

    it('lecture refusée par le navigateur : erreur ignorée, rien ne plante', async () => {
        refusePlay = true;
        sm.playClick();
        sm.playMobHurt('Zombie');
        sm.playMobDeath('Zombie');
        sm.playMobSay('Cow');
        await flush();
        expect(created.every((a) => a.play.mock.calls.length === 1)).toBe(true);
    });
});

describe('sons des mobs (caractérisation)', () => {
    it.each([
        ['playMobHurt', 'hurt'],
        ['playMobDeath', 'death'],
        ['playMobSay', 'say'],
    ])('%s : fichier « %s » du dossier du mob, au volume des effets', (fn, file) => {
        sm[fn]('Zombie');
        expect(last().src).toBe(`assets/sounds/mob/zombie/${file}.mp3`);
        expect(last().volume).toBe(0.5);
        expect(last().play).toHaveBeenCalledTimes(1);
    });

    it.each([
        ['Enderman', 'endermen'],
        ['Magma Cube', 'magmacube'],
        ['Bunny', 'rabbit'],
        ['Wither Skeleton', 'wither_skeleton'],
        ['Iron Golem', 'irongolem'],
    ])('nom affiché « %s » → dossier « %s »', (mob, folder) => {
        sm.playMobHurt(mob);
        expect(last().src).toBe(`assets/sounds/mob/${folder}/hurt.mp3`);
    });

    it('mob sans dossier connu (ou absent) : aucun son', () => {
        sm.playMobHurt('Axolotl');
        sm.playMobDeath(undefined);
        sm.playMobSay(null);
        expect(created).toHaveLength(0);
    });
});

describe('musique de fond : lecteur unique (caractérisation)', () => {
    it('toujours le même lecteur ; au départ : arrêté, volume 0,3, aucun son créé', () => {
        const bgm = sm.getBGMManager();
        expect(sm.getBGMManager()).toBe(bgm);
        expect(bgm).toMatchObject({ isPlaying: false, volume: 0.3, audio: null, currentTrackIndex: -1 });
        expect(created).toHaveLength(0);
    });

    it('play : un morceau tiré au hasard parmi 6, au volume de la musique, joué', () => {
        const bgm = sm.getBGMManager();
        bgm.play();
        expect(created).toHaveLength(1);
        expect(last().src).toBe('assets/sounds/bgm/calm1.mp3');
        expect(last().volume).toBe(0.3);
        expect(last().play).toHaveBeenCalledTimes(1);
        expect(bgm).toMatchObject({ isPlaying: true, currentTrackIndex: 0 });
    });

    it('hasard à 0,99 : le dernier morceau', () => {
        Math.random.mockReturnValue(0.99);
        sm.getBGMManager().play();
        expect(last().src).toBe('assets/sounds/bgm/piano3.mp3');
    });

    it('play une 2e fois : même son, relancé (pas de nouveau son)', () => {
        const bgm = sm.getBGMManager();
        bgm.play();
        bgm.play();
        expect(created).toHaveLength(1);
        expect(last().play).toHaveBeenCalledTimes(2);
    });

    it('volume : gardé avant la lecture, appliqué au son pendant la lecture', () => {
        const bgm = sm.getBGMManager();
        bgm.setVolume(0.7);
        bgm.play();
        expect(last().volume).toBe(0.7);
        bgm.setVolume(0.1);
        expect(last().volume).toBe(0.1);
    });
});

describe('musique de fond : enchaînement, pause (caractérisation)', () => {
    it('fin d’un morceau : un autre morceau (jamais le même), même son réutilisé', () => {
        const bgm = sm.getBGMManager();
        bgm.play(); // calm1 (indice 0)
        bgm.setVolume(0.4);
        last().listeners.ended();
        expect(created).toHaveLength(1);
        expect(last().src).toBe('assets/sounds/bgm/calm2.mp3'); // indice 0 exclu : 1er des restants
        expect(last().volume).toBe(0.4);
        expect(last().play).toHaveBeenCalledTimes(2);
        expect(bgm.currentTrackIndex).toBe(1);
    });

    it('un seul morceau disponible : il est rejoué', () => {
        const bgm = sm.getBGMManager();
        bgm.tracks = ['seul.mp3'];
        bgm.play();
        last().listeners.ended();
        expect(last().src).toBe('seul.mp3');
        expect(bgm.currentTrackIndex).toBe(0);
    });

    it('aucun morceau : indice 0 ; morceau suivant avant toute lecture : rien', () => {
        const bgm = sm.getBGMManager();
        bgm.tracks = [];
        expect(bgm.getRandomTrack()).toBe(0);
        bgm.tracks = ['a.mp3', 'b.mp3'];
        bgm.playNextTrack();
        expect(created).toHaveLength(0);
        expect(bgm.currentTrackIndex).toBe(0);
    });

    it('pause : son en pause, lecteur arrêté ; pause avant toute lecture : rien', () => {
        const bgm = sm.getBGMManager();
        bgm.pause();
        expect(bgm.isPlaying).toBe(false);
        bgm.play();
        bgm.pause();
        expect(last().pause).toHaveBeenCalledTimes(1);
        expect(bgm.isPlaying).toBe(false);
    });

    it('toggle : lance si arrêté, met en pause si en cours', () => {
        const bgm = sm.getBGMManager();
        bgm.toggle();
        expect(bgm.isPlaying).toBe(true);
        bgm.toggle();
        expect(bgm.isPlaying).toBe(false);
        expect(last().pause).toHaveBeenCalledTimes(1);
    });

    it('lecture de la musique refusée : erreur ignorée, le lecteur se croit quand même en cours', async () => {
        refusePlay = true;
        const bgm = sm.getBGMManager();
        bgm.play();
        last().listeners.ended(); // morceau suivant, refusé aussi
        await flush();
        expect(last().play).toHaveBeenCalledTimes(2);
        expect(bgm.isPlaying).toBe(true);
    });
});

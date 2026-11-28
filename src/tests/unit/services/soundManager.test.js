/**
 * Tests unitaires de createSoundManager (src/services/soundManager.js, D-14).
 * Lecteur et hasard injectés : pas de vrai son, pas de Math.random, pas d'état partagé entre tests.
 */
import { describe, it, expect, vi } from 'vitest';
import { createSoundManager, playClick, getBGMManager } from '../../../services/soundManager';

const fakePlayer = () => {
    const element = (src, volume) => ({ src, volume, pause: vi.fn(), addEventListener: vi.fn() });
    return {
        load: vi.fn(element),
        start: vi.fn(),
        play: vi.fn(element),
    };
};

describe('createSoundManager : effets', () => {
    it('sons de l’interface et des mobs passent par le lecteur, au volume des effets', () => {
        const audioPlayer = fakePlayer();
        const sounds = createSoundManager({ audioPlayer });
        sounds.setSfxVolume(0.3);
        sounds.playClick();
        sounds.playMobDeath('Bunny');
        expect(audioPlayer.play.mock.calls).toEqual([
            ['assets/sounds/ui/click.wav', 0.3],
            ['assets/sounds/mob/rabbit/death.wav', 0.3],
        ]);
    });

    it('son ou mob inconnu : le lecteur n’est pas appelé', () => {
        const audioPlayer = fakePlayer();
        const sounds = createSoundManager({ audioPlayer });
        sounds.playUISound('x');
        sounds.playMobSay('Axolotl');
        expect(audioPlayer.play).not.toHaveBeenCalled();
    });

    it('deux gestionnaires : chacun son volume et son lecteur de musique', () => {
        const a = createSoundManager({ audioPlayer: fakePlayer() });
        const b = createSoundManager({ audioPlayer: fakePlayer() });
        a.setSfxVolume(0.1);
        expect(b.getSfxVolume()).toBe(0.5);
        expect(a.getBGMManager()).not.toBe(b.getBGMManager());
        expect(a.getBGMManager()).toBe(a.getBGMManager());
    });
});

describe('createSoundManager : musique', () => {
    it('hasard injecté : choix du morceau ; préparé puis joué par le lecteur', () => {
        const audioPlayer = fakePlayer();
        const bgm = createSoundManager({ audioPlayer, random: () => 0.5 }).getBGMManager();
        bgm.play();
        expect(audioPlayer.load).toHaveBeenCalledWith('assets/sounds/bgm/piano1.wav', 0.3); // indice 3 sur 6
        expect(audioPlayer.start).toHaveBeenCalledWith(bgm.audio);
        expect(bgm.audio.addEventListener).toHaveBeenCalledWith('ended', expect.any(Function));
    });

    it('morceau suivant : relancé par le lecteur', () => {
        const audioPlayer = fakePlayer();
        const bgm = createSoundManager({ audioPlayer, random: () => 0 }).getBGMManager();
        bgm.play();
        bgm.playNextTrack();
        expect(bgm.audio.src).toBe('assets/sounds/bgm/calm2.wav');
        expect(audioPlayer.start).toHaveBeenCalledTimes(2);
    });

    it('hasard par défaut : Math.random', () => {
        const spy = vi.spyOn(Math, 'random').mockReturnValue(0.99);
        const bgm = createSoundManager({ audioPlayer: fakePlayer() }).getBGMManager();
        bgm.play();
        expect(bgm.audio.src).toBe('assets/sounds/bgm/piano3.wav');
        spy.mockRestore();
    });
});

describe('createSoundManager : monstre remplacé par un thème (D-44)', () => {
    // Thème « demo » : remplace le Zombie (avec son blessé seulement) et la Vache (sans aucun son).
    const files = { 'sons/mobs/zombie-blesse': '/demo/zombie-blesse.mp3' };
    const themeSounds = {
        file: (themeId, key) => (themeId === 'demo' ? (files[key] ?? null) : null),
        music: () => [],
        replacesMob: (themeId, mobName) => themeId === 'demo' && ['Zombie', 'Cow'].includes(mobName),
    };
    const playedBy = (themeId, call) => {
        const audioPlayer = fakePlayer();
        const sounds = createSoundManager({ audioPlayer, themeSounds });
        if (themeId) sounds.setSoundTheme(themeId);
        call(sounds);
        return audioPlayer.play.mock.calls.map(([path]) => path);
    };

    it('son fourni par le thème : joué', () => {
        expect(playedBy('demo', (s) => s.playMobHurt('Zombie'))).toEqual(['/demo/zombie-blesse.mp3']);
    });

    it('monstre remplacé sans son : silence (blessé, mort), cri du jeu Memory compris', () => {
        const played = playedBy('demo', (s) => {
            s.playMobDeath('Zombie');
            s.playMobHurt('Cow');
            s.playMobSay('Cow');
        });
        expect(played).toEqual([]);
    });

    it('monstre que le thème ne remplace pas : son d’origine', () => {
        expect(playedBy('demo', (s) => s.playMobHurt('Creeper'))).toEqual(['assets/sounds/mob/creeper/hurt.wav']);
    });

    it('sans thème, ou autre thème : sons d’origine pour tous les monstres', () => {
        expect(playedBy(null, (s) => s.playMobDeath('Zombie'))).toEqual(['assets/sounds/mob/zombie/death.wav']);
        expect(playedBy('autre', (s) => s.playMobDeath('Zombie'))).toEqual(['assets/sounds/mob/zombie/death.wav']);
    });

    it('thème réel sans fichier pour ce monstre : son d’origine (règle par défaut des thèmes)', () => {
        const audioPlayer = fakePlayer();
        const sounds = createSoundManager({ audioPlayer });
        sounds.setSoundTheme('kpop'); // aucun fichier propre
        sounds.playMobHurt('Zombie');
        expect(audioPlayer.play.mock.calls[0][0]).toBe('assets/sounds/mob/zombie/hurt.wav');
    });

    it('thème réel qui remplace ce monstre (pokemon, D-42) : silence, mais pas pour un monstre non remplacé', () => {
        const audioPlayer = fakePlayer();
        const sounds = createSoundManager({ audioPlayer });
        sounds.setSoundTheme('pokemon');
        sounds.playMobHurt('Zombie');
        sounds.playMobSay('Cow'); // vache : l'image du thème n'existe pas, le cri d'origine reste
        expect(audioPlayer.play.mock.calls.map(([path]) => path)).toEqual(['assets/sounds/mob/cow/say.wav']);
    });
});

describe('exports du gestionnaire par défaut', () => {
    it('restent des fonctions (contrat public inchangé)', () => {
        expect(typeof playClick).toBe('function');
        expect(typeof getBGMManager).toBe('function');
    });
});

/**
 * D-44 : un thème qui remplace l'image d'un monstre mais ne fournit pas son son.
 * Avant le correctif, le jeu jouait le cri du monstre d'origine (Zombie) sous l'image du thème ; ce test le figeait
 * (vert sur l'ancien code). Depuis le correctif, ce monstre est muet ; les autres gardent leur son d'origine.
 * Les fichiers des thèmes sont simulés : un thème « demo » a une image pour le Zombie et aucun son.
 */
import { describe, it, expect, vi } from 'vitest';
import { createSoundManager } from '../../../services/soundManager';

vi.mock('../../../themes/themeFiles', () => ({
    fileForTheme: () => null,
    musicForTheme: () => [],
    mobImageForTheme: (themeId, mobName) => (themeId === 'demo' && mobName === 'Zombie' ? '/demo/zombie.png' : null),
}));

const play = (call) => {
    const played = [];
    const sounds = createSoundManager({ audioPlayer: { play: (path) => played.push(path) } });
    sounds.setSoundTheme('demo');
    call(sounds);
    return played;
};

describe('monstre remplacé par le thème, sans son (D-44)', () => {
    it('blessé, mort et cri : silence, le son du monstre d’origine n’est plus joué', () => {
        const played = play((s) => {
            s.playMobHurt('Zombie');
            s.playMobDeath('Zombie');
            s.playMobSay('Zombie');
        });
        expect(played).toEqual([]);
    });

    it('monstre non remplacé par le thème : son d’origine (comportement à garder)', () => {
        expect(play((s) => s.playMobHurt('Creeper'))).toEqual(['assets/sounds/mob/creeper/hurt.mp3']);
    });
});

/**
 * Tests unitaires de src/services/audioPlayer.js (D-14).
 * La fabrique d'objets son est injectée : aucun vrai son.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { createAudioPlayer, defaultAudioPlayer } from '../../../services/audioPlayer';

const fakeAudio = (src, refuse = false) => ({
    src,
    volume: 1,
    play: vi.fn(() => (refuse ? Promise.reject(new Error('autoplay')) : Promise.resolve())),
});

afterEach(() => vi.unstubAllGlobals());

describe('createAudioPlayer', () => {
    it('load : prépare un son au volume donné, sans le jouer', () => {
        const player = createAudioPlayer({ createAudio: fakeAudio });
        const audio = player.load('a.mp3', 0.4);
        expect(audio).toMatchObject({ src: 'a.mp3', volume: 0.4 });
        expect(audio.play).not.toHaveBeenCalled();
    });

    it('play : prépare et joue, renvoie le son', () => {
        const player = createAudioPlayer({ createAudio: fakeAudio });
        const audio = player.play('b.mp3', 0.2);
        expect(audio).toMatchObject({ src: 'b.mp3', volume: 0.2 });
        expect(audio.play).toHaveBeenCalledTimes(1);
    });

    it('lecture refusée par le navigateur : erreur ignorée', async () => {
        const player = createAudioPlayer({ createAudio: (src) => fakeAudio(src, true) });
        expect(() => player.play('c.mp3', 1)).not.toThrow();
        await new Promise((resolve) => setTimeout(resolve, 0)); // Vitest échouerait sur un rejet non attrapé
    });

    it('onError : appelé seulement si la lecture est refusée (repli)', async () => {
        const onError = vi.fn();
        createAudioPlayer({ createAudio: fakeAudio }).play('ok.mp3', 1, { onError });
        createAudioPlayer({ createAudio: (src) => fakeAudio(src, true) }).play('ko.mp3', 1, { onError });
        await new Promise((resolve) => setTimeout(resolve, 0));
        expect(onError).toHaveBeenCalledTimes(1);
    });

    it('par défaut : le vrai Audio du navigateur', () => {
        const Audio = vi.fn(function (src) {
            Object.assign(this, fakeAudio(src));
        });
        vi.stubGlobal('Audio', Audio);
        createAudioPlayer().play('d.mp3', 0.5);
        expect(Audio).toHaveBeenCalledWith('d.mp3');
        expect(defaultAudioPlayer).toEqual({
            load: expect.any(Function),
            start: expect.any(Function),
            play: expect.any(Function),
        });
    });
});

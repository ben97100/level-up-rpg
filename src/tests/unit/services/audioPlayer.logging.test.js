/**
 * Tests unitaires du journal des erreurs de lecture de src/services/audioPlayer.js (D-16).
 * Faux objets son et faux journal : aucun vrai son, rien dans la console.
 */
import { describe, it, expect, vi } from 'vitest';
import { createAudioPlayer, isExpectedAudioError } from '../../../services/audioPlayer';

const rejecting = (reason) => (src) => ({ src, volume: 1, play: vi.fn(() => Promise.reject(reason)) });
const fakeLogger = () => ({ error: vi.fn(), debug: vi.fn() });
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('isExpectedAudioError', () => {
    it.each(['NotAllowedError', 'AbortError'])('%s : refus normal du navigateur', (name) => {
        expect(isExpectedAudioError({ name })).toBe(true);
    });

    it.each([
        ['NotSupportedError', { name: 'NotSupportedError' }],
        ['TypeError', new TypeError('x')],
        ['texte', 'raté'],
        ['undefined', undefined],
        ['null', null],
    ])('%s : vraie erreur', (_label, error) => {
        expect(isExpectedAudioError(error)).toBe(false);
    });
});

describe('journal des erreurs de lecture', () => {
    it('vraie erreur : message, chemin et erreur d’origine', async () => {
        const logger = fakeLogger();
        const error = Object.assign(new Error('introuvable'), { name: 'NotSupportedError' });
        createAudioPlayer({ createAudio: rejecting(error), logger }).play('sons/a.mp3', 1);
        await flush();
        expect(logger.error).toHaveBeenCalledWith('[audio] lecture impossible :', 'sons/a.mp3', error);
        expect(logger.debug).not.toHaveBeenCalled();
    });

    it('refus normal : trace debug avec le chemin et le nom de l’erreur', async () => {
        const logger = fakeLogger();
        createAudioPlayer({ createAudio: rejecting({ name: 'NotAllowedError' }), logger }).play('sons/b.mp3', 1);
        await flush();
        expect(logger.debug).toHaveBeenCalledWith('[audio] lecture bloquée :', 'sons/b.mp3', 'NotAllowedError');
        expect(logger.error).not.toHaveBeenCalled();
    });

    it('rejet sans erreur (undefined) : traité comme une vraie erreur, sans planter', async () => {
        const logger = fakeLogger();
        const onError = vi.fn();
        createAudioPlayer({ createAudio: rejecting(undefined), logger }).play('sons/c.mp3', 1, { onError });
        await flush();
        expect(logger.error).toHaveBeenCalledWith('[audio] lecture impossible :', 'sons/c.mp3', undefined);
        expect(onError).toHaveBeenCalledTimes(1);
    });

    it('le journal est écrit avant le repli', async () => {
        const order = [];
        const logger = { error: () => order.push('journal'), debug: vi.fn() };
        createAudioPlayer({ createAudio: rejecting(new Error('x')), logger }).play('sons/d.mp3', 1, {
            onError: () => order.push('repli'),
        });
        await flush();
        expect(order).toEqual(['journal', 'repli']);
    });
});

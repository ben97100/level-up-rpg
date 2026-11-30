/**
 * Caractérisation des erreurs de lecture dans src/services/audioPlayer.js (D-16).
 * Le navigateur peut refuser de jouer un son pour plusieurs raisons (erreur `name`) :
 * NotAllowedError (lecture bloquée avant le 1er clic), AbortError (son interrompu), NotSupportedError
 * (fichier introuvable ou illisible), ou autre.
 * - Tests normaux : ce qui doit rester (repli onError appelé pour chaque erreur, rien ne plante).
 * - D-16 corrigé : chaque erreur est écrite dans le journal, avec le chemin du son.
 *   (Écrits d’abord en `it.fails`, verts sur l’ancien code, puis passés en tests normaux avec le correctif.)
 * Faux objets son : aucun vrai son.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { createAudioPlayer } from '../../../services/audioPlayer';

const browserError = (name) => Object.assign(new Error(`${name} (simulée)`), { name });
const fakeAudio = (error) => (src) => ({
    src,
    volume: 1,
    play: vi.fn(() => (error ? Promise.reject(error) : Promise.resolve())),
});
const fakeLogger = () => ({ error: vi.fn(), warn: vi.fn(), debug: vi.fn() });
// Vitest échoue s'il reste une promesse rejetée non attrapée : attendre un tour suffit à le vérifier.
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
const SRC = 'assets/sounds/ui/click.mp3';

afterEach(() => vi.restoreAllMocks());

describe('erreurs de lecture : ce qui doit rester (caractérisation)', () => {
    it.each(['NotAllowedError', 'AbortError', 'NotSupportedError', 'TypeError'])(
        '%s : le repli onError est appelé une fois, rien ne plante',
        async (name) => {
            const onError = vi.fn();
            const player = createAudioPlayer({ createAudio: fakeAudio(browserError(name)) });
            expect(() => player.play(SRC, 0.5, { onError })).not.toThrow();
            await flush();
            expect(onError).toHaveBeenCalledTimes(1);
        },
    );

    it('lecture réussie : pas de repli', async () => {
        const onError = vi.fn();
        createAudioPlayer({ createAudio: fakeAudio(null) }).play(SRC, 0.5, { onError });
        await flush();
        expect(onError).not.toHaveBeenCalled();
    });

    it('sans repli : l’erreur est attrapée (aucune promesse rejetée laissée)', async () => {
        createAudioPlayer({ createAudio: fakeAudio(browserError('NotSupportedError')) }).play(SRC, 0.5);
        await flush();
    });

    it('start (sons déjà préparés, ex. musique) : même repli', async () => {
        const onError = vi.fn();
        const player = createAudioPlayer({ createAudio: fakeAudio(browserError('NotSupportedError')) });
        player.start(player.load(SRC, 0.3), onError);
        await flush();
        expect(onError).toHaveBeenCalledTimes(1);
    });
});

describe('erreurs de lecture : D-16 corrigé', () => {
    it.each(['NotSupportedError', 'TypeError'])(
        'D-16 : %s (vraie erreur) → une ligne d’erreur dans le journal, avec le chemin du fichier',
        async (name) => {
            const logger = fakeLogger();
            createAudioPlayer({ createAudio: fakeAudio(browserError(name)), logger }).play(SRC, 0.5);
            await flush();
            expect(logger.error).toHaveBeenCalledTimes(1);
            expect(logger.error.mock.calls[0].join(' ')).toContain(SRC);
        },
    );

    it.each(['NotAllowedError', 'AbortError'])(
        'D-16 : %s (attente normale) → pas d’erreur, seulement une trace « debug » avec le chemin',
        async (name) => {
            const logger = fakeLogger();
            createAudioPlayer({ createAudio: fakeAudio(browserError(name)), logger }).play(SRC, 0.5);
            await flush();
            expect(logger.error).not.toHaveBeenCalled();
            expect(logger.debug.mock.calls[0].join(' ')).toContain(SRC);
        },
    );

    it('D-16 : le repli onError est appelé ET l’erreur est consignée', async () => {
        const logger = fakeLogger();
        const onError = vi.fn();
        createAudioPlayer({ createAudio: fakeAudio(browserError('NotSupportedError')), logger }).play(SRC, 0.5, {
            onError,
        });
        await flush();
        expect(onError).toHaveBeenCalledTimes(1);
        expect(logger.error).toHaveBeenCalledTimes(1);
    });

    it('D-16 : journal par défaut = console (console.error pour une vraie erreur)', async () => {
        const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
        createAudioPlayer({ createAudio: fakeAudio(browserError('NotSupportedError')) }).play(SRC, 0.5);
        await flush();
        expect(consoleError).toHaveBeenCalledTimes(1);
    });
});

/**
 * Lecteur audio (D-14) : le SEUL module qui crée des objets son (`new Audio`).
 * Les autres modules reçoivent un lecteur et ne touchent jamais à `Audio` : on peut donc
 * les tester avec un faux lecteur, sans jouer de vrai son.
 * D-16 : les erreurs de lecture ne sont plus ignorées, elles sont écrites dans un journal injectable.
 * Voir docs/adr/0005-audio-injectable.md.
 */

import { logger as defaultLogger } from './logger';

const browserAudio = (src) => new Audio(src);
const ignore = () => {};

// Refus « normaux » du navigateur, pas des bugs : son bloqué avant le 1er clic, son coupé par un autre.
const EXPECTED_ERRORS = ['NotAllowedError', 'AbortError'];

/** Vrai si l'erreur de lecture est un refus normal du navigateur (pas un bug à corriger). */
export const isExpectedAudioError = (error) => EXPECTED_ERRORS.includes(error?.name);

/**
 * @param {{ createAudio?: (src: string) => HTMLAudioElement, logger?: Pick<Console, 'error' | 'debug'> }} [options]
 *   createAudio : fabrique d'objets son (par défaut le vrai `Audio` du navigateur) ;
 *   logger : journal des erreurs de lecture (par défaut le journal central, qui écrit dans la console).
 */
export const createAudioPlayer = ({ createAudio = browserAudio, logger = defaultLogger } = {}) => {
    // Prépare un son (sans le jouer), au volume donné.
    const load = (src, volume) => {
        const audio = createAudio(src);
        audio.volume = volume;
        return audio;
    };

    // Écrit l'erreur avec le chemin du son : simple trace pour un refus normal, erreur sinon (ex. fichier introuvable).
    const report = (src, error) => {
        if (isExpectedAudioError(error)) logger.debug('[audio] lecture bloquée :', src, error.name);
        else logger.error('[audio] lecture impossible :', src, error);
    };

    // Joue un son déjà préparé. Le navigateur peut refuser : l'erreur est gérée ici, à un seul endroit.
    // Elle est écrite dans le journal (D-16), puis onError permet un repli (ex. jouer un autre son).
    const start = (audio, onError = ignore) => {
        audio.play().catch((error) => {
            report(audio.src, error);
            onError();
        });
    };

    // Prépare et joue un son court (effet, cri de mob, note).
    const play = (src, volume, { onError } = {}) => {
        const audio = load(src, volume);
        start(audio, onError);
        return audio;
    };

    return { load, start, play };
};

/** Lecteur par défaut, avec le vrai son du navigateur. */
export const defaultAudioPlayer = createAudioPlayer();

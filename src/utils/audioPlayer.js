/**
 * Lecteur audio (D-14) : le SEUL module qui crée des objets son (`new Audio`).
 * Les autres modules reçoivent un lecteur et ne touchent jamais à `Audio` : on peut donc
 * les tester avec un faux lecteur, sans jouer de vrai son.
 * Voir docs/adr/0005-audio-injectable.md.
 */

const browserAudio = (src) => new Audio(src);

/**
 * @param {{ createAudio?: (src: string) => HTMLAudioElement }} [options]
 *   createAudio : fabrique d'objets son (par défaut le vrai `Audio` du navigateur).
 */
export const createAudioPlayer = ({ createAudio = browserAudio } = {}) => {
    // Prépare un son (sans le jouer), au volume donné.
    const load = (src, volume) => {
        const audio = createAudio(src);
        audio.volume = volume;
        return audio;
    };

    // Joue un son déjà préparé. Le navigateur peut refuser (lecture automatique bloquée) :
    // l'erreur est ignorée ici, à un seul endroit (à tracer plus tard : D-16).
    const start = (audio) => {
        audio.play().catch(() => {});
    };

    // Prépare et joue un son court (effet, cri de mob).
    const play = (src, volume) => {
        const audio = load(src, volume);
        start(audio);
        return audio;
    };

    return { load, start, play };
};

/** Lecteur par défaut, avec le vrai son du navigateur. */
export const defaultAudioPlayer = createAudioPlayer();

/**
 * Caractérisation du micro (D-09, D-05 étape 9 ; futur useVoice), dans App.jsx :
 * démarrage pendant un combat de lecture, bouton micro, mot reconnu (bon, mauvais, trop court),
 * homophones, arrêt, redémarrage automatique, erreurs.
 * jsdom n'a pas de micro : on installe un faux `window.webkitSpeechRecognition` qui enregistre
 * ce qu'on lui demande, et on déclenche ses événements (onstart, onresult, onend, onerror) à la main.
 * Les cartes et les cœurs sont remplacés par des versions de test. Hasard fixé ; minuteries simulées.
 * Ces tests ne doivent pas être modifiés pendant le refactoring.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, act, cleanup } from '@testing-library/react';
import App from '../../../app/App';
import { getReadingWord } from '../../../domain/gameUtils';

const ui = { cards: {} };

vi.mock('../../../components/skills/SkillCard', () => ({
    default: (props) => {
        ui.cards[props.config.id] = props;
        return null;
    },
}));
vi.mock('../../../components/ui/PixelHeart', () => ({
    default: ({ filled }) => <span data-heart={filled ? 'full' : 'empty'} />,
}));
vi.mock('../../../services/soundManager', async (importOriginal) => {
    const original = await importOriginal();
    const mocked = {};
    for (const [name, value] of Object.entries(original)) {
        mocked[name] = typeof value === 'function' ? vi.fn() : value;
    }
    mocked.getBGMManager = vi.fn(() => ({ isPlaying: false, play: vi.fn(), setVolume: vi.fn() }));
    mocked.getSfxVolume = vi.fn(() => 0.5);
    return mocked;
});

// Faux micro : chaque `new` est enregistré ; start/stop sont des espions.
let mics;
class FakeRecognition {
    constructor() {
        this.start = vi.fn();
        this.stop = vi.fn();
        mics.push(this);
    }
}
const mic = () => mics.at(-1);
const fire = (handler, event) => act(() => mic()[handler](event));
const say = (text) => fire('onresult', { results: [[{ transcript: 'ignoré' }], [{ transcript: text }]] });

let container;
const card = (id = 'reading') => ui.cards[id];
const call = (fn, ...args) => act(() => fn(...args));
const wait = (ms) => act(() => vi.advanceTimersByTime(ms));
const hearts = () => container.querySelectorAll('[data-heart="full"]').length;
const readingSave = () => JSON.parse(localStorage.getItem('heroSkills_v23_p1')).skills.reading;
const renderApp = () => ({ container } = render(<App />));
const startReading = () => call(card().onStartBattle);

beforeEach(() => {
    localStorage.clear();
    ui.cards = {};
    mics = [];
    window.webkitSpeechRecognition = FakeRecognition;
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    vi.spyOn(Math, 'random').mockReturnValue(0);
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.resolve());
    for (const level of ['log', 'warn', 'error']) vi.spyOn(console, level).mockImplementation(() => {});
});

afterEach(() => {
    cleanup();
    delete window.webkitSpeechRecognition;
    vi.useRealTimers();
    vi.restoreAllMocks();
});

describe('micro : démarrage (caractérisation)', () => {
    it('combat de lecture : un micro créé (anglais, en continu) et démarré', () => {
        renderApp();
        startReading();
        expect(mics).toHaveLength(1);
        expect(mic()).toMatchObject({ lang: 'en-US', continuous: true });
        expect(mic().start).toHaveBeenCalledTimes(1);
        expect(card()).toMatchObject({ isListening: false, spokenText: '' });
    });

    it('le micro répond qu’il écoute : « Listening... »', () => {
        renderApp();
        startReading();
        fire('onstart');
        expect(card()).toMatchObject({ isListening: true, spokenText: 'Listening...' });
    });

    it('combat d’une autre compétence : pas de micro', () => {
        renderApp();
        call(card('math').onStartBattle);
        expect(mics).toHaveLength(0);
    });

    it('pas de micro dans le navigateur : rien au démarrage, « Mic not available » au bouton', () => {
        delete window.webkitSpeechRecognition;
        renderApp();
        startReading();
        call(card().onMicClick);
        expect(card().spokenText).toBe('Mic not available');
    });

    it('le démarrage échoue : l’erreur est attrapée, le jeu continue', () => {
        renderApp();
        window.webkitSpeechRecognition = class extends FakeRecognition {
            constructor() {
                super();
                this.start = vi.fn(() => {
                    throw new Error('déjà démarré');
                });
            }
        };
        startReading();
        expect(mic().start).toHaveBeenCalledTimes(1);
        expect(card().challenge.type).toBe('reading');
    });
});

describe('micro : mot reconnu (caractérisation)', () => {
    it('bon mot (minuscules et ponctuation ignorées) : coup porté, puis texte effacé', () => {
        renderApp();
        startReading();
        const answer = card().challenge.answer;
        say(`${answer.toLowerCase()}!`);
        expect(readingSave().mobHealth).toBe(48);
        expect(card().damageNumbers).toHaveLength(1);
        expect(card().spokenText).toBe(''); // effacé pour la question suivante
        expect(hearts()).toBe(10);
    });

    it('homophone accepté (« SON » pour « SUN »)', () => {
        Math.random.mockReturnValue(0.15);
        expect(getReadingWord(1, () => 0.15)).toBe('SUN');
        renderApp();
        startReading();
        say('son');
        expect(readingSave().mobHealth).toBeLessThan(60);
    });

    it('mauvais mot (2 lettres ou plus) : mauvaise réponse, un cœur perdu, texte affiché', () => {
        renderApp();
        startReading();
        say('zz');
        expect(hearts()).toBe(9);
        expect(card().spokenText).toBe('ZZ');
        expect(readingSave().mobHealth).toBe(60);
    });

    it('une seule lettre ou rien : ignoré', () => {
        renderApp();
        startReading();
        say('q');
        say('...');
        expect(hearts()).toBe(10);
        expect(card().spokenText).toBe('');
    });

    it('après la fin du combat : un mot entendu ne fait rien', () => {
        renderApp();
        startReading();
        const recognition = mic();
        call(card().onEndBattle);
        act(() => recognition.onresult({ results: [[{ transcript: 'zz' }]] }));
        expect(hearts()).toBe(10);
    });
});

describe('micro : arrêt et bouton (caractérisation)', () => {
    it('quitter le combat : micro arrêté, « Mic Off »', () => {
        renderApp();
        startReading();
        fire('onstart');
        const recognition = mic();
        call(card().onEndBattle);
        expect(recognition.stop).toHaveBeenCalledTimes(1);
        expect(card()).toMatchObject({ isListening: false, spokenText: 'Mic Off' });
    });

    it('l’arrêt échoue : erreur attrapée, « Mic Off » quand même', () => {
        renderApp();
        startReading();
        mic().stop.mockImplementation(() => {
            throw new Error('déjà arrêté');
        });
        call(card().onEndBattle);
        expect(card().spokenText).toBe('Mic Off');
    });

    it('bouton micro pendant l’écoute : arrête ; de nouveau : redémarre avec un nouveau micro', () => {
        renderApp();
        startReading();
        fire('onstart');
        call(card().onMicClick);
        expect(mics[0].stop).toHaveBeenCalledTimes(1);
        expect(card().spokenText).toBe('Mic Off');
        call(card().onMicClick);
        expect(mics).toHaveLength(2);
        expect(mic().start).toHaveBeenCalledTimes(1);
    });

    it('bouton micro avant que le micro réponde : rien de nouveau (déjà en cours de démarrage)', () => {
        renderApp();
        startReading();
        call(card().onMicClick);
        expect(mics).toHaveLength(1);
        expect(mics[0].stop).not.toHaveBeenCalled();
    });
});

describe('micro : fin d’écoute et erreurs (caractérisation)', () => {
    // D-09 : avant le correctif, ce micro ne redémarrait pas (il gardait la compétence en combat du moment où il était
    // créé, encore vide) ; ce test s'appelait « QUIRK… pas de redémarrage automatique ».
    it('D-09 : micro lancé au début du combat, il s’arrête seul → redémarre 100 ms plus tard', () => {
        renderApp();
        startReading();
        fire('onstart');
        fire('onend');
        expect(card().isListening).toBe(false);
        wait(100);
        expect(mics).toHaveLength(2);
        expect(mic().start).toHaveBeenCalledTimes(1);
    });

    it('combat quitté, puis l’ancien micro s’arrête : aucun redémarrage', () => {
        renderApp();
        startReading();
        fire('onstart');
        const recognition = mic();
        call(card().onEndBattle);
        act(() => recognition.onend());
        wait(100);
        expect(mics).toHaveLength(1);
        expect(card()).toMatchObject({ isListening: false, spokenText: 'Mic Off' });
    });

    it('micro relancé au bouton pendant le combat, il s’arrête seul → redémarre 100 ms plus tard', () => {
        renderApp();
        startReading();
        fire('onstart');
        call(card().onMicClick); // arrêt
        call(card().onMicClick); // relance, pendant le combat
        fire('onend');
        expect(mics).toHaveLength(2);
        wait(100);
        expect(mics).toHaveLength(3);
        expect(mic().start).toHaveBeenCalledTimes(1);
    });

    it('micro lancé au bouton hors lecture, il s’arrête seul : « Mic Off »', () => {
        renderApp();
        call(card('math').onMicClick);
        fire('onstart');
        fire('onend');
        expect(card('math')).toMatchObject({ isListening: false, spokenText: 'Mic Off' });
    });

    it('micro refusé : « Mic permission denied »', () => {
        renderApp();
        startReading();
        fire('onstart');
        fire('onerror', { error: 'not-allowed' });
        expect(card()).toMatchObject({ isListening: false, spokenText: 'Mic permission denied' });
    });

    it.each(['no-speech', 'network'])('erreur « %s » : rien ne change', (error) => {
        renderApp();
        startReading();
        fire('onstart');
        fire('onerror', { error });
        expect(card()).toMatchObject({ isListening: true, spokenText: 'Listening...' });
    });
});

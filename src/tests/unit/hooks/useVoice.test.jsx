/**
 * Tests unitaires de src/hooks/app/useVoice.js (D-09, D-05 étape 9).
 * Le micro est injecté (getRecognition) : aucun besoin de window.webkitSpeechRecognition.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useVoice, MIC_OFF_TEXT } from '../../../hooks/app/useVoice';

let mics;
class FakeRecognition {
    constructor() {
        this.start = vi.fn();
        this.stop = vi.fn();
        mics.push(this);
    }
}
const mic = () => mics.at(-1);
const reading = { type: 'reading', question: 'CAT', answer: 'CAT' };

const setup = ({ battlingSkillId = 'reading', challengeData = reading, Recognition = FakeRecognition } = {}) => {
    const onAnswer = vi.fn();
    const hook = renderHook((props) => useVoice({ onAnswer, getRecognition: () => Recognition, ...props }), {
        initialProps: { battlingSkillId, challengeData },
    });
    const run = (name, ...args) => act(() => hook.result.current[name](...args));
    const fire = (handler, event) => act(() => mic()[handler](event));
    return { onAnswer, run, fire, hook, state: () => hook.result.current };
};
const heard = (text) => ({ results: [[{ transcript: text }]] });

beforeEach(() => {
    mics = [];
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    for (const level of ['log', 'warn', 'error']) vi.spyOn(console, level).mockImplementation(() => {});
});
afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
});

describe('useVoice : démarrer et arrêter', () => {
    it('au départ : n’écoute pas, aucun texte ; micro disponible', () => {
        expect(setup().state()).toMatchObject({ isListening: false, spokenText: '' });
        expect(setup().state().isAvailable()).toBe(true);
    });

    it('startListening : micro créé (anglais, en continu), démarré ; « Listening... » à onstart', () => {
        const { run, fire, state } = setup();
        run('startListening', 'reading');
        expect(mic()).toMatchObject({ lang: 'en-US', continuous: true });
        expect(mic().start).toHaveBeenCalledTimes(1);
        fire('onstart');
        expect(state()).toMatchObject({ isListening: true, spokenText: 'Listening...' });
    });

    it('startListening deux fois : un seul micro', () => {
        const { run } = setup();
        run('startListening', 'reading');
        run('startListening', 'reading');
        expect(mics).toHaveLength(1);
    });

    it('stopListening : micro arrêté, « Mic Off » (même si l’arrêt échoue, ou sans micro)', () => {
        const { run, state } = setup();
        run('stopListening');
        expect(state().spokenText).toBe(MIC_OFF_TEXT);
        run('startListening', 'reading');
        mic().stop.mockImplementation(() => {
            throw new Error('x');
        });
        run('stopListening');
        expect(mic().stop).toHaveBeenCalledTimes(1);
        expect(state()).toMatchObject({ isListening: false, spokenText: MIC_OFF_TEXT });
    });

    it('démarrage qui échoue : erreur attrapée', () => {
        const Failing = class extends FakeRecognition {
            constructor() {
                super();
                this.start = vi.fn(() => {
                    throw new Error('x');
                });
            }
        };
        const { run } = setup({ Recognition: Failing });
        expect(() => run('startListening', 'reading')).not.toThrow();
        expect(console.error).toHaveBeenCalled();
    });

    it('micro absent : isAvailable faux, startListening ne fait rien, bouton « Mic not available »', () => {
        const { run, state } = setup({ Recognition: null });
        expect(state().isAvailable()).toBe(false);
        run('startListening', 'reading');
        expect(mics).toHaveLength(0);
        run('toggleMic', 'reading');
        expect(state().spokenText).toBe('Mic not available');
    });
});

describe('useVoice : mots entendus', () => {
    it('bon mot : onAnswer(compétence) ; mauvais : onAnswer(compétence, WRONG) ; trop court : rien', () => {
        const { run, fire, onAnswer, state } = setup();
        run('startListening', 'reading');
        fire('onresult', heard('cat.'));
        expect(onAnswer).toHaveBeenLastCalledWith('reading');
        expect(state().spokenText).toBe('CAT');
        fire('onresult', heard('dog'));
        expect(onAnswer).toHaveBeenLastCalledWith('reading', 'WRONG');
        fire('onresult', heard('d'));
        expect(onAnswer).toHaveBeenCalledTimes(2);
    });

    it('sans compétence donnée au micro : utilise la compétence en combat', () => {
        const { run, fire, onAnswer } = setup();
        run('startListening', undefined);
        fire('onresult', heard('cat'));
        expect(onAnswer).toHaveBeenCalledWith('reading');
        fire('onresult', heard('dog'));
        expect(onAnswer).toHaveBeenLastCalledWith('reading', 'WRONG');
    });

    it('micro par défaut : window.webkitSpeechRecognition', () => {
        window.webkitSpeechRecognition = FakeRecognition;
        try {
            const { result } = renderHook(() =>
                useVoice({ battlingSkillId: null, challengeData: null, onAnswer: vi.fn() }),
            );
            expect(result.current.isAvailable()).toBe(true);
            act(() => result.current.startListening('reading'));
            expect(mics).toHaveLength(1);
        } finally {
            delete window.webkitSpeechRecognition;
        }
    });

    it('la question en cours est relue à chaque mot (ref à jour)', () => {
        const { run, fire, onAnswer, hook } = setup();
        run('startListening', 'reading');
        hook.rerender({ battlingSkillId: 'reading', challengeData: null });
        fire('onresult', heard('dog'));
        expect(onAnswer).not.toHaveBeenCalled();
    });

    it('clearSpokenText : texte effacé', () => {
        const { run, fire, state } = setup();
        run('startListening', 'reading');
        fire('onresult', heard('dog'));
        run('clearSpokenText');
        expect(state().spokenText).toBe('');
    });
});

describe('useVoice : fin d’écoute, erreurs et bouton', () => {
    it('fin d’écoute en lecture : nouveau micro 100 ms plus tard', () => {
        const { run, fire } = setup();
        run('startListening', 'reading');
        fire('onend');
        wait(100);
        expect(mics).toHaveLength(2);
    });

    it('fin d’écoute alors que le combat n’était pas en lecture : pas de redémarrage', () => {
        const { run, fire, state } = setup({ battlingSkillId: null });
        run('startListening', 'reading');
        fire('onend');
        wait(100);
        expect(mics).toHaveLength(1);
        expect(state().isListening).toBe(false);
    });

    it('fin d’écoute hors lecture : « Mic Off »', () => {
        const { run, fire, state } = setup({ battlingSkillId: 'math' });
        run('startListening', 'math');
        fire('onend');
        expect(state().spokenText).toBe(MIC_OFF_TEXT);
    });

    it('erreurs : micro refusé → message ; autres → rien', () => {
        const { run, fire, state } = setup();
        run('startListening', 'reading');
        fire('onstart');
        fire('onerror', { error: 'no-speech' });
        fire('onerror', { error: 'network' });
        expect(state()).toMatchObject({ isListening: true, spokenText: 'Listening...' });
        fire('onerror', { error: 'not-allowed' });
        expect(state()).toMatchObject({ isListening: false, spokenText: 'Mic permission denied' });
    });

    it('toggleMic : démarre, puis arrête une fois à l’écoute', () => {
        const { run, fire } = setup();
        run('toggleMic', 'reading');
        expect(mics).toHaveLength(1);
        fire('onstart');
        run('toggleMic', 'reading');
        expect(mic().stop).toHaveBeenCalledTimes(1);
    });
});

const wait = (ms) => act(() => vi.advanceTimersByTime(ms));

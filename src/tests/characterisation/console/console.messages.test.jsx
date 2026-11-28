/**
 * Caractérisation des messages écrits dans la console (D-17, PR 2 : journal central).
 * Chaque situation enregistre les appels à console.log / warn / error (niveau + texte, dans l'ordre)
 * et les compare à la liste exacte d'aujourd'hui : micro, plein écran, fin de combat, sauvegarde.
 * - Tests normaux : ce qui doit rester (mêmes messages, même niveau, même ordre) quand ils passeront par le journal.
 * - D-17 corrigé : les messages sont aussi gardés en mémoire par le journal central (pour le bug report).
 *   (Écrits d'abord en `it.fails`, verts sur l'ancien code, puis passés en tests normaux avec le refactoring.)
 * Micro, document et stockage factices : aucun vrai micro, aucun localStorage.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useVoice } from '../../../hooks/app/useVoice';
import { useFullscreen } from '../../../hooks/app/useFullscreen';
import { useBattle } from '../../../hooks/game/useBattle';
import { createSaveRepository } from '../../../services/saveRepository';
import { createMemoryStorage } from '../../../services/storage';
import { getRecentLogs } from '../../../services/logger';

const LEVELS = ['log', 'info', 'debug', 'warn', 'error'];
let written; // [niveau, ...arguments] dans l'ordre d'écriture
const messages = () =>
    written.map(([level, ...args]) => [level, ...args.map((a) => (a instanceof Error ? 'Error' : a))]);

beforeEach(() => {
    written = [];
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    for (const level of LEVELS) {
        vi.spyOn(console, level).mockImplementation((...args) => written.push([level, ...args]));
    }
});
afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
});

// --- micro -----------------------------------------------------------------------------------------
let mics;
class FakeRecognition {
    constructor() {
        this.start = vi.fn();
        this.stop = vi.fn();
        mics.push(this);
    }
}
const voice = ({ Recognition = FakeRecognition, battlingSkillId = 'reading' } = {}) => {
    mics = [];
    const challengeData = { type: 'reading', question: 'CAT', answer: 'CAT' };
    const hook = renderHook(() =>
        useVoice({ battlingSkillId, challengeData, onAnswer: vi.fn(), getRecognition: () => Recognition }),
    );
    const run = (name, ...args) => act(() => hook.result.current[name](...args));
    const fire = (handler, event) => act(() => mics.at(-1)[handler](event));
    return { run, fire, clear: () => (written = []) };
};

describe('micro : démarrer et arrêter, messages (caractérisation)', () => {
    it('démarrer : création, ordre de démarrage, écoute', () => {
        const { run, fire } = voice();
        run('startListening', 'reading');
        fire('onstart');
        expect(messages()).toEqual([
            ['log', '[Speech Recognition] Initializing for skill:', 'reading'],
            ['log', '[Speech Recognition] Start command issued'],
            ['log', '[Speech Recognition] Started listening'],
        ]);
    });

    it('déjà démarré : « Already initialized, skipping »', () => {
        const { run, clear } = voice();
        run('startListening', 'reading');
        clear();
        run('startListening', 'reading');
        expect(messages()).toEqual([['log', '[Speech Recognition] Already initialized, skipping']]);
    });

    it('le démarrage échoue : une erreur', () => {
        class Broken extends FakeRecognition {
            constructor() {
                super();
                this.start = () => {
                    throw new Error('occupé');
                };
            }
        }
        voice({ Recognition: Broken }).run('startListening', 'reading');
        expect(messages().at(-1)).toEqual(['error', '[Speech Recognition] Failed to start:', 'Error']);
    });
});

describe('micro : erreurs et mots entendus, messages (caractérisation)', () => {
    it.each([
        ['not-allowed', [['error', '[Speech Recognition] Microphone permission denied']]],
        ['no-speech', [['log', '[Speech Recognition] No speech detected, continuing...']]],
        ['network', [['error', '[Speech Recognition] Error type:', 'network']]],
    ])('erreur du micro « %s »', (error, then) => {
        const { run, fire, clear } = voice();
        run('startListening', 'reading');
        clear();
        fire('onerror', { error });
        expect(messages()).toEqual([['error', '[Speech Recognition] Error:', error], ...then]);
    });

    it.each([
        ['CAT', 'Correct answer!'],
        ['DOG', 'Wrong answer'],
    ])('mot entendu « %s » : texte puis verdict', (word, verdict) => {
        const { run, fire, clear } = voice();
        run('startListening', 'reading');
        clear();
        fire('onresult', { results: [[{ transcript: word }]] });
        expect(messages()).toEqual([
            ['log', '[Speech Recognition] Recognized text:', word],
            ['log', `[Speech Recognition] ${verdict}`],
        ]);
    });
});

describe('micro : fin, arrêt, micro absent, messages (caractérisation)', () => {
    it('fin en lecture : « Ended », puis « Auto-restarting » 100 ms plus tard', () => {
        const { run, fire, clear } = voice();
        run('startListening', 'reading');
        clear();
        fire('onend');
        act(() => vi.advanceTimersByTime(100));
        expect(messages().slice(0, 2)).toEqual([
            ['log', '[Speech Recognition] Ended'],
            ['log', '[Speech Recognition] Auto-restarting'],
        ]);
    });

    it('arrêter : « Stopped » ; arrêt qui échoue : un avertissement', () => {
        const { run, clear } = voice();
        run('startListening', 'reading');
        clear();
        run('stopListening');
        expect(messages()).toEqual([['log', '[Speech Recognition] Stopped']]);

        run('startListening', 'reading');
        mics.at(-1).stop = () => {
            throw new Error('déjà arrêté');
        };
        clear();
        run('stopListening');
        expect(messages()).toEqual([['warn', '[Speech Recognition] Error stopping:', 'Error']]);
    });

    it('micro absent : avertissements de startListening et du bouton micro', () => {
        const { run } = voice({ Recognition: null });
        run('startListening', 'reading');
        run('toggleMic', 'reading');
        expect(messages()).toEqual([
            ['warn', '[Speech Recognition] Web Speech API not available'],
            ['log', '[Mic Toggle] isListening:', false],
            ['warn', '[Mic Toggle] Web Speech API not available'],
        ]);
    });
});

// --- plein écran, combat, sauvegarde ---------------------------------------------------------------
const fakeDoc = ({ fullscreenElement = null } = {}) => ({
    fullscreenElement,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    documentElement: { requestFullscreen: () => Promise.reject(new Error('refusé')) },
    exitFullscreen: () => Promise.reject(new Error('refusé')),
});

describe('plein écran, combat, sauvegarde : messages (caractérisation)', () => {
    it.each([
        ['entrer', null, 'Failed to enter fullscreen:'],
        ['sortir', {}, 'Failed to exit fullscreen:'],
    ])('plein écran refusé (%s) : un avertissement', async (_label, fullscreenElement, text) => {
        const { result } = renderHook(() => useFullscreen({ doc: fakeDoc({ fullscreenElement }) }));
        act(() => result.current.toggleFullscreen());
        await vi.waitFor(() => expect(messages()).toEqual([['warn', text, 'Error']]));
    });

    it('fin de combat : un message', () => {
        const { result } = renderHook(() => useBattle({ onStarted: vi.fn(), onEnded: vi.fn(), random: () => 0 }));
        act(() => result.current.endBattle());
        expect(messages()).toEqual([['log', '[Battle] Ending battle, cleaning up speech recognition']]);
    });

    it('sauvegarde abîmée : un avertissement par clé, qui la cite', () => {
        const saves = createSaveRepository(
            createMemoryStorage({
                heroProfileNames_v1: '{cassé',
                heroParentStatus_v1: '42',
                currentProfile_v1: 'abc',
                heroSkills_v23_p1: '{cassé',
            }),
        );
        saves.readProfileNames();
        saves.readParentStatus();
        saves.readCurrentProfile();
        saves.readSkillsSave(1);
        expect(messages()).toEqual([
            ['warn', '[saveRepository] « heroProfileNames_v1 » illisible : valeurs par défaut utilisées', 'Error'],
            ['warn', "[saveRepository] « heroParentStatus_v1 » n'est pas un objet : valeurs par défaut utilisées"],
            ['warn', '[saveRepository] « currentProfile_v1 » invalide (« abc ») : profil 1 utilisé'],
            [
                'warn',
                '[saveRepository] « heroSkills_v23_p1 » illisible : copie gardée dans « heroSkills_v23_p1_corrupt », progression neuve utilisée',
                'Error',
            ],
        ]);
    });
});

// --- défauts D-17 ----------------------------------------------------------------------------------
const recentLogs = async () => getRecentLogs();

describe('journal central : D-17 corrigé', () => {
    it('D-17 : un avertissement (plein écran refusé) est gardé en mémoire, avec son niveau', async () => {
        const { result } = renderHook(() => useFullscreen({ doc: fakeDoc() }));
        act(() => result.current.toggleFullscreen());
        await vi.waitFor(() => expect(written).toHaveLength(1));
        expect(await recentLogs()).toContainEqual(
            expect.objectContaining({ level: 'warn', message: expect.stringContaining('Failed to enter fullscreen') }),
        );
    });

    it('D-17 : une erreur (micro refusé) est gardée en mémoire, avec son niveau', async () => {
        const { run, fire } = voice();
        run('startListening', 'reading');
        fire('onerror', { error: 'not-allowed' });
        expect(await recentLogs()).toContainEqual(
            expect.objectContaining({
                level: 'error',
                message: expect.stringContaining('Microphone permission denied'),
            }),
        );
    });
});

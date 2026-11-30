/**
 * Caractérisation des sons créés par SkillCard.jsx (D-14 étape 2) : les 6 `new Audio` du fichier.
 * - Memory : paire trouvée, paire ratée ;
 * - Simon (Patterns) : note de chaque axolotl (repli sur le clic si la note ne se charge pas),
 *   séquence réussie, mauvais axolotl ;
 * - Maths et Écriture : mauvaise réponse (son « raté »).
 * On joue de vraies parties (comme App.combat.test.jsx). soundManager est remplacé par des espions :
 * seuls les sons créés par SkillCard passent par le faux `Audio`, qui enregistre fichier, volume et lecture.
 * Les chemins sont figés tels qu'ils sont aujourd'hui, même si certains fichiers n'existent pas.
 * Ces tests ne doivent pas être modifiés pendant le refactoring.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import App from '../../../../app/App';
import * as sounds from '../../../../services/soundManager';
import { BASE_ASSETS } from '../../../../constants/gameData';
import { generateMathProblem, getWordForDifficulty } from '../../../../domain/gameUtils';

vi.mock('../../../../services/soundManager', async (importOriginal) => {
    const original = await importOriginal();
    const mocked = {};
    for (const [name, value] of Object.entries(original)) {
        mocked[name] = typeof value === 'function' ? vi.fn() : value;
    }
    mocked.getBGMManager = vi.fn(() => ({ isPlaying: false, play: vi.fn(), setVolume: vi.fn() }));
    mocked.getSfxVolume = vi.fn(() => 0.5);
    return mocked;
});

let created;
let refuse; // fonction (src) => true si le navigateur doit refuser la lecture de ce fichier
class FakeAudio {
    constructor(src) {
        this.src = src;
        this.volume = 1;
        this.play = vi.fn(() => (refuse(src) ? Promise.reject(new Error('introuvable')) : Promise.resolve()));
        created.push(this);
    }
}
const srcs = () => created.map((a) => a.src);
const MATCH = 'assets/sounds/ui/successful_hit.mp3'; // D-16 : avant match_success.mp3 (fichier absent)
const MISMATCH = 'assets/sounds/ui/fail.mp3'; // D-16 : avant mismatch.mp3 (fichier absent)
const note = (name) => `assets/sounds/axolotl/${name}.mp3`;
const wait = (ms) => act(() => vi.advanceTimersByTime(ms));
const flush = () => act(async () => {}); // laisse les promesses refusées se terminer

const startGame = (cardOffset, buttonText) => {
    const { container } = render(<App />);
    fireEvent.click(container.querySelector(`[style*="translateX(${cardOffset}px)"]`));
    fireEvent.click(screen.getByText(buttonText));
};

beforeEach(() => {
    localStorage.clear();
    created = [];
    refuse = () => false;
    vi.stubGlobal('Audio', FakeAudio);
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    vi.clearAllMocks();
    sounds.getSfxVolume.mockReturnValue(0.5); // remis à chaque test (un test le change)
    vi.spyOn(Math, 'random').mockReturnValue(0);
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.resolve());
});

afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

describe('Memory : sons des paires (caractérisation)', () => {
    // Une carte Memory a exactement 2 images : le dos et la face.
    const cards = () =>
        [...document.body.querySelectorAll('.perspective-1000')].filter(
            (el) => el.querySelectorAll('img').length === 2,
        );
    const front = (card) => card.querySelectorAll('img')[1].getAttribute('src');

    beforeEach(() => startGame(-640, 'Match!'));

    it('retourner une carte : clic du soundManager, aucun son créé par la carte', () => {
        fireEvent.click(cards()[0]);
        expect(sounds.playClick).toHaveBeenCalled();
        expect(created).toHaveLength(0);
    });

    it('paire trouvée : son « match » 300 ms après, au volume des effets, joué', () => {
        const image = front(cards()[0]);
        const [a, b] = cards().filter((card) => front(card) === image);
        fireEvent.click(a);
        fireEvent.click(b);
        wait(299);
        expect(created).toHaveLength(0);
        wait(1);
        expect(srcs()).toEqual([MATCH]);
        expect(created[0].volume).toBe(0.5);
        expect(created[0].play).toHaveBeenCalledTimes(1);
    });

    it('paire ratée : son « mismatch » 300 ms après', () => {
        const [a] = cards();
        const b = cards().find((card) => front(card) !== front(a));
        fireEvent.click(a);
        fireEvent.click(b);
        wait(300);
        expect(srcs()).toEqual([MISMATCH]);
        expect(created[0].play).toHaveBeenCalledTimes(1);
    });

    it('fichier introuvable : erreur ignorée', async () => {
        refuse = () => true;
        const [a] = cards();
        fireEvent.click(a);
        fireEvent.click(cards().find((card) => front(card) !== front(a)));
        wait(300);
        await flush();
        expect(created).toHaveLength(1);
    });
});

describe('Simon : notes des axolotls (caractérisation)', () => {
    const axolotlImages = Object.values(BASE_ASSETS.axolotls);
    const axolotls = () =>
        [...document.body.querySelectorAll('img')].filter((img) => axolotlImages.includes(img.getAttribute('src')));
    const axolotl = (color) => axolotls().find((img) => img.getAttribute('src') === BASE_ASSETS.axolotls[color]);

    beforeEach(() => {
        startGame(-320, 'Solve!');
        wait(5000); // la séquence (1 axolotl rose, hasard à 0) se joue
    });

    it('la séquence montrée joue la note de l’axolotl, au volume des effets', () => {
        expect(srcs()).toEqual([note('c4')]); // rose = do (c4)
        expect(created[0].volume).toBe(0.5);
    });

    it('bon axolotl, séquence terminée : sa note puis le son « match »', () => {
        created = [];
        fireEvent.click(axolotl('Pink'));
        expect(srcs()).toEqual([note('c4'), MATCH]);
    });

    it('mauvais axolotl : sa note puis le son « mismatch »', () => {
        created = [];
        fireEvent.click(axolotl('Cyan'));
        expect(srcs()).toEqual([note('d4'), MISMATCH]); // cyan = ré (d4)
    });

    it('note introuvable : repli sur le son de clic du soundManager', async () => {
        created = [];
        refuse = (src) => src.includes('/axolotl/');
        vi.clearAllMocks();
        fireEvent.click(axolotl('Pink'));
        await flush();
        expect(sounds.playClick).toHaveBeenCalledTimes(1);
    });

    it('le volume est relu à chaque note', () => {
        created = [];
        sounds.getSfxVolume.mockReturnValue(0.2);
        fireEvent.click(axolotl('Pink'));
        expect(created.map((a) => a.volume)).toEqual([0.2, 0.2]);
    });
});

describe('Maths et Écriture : son « raté » (caractérisation)', () => {
    it('Maths, réponse fausse complète : son « mismatch »', () => {
        startGame(320, 'Calculate!');
        const answer = generateMathProblem(1, () => 0).answer;
        const wrong = answer.slice(0, -1) + ((Number(answer.at(-1)) + 1) % 10);
        fireEvent.change(document.body.querySelector('input[inputmode="numeric"]'), { target: { value: wrong } });
        expect(srcs()).toEqual([MISMATCH]);
        expect(created[0].volume).toBe(0.5);
    });

    it('Écriture, mot faux complet : son « mismatch »', () => {
        startGame(640, 'Craft!');
        const answer = getWordForDifficulty(1, () => 0)
            .displayName.toUpperCase()
            .replace(/\s/g, '');
        const wrong = 'Z'.repeat(answer.length);
        fireEvent.change(document.body.querySelector('input[type="text"]:not([inputmode])'), {
            target: { value: wrong },
        });
        expect(srcs()).toEqual([MISMATCH]);
    });

    it('fichier introuvable : erreur ignorée', async () => {
        refuse = () => true;
        startGame(640, 'Craft!');
        const answer = getWordForDifficulty(1, () => 0)
            .displayName.toUpperCase()
            .replace(/\s/g, '');
        fireEvent.change(document.body.querySelector('input[type="text"]:not([inputmode])'), {
            target: { value: 'Z'.repeat(answer.length) },
        });
        await flush();
        expect(created).toHaveLength(1);
    });
});

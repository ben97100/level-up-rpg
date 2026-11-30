/**
 * Caractérisation du mini-jeu Simon (Patterns) dans SkillCard.jsx (D-06 étape 2) :
 * axolotls selon la difficulté, séquence montrée (tempo), tour du joueur, manche réussie (dégâts),
 * erreur (Game Over, Retry), difficulté 7 (séquence entièrement nouvelle), sortie du combat.
 * On affiche SkillCard seule (carte en combat dans un portail : document.body).
 * Sons : soundManager remplacé par des espions, lecteur de sons injecté (faux). Hasard contrôlé.
 * Ces tests ne doivent pas être modifiés pendant le refactoring.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import SkillCard from '../../../../components/skills/SkillCard';
import { SKILL_DATA, THEME_CONFIG, BASE_ASSETS } from '../../../../constants/gameData';

vi.mock('../../../../services/soundManager', () => ({ playClick: vi.fn(), getSfxVolume: vi.fn(() => 0.5) }));

const patterns = SKILL_DATA.find((s) => s.id === 'patterns');
const COLORS = Object.keys(BASE_ASSETS.axolotls); // Pink, Cyan, Gold, Brown, Blue, Red, Green, Black
let audioPlayer;
let onMathSubmit;

const props = (overrides = {}) => ({
    config: patterns,
    data: { level: 1, xp: 0, difficulty: 1, mobHealth: 60, mobMaxHealth: 60, earnedBadges: [] },
    themeData: THEME_CONFIG.minecraft,
    isCenter: true,
    isBattling: true,
    mobName: 'Zombie',
    mobAura: null,
    challenge: { type: 'patterns', question: 'Simon Says!', answer: 'WIN' },
    isListening: false,
    spokenText: '',
    damageNumbers: [],
    onStartBattle: vi.fn(),
    onEndBattle: vi.fn(),
    onMathSubmit,
    onMicClick: vi.fn(),
    difficulty: 1,
    setDifficulty: vi.fn(),
    unlockedDifficulty: 7,
    selectedBorder: 'solid',
    borderColor: '#FFD700',
    bossHealing: false,
    audioPlayer,
    ...overrides,
});

let view;
const renderCard = (overrides) => (view = render(<SkillCard {...props(overrides)} />));
const rerender = (overrides) => view.rerender(<SkillCard {...props(overrides)} />);
const wait = (ms) => act(() => vi.advanceTimersByTime(ms));

const axolotl = (color) => document.body.querySelector(`img[alt="${color}"]`)?.closest('div[style]');
const axolotls = () => COLORS.filter((c) => axolotl(c));
const lit = () => COLORS.find((c) => axolotl(c)?.className.includes('ring-yellow-400')) ?? null;
const notes = () => audioPlayer.play.mock.calls.map(([src]) => src).filter((src) => src.includes('/axolotl/'));
const sfx = () => audioPlayer.play.mock.calls.map(([src]) => src).filter((src) => !src.includes('/axolotl/'));
const status = () => document.body.querySelector('.text-white.text-lg.font-bold').textContent;
const click = (color) => fireEvent.click(axolotl(color));

// Laisse la séquence se jouer en entier (500 ms de départ + n × (allumé + éteint)).
const watch = (length, on = 800, off = 280) => wait(500 + length * (on + off));

beforeEach(() => {
    audioPlayer = { play: vi.fn() };
    onMathSubmit = vi.fn();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    vi.clearAllMocks();
    vi.spyOn(Math, 'random').mockReturnValue(0);
});

afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
});

describe('Simon : axolotls (caractérisation)', () => {
    it.each([
        [1, 2],
        [2, 3],
        [3, 4],
        [4, 5],
        [5, 6],
        [6, 7],
        [7, 8],
    ])('difficulté %i : %i axolotls, dans l’ordre des couleurs', (difficulty, count) => {
        renderCard({ difficulty });
        expect(axolotls()).toEqual(COLORS.slice(0, count));
    });

    it('positions en cercle (snapshot, difficulté 3)', () => {
        renderCard({ difficulty: 3 });
        expect(axolotls().map((c) => [c, axolotl(c).style.left, axolotl(c).style.top])).toMatchSnapshot();
    });

    it('pas en combat : pas de partie (aucune note)', () => {
        renderCard({ isBattling: false });
        wait(5000);
        expect(notes()).toEqual([]);
    });
});

describe('Simon : séquence montrée (caractérisation)', () => {
    it('départ : manche 0, « Watch! » ; 500 ms plus tard l’axolotl tiré au sort s’allume avec sa note', () => {
        renderCard();
        expect(status()).toContain('Round: 0');
        expect(status()).toContain('Watch!');
        wait(499);
        expect(lit()).toBeNull();
        wait(1);
        expect(lit()).toBe('Pink');
        expect(notes()).toEqual(['assets/sounds/axolotl/c4.mp3']);
    });

    it('difficulté 1, manche 1 : allumé 800 ms, éteint 280 ms, puis « Your turn! »', () => {
        renderCard();
        wait(500 + 799);
        expect(lit()).toBe('Pink');
        wait(1);
        expect(lit()).toBeNull();
        expect(status()).toContain('Watch!');
        wait(280);
        expect(status()).toContain('Your turn!');
    });

    it('difficulté 7 : allumé 200 ms, éteint 100 ms', () => {
        renderCard({ difficulty: 7 });
        wait(500 + 199);
        expect(lit()).toBe('Pink');
        wait(1);
        expect(lit()).toBeNull();
        wait(100);
        expect(status()).toContain('Your turn!');
    });

    it('le hasard choisit l’axolotl (0,99 sur 2 → le 2e)', () => {
        Math.random.mockReturnValue(0.99);
        renderCard();
        wait(500);
        expect(lit()).toBe('Cyan');
    });

    it('clics pendant la séquence : ignorés', () => {
        renderCard();
        wait(500);
        click('Pink');
        expect(notes()).toHaveLength(1); // seulement la note de la séquence
        expect(axolotl('Pink').className).toContain('pointer-events-none');
    });
});

describe('Simon : manches (caractérisation)', () => {
    it('séquence réussie : note, son « match », manche 1, « WIN » 300 ms après (D-64 : sans dégâts)', () => {
        renderCard();
        watch(1);
        click('Pink');
        expect(notes()).toHaveLength(2);
        expect(sfx()).toEqual([BASE_ASSETS.audio.match]);
        expect(status()).toContain('Round: 1');
        expect(onMathSubmit).not.toHaveBeenCalled();
        wait(300);
        expect(onMathSubmit).toHaveBeenCalledWith('WIN'); // D-64 : avant, ('WIN', 2), dégâts jetés par le combat
    });

    it('manche suivante : la séquence s’allonge d’un axolotl tiré au sort, rejouée 800 ms + 500 ms après', () => {
        renderCard();
        watch(1);
        Math.random.mockReturnValue(0.99); // prochain axolotl : Cyan
        click('Pink');
        wait(800 + 500);
        expect(lit()).toBe('Pink');
        wait(800 + 280);
        expect(lit()).toBe('Cyan');
    });

    it('QUIRK : la 2e séquence garde le tempo de la manche 1 (800 ms), pas celui de la manche 2', () => {
        renderCard();
        watch(1);
        click('Pink');
        wait(800 + 500 + 799);
        expect(lit()).toBe('Pink');
        wait(1);
        expect(lit()).toBeNull();
    });

    it('séquence de 2 : le 1er bon clic ne termine pas la manche ; manche 2 : « WIN »', () => {
        renderCard();
        watch(1);
        click('Pink');
        wait(300);
        wait(800);
        watch(2);
        click('Pink');
        expect(sfx()).toEqual([BASE_ASSETS.audio.match]); // pas encore de 2e « match »
        click('Pink');
        expect(status()).toContain('Round: 2');
        wait(300);
        expect(onMathSubmit).toHaveBeenLastCalledWith('WIN'); // D-64 : avant, ('WIN', 3)
    });

    it('difficulté 7 : séquence entièrement nouvelle et plus longue à chaque manche', () => {
        renderCard({ difficulty: 7 });
        watch(1, 200, 100); // Pink
        Math.random.mockReturnValueOnce(0.2).mockReturnValueOnce(0.4); // Cyan (1/8), Brown (3/8)
        click('Pink');
        wait(800 + 500);
        expect(lit()).toBe('Cyan');
        wait(300);
        expect(lit()).toBe('Brown');
    });
});

describe('Simon : erreur et fin (caractérisation)', () => {
    it('mauvais axolotl : sa note, son « mismatch », partie finie (les clics suivants sont ignorés), « WRONG » (D-62)', () => {
        renderCard();
        watch(1);
        click('Cyan');
        expect(notes()).toEqual(['assets/sounds/axolotl/c4.mp3', 'assets/sounds/axolotl/d4.mp3']);
        expect(sfx()).toEqual([BASE_ASSETS.audio.mismatch]);
        expect(status()).not.toContain('Your turn!');
        click('Pink');
        expect(notes()).toHaveLength(2);
        expect(onMathSubmit.mock.calls).toEqual([['WRONG']]); // D-62 : avant, aucun appel (erreur gratuite)
    });

    it('erreur après une manche : « Game Over! Rounds: 1 » ; « Retry » relance une partie à 0', () => {
        renderCard();
        watch(1);
        click('Pink');
        wait(300 + 800);
        watch(2);
        click('Cyan');
        expect(screen.getByText('Game Over! Rounds: 1')).toBeTruthy();
        fireEvent.click(screen.getByText('Retry'));
        expect(status()).toContain('Round: 0');
        expect(status()).toContain('Watch!');
        expect(screen.queryByText(/Game Over/)).toBeNull();
    });

    it('sortie du combat : tout remis à zéro ; retour : nouvelle partie', () => {
        renderCard();
        watch(1);
        click('Pink');
        rerender({ isBattling: false });
        rerender({ isBattling: true });
        expect(status()).toContain('Round: 0');
        expect(status()).toContain('Watch!');
    });
});

describe('Simon : une erreur coûte un cœur, « Game Over » dès la manche 0 (D-62, D-63)', () => {
    it('D-62 : une erreur prévient le combat une seule fois (« WRONG » = un cœur perdu)', () => {
        renderCard();
        watch(1);
        click('Cyan');
        expect(onMathSubmit).toHaveBeenCalledTimes(1);
        expect(onMathSubmit).toHaveBeenCalledWith('WRONG');
    });

    it('D-62 : « Retry » est gratuit (pas de « WRONG » de plus)', () => {
        renderCard();
        watch(1);
        click('Pink');
        wait(300 + 800);
        watch(2);
        click('Cyan');
        fireEvent.click(screen.getByText('Retry'));
        wait(5000);
        expect(onMathSubmit.mock.calls).toEqual([['WIN'], ['WRONG']]);
    });

    it('D-63 : erreur dès la manche 0 : « Game Over! Rounds: 0 » et « Retry » relance la partie', () => {
        renderCard();
        watch(1);
        click('Cyan');
        expect(screen.getByText('Game Over! Rounds: 0')).toBeTruthy();
        fireEvent.click(screen.getByText('Retry'));
        expect(status()).toContain('Watch!');
        expect(screen.queryByText(/Game Over/)).toBeNull();
    });
});

describe('Simon : tempo de la séquence (D-71)', () => {
    // Difficulté 1 : manche 1 = 800 ms allumé ; manche 2 = 733,33 ms (getTempoDelays(1, 1)), éteint 257 ms.
    it.fails('D-71 : la 2e séquence prend le tempo de la manche 2 (733 ms), plus celui de la manche 1', () => {
        renderCard();
        watch(1);
        click('Pink');
        wait(800 + 500 + 732);
        expect(lit()).toBe('Pink');
        wait(2); // 733,33 ms : la minuterie se déclenche entre 732 et 734 ms
        expect(lit()).toBeNull();
    });
});

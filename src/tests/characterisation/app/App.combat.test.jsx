/**
 * Caractérisation du combat (D-05 étape 2) : handleSuccessHit dans App.jsx.
 * handleSuccessHit est interne à App : on joue comme un joueur. On prépare une sauvegarde,
 * on centre la carte Maths, on lance le combat, puis on tape une bonne ou une mauvaise réponse.
 * On lit ensuite la sauvegarde réécrite et les sons joués.
 * Hasard fixé à 0 ; sons simulés (jsdom ne joue pas d'audio) ; minuteries simulées.
 * Ces tests ne doivent pas être modifiés pendant le refactoring.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import App from '../../../app/App';
import * as sounds from '../../../services/soundManager';
import { calculateXPToLevel, generateMathProblem, getWordForDifficulty } from '../../../domain/gameUtils';
import { HOSTILE_MOBS, FRIENDLY_MOBS, MINIBOSS_MOBS, BOSS_MOBS, BASE_ASSETS } from '../../../constants/gameData';

vi.mock('../../../services/soundManager', async (importOriginal) => {
    const original = await importOriginal();
    const mocked = {};
    for (const [name, value] of Object.entries(original)) {
        mocked[name] = typeof value === 'function' ? vi.fn() : value;
    }
    mocked.getBGMManager = vi.fn(() => ({ isPlaying: false, play: vi.fn(), setVolume: vi.fn() }));
    mocked.getSfxVolume = vi.fn(() => 0.5); // SkillCard crée ses propres sons avec ce volume (D-14)
    return mocked;
});

const first = (obj) => Object.keys(obj)[0];
const save = () => JSON.parse(localStorage.getItem('heroSkills_v23_p1'));
const math = () => save().skills.math;
const wait = (ms) => act(() => vi.advanceTimersByTime(ms));

const seedMath = (mathSkill, stats = {}) =>
    localStorage.setItem(
        'heroSkills_v23_p1',
        JSON.stringify({ skills: { math: mathSkill }, theme: 'minecraft', stats }),
    );

// Bonne réponse attendue : avec le hasard à 0, la question est entièrement prévisible.
const answerFor = (difficulty) => generateMathProblem(difficulty, () => 0).answer;
const wrongFor = (answer) => answer.slice(0, -1) + ((Number(answer.at(-1)) + 1) % 10);

// Joue comme un joueur : centrer la carte Maths, lancer le combat.
const startMathBattle = () => {
    const { container } = render(<App />);
    fireEvent.click(container.querySelector('[style*="translateX(320px)"]')); // carte à droite = Maths
    fireEvent.click(screen.getByText('Calculate!'));
    // En combat, la carte est affichée dans un portail React (directement dans document.body).
    return () => document.body.querySelector('input[inputmode="numeric"]');
};
const type = (getInput, value) => fireEvent.change(getInput(), { target: { value } });

beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    vi.spyOn(Math, 'random').mockReturnValue(0);
    vi.clearAllMocks();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    // jsdom ne joue pas d'audio : play() renvoie une promesse, comme dans un navigateur.
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.resolve());
});

afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
});

describe('bonne réponse (caractérisation)', () => {
    it('coup simple : le mob perd des PV, le joueur gagne une partie de l’XP', () => {
        seedMath({ level: 1, xp: 0, difficulty: 1, mobHealth: 60, mobMaxHealth: 60 });
        const input = startMathBattle();
        type(input, answerFor(1));

        expect(math()).toMatchObject({ level: 1, mobHealth: 48, mobMaxHealth: 60, xp: 20 });
        expect(sounds.playMobHurt).toHaveBeenCalledTimes(1);
        expect(sounds.playSuccessfulHit).toHaveBeenCalledTimes(1);
        expect(sounds.playMobDeath).not.toHaveBeenCalled();
    });

    it('coup fatal : passage de niveau, nouveau mob à pleine santé, mob vaincu compté', () => {
        seedMath({ level: 1, xp: calculateXPToLevel(1, 1), difficulty: 1, mobHealth: 1, mobMaxHealth: 60 });
        const input = startMathBattle();
        type(input, answerFor(1));
        wait(200);

        expect(math()).toMatchSnapshot();
        expect(math()).toMatchObject({ level: 2, mobHealth: 60, mobMaxHealth: 60 });
        expect(save().stats).toMatchObject({ totalMobsDefeated: 1, battlesThisSession: 1 });
        expect(sounds.playMobDeath).toHaveBeenCalledTimes(1);
        expect(sounds.playLevelUp).toHaveBeenCalledTimes(1);
    });

    it('le mob de la carte Maths est retiré au sort quand il est vaincu', () => {
        seedMath({ level: 1, xp: 0, difficulty: 1, mobHealth: 1, mobMaxHealth: 60, mathMob: 'Creeper' });
        const input = startMathBattle();
        type(input, answerFor(1));

        expect(math().mathMob).not.toBe('Creeper');
        expect(math().mathMob).toBe(first(HOSTILE_MOBS));
    });
});

describe('bonne réponse : boss, mini-boss et niveau perdu (caractérisation)', () => {
    it('boss vaincu (niveau 20) : difficulté +1, badge 1, coffre, boss vaincu compté', () => {
        seedMath({
            level: 20,
            xp: calculateXPToLevel(1, 20),
            difficulty: 1,
            mobHealth: 1,
            mobMaxHealth: 60,
            currentBoss: first(BOSS_MOBS),
        });
        const input = startMathBattle();
        type(input, answerFor(1));
        wait(200);

        expect(math()).toMatchSnapshot();
        expect(math()).toMatchObject({ level: 21, difficulty: 2, earnedBadges: [1] });
        expect(save().stats).toMatchObject({ totalBossesDefeated: 1, uniqueBossesDefeated: [first(BOSS_MOBS)] });
        expect(sounds.playNotification).toHaveBeenCalled();
        expect(sounds.playLevelUp).toHaveBeenCalledTimes(1);
    });

    it('mini-boss (niveau 10) : vaincu en un coup, question de difficulté +1', () => {
        seedMath({
            level: 10,
            xp: 0,
            difficulty: 1,
            mobHealth: 60,
            mobMaxHealth: 60,
            currentMiniboss: first(MINIBOSS_MOBS),
        });
        const input = startMathBattle();
        type(input, answerFor(2)); // mini-boss : difficulté de la question = 1 + 1
        wait(200);

        expect(math()).toMatchSnapshot();
        expect(save().stats).toMatchObject({
            totalMinibossesDefeated: 1,
            uniqueMinibossesDefeated: [first(MINIBOSS_MOBS)],
        });
        expect(sounds.playMobDeath).toHaveBeenCalledTimes(1);
    });

    it('niveau perdu puis récupéré : +1 niveau, lostLevel remis à false, notification', () => {
        seedMath({
            level: 5,
            xp: 0,
            difficulty: 1,
            mobHealth: 1,
            mobMaxHealth: 60,
            lostLevel: true,
            recoveryDifficulty: 1,
        });
        const input = startMathBattle();
        type(input, answerFor(1));
        wait(200);

        expect(math()).toMatchObject({ level: 6, lostLevel: false, recoveryDifficulty: null });
        expect(sounds.playNotification).toHaveBeenCalled();
    });
});

describe('autres compétences : le mob de la carte change après une victoire (caractérisation)', () => {
    const seedSkill = (id, skill) =>
        localStorage.setItem(
            'heroSkills_v23_p1',
            JSON.stringify({ skills: { [id]: skill }, theme: 'minecraft', stats: {} }),
        );

    it('Lecture (bouton « Skip / Manual Success ») : readingMob et son aura retirés au sort', () => {
        seedSkill('reading', {
            level: 1,
            xp: 0,
            difficulty: 1,
            mobHealth: 1,
            mobMaxHealth: 60,
            readingMob: 'Creeper',
            readingMobAura: 'lava',
        });
        render(<App />); // la carte Lecture est au centre au démarrage
        fireEvent.click(screen.getByText('Cast!'));
        fireEvent.click(screen.getByText('Skip / Manual Success'));

        const reading = save().skills.reading;
        expect(reading).toMatchObject({ readingMob: first(HOSTILE_MOBS), readingMobAura: 'rainbow' });
        expect(save().stats.totalMobsDefeated).toBe(1);
    });

    it('Écriture (au clavier) : writingMob et son aura retirés au sort', () => {
        seedSkill('writing', {
            level: 1,
            xp: 0,
            difficulty: 1,
            mobHealth: 1,
            mobMaxHealth: 60,
            writingMob: 'Creeper',
            writingMobAura: 'lava',
        });
        const { container } = render(<App />);
        fireEvent.click(container.querySelector('[style*="translateX(640px)"]')); // 2 cartes à droite = Écriture
        fireEvent.click(screen.getByText('Craft!'));
        const answer = getWordForDifficulty(1, () => 0)
            .displayName.toUpperCase()
            .replace(/\s/g, '');
        fireEvent.change(document.body.querySelector('input[type="text"]:not([inputmode])'), {
            target: { value: answer },
        });

        const writing = save().skills.writing;
        expect(writing).toMatchObject({ writingMob: first(HOSTILE_MOBS), writingMobAura: 'rainbow' });
    });
});

describe('Memory et Patterns : partie complète (caractérisation)', () => {
    const seedSkill = (id, skill) =>
        localStorage.setItem(
            'heroSkills_v23_p1',
            JSON.stringify({ skills: { [id]: skill }, theme: 'minecraft', stats: {} }),
        );

    it('Memory : toutes les paires trouvées -> mob vaincu, memoryMob retiré au sort, combat terminé', () => {
        seedSkill('memory', { level: 1, xp: 0, difficulty: 1, mobHealth: 60, mobMaxHealth: 60, memoryMob: 'Bee' });
        const { container } = render(<App />);
        fireEvent.click(container.querySelector('[style*="translateX(-640px)"]')); // 2 cartes à gauche = Memory
        fireEvent.click(screen.getByText('Match!'));

        // Chaque carte cache une image (2e image de la carte). On clique les paires de même image.
        // Les cartes trouvées disparaissent de la grille : on les recherche par image à chaque tour.
        // Une carte Memory a exactement 2 images : le dos et la face.
        const cards = () =>
            [...document.body.querySelectorAll('.perspective-1000')].filter(
                (el) => el.querySelectorAll('img').length === 2,
            );
        const front = (card) => card.querySelectorAll('img')[1].getAttribute('src');
        const images = [...new Set(cards().map(front))];
        for (const image of images) {
            const [a, b] = cards().filter((card) => front(card) === image);
            fireEvent.click(a);
            fireEvent.click(b);
            wait(400); // vérification de la paire après 300 ms
        }
        wait(600); // victoire 500 ms après la dernière paire

        expect(save().skills.memory.memoryMob).toBe(first(FRIENDLY_MOBS));
        expect(save().stats.totalMobsDefeated).toBe(1);
        expect(cards()).toHaveLength(0); // combat terminé : plus de cartes
        expect(screen.getByText('Match!')).toBeTruthy();
    });

    it('Patterns : séquence réussie -> coup porté, patternMob et son aura retirés au sort', () => {
        seedSkill('patterns', {
            level: 1,
            xp: 0,
            difficulty: 1,
            mobHealth: 1,
            mobMaxHealth: 60,
            currentMob: 'Zombie',
            patternMob: 'Creeper',
            patternMobAura: 'lava',
        });
        const { container } = render(<App />);
        fireEvent.click(container.querySelector('[style*="translateX(-320px)"]')); // carte à gauche = Patterns
        fireEvent.click(screen.getByText('Solve!'));
        wait(5000); // laisser la séquence s'afficher

        // Hasard à 0 : la séquence est le premier axolotl affiché.
        const axolotlImages = Object.values(BASE_ASSETS.axolotls);
        const firstAxolotl = [...document.body.querySelectorAll('img')].find((img) =>
            axolotlImages.includes(img.getAttribute('src')),
        );
        fireEvent.click(firstAxolotl);
        wait(400); // le coup est porté 300 ms après la séquence réussie

        const patterns = save().skills.patterns;
        expect(patterns.patternMob).not.toBe('Creeper');
        expect(patterns).toMatchObject({ patternMob: first(HOSTILE_MOBS), patternMobAura: 'rainbow' });
    });
});

// D-62 : une erreur à Simon passe par la même règle qu'une mauvaise réponse en Maths.
describe('Patterns : une erreur coûte un cœur (D-62)', () => {
    const startPatternsBattle = (patternsSkill) => {
        localStorage.setItem(
            'heroSkills_v23_p1',
            JSON.stringify({ skills: { patterns: patternsSkill }, theme: 'minecraft', stats: {} }),
        );
        const { container } = render(<App />);
        fireEvent.click(container.querySelector('[style*="translateX(-320px)"]')); // carte à gauche = Patterns
        fireEvent.click(screen.getByText('Solve!'));
        wait(5000); // laisser la séquence s'afficher
    };
    // Hasard à 0 : la séquence est « Pink » ; « Cyan » est donc toujours faux.
    const clickAxolotl = (color) => fireEvent.click(document.body.querySelector(`img[alt="${color}"]`));
    const patterns = () => save().skills.patterns;

    it('mob normal : un cœur en moins (son d’échec), le mob garde ses PV', () => {
        startPatternsBattle({ level: 3, xp: 5, difficulty: 1, mobHealth: 30, mobMaxHealth: 60 });
        clickAxolotl('Cyan');

        expect(sounds.playFail).toHaveBeenCalledTimes(1);
        expect(patterns()).toMatchObject({ level: 3, xp: 5, mobHealth: 30 });
    });

    it('boss (niveau 20) : le boss se soigne entièrement', () => {
        startPatternsBattle({ level: 20, xp: 0, difficulty: 1, mobHealth: 5, mobMaxHealth: 60 });
        clickAxolotl('Cyan');

        expect(patterns().mobHealth).toBe(60);
        expect(sounds.playFail).toHaveBeenCalledTimes(1);
    });
});

// D-69 : contre un mini-boss, Simon reçoit la difficulté du combat (+1), comme Maths.
describe('Patterns : difficulté du combat contre un mini-boss (D-69)', () => {
    it('mini-boss (niveau 10), difficulté 1 : 3 axolotls (difficulté 2) au lieu de 2', () => {
        localStorage.setItem(
            'heroSkills_v23_p1',
            JSON.stringify({
                skills: { patterns: { level: 10, xp: 0, difficulty: 1, mobHealth: 60, mobMaxHealth: 60 } },
                theme: 'minecraft',
                stats: {},
            }),
        );
        const { container } = render(<App />);
        fireEvent.click(container.querySelector('[style*="translateX(-320px)"]')); // carte à gauche = Patterns
        fireEvent.click(screen.getByText('Solve!'));
        const axolotlImages = Object.values(BASE_ASSETS.axolotls);
        const shown = [...document.body.querySelectorAll('img')].filter((img) =>
            axolotlImages.includes(img.getAttribute('src')),
        );
        expect(shown).toHaveLength(3);
    });
});

// D-75 et D-78 : Memory sans erreur (succès « Perfectionist ») ; une victoire au Memory n'ajoute aucun monstre hostile.
describe('Memory : partie parfaite et Monster Manual (D-75, D-78)', () => {
    const seedSkill = (id, skill) =>
        localStorage.setItem(
            'heroSkills_v23_p1',
            JSON.stringify({ skills: { [id]: skill }, theme: 'minecraft', stats: {} }),
        );

    it('D-75 et D-78 : Memory sans erreur -> partie parfaite comptée ; aucun monstre hostile ajouté au Monster Manual', () => {
        seedSkill('memory', { level: 1, xp: 0, difficulty: 1, mobHealth: 60, mobMaxHealth: 60, memoryMob: 'Bee' });
        const { container } = render(<App />);
        fireEvent.click(container.querySelector('[style*="translateX(-640px)"]')); // 2 cartes à gauche = Memory
        fireEvent.click(screen.getByText('Match!'));
        const cards = () =>
            [...document.body.querySelectorAll('.perspective-1000')].filter(
                (el) => el.querySelectorAll('img').length === 2,
            );
        const front = (card) => card.querySelectorAll('img')[1].getAttribute('src');
        for (const image of [...new Set(cards().map(front))]) {
            const [a, b] = cards().filter((card) => front(card) === image);
            fireEvent.click(a);
            fireEvent.click(b);
            wait(400);
        }
        wait(600);
        expect(save().stats.perfectMemoryGames).toBe(1);
        expect(save().stats.uniqueMobsDefeated).toEqual([]);
    });
});

// D-78 : le Monster Manual compte le monstre affiché sur la carte (mathMob), pas currentMob.
describe('Monster Manual : monstre vaincu (D-78)', () => {
    it('Maths : le monstre affiché (mathMob) est compté, pas currentMob', () => {
        seedMath({
            level: 1,
            xp: 0,
            difficulty: 1,
            mobHealth: 1,
            mobMaxHealth: 60,
            currentMob: 'Zombie',
            mathMob: 'Blaze',
        });
        const input = startMathBattle();
        type(input, answerFor(1));
        expect(save().stats.uniqueMobsDefeated).toEqual(['Blaze']);
    });
});

describe('mauvaise réponse (caractérisation)', () => {
    it('mob normal : un cœur en moins, son d’échec, la compétence ne change pas', () => {
        seedMath({ level: 3, xp: 5, difficulty: 1, mobHealth: 30, mobMaxHealth: 60 });
        const input = startMathBattle();
        type(input, wrongFor(answerFor(1)));

        expect(sounds.playFail).toHaveBeenCalledTimes(1);
        expect(math()).toMatchObject({ level: 3, xp: 5, mobHealth: 30 });
    });

    it('boss (niveau 20) : le boss se soigne entièrement', () => {
        seedMath({ level: 20, xp: 0, difficulty: 1, mobHealth: 5, mobMaxHealth: 60 });
        const input = startMathBattle();
        type(input, wrongFor(answerFor(1)));

        expect(math().mobHealth).toBe(60);
        expect(sounds.playFail).toHaveBeenCalledTimes(1);
    });

    it('10 mauvaises réponses : mort, un niveau perdu, mort comptée, combat terminé', () => {
        seedMath({ level: 5, xp: 0, difficulty: 3, mobHealth: 60, mobMaxHealth: 60 });
        const input = startMathBattle();
        const wrong = wrongFor(answerFor(3));
        for (let i = 0; i < 10; i++) {
            type(input, wrong);
            wait(600); // le champ est bloqué 500 ms après une erreur
        }
        wait(2000);

        expect(math()).toMatchObject({ level: 4, lostLevel: true, recoveryDifficulty: 2 });
        expect(save().stats.totalDeaths).toBe(1);
        expect(sounds.playDeath).toHaveBeenCalledTimes(1);
        expect(sounds.playFail).toHaveBeenCalledTimes(9);
        expect(input()).toBeNull(); // plus de champ de réponse : le combat est fini
    });

    it('mort au niveau 1 : le niveau reste 1 et lostLevel reste false', () => {
        seedMath({ level: 1, xp: 0, difficulty: 1, mobHealth: 60, mobMaxHealth: 60 });
        const input = startMathBattle();
        const wrong = wrongFor(answerFor(1));
        for (let i = 0; i < 10; i++) {
            type(input, wrong);
            wait(600);
        }

        expect(math()).toMatchObject({ level: 1, lostLevel: false, recoveryDifficulty: 1 });
    });
});

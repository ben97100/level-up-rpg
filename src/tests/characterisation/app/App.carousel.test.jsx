/**
 * Caractérisation du carrousel de cartes (D-05 étape 4), dans App.jsx : glisser à la souris
 * ou au doigt, clic sur une carte de côté, flèches gauche/droite, blocage pendant un combat.
 * On joue comme un joueur sur le vrai jeu ; les sons sont simulés pour vérifier lesquels sont joués.
 * Ces tests ne doivent pas être modifiés pendant le refactoring.
 * D-29 (correctif, avec accord) : le test des flèches en combat attend désormais qu'elles soient bloquées.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import App from '../../../app/App';
import * as sounds from '../../../services/soundManager';
import { SKILL_DATA, THEME_CONFIG } from '../../../constants/gameData';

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

// Nom affiché de la compétence n° i (le carrousel boucle sur les 6 compétences).
const nameAt = (i) => {
    const n = SKILL_DATA.length;
    return THEME_CONFIG.minecraft.skills[SKILL_DATA[((i % n) + n) % n].id].name;
};

let container;
const zone = () => container.querySelector('.perspective-1000'); // zone où l'on glisse
const cardAt = (offset) => container.querySelector(`[style*="translateX(${offset * 320}px) translateY"]`);
const centerName = () => cardAt(0).textContent;
const chevron = (d) => container.querySelector(`path[d="${d}"]`).closest('button');
const leftChevron = () => chevron('M 50 25 Q 15 225 50 425');
const rightChevron = () => chevron('M 10 25 Q 45 225 10 425');

const mouseDrag = (from, ...moves) => {
    fireEvent.mouseDown(zone(), { clientX: from });
    for (const x of moves) fireEvent.mouseMove(zone(), { clientX: x });
};
const soundsPlayed = () => ({
    left: sounds.playActionCardLeft.mock.calls.length,
    right: sounds.playActionCardRight.mock.calls.length,
});

beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    // jsdom ne joue pas d'audio : play() renvoie une promesse, comme dans un navigateur.
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.resolve());
    ({ container } = render(<App />));
});

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

describe('carrousel : départ et flèches (caractérisation)', () => {
    it('au démarrage, la carte du centre est la 1re compétence, entourée des voisines', () => {
        expect(centerName()).toContain(nameAt(0));
        expect(cardAt(1).textContent).toContain(nameAt(1));
        expect(cardAt(-1).textContent).toContain(nameAt(-1));
    });

    it('7 positions affichées : 5 visibles et 2 cachées (±3) pour l’animation', () => {
        for (let offset = -3; offset <= 3; offset++) expect(cardAt(offset)).not.toBeNull();
        expect(cardAt(4)).toBeNull();
        expect(cardAt(3).style.opacity).toBe('0');
    });

    it('flèche droite : carte suivante, son « droite »', () => {
        fireEvent.click(rightChevron());
        expect(centerName()).toContain(nameAt(1));
        expect(soundsPlayed()).toEqual({ left: 0, right: 1 });
    });

    it('flèche gauche depuis la 1re carte : boucle sur la dernière, son « gauche »', () => {
        fireEvent.click(leftChevron());
        expect(centerName()).toContain(nameAt(-1));
        expect(soundsPlayed()).toEqual({ left: 1, right: 0 });
    });

    it('un tour complet ramène à la 1re carte', () => {
        for (let i = 0; i < SKILL_DATA.length; i++) fireEvent.click(rightChevron());
        expect(centerName()).toContain(nameAt(0));
    });
});

describe('carrousel : glisser à la souris (caractérisation)', () => {
    it('vers la gauche de 100 px : carte suivante, son « droite »', () => {
        mouseDrag(300, 200);
        expect(centerName()).toContain(nameAt(1));
        expect(soundsPlayed()).toEqual({ left: 0, right: 1 });
    });

    it('vers la droite de 100 px : carte précédente, son « gauche »', () => {
        mouseDrag(300, 400);
        expect(centerName()).toContain(nameAt(-1));
        expect(soundsPlayed()).toEqual({ left: 1, right: 0 });
    });

    it('moins de 100 px : rien ne bouge', () => {
        mouseDrag(300, 201, 399);
        expect(centerName()).toContain(nameAt(0));
        expect(soundsPlayed()).toEqual({ left: 0, right: 0 });
    });

    it('un seul changement par geste, même en continuant à glisser', () => {
        mouseDrag(500, 400, 300, 100);
        expect(centerName()).toContain(nameAt(1));
        expect(soundsPlayed().right).toBe(1);
    });

    it('bouger sans avoir cliqué : rien', () => {
        fireEvent.mouseMove(zone(), { clientX: 0 });
        fireEvent.mouseMove(zone(), { clientX: 500 });
        expect(centerName()).toContain(nameAt(0));
    });

    it.each([
        ['relâcher le bouton', 'mouseUp'],
        ['sortir de la zone', 'mouseLeave'],
    ])('%s arrête le geste', (_label, event) => {
        mouseDrag(300, 250);
        fireEvent[event](zone());
        fireEvent.mouseMove(zone(), { clientX: 0 });
        expect(centerName()).toContain(nameAt(0));
    });

    it('curseur : main ouverte, puis main fermée pendant le geste', () => {
        expect(zone().style.cursor).toBe('grab');
        fireEvent.mouseDown(zone(), { clientX: 300 });
        expect(zone().style.cursor).toBe('grabbing');
        fireEvent.mouseUp(zone());
        expect(zone().style.cursor).toBe('grab');
    });
});

describe('carrousel : glisser au doigt (caractérisation)', () => {
    const touch = (event, x) => fireEvent[event](zone(), { touches: [{ clientX: x }] });

    it('même règle qu’à la souris : 100 px ou plus', () => {
        touch('touchStart', 300);
        touch('touchMove', 250);
        expect(centerName()).toContain(nameAt(0));
        touch('touchMove', 200);
        expect(centerName()).toContain(nameAt(1));
        expect(soundsPlayed().right).toBe(1);
    });

    it('vers la droite : carte précédente ; lever le doigt arrête le geste', () => {
        touch('touchStart', 300);
        touch('touchMove', 450);
        expect(centerName()).toContain(nameAt(-1));
        fireEvent.touchEnd(zone());
        touch('touchMove', 900);
        expect(soundsPlayed()).toEqual({ left: 1, right: 0 });
    });
});

describe('carrousel : clic sur une carte (caractérisation)', () => {
    it.each([
        [1, nameAt(1), { left: 0, right: 1 }],
        [2, nameAt(2), { left: 0, right: 1 }],
        [3, nameAt(3), { left: 0, right: 1 }], // carte cachée (±3) : cliquable aussi
        [-1, nameAt(-1), { left: 1, right: 0 }],
        [-2, nameAt(-2), { left: 1, right: 0 }],
    ])('carte à la position %i : elle passe au centre', (offset, name, played) => {
        fireEvent.click(cardAt(offset));
        expect(centerName()).toContain(name);
        expect(soundsPlayed()).toEqual(played);
    });

    it('carte du centre : rien', () => {
        fireEvent.click(cardAt(0));
        expect(centerName()).toContain(nameAt(0));
        expect(soundsPlayed()).toEqual({ left: 0, right: 0 });
    });

    it('curseur « main » sur les cartes de côté, normal sur la carte du centre', () => {
        expect(cardAt(1).style.cursor).toBe('pointer');
        expect(cardAt(0).style.cursor).toBe('default');
    });
});

describe('carrousel pendant un combat (caractérisation)', () => {
    // Carte Maths (position 1) au centre, puis combat lancé.
    beforeEach(() => {
        fireEvent.click(cardAt(1));
        fireEvent.click(screen.getByText('Calculate!'));
        vi.clearAllMocks();
    });

    it('glisser et cliquer une carte sont bloqués, curseur normal', () => {
        expect(zone().style.cursor).toBe('default');
        expect(cardAt(1).style.cursor).toBe('default');
        mouseDrag(300, 0);
        expect(zone().style.cursor).toBe('default');
        fireEvent.touchStart(zone(), { touches: [{ clientX: 300 }] });
        fireEvent.touchMove(zone(), { touches: [{ clientX: 0 }] });
        fireEvent.click(cardAt(1));
        expect(soundsPlayed()).toEqual({ left: 0, right: 0 });
    });

    // D-29 (caractérisation, avant correctif) : le blocage se lève à la fin du combat. Ne doit pas être modifié.
    it('après avoir quitté le combat (fond assombri), les flèches font de nouveau tourner le carrousel', () => {
        fireEvent.click(container.querySelector('.fixed.inset-0.bg-black\\/50'));
        expect(zone().style.cursor).toBe('grab'); // plus de combat : on peut de nouveau glisser
        fireEvent.click(rightChevron());
        expect(soundsPlayed()).toEqual({ left: 0, right: 1 });
        expect(centerName()).toContain(nameAt(2));
        fireEvent.click(leftChevron());
        expect(soundsPlayed()).toEqual({ left: 1, right: 1 });
        expect(centerName()).toContain(nameAt(1));
    });

    // D-29 (corrigé, test modifié avec accord) : avant, les flèches faisaient encore tourner le carrousel
    // en combat (la carte Maths passait à gauche). Elles sont maintenant bloquées, comme glisser et cliquer.
    it('les flèches sont bloquées aussi : la carte en combat reste au centre, aucun son (D-29)', () => {
        // Maths reste au centre : ses voisines n'ont pas bougé (la carte en combat s'affiche autrement)
        const neighboursUnchanged = () => {
            expect(cardAt(-1).textContent).toContain(nameAt(0));
            expect(cardAt(1).textContent).toContain(nameAt(2));
        };
        fireEvent.click(rightChevron());
        neighboursUnchanged();
        fireEvent.click(leftChevron());
        neighboursUnchanged();
        expect(soundsPlayed()).toEqual({ left: 0, right: 0 });
    });
});

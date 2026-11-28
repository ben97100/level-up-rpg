/**
 * Caractérisation de loadSkills (D-05 étape 1), dans App.jsx : création des compétences
 * et réparation des anciennes sauvegardes. loadSkills est interne à App : on prépare une
 * sauvegarde, on affiche le jeu, puis on lit ce qu'il réécrit dans localStorage.
 * Le hasard est fixé à 0 : chaque tirage donne le premier élément de sa liste.
 * Ces tests ne doivent pas être modifiés pendant le refactoring.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import App from '../../../app/App';
import { SKILL_DATA, HOSTILE_MOBS, FRIENDLY_MOBS, MINIBOSS_MOBS, BOSS_MOBS } from '../../../constants/gameData';
import { calculateMobHealth } from '../../../domain/gameUtils';

const first = (obj) => Object.keys(obj)[0];
const savedSkills = (profile = 1) => JSON.parse(localStorage.getItem(`heroSkills_v23_p${profile}`)).skills;
const seed = (skills, { wrap = true, profile = 1 } = {}) => {
    if (profile !== 1) localStorage.setItem('currentProfile_v1', String(profile));
    const data = wrap ? { skills, theme: 'minecraft', stats: {} } : skills;
    localStorage.setItem(`heroSkills_v23_p${profile}`, JSON.stringify(data));
};

beforeEach(() => {
    localStorage.clear();
    vi.spyOn(Math, 'random').mockReturnValue(0);
});

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

describe('loadSkills : nouveau profil (caractérisation)', () => {
    it('crée les 6 compétences avec la structure complète (snapshot)', () => {
        render(<App />);
        const skills = savedSkills();
        expect(Object.keys(skills)).toEqual(SKILL_DATA.map((s) => s.id));
        expect(skills).toMatchSnapshot();
    });

    it('ordre des tirages : avec un hasard qui varie, les mobs tirés sont figés (snapshot)', () => {
        // Chaque tirage donne une valeur différente : changer l'ordre des tirages change le résultat.
        let i = 0;
        Math.random.mockImplementation(() => (i++ * 0.137) % 1);
        seed({ reading: { readingMob: null, currentBoss: null }, math: { level: 4 } });
        render(<App />);
        expect(savedSkills()).toMatchSnapshot();
    });

    it('chaque compétence démarre au niveau 1, difficulté 1, PV du mob de difficulté 1', () => {
        render(<App />);
        for (const skill of Object.values(savedSkills())) {
            expect(skill).toMatchObject({
                level: 1,
                xp: 0,
                difficulty: 1,
                earnedBadges: [],
                mobHealth: calculateMobHealth(1),
                mobMaxHealth: calculateMobHealth(1),
                lostLevel: false,
                recoveryDifficulty: null,
            });
        }
    });

    it('le mob mémorisé dépend de la compétence (null pour les autres)', () => {
        render(<App />);
        const s = savedSkills();
        expect(s.memory.memoryMob).toBe(first(FRIENDLY_MOBS));
        expect(s.patterns.patternMob).toBe(first(HOSTILE_MOBS));
        expect(s.reading.readingMob).toBe(first(HOSTILE_MOBS));
        expect(s.reading.readingMobAura).toBe('rainbow');
        expect(s.math.memoryMob).toBeNull();
        expect(s.cleaning.readingMob).toBeNull();
    });
});

describe('loadSkills : sauvegarde existante (caractérisation)', () => {
    it('garde les valeurs sauvegardées et complète les champs absents', () => {
        seed({ math: { level: 7, xp: 42, difficulty: 3, mathMob: 'Creeper' } });
        render(<App />);
        const math = savedSkills().math;
        expect(math).toMatchObject({ level: 7, xp: 42, difficulty: 3, mathMob: 'Creeper', lostLevel: false });
        expect(math.earnedBadges).toEqual([]);
    });

    it('les compétences absentes de la sauvegarde sont créées par défaut', () => {
        seed({ math: { level: 7 } });
        render(<App />);
        expect(savedSkills().reading.level).toBe(1);
    });

    it('ancien format sans enveloppe { skills } : les compétences sont lues quand même', () => {
        seed({ math: { level: 5 } }, { wrap: false });
        render(<App />);
        expect(savedSkills().math.level).toBe(5);
    });

    it('lit la sauvegarde du profil courant (profil 2)', () => {
        seed({ writing: { level: 9 } }, { profile: 2 });
        render(<App />);
        expect(savedSkills(2).writing.level).toBe(9);
    });
});

describe('loadSkills : réparation des valeurs invalides (caractérisation)', () => {
    it('difficulté non numérique -> 1, badges non tableau -> [], lostLevel non booléen -> false', () => {
        seed({ math: { difficulty: '3', earnedBadges: null, lostLevel: 'oui' } });
        render(<App />);
        expect(savedSkills().math).toMatchObject({ difficulty: 1, earnedBadges: [], lostLevel: false });
    });

    it('PV du mob absents -> recalculés selon la difficulté sauvegardée', () => {
        seed({ math: { difficulty: 3, mobHealth: null } });
        render(<App />);
        expect(savedSkills().math).toMatchObject({
            mobHealth: calculateMobHealth(3),
            mobMaxHealth: calculateMobHealth(3),
        });
    });

    it('mobs et auras à null -> tirés de nouveau au sort', () => {
        seed({
            memory: { memoryMob: null },
            reading: { readingMob: null, readingMobAura: null, currentMiniboss: null, currentBoss: null },
        });
        render(<App />);
        const s = savedSkills();
        expect(s.memory.memoryMob).toBe(first(FRIENDLY_MOBS));
        expect(s.reading).toMatchObject({
            readingMob: first(HOSTILE_MOBS),
            readingMobAura: 'rainbow',
            currentMiniboss: first(MINIBOSS_MOBS),
            currentBoss: first(BOSS_MOBS),
        });
    });

    it('mobs et auras à null pour patterns, math et writing -> tirés de nouveau au sort', () => {
        seed({
            patterns: { patternMob: null, patternMobAura: null },
            math: { mathMob: null, mathMobAura: null },
            writing: { writingMob: null, writingMobAura: null },
        });
        render(<App />);
        const s = savedSkills();
        expect(s.patterns).toMatchObject({ patternMob: first(HOSTILE_MOBS), patternMobAura: 'rainbow' });
        expect(s.math).toMatchObject({ mathMob: first(HOSTILE_MOBS), mathMobAura: 'rainbow' });
        expect(s.writing).toMatchObject({ writingMob: first(HOSTILE_MOBS), writingMobAura: 'rainbow' });
    });

    it('QUIRK: mini-boss et boss à null ne sont PAS retirés pour cleaning et memory', () => {
        seed({ cleaning: { currentMiniboss: null, currentBoss: null } });
        render(<App />);
        expect(savedSkills().cleaning).toMatchObject({ currentMiniboss: null, currentBoss: null });
    });

    it('QUIRK: une compétence inconnue dans la sauvegarde est conservée et complétée', () => {
        seed({ dance: { level: 2 } });
        render(<App />);
        expect(savedSkills().dance).toMatchObject({ level: 2, difficulty: 1, earnedBadges: [], lostLevel: false });
    });
});

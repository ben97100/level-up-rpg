/**
 * Caractérisation de la persistance (D-07). Ces tests figent le format actuel
 * (clés, structure JSON, repli sur la clé legacy). Ils ne doivent pas être modifiés
 * pendant le refactoring : si un test casse, le format a changé.
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import App from '../App';

const readJson = (key) => JSON.parse(localStorage.getItem(key));

afterEach(() => cleanup());
beforeEach(() => localStorage.clear());

describe('format de sauvegarde (caractérisation)', () => {
    it('écrit les clés attendues au premier démarrage', () => {
        render(<App />);

        expect(localStorage.getItem('currentProfile_v1')).toBe('1');
        expect(readJson('heroProfileNames_v1')).toEqual({ 1: 'Player 1', 2: 'Player 2', 3: 'Player 3' });
        expect(readJson('heroParentStatus_v1')).toEqual({ 1: false, 2: false, 3: false });
        expect(localStorage.getItem('borderEffect_p1')).toBe('solid');
        expect(localStorage.getItem('borderColor_p1')).toBe('#FFD700');
        expect(localStorage.getItem('heroSkills_v23_p1')).not.toBeNull();
    });

    it('sauvegarde la progression sous la forme { skills, theme, stats }', () => {
        render(<App />);

        const save = readJson('heroSkills_v23_p1');
        expect(Object.keys(save).sort()).toEqual(['skills', 'stats', 'theme']);
        expect(save.theme).toBe('minecraft');
        expect(typeof save.stats).toBe('object');
    });

    it('chaque compétence porte les champs de progression', () => {
        render(<App />);

        const save = readJson('heroSkills_v23_p1');
        const ids = ['reading', 'math', 'writing', 'cleaning', 'memory', 'patterns'];
        ids.forEach((id) => {
            expect(save.skills[id]).toMatchObject({
                level: 1,
                xp: 0,
                difficulty: 1,
                earnedBadges: [],
                lostLevel: false,
                recoveryDifficulty: null,
            });
            expect(typeof save.skills[id].mobHealth).toBe('number');
            expect(typeof save.skills[id].mobMaxHealth).toBe('number');
        });
    });
});

describe('chargement (caractérisation)', () => {
    it('recharge la progression du profil 1 depuis sa clé', () => {
        const seeded = {
            skills: {
                math: { level: 7, xp: 42, difficulty: 3 },
            },
            theme: 'kpop',
            stats: { totalQuestions: 12 },
        };
        localStorage.setItem('heroSkills_v23_p1', JSON.stringify(seeded));

        render(<App />);

        const saved = readJson('heroSkills_v23_p1');
        expect(saved.theme).toBe('kpop');
        expect(saved.skills.math).toMatchObject({ level: 7, xp: 42, difficulty: 3 });
        expect(saved.stats.totalQuestions).toBe(12);
    });

    it('utilise la clé legacy heroSkills_v23 pour le profil 1 et la recopie sous la nouvelle clé', () => {
        // Comportement actuel : pas de migration explicite. Le repli lit la clé legacy,
        // puis l'effet de sauvegarde réécrit l'état sous heroSkills_v23_p1.
        localStorage.setItem(
            'heroSkills_v23',
            JSON.stringify({ skills: { math: { level: 4 } }, theme: 'minecraft', stats: {} }),
        );

        render(<App />);

        expect(readJson('heroSkills_v23_p1').skills.math.level).toBe(4);
        expect(readJson('heroSkills_v23').skills.math.level).toBe(4); // la legacy n'est pas supprimée
    });

    it("n'utilise pas la clé legacy pour les profils 2 et 3", () => {
        localStorage.setItem('currentProfile_v1', '2');
        localStorage.setItem(
            'heroSkills_v23',
            JSON.stringify({ skills: { math: { level: 4 } }, theme: 'minecraft', stats: {} }),
        );

        render(<App />);

        expect(readJson('heroSkills_v23_p2').skills.math.level).toBe(1);
    });

    it('recharge les noms de profils et le statut parental', () => {
        localStorage.setItem('heroProfileNames_v1', JSON.stringify({ 1: 'Léa', 2: 'Tom', 3: 'Max' }));
        localStorage.setItem('heroParentStatus_v1', JSON.stringify({ 1: true, 2: false, 3: false }));

        render(<App />);

        expect(readJson('heroProfileNames_v1')).toEqual({ 1: 'Léa', 2: 'Tom', 3: 'Max' });
        expect(readJson('heroParentStatus_v1')).toEqual({ 1: true, 2: false, 3: false });
    });

    it('une progression corrompue retombe sur les valeurs par défaut', () => {
        localStorage.setItem('heroSkills_v23_p1', '{pas du json');

        render(<App />);

        // loadSkills attrape l'erreur de parsing : la compétence repart au niveau 1.
        expect(readJson('heroSkills_v23_p1').skills.math.level).toBe(1);
    });

    it.fails('KNOWN BUG D-08: des noms de profils corrompus ne font pas planter le démarrage', () => {
        localStorage.setItem('heroProfileNames_v1', '{pas du json');

        // Le test échoue tant que le bug existe (JSON.parse non protégé dans l'état initial).
        expect(() => render(<App />)).not.toThrow();
    });
});

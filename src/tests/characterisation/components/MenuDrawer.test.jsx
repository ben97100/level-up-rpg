/**
 * Caractérisation du panneau des achievements (src/components/drawers/MenuDrawer.jsx), avant D-18.
 * D-18 supprime MenuDrawer_old.jsx, une ancienne copie jamais importée : ces tests prouvent que le VRAI panneau
 * ne change pas. Ce sont des tests normaux (aucun défaut à corriger), qui restent verts sans modification.
 * Profil d'exemple : Lecture niveau 200, Maths 45, Écriture 180, les autres au niveau 1.
 */
import { describe, it, expect } from 'vitest';
import { render, within } from '@testing-library/react';
import MenuDrawer from '../../../components/drawers/MenuDrawer';
import { createInitialSkills } from '../../../domain/skills';
import { getDefaultStats } from '../../../domain/achievementUtils';
import { ACHIEVEMENTS } from '../../../constants/achievements';

const TOTAL_ACHIEVEMENTS = Object.keys(ACHIEVEMENTS).length;

const exampleSkills = () => {
    const skills = createInitialSkills(() => 0);
    Object.assign(skills.reading, { level: 200 });
    Object.assign(skills.math, { level: 45, xp: 10, difficulty: 2 });
    Object.assign(skills.writing, { level: 180 });
    return skills;
};
const exampleStats = () => ({ ...getDefaultStats(), totalMobsDefeated: 150, phantomsCaught: 1 });
const show = ({ isOpen = true, skills = exampleSkills(), stats = exampleStats() } = {}) =>
    render(<MenuDrawer isOpen={isOpen} skills={skills} stats={stats} />).container;
const count = (container, text) => (container.textContent.match(new RegExp(text, 'g')) || []).length;

describe('panneau des achievements : ouvert ou fermé (caractérisation)', () => {
    it.each([
        [true, 'translate-x-0'],
        [false, 'translate-x-full'],
    ])('isOpen=%s → classe %s', (isOpen, cls) => {
        expect(show({ isOpen }).firstChild.className).toContain(cls);
    });
});

describe('panneau des achievements : totaux (caractérisation)', () => {
    it('profil d’exemple : niveau total, badges (légendaires compris), achievements débloqués', () => {
        const totals = show().querySelector('.flex.gap-6').textContent;
        expect(totals).toBe(`Total Level: 429Badges: 21Achievements: 3/${TOTAL_ACHIEVEMENTS}`);
    });

    it('nouveau profil : 7 niveaux, aucun badge, aucun achievement', () => {
        const totals = show({ skills: createInitialSkills(() => 0), stats: getDefaultStats() }).querySelector(
            '.flex.gap-6',
        ).textContent;
        expect(totals).toBe(`Total Level: 7Badges: 0Achievements: 0/${TOTAL_ACHIEVEMENTS}`);
    });
});

describe('panneau des achievements : une carte par compétence (caractérisation)', () => {
    it('nom en majuscules et niveau, dans l’ordre des compétences', () => {
        const container = show();
        const names = [...container.querySelectorAll('h3')].map((h) => h.textContent);
        expect(names).toEqual([
            'READING',
            'MATH',
            'WRITING',
            'CLEANING',
            'MEMORY',
            'PATTERNS',
            'TRIVIA',
            'Special Achievements',
        ]);
        const levels = [...container.querySelectorAll('.text-stone-400.text-xl')].map((s) => s.textContent);
        expect(levels).toEqual(['Lvl 200', 'Lvl 45', 'Lvl 180', 'Lvl 1', 'Lvl 1', 'Lvl 1', 'Lvl 1']);
    });

    it('badges : débloqués selon le niveau (Maths 45 → Wood et Stone), les autres verrouillés', () => {
        const mathCard = show().querySelectorAll('.grid-cols-2 > div')[1];
        const unlocked = [...mathCard.querySelectorAll('[title]')].filter((b) => b.querySelector('img'));
        expect(unlocked.map((b) => b.getAttribute('title'))).toEqual(['Wood - Level 20', 'Stone - Level 40']);
        expect(mathCard.querySelectorAll('[title]')).toHaveLength(8);
    });

    it('badge légendaire dès le niveau 180 ; le compteur s’affiche à partir de 2 (niveau 200)', () => {
        const cards = show().querySelectorAll('.grid-cols-2 > div');
        const legendary = (card) => card.querySelector('[title="LEGENDARY!"]');
        expect(legendary(cards[0]).textContent).toBe('2LEGENDARY! (Lvl 180+)'); // Lecture 200 : 2 légendaires
        expect(legendary(cards[2]).textContent).toBe('LEGENDARY! (Lvl 180+)'); // Écriture 180 : 1, sans compteur
        expect(legendary(cards[1])).toBeNull(); // Maths 45
    });

    it('barre d’XP : largeur = XP / XP du niveau (0 % sans XP)', () => {
        const bars = [...show().querySelectorAll('.from-green-600')].map((b) => b.style.width);
        expect(bars[0]).toBe('0%');
        expect(bars).toHaveLength(7);
        expect(parseFloat(bars[1])).toBeGreaterThan(0); // Maths : 10 XP
    });
});

describe('panneau des achievements : achievements spéciaux (caractérisation)', () => {
    it('un carré par achievement : 3 débloqués, les autres verrouillés', () => {
        const container = show();
        expect(count(container, '✓ Unlocked')).toBe(3);
        expect(count(container, '🔒 Locked')).toBe(TOTAL_ACHIEVEMENTS - 3);
    });

    it('achievements à paliers : progression et prochain palier', () => {
        const special = within(show().querySelector('.grid-cols-6'));
        expect(special.getAllByText(/^Progress: /)[1].textContent).toBe('Progress: 429');
        expect(special.getAllByText(/^Next: [A-Z]/)[1].textContent).toBe('Next: Emerald');
    });
});

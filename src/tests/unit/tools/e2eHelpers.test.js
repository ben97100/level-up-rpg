/**
 * D-60 : réglages communs des tests e2e (src/tests/e2e/helpers.js), testés sans navigateur : une fausse page
 * Playwright enregistre les appels ; `expect` de Playwright est remplacé.
 */
import { describe, it, expect, vi } from 'vitest';
import { fightButtons, openGame, prepareGame, solveMath } from '../../e2e/helpers.js';

const visible = vi.fn();
vi.mock('@playwright/test', () => ({ expect: vi.fn(() => ({ toBeVisible: visible })) }));

const fakePage = () => {
    const handlers = {};
    return {
        handlers,
        on: vi.fn((name, handler) => (handlers[name] = handler)),
        addInitScript: vi.fn(),
        route: vi.fn(),
        goto: vi.fn(),
        getByRole: vi.fn(() => 'titre'),
        locator: vi.fn((selector) => ({ selector })),
    };
};

describe('prepareGame', () => {
    it('collecte les erreurs JavaScript de la page', async () => {
        const page = fakePage();
        const errors = await prepareGame(page);
        page.handlers.pageerror(new Error('boom'));
        expect(errors).toEqual(['boom']);
    });

    it('fixe Math.random à 0 dans la page, avant le démarrage du jeu', async () => {
        const page = fakePage();
        await prepareGame(page);
        const script = page.addInitScript.mock.calls[0][0];
        const saved = Math.random;
        try {
            script();
            expect(Math.random()).toBe(0);
        } finally {
            Math.random = saved;
        }
    });

    it('bloque Open Trivia DB (la banque de secours sert les questions)', async () => {
        const page = fakePage();
        await prepareGame(page);
        const [pattern, handler] = page.route.mock.calls[0];
        expect(pattern).toBe('**://opentdb.com/**');
        const route = { abort: vi.fn() };
        handler(route);
        expect(route.abort).toHaveBeenCalled();
    });
});

describe('openGame et fightButtons', () => {
    it('ouvre la page d’accueil et attend le titre « Level Up »', async () => {
        const page = fakePage();
        await openGame(page);
        expect(page.goto).toHaveBeenCalledWith('/');
        expect(page.getByRole).toHaveBeenCalledWith('heading', { name: /Level Up/ });
        expect(visible).toHaveBeenCalled();
    });

    it('boutons de combat : les boutons aux classes des cartes', () => {
        expect(fightButtons(fakePage())).toEqual({ selector: 'button.uppercase.tracking-wider' });
    });
});

describe('solveMath', () => {
    it('calcule la réponse d’une question affichée (×, ÷, −, parenthèses, « = ? »)', () => {
        expect(solveMath('0 + 0 = ?')).toBe('0');
        expect(solveMath('(50 ÷ 5 + 3) × 6 − 28')).toBe('50');
    });

    it('question illisible : erreur claire (aucun code n’est exécuté)', () => {
        expect(() => solveMath('alert(1)')).toThrow('question de maths illisible');
    });
});

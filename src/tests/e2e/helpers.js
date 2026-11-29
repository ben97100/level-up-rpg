/**
 * Réglages communs des tests e2e (D-53) : jeu prévisible et sans réseau extérieur.
 * - `Math.random` fixé avant le démarrage du jeu (comme les tests unitaires, ADR 0003) : questions prévisibles ;
 * - Open Trivia DB bloqué : le trivia sert sa banque de secours, sans dépendre d'Internet ;
 * - erreurs JavaScript de la page collectées, pour vérifier qu'il n'y en a aucune.
 * Chaque test Playwright part d'un navigateur neuf : `localStorage` vide.
 */
import { expect } from '@playwright/test';

/** Prépare la page et renvoie la liste (vivante) des erreurs JavaScript non rattrapées. */
export const prepareGame = async (page) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.addInitScript(() => {
        Math.random = () => 0;
    });
    await page.route('**://opentdb.com/**', (route) => route.abort());
    return errors;
};

/** Ouvre le jeu et attend l'écran principal (titre « Level Up »). */
export const openGame = async (page) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Level Up/ })).toBeVisible();
};

/** Boutons de combat des cartes (un par carte, aux couleurs de la carte). */
export const fightButtons = (page) => page.locator('button.uppercase.tracking-wider');

/** Calcule la réponse d'une question de maths affichée (« 12 + 7 », « (50 ÷ 5 + 3) × 6 - 28 »…). */
export const solveMath = (question) => {
    const expression = question.replace(/=.*$/, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/[−–]/g, '-').trim();
    if (!/^[\d\s+\-*/().]+$/.test(expression)) throw new Error(`question de maths illisible : « ${question} »`);
    return String(Function(`"use strict"; return (${expression});`)());
};

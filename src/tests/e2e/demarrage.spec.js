/**
 * Parcours e2e « démarrage » (D-53) : écran de chargement, puis écran principal complet, sans erreur JavaScript.
 * Ce que jsdom ne voit pas : le vrai build, le HTML statique de index.html, le chargement réel des images.
 */
import { test, expect } from '@playwright/test';
import { fightButtons, openGame, prepareGame } from './helpers.js';

test('le jeu affiche l’écran de chargement puis l’écran principal avec ses 7 cartes', async ({ page }) => {
    const errors = await prepareGame(page);
    // L'écran de chargement est dans le HTML livré, avant tout JavaScript (D-24). Il ne dure que quelques dizaines de
    // ms : on le vérifie dans la page reçue plutôt que d'essayer de l'attraper à l'écran (test instable).
    const html = await (await page.request.get('/')).text();
    expect(html).toContain('boot-loading');
    await openGame(page);
    // Une fois le jeu prêt, l'écran de chargement a disparu.
    await expect(page.locator('.boot-loading')).toHaveCount(0);
    await expect(fightButtons(page)).toHaveCount(7);
    expect(errors).toEqual([]);
});

test('les boutons Réglages et Rapport de bug sont affichés', async ({ page }) => {
    await prepareGame(page);
    await openGame(page);
    await expect(page.locator('button:has(svg.lucide-settings)')).toBeVisible();
    await expect(page.locator('button:has(svg.lucide-bug)')).toBeVisible();
});

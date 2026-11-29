/**
 * Parcours e2e « langue » (D-23) : passer le jeu en français depuis les Réglages ; le choix reste après rechargement.
 * Les textes français peuvent contenir une espace insécable avant « ! » : les expressions acceptent toute espace (\s).
 */
import { test, expect } from '@playwright/test';
import { openGame, prepareGame } from './helpers.js';

test('choisir Français traduit le jeu, et le choix est gardé après rechargement', async ({ page }) => {
    const errors = await prepareGame(page);
    await openGame(page);
    await expect(page.getByRole('button', { name: 'Calculate!' })).toBeVisible();

    await page.locator('button:has(svg.lucide-settings)').click();
    await expect(page.getByText('Settings', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Français' }).click();

    await expect(page.getByText('Paramètres', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Calculer\s*!$/ })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');

    await page.reload();
    await expect(page.getByRole('button', { name: /^Calculer\s*!$/ })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Calculate!' })).toHaveCount(0);
    expect(errors).toEqual([]);
});

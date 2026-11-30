/**
 * Parcours e2e « rapport de bug » (D-22) : le bouton insecte ouvre le formulaire ; le rapport part vers l'adresse
 * configurée, avec la capture d'écran, la sauvegarde (prénoms anonymisés) et le journal.
 * Le build e2e envoie à une fausse adresse (playwright.config.js) que le test intercepte : rien ne sort de la machine.
 */
import { test, expect } from '@playwright/test';
import { E2E_BUG_REPORT_URL } from '../../../playwright.config.js';
import { openGame, prepareGame } from './helpers.js';

test('un rapport complet est envoyé à l’adresse configurée', async ({ page }) => {
    const errors = await prepareGame(page);
    const received = [];
    await page.route(E2E_BUG_REPORT_URL, async (route) => {
        received.push(route.request().postDataJSON());
        await route.fulfill({ status: 201, contentType: 'application/json', body: '{"ok":true}' });
    });
    await openGame(page);

    await page.locator('button:has(svg.lucide-bug)').click();
    await expect(page.getByText('Discovered a bug?')).toBeVisible();
    // La capture est prise à l'ouverture (plusieurs secondes) : pendant ce temps, le bouton d'envoi attend, désactivé
    // (D-55) ; il se réactive quand l'aperçu de la capture s'affiche.
    await expect(page.getByRole('button', { name: 'Taking screenshot…' })).toBeDisabled();
    await expect(page.getByAltText('Screenshot that will be attached')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('button', { name: 'Send report' })).toBeEnabled();
    await page.getByPlaceholder(/Math card stopped responding/).fill('Test e2e : la carte ne répond plus');
    await page.getByRole('button', { name: 'Send report' }).click();

    await expect(page.getByText('Thank you! Your report has been sent to the team.')).toBeVisible();
    expect(received).toHaveLength(1);
    const [report] = received;
    expect(report.description).toBe('Test e2e : la carte ne répond plus');
    expect(report.screenshot).toMatch(/^data:image\/png;base64,/);
    expect(report.saves).toEqual(expect.objectContaining({ heroSkills_v23_p1: expect.any(String) }));
    expect(Array.isArray(report.logs)).toBe(true);
    expect(errors).toEqual([]);
});

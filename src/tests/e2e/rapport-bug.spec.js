/**
 * Parcours e2e « rapport de bug » (D-22) : le bouton insecte ouvre le formulaire ; le rapport part vers l'adresse
 * configurée, avec la capture d'écran, la sauvegarde (prénoms anonymisés) et le journal.
 * D-90 à D-95 : journal avec les étapes du jeu, commit du build, où en est le joueur, capture JPEG légère.
 * D-96 : si l'envoi échoue, le rapport est téléchargé en JSON et en PDF (jsPDF chargé à la demande).
 * Le build e2e envoie à une fausse adresse (playwright.config.js) que le test intercepte : rien ne sort de la machine.
 */
import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';
import { E2E_BUG_REPORT_URL } from '../../../playwright.config.js';
import { openGame, prepareGame } from './helpers.js';

// Les deux tests l'un après l'autre : une capture d'écran prend plusieurs secondes de calcul, et deux captures en
// même temps (plus celle de csp.spec.js) dépassaient le délai d'attente de la capture.
test.describe.configure({ mode: 'default' });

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
    // (D-55) ; l'aperçu de la capture s'affiche quand elle est prête.
    await expect(page.getByRole('button', { name: 'Taking screenshot…' })).toBeDisabled();
    await expect(page.getByAltText('Screenshot that will be attached')).toBeVisible({ timeout: 15_000 });
    // D-93 : sans description (10 caractères au moins), l'envoi reste désactivé même capture prête.
    await expect(page.getByRole('button', { name: 'Send report' })).toBeDisabled();
    await page.getByPlaceholder(/Math card stopped responding/).fill('Test e2e : la carte ne répond plus');
    await expect(page.getByRole('button', { name: 'Send report' })).toBeEnabled();
    await page.getByRole('button', { name: 'Send report' }).click();

    await expect(page.getByText('Thank you! Your report has been sent to the team.')).toBeVisible();
    expect(received).toHaveLength(1);
    const [report] = received;
    expect(report.description).toBe('Test e2e : la carte ne répond plus');
    expect(report.screenshot).toMatch(/^data:image\/jpeg;base64,/);
    // D-95 : la capture PNG faisait 2,2 Mo dans un vrai rapport ; en JPEG, moins de 600 Ko (base64 compris).
    expect(report.screenshot.length).toBeLessThan(600_000);
    expect(report.saves).toEqual(expect.objectContaining({ heroSkills_v23_p1: expect.any(String) }));
    expect(report.logs.map((entry) => entry.message)).toContain('[jeu] rapport de bug ouvert'); // D-90
    expect(report.context.commit).toMatch(/^[0-9a-f]{7,}(-dirty)?$/); // D-91
    expect(report.context).toMatchObject({ platform: 'web', where: { screen: 'game', battle: null } }); // D-94
    expect(errors).toEqual([]);
});

test('envoi refusé : rapport téléchargé en JSON et en PDF, e-mail prérempli', async ({ page }) => {
    const errors = await prepareGame(page);
    await page.route(E2E_BUG_REPORT_URL, (route) => route.fulfill({ status: 500, body: 'panne' }));
    // L'e-mail de secours (mailto:) ouvrirait la messagerie : l'adresse est notée au lieu d'être ouverte.
    await page.addInitScript(() => {
        window.open = (url) => {
            window.openedUrl = url;
            return null;
        };
    });
    await openGame(page);

    await page.locator('button:has(svg.lucide-bug)').click();
    await expect(page.getByAltText('Screenshot that will be attached')).toBeVisible({ timeout: 15_000 });
    await page.getByPlaceholder(/Math card stopped responding/).fill('Test e2e : envoi refusé, PDF attendu');
    const downloads = [];
    page.on('download', (download) => downloads.push(download));
    await page.getByRole('button', { name: 'Send report' }).click();

    await expect(page.getByText(/^Sending failed, so the report was saved/)).toBeVisible({ timeout: 15_000 });
    await expect.poll(() => downloads.length).toBe(2);
    const [json, pdf] = downloads;
    expect(json.suggestedFilename()).toMatch(/^level-up-bug-report-.+Z\.json$/);
    expect(pdf.suggestedFilename()).toBe(json.suggestedFilename().replace(/\.json$/, '.pdf'));
    const report = JSON.parse(await readFile(await json.path(), 'utf8'));
    expect(report.description).toBe('Test e2e : envoi refusé, PDF attendu');
    const pdfText = (await readFile(await pdf.path())).toString('latin1');
    expect(pdfText.startsWith('%PDF-')).toBe(true);
    expect(pdfText).toContain('/DCTDecode'); // capture JPEG dans le PDF
    expect(await page.evaluate(() => window.openedUrl)).toMatch(/^mailto:benoit\.maillot@epitech\.eu\?/);
    expect(errors).toEqual([]);
});

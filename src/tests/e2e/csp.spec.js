/**
 * Parcours e2e « politique de sécurité du contenu » (D-26, ADR 0017) : le build porte la CSP (scripts/cspPlugin.js)
 * et rien de ce que fait le jeu n'est bloqué : script de démarrage inline (empreinte), styles, capture d'écran du
 * rapport de bug, appels à Open Trivia DB et à l'adresse des rapports. Voir docs/SECURITE.md.
 */
import { test, expect } from '@playwright/test';
import { E2E_BUG_REPORT_URL } from '../../../playwright.config.js';
import { openGame, prepareGame } from './helpers.js';

/** Collecte les violations de CSP (événement de la page et messages de la console). */
const watchViolations = async (page) => {
    const violations = [];
    page.on('console', (message) => {
        if (/Content Security Policy/i.test(message.text())) violations.push(message.text());
    });
    await page.exposeFunction('reportCspViolation', (text) => violations.push(text));
    await page.addInitScript(() => {
        document.addEventListener('securitypolicyviolation', (event) =>
            window.reportCspViolation(`${event.violatedDirective} : ${event.blockedURI}`),
        );
    });
    return violations;
};

test('le build porte la CSP et le jeu fonctionne sans violation', async ({ page }) => {
    const errors = await prepareGame(page);
    const violations = await watchViolations(page);
    await page.route(E2E_BUG_REPORT_URL, (route) => route.fulfill({ status: 201, body: '{}' }));
    await openGame(page);

    const policy = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
    expect(policy).toContain("script-src 'self' 'sha256-");
    expect(policy).toContain('https://opentdb.com');
    expect(policy).toContain(new URL(E2E_BUG_REPORT_URL).origin);

    // Capture d'écran du rapport de bug (html-to-image : styles inline, images data:).
    await page.locator('button:has(svg.lucide-bug)').click();
    await expect(page.getByAltText('Screenshot that will be attached')).toBeVisible({ timeout: 15_000 });

    // Réseau autorisé : Open Trivia DB (bloqué ici par le test, après la CSP) et l'adresse des rapports.
    await page.evaluate(async (bugUrl) => {
        await fetch('https://opentdb.com/api.php?amount=1').catch(() => {});
        await fetch(bugUrl, { method: 'POST', body: '{}' }).catch(() => {});
    }, E2E_BUG_REPORT_URL);

    expect(violations).toEqual([]);
    expect(errors).toEqual([]);
});

test('un appel vers un domaine non autorisé est bloqué par la CSP', async ({ page }) => {
    await prepareGame(page);
    const violations = await watchViolations(page);
    await openGame(page);
    const blocked = await page.evaluate(() =>
        fetch('https://domaine-non-autorise.example/').then(
            () => false,
            () => true,
        ),
    );
    expect(blocked).toBe(true);
    await expect.poll(() => violations.some((text) => text.includes('connect-src'))).toBe(true);
});

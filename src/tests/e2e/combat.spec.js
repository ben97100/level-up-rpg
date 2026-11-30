/**
 * Parcours e2e « combat » (D-53) : lancer un combat de maths, donner la bonne réponse, voir le monstre perdre des PV,
 * et retrouver ces PV après un rechargement (sauvegarde réelle dans localStorage, D-07).
 * Hasard fixé à 0 (helpers.js) : la question est prévisible, mais la réponse est calculée à partir de l'écran.
 */
import { test, expect } from '@playwright/test';
import { openGame, prepareGame, solveMath } from './helpers.js';

const battleFrame = (page) => page.locator('div.fixed.inset-0.z-50');
const hpPercent = async (page) =>
    Number(
        (
            await battleFrame(page)
                .getByText(/^\d+%$/)
                .first()
                .innerText()
        ).slice(0, -1),
    );
const startMathBattle = async (page) => {
    await page.getByRole('button', { name: 'Calculate!' }).click();
    await expect(battleFrame(page)).toBeVisible();
};

test('une bonne réponse fait perdre des PV au monstre, et la progression est gardée après rechargement', async ({
    page,
}) => {
    const errors = await prepareGame(page);
    await openGame(page);
    await startMathBattle(page);
    expect(await hpPercent(page)).toBe(100);

    const question = await battleFrame(page)
        .getByText(/=\s*\?$/)
        .innerText();
    await battleFrame(page).locator('input[inputmode="numeric"]').fill(solveMath(question));

    await expect.poll(() => hpPercent(page)).toBeLessThan(100);
    const hpAfterHit = await hpPercent(page);

    await page.reload();
    await expect(page.getByRole('heading', { name: /Level Up/ })).toBeVisible();
    await startMathBattle(page);
    expect(await hpPercent(page)).toBe(hpAfterHit);
    expect(errors).toEqual([]);
});

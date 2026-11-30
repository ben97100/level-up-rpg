/**
 * Tests e2e (D-53, ADR 0016) : `npm run test:e2e`. Voir docs/E2E.md.
 * Le jeu testé est un build de production à part (`dist-e2e/`), servi par `vite preview` : il ne diffère du build
 * normal que par l'adresse de réception des rapports de bug, une fausse adresse interceptée par les tests.
 */
import { defineConfig, devices } from '@playwright/test';

const PORT = 4190;
export const E2E_BUG_REPORT_URL = 'http://bug-report.e2e.invalid/reports';

export default defineConfig({
    testDir: 'src/tests/e2e', // D-58 : rangés avec les autres tests (src/tests/unit, src/tests/characterisation)
    fullyParallel: true,
    forbidOnly: Boolean(process.env.CI), // un `test.only` oublié fait échouer la CI
    retries: process.env.CI ? 1 : 0,
    reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : [['list'], ['html', { open: 'on-failure' }]],
    use: {
        baseURL: `http://localhost:${PORT}/`,
        locale: 'en-US', // le jeu démarre en anglais (README)
        viewport: { width: 1280, height: 800 },
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
    },
    projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } }],
    webServer: {
        command: `vite build --outDir dist-e2e --emptyOutDir && vite preview --outDir dist-e2e --port ${PORT} --strictPort`,
        url: `http://localhost:${PORT}/`,
        env: { VITE_BUG_REPORT_URL: E2E_BUG_REPORT_URL },
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
    },
});

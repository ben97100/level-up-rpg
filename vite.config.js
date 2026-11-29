import { configDefaults, defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
    plugins: [react()],
    base: './', // Use relative paths for Electron compatibility
    test: {
        environment: 'jsdom',
        // D-53, D-58 : les tests e2e (src/tests/e2e/*.spec.js) tournent avec Playwright (npm run test:e2e), pas avec Vitest.
        exclude: [...configDefaults.exclude, 'src/tests/e2e/**'],
        // D-38 : les tests du jeu complet (App.*) rendent tout le jeu à chaque coup ; sous couverture et machine
        // chargée, certains dépassaient les 5 s par défaut (« Test timed out in 5000ms », échecs au hasard).
        // 15 s laisse de la marge sans masquer un test bloqué (il échoue toujours, plus tard).
        testTimeout: 15_000,
        coverage: {
            provider: 'v8',
            include: ['src/**/*.{js,jsx}'],
            // D-58 : les tests ne comptent pas comme du code (src/tests/e2e/helpers.js n'est pas lancé par Vitest).
            exclude: ['src/tests/**'],
            reporter: ['text', 'html', 'json-summary'],
            // Floor ~2 points below the measured coverage (DEBT.md §6), to absorb v8 differences
            // between Node 22 (CI) and local. Raise it as coverage grows; never lower it.
            // D-50 : raised on 2026-11-29 from 48/47/42/43 (set after D-07) to match the delivered code.
            thresholds: {
                lines: 97, // measured 99.10 % (local and CI, 2026-11-29)
                statements: 97, // measured 99.01 %
                functions: 96, // measured 98.49 %
                branches: 94, // measured 96.40 %
            },
        },
    },
});

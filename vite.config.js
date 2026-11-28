import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
    plugins: [react()],
    base: './', // Use relative paths for Electron compatibility
    test: {
        environment: 'jsdom',
        // D-38 : les tests du jeu complet (App.*) rendent tout le jeu à chaque coup ; sous couverture et machine
        // chargée, certains dépassaient les 5 s par défaut (« Test timed out in 5000ms », échecs au hasard).
        // 15 s laisse de la marge sans masquer un test bloqué (il échoue toujours, plus tard).
        testTimeout: 15_000,
        coverage: {
            provider: 'v8',
            include: ['src/**/*.{js,jsx}'],
            reporter: ['text', 'html', 'json-summary'],
            // Floor ~2 points below the measured coverage (DEBT.md §6), to absorb v8 differences
            // between Node 22 (CI) and local. Raise it as coverage grows; never lower it.
            thresholds: {
                lines: 48, // measured 50.05 % (after D-07)
                statements: 47, // measured 49.38 %
                functions: 42, // measured 44.28 %
                branches: 43, // measured 45.41 %
            },
        },
    },
});

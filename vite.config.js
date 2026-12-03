import { configDefaults, defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { cspPlugin } from './scripts/cspPlugin.js';
import { gitCommit } from './scripts/buildInfo.js';

// https://vite.dev/config/
export default defineConfig({
    plugins: [react(), cspPlugin()], // D-26 : CSP ajoutée au build (scripts/cspPlugin.js, docs/SECURITE.md)
    base: './', // Use relative paths for Electron compatibility
    // D-91 : commit d'où vient le build, joint aux rapports de bug (scripts/buildInfo.js).
    define: { 'import.meta.env.VITE_APP_COMMIT': JSON.stringify(gitCommit()) },
    test: {
        environment: 'jsdom',
        // D-53, D-58 : les tests e2e (src/tests/e2e/*.spec.js) tournent avec Playwright (npm run test:e2e), pas avec Vitest.
        exclude: [...configDefaults.exclude, 'src/tests/e2e/**'],
        // D-38 : les tests du jeu complet (App.*) rendent tout le jeu à chaque coup ; sous couverture et machine
        // chargée, certains dépassaient les 5 s par défaut (« Test timed out in 5000ms », échecs au hasard).
        // 15 s laisse de la marge sans masquer un test bloqué (il échoue toujours, plus tard).
        testTimeout: 15_000,
        // D-81 : la date de connexion suit l'heure locale ; les tests tournent en UTC sur toutes les machines (comme la CI).
        // Les tests du fuseau (La Réunion) le choisissent eux-mêmes.
        env: { TZ: 'UTC' },
        coverage: {
            provider: 'v8',
            include: ['src/**/*.{js,jsx}'],
            // D-60 : le code des tests compte aussi (src/tests/e2e/helpers.js est testé) ; les fichiers *.test.* et
            // *.spec.* sont exclus par défaut.
            reporter: ['text', 'html', 'json-summary'],
            // Never lower a threshold without writing it down in DEBT.md (date and reason).
            // D-50 : raised on 2026-11-29 from 48/47/42/43 to 97/97/96/94. D-60 : 100 % everywhere (measured 100 %,
            // tests included) : any uncovered new line turns the CI red.
            thresholds: {
                lines: 100,
                statements: 100,
                functions: 100,
                branches: 100,
            },
        },
    },
});

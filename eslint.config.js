import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import { defineConfig, globalIgnores } from 'eslint/config';
import eslintConfigPrettier from 'eslint-config-prettier/flat';
import noHardcodedText from './scripts/eslint-rules/no-hardcoded-text.js';

export default defineConfig([
    // D-53 : dist-e2e, playwright-report et test-results sont produits par npm run test:e2e.
    globalIgnores(['dist', 'release', 'electron', 'coverage', 'dist-e2e', 'playwright-report', 'test-results']),
    {
        files: ['**/*.{js,jsx}'],
        extends: [
            js.configs.recommended,
            reactHooks.configs.flat.recommended,
            reactRefresh.configs.vite,
            eslintConfigPrettier,
        ],
        languageOptions: {
            ecmaVersion: 2020,
            globals: globals.browser,
            parserOptions: {
                ecmaVersion: 'latest',
                ecmaFeatures: { jsx: true },
                sourceType: 'module',
            },
        },
        rules: {
            'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]' }],
            // D-03 : seuils de lisibilité (avertissements, ne bloquent pas la CI)
            complexity: ['warn', 10],
            'max-lines-per-function': ['warn', { max: 60, skipBlankLines: true, skipComments: true }],
            // D-07 : le stockage passe par src/services/saveRepository.js (qui s'appuie sur storage.js)
            'no-restricted-globals': [
                'error',
                {
                    name: 'localStorage',
                    message:
                        'Utiliser le dépôt de sauvegarde (src/services/saveRepository.js), pas localStorage directement.',
                },
            ],
            'no-restricted-properties': [
                'error',
                {
                    object: 'window',
                    property: 'localStorage',
                    message:
                        'Utiliser le dépôt de sauvegarde (src/services/saveRepository.js), pas localStorage directement.',
                },
            ],
        },
    },
    {
        // D-17 : les messages passent par le journal central (src/services/logger.js), pas par console directement.
        files: ['src/**/*.{js,jsx}'],
        ignores: ['src/services/logger.js', '**/*.test.{js,jsx}'],
        rules: {
            'no-console': 'error',
        },
    },
    {
        // Les tests de caractérisation vérifient le format réel du localStorage, ils y accèdent par design.
        files: ['**/*.test.{js,jsx}'],
        rules: {
            'no-restricted-globals': 'off',
            'no-restricted-properties': 'off',
        },
    },
    {
        // D-23 : tout texte affiché passe par la traduction (t('clé')), règle maison scripts/eslint-rules/.
        // Erreur : la CI refuse tout nouveau texte en dur dans un composant (docs/guides/AJOUTER_UNE_LANGUE.md §6).
        files: ['src/components/**/*.jsx', 'src/app/App.jsx'],
        plugins: { local: { rules: { 'no-hardcoded-text': noHardcodedText } } },
        rules: { 'local/no-hardcoded-text': 'error' },
    },
    {
        // D-24 : outils lancés par Node (npm run perf:startup), pas par le navigateur.
        files: ['scripts/**/*.js'],
        languageOptions: { globals: globals.node },
    },
    {
        // D-53 : tests e2e et configuration Playwright, lancés par Node (npm run test:e2e).
        files: ['src/tests/e2e/**/*.js', 'playwright.config.js'],
        languageOptions: { globals: globals.node },
    },
    {
        // Seul module autorisé à toucher au localStorage : l'adaptateur.
        files: ['src/services/storage.js'],
        rules: {
            'no-restricted-globals': 'off',
            'no-restricted-properties': 'off',
        },
    },
]);

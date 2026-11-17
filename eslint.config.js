import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import { defineConfig, globalIgnores } from 'eslint/config';

export default defineConfig([
    globalIgnores(['dist', 'release', 'electron', 'coverage']),
    {
        files: ['**/*.{js,jsx}'],
        extends: [js.configs.recommended, reactHooks.configs.flat.recommended, reactRefresh.configs.vite],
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
            // D-07 : le stockage passe par src/utils/saveRepository.js (qui s'appuie sur storage.js)
            'no-restricted-globals': [
                'error',
                {
                    name: 'localStorage',
                    message:
                        'Utiliser le dépôt de sauvegarde (src/utils/saveRepository.js), pas localStorage directement.',
                },
            ],
            'no-restricted-properties': [
                'error',
                {
                    object: 'window',
                    property: 'localStorage',
                    message:
                        'Utiliser le dépôt de sauvegarde (src/utils/saveRepository.js), pas localStorage directement.',
                },
            ],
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
        // Seul module autorisé à toucher au localStorage : l'adaptateur.
        files: ['src/utils/storage.js'],
        rules: {
            'no-restricted-globals': 'off',
            'no-restricted-properties': 'off',
        },
    },
]);

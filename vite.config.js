import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
    plugins: [react()],
    base: './', // Use relative paths for Electron compatibility
    test: {
        environment: 'jsdom',
        coverage: {
            provider: 'v8',
            include: ['src/**/*.{js,jsx}'],
            reporter: ['text', 'html', 'json-summary', 'lcov'], // lcov : lu par SonarCloud
            // Floor just below the baseline (DEBT.md §6). Raise it as coverage grows; never lower it.
            thresholds: {
                lines: 14, // 14 (not 15): v8 line counts differ on Node 22 (CI) vs local, measured 14.8 %
                statements: 14,
                functions: 15,
                branches: 9,
            },
        },
    },
});

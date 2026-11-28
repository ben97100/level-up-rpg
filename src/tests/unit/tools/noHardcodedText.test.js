/**
 * Règle ESLint maison `local/no-hardcoded-text` (D-23), scripts/eslint-rules/no-hardcoded-text.js,
 * testée avec le RuleTester d'ESLint (branché sur describe / it de Vitest).
 */
import { describe, it } from 'vitest';
import { RuleTester } from 'eslint';
import rule from '../../../../scripts/eslint-rules/no-hardcoded-text.js';

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const tester = new RuleTester({
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', parserOptions: { ecmaFeatures: { jsx: true } } },
});

const error = (text) => ({ messageId: 'hardcoded', data: { text } });

tester.run('no-hardcoded-text', rule, {
    valid: [
        { code: "const A = () => <p>{t('settings.title')}</p>;", name: 'texte traduit' },
        { code: 'const A = () => <p>{count}%</p>;', name: 'valeur et symbole sans lettre' },
        { code: 'const A = () => <span>⚔ - 100%</span>;', name: 'symboles et nombres seuls' },
        {
            code: 'const A = () => <div className="text-red-500 uppercase" style={{ color: \'red\' }} />;',
            name: 'attributs de style',
        },
        {
            code: 'const A = () => <img alt={t(\'logo.alt\')} src="assets/logo.png" />;',
            name: 'alt traduit, src ignoré',
        },
        { code: "const A = () => <p>{ok ? t('a') : t('b')}</p>;", name: 'ternaire traduit' },
        { code: 'const A = () => <Item key="reading" id="reading" />;', name: 'clés et identifiants' },
        { code: "const label = 'Hello'; const A = () => <p>{label}</p>;", name: 'chaîne hors JSX (données : PR 3)' },
        { code: 'const A = () => <p>{`${a}/${b}`}</p>;', name: 'gabarit sans lettre' },
        {
            code: 'const A = () => <p title="Hi" />;',
            options: [{ attributes: ['alt'] }],
            name: 'liste d’attributs personnalisée',
        },
    ],
    invalid: [
        { code: 'const A = () => <p>Hello world</p>;', errors: [error('Hello world')], name: 'texte entre balises' },
        { code: 'const A = () => <><b>Hi</b></>;', errors: [error('Hi')], name: 'dans un fragment' },
        { code: "const A = () => <p>{'Submit'}</p>;", errors: [error('Submit')], name: 'chaîne entre accolades' },
        {
            code: "const A = () => <p>{ok ? 'Yes' : 'No'}</p>;",
            errors: [error('Yes'), error('No')],
            name: 'ternaire',
        },
        { code: "const A = () => <p>{ok && 'Done'}</p>;", errors: [error('Done')], name: 'condition &&' },
        {
            code: 'const A = () => <p>{`Level ${n}`}</p>;',
            errors: [error('`Level ${n}`')],
            name: 'gabarit avec lettres',
        },
        { code: 'const A = () => <img alt="Game Logo" />;', errors: [error('Game Logo')], name: 'attribut alt' },
        {
            code: "const A = () => <p title={'Locked'} />;",
            errors: [error('Locked')],
            name: 'attribut entre accolades',
        },
        {
            code: 'const A = () => <input placeholder="Name" aria-label="Your name" />;',
            errors: [error('Name'), error('Your name')],
            name: 'placeholder et aria-label',
        },
        { code: 'const A = () => <p>Round: {n}</p>;', errors: [error('Round:')], name: 'texte collé à une valeur' },
    ],
});

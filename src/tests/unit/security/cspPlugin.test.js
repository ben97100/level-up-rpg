// @vitest-environment node
/**
 * Politique de sécurité du contenu (D-26, ADR 0017), scripts/cspPlugin.js : texte de la politique, empreintes des
 * scripts inline, insertion dans la page, plugin Vite (build seulement). Le parcours réel : src/tests/e2e/csp.spec.js.
 */
import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import {
    CONNECT_ORIGINS,
    buildCsp,
    cspPlugin,
    injectCsp,
    inlineScriptHashes,
    originOf,
} from '../../../../scripts/cspPlugin.js';

const sha = (code) => `'sha256-${createHash('sha256').update(code, 'utf8').digest('base64')}'`;
const directive = (policy, name) => policy.split('; ').find((part) => part.startsWith(`${name} `));

describe('buildCsp', () => {
    it('politique par défaut : tout sur le site, sauf images et polices data:/blob: et l’API du trivia', () => {
        expect(buildCsp()).toBe(
            "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; " +
                "font-src 'self' data:; connect-src 'self' https://opentdb.com; object-src 'none'; base-uri 'self'; " +
                "form-action 'none'",
        );
        expect(CONNECT_ORIGINS).toEqual(['https://opentdb.com']);
    });

    it('empreintes des scripts inline ajoutées à script-src ; pas de « unsafe-inline » pour les scripts', () => {
        const policy = buildCsp({ scriptHashes: ["'sha256-AAA='", "'sha256-BBB='"] });
        expect(directive(policy, 'script-src')).toBe("script-src 'self' 'sha256-AAA=' 'sha256-BBB='");
    });

    it('adresse des rapports : son origine seulement, une seule fois ; vide ou invalide : rien', () => {
        const withUrl = buildCsp({ bugReportUrl: 'https://bugs.equipe.fr:8443/bug-reports?x=1' });
        expect(directive(withUrl, 'connect-src')).toBe(
            "connect-src 'self' https://opentdb.com https://bugs.equipe.fr:8443",
        );
        expect(directive(buildCsp({ bugReportUrl: 'https://opentdb.com/r' }), 'connect-src')).toBe(
            "connect-src 'self' https://opentdb.com",
        );
        expect(directive(buildCsp({ bugReportUrl: 'pas une url' }), 'connect-src')).toBe(
            "connect-src 'self' https://opentdb.com",
        );
    });

    it('originOf : origine d’une URL absolue ; vide, relative ou invalide : null', () => {
        expect(originOf('http://localhost:4300/bug-reports')).toBe('http://localhost:4300');
        expect(originOf('')).toBeNull();
        expect(originOf('/relative')).toBeNull();
        expect(originOf(undefined)).toBeNull();
    });
});

describe('inlineScriptHashes', () => {
    it('empreinte de chaque script sans src, contenu exact (espaces compris) ; les scripts src sont ignorés', () => {
        const html =
            '<script type="module" src="./a.js"></script>\n<script id="boot">\n  var a = 1;\n</script><SCRIPT>b()</SCRIPT>';
        expect(inlineScriptHashes(html)).toEqual([sha('\n  var a = 1;\n'), sha('b()')]);
        expect(inlineScriptHashes('<p>rien</p>')).toEqual([]);
    });

    it('le script de démarrage d’index.html a une empreinte (le titre traduit reste permis)', () => {
        expect(inlineScriptHashes(readFileSync('index.html', 'utf8'))).toHaveLength(1);
    });
});

describe('injectCsp et plugin Vite', () => {
    it('la balise est ajoutée en tête de <head>, une fois', () => {
        const html = injectCsp('<html><head><title>x</title></head></html>', "default-src 'self'");
        expect(html).toBe(
            '<html><head>\n    <meta http-equiv="Content-Security-Policy" content="default-src \'self\'" /><title>x</title></head></html>',
        );
    });

    it('build seulement, après les autres plugins ; adresse des rapports lue dans la config résolue de Vite', () => {
        const plugin = cspPlugin();
        expect(plugin).toMatchObject({ name: 'level-up-csp', apply: 'build', transformIndexHtml: { order: 'post' } });
        const html = '<head></head><script>go()</script>';
        expect(plugin.transformIndexHtml.handler(html)).toContain(`script-src 'self' ${sha('go()')};`);
        plugin.configResolved({ env: { VITE_BUG_REPORT_URL: 'http://localhost:4300/bug-reports' } });
        expect(plugin.transformIndexHtml.handler(html)).toContain(
            "connect-src 'self' https://opentdb.com http://localhost:4300;",
        );
    });
});

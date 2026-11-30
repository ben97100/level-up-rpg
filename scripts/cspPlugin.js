/**
 * Politique de sécurité du contenu (CSP) du jeu (D-26, ADR 0017), ajoutée au build seulement.
 * Le plugin Vite insère une balise <meta http-equiv="Content-Security-Policy"> dans dist/index.html :
 * valable dans le navigateur (vite preview, hébergement) comme dans l'exe Electron (fichier local, pas d'en-têtes HTTP).
 * Le serveur de dev n'en a pas : son rechargement à chaud injecte des scripts inline.
 * Ajouter un domaine : docs/SECURITE.md §2.
 */
import { createHash } from 'node:crypto';

/** Domaines joints par le jeu (fetch) : l'API du trivia (D-43, ADR 0014). */
export const CONNECT_ORIGINS = ['https://opentdb.com'];

const INLINE_SCRIPT = /<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/gi;

/** Empreintes 'sha256-…' des scripts inline de la page (sans attribut src), dans l'ordre. */
export const inlineScriptHashes = (html) =>
    [...html.matchAll(INLINE_SCRIPT)].map(
        ([, code]) => `'sha256-${createHash('sha256').update(code, 'utf8').digest('base64')}'`,
    );

/** Origine (https://hôte:port) d'une URL absolue ; vide ou invalide : null. */
export const originOf = (url) => {
    try {
        return new URL(url).origin;
    } catch {
        return null;
    }
};

/**
 * Texte de la politique.
 * @param {{ scriptHashes?: string[], bugReportUrl?: string }} options empreintes des scripts inline ;
 *   URL des rapports de bug (VITE_BUG_REPORT_URL), dont l'origine est ajoutée à connect-src.
 */
export const buildCsp = ({ scriptHashes = [], bugReportUrl = '' } = {}) => {
    const connect = [...new Set(["'self'", ...CONNECT_ORIGINS, originOf(bugReportUrl)].filter(Boolean))];
    return [
        "default-src 'self'",
        ["script-src 'self'", ...scriptHashes].join(' '),
        // 'unsafe-inline' pour les styles seulement : <style> de l'écran de chargement, html-to-image (capture).
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob:",
        "font-src 'self' data:",
        `connect-src ${connect.join(' ')}`,
        "object-src 'none'",
        // 'self' et pas 'none' : html-to-image pose un <base> du site pour résoudre les adresses du CSS (capture).
        "base-uri 'self'",
        "form-action 'none'",
    ].join('; ');
};

/** Ajoute la balise <meta> de la politique en tête de <head>. */
export const injectCsp = (html, policy) =>
    html.replace(/<head>/i, `<head>\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`);

/**
 * Plugin Vite : CSP au build seulement.
 * Les variables VITE_* viennent de la configuration résolue (fichiers .env compris, comme dans le jeu).
 */
export const cspPlugin = () => {
    let env = {};
    return {
        name: 'level-up-csp',
        apply: 'build',
        configResolved: (config) => {
            env = config.env;
        },
        transformIndexHtml: {
            order: 'post',
            handler: (html) =>
                injectCsp(
                    html,
                    buildCsp({ scriptHashes: inlineScriptHashes(html), bugReportUrl: env.VITE_BUG_REPORT_URL }),
                ),
        },
    };
};

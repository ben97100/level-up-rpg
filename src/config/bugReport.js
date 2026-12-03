/**
 * Contact des rapports de bug (D-22, ADR 0012), configurable sans toucher au code :
 * variables d'environnement lues au build (devant la commande ou dans la CI), sinon valeurs par défaut ci-dessous.
 *   VITE_BUG_REPORT_URL   : adresse qui reçoit les rapports (POST JSON) ; vide = pas d'envoi automatique.
 *   VITE_BUG_REPORT_EMAIL : adresse e-mail proposée quand l'envoi automatique n'est pas possible.
 * Voir docs/BUG_REPORTING.md.
 */
export const DEFAULT_BUG_REPORT_CONFIG = {
    url: '',
    email: 'benoit.maillot@epitech.eu',
};

/** Configuration effective : variables d'environnement si présentes, sinon valeurs par défaut. */
export const bugReportConfig = (env = import.meta.env) => ({
    url: env.VITE_BUG_REPORT_URL || DEFAULT_BUG_REPORT_CONFIG.url,
    email: env.VITE_BUG_REPORT_EMAIL || DEFAULT_BUG_REPORT_CONFIG.email,
});

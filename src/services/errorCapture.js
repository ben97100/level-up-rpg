/**
 * Erreurs non rattrapées → journal central (D-90), pour qu'elles arrivent dans le rapport de bug.
 * Avant, le journal ne recevait que les messages écrits à la main (micro, plein écran, préchargement) : un plantage du
 * jeu n'y laissait aucune trace. Écoute `error` (exception non rattrapée) et `unhandledrejection` (promesse rejetée
 * sans `catch`). Les erreurs attrapées par React passent par ErrorBoundary (components/app/ErrorBoundary.jsx).
 * Cible et journal injectables (ADR 0003).
 */
import { logger } from './logger';

const STACK_LINES = 5; // assez pour trouver le fichier et la fonction, sans remplir le journal

/** Erreur en texte : « Nom: message », puis les premières lignes de la pile d'appels. Autre valeur : en texte. */
export const describeError = (error) => {
    if (!(error instanceof Error)) return String(error);
    const header = `${error.name}: ${error.message}`;
    const frames = String(error.stack ?? '')
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line && !line.startsWith(header))
        .slice(0, STACK_LINES);
    return [header, ...frames].join('\n');
};

// Où l'erreur a eu lieu, quand le navigateur le dit (fichier:ligne:colonne).
const place = (event) => (event.filename ? ` (${event.filename}:${event.lineno}:${event.colno})` : '');

/**
 * Branche l'écoute ; renvoie la fonction qui la débranche.
 * @param {{ target?: Pick<Window, 'addEventListener'|'removeEventListener'>, log?: { error: Function } }} [options]
 */
export const installErrorCapture = ({ target = window, log = logger } = {}) => {
    const onError = (event) => log.error(`[erreur] ${describeError(event.error ?? event.message)}${place(event)}`);
    const onRejection = (event) => log.error(`[erreur] promesse rejetée : ${describeError(event.reason)}`);
    target.addEventListener('error', onError);
    target.addEventListener('unhandledrejection', onRejection);
    return () => {
        target.removeEventListener('error', onError);
        target.removeEventListener('unhandledrejection', onRejection);
    };
};

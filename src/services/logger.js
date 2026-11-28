/**
 * Journal central (D-17) : le SEUL module qui écrit dans la console.
 * Chaque message est écrit dans la console (même niveau, mêmes arguments qu'avant) ET gardé en mémoire
 * (les derniers seulement), pour pouvoir les joindre à un rapport de bug.
 * Injectable comme l'horloge et le hasard (ADR 0003) : sortie, horloge et taille de la mémoire.
 * Voir docs/adr/0007-journal-central.md.
 */
import { systemClock } from '../lib/clock';

export const LEVELS = ['debug', 'log', 'warn', 'error'];
const DEFAULT_MAX = 200;

// Un argument en texte lisible : une erreur garde son nom et son message, un objet devient du JSON.
const toText = (value) => {
    if (typeof value === 'string') return value;
    if (value instanceof Error) return `${value.name}: ${value.message}`;
    try {
        return JSON.stringify(value) ?? String(value);
    } catch {
        return String(value); // objet circulaire
    }
};

/**
 * @param {{ sink?: Pick<Console, 'debug'|'log'|'warn'|'error'>, clock?: { now: () => number }, max?: number }} [options]
 *   sink : où écrire (la console par défaut) ; clock : heure de chaque message ; max : messages gardés en mémoire.
 */
export const createLogger = ({ sink = console, clock = systemClock, max = DEFAULT_MAX } = {}) => {
    const entries = [];

    const write = (level, args) => {
        sink[level](...args); // lu au moment de l'appel : un espion posé sur la console le voit
        entries.push({ level, message: args.map(toText).join(' '), time: clock.now() });
        if (entries.length > max) entries.shift();
    };

    const logger = Object.fromEntries(LEVELS.map((level) => [level, (...args) => write(level, args)]));
    return {
        ...logger,
        /** Copie des derniers messages, du plus ancien au plus récent : { level, message, time }. */
        getRecentLogs: () => entries.map((entry) => ({ ...entry })),
        clear: () => {
            entries.length = 0;
        },
    };
};

/** Journal par défaut, utilisé par le jeu. */
export const logger = createLogger();
export const getRecentLogs = () => logger.getRecentLogs();

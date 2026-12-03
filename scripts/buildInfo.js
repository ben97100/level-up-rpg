/**
 * Identifiant du build (D-91) : le commit git d'où vient le jeu, joint aux rapports de bug pour savoir quel code a
 * produit le bug (la version de package.json reste 0.0.0 tant que l'équipe n'a pas numéroté de version).
 * Lu une fois par vite.config.js et injecté dans le code (import.meta.env.VITE_APP_COMMIT).
 * « abc1234-dirty » : build fait avec des changements non commités ; « inconnu » : pas de git (archive sans .git).
 */
import { execFileSync } from 'node:child_process';

export const UNKNOWN_COMMIT = 'inconnu';

const runGit = (args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });

/** @param {(args: string[]) => string} [run] lance git et renvoie sa sortie (injectable pour les tests). */
export const gitCommit = (run = runGit) => {
    try {
        return run(['describe', '--always', '--dirty', '--abbrev=7', '--exclude=*']).trim() || UNKNOWN_COMMIT;
    } catch {
        return UNKNOWN_COMMIT;
    }
};

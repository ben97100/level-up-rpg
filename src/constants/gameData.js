/**
 * Point d'entrée historique des données du jeu (D-10).
 * Les données sont rangées par domaine dans les fichiers voisins ; ce fichier ne fait que les réexporter,
 * pour que les imports existants (`constants/gameData`) restent valables.
 * Pour une nouvelle donnée : l'ajouter dans le fichier de son domaine, puis la réexporter ici.
 */
export { BASE_ASSETS } from './baseAssets';
export { FRIENDLY_MOBS, HOSTILE_MOBS, CHEST_BLOCKS, SPECIAL_CHESTS, BOSS_MOBS, MINIBOSS_MOBS } from './mobs';
export { DIFFICULTY_CONTENT, DIFFICULTY_IMAGES } from './difficulty';
export { THEME_CONFIG, THEMES_LIST, BADGE_TIERS } from './themes';
export {
    READING_WORDS,
    FUNNY_LONG_WORDS,
    SPELLING_ITEMS,
    WRITING_WORD_INDEX,
    WRITING_DIFFICULTY_POOLS,
    HOMOPHONES,
} from './words';
export { SKILL_DATA } from './skills';

/**
 * Registre des règles de chaque mini-jeu (D-06 étape 6) : une fiche par jeu, en données pures.
 * Le reste du code lit ces fiches au lieu de tester le nom du jeu (`config.id === 'memory'`…).
 * Ajouter un jeu : une entrée ici (seules les règles qui changent de DEFAULT_RULES), son composant dans
 * src/components/skills/games/registry.jsx, sa carte dans SKILL_DATA. Voir docs/guides/AJOUTER_UN_JEU.md.
 */

/** Règles par défaut : un jeu de combat « normal » avec une question, comme Maths ou Écriture. */
export const DEFAULT_RULES = {
    mobKind: 'hostile', // mob affiché : 'hostile' (combat), 'friendly' (Memory) ou 'chest' (Nettoyage)
    mobField: null, // champ de la compétence qui garde le mob propre au jeu (sauvegarde)
    auraField: null, // champ qui garde l'aura de ce mob
    rerollExcludeField: null, // champ du mob à éviter au nouveau tirage (par défaut : mobField)
    instantDefeat: false, // mob vaincu en un seul coup
    exemptFromCycles: false, // pas de mini-boss, ni badge ni difficulté au boss (Nettoyage)
    hasEncounters: true, // mini-boss et boss (et leurs auras)
    damageFeedback: true, // chiffre de dégâts et sons de coup
    endsBattleOnWin: false, // une victoire termine le combat (Memory) au lieu de poser une autre question
    clearsSpokenText: false, // efface le texte entendu par le micro à chaque question (Lecture)
    listensToVoice: false, // réponse dite au micro (Lecture)
    wrongAnswerCostsHeart: false, // une erreur coûte un cœur, ou soigne le boss (Maths, Écriture, Patterns)
    fullBattleArea: false, // le jeu occupe toute la carte en combat (Memory)
    questionBox: true, // case de la question au-dessus du jeu
    skipButton: false, // bouton « Skip / Manual Success »
    battlePanel: true, // panneau « BATTLE » à côté de la carte en combat
    showsMobInBattle: true, // mob et PV visibles en combat
    showMobName: true, // nom du mob sous l'image, au carrousel
    difficultySelector: true, // sélecteur de difficulté au-dessus de la carte
    fixedChallenge: null, // question fixe (jeux sans question générée)
};

export const GAMES = {
    reading: {
        mobField: 'readingMob',
        auraField: 'readingMobAura',
        clearsSpokenText: true,
        listensToVoice: true,
        skipButton: true,
    },
    math: { mobField: 'mathMob', auraField: 'mathMobAura', wrongAnswerCostsHeart: true },
    writing: { mobField: 'writingMob', auraField: 'writingMobAura', wrongAnswerCostsHeart: true }, // D-68
    cleaning: {
        mobKind: 'chest',
        instantDefeat: true,
        exemptFromCycles: true,
        hasEncounters: false,
        battlePanel: false,
        difficultySelector: false,
    },
    memory: {
        mobKind: 'friendly',
        mobField: 'memoryMob',
        instantDefeat: true,
        hasEncounters: false,
        damageFeedback: false,
        endsBattleOnWin: true,
        fullBattleArea: true,
        questionBox: false,
        battlePanel: false,
        showsMobInBattle: false,
        showMobName: false,
        fixedChallenge: { type: 'memory', question: 'Find Pairs!', answer: 'WIN' },
    },
    patterns: {
        mobField: 'patternMob',
        auraField: 'patternMobAura',
        rerollExcludeField: 'currentMob',
        wrongAnswerCostsHeart: true, // D-62 : un mauvais axolotl coûte un cœur (« Retry » reste gratuit)
        questionBox: false,
        fixedChallenge: { type: 'patterns', question: 'Simon Says!', answer: 'WIN' },
    },
    trivia: {
        mobField: 'triviaMob',
        auraField: 'triviaMobAura',
        questionBox: false, // le jeu affiche lui-même la question et ses 4 réponses
        fixedChallenge: { type: 'trivia', question: 'Trivia!', answer: 'WIN' },
        countsForMastery: false, // ignoré par « Jack of All Trades » (src/constants/achievements.js) : ce succès ne change pas
    },
};

/** Victoire parfaite (Memory sans erreur, D-75) : comptée comme une victoire, et pour « Perfectionist ». */
export const PERFECT_WIN = 'WIN_PERFECT';

/** Fiche complète d'un jeu (jeu inconnu : règles par défaut). */
export const gameRules = (id) => ({ ...DEFAULT_RULES, ...GAMES[id] });

/** Question fixe d'un type de jeu, ou null. */
export const fixedChallengeFor = (type) =>
    Object.values(GAMES).find((game) => game.fixedChallenge?.type === type)?.fixedChallenge ?? null;

/**
 * Ce que la carte affiche selon la fiche du jeu et la situation.
 * @returns {{ hidesMob, showMobName, showDifficulty, listensToVoice }}
 *   hidesMob : en combat, ni mob ni PV (Memory) ; showDifficulty : à partir de la difficulté 2 débloquée.
 */
export const cardFlags = (rules, { isBattling, unlockedDifficulty }) => {
    const hidesMob = isBattling && !rules.showsMobInBattle;
    return {
        hidesMob,
        showMobName: rules.showMobName && !isBattling,
        showDifficulty: !hidesMob && rules.difficultySelector && unlockedDifficulty > 1,
        listensToVoice: rules.listensToVoice && isBattling,
    };
};

/**
 * Hook du combat en cours (D-05 étape 7, partie 1), extrait de App.jsx :
 * compétence en combat, difficulté du combat et question.
 * Les effets (sons, musique, micro) sont passés en paramètres : onStarted, onEnded.
 * Les coups (handleSuccessHit) restent dans App.jsx jusqu'à l'étape 8.
 */
import { useState } from 'react';
import { createChallenge, battleDifficultyFor } from '../../domain/challenges';
import { logger } from '../../services/logger';
import { LOCALES } from '../../i18n';
import { useLanguage } from '../../i18n/useT';

/**
 * @param {{ onStarted: (skillConfig) => void, onEnded: () => void, random?: () => number }} options
 */
export const useBattle = ({ onStarted, onEnded, random }) => {
    // D-23 : mots de la langue du joueur (aucun pour l'anglais : les mots par défaut).
    const { language } = useLanguage();
    const words = LOCALES[language]?.words;
    const [battlingSkillId, setBattlingSkillId] = useState(null);
    const [battleDifficulty, setBattleDifficulty] = useState(null);
    const [challengeData, setChallengeData] = useState(null);

    // La difficulté est fixée au début et gardée pour tout le combat.
    const startBattle = (skillConfig, skill) => {
        setBattlingSkillId(skillConfig.id);
        const difficulty = battleDifficultyFor(skill);
        setBattleDifficulty(difficulty);
        setChallengeData(createChallenge(skillConfig.challengeType, difficulty, random, words));
        onStarted(skillConfig);
    };

    // Le joueur quitte : tout est effacé.
    const endBattle = () => {
        logger.log('[Battle] Ending battle, cleaning up speech recognition');
        setBattlingSkillId(null);
        setBattleDifficulty(null);
        setChallengeData(null);
        onEnded();
    };

    // Question suivante, avec la difficulté du début du combat.
    const nextChallenge = (type, fallbackDifficulty) =>
        setChallengeData(createChallenge(type, battleDifficulty || fallbackDifficulty, random, words));

    // Mort du joueur : seule la compétence en combat est retirée (question et difficulté gardées, comme avant).
    const leaveBattle = () => setBattlingSkillId(null);

    // Memory gagné : compétence et difficulté retirées, question gardée (comme avant).
    const finishBattle = () => {
        setBattlingSkillId(null);
        setBattleDifficulty(null);
    };

    // D-69 : battleDifficulty est aussi donnée aux jeux sans question générée (Simon, Trivia).
    return {
        battlingSkillId,
        battleDifficulty,
        challengeData,
        startBattle,
        endBattle,
        nextChallenge,
        leaveBattle,
        finishBattle,
    };
};

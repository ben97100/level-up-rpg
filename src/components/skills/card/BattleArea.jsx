/**
 * Bas de la carte en combat (D-06 étape 6), extrait de SkillCard.jsx : le mini-jeu (seul, ou sous la case de la
 * question et au-dessus de « Skip », selon sa fiche), puis la barre d'XP.
 */
import XpBar from './XpBar';
import { useT } from '../../../i18n/useT';

const BattleArea = ({ rules, game, questionBox, onSkip, xp }) => {
    const t = useT();
    return (
        <div className="flex flex-col h-full animate-in slide-in-from-bottom-10 duration-300">
            {rules.fullBattleArea ? (
                game
            ) : (
                <div className="flex-1 flex flex-col items-center justify-center">
                    {rules.questionBox && questionBox}
                    {game}
                    {rules.skipButton && (
                        <button
                            onClick={onSkip}
                            className="mt-auto text-xs text-gray-500 underline hover:text-white self-center"
                        >
                            {t('card.skip')}
                        </button>
                    )}
                </div>
            )}
            <XpBar {...xp} />
        </div>
    );
};

export default BattleArea;

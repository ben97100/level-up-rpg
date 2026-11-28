/**
 * Bouton « Complete! » du mini-jeu Nettoyage (D-06 étape 4), extrait de SkillCard.jsx.
 * Il ouvre la vérification parentale (src/hooks/app/useParentalCheck.js).
 */
import { useT } from '../../../i18n/useT';
const CleaningGame = ({ onComplete }) => {
    const t = useT();
    return (
        <button
            onClick={onComplete}
            className="w-full bg-green-600 hover:bg-green-500 text-white text-3xl font-bold py-4 rounded shadow-[0_4px_0_#166534] active:shadow-none active:translate-y-[4px] transition-all"
        >
            {t('games.complete')}
        </button>
    );
};

export default CleaningGame;

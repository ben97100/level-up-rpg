/**
 * Sélecteur de difficulté au-dessus de la carte (D-06 étape 5), extrait de SkillCard.jsx :
 * − et + bornés entre 1 et la difficulté débloquée ; leur nom est traduit (accessibilité, lecteurs d'écran).
 */
import { Plus, Minus } from 'lucide-react';
import SafeImage from '../../ui/SafeImage';
import { difficultyImage } from '../../../domain/cardAppearance';
import { useT } from '../../../i18n/useT';

const STEP_BUTTON = 'bg-stone-700 text-white rounded p-1 border border-stone-500 hover:bg-stone-600';

const DifficultySelector = ({ difficulty, unlockedDifficulty, setDifficulty }) => {
    const t = useT();
    return (
        <div className="absolute -top-10 left-0 flex items-center gap-2 z-20">
            <button
                onClick={() => setDifficulty(Math.max(1, difficulty - 1))}
                className={STEP_BUTTON}
                aria-label={t('a11y.difficultyDown')}
                title={t('a11y.difficultyDown')}
            >
                <Minus size={16} />
            </button>
            <div className="relative">
                <SafeImage
                    src={difficultyImage(difficulty)}
                    alt={t('card.difficultyAlt', { level: difficulty })}
                    className="w-8 h-8 object-contain"
                />
                {/* Numéro de la difficulté, en bas à droite */}
                <span className="absolute -bottom-1 -right-1 bg-black/90 text-yellow-400 text-xs font-bold px-1 rounded border border-yellow-500/50 min-w-[16px] text-center">
                    {difficulty}
                </span>
            </div>
            <button
                onClick={() => setDifficulty(Math.min(unlockedDifficulty, difficulty + 1))}
                className={STEP_BUTTON}
                aria-label={t('a11y.difficultyUp')}
                title={t('a11y.difficultyUp')}
            >
                <Plus size={16} />
            </button>
        </div>
    );
};

export default DifficultySelector;

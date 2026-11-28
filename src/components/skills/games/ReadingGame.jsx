/** Bouton micro du mini-jeu Lecture (D-06 étape 4), extrait de SkillCard.jsx. Le micro : src/hooks/app/useVoice.js. */
import { Mic } from 'lucide-react';
import { useT } from '../../../i18n/useT';

const ReadingGame = ({ isListening, onMicClick }) => {
    const t = useT();
    return (
        <button
            onClick={onMicClick}
            className={`w-full text-center p-2 rounded border-2 transition-colors flex items-center justify-center gap-2 ${isListening ? 'border-red-500 bg-red-900/20' : 'border-gray-600 hover:bg-white/10'}`}
        >
            {isListening ? (
                <Mic className="inline animate-pulse text-red-500" />
            ) : (
                <>
                    <Mic className="inline text-gray-500" />
                    <span className="text-xs uppercase font-bold text-stone-400">{t('games.tapToSpeak')}</span>
                </>
            )}
        </button>
    );
};

export default ReadingGame;

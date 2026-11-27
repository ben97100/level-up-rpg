/**
 * Case de la question (D-06 étape 4), extraite de SkillCard.jsx, partagée par la Lecture, les Maths et l'Écriture :
 * le mot ou le calcul (Écriture : les images de l'objet), le texte entendu par le micro (Lecture),
 * tremblement rouge quand le mot dit est faux.
 */
import { Fragment } from 'react';
import SafeImage from '../../ui/SafeImage';
import { questionText } from '../../../domain/challenges';
import { useT } from '../../../i18n/useT';

// Écriture : une ou plusieurs images, séparées par « + ».
const ObjectImages = ({ images }) => (
    <div className="flex items-center justify-center gap-2">
        {images?.map((img, idx) => (
            <Fragment key={idx}>
                {idx > 0 && <span className="text-3xl text-yellow-400 font-bold">+</span>}
                <SafeImage src={img} className="w-24 h-24 object-contain animate-bob" />
            </Fragment>
        ))}
    </div>
);

// Le mot ou le calcul, dans une taille qui tient toujours dans la case.
const QuestionText = ({ challenge }) => (
    <span
        className="text-white font-bold tracking-wider px-2"
        style={{
            fontSize: 'clamp(1rem, 8vw, 2.5rem)',
            maxWidth: '100%',
            wordBreak: 'break-word',
            textAlign: 'center',
            lineHeight: '1.2',
        }}
    >
        {questionText(challenge)}
    </span>
);

const QuestionBox = ({ challengeType, challenge, isReadingWrong, spokenText, isListening }) => {
    const t = useT();
    return (
        <div
            className={`flex-1 bg-black/40 rounded border-2 flex items-center justify-center mb-3 p-2 relative overflow-hidden w-full ${isReadingWrong ? 'border-red-500 bg-red-900/30 animate-shake' : 'border-[#555]'}`}
        >
            {challengeType === 'writing' ? (
                <ObjectImages images={challenge?.images} />
            ) : (
                <QuestionText challenge={challenge} />
            )}
            {challengeType === 'reading' && (
                <div className={`absolute bottom-1 text-xs ${isReadingWrong ? 'text-red-400' : 'text-gray-400'}`}>
                    {spokenText || (isListening ? t('games.listening') : t('games.micOff'))}
                </div>
            )}
        </div>
    );
};

export default QuestionBox;

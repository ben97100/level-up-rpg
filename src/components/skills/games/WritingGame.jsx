/**
 * Champ de réponse du mini-jeu Écriture (D-06 étape 3), extrait de SkillCard.jsx :
 * une case par lettre, les espaces de la réponse laissent une case vide.
 * L'état vient de useAnswerInput (src/hooks/game/useAnswerInput.js).
 */
import { cleanWritingInput, withoutSpaces, writingSlots, LARGE_SLOTS_MAX } from '../../../domain/answers';

const slotColor = (isWrong, value, inputIndex) => {
    if (isWrong) return 'border-red-500 bg-red-900/30';
    return inputIndex < value.length ? 'border-green-500' : 'border-gray-600';
};

/** @param {{ answer: string, value: string, isWrong: boolean, inputRef: object, onSubmit: (typed, expected) => void }} props */
const WritingGame = ({ answer, value, isWrong, inputRef, onSubmit }) => {
    const expected = withoutSpaces(answer);
    const small = expected.length > LARGE_SLOTS_MAX;
    return (
        <div className="relative w-full flex justify-center">
            <input
                ref={inputRef}
                type="text"
                value={value}
                onChange={(e) => onSubmit(cleanWritingInput(e.target.value), expected)}
                className="absolute inset-0 opacity-0 cursor-pointer"
                autoFocus
                maxLength={expected.length}
                disabled={isWrong}
            />
            <div className={`flex gap-1 flex-wrap justify-center ${isWrong ? 'animate-shake' : ''}`}>
                {writingSlots(answer).map((slot) =>
                    slot.isSpace ? (
                        <div key={slot.key} className={`${small ? 'w-7' : 'w-10'}`}></div>
                    ) : (
                        <div
                            key={slot.key}
                            className={`${small ? 'w-7 h-9 text-lg' : 'w-10 h-12 text-2xl'} border-b-4 flex items-center justify-center font-mono font-bold text-white bg-black/20 rounded-t ${slotColor(isWrong, value, slot.inputIndex)}`}
                        >
                            {value[slot.inputIndex] || ''}
                        </div>
                    ),
                )}
            </div>
        </div>
    );
};

export default WritingGame;

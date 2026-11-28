/**
 * Champ de réponse du mini-jeu Maths (D-06 étape 3), extrait de SkillCard.jsx : une case par chiffre.
 * L'état vient de useAnswerInput (src/hooks/game/useAnswerInput.js).
 */
import { cleanMathInput } from '../../../domain/answers';

const boxColor = (isWrong, value, index) => {
    if (isWrong) return 'border-red-500 bg-red-900/30';
    return index < value.length ? 'border-green-500' : 'border-gray-600';
};

/** @param {{ answer: string|number, value: string, isWrong: boolean, inputRef: object, onSubmit: (typed, expected) => void }} props */
const MathGame = ({ answer, value, isWrong, inputRef, onSubmit }) => {
    const expected = String(answer);
    return (
        <div className="relative w-full flex justify-center">
            <input
                ref={inputRef}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={value}
                onChange={(e) => onSubmit(cleanMathInput(e.target.value), expected)}
                className="absolute inset-0 opacity-0 cursor-pointer"
                autoFocus
                maxLength={expected.length}
                disabled={isWrong}
            />
            <div className={`flex gap-2 ${isWrong ? 'animate-shake' : ''}`}>
                {expected.split('').map((char, i) => (
                    <div
                        key={i}
                        className={`w-10 h-12 border-b-4 flex items-center justify-center text-2xl font-mono font-bold text-white bg-black/20 rounded-t ${boxColor(isWrong, value, i)}`}
                    >
                        {value[i] || ''}
                    </div>
                ))}
            </div>
        </div>
    );
};

export default MathGame;

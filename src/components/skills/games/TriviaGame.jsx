/**
 * Affichage du mini-jeu Trivia (D-43) : la question et ses 4 réponses, en texte (jamais en HTML).
 * L'état vient de useTriviaGame (src/hooks/game/useTriviaGame.js). La source des questions de l'API (Open Trivia DB,
 * CC BY-SA 4.0) est citée quand la question vient de l'API.
 */
import { useT } from '../../../i18n/useT';

const answerClass = (game, answer) => {
    if (answer === game.correctChoice) return 'bg-green-700 border-green-400';
    if (game.wrongChoices.includes(answer)) return 'bg-red-900/60 border-red-500 opacity-60 line-through';
    return 'bg-stone-700 border-stone-500 hover:bg-stone-600';
};

/** @param {{ question: { question: string, answers: string[], source?: string }, game: ReturnType<typeof import('../../../hooks/game/useTriviaGame').useTriviaGame> }} props */
const TriviaGame = ({ question, game }) => {
    const t = useT();
    return (
        <div className="w-full flex flex-col gap-2">
            <p className="text-white text-center text-base font-bold leading-tight px-1">{question.question}</p>
            <div className="flex flex-col gap-1.5">
                {question.answers.map((answer) => (
                    <button
                        key={answer}
                        type="button"
                        onClick={() => game.choose(answer)}
                        disabled={game.locked || game.wrongChoices.includes(answer)}
                        className={`w-full text-left text-white text-sm font-bold rounded border-2 px-2 py-1.5 transition-colors ${answerClass(game, answer)}`}
                    >
                        {answer}
                    </button>
                ))}
            </div>
            {question.source === 'api' && (
                <p className="text-[10px] text-gray-400 text-center">{t('games.triviaCredit')}</p>
            )}
        </div>
    );
};

export default TriviaGame;

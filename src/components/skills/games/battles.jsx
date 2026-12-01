/**
 * Composants de mini-jeu affichés en combat (D-06 étape 6), un par jeu, rangés dans registry.js.
 * Tous reçoivent les mêmes props et appellent eux-mêmes leur hook (état créé à l'entrée en combat,
 * effacé à la sortie). Les règles de chaque jeu sont dans src/domain/games.js.
 *
 * Props communes : { config, rules, challenge, difficulty, battleDifficulty, isBattling, isListening, themeData,
 *   onMathSubmit, onMicClick, onComplete, sounds: { click, match, mismatch, note } }
 * battleDifficulty (D-69) : difficulté du combat (+1 contre un mini-boss), null hors combat.
 */
import { useState } from 'react';
import { memorySettings } from '../../../domain/memory';
import { PERFECT_WIN } from '../../../domain/games';
import { useMemoryGame } from '../../../hooks/game/useMemoryGame';
import { useSimonGame } from '../../../hooks/game/useSimonGame';
import { useAnswerInput } from '../../../hooks/game/useAnswerInput';
import { useTriviaGame } from '../../../hooks/game/useTriviaGame';
import { useLanguage } from '../../../i18n/useT';
import { triviaPool } from '../../../services/triviaPool';
import MemoryGame from './MemoryGame';
import SimonGame from './SimonGame';
import MathGame from './MathGame';
import WritingGame from './WritingGame';
import ReadingGame from './ReadingGame';
import { fileForTheme } from '../../../themes/themeFiles';
import { themeIdOf } from '../../../hooks/game/useCardTexts';
import CleaningGame from './CleaningGame';
import TriviaGame from './TriviaGame';

export const MemoryBattle = ({ difficulty, isBattling, onMathSubmit, sounds, themeData }) => {
    const { pairs, gridCols } = memorySettings(difficulty);
    const game = useMemoryGame({
        enabled: true,
        isBattling,
        pairs,
        onWin: (perfect) => onMathSubmit(perfect ? PERFECT_WIN : 'WIN'), // D-75
        onFlip: sounds.click,
        onMatch: sounds.match,
        onMismatch: sounds.mismatch,
    });
    // D-39 : dos des cartes fourni par le thème, sinon celui d'origine.
    const cardBack = fileForTheme(themeIdOf(themeData), 'dos-de-carte', themeData.assets.cardBack);
    return <MemoryGame game={game} gridCols={gridCols} cardBack={cardBack} />;
};

// Mauvais axolotl : son « raté » + cœur perdu (boss soigné) si la fiche du jeu le dit (D-62). « Retry » : gratuit.
// D-69 : difficulté du combat (+1 contre un mini-boss), sinon celle de la carte.
export const SimonBattle = ({ difficulty, battleDifficulty, isBattling, onMathSubmit, sounds, rules }) => {
    const game = useSimonGame({
        enabled: true,
        isBattling,
        difficulty: battleDifficulty ?? difficulty,
        playNote: sounds.note,
        onWin: () => onMathSubmit('WIN'),
        onMatch: sounds.match,
        onMismatch: () => {
            sounds.mismatch();
            if (rules.wrongAnswerCostsHeart) onMathSubmit('WRONG');
        },
    });
    return <SimonGame game={game} />;
};

// Réponse tapée au clavier : erreur = son « raté » (+ cœur perdu si la fiche du jeu le dit).
const useTypedAnswer = ({ challenge, onMathSubmit, sounds, rules }) =>
    useAnswerInput({
        challenge,
        onCorrect: (value) => onMathSubmit(value),
        onWrong: () => {
            sounds.mismatch();
            if (rules.wrongAnswerCostsHeart) onMathSubmit('WRONG');
        },
    });

export const MathBattle = (props) => {
    const { value, isWrong, inputRef, submit } = useTypedAnswer(props);
    return (
        <MathGame
            answer={props.challenge?.answer}
            value={value}
            isWrong={isWrong}
            inputRef={inputRef}
            onSubmit={submit}
        />
    );
};

export const WritingBattle = (props) => {
    const { value, isWrong, inputRef, submit } = useTypedAnswer(props);
    return (
        <WritingGame
            answer={props.challenge?.answer}
            value={value}
            isWrong={isWrong}
            inputRef={inputRef}
            onSubmit={submit}
        />
    );
};

export const ReadingBattle = ({ isListening, onMicClick }) => (
    <ReadingGame isListening={isListening} onMicClick={onMicClick} />
);

export const CleaningBattle = ({ onComplete }) => <CleaningGame onComplete={onComplete} />;

// Un tour de trivia : recréé à chaque question (clé = texte de la question), donc son état repart de zéro.
const TriviaRound = ({ question, onMathSubmit, sounds }) => {
    const game = useTriviaGame({
        question,
        onWin: () => onMathSubmit('WIN'),
        onWrong: () => onMathSubmit('WRONG'),
        onMatch: sounds.match,
        onMismatch: sounds.mismatch,
    });
    return <TriviaGame question={question} game={game} />;
};

// La question vient de la réserve (src/services/triviaPool.js, D-43) : donnée tout de suite, dans la langue du joueur.
// La suivante est tirée à chaque bonne réponse. Un nouveau combat recrée le composant, donc une nouvelle question.
// D-65 : chaque tour a son numéro (clé), même si la réserve redonne la même question : le tour repart de zéro.
// D-69 : difficulté du combat (+1 contre un mini-boss), sinon celle de la carte.
export const TriviaBattle = ({ difficulty, battleDifficulty, onMathSubmit, sounds, pool = triviaPool }) => {
    const { language } = useLanguage();
    const level = battleDifficulty ?? difficulty;
    const [round, setRound] = useState(() => ({ number: 0, question: pool.next({ difficulty: level, language }) }));
    const win = (value) => {
        onMathSubmit(value);
        if (value === 'WIN')
            setRound((previous) => ({
                number: previous.number + 1,
                question: pool.next({ difficulty: level, language }),
            }));
    };
    return <TriviaRound key={round.number} question={round.question} onMathSubmit={win} sounds={sounds} />;
};

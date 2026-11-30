/**
 * Affichage du mini-jeu Simon / Patterns (D-06 étape 2), extrait de SkillCard.jsx :
 * compteur de manches, cercle d'axolotls, « Game Over » et « Retry ».
 * L'état et les règles viennent de useSimonGame (src/hooks/game/useSimonGame.js).
 */
import SafeImage from '../../ui/SafeImage';
import { BASE_ASSETS } from '../../../constants/gameData';
import { axolotlPosition } from '../../../domain/simon';
import { useT } from '../../../i18n/useT';

const Axolotl = ({ color, position, isLit, isShowingSequence, onClick }) => (
    <div
        onClick={onClick}
        className={`absolute w-[80px] h-[80px] cursor-pointer transition-all duration-200 rounded-full p-1 ${isLit ? 'scale-125 ring-4 ring-yellow-400 brightness-150 z-10' : 'hover:scale-110'} ${isShowingSequence ? 'pointer-events-none' : ''}`}
        style={{ left: position.x, top: position.y }}
    >
        <SafeImage
            src={BASE_ASSETS.axolotls[color]}
            alt={color}
            className="w-full h-full object-contain drop-shadow-lg"
        />
        <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 text-[10px] text-white bg-black/60 px-1 rounded">
            {color}
        </span>
    </div>
);

const GameOver = ({ rounds, onRetry }) => {
    const t = useT();
    return (
        <div className="flex flex-col items-center gap-3">
            <div className="text-red-400 text-lg font-bold animate-pulse">{t('simon.gameOver', { rounds })}</div>
            <button
                onClick={onRetry}
                className="bg-blue-600 hover:bg-blue-500 text-white text-xl font-bold py-3 px-6 rounded shadow-[0_4px_0_#1e40af] active:shadow-none active:translate-y-[4px] transition-all"
            >
                {t('simon.retry')}
            </button>
        </div>
    );
};

/** @param {{ game: ReturnType<typeof import('../../../hooks/game/useSimonGame').useSimonGame> }} props */
const SimonGame = ({ game }) => {
    const t = useT();
    return (
        <div className="w-full flex flex-col items-center gap-1">
            {/* Round counter */}
            <div className="text-white text-lg font-bold py-1">
                {t('simon.round', { round: game.completedRounds })}{' '}
                {game.isShowingSequence && <span className="text-yellow-400 animate-pulse">{t('simon.watch')}</span>}
                {!game.isShowingSequence && game.isActive && (
                    <span className="text-green-400">{t('simon.yourTurn')}</span>
                )}
            </div>
            {/* Axolotls en cercle, selon la difficulté */}
            <div className="relative w-[240px] h-[240px]">
                {game.colors.map((color, index) => (
                    <Axolotl
                        key={color}
                        color={color}
                        position={axolotlPosition(index, game.colors.length)}
                        isLit={game.litAxolotl === color}
                        isShowingSequence={game.isShowingSequence}
                        onClick={() => game.clickAxolotl(color)}
                    />
                ))}
            </div>
            {/* D-63 : aussi après une erreur dès la manche 0 */}
            {game.isGameOver && <GameOver rounds={game.completedRounds} onRetry={game.startGame} />}
        </div>
    );
};

export default SimonGame;

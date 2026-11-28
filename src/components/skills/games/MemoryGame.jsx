/**
 * Grille du mini-jeu Memory (D-06 étape 1), extraite de SkillCard.jsx.
 * Affichage seulement : l'état et les règles viennent de useMemoryGame (src/hooks/game/useMemoryGame.js).
 */
import SafeImage from '../../ui/SafeImage';

const MemoryCard = ({ card, isFlipped, isShaking, cardBack, onClick }) => (
    <div
        onClick={onClick}
        className={`w-full aspect-[2/3] cursor-pointer transition-all duration-300 perspective-1000 relative transform-style-3d ${isFlipped ? 'rotate-y-180' : ''} ${isShaking ? 'animate-shake-flipped border-red-500' : ''}`}
    >
        <div className="absolute inset-0 backface-hidden w-full h-full" style={{ backfaceVisibility: 'hidden' }}>
            <SafeImage src={cardBack} className="w-full h-full object-cover rounded border border-stone-600" />
        </div>
        <div
            className="absolute inset-0 backface-hidden w-full h-full rotate-y-180 bg-slate-800 rounded border border-white/20 flex items-center justify-center"
            style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
        >
            <SafeImage src={card.img} className="w-full h-full object-contain p-1" />
        </div>
    </div>
);

/**
 * @param {{ game: { cards, flippedIndices, matchedPairs, mismatchShake, flipCard }, gridCols: number, cardBack: string }} props
 */
const MemoryGame = ({ game, gridCols, cardBack }) => (
    <div
        className={`flex-1 grid gap-2 bg-black/20 p-2 rounded items-center`}
        style={{ gridTemplateColumns: `repeat(${gridCols}, 1fr)` }}
    >
        {game.cards.map((card, index) => {
            const isFlipped = game.flippedIndices.includes(index);
            // Paire trouvée : la carte laisse une case vide
            if (game.matchedPairs.includes(card.color))
                return <div key={card.id} className="w-full aspect-[2/3]"></div>;
            return (
                <MemoryCard
                    key={card.id}
                    card={card}
                    isFlipped={isFlipped}
                    isShaking={game.mismatchShake && isFlipped}
                    cardBack={cardBack}
                    onClick={() => game.flipCard(index)}
                />
            );
        })}
    </div>
);

export default MemoryGame;

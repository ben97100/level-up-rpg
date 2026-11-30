/**
 * Carrousel des cartes de compétences : zone de glisser (souris et doigt) et cartes.
 * D-05 étape 11 : extrait de App.jsx. Position des cartes : src/domain/cards.js ;
 * glisser : src/hooks/game/useCarousel.js.
 */
import SkillCard from '../skills/SkillCard';
import { SKILL_DATA } from '../../constants/gameData';
import { getMobForSkill } from '../../domain/gameUtils';
import { visibleItems } from '../../domain/carousel';
import { cardStyle, auraForSkill } from '../../domain/cards';

const MAX_DIFFICULTY = 7;
const LEVELS_PER_DIFFICULTY = 20;

/**
 * @param {{ carousel: object, game: object }} props
 *   game : skills, themeData, battlingSkillId, challengeData, voice, damageNumbers, bossHealing,
 *   selectedBorder, borderColor, startBattle, endBattle, handleSuccessHit, setSkillDifficulty.
 */
const CarouselCard = ({ item, carousel, game }) => {
    const skill = game.skills[item.id];
    const isBattling = item.offset === 0 && game.battlingSkillId === item.id;
    return (
        <div
            className="absolute transition-all duration-500 ease-out"
            style={cardStyle(item.offset, { isBattling, locked: Boolean(game.battlingSkillId) })}
            onClick={() => carousel.clickCard(item.offset)}
        >
            <SkillCard
                config={item}
                data={skill}
                themeData={game.themeData}
                isCenter={item.offset === 0}
                isBattling={isBattling}
                mobName={getMobForSkill(item, skill)}
                mobAura={auraForSkill(item, skill)}
                challenge={game.challengeData}
                isListening={game.voice.isListening}
                spokenText={game.voice.spokenText}
                damageNumbers={game.damageNumbers.filter((d) => d.skillId === item.id)}
                onStartBattle={() => game.startBattle(item.id)}
                onEndBattle={game.endBattle}
                onMathSubmit={(val) => game.handleSuccessHit(item.id, val)}
                onMicClick={() => game.voice.toggleMic(item.id)}
                difficulty={skill.difficulty || 1}
                battleDifficulty={isBattling ? game.battleDifficulty : null}
                setDifficulty={(newDiff) => game.setSkillDifficulty(item.id, newDiff)}
                unlockedDifficulty={Math.min(MAX_DIFFICULTY, Math.floor(skill.level / LEVELS_PER_DIFFICULTY) + 1)}
                selectedBorder={game.selectedBorder}
                borderColor={game.borderColor}
                bossHealing={game.bossHealing === item.id}
            />
        </div>
    );
};

const SkillCarousel = ({ carousel, game }) => {
    const battling = Boolean(game.battlingSkillId);
    return (
        <div
            className={`relative w-full flex items-center justify-center perspective-1000 h-[650px] mb-12 ${battling ? 'z-50' : ''}`}
            style={{ cursor: battling ? 'default' : carousel.isDragging ? 'grabbing' : 'grab' }}
            onMouseDown={(e) => carousel.dragStart(e.clientX)}
            onMouseMove={(e) => carousel.dragMove(e.clientX)}
            onMouseUp={carousel.dragEnd}
            onMouseLeave={carousel.dragEnd}
            onTouchStart={(e) => carousel.dragStart(e.touches[0].clientX)}
            onTouchMove={(e) => {
                e.preventDefault();
                carousel.dragMove(e.touches[0].clientX);
            }}
            onTouchEnd={carousel.dragEnd}
        >
            {visibleItems(carousel.selectedIndex, SKILL_DATA).map((item) => (
                <CarouselCard key={item.key} item={item} carousel={carousel} game={game} />
            ))}
        </div>
    );
};

export default SkillCarousel;

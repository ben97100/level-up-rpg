/**
 * Carte d'une compétence : au carrousel (bouton de combat) ou en combat (mini-jeu).
 * D-06 : chaque mini-jeu a son composant (games/), la carte ses morceaux (card/), les règles sont dans src/domain/.
 */
import { useCallback } from 'react';
import ParentalVerificationModal from '../ui/ParentalVerificationModal';
import { BASE_ASSETS } from '../../constants/gameData';
import { playClick, getSfxVolume } from '../../utils/soundManager';
import { defaultAudioPlayer } from '../../utils/audioPlayer';
import { memorySettings } from '../../domain/memory';
import { axolotlNoteFile } from '../../domain/simon';
import {
    PRESTIGE_LEVEL,
    levelStyle,
    borderEffect,
    mobImage,
    mobNameWithAura,
    hpPercent,
    xpProgress,
} from '../../domain/cardAppearance';
import { useMemoryGame } from '../../hooks/useMemoryGame';
import { useSimonGame } from '../../hooks/useSimonGame';
import { useHitFlash, useReadingWrongFlash } from '../../hooks/useCardFeedback';
import { useAnswerInput } from '../../hooks/useAnswerInput';
import { useParentalCheck } from '../../hooks/useParentalCheck';
import MemoryGame from './games/MemoryGame';
import SimonGame from './games/SimonGame';
import MathGame from './games/MathGame';
import WritingGame from './games/WritingGame';
import QuestionBox from './games/QuestionBox';
import ReadingGame from './games/ReadingGame';
import CleaningGame from './games/CleaningGame';
import CardTop from './card/CardTop';
import CardMob from './card/CardMob';
import HpBar from './card/HpBar';
import XpBar from './card/XpBar';
import BattleFrame from './card/BattleFrame';
import BattleInfoPanel from './card/BattleInfoPanel';
import DifficultySelector from './card/DifficultySelector';
import StartPanel from './card/StartPanel';

const SkillCard = ({
    config,
    data,
    themeData,
    isCenter,
    isBattling,
    mobName,
    mobAura,
    challenge,
    isListening,
    spokenText,
    damageNumbers,
    onStartBattle,
    onEndBattle,
    onMathSubmit,
    onMicClick,
    difficulty,
    setDifficulty,
    unlockedDifficulty,
    selectedBorder,
    borderColor,
    bossHealing,
    audioPlayer = defaultAudioPlayer, // D-14 : lecteur de sons injectable (src/utils/audioPlayer.js)
}) => {
    // D-06 étape 3 : champ de réponse de Maths et d'Écriture (src/hooks/useAnswerInput.js).
    // Erreur en Maths : son + « WRONG » (cœur perdu) ; en Écriture : son seulement (comme avant).
    const {
        value: answerValue,
        isWrong,
        inputRef,
        submit: submitAnswer,
    } = useAnswerInput({
        challenge,
        onCorrect: (value) => onMathSubmit(value),
        onWrong: () => {
            playMismatch();
            if (config.challengeType === 'math') onMathSubmit('WRONG');
        },
    });
    // D-06 : effets visuels sans setState dans un effet (src/hooks/useCardFeedback.js)
    const isHit = useHitFlash(damageNumbers.length);
    const isReadingWrong = useReadingWrongFlash({
        enabled: config.challengeType === 'reading' && isBattling,
        spokenText,
        answer: challenge?.answer,
    });
    // D-06 étape 4 : vérification parentale du Nettoyage (src/hooks/useParentalCheck.js)
    const parental = useParentalCheck({ onConfirm: () => onMathSubmit(challenge?.answer) });
    // Play a sound effect at the current SFX volume (D-14: through the injected audio player)
    const playSfx = (src) => audioPlayer.play(src, getSfxVolume());

    // Note de l'axolotl (Simon), avec repli sur le clic si la note manque ou ne se charge pas
    const playAxolotlNote = useCallback(
        (color) => {
            const file = axolotlNoteFile(color);
            if (file) audioPlayer.play(file, getSfxVolume(), { onError: playClick });
            else playClick();
        },
        [audioPlayer],
    );

    // D-06 étape 5 : apparence de la carte (src/domain/cardAppearance.js)
    const { textColor: levelTextColor, borderClass } = levelStyle(data.level);
    const { effectClass, style: borderStyle } = borderEffect({ isCenter, selectedBorder, borderColor });
    const skillName = (themeData.skills[config.id] || {}).name || config.name;
    const { src: mobSrc, displayName: displayMobName } = mobImage({ skillId: config.id, mobName, themeData });
    const displayMobNameWithAura = mobNameWithAura(displayMobName, mobAura, isBattling);

    // Helper function to play mismatch sound with proper volume
    const playMismatch = () => playSfx(BASE_ASSETS.audio.mismatch);

    // D-06 étape 1 : Memory (réglages et cartes : src/domain/memory.js ; état : src/hooks/useMemoryGame.js)
    const { pairs: memoryPairs, gridCols: memoryGridCols } = memorySettings(difficulty);
    const memoryGame = useMemoryGame({
        enabled: config.id === 'memory',
        isBattling,
        pairs: memoryPairs,
        onWin: () => onMathSubmit('WIN'),
        onFlip: playClick,
        onMatch: () => playSfx(BASE_ASSETS.audio.match),
        onMismatch: playMismatch,
    });

    // D-06 étape 2 : Simon / Patterns (règles : src/domain/simon.js ; état : src/hooks/useSimonGame.js)
    const simonGame = useSimonGame({
        enabled: config.id === 'patterns',
        isBattling,
        difficulty,
        playNote: playAxolotlNote,
        onWin: (damage) => onMathSubmit('WIN', damage),
        onMatch: () => playSfx(BASE_ASSETS.audio.match),
        onMismatch: playMismatch,
    });

    const isMemoryBattle = config.id === 'memory' && isBattling;
    const isBattlingCenter = isBattling && isCenter;

    const cardContent = (
        <div
            className={`bg-[#2b2b2b] border-4 rounded-lg overflow-visible flex flex-col transition-all duration-500 ${isCenter ? `${effectClass} ${!effectClass ? borderClass : ''}` : 'border-stone-700'} w-[300px] h-[600px] ${!isBattlingCenter ? 'relative' : ''}`}
            style={isCenter ? borderStyle : {}}
        >
            {isCenter && data.level >= PRESTIGE_LEVEL && (
                <div className="gem-socket">
                    <div className="gem-stone" style={{}}></div>
                </div>
            )}
            <CardTop
                className={
                    isMemoryBattle
                        ? 'hidden'
                        : 'h-[55%] relative flex items-center justify-center overflow-hidden rounded-t-sm'
                }
                colorStyle={config.colorStyle}
                isBattling={isBattling}
                skillName={skillName}
                fantasyName={config.fantasyName}
                level={data.level}
                levelTextColor={levelTextColor}
                showMob={!isMemoryBattle}
                mob={
                    <CardMob
                        mobSrc={mobSrc}
                        displayName={displayMobName}
                        displayNameWithAura={displayMobNameWithAura}
                        mobAura={mobAura}
                        isHit={isHit}
                        bossHealing={bossHealing}
                        damageNumbers={damageNumbers}
                    />
                }
                showMobName={config.id !== 'memory' && !isBattling}
                mobName={displayMobName}
            />
            {!isMemoryBattle && <HpBar percent={hpPercent(data)} />}
            <div
                className={
                    isMemoryBattle
                        ? 'h-full bg-[#3a3a3a] p-4 flex flex-col relative rounded-lg'
                        : 'flex-1 bg-[#3a3a3a] p-4 flex flex-col relative rounded-b-sm'
                }
            >
                {isBattling ? (
                    <div className="flex flex-col h-full animate-in slide-in-from-bottom-10 duration-300">
                        {config.id === 'memory' ? (
                            <MemoryGame
                                game={memoryGame}
                                gridCols={memoryGridCols}
                                cardBack={themeData.assets.cardBack}
                            />
                        ) : (
                            <div className="flex-1 flex flex-col items-center justify-center">
                                {config.id === 'patterns' ? (
                                    <SimonGame game={simonGame} />
                                ) : (
                                    <>
                                        <QuestionBox
                                            challengeType={config.challengeType}
                                            challenge={challenge}
                                            isReadingWrong={isReadingWrong}
                                            spokenText={spokenText}
                                            isListening={isListening}
                                        />
                                        {config.challengeType === 'math' && (
                                            <MathGame
                                                answer={challenge?.answer}
                                                value={answerValue}
                                                isWrong={isWrong}
                                                inputRef={inputRef}
                                                onSubmit={submitAnswer}
                                            />
                                        )}
                                        {config.challengeType === 'writing' && (
                                            <WritingGame
                                                answer={challenge?.answer}
                                                value={answerValue}
                                                isWrong={isWrong}
                                                inputRef={inputRef}
                                                onSubmit={submitAnswer}
                                            />
                                        )}
                                        {config.challengeType === 'reading' && (
                                            <ReadingGame isListening={isListening} onMicClick={onMicClick} />
                                        )}
                                        {config.challengeType === 'cleaning' && (
                                            <CleaningGame onComplete={parental.open} />
                                        )}
                                        {config.challengeType !== 'cleaning' &&
                                            config.challengeType !== 'writing' &&
                                            config.challengeType !== 'math' && (
                                                <button
                                                    onClick={() => onMathSubmit(challenge?.answer)}
                                                    className="mt-auto text-xs text-gray-500 underline hover:text-white self-center"
                                                >
                                                    Skip / Manual Success
                                                </button>
                                            )}
                                    </>
                                )}
                            </div>
                        )}
                        <XpBar xp={data.xp} {...xpProgress(difficulty, data.level, data.xp)} />
                    </div>
                ) : (
                    <StartPanel config={config} onStartBattle={onStartBattle} />
                )}
            </div>
        </div>
    );

    const parentalModal = (
        <ParentalVerificationModal isOpen={parental.isOpen} onClose={parental.close} onVerified={parental.verified} />
    );

    if (isBattlingCenter) {
        // Panneau « BATTLE » : pas pour Memory ni pour le Nettoyage
        const sidePanel = !['memory', 'cleaning'].includes(config.id) && (
            <BattleInfoPanel
                targetName={displayMobNameWithAura}
                skillName={skillName}
                level={data.level}
                levelTextColor={levelTextColor}
                quest={config.taskDescription}
                fantasyName={config.fantasyName}
            />
        );
        return (
            <>
                <BattleFrame onEndBattle={onEndBattle} sidePanel={sidePanel}>
                    {cardContent}
                </BattleFrame>
                {parentalModal}
            </>
        );
    }

    // Sélecteur de difficulté : caché pour le Nettoyage et tant que la difficulté 2 n'est pas débloquée
    const showDifficulty = !isMemoryBattle && config.id !== 'cleaning' && unlockedDifficulty > 1;
    return (
        <div className="relative">
            {showDifficulty && (
                <DifficultySelector
                    difficulty={difficulty}
                    unlockedDifficulty={unlockedDifficulty}
                    setDifficulty={setDifficulty}
                />
            )}
            {cardContent}
            {parentalModal}
        </div>
    );
};

export default SkillCard;

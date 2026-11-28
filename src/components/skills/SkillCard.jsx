/**
 * Carte d'une compétence : au carrousel (bouton de combat) ou en combat (mini-jeu).
 * D-06 : les règles de chaque jeu sont dans src/domain/games.js, son composant dans games/registry.js,
 * les morceaux de la carte dans card/, l'apparence dans src/domain/cardAppearance.js.
 */
import ParentalVerificationModal from '../ui/ParentalVerificationModal';
import { gameRules, cardFlags } from '../../domain/games';
import { cardLook, xpProgress } from '../../domain/cardAppearance';
import { useHitFlash, useReadingWrongFlash } from '../../hooks/game/useCardFeedback';
import { useParentalCheck } from '../../hooks/app/useParentalCheck';
import { useCardSounds } from '../../hooks/game/useCardSounds';
import { useCardTexts, themeIdOf } from '../../hooks/game/useCardTexts';
import { mobImageForTheme } from '../../themes/themeFiles';
import GameSlot from './games/GameSlot';
import QuestionBox from './games/QuestionBox';
import CardFace from './card/CardFace';
import CardMob from './card/CardMob';
import BattleArea from './card/BattleArea';
import BattleFrame from './card/BattleFrame';
import BattleInfoPanel from './card/BattleInfoPanel';
import DifficultySelector from './card/DifficultySelector';
import StartPanel from './card/StartPanel';

/**
 * Props : config, data, themeData, isCenter, isBattling, mobName, mobAura, challenge, isListening, spokenText,
 * damageNumbers, onStartBattle, onEndBattle, onMathSubmit, onMicClick, difficulty, setDifficulty,
 * unlockedDifficulty, selectedBorder, borderColor, bossHealing ;
 * injectables : audioPlayer (D-14, lecteur de sons), gameComponents (D-06, composants des mini-jeux).
 */
const SkillCard = (props) => {
    const { config, data, isBattling, onMathSubmit } = props;
    const answer = props.challenge?.answer;
    const rules = gameRules(config.id);
    const flags = cardFlags(rules, props);
    const sounds = useCardSounds(props.audioPlayer);
    const isHit = useHitFlash(props.damageNumbers.length);
    const isReadingWrong = useReadingWrongFlash({
        enabled: flags.listensToVoice,
        spokenText: props.spokenText,
        answer,
    });
    const parental = useParentalCheck({ onConfirm: () => onMathSubmit(answer) });
    // Textes dans la langue du joueur (D-23) : la carte et le combat reçoivent la config et l'apparence traduites.
    const themeId = themeIdOf(props.themeData);
    const baseLook = cardLook({ ...props, themeMob: (mobName) => mobImageForTheme(themeId, mobName) }); // D-39
    const texts = useCardTexts({ ...props, look: baseLook });
    const look = {
        ...baseLook,
        skillName: texts.skillName,
        mobName: texts.mobName,
        mobNameWithAura: texts.mobNameWithAura,
    };
    const { fantasyName, actionName, taskDescription } = texts;
    const shown = { ...props, config: { ...config, fantasyName, actionName, taskDescription } };

    const face = (
        <CardFace
            look={look}
            config={shown.config}
            data={data}
            isBattling={isBattling}
            hidesMob={flags.hidesMob}
            showMobName={flags.showMobName}
            mob={<CardMob {...cardMobProps(props, look, isHit)} />}
        >
            {isBattling ? (
                <BattleArea
                    rules={rules}
                    game={<GameSlot {...props} rules={rules} onComplete={parental.open} sounds={sounds} />}
                    questionBox={<QuestionBox {...questionBoxProps(props, isReadingWrong)} />}
                    onSkip={() => onMathSubmit(answer)}
                    xp={{ xp: data.xp, ...xpProgress(props.difficulty, data.level, data.xp) }}
                />
            ) : (
                <StartPanel config={shown.config} onStartBattle={props.onStartBattle} />
            )}
        </CardFace>
    );
    const parentalModal = (
        <ParentalVerificationModal isOpen={parental.isOpen} onClose={parental.close} onVerified={parental.verified} />
    );

    if (isBattling && props.isCenter) return <BattleCard {...{ props: shown, rules, look, face, parentalModal }} />;
    return (
        <div className="relative">
            {flags.showDifficulty && <DifficultySelector {...props} />}
            {face}
            {parentalModal}
        </div>
    );
};

const cardMobProps = (props, look, isHit) => ({
    mobSrc: look.mobSrc,
    displayName: look.mobName,
    displayNameWithAura: look.mobNameWithAura,
    mobAura: props.mobAura,
    isHit,
    bossHealing: props.bossHealing,
    damageNumbers: props.damageNumbers,
});

const questionBoxProps = (props, isReadingWrong) => ({
    challengeType: props.config.challengeType,
    challenge: props.challenge,
    isReadingWrong,
    spokenText: props.spokenText,
    isListening: props.isListening,
});

// Carte du centre en combat : agrandie dans un portail, avec le panneau « BATTLE » si la fiche du jeu le prévoit.
const BattleCard = ({ props, rules, look, face, parentalModal }) => (
    <>
        <BattleFrame
            onEndBattle={props.onEndBattle}
            sidePanel={
                rules.battlePanel && (
                    <BattleInfoPanel
                        targetName={look.mobNameWithAura}
                        skillName={look.skillName}
                        level={props.data.level}
                        levelTextColor={look.levelTextColor}
                        quest={props.config.taskDescription}
                        fantasyName={props.config.fantasyName}
                    />
                )
            }
        >
            {face}
        </BattleFrame>
        {parentalModal}
    </>
);

export default SkillCard;

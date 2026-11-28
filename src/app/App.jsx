import { useState } from 'react';

// Composants
import GlobalStyles from '../components/ui/GlobalStyles';
import PhantomEvent from '../components/app/PhantomEvent';
import GameMenus from '../components/app/GameMenus';
import BattleBackdrop from '../components/app/BattleBackdrop';
import MainScreen from '../components/app/MainScreen';
import Overlays from '../components/app/Overlays';

// Utils & Constants
import { THEME_CONFIG, SKILL_DATA } from '../constants/gameData';
import { playActionCardLeft, playActionCardRight, playClick, setSoundTheme } from '../services/soundManager';
import { fileForTheme } from '../themes/themeFiles';
import { defaultSaves as saves } from '../services/saveRepository';
import { summarizeSkills, profileSummaryFromSave } from '../domain/skills';
import { useCarousel } from '../hooks/game/useCarousel';
import { useGameState } from '../hooks/app/useGameState';
import { useProfiles } from '../hooks/app/useProfiles';
import { useBattle } from '../hooks/game/useBattle';
import { useHits } from '../hooks/game/useHits';
import { useVoice } from '../hooks/app/useVoice';
import { applyParentPrivileges } from '../domain/profiles';
import { gameRules } from '../domain/games';
import { useAchievementToast } from '../hooks/app/useAchievementToast';
import { useAudioSettings } from '../hooks/app/useAudioSettings';
import { useFullscreen } from '../hooks/app/useFullscreen';
import { useAutoDismiss } from '../hooks/app/useAutoDismiss';
import { useLoginTracking } from '../hooks/app/useLoginTracking';
import { usePhantomRewards } from '../hooks/game/usePhantomRewards';
import { usePanels } from '../hooks/app/usePanels';

const LOOT_BOX_DURATION = 4000; // ms : le coffre se ferme seul

const App = () => {
    // D-05 étape 6 : profils, noms et statut parent (src/hooks/app/useProfiles.js).
    const {
        currentProfile,
        profileNames,
        parentStatus,
        selectProfile,
        renameProfile,
        setParentVerified,
        resetProfile,
    } = useProfiles({ saves });

    // D-05 étape 3 : résumé d'un profil (src/domain/skills.js).
    // Profil en cours : compétences en mémoire ; autres profils : leur sauvegarde.
    const getProfileStats = (id, liveSkills = null) =>
        liveSkills ? summarizeSkills(liveSkills, activeTheme) : profileSummaryFromSave(saves.readSkillsSave(id));

    // D-05 étape 10 : toast d'achievement et choix du toast (src/hooks/app/useAchievementToast.js).
    const { achievementToast, checkAchievements } = useAchievementToast();

    // D-05 étape 5 : état du jeu et sauvegarde automatique (src/hooks/app/useGameState.js).
    const {
        skills,
        setSkills,
        activeTheme,
        stats,
        setStats,
        selectedBorder,
        borderColor,
        setBorderColor,
        unlockedBorders,
        unlockedAchievements,
        changeTheme,
        changeBorder,
        setSkillDifficulty,
        loadProfile,
    } = useGameState(currentProfile, { saves, onAchievementCheck: checkAchievements });
    // D-05 étape 7 : combat en cours et question (src/hooks/game/useBattle.js).
    const {
        battlingSkillId,
        challengeData,
        startBattle: beginBattle,
        endBattle,
        nextChallenge,
        leaveBattle,
        finishBattle,
    } = useBattle({
        onStarted: (skillConfig) => {
            playClick();
            startBGM(); // Start BGM on first battle (user interaction)
            if (gameRules(skillConfig.id).listensToVoice && voice.isAvailable()) voice.startListening(skillConfig.id);
        },
        onEnded: () => {
            voice.stopListening();
            playClick();
        },
    });
    const [lootBox, setLootBox] = useState(null);
    // D-05 étape 11 : tiroirs et fenêtres, un seul tiroir à la fois (src/hooks/app/usePanels.js).
    const panels = usePanels();
    // D-09 / D-05 étape 9 : micro pour la lecture (src/hooks/app/useVoice.js).
    const voice = useVoice({
        battlingSkillId,
        challengeData,
        onAnswer: (skillId, isWrong) => handleSuccessHit(skillId, isWrong),
    });
    // D-05 étape 8 : coups, cœurs, chiffres de dégâts, écrans de mort et de niveau récupéré (src/hooks/game/useHits.js).
    const { playerHealth, damageNumbers, bossHealing, showDeathOverlay, showLevelRestored, handleSuccessHit } = useHits(
        {
            skills,
            setSkills,
            setStats,
            battle: { battlingSkillId, nextChallenge, finishBattle, leaveBattle },
            onAchievementCheck: checkAchievements,
            showLootBox: setLootBox,
            onReadingChallenge: voice.clearSpokenText,
        },
    );
    // D-05 étape 4 : carrousel de cartes (src/hooks/game/useCarousel.js), bloqué pendant un combat.
    const carousel = useCarousel({
        locked: Boolean(battlingSkillId),
        onMoveLeft: playActionCardLeft,
        onMoveRight: playActionCardRight,
    });
    // D-05 étape 10 : petits hooks (volume, plein écran, coffre, connexion du jour, Phantom).
    const { bgmVol, setBgmVol, sfxVol, setSfxVol, startBGM } = useAudioSettings();
    const { isFullscreen, toggleFullscreen } = useFullscreen();
    useAutoDismiss(lootBox, setLootBox, LOOT_BOX_DURATION);
    useLoginTracking({ stats, setStats });
    const phantom = usePhantomRewards({
        skills,
        setSkills,
        setStats,
        showLootBox: setLootBox,
        onAchievementCheck: checkAchievements,
    });

    // D-05 étapes 2 et 8 : les coups sont gérés par useHits (src/hooks/game/useHits.js), règles dans src/domain/combat.js.

    const startBattle = (id) =>
        beginBattle(
            SKILL_DATA.find((s) => s.id === id),
            skills[id],
        );

    const handleSwitchProfile = (newId) => {
        if (newId === currentProfile) return;
        playClick();
        loadProfile(newId);
        selectProfile(newId);
    };
    // Statut parent, puis privilèges sur les compétences si c'est le profil en cours (src/domain/profiles.js).
    const handleParentVerified = (profileId, verified) => {
        setParentVerified(profileId, verified);

        if (verified && profileId === currentProfile) {
            setSkills(applyParentPrivileges);

            // Force a re-render to ensure UI immediately reflects the new levels
            setTimeout(() => {
                setSkills((current) => ({ ...current }));
            }, 0);
        }
    };

    const currentThemeData = THEME_CONFIG[activeTheme] || THEME_CONFIG.minecraft;
    // D-39 : fond, logo et sons fournis par le thème (src/assets/themes/), sinon ceux d'origine.
    const background = fileForTheme(activeTheme, 'fond');
    const containerStyle = {
        ...currentThemeData.style,
        ...(background && { backgroundImage: `url('${background}')` }),
        fontFamily: '"VT323", monospace',
    };
    setSoundTheme(activeTheme);

    // D-05 étape 11 : le JSX est découpé en composants (src/components/app/), dans le même ordre qu'avant.
    return (
        <div
            className="min-h-screen overflow-hidden relative flex flex-col bg-cover bg-center bg-no-repeat font-sans text-stone-100"
            style={containerStyle}
        >
            <GlobalStyles />
            <div className="absolute inset-0 bg-black/30 pointer-events-none z-0"></div>
            <GameMenus
                panels={panels}
                playerHealth={playerHealth}
                isFullscreen={isFullscreen}
                onToggleFullscreen={() => {
                    toggleFullscreen();
                    playClick();
                }}
                cosmetics={{
                    activeTheme,
                    setActiveTheme: changeTheme,
                    selectedBorder,
                    setSelectedBorder: changeBorder,
                    borderColor,
                    setBorderColor,
                    unlockedBorders,
                    unlockedAchievements,
                }}
                settings={{
                    bgmVol,
                    setBgmVol,
                    sfxVol,
                    setSfxVol,
                    currentProfile,
                    onSwitchProfile: handleSwitchProfile,
                    profileNames,
                    onRenameProfile: renameProfile,
                    getProfileStats,
                    parentStatus,
                    onParentVerified: handleParentVerified,
                    currentSkills: skills,
                }}
                menu={{ skills, stats }}
                onResetConfirm={resetProfile}
            />
            <BattleBackdrop isBattling={Boolean(battlingSkillId)} onClose={endBattle} />
            <MainScreen
                logo={fileForTheme(activeTheme, 'logo', currentThemeData.assets.logo)}
                carousel={carousel}
                game={{
                    skills,
                    themeData: currentThemeData,
                    battlingSkillId,
                    challengeData,
                    voice,
                    damageNumbers,
                    bossHealing,
                    selectedBorder,
                    borderColor,
                    startBattle,
                    endBattle,
                    handleSuccessHit,
                    setSkillDifficulty,
                }}
            />
            <Overlays
                lootBox={lootBox}
                achievementToast={achievementToast}
                showDeathOverlay={showDeathOverlay}
                showLevelRestored={showLevelRestored}
            />
            <PhantomEvent
                battlingSkillId={battlingSkillId}
                onAwardLevel={phantom.awardLevel}
                onPhantomCaught={phantom.recordCatch}
            />
        </div>
    );
};

export default App;

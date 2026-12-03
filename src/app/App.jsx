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
import { visibleItems } from '../domain/carousel';
import { logger } from '../services/logger';

const LOOT_BOX_DURATION = 4000; // ms : le coffre se ferme seul

// D-48 : App est découpé en hooks consécutifs (même ordre d'appel qu'avant, sauf la musique, lue juste avant le
// combat qui la lance) et en fonctions qui préparent les propriétés des écrans (mêmes objets, dans le même ordre).

// Profils (D-05 étape 6), toast d'achievement (étape 10), état du jeu et sauvegarde automatique (étape 5),
// et les actions qui les relient : changer de profil, statut parent, résumé d'un profil.
const useGameSession = () => {
    const profiles = useProfiles({ saves });
    const { achievementToast, checkAchievements } = useAchievementToast();
    const game = useGameState(profiles.currentProfile, { saves, onAchievementCheck: checkAchievements });

    // D-05 étape 3 : résumé d'un profil (src/domain/skills.js).
    // Profil en cours : compétences en mémoire ; autres profils : leur sauvegarde.
    const getProfileStats = (id, liveSkills = null) =>
        liveSkills ? summarizeSkills(liveSkills, game.activeTheme) : profileSummaryFromSave(saves.readSkillsSave(id));

    const handleSwitchProfile = (newId) => {
        if (newId === profiles.currentProfile) return;
        logger.debug(`[jeu] profil ${newId}`); // D-90 : étapes du jeu dans le journal des rapports de bug
        playClick();
        game.loadProfile(newId);
        profiles.selectProfile(newId);
    };
    // Statut parent, puis privilèges sur les compétences si c'est le profil en cours (src/domain/profiles.js).
    const handleParentVerified = (profileId, verified) => {
        profiles.setParentVerified(profileId, verified);
        if (verified && profileId === profiles.currentProfile) {
            game.setSkills(applyParentPrivileges);
            // Force a re-render to ensure UI immediately reflects the new levels
            setTimeout(() => {
                game.setSkills((current) => ({ ...current }));
            }, 0);
        }
    };
    return {
        profiles,
        game,
        achievementToast,
        checkAchievements,
        getProfileStats,
        handleSwitchProfile,
        handleParentVerified,
    };
};

// Musique (étape 10), combat en cours (étape 7), coffre, tiroirs (étape 11), micro (D-09, étape 9) et coups (étape 8).
const useCombat = ({ skills, setSkills, setStats, checkAchievements, profileId }) => {
    const audio = useAudioSettings();
    const battle = useBattle({
        onStarted: (skillConfig) => {
            logger.debug(`[jeu] combat lancé : ${skillConfig.id}`); // D-90
            playClick();
            audio.startBGM(); // Start BGM on first battle (user interaction)
            if (gameRules(skillConfig.id).listensToVoice && voice.isAvailable()) voice.startListening(skillConfig.id);
        },
        onEnded: () => {
            logger.debug('[jeu] combat terminé'); // D-90
            voice.stopListening();
            playClick();
        },
    });
    const [lootBox, setLootBox] = useState(null);
    const panels = usePanels();
    const voice = useVoice({
        battlingSkillId: battle.battlingSkillId,
        challengeData: battle.challengeData,
        onAnswer: (skillId, isWrong) => hits.handleSuccessHit(skillId, isWrong),
    });
    const { battlingSkillId, nextChallenge, finishBattle, leaveBattle } = battle;
    const hits = useHits({
        skills,
        setSkills,
        setStats,
        battle: { battlingSkillId, nextChallenge, finishBattle, leaveBattle },
        onAchievementCheck: checkAchievements,
        showLootBox: setLootBox,
        onReadingChallenge: voice.clearSpokenText,
        profileId, // D-79 : cœurs propres au profil
    });
    // D-79 : cœurs pleins au début de chaque combat.
    const startBattle = (id) => {
        hits.resetHealth();
        battle.startBattle(
            SKILL_DATA.find((s) => s.id === id),
            skills[id],
        );
    };
    return { audio, battle, lootBox, setLootBox, panels, voice, hits, startBattle };
};

// D-05 étape 4 : carrousel de cartes, bloqué pendant un combat ; étape 10 : plein écran, fermeture du coffre,
// connexion du jour, récompenses du Phantom.
const useScreenExtras = ({ game, combat, checkAchievements }) => {
    const carousel = useCarousel({
        locked: Boolean(combat.battle.battlingSkillId),
        onMoveLeft: playActionCardLeft,
        onMoveRight: playActionCardRight,
    });
    const { isFullscreen, toggleFullscreen } = useFullscreen();
    useAutoDismiss(combat.lootBox, combat.setLootBox, LOOT_BOX_DURATION);
    useLoginTracking({ stats: game.stats, setStats: game.setStats });
    const phantom = usePhantomRewards({
        skills: game.skills,
        setSkills: game.setSkills,
        setStats: game.setStats,
        showLootBox: combat.setLootBox,
        onAchievementCheck: checkAchievements,
    });
    return { carousel, isFullscreen, toggleFullscreen, phantom };
};

// D-39 : style du fond (fichier fourni par le thème, sinon celui d'origine), logo, et sons réglés sur le thème.
const useThemeLook = (activeTheme) => {
    const themeData = THEME_CONFIG[activeTheme] || THEME_CONFIG.minecraft;
    const background = fileForTheme(activeTheme, 'fond');
    setSoundTheme(activeTheme);
    return {
        themeData,
        containerStyle: {
            ...themeData.style,
            ...(background && { backgroundImage: `url('${background}')` }),
            fontFamily: '"VT323", monospace',
        },
        logo: fileForTheme(activeTheme, 'logo', themeData.assets.logo),
    };
};

// Propriétés des tiroirs (cosmétiques, réglages, menu), dans l'ordre d'avant.
const drawerProps = ({ session, audio }) => {
    const { game, profiles } = session;
    return {
        cosmetics: {
            activeTheme: game.activeTheme,
            setActiveTheme: game.changeTheme,
            selectedBorder: game.selectedBorder,
            setSelectedBorder: game.changeBorder,
            borderColor: game.borderColor,
            setBorderColor: game.setBorderColor,
            unlockedBorders: game.unlockedBorders,
            unlockedAchievements: game.unlockedAchievements,
        },
        settings: {
            bgmVol: audio.bgmVol,
            setBgmVol: audio.setBgmVol,
            sfxVol: audio.sfxVol,
            setSfxVol: audio.setSfxVol,
            currentProfile: profiles.currentProfile,
            onSwitchProfile: session.handleSwitchProfile,
            profileNames: profiles.profileNames,
            onRenameProfile: profiles.renameProfile,
            getProfileStats: session.getProfileStats,
            parentStatus: profiles.parentStatus,
            onParentVerified: session.handleParentVerified,
            currentSkills: game.skills,
        },
        menu: { skills: game.skills, stats: game.stats },
    };
};

// Ce que reçoit le carrousel des cartes (MainScreen), dans l'ordre d'avant.
const mainScreenGame = ({ session, combat, themeData }) => ({
    skills: session.game.skills,
    themeData,
    battlingSkillId: combat.battle.battlingSkillId,
    battleDifficulty: combat.battle.battleDifficulty, // D-69 : difficulté du combat pour Simon et Trivia
    challengeData: combat.battle.challengeData,
    voice: combat.voice,
    damageNumbers: combat.hits.damageNumbers,
    bossHealing: combat.hits.bossHealing,
    selectedBorder: session.game.selectedBorder,
    borderColor: session.game.borderColor,
    startBattle: combat.startBattle,
    endBattle: combat.battle.endBattle,
    handleSuccessHit: combat.hits.handleSuccessHit,
    setSkillDifficulty: session.game.setSkillDifficulty,
});

// D-94 : où en est le joueur, joint au rapport de bug : carte au centre, combat en cours, tiroir d'où il vient,
// écran de mort affiché.
const bugReportWhere = ({ carousel, combat }) => ({
    screen: 'game',
    card: visibleItems(carousel.selectedIndex, SKILL_DATA, 0)[0].id,
    battle: combat.battle.battlingSkillId,
    difficulty: combat.battle.battlingSkillId ? combat.battle.battleDifficulty : null,
    openedFrom: combat.panels.bugReportFrom,
    deathScreen: Boolean(combat.hits.showDeathOverlay),
});

const App = () => {
    const session = useGameSession();
    const { game, checkAchievements } = session;
    const combat = useCombat({
        skills: game.skills,
        setSkills: game.setSkills,
        setStats: game.setStats,
        checkAchievements,
        profileId: session.profiles.currentProfile,
    });
    const { battlingSkillId, endBattle } = combat.battle;
    const { carousel, isFullscreen, toggleFullscreen, phantom } = useScreenExtras({ game, combat, checkAchievements });
    const look = useThemeLook(game.activeTheme);
    const drawers = drawerProps({ session, audio: combat.audio });

    // D-05 étape 11 : le JSX est découpé en composants (src/components/app/), dans le même ordre qu'avant.
    return (
        <div
            className="min-h-screen overflow-hidden relative flex flex-col bg-cover bg-center bg-no-repeat font-sans text-stone-100"
            style={look.containerStyle}
        >
            <GlobalStyles />
            <div className="absolute inset-0 bg-black/30 pointer-events-none z-0"></div>
            <GameMenus
                panels={combat.panels}
                playerHealth={combat.hits.playerHealth}
                isFullscreen={isFullscreen}
                onToggleFullscreen={() => {
                    toggleFullscreen();
                    playClick();
                }}
                cosmetics={drawers.cosmetics}
                settings={drawers.settings}
                menu={drawers.menu}
                onResetConfirm={session.profiles.resetProfile}
                bugReportWhere={bugReportWhere({ carousel, combat })}
            />
            <BattleBackdrop isBattling={Boolean(battlingSkillId)} onClose={endBattle} />
            <MainScreen
                logo={look.logo}
                carousel={carousel}
                game={mainScreenGame({ session, combat, themeData: look.themeData })}
            />
            <Overlays
                lootBox={combat.lootBox}
                achievementToast={session.achievementToast}
                showDeathOverlay={combat.hits.showDeathOverlay}
                showLevelRestored={combat.hits.showLevelRestored}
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

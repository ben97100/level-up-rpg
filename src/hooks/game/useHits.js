/**
 * Hook des coups portés pendant un combat (D-05 étape 8), extrait de App.jsx :
 * cœurs du joueur, chiffres de dégâts, soin du boss, écrans « YOU DIED » et « LEVEL RESTORED! ».
 * Les règles sont dans src/domain/combat.js ; ici : état React, minuteries et sons,
 * dans le même ordre que l'ancien code. Les sons et le hasard sont injectables.
 * D-88 : les sons, minuteries et autres mises à jour lancés depuis une fonction de mise à jour d'état passent par
 * `createOnce` : React peut rejouer ces fonctions (deux fois sous StrictMode, en développement), pas leurs effets.
 */
import { useState, useRef } from 'react';
import {
    planHit,
    applyHit,
    recordDefeat,
    healBoss,
    loseLevel,
    recordDeath,
    damageNumberOffset,
    loseHeart,
    MAX_HEALTH,
} from '../../domain/combat';
import { getEncounterType, getMobForSkill } from '../../domain/gameUtils';
import { SKILL_DATA, BASE_ASSETS } from '../../constants/gameData';
import { gameRules, PERFECT_WIN } from '../../domain/games';
import { createOnce } from '../../lib/once';
import {
    playDeath,
    playFail,
    playLevelUp,
    playNotification,
    playSuccessfulHit,
    playMobHurt,
    playMobDeath,
} from '../../services/soundManager';

const DEFAULT_SOUNDS = {
    playDeath,
    playFail,
    playLevelUp,
    playNotification,
    playSuccessfulHit,
    playMobHurt,
    playMobDeath,
};
// Durées (ms), comme l'ancien code.
const DAMAGE_NUMBER_DURATION = 800;
const BOSS_HEALING_DURATION = 600;
const OVERLAY_DURATION = 2000;
const ACHIEVEMENT_CHECK_DELAY = 100;

// Mort du joueur : écran « YOU DIED », mort comptée, un niveau perdu, combat quitté 2 s plus tard.
const playerDeath = (ctx) => {
    const { battlingSkillId } = ctx.battle;
    ctx.sounds.playDeath();
    ctx.setShowDeathOverlay(true);
    const once = createOnce();
    ctx.setStats((prevStats) => {
        const newStats = recordDeath(prevStats);
        once(() =>
            setTimeout(
                () => ctx.onAchievementCheck(prevStats, newStats, ctx.skills, ctx.skills),
                ACHIEVEMENT_CHECK_DELAY,
            ),
        );
        return newStats;
    });
    // D-85 : une mort n'arrive plus qu'en combat (les erreurs hors combat sont ignorées).
    ctx.setSkills((prev) => ({ ...prev, [battlingSkillId]: loseLevel(prev[battlingSkillId]) }));
    setTimeout(() => {
        ctx.battle.leaveBattle();
        ctx.setShowDeathOverlay(false);
    }, OVERLAY_DURATION);
};

// Mauvaise réponse : le boss se soigne ; sinon le joueur perd un cœur (et meurt à 0).
const wrongAnswer = (ctx) => {
    const { battlingSkillId } = ctx.battle;
    if (battlingSkillId && getEncounterType(ctx.skills[battlingSkillId].level) === 'boss') {
        ctx.setSkills((prev) => ({ ...prev, [battlingSkillId]: healBoss(prev[battlingSkillId]) }));
        ctx.setBossHealing(battlingSkillId);
        setTimeout(() => ctx.setBossHealing(null), BOSS_HEALING_DURATION);
        ctx.sounds.playFail();
        return;
    }
    const once = createOnce();
    ctx.setPlayerHealth((h) => {
        const { health, died } = loseHeart(h);
        once(() => (died ? playerDeath(ctx) : ctx.sounds.playFail()));
        return health;
    });
};

// Chiffre de dégâts (800 ms) et sons d'une bonne réponse (pas pour Memory).
// D-16 : le cri est celui du mob affiché sur la carte (même règle que l'image), pas `currentMob`.
const showHitFeedback = (ctx, skillConfig, skillState, plan) => {
    const skillId = skillConfig.id;
    const id = ++ctx.damageIdRef.current;
    ctx.setDamageNumbers((prev) => [
        ...prev,
        { id, skillId, val: plan.actualDamage, ...damageNumberOffset(ctx.random) },
    ]);
    setTimeout(() => ctx.setDamageNumbers((prev) => prev.filter((n) => n.id !== id)), DAMAGE_NUMBER_DURATION);
    const mob = getMobForSkill(skillConfig, skillState, ctx.random);
    if (plan.willDefeatMob) ctx.sounds.playMobDeath(mob);
    else ctx.sounds.playMobHurt(mob);
    ctx.sounds.playSuccessfulHit();
};

// Réactions à une victoire : stats, achievements, niveau récupéré, coffres, passage de niveau.
const playHitEvents = (ctx, skillConfig, events, prev, current, skill, { perfect = false } = {}) => {
    if (!events.defeated) return;
    const once = createOnce();
    ctx.setStats((prevStats) => {
        // D-78 : monstre affiché sur la carte ; D-75 : partie de Memory parfaite.
        const newStats = recordDefeat(prevStats, events.encounterType, current, {
            mobName: getMobForSkill(skillConfig, current, ctx.random),
            hostile: gameRules(skillConfig.id).mobKind === 'hostile',
            perfectMemory: perfect,
        });
        const newSkills = { ...prev, [skillConfig.id]: { ...current, level: skill.level } };
        once(() =>
            setTimeout(() => ctx.onAchievementCheck(prevStats, newStats, prev, newSkills), ACHIEVEMENT_CHECK_DELAY),
        );
        return newStats;
    });
    if (events.levelRestored) {
        ctx.setShowLevelRestored(true);
        setTimeout(() => ctx.setShowLevelRestored(false), OVERLAY_DURATION);
        ctx.sounds.playNotification();
    }
    events.newRankLevels.forEach((level) => {
        // skillId et itemKey : le coffre affiche ces textes dans la langue du joueur (D-23).
        ctx.showLootBox({
            level,
            skillName: skillConfig.fantasyName,
            skillId: skillConfig.id,
            item: 'New Rank!',
            itemKey: 'newRank',
            img: BASE_ASSETS.badges.Wood,
        });
        ctx.sounds.playNotification();
    });
    if (events.leveledUp) ctx.sounds.playLevelUp();
};

// Question suivante (difficulté du combat gardée), ou fin du combat Memory.
const prepareNextChallenge = (ctx, skillConfig, plan) => {
    const rules = gameRules(skillConfig.id);
    if (skillConfig.hasChallenge && !rules.endsBattleOnWin) {
        ctx.battle.nextChallenge(skillConfig.challengeType, plan.difficulty);
        if (rules.clearsSpokenText) ctx.onReadingChallenge(); // évite un faux coup avec l'ancien texte
    } else if (rules.endsBattleOnWin) {
        ctx.battle.finishBattle();
    }
};

const correctHit = (ctx, skillId, hit = {}) => {
    const skillConfig = SKILL_DATA.find((s) => s.id === skillId);
    const currentSkillState = ctx.skills[skillId];
    const plan = planHit(skillId, currentSkillState);
    if (gameRules(skillId).damageFeedback) showHitFeedback(ctx, skillConfig, currentSkillState, plan);
    const once = createOnce();
    ctx.setSkills((prev) => {
        const current = prev[skillId];
        const { skill, events } = applyHit(skillId, current, plan, ctx.random);
        once(() => playHitEvents(ctx, skillConfig, events, prev, current, skill, hit));
        return { ...prev, [skillId]: skill };
    });
    prepareNextChallenge(ctx, skillConfig, plan);
};

/**
 * Cœurs du joueur, propres au profil (D-79) : un autre profil repart avec tous ses cœurs.
 * `resetHealth` les remplit (début de combat).
 */
const usePlayerHealth = (profileId) => {
    const [health, setHealth] = useState({ profileId, value: MAX_HEALTH });
    const playerHealth = health.profileId === profileId ? health.value : MAX_HEALTH;
    const setPlayerHealth = (update) =>
        setHealth((previous) => {
            const current = previous.profileId === profileId ? previous.value : MAX_HEALTH;
            return { profileId, value: update(current) };
        });
    const resetHealth = () => setHealth({ profileId, value: MAX_HEALTH });
    return { playerHealth, setPlayerHealth, resetHealth };
};

/**
 * @param {{ skills, setSkills, setStats, battle: { battlingSkillId, nextChallenge, finishBattle, leaveBattle },
 *   onAchievementCheck, showLootBox, onReadingChallenge, profileId?, sounds?, random? }} options
 */
export const useHits = ({ sounds = DEFAULT_SOUNDS, profileId = 1, ...options }) => {
    const { playerHealth, setPlayerHealth, resetHealth } = usePlayerHealth(profileId);
    const [damageNumbers, setDamageNumbers] = useState([]);
    const [bossHealing, setBossHealing] = useState(null); // compétence dont le boss se soigne
    const [showDeathOverlay, setShowDeathOverlay] = useState(false);
    const [showLevelRestored, setShowLevelRestored] = useState(false);
    const damageIdRef = useRef(0); // numéro unique de chaque chiffre de dégâts

    const ctx = {
        ...options,
        sounds,
        damageIdRef,
        setPlayerHealth,
        setDamageNumbers,
        setBossHealing,
        setShowDeathOverlay,
        setShowLevelRestored,
    };

    // 'WRONG' : mauvaise réponse ; sinon bonne réponse pour la compétence donnée.
    // D-85 : une mauvaise réponse hors combat (micro encore ouvert…) est ignorée : aucun cœur perdu.
    const handleSuccessHit = (skillId, isWrong) => {
        if (isWrong === 'WRONG') {
            if (ctx.battle.battlingSkillId) wrongAnswer(ctx);
            return;
        }
        if (!skillId) return;
        correctHit(ctx, skillId, { perfect: isWrong === PERFECT_WIN });
    };

    return {
        playerHealth,
        damageNumbers,
        bossHealing,
        showDeathOverlay,
        showLevelRestored,
        handleSuccessHit,
        resetHealth,
    };
};

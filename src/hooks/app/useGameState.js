/**
 * Hook de l'état du jeu d'un profil (D-05 étape 5), extrait de App.jsx :
 * compétences, thème, stats, cosmétiques et leur sauvegarde automatique.
 * Les règles sont dans src/domain/ ; la sauvegarde (saves) et la vérification
 * des achievements (onAchievementCheck) sont passées en paramètres.
 */
import { useState, useEffect, useMemo, useCallback } from 'react';
import { buildSkills, withDifficulty } from '../../domain/skills';
import { unlockedBorderNames, unlockedAchievementIds, countChange } from '../../domain/cosmetics';
import { getDefaultStats } from '../../domain/achievementUtils';
import { createOnce } from '../../lib/once';

const DEFAULT_THEME = 'minecraft';
const DEFAULT_BORDER = 'solid';
const DEFAULT_BORDER_COLOR = '#FFD700';
const ACHIEVEMENT_CHECK_DELAY = 100; // ms, comme l'ancien code

const loadSkills = (saves, profileId) => buildSkills(saves.readSkillsSave(profileId));
const loadTheme = (saves, profileId) => saves.readSkillsSave(profileId)?.theme || DEFAULT_THEME;
// D-77 : « battlesThisSession » compte les victoires depuis l'ouverture du jeu (succès « Speed Demon ») : remis à 0.
// Le meilleur score d'une session est gardé (bestBattlesInSession), pour que le succès reste débloqué.
const loadStats = (saves, profileId) => {
    const data = saves.readSkillsSave(profileId);
    const stats = data?.stats ? { ...getDefaultStats(), ...data.stats } : getDefaultStats();
    const best = Math.max(stats.bestBattlesInSession || 0, stats.battlesThisSession || 0);
    return { ...stats, battlesThisSession: 0, ...(best > 0 && { bestBattlesInSession: best }) };
};

const loadBorder = (saves, profileId) => saves.readBorderEffect(profileId) || DEFAULT_BORDER;
const loadBorderColor = (saves, profileId) => saves.readBorderColor(profileId) || DEFAULT_BORDER_COLOR;

/** Bordure et couleur du profil, relues puis sauvegardées automatiquement. */
const useSavedCosmetics = (saves, profileId) => {
    const [selectedBorder, setSelectedBorder] = useState(() => loadBorder(saves, profileId));
    const [borderColor, setBorderColor] = useState(() => loadBorderColor(saves, profileId));
    useEffect(() => {
        saves.writeBorderEffect(profileId, selectedBorder);
        saves.writeBorderColor(profileId, borderColor);
    }, [saves, profileId, selectedBorder, borderColor]);
    // D-72 : bordure et couleur d'un autre profil (changement de profil).
    const loadCosmetics = (newId) => {
        setSelectedBorder(loadBorder(saves, newId));
        setBorderColor(loadBorderColor(saves, newId));
    };
    return { selectedBorder, setSelectedBorder, borderColor, setBorderColor, loadCosmetics };
};

/**
 * @param {number} profileId profil en cours
 * @param {{ saves: object, onAchievementCheck: (oldStats, newStats, oldSkills, newSkills) => void }} options
 */
export const useGameState = (profileId, { saves, onAchievementCheck }) => {
    const [skills, setSkills] = useState(() => loadSkills(saves, profileId));
    const [activeTheme, setActiveTheme] = useState(() => loadTheme(saves, profileId));
    const [stats, setStats] = useState(() => loadStats(saves, profileId));
    const cosmetics = useSavedCosmetics(saves, profileId);
    const { selectedBorder, setSelectedBorder } = cosmetics;

    // Sauvegarde automatique (même format qu'avant : { skills, theme, stats }).
    useEffect(() => {
        saves.writeSkillsSave(profileId, { skills, theme: activeTheme, stats });
    }, [saves, profileId, skills, activeTheme, stats]);

    const unlockedBorders = useMemo(() => unlockedBorderNames(skills), [skills]);
    const unlockedAchievements = useMemo(() => unlockedAchievementIds(stats, skills), [stats, skills]);

    // +1 dans le compteur, puis vérification des achievements 100 ms plus tard.
    const countAndCheck = useCallback(
        (field) => {
            const once = createOnce(); // D-88 : une seule vérification, même si React rejoue la mise à jour
            setStats((prevStats) => {
                const newStats = countChange(prevStats, field);
                once(() =>
                    setTimeout(() => onAchievementCheck(prevStats, newStats, skills, skills), ACHIEVEMENT_CHECK_DELAY),
                );
                return newStats;
            });
        },
        [skills, onAchievementCheck],
    );

    const changeTheme = useCallback(
        (newTheme) => {
            if (newTheme === activeTheme) return;
            setActiveTheme(newTheme);
            countAndCheck('themeChanges');
        },
        [activeTheme, countAndCheck],
    );

    const changeBorder = useCallback(
        (newBorder) => {
            if (newBorder === selectedBorder) return;
            setSelectedBorder(newBorder);
            countAndCheck('borderChanges');
        },
        [selectedBorder, setSelectedBorder, countAndCheck],
    );

    const setSkillDifficulty = (skillId, difficulty) =>
        setSkills((prev) => ({ ...prev, [skillId]: withDifficulty(prev[skillId], difficulty) }));

    // Changement de profil : recharge tout ce qui est propre au profil (D-72 : avant, seulement les compétences et le
    // thème ; les stats et la bordure de l'ancien profil étaient alors écrites dans le nouveau).
    const loadProfile = (newId) => {
        setSkills(loadSkills(saves, newId));
        setActiveTheme(loadTheme(saves, newId));
        setStats(loadStats(saves, newId));
        cosmetics.loadCosmetics(newId);
    };

    const { borderColor, setBorderColor } = cosmetics;
    return {
        ...{ skills, setSkills, activeTheme, stats, setStats, selectedBorder, borderColor, setBorderColor },
        unlockedBorders,
        unlockedAchievements,
        changeTheme,
        changeBorder,
        setSkillDifficulty,
        loadProfile,
    };
};

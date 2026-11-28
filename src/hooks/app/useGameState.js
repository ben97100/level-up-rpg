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

const DEFAULT_THEME = 'minecraft';
const DEFAULT_BORDER = 'solid';
const DEFAULT_BORDER_COLOR = '#FFD700';
const ACHIEVEMENT_CHECK_DELAY = 100; // ms, comme l'ancien code

const loadSkills = (saves, profileId) => buildSkills(saves.readSkillsSave(profileId));
const loadTheme = (saves, profileId) => saves.readSkillsSave(profileId)?.theme || DEFAULT_THEME;
const loadStats = (saves, profileId) => {
    const data = saves.readSkillsSave(profileId);
    return data?.stats ? { ...getDefaultStats(), ...data.stats } : getDefaultStats();
};

/** Bordure et couleur du profil, relues puis sauvegardées automatiquement. */
const useSavedCosmetics = (saves, profileId) => {
    const [selectedBorder, setSelectedBorder] = useState(() => saves.readBorderEffect(profileId) || DEFAULT_BORDER);
    const [borderColor, setBorderColor] = useState(() => saves.readBorderColor(profileId) || DEFAULT_BORDER_COLOR);
    useEffect(() => {
        saves.writeBorderEffect(profileId, selectedBorder);
        saves.writeBorderColor(profileId, borderColor);
    }, [saves, profileId, selectedBorder, borderColor]);
    return { selectedBorder, setSelectedBorder, borderColor, setBorderColor };
};

/**
 * @param {number} profileId profil en cours
 * @param {{ saves: object, onAchievementCheck: (oldStats, newStats, oldSkills, newSkills) => void }} options
 */
export const useGameState = (profileId, { saves, onAchievementCheck }) => {
    const [skills, setSkills] = useState(() => loadSkills(saves, profileId));
    const [activeTheme, setActiveTheme] = useState(() => loadTheme(saves, profileId));
    const [stats, setStats] = useState(() => loadStats(saves, profileId));
    const { selectedBorder, setSelectedBorder, borderColor, setBorderColor } = useSavedCosmetics(saves, profileId);

    // Sauvegarde automatique (même format qu'avant : { skills, theme, stats }).
    useEffect(() => {
        saves.writeSkillsSave(profileId, { skills, theme: activeTheme, stats });
    }, [saves, profileId, skills, activeTheme, stats]);

    const unlockedBorders = useMemo(() => unlockedBorderNames(skills), [skills]);
    const unlockedAchievements = useMemo(() => unlockedAchievementIds(stats, skills), [stats, skills]);

    // +1 dans le compteur, puis vérification des achievements 100 ms plus tard.
    const countAndCheck = useCallback(
        (field) =>
            setStats((prevStats) => {
                const newStats = countChange(prevStats, field);
                setTimeout(() => onAchievementCheck(prevStats, newStats, skills, skills), ACHIEVEMENT_CHECK_DELAY);
                return newStats;
            }),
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

    // Changement de profil : recharge seulement les compétences et le thème (comme avant).
    const loadProfile = (newId) => {
        setSkills(loadSkills(saves, newId));
        setActiveTheme(loadTheme(saves, newId));
    };

    return {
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
    };
};

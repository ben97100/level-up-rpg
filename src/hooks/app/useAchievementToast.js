/**
 * Toast d'achievement (D-05 étape 10), extrait de App.jsx : choix du toast
 * (src/domain/achievements.js), son, fermeture automatique après 6 s.
 */
import { useState, useCallback } from 'react';
import { pickAchievementToast } from '../../domain/achievements';
import { playAchievement } from '../../services/soundManager';
import { useAutoDismiss } from './useAutoDismiss';

const TOAST_DURATION = 6000; // ms

export const useAchievementToast = ({ playSound = playAchievement } = {}) => {
    const [achievementToast, setAchievementToast] = useState(null);
    useAutoDismiss(achievementToast, setAchievementToast, TOAST_DURATION);

    const checkAchievements = useCallback(
        (oldStats, newStats, oldSkills, newSkills) => {
            const toast = pickAchievementToast(oldStats, newStats, oldSkills, newSkills);
            if (!toast) return;
            setAchievementToast(toast);
            playSound();
        },
        [playSound],
    );

    return { achievementToast, checkAchievements };
};

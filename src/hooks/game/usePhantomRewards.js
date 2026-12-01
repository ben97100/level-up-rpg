/**
 * Récompenses du Phantom (D-05 étape 10), extraites de App.jsx :
 * bonus d'un niveau (avec coffre) et capture comptée dans les stats.
 * Les sons sont injectables (par défaut : soundManager).
 */
import { SKILL_DATA, HOSTILE_MOBS } from '../../constants/gameData';
import { countChange } from '../../domain/cosmetics';
import { phantomBonus } from '../../domain/combat';
import { createOnce } from '../../lib/once';
import { playLevelUp, playNotification } from '../../services/soundManager';

const DEFAULT_SOUNDS = { playLevelUp, playNotification };
const ACHIEVEMENT_CHECK_DELAY = 100; // ms

export const usePhantomRewards = ({
    skills,
    setSkills,
    setStats,
    showLootBox,
    onAchievementCheck,
    sounds = DEFAULT_SOUNDS,
}) => {
    // Bonus : +1 niveau sur la compétence, coffre « Phantom Bonus! ».
    // D-74 : sur un niveau de mini-boss ou de boss, l'XP d'un niveau à la place (le combat n'est pas sauté), sans coffre.
    const awardLevel = (skillId) => {
        if (!skillId) return;
        const { leveledUp } = phantomBonus(skillId, skills[skillId]);
        setSkills((prev) => ({ ...prev, [skillId]: phantomBonus(skillId, prev[skillId]).skill }));
        if (!leveledUp) {
            sounds.playNotification();
            return;
        }
        sounds.playLevelUp();
        const skillConfig = SKILL_DATA.find((s) => s.id === skillId);
        if (skillConfig) {
            showLootBox({
                level: skills[skillId].level + 1,
                skillName: skillConfig.fantasyName,
                skillId,
                item: 'Phantom Bonus!',
                itemKey: 'phantomBonus', // texte traduit par le coffre (D-23)
                img: HOSTILE_MOBS['Phantom'],
            });
            sounds.playNotification();
        }
    };

    // Capture : +1 Phantom attrapé, puis vérification des achievements 100 ms plus tard.
    const recordCatch = () => {
        const once = createOnce(); // D-88 : une seule vérification, même si React rejoue la mise à jour
        setStats((prevStats) => {
            const newStats = countChange(prevStats, 'phantomsCaught');
            once(() =>
                setTimeout(() => onAchievementCheck(prevStats, newStats, skills, skills), ACHIEVEMENT_CHECK_DELAY),
            );
            return newStats;
        });
    };

    return { awardLevel, recordCatch };
};

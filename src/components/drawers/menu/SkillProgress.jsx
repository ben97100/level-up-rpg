/**
 * Carte d'une compétence dans le menu (D-48 : sortie de MenuDrawer.jsx) : icône, nom, niveau, barre d'XP,
 * rangée de badges (atteints ou verrouillés) et badge légendaire.
 */
import { Lock } from 'lucide-react';
import SafeImage from '../../ui/SafeImage';
import { BADGE_TIERS, BASE_ASSETS, SKILL_DATA } from '../../../constants/gameData';
import { calculateXPToLevel } from '../../../domain/gameUtils';
import { useT } from '../../../i18n/useT';
import { legendaryCount } from './menuStats';

const TOOLTIP_CLASS =
    'absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-black/90 text-white text-xs rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10';

// Un palier de badge : image si atteint, cadenas sinon, avec son infobulle.
const TierBadge = ({ tier, isUnlocked }) => {
    const t = useT();
    const values = { tier: t(`badges.${tier.title}`), level: tier.level };
    return (
        <div className="group relative" title={t('menu.tierTitle', values)}>
            <div
                className={`w-11 h-11 border-2 rounded-lg flex items-center justify-center transition-all duration-300 ${
                    isUnlocked
                        ? 'border-yellow-500 bg-stone-800 shadow-md hover:scale-110'
                        : 'border-stone-600 bg-stone-900/50 opacity-50 grayscale'
                }`}
            >
                {isUnlocked ? (
                    <SafeImage src={BASE_ASSETS.badges[tier.title]} className="w-8 h-8 object-contain" />
                ) : (
                    <Lock size={16} className="text-stone-500" />
                )}
            </div>
            {/* Tooltip */}
            <div className={TOOLTIP_CLASS}>{t('menu.tierTooltip', values)}</div>
        </div>
    );
};

// Badge légendaire, avec le nombre s'il y en a plusieurs.
const LegendaryBadge = ({ count }) => {
    const t = useT();
    return (
        <div className="group relative" title={t('menu.legendary')}>
            <div className="w-11 h-11 border-2 rounded-lg flex items-center justify-center border-yellow-500 bg-gradient-to-br from-yellow-900 to-stone-800 shadow-lg relative hover:scale-110 transition-all duration-300">
                <SafeImage src={BASE_ASSETS.badges.Legendary} className="w-8 h-8 object-contain" />
                {count >= 2 && (
                    <div className="absolute -top-1 -right-1 w-5 h-5 bg-red-600 border border-yellow-400 rounded-full flex items-center justify-center">
                        <span className="text-white font-bold text-xs">{count}</span>
                    </div>
                )}
            </div>
            <div className={TOOLTIP_CLASS}>{t('menu.legendaryTooltip')}</div>
        </div>
    );
};

/** @param {{ skillId: string, userSkill: { level, xp, difficulty? } }} props */
const SkillProgress = ({ skillId, userSkill }) => {
    const t = useT();
    const xpToLevel = calculateXPToLevel(userSkill.difficulty || 1, userSkill.level);
    const xpPercent = Math.min(100, (userSkill.xp / xpToLevel) * 100);
    const skillConfig = SKILL_DATA.find((s) => s.id === skillId);
    const legendary = legendaryCount(userSkill.level);
    return (
        <div className="bg-black/40 p-4 rounded-xl border-2 border-stone-700">
            {/* Compact Skill Header */}
            <div className="flex items-center gap-3 mb-3">
                {skillConfig && (
                    <SafeImage src={skillConfig.img} alt={skillId} className="w-12 h-12 object-contain shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center mb-1">
                        <h3 className="text-2xl font-bold text-white tracking-wide truncate">
                            {t(`skills.${skillId}.name`).toUpperCase()}
                        </h3>
                        <span className="text-stone-400 text-xl font-bold ml-2 shrink-0">
                            {t('menu.level', { level: userSkill.level })}
                        </span>
                    </div>
                    <div className="w-full h-3 bg-stone-900 rounded-full border border-stone-600 relative overflow-hidden">
                        <div
                            className="h-full bg-gradient-to-r from-green-600 to-green-400 transition-all duration-500"
                            style={{ width: `${xpPercent}%` }}
                        ></div>
                    </div>
                </div>
            </div>
            {/* Compact Badge Row */}
            <div className="flex flex-wrap gap-2 items-center">
                {BADGE_TIERS.map((tier) => (
                    <TierBadge key={tier.level} tier={tier} isUnlocked={userSkill.level >= tier.level} />
                ))}
                {/* LEGENDARY Badge(s) */}
                {legendary > 0 && <LegendaryBadge count={legendary} />}
            </div>
        </div>
    );
};

export default SkillProgress;

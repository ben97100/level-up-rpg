/**
 * Case d'un succès dans le menu et sa fenêtre au survol (D-48 : sortie de MenuDrawer.jsx) : icône aux couleurs du
 * palier, nom (celui du palier atteint), description, progression vers le palier suivant, état.
 */
import { useT } from '../../../i18n/useT';
import { accentClass, achievementState, achievementTooltipSide, popupIconLook, tileLook } from './menuStats';

// Progression d'un succès à paliers : valeur, palier suivant et sa barre, ou « palier maximum ».
const TierProgress = ({ state }) => {
    const t = useT();
    const { nextTier, progress, tierProgress, tierColor, currentTierIndex, unlocked } = state;
    return (
        <div className="mb-2">
            <div className="flex justify-between text-xs text-slate-400 mb-1">
                <span>{t('menu.progress', { value: progress })}</span>
                {nextTier && <span>{t('menu.next', { value: nextTier.level })}</span>}
            </div>
            {nextTier && (
                <>
                    <div className="w-full h-2 bg-stone-900 rounded-full border border-stone-600 overflow-hidden">
                        <div
                            className="h-full transition-all duration-500"
                            style={{
                                width: `${tierProgress}%`,
                                backgroundColor: tierColor ? tierColor.border : '#FFD700',
                            }}
                        ></div>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                        {t('menu.next', { value: t(`tiers.${currentTierIndex + 1}`) })}
                    </p>
                </>
            )}
            {!nextTier && unlocked && <p className="text-xs text-green-400 font-bold">{t('menu.maxTier')}</p>}
        </div>
    );
};

// Fenêtre au survol d'un succès.
const AchievementPopup = ({ achievement, state, side }) => {
    const t = useT();
    const Icon = achievement.icon;
    const { unlocked, tierColor, currentTierIndex } = state;
    // Nom du palier atteint, sinon celui du succès (même règle que getAchievementDisplayName).
    const displayName =
        achievement.isTiered && currentTierIndex >= 0
            ? t(`achievements.${achievement.id}.tiers.${currentTierIndex}`)
            : t(`achievements.${achievement.id}.name`);
    const iconBox = popupIconLook(unlocked, tierColor);
    return (
        <div
            className={`absolute z-50 ${side} top-0 w-64 bg-slate-900 border-2 border-yellow-400 rounded-lg shadow-2xl p-3 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 pointer-events-none`}
        >
            <div className="flex items-start gap-2 mb-2">
                <div className={`p-1.5 rounded ${iconBox.className}`} style={iconBox.style}>
                    <Icon size={20} className={accentClass(unlocked, tierColor, 'text-slate-400')} />
                </div>
                <div className="flex-1">
                    <h4 className={`text-sm font-bold ${accentClass(unlocked, tierColor, 'text-slate-400')}`}>
                        {displayName}
                    </h4>
                    <p className="text-xs text-slate-400 mt-0.5">{t(`achievements.${achievement.id}.description`)}</p>
                </div>
            </div>
            {/* Progress Bar for Tiered Achievements */}
            {achievement.isTiered && <TierProgress state={state} />}
            {/* Unlock Status */}
            <div
                className={`text-xs px-2 py-1 rounded ${unlocked ? 'bg-green-900/30 text-green-400' : 'bg-red-900/30 text-red-400'}`}
            >
                {unlocked ? t('common.unlocked') : t('menu.locked')}
            </div>
        </div>
    );
};

/** @param {{ achievement, index: number, stats, skills }} props index : position dans la grille de 6 colonnes. */
const AchievementTile = ({ achievement, index, stats, skills }) => {
    const Icon = achievement.icon;
    const state = achievementState(achievement, stats, skills);
    const look = tileLook(state.unlocked, state.tierColor);
    return (
        <div className="relative group">
            {/* Achievement Square */}
            <div
                className={`w-16 h-16 rounded-lg border-2 flex items-center justify-center transition-all duration-300 cursor-pointer ${look.className}`}
                style={look.style}
            >
                <Icon size={32} className={accentClass(state.unlocked, state.tierColor, 'text-stone-500')} />
            </div>
            {/* Hover Popup */}
            <AchievementPopup achievement={achievement} state={state} side={achievementTooltipSide(index)} />
        </div>
    );
};

export default AchievementTile;

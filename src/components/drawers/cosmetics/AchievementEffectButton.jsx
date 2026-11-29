/**
 * Une bordure débloquée par un succès, dans le tiroir des cosmétiques (D-48 : sortie de CosmeticsDrawer.jsx) :
 * aperçu, nom, description, et infobulle du succès (débloqué ou non).
 */
import { Info } from 'lucide-react';
import { useT } from '../../../i18n/useT';
import { ACHIEVEMENTS } from '../../../constants/achievements';
import { borderButtonClass, tooltipSide } from './borderStyles';
import { ActiveTag, EffectLabel } from './BorderEffectButton';

// Infobulle : nom et description du succès qui débloque la bordure, et son état.
const AchievementTooltip = ({ effect, unlocked, side }) => {
    const t = useT();
    const IconComponent = effect.icon;
    const achievement = ACHIEVEMENTS[effect.achievement];
    return (
        <div
            className={`absolute z-50 ${side} top-0 w-64 bg-slate-900 border-2 border-yellow-400 rounded-lg shadow-2xl p-3 opacity-0 invisible group-hover:opacity-100 group-hover:visible group-focus-within:opacity-100 group-focus-within:visible transition-all duration-200 pointer-events-none`}
        >
            <div className="flex items-start gap-2 mb-2">
                {achievement && (
                    <>
                        <div className={`p-1.5 rounded ${unlocked ? 'bg-yellow-400/20' : 'bg-slate-700'}`}>
                            <IconComponent size={20} className={unlocked ? 'text-yellow-400' : 'text-slate-400'} />
                        </div>
                        <div className="flex-1">
                            <h4 className={`text-sm font-bold ${unlocked ? 'text-yellow-400' : 'text-slate-300'}`}>
                                {t(`achievements.${effect.achievement}.name`)}
                            </h4>
                            <p className="text-xs text-slate-400 mt-0.5">{achievement.description}</p>
                        </div>
                    </>
                )}
            </div>
            <div
                className={`text-xs px-2 py-1 rounded ${unlocked ? 'bg-green-900/30 text-green-400' : 'bg-red-900/30 text-red-400'}`}
            >
                {unlocked ? t('common.unlocked') : t('common.locked')}
            </div>
        </div>
    );
};

/**
 * @param {{ effect, index, unlocked, isSelected, onClick }} props
 *   index : position dans la grille (après les bordures de badge) ; le bouton est désactivé si verrouillé.
 */
const AchievementEffectButton = ({ effect, index, unlocked, isSelected, onClick }) => {
    const IconComponent = effect.icon;
    return (
        <div className="relative group">
            <button
                onClick={onClick}
                disabled={!unlocked}
                className={`relative p-3 rounded-lg border-2 transition-all duration-300 w-full ${borderButtonClass(unlocked, isSelected)}`}
            >
                <div className="flex flex-col gap-2 items-center">
                    <div className="flex items-center justify-center gap-2">
                        <div
                            className={`w-24 h-24 rounded border-4 flex items-center justify-center border-effect-${effect.id}`}
                        >
                            <IconComponent size={32} className={`${!unlocked ? 'text-slate-600' : 'text-slate-300'}`} />
                        </div>
                        {!unlocked && <Info size={16} className="text-slate-500" />}
                    </div>
                    <EffectLabel effectId={effect.id} unlocked={unlocked} />
                    {isSelected && <ActiveTag />}
                </div>
            </button>
            <AchievementTooltip effect={effect} unlocked={unlocked} side={tooltipSide(index)} />
        </div>
    );
};

export default AchievementEffectButton;

/**
 * Une bordure débloquée par un badge, dans le tiroir des cosmétiques (D-48 : sortie de CosmeticsDrawer.jsx) :
 * aperçu, nom, description, palette de couleur pour « Default » personnalisable, infobulle du badge requis.
 */
import { Info } from 'lucide-react';
import { useT } from '../../../i18n/useT';
import { borderButtonClass, isSolidBorder, previewStyle, tooltipSide } from './borderStyles';

// Aperçu de la bordure, avec l'icône de l'effet ; « i » à côté si elle est verrouillée.
const BorderPreview = ({ effect, unlocked, borderColor }) => {
    const IconComponent = effect.icon;
    return (
        <div className="flex items-center justify-center gap-2">
            <div
                className={`w-24 h-24 rounded border-4 flex items-center justify-center ${
                    !isSolidBorder(effect.id) ? `border-effect-${effect.id}` : ''
                }`}
                style={previewStyle(effect.id, borderColor)}
            >
                <IconComponent size={32} className={`${!unlocked ? 'text-slate-600' : 'text-slate-300'}`} />
            </div>
            {!unlocked && <Info size={16} className="text-slate-500" />}
        </div>
    );
};

// Nom et description de la bordure, grisés si elle est verrouillée.
export const EffectLabel = ({ effectId, unlocked }) => {
    const t = useT();
    return (
        <div className="text-center">
            <div className={`text-sm font-bold ${!unlocked ? 'text-slate-500' : 'text-yellow-400'}`}>
                {t(`borders.${effectId}.name`)}
            </div>
            <div className={`text-xs ${!unlocked ? 'text-slate-600' : 'text-slate-400'}`}>
                {t(`borders.${effectId}.description`)}
            </div>
        </div>
    );
};

// Étiquette « ACTIVE » de la bordure choisie.
export const ActiveTag = () => {
    const t = useT();
    return (
        <div className="absolute top-1 right-1 bg-yellow-400 text-black text-[9px] font-bold px-1.5 py-0.5 rounded">
            {t('common.active')}
        </div>
    );
};

// Palette de couleur sous « Default » personnalisable ; un clic dedans ne referme pas la palette.
const ColorPicker = ({ borderColor, setBorderColor }) => {
    const t = useT();
    return (
        <div className="mt-2 p-2 bg-slate-900/80 rounded border border-slate-600 w-full">
            <div className="flex items-center gap-2">
                <input
                    type="color"
                    value={borderColor}
                    onChange={(e) => setBorderColor(e.target.value)}
                    className="w-10 h-10 rounded cursor-pointer border-2 border-slate-600"
                    onClick={(e) => e.stopPropagation()}
                />
                <div className="flex-1">
                    <div className="text-[9px] text-slate-400 mb-0.5">{t('cosmetics.color')}</div>
                    <div className="text-[11px] font-mono text-white">{borderColor.toUpperCase()}</div>
                </div>
            </div>
        </div>
    );
};

// Infobulle d'une bordure verrouillée : badge à obtenir.
const BadgeTooltip = ({ effect, side }) => {
    const t = useT();
    const IconComponent = effect.icon;
    const badge = t(`badges.${effect.badge}`);
    return (
        <div
            className={`absolute z-50 ${side} top-0 w-48 bg-slate-900 border-2 border-yellow-400 rounded-lg shadow-2xl p-3 opacity-0 invisible group-hover:opacity-100 group-hover:visible group-focus-within:opacity-100 group-focus-within:visible transition-all duration-200 pointer-events-none`}
        >
            <div className="flex items-start gap-2 mb-2">
                <div className="p-1.5 rounded bg-slate-700">
                    <IconComponent size={20} className="text-slate-400" />
                </div>
                <div className="flex-1">
                    <h4 className="text-sm font-bold text-slate-300">{t('cosmetics.badgeRequired', { badge })}</h4>
                    <p className="text-xs text-slate-400 mt-0.5">{t('cosmetics.earnBadge', { badge })}</p>
                </div>
            </div>
            <div className="text-xs px-2 py-1 rounded bg-red-900/30 text-red-400">{t('common.locked')}</div>
        </div>
    );
};

/**
 * @param {{ effect, index, unlocked, isSelected, showPicker, borderColor, setBorderColor, onClick }} props
 *   onClick : choisit la bordure (ou ouvre/ferme la palette) ; le bouton est désactivé si la bordure est verrouillée.
 */
const BorderEffectButton = ({
    effect,
    index,
    unlocked,
    isSelected,
    showPicker,
    borderColor,
    setBorderColor,
    onClick,
}) => (
    <div className="relative group">
        <button
            onClick={onClick}
            disabled={!unlocked}
            className={`relative p-3 rounded-lg border-2 transition-all duration-300 w-full ${borderButtonClass(unlocked, isSelected)}`}
        >
            <div className="flex flex-col gap-2 items-center">
                <BorderPreview effect={effect} unlocked={unlocked} borderColor={borderColor} />
                <EffectLabel effectId={effect.id} unlocked={unlocked} />
                {isSelected && <ActiveTag />}
                {showPicker && <ColorPicker borderColor={borderColor} setBorderColor={setBorderColor} />}
            </div>
        </button>
        {!unlocked && effect.badge && <BadgeTooltip effect={effect} side={tooltipSide(index)} />}
    </div>
);

export default BorderEffectButton;

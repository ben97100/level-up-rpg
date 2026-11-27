/**
 * Haut de la carte (D-06 étape 5), extrait de SkillCard.jsx : fond de la compétence, nom et niveau
 * (hors combat), mob, nom du mob (hors combat, sauf Memory).
 * @param {{ mob: JSX.Element }} props mob : le mob déjà préparé (CardMob), affiché si showMob.
 */
import { useT } from '../../../i18n/useT';
const CardTop = ({
    className,
    colorStyle,
    isBattling,
    skillName,
    fantasyName,
    level,
    levelTextColor,
    showMob,
    mob,
    showMobName,
    mobName,
}) => {
    const t = useT();
    return (
        <div className={className} style={colorStyle}>
            <div className="absolute inset-0 opacity-30 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
            {!isBattling && (
                <div className="absolute top-2 left-2 bg-black/50 px-2 py-1 rounded text-white border border-white/20 z-20">
                    <div className="text-xs text-gray-400 uppercase">{skillName}</div>
                    <div className="text-lg leading-none">{fantasyName}</div>
                </div>
            )}
            {!isBattling && (
                <div className="absolute top-2 right-2 z-20">
                    <div
                        className={`bg-black/60 px-3 py-1 rounded border border-white/20 text-3xl font-bold ${levelTextColor}`}
                    >
                        {t('card.level', { level })}
                    </div>
                </div>
            )}
            {showMob && mob}
            {showMobName && (
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/70 px-6 py-2 rounded-full text-white border-2 border-white/30 text-xl font-bold tracking-wide z-10 shadow-lg whitespace-nowrap min-w-max">
                    {mobName}
                </div>
            )}
        </div>
    );
};

export default CardTop;

import { Crown } from 'lucide-react';
import { useT } from '../../i18n/useT';

/**
 * Colonne de gauche de la carte d'un profil (D-40) : couronne si le profil est parent, sinon case « Parent? »
 * qui demande le contrôle parental (`onAsk`). La case ne fait jamais repasser un parent en non-parent.
 */
const ParentStatus = ({ isParent, onAsk }) => {
    const t = useT();
    return (
        <div className="flex flex-col justify-center items-center px-2 border-r-2 border-white/20">
            {isParent ? (
                <div className="flex flex-col items-center gap-1">
                    <Crown className="fill-yellow-400 text-yellow-600" size={24} />
                    <span className="text-[10px] text-yellow-400 font-bold uppercase">{t('profile.parent')}</span>
                </div>
            ) : (
                <label className="flex flex-col items-center gap-1 cursor-pointer" onClick={(e) => e.stopPropagation()}>
                    <input
                        type="checkbox"
                        checked={false}
                        onChange={(e) => {
                            e.stopPropagation();
                            onAsk();
                        }}
                        className="w-4 h-4 accent-yellow-400 cursor-pointer"
                    />
                    <span className="text-[10px] text-slate-400 font-bold uppercase">
                        {t('profile.parentQuestion')}
                    </span>
                </label>
            )}
        </div>
    );
};

export default ParentStatus;

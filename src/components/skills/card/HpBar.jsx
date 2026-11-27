/** Barre de PV du mob (D-06 étape 5), extraite de SkillCard.jsx. */
import { useT } from '../../../i18n/useT';
const HpBar = ({ percent }) => {
    const t = useT();
    return (
        <div className="bg-[#1a1a1a] p-2 border-t-4 border-b-4 border-black relative">
            <div className="flex justify-between text-gray-400 text-xs mb-1 uppercase">
                <span>{t('card.hp')}</span>
                <span>{percent}%</span>
            </div>
            <div className="w-full h-6 bg-[#333] rounded-full overflow-hidden border-2 border-[#555] relative">
                <div
                    className="h-full bg-gradient-to-r from-red-600 to-red-500 transition-all duration-200"
                    style={{ width: `${percent}%` }}
                ></div>
            </div>
        </div>
    );
};

export default HpBar;

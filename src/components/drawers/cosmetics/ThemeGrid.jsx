/** Choix du thème dans le tiroir des cosmétiques (D-48 : sorti de CosmeticsDrawer.jsx). */
import { Sparkles } from 'lucide-react';
import SafeImage from '../../ui/SafeImage';
import { THEMES_LIST } from '../../../constants/gameData';
import { useT } from '../../../i18n/useT';

const ThemeButton = ({ theme, isActive, onSelect }) => {
    const t = useT();
    return (
        <button
            onClick={() => onSelect(theme.id)}
            disabled={isActive}
            className={`h-24 rounded-lg border-2 overflow-hidden relative transition-all duration-300 shadow-lg group ${
                isActive
                    ? 'border-yellow-400 ring-2 ring-yellow-400/20 opacity-100 cursor-default'
                    : 'border-slate-600 hover:scale-105 hover:border-white opacity-60 hover:opacity-100'
            }`}
        >
            <SafeImage
                src={theme.img}
                alt={t(`themes.${theme.id}.name`)}
                className={`w-full h-full object-cover ${isActive ? 'grayscale-0' : 'grayscale'}`}
            />
            <div
                className={`absolute inset-0 bg-black/60 flex items-center justify-center transition-opacity ${
                    isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                }`}
            >
                <span
                    className={`text-lg font-bold uppercase tracking-widest ${isActive ? 'text-yellow-400' : 'text-white'}`}
                >
                    {t(`themes.${theme.id}.name`)}
                </span>
            </div>
        </button>
    );
};

const ThemeGrid = ({ activeTheme, setActiveTheme }) => {
    const t = useT();
    return (
        <div>
            <h3 className="text-xl text-blue-300 mb-5 font-bold flex items-center gap-3 uppercase tracking-wider">
                <Sparkles size={20} /> {t('cosmetics.themes')}
            </h3>
            {/* D-39 : la liste défile seule (2 rangées visibles), avec une barre visible */}
            <div
                data-testid="theme-list"
                className="grid grid-cols-2 gap-4 max-h-[15rem] overflow-y-auto p-2 pr-3 scrollbar-visible"
            >
                {THEMES_LIST.map((theme) => (
                    <ThemeButton
                        key={theme.id}
                        theme={theme}
                        isActive={activeTheme === theme.id}
                        onSelect={setActiveTheme}
                    />
                ))}
            </div>
        </div>
    );
};

export default ThemeGrid;

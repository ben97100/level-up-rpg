/**
 * Choix de la langue dans les Réglages (D-23) : un bouton par langue disponible (src/i18n/locales/),
 * la langue en cours mise en évidence. Ajouter une langue ne demande pas de toucher à ce composant.
 */
import { Languages } from 'lucide-react';
import { useLanguage, useT } from '../../i18n/useT';

const LanguagePicker = () => {
    const t = useT();
    const { language, setLanguage, languages } = useLanguage();
    return (
        <div>
            <h3 className="text-xl text-blue-300 mb-5 font-bold flex items-center gap-3 uppercase tracking-wider">
                <Languages size={20} /> {t('settings.language')}
            </h3>
            <div className="flex flex-wrap gap-3">
                {languages.map(({ code, name }) => {
                    const current = code === language;
                    return (
                        <button
                            key={code}
                            lang={code}
                            aria-pressed={current}
                            onClick={() => setLanguage(code)}
                            className={`px-5 py-2 rounded-lg border-2 font-bold text-lg transition-all ${
                                current
                                    ? 'border-yellow-400 bg-yellow-400/20 text-yellow-300'
                                    : 'border-slate-600 bg-slate-900/50 text-slate-300 hover:border-slate-400'
                            }`}
                        >
                            {name}
                        </button>
                    );
                })}
            </div>
        </div>
    );
};

export default LanguagePicker;

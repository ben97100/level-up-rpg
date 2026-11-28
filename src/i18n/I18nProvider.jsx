/**
 * Fournit la langue au jeu (D-23) : lue dans la sauvegarde au démarrage, changée depuis les Réglages et sauvegardée.
 * Met aussi à jour `<html lang>` (lecteurs d'écran, césure, correcteur).
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { I18nContext } from './context';
import { resolveLanguage } from './index';
import { defaultSaves } from '../services/saveRepository';

const I18nProvider = ({ saves = defaultSaves, children }) => {
    const [language, setLanguageState] = useState(() => resolveLanguage(saves.readLanguage()));

    const setLanguage = useCallback(
        (code) => {
            const next = resolveLanguage(code);
            saves.writeLanguage(next);
            setLanguageState(next);
        },
        [saves],
    );

    useEffect(() => {
        document.documentElement.lang = language;
    }, [language]);

    const value = useMemo(() => ({ language, setLanguage }), [language, setLanguage]);
    return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export default I18nProvider;

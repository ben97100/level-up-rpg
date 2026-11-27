/** Hooks de traduction (D-23) : `t('clé', { valeur })` dans la langue en cours, et la langue elle-même. */
import { useCallback, useContext } from 'react';
import { I18nContext } from './context';
import { LANGUAGES, translate } from './index';

/** Fonction de traduction dans la langue en cours : `const t = useT(); t('settings.title')`. */
export const useT = () => {
    const { language } = useContext(I18nContext);
    return useCallback((key, values) => translate(language, key, values), [language]);
};

/** Langue en cours, fonction pour la changer, et liste des langues disponibles (pour les Réglages). */
export const useLanguage = () => {
    const { language, setLanguage } = useContext(I18nContext);
    return { language, setLanguage, languages: LANGUAGES };
};

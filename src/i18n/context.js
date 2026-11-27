/**
 * Contexte de la langue (D-23). Sans `I18nProvider` autour, la langue est l'anglais et elle ne change pas :
 * un composant affiché seul (dans un test, par exemple) reste en anglais.
 */
import { createContext } from 'react';
import { DEFAULT_LANGUAGE } from './index';

export const I18nContext = createContext({ language: DEFAULT_LANGUAGE, setLanguage: () => {} });

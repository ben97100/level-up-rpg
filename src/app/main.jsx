import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import LoadingGate from '../components/app/LoadingScreen.jsx';
import { startupImages } from '../domain/preload';
import { fileForTheme } from '../themes/themeFiles';
import I18nProvider from '../i18n/I18nProvider.jsx';
import { defaultSaves } from '../services/saveRepository';
import './index.css';

// D-07 : déplace l'ancienne sauvegarde avant que l'application ne la lise.
defaultSaves.migrateLegacySave();

// D-24 : images de l'écran principal à précharger, selon le thème du profil en cours.
// Calculées une seule fois, hors de React (une nouvelle liste à chaque rendu relancerait le chargement).
const theme = defaultSaves.readSkillsSave(defaultSaves.readCurrentProfile())?.theme;
const images = startupImages(theme, (key, original) => fileForTheme(theme, key, original));

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        {/* D-23 : la langue (sauvegardée) est fournie à l'écran de chargement et au jeu. */}
        <I18nProvider>
            <LoadingGate urls={images}>
                <App />
            </LoadingGate>
        </I18nProvider>
    </React.StrictMode>,
);

import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import LoadingGate from './components/app/LoadingScreen.jsx';
import { startupImages } from './domain/preload';
import { defaultSaves } from './utils/saveRepository';
import './index.css';

// D-07 : déplace l'ancienne sauvegarde avant que l'application ne la lise.
defaultSaves.migrateLegacySave();

// D-24 : images de l'écran principal à précharger, selon le thème du profil en cours.
// Calculées une seule fois, hors de React (une nouvelle liste à chaque rendu relancerait le chargement).
const theme = defaultSaves.readSkillsSave(defaultSaves.readCurrentProfile())?.theme;
const images = startupImages(theme);

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <LoadingGate urls={images}>
            <App />
        </LoadingGate>
    </React.StrictMode>,
);

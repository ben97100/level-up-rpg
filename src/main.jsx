import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import { defaultSaves } from './utils/saveRepository';
import './index.css';

// D-07 : déplace l'ancienne sauvegarde avant que l'application ne la lise.
defaultSaves.migrateLegacySave();

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <App />
    </React.StrictMode>,
);

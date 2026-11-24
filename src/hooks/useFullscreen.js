/**
 * Plein écran (D-05 étape 10), extrait de App.jsx. Le document est injectable pour les tests.
 */
import { useState, useEffect } from 'react';

export const useFullscreen = ({ doc = document } = {}) => {
    const [isFullscreen, setIsFullscreen] = useState(false);

    // Suit le navigateur (touche Échap, bouton du navigateur…).
    useEffect(() => {
        const handleChange = () => setIsFullscreen(!!doc.fullscreenElement);
        doc.addEventListener('fullscreenchange', handleChange);
        return () => doc.removeEventListener('fullscreenchange', handleChange);
    }, [doc]);

    const toggleFullscreen = () => {
        if (!doc.fullscreenElement) {
            doc.documentElement.requestFullscreen().catch((err) => console.warn('Failed to enter fullscreen:', err));
        } else {
            doc.exitFullscreen().catch((err) => console.warn('Failed to exit fullscreen:', err));
        }
    };

    return { isFullscreen, toggleFullscreen };
};

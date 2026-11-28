/**
 * Tiroirs et fenêtres de l'écran principal (D-05 étape 11), extrait de App.jsx.
 * Un seul tiroir ouvert à la fois (menu, réglages, cosmétiques) ; fenêtres de réinitialisation et de bug.
 * Le son de clic est injectable.
 */
import { useState } from 'react';
import { playClick } from '../../services/soundManager';

export const usePanels = ({ onClick = playClick } = {}) => {
    const [drawer, setDrawer] = useState(null); // 'menu' | 'settings' | 'cosmetics' | null
    const [isResetOpen, setIsResetOpen] = useState(false);
    const [isBugReportOpen, setIsBugReportOpen] = useState(false);

    const openDrawer = (name) => {
        setDrawer(name);
        onClick();
    };
    // Fond assombri cliqué : ferme le tiroir.
    const closeDrawer = () => {
        setDrawer(null);
        onClick();
    };
    // Bouton bug : ferme les tiroirs et ouvre la fenêtre.
    const openBugReport = () => {
        setDrawer(null);
        setIsBugReportOpen(true);
        onClick();
    };

    return {
        isOpen: {
            menu: drawer === 'menu',
            settings: drawer === 'settings',
            cosmetics: drawer === 'cosmetics',
            reset: isResetOpen,
            bugReport: isBugReportOpen,
        },
        openDrawer,
        closeDrawer,
        openBugReport,
        closeBugReport: () => setIsBugReportOpen(false),
        openReset: () => setIsResetOpen(true),
        closeReset: () => setIsResetOpen(false),
    };
};

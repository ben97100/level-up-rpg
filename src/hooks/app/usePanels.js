/**
 * Tiroirs et fenêtres de l'écran principal (D-05 étape 11), extrait de App.jsx.
 * Un seul tiroir ouvert à la fois (menu, réglages, cosmétiques) ; fenêtres de réinitialisation et de bug.
 * D-90 : chaque ouverture est notée dans le journal (joint aux rapports de bug) ; D-94 : le tiroir ouvert au moment
 * du rapport de bug est gardé (`bugReportFrom`), car ouvrir la fenêtre de bug ferme les tiroirs.
 * Le son de clic et le journal sont injectables.
 */
import { useState } from 'react';
import { playClick } from '../../services/soundManager';
import { logger } from '../../services/logger';

export const usePanels = ({ onClick = playClick, log = logger } = {}) => {
    const [drawer, setDrawer] = useState(null); // 'menu' | 'settings' | 'cosmetics' | null
    const [isResetOpen, setIsResetOpen] = useState(false);
    const [isBugReportOpen, setIsBugReportOpen] = useState(false);
    const [bugReportFrom, setBugReportFrom] = useState(null);

    const openDrawer = (name) => {
        log.debug(`[jeu] tiroir ouvert : ${name}`);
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
        log.debug('[jeu] rapport de bug ouvert');
        setBugReportFrom(drawer);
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
        bugReportFrom,
        closeBugReport: () => setIsBugReportOpen(false),
        openReset: () => {
            log.debug('[jeu] fenêtre de réinitialisation ouverte');
            setIsResetOpen(true);
        },
        closeReset: () => setIsResetOpen(false),
    };
};

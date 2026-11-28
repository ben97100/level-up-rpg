/**
 * Vérification parentale du Nettoyage (D-06 étape 4), extraite de SkillCard.jsx :
 * « Complete! » ouvre la fenêtre ; la tâche n'est validée que si le parent réussit la vérification.
 */
import { useState } from 'react';

/** @param {{ onConfirm: () => void }} options onConfirm : valide la tâche (appelé après fermeture de la fenêtre). */
export const useParentalCheck = ({ onConfirm }) => {
    const [isOpen, setIsOpen] = useState(false);
    return {
        isOpen,
        open: () => setIsOpen(true),
        close: () => setIsOpen(false),
        verified: () => {
            setIsOpen(false);
            onConfirm();
        },
    };
};

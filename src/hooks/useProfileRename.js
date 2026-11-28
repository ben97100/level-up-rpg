/**
 * Renommage d'un profil depuis sa carte (D-40) : champ ouvert ou fermé, brouillon, enregistrement.
 * - le crayon repart toujours du vrai nom ;
 * - un nom vide ou fait d'espaces est refusé (l'ancien nom est gardé) ;
 * - Entrée enregistre, Échap annule ;
 * - le champ se ferme quand le profil n'est plus celui en cours (sans enregistrer).
 */
import { useState } from 'react';

export const useProfileRename = ({ id, name, isCurrent, onRename }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [draft, setDraft] = useState(name);
    // Le profil cesse d'être en cours : fermer le champ. Ajusté pendant le rendu (pas dans un effet), comme le
    // recommande React pour un état qui dépend d'une prop.
    const [wasCurrent, setWasCurrent] = useState(isCurrent);
    if (wasCurrent !== isCurrent) {
        setWasCurrent(isCurrent);
        if (!isCurrent) setIsEditing(false);
    }

    const start = () => {
        setDraft(name);
        setIsEditing(true);
    };
    const save = () => {
        if (draft.trim()) onRename(id, draft);
        setIsEditing(false);
    };
    const onKeyDown = (e) => {
        if (e.key === 'Enter') save();
        if (e.key === 'Escape') setIsEditing(false);
    };
    return { isEditing, draft, setDraft, start, save, onKeyDown };
};

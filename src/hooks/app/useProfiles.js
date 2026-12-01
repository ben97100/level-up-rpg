/**
 * Hook des profils (D-05 étape 6), extrait de App.jsx :
 * profil en cours, noms, statut parent et leur sauvegarde automatique.
 * La sauvegarde (saves) et le rechargement de la page (reload) sont passés en paramètres.
 * Ce qui touche aussi l'état du jeu (changer de profil, privilèges parent) est relié dans App.jsx.
 */
import { useState, useEffect } from 'react';
import { resetParentStatus, resetProfileName } from '../../domain/profiles';

const reloadPage = () => window.location.reload();

/**
 * @param {{ saves: object, reload?: () => void }} options
 */
export const useProfiles = ({ saves, reload = reloadPage }) => {
    const [currentProfile, setCurrentProfile] = useState(() => saves.readCurrentProfile());
    const [profileNames, setProfileNames] = useState(() => saves.readProfileNames());
    const [parentStatus, setParentStatus] = useState(() => saves.readParentStatus());

    useEffect(() => {
        saves.writeCurrentProfile(currentProfile);
        saves.writeProfileNames(profileNames);
        saves.writeParentStatus(parentStatus);
    }, [saves, currentProfile, profileNames, parentStatus]);

    const renameProfile = (id, newName) => setProfileNames((prev) => ({ ...prev, [id]: newName }));

    const setParentVerified = (id, verified) => setParentStatus((prev) => ({ ...prev, [id]: verified }));

    // Efface la progression du profil en cours et sa bordure (D-80), remet son statut puis son nom
    // (relus dans la sauvegarde, dans cet ordre, comme avant), puis recharge la page.
    const resetProfile = () => {
        saves.removeSkillsSave(currentProfile);
        saves.removeBorderSettings(currentProfile);
        saves.writeParentStatus(resetParentStatus(saves.readParentStatus(), currentProfile));
        saves.writeProfileNames(resetProfileName(saves.readProfileNames(), currentProfile));
        reload();
    };

    return {
        currentProfile,
        profileNames,
        parentStatus,
        selectProfile: setCurrentProfile,
        renameProfile,
        setParentVerified,
        resetProfile,
    };
};

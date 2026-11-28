/**
 * Connexion du jour (D-05 étape 10), extraite de App.jsx : enregistrée une seule fois au démarrage.
 * La règle de date est recordLoginDate (D-13, horloge injectable).
 */
import { useEffect, useRef } from 'react';
import { recordLoginDate } from '../../domain/achievementUtils';

export const useLoginTracking = ({ stats, setStats }) => {
    const trackedRef = useRef(false);

    useEffect(() => {
        if (trackedRef.current) return;
        trackedRef.current = true;
        // recordLoginDate renvoie le même tableau si la date du jour est déjà enregistrée.
        const currentDates = stats.loginDates || [];
        if (recordLoginDate(currentDates) !== currentDates) {
            setStats((prev) => ({ ...prev, loginDates: recordLoginDate(prev.loginDates || []) }));
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []); // une seule fois au démarrage
};

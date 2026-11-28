/**
 * Volumes de la musique et des effets (D-05 étape 10), extraits de App.jsx.
 * Le lecteur de musique et le réglage des effets sont injectables (par défaut : soundManager).
 * Comme avant, les volumes ne sont pas sauvegardés.
 */
import { useState, useEffect, useRef, useCallback } from 'react';
import { getBGMManager, setSfxVolume } from '../../services/soundManager';

const DEFAULT_BGM_VOLUME = 0.3;
const DEFAULT_SFX_VOLUME = 0.5;

export const useAudioSettings = ({ getManager = getBGMManager, applySfxVolume = setSfxVolume } = {}) => {
    const [bgmVol, setBgmVol] = useState(DEFAULT_BGM_VOLUME);
    const [sfxVol, setSfxVol] = useState(DEFAULT_SFX_VOLUME);
    const bgmManager = useRef(getManager());

    useEffect(() => {
        bgmManager.current.setVolume(bgmVol);
    }, [bgmVol]);

    useEffect(() => {
        applySfxVolume(sfxVol);
    }, [sfxVol, applySfxVolume]);

    // Lance la musique au premier combat (il faut une action du joueur), si elle ne joue pas déjà.
    const startBGM = useCallback(() => {
        if (!bgmManager.current.isPlaying) bgmManager.current.play();
    }, []);

    return { bgmVol, setBgmVol, sfxVol, setSfxVol, startBGM };
};

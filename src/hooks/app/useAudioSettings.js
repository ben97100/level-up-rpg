/**
 * Volumes de la musique et des effets (D-05 étape 10), extraits de App.jsx.
 * Le lecteur de musique et le réglage des effets sont injectables (par défaut : soundManager).
 * D-82 : les volumes sont sauvegardés (communs aux 3 profils) et relus au démarrage.
 */
import { useState, useEffect, useRef, useCallback } from 'react';
import { getBGMManager, setSfxVolume } from '../../services/soundManager';
import { defaultSaves } from '../../services/saveRepository';

const DEFAULT_BGM_VOLUME = 0.3;
const DEFAULT_SFX_VOLUME = 0.5;

export const useAudioSettings = ({
    getManager = getBGMManager,
    applySfxVolume = setSfxVolume,
    saves = defaultSaves,
} = {}) => {
    const [bgmVol, setBgmVol] = useState(() => saves.readVolume('bgm') ?? DEFAULT_BGM_VOLUME);
    const [sfxVol, setSfxVol] = useState(() => saves.readVolume('sfx') ?? DEFAULT_SFX_VOLUME);
    const bgmManager = useRef(getManager());

    useEffect(() => {
        bgmManager.current.setVolume(bgmVol);
        saves.writeVolume('bgm', bgmVol);
    }, [bgmVol, saves]);

    useEffect(() => {
        applySfxVolume(sfxVol);
        saves.writeVolume('sfx', sfxVol);
    }, [sfxVol, applySfxVolume, saves]);

    // Lance la musique au premier combat (il faut une action du joueur), si elle ne joue pas déjà.
    const startBGM = useCallback(() => {
        if (!bgmManager.current.isPlaying) bgmManager.current.play();
    }, []);

    return { bgmVol, setBgmVol, sfxVol, setSfxVol, startBGM };
};

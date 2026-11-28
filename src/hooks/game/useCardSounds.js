/**
 * Sons d'une carte de compétence (D-06 étape 6), extraits de SkillCard.jsx, joués par le lecteur injecté (D-14) :
 * clic, paire ou séquence réussie, son « raté », note de l'axolotl (repli sur le clic si elle manque).
 */
import { useCallback } from 'react';
import { BASE_ASSETS } from '../../constants/gameData';
import { playClick, getSfxVolume } from '../../services/soundManager';
import { axolotlNoteFile } from '../../domain/simon';
import { defaultAudioPlayer } from '../../services/audioPlayer';

export const useCardSounds = (audioPlayer = defaultAudioPlayer) => {
    const playSfx = (src) => audioPlayer.play(src, getSfxVolume());
    const note = useCallback(
        (color) => {
            const file = axolotlNoteFile(color);
            if (file) audioPlayer.play(file, getSfxVolume(), { onError: playClick });
            else playClick();
        },
        [audioPlayer],
    );
    return {
        click: playClick,
        match: () => playSfx(BASE_ASSETS.audio.match),
        mismatch: () => playSfx(BASE_ASSETS.audio.mismatch),
        note,
    };
};

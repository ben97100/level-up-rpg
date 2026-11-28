/**
 * Tests unitaires de src/hooks/game/useCardSounds.js (D-06 étape 6).
 */
import { describe, it, expect, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useCardSounds } from '../../../hooks/game/useCardSounds';
import * as soundManager from '../../../services/soundManager';
import { BASE_ASSETS } from '../../../constants/gameData';

vi.mock('../../../services/soundManager', () => ({ playClick: vi.fn(), getSfxVolume: vi.fn(() => 0.4) }));

describe('useCardSounds', () => {
    it('match et mismatch au volume des effets ; note de l’axolotl avec repli sur le clic', () => {
        const audioPlayer = { play: vi.fn() };
        const { result } = renderHook(() => useCardSounds(audioPlayer));
        result.current.match();
        result.current.mismatch();
        result.current.note('Pink');
        expect(audioPlayer.play.mock.calls).toEqual([
            [BASE_ASSETS.audio.match, 0.4],
            [BASE_ASSETS.audio.mismatch, 0.4],
            ['assets/sounds/axolotl/c4.wav', 0.4, { onError: soundManager.playClick }],
        ]);
    });

    it('couleur sans note : clic ; clic : celui du soundManager', () => {
        const { result } = renderHook(() => useCardSounds({ play: vi.fn() }));
        result.current.note('Violet');
        expect(soundManager.playClick).toHaveBeenCalledTimes(1);
        expect(result.current.click).toBe(soundManager.playClick);
    });

    it('lecteur par défaut quand aucun n’est donné', () => {
        const { result } = renderHook(() => useCardSounds());
        expect(typeof result.current.match).toBe('function');
    });
});

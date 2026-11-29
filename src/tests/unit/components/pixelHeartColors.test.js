/**
 * D-60 : couleur d'un pixel du cœur (src/components/ui/pixelHeartColors.js), y compris les cas que les dessins
 * actuels n'utilisent pas (pixel « sombre », valeur inconnue).
 */
import { describe, it, expect } from 'vitest';
import { COLORS, PIXEL, pixelColor } from '../../../components/ui/pixelHeartColors';

describe('pixelColor', () => {
    it('contour noir ; remplissage, ombre et reflet de la palette', () => {
        expect(pixelColor(PIXEL.OUTLINE, COLORS.FILLED)).toBe(COLORS.OUTLINE);
        expect(pixelColor(PIXEL.FILL, COLORS.FILLED)).toBe('#F22830');
        expect(pixelColor(PIXEL.DARK, COLORS.EMPTY)).toBe('#111827');
        expect(pixelColor(PIXEL.HIGHLIGHT, COLORS.EMPTY)).toBe('#374151');
    });

    it('pixel vide ou valeur inconnue : transparent', () => {
        expect(pixelColor(PIXEL.EMPTY, COLORS.FILLED)).toBe('transparent');
        expect(pixelColor(42, COLORS.FILLED)).toBe('transparent');
    });
});

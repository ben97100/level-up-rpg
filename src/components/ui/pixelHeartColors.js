/**
 * Couleurs du cœur en pixels (D-60) : types de pixels, palettes, et couleur d'un pixel. Séparé de PixelHeart.jsx
 * (un fichier de composant n'exporte que des composants, rechargement à chaud de Vite).
 */
// Pixel types for the heart shape grid
export const PIXEL = {
    EMPTY: 0,
    OUTLINE: 1,
    FILL: 2,
    DARK: 3,
    HIGHLIGHT: 4,
};

// Color configuration for filled and empty heart states
export const COLORS = {
    FILLED: {
        fill: '#F22830', // Game red
        dark: '#8B0000', // Dark red shadow
        highlight: '#FFFFFF', // White shine
    },
    EMPTY: {
        fill: '#1f2937', // Dark gray
        dark: '#111827', // Darker gray
        highlight: '#374151', // Light gray
    },
    OUTLINE: '#000000', // Black outline
};

/**
 * Couleur d'un pixel du cœur (D-60 : sortie du composant pour être testée seule). `DARK` n'est utilisé par aucun dessin
 * aujourd'hui, et les pixels vides (0) ne sont pas dessinés : couleur transparente par défaut.
 */
export const pixelColor = (value, palette) => {
    switch (value) {
        case PIXEL.OUTLINE:
            return COLORS.OUTLINE;
        case PIXEL.FILL:
            return palette.fill;
        case PIXEL.DARK:
            return palette.dark;
        case PIXEL.HIGHLIGHT:
            return palette.highlight;
        default:
            return 'transparent';
    }
};

import React from 'react';
import SafeImage from './SafeImage';

// D-48 : taille du conteneur : nombre → pixels ; pourcentage → remplit le parent (100 %) ; sinon telle quelle.
const boxSize = (size) => {
    const normalizedSize = typeof size === 'number' ? `${size}px` : size;
    return normalizedSize.includes('%') ? '100%' : normalizedSize;
};

// Animation du mob : recul s'il est touché, secousse si le boss se soigne, sinon flottement.
const mobAnimation = (isHit, bossHealing) => {
    if (isHit) return 'animate-knockback';
    return bossHealing ? 'animate-shake' : 'animate-bob';
};

/**
 * MobWithAura - Composite component that renders mob and aura as a single element
 *
 * The aura is rendered as a CSS ::before pseudo-element on the container,
 * and the mob image is centered within the same container using flexbox.
 * This ensures perfect alignment because both elements share the exact same
 * positioning context by design.
 *
 * @param {string} mobSrc - Source path for the mob image
 * @param {string} aura - Aura type (rainbow, frost, shadow, lava, gradient, sparkle, plasma, nature)
 * @param {string} displayName - Display name for the mob (with aura adjective)
 * @param {number|string} size - Size in pixels (e.g., 160), percentage (e.g., '100%'), or CSS value
 * @param {boolean} isHit - Whether the mob is being hit (for animation)
 * @param {boolean} bossHealing - Whether boss is healing (for animation)
 * @param {string} className - Additional CSS classes to apply
 */
const MobWithAura = ({
    mobSrc,
    aura,
    displayName,
    size = '100%',
    isHit = false,
    bossHealing = false,
    className = '',
}) => {
    const box = boxSize(size);
    return (
        <div
            className={`mob-with-aura-container ${className}`}
            style={{
                width: box,
                height: box,
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
            }}
            data-aura={aura}
        >
            {/* Aura is rendered via CSS ::before pseudo-element in src/styles/auras.css (D-11) */}
            <SafeImage
                src={mobSrc}
                alt={displayName}
                className={`
                    mob-image
                    relative z-10
                    max-w-full max-h-full
                    object-contain drop-shadow-[4px_4px_0_rgba(0,0,0,0.5)] transition-transform duration-100 
                    ${mobAnimation(isHit, bossHealing)} 
                    ${bossHealing ? 'brightness-150 hue-rotate-90' : ''}
                `}
            />
        </div>
    );
};

export default MobWithAura;

/**
 * Effets de bordure des cartes (cosmétiques) : débloqués par un badge ou par un succès.
 * Déplacés tels quels depuis CosmeticsDrawer.jsx (D-23) : les textes anglais servent aussi de référence aux traductions
 * (src/i18n/dataMessages.js), qui ne peuvent pas importer un composant.
 */
import { Flame, Snowflake, Zap, Skull, Star, Activity, Atom, Droplet, Grid3x3, Gem, Sparkles } from 'lucide-react';

export const BORDER_EFFECTS = [
    { id: 'solid', name: 'Default', badge: null, description: 'Eternal golden radiance', icon: Star },
    { id: 'solid-picker', name: 'Default', badge: 'Wood', description: 'Customizable eternal glow', icon: Star },
    { id: 'gradient', name: 'Copper', badge: 'Stone', description: 'Mesmerizing arcane rotation', icon: Atom },
    { id: 'sparkle', name: 'Cloudy', badge: 'Gold', description: 'Celestial stardust shimmer', icon: Sparkles },
    { id: 'electric', name: 'Lightning Rod', badge: 'Iron', description: 'Thunderous plasma surge', icon: Zap },
    { id: 'lifestream', name: 'Lifestream', badge: 'Emerald', description: 'Flowing ethereal energy', icon: Activity },
    { id: 'frost', name: 'Frost', badge: 'Diamond', description: 'Glacial crystal majesty', icon: Snowflake },
    { id: 'fire', name: 'Magma', badge: 'Black Titanium', description: 'Infernal blazing fury', icon: Flame },
    { id: 'shadow', name: 'Abyss Portal', badge: 'Obsidian', description: 'Abyssal void whispers', icon: Skull },
    { id: 'rainbow', name: 'Legendary!', badge: 'Star', description: 'Prismatic legendary aura', icon: Gem },
];

// Achievement-unlocked border effects
export const ACHIEVEMENT_EFFECTS = [
    { id: 'livewire', name: 'Live Wire', achievement: 'speed_demon', description: 'Volatile electric arcs', icon: Zap },
    {
        id: 'void',
        name: 'Cosmic Void',
        achievement: 'world_ender',
        description: 'Infinite starlit expanse',
        icon: Atom,
    },
    { id: 'toxic', name: 'Toxin', achievement: 'monster_manual', description: 'Caustic acid drip', icon: Droplet },
    {
        id: 'holo',
        name: 'Hologram',
        achievement: 'perfectionist',
        description: 'Digital reality glitch',
        icon: Grid3x3,
    },
    { id: 'crystal', name: 'Crystalline', achievement: 'full_set', description: 'Prismatic shard array', icon: Gem },
];

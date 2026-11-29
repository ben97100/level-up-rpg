/**
 * Tiroir des cosmétiques : choix du thème et de la bordure des cartes. D-48 : découpé en composants rangés dans
 * drawers/cosmetics/ (grille des thèmes, bordure de badge, bordure de succès, styles), avec le même rendu.
 */
import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useT } from '../../i18n/useT';
import { BORDER_EFFECTS, ACHIEVEMENT_EFFECTS } from '../../constants/borderEffects';
import ThemeGrid from './cosmetics/ThemeGrid';
import BorderEffectButton from './cosmetics/BorderEffectButton';
import AchievementEffectButton from './cosmetics/AchievementEffectButton';

// Bordure de badge débloquée ? « Default » (sans badge) l'est toujours.
const isBorderUnlocked = (badge, unlockedBorders) => badge === null || unlockedBorders.includes(badge);

const BorderGrid = ({
    selectedBorder,
    setSelectedBorder,
    borderColor,
    setBorderColor,
    unlockedBorders,
    unlockedAchievements,
}) => {
    const [showColorPicker, setShowColorPicker] = useState(false);
    const select = (effectId) => {
        setSelectedBorder(effectId);
        setShowColorPicker(false);
    };
    // « Default » personnalisable déjà choisi : un clic ouvre ou ferme la palette ; sinon il choisit la bordure.
    const clickBorder = (effectId) => {
        if (effectId === 'solid-picker' && selectedBorder === effectId) setShowColorPicker(!showColorPicker);
        else select(effectId);
    };
    return (
        <div className="grid grid-cols-3 gap-3">
            {BORDER_EFFECTS.map((effect, index) => (
                <BorderEffectButton
                    key={effect.id}
                    effect={effect}
                    index={index}
                    unlocked={isBorderUnlocked(effect.badge, unlockedBorders)}
                    isSelected={selectedBorder === effect.id}
                    showPicker={effect.id === 'solid-picker' && selectedBorder === effect.id && showColorPicker}
                    borderColor={borderColor}
                    setBorderColor={setBorderColor}
                    onClick={() => clickBorder(effect.id)}
                />
            ))}
            {ACHIEVEMENT_EFFECTS.map((effect, index) => (
                <AchievementEffectButton
                    key={effect.id}
                    effect={effect}
                    index={BORDER_EFFECTS.length + index}
                    unlocked={unlockedAchievements.includes(effect.achievement)}
                    isSelected={selectedBorder === effect.id}
                    onClick={() => select(effect.id)}
                />
            ))}
        </div>
    );
};

const CosmeticsDrawer = ({ isOpen, activeTheme, setActiveTheme, unlockedAchievements = [], ...borders }) => {
    const t = useT();
    return (
        <div
            className={`fixed h-full w-[85%] md:w-[60%] bg-[#0f172a]/95 backdrop-blur-xl z-50 border-r-4 border-slate-700 shadow-2xl transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}
            style={{ top: 0, left: 0 }}
        >
            <div className="p-6 h-full flex flex-col justify-start gap-6 overflow-y-auto scrollbar-hide text-slate-200 font-sans">
                <div className="flex justify-between items-center border-b-2 border-slate-700 pb-4 shrink-0">
                    <h2
                        className="text-4xl text-yellow-400 font-bold uppercase tracking-widest drop-shadow-md"
                        style={{ fontFamily: '"VT323", monospace' }}
                    >
                        {t('cosmetics.title')}
                    </h2>
                </div>

                {/* Theme Selection */}
                <ThemeGrid activeTheme={activeTheme} setActiveTheme={setActiveTheme} />

                {/* Border Effect Selection - Optimized Grid Layout */}
                <div>
                    <h3 className="text-xl text-blue-300 mb-4 font-bold flex items-center gap-3 uppercase tracking-wider">
                        <Sparkles size={20} /> {t('cosmetics.borders')}
                    </h3>
                    <BorderGrid unlockedAchievements={unlockedAchievements} {...borders} />
                </div>
            </div>
        </div>
    );
};

export default CosmeticsDrawer;

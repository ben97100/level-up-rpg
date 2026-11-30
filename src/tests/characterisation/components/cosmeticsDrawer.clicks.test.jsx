/**
 * Caractérisation D-60 (avant la simplification des clics) : choix des bordures dans le tiroir des cosmétiques.
 * Bordure débloquée : choisie, palette fermée ; « Default » personnalisable cliqué une 2e fois : ouvre puis ferme la
 * palette ; couleur changée ; bordure de succès débloquée : choisie et marquée active ; bordure verrouillée : bouton
 * désactivé, rien ne change.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import CosmeticsDrawer from '../../../components/drawers/CosmeticsDrawer';

afterEach(cleanup);

const setup = ({ unlockedBorders = ['Wood', 'Stone'], unlockedAchievements = ['speed_demon'] } = {}) => {
    const onSelect = vi.fn();
    const onColor = vi.fn();
    const Harness = () => {
        const [selectedBorder, setSelected] = useState(null);
        const [borderColor, setColor] = useState('#FFD700');
        return (
            <CosmeticsDrawer
                isOpen
                activeTheme="minecraft"
                setActiveTheme={() => {}}
                selectedBorder={selectedBorder}
                setSelectedBorder={(id) => {
                    onSelect(id);
                    setSelected(id);
                }}
                borderColor={borderColor}
                setBorderColor={(color) => {
                    onColor(color);
                    setColor(color);
                }}
                unlockedBorders={unlockedBorders}
                unlockedAchievements={unlockedAchievements}
            />
        );
    };
    const view = render(<Harness />);
    // Bouton d'une bordure : celui qui contient son nom affiché.
    const border = (name) => screen.getAllByText(name)[0].closest('button');
    const picker = () => view.container.querySelector('input[type="color"]');
    return { onSelect, onColor, border, picker, ...view };
};

describe('tiroir des cosmétiques : clics sur les bordures (caractérisation)', () => {
    it('bordure débloquée : choisie', () => {
        const { onSelect, border } = setup();
        fireEvent.click(border('Copper'));
        expect(onSelect).toHaveBeenLastCalledWith('gradient');
    });

    it('« Default » personnalisable : 1er clic le choisit, 2e ouvre la palette, 3e la ferme ; couleur changée', () => {
        const { onSelect, onColor, picker, container } = setup();
        const customDefault = () =>
            container.querySelectorAll('button')[
                [...container.querySelectorAll('button')].findIndex(
                    (b) => b.disabled === false && b.textContent.includes('Customizable'),
                )
            ];
        fireEvent.click(customDefault());
        expect(onSelect).toHaveBeenLastCalledWith('solid-picker');
        expect(picker()).toBeNull();
        fireEvent.click(customDefault());
        expect(picker()).not.toBeNull();
        fireEvent.click(picker()); // le clic dans la palette ne la referme pas
        expect(picker()).not.toBeNull();
        fireEvent.change(picker(), { target: { value: '#00ff00' } });
        expect(onColor).toHaveBeenCalledWith('#00ff00');
        fireEvent.click(customDefault());
        expect(picker()).toBeNull();
        expect(onSelect).toHaveBeenCalledTimes(1);
    });

    it('bordure de succès débloquée : choisie puis marquée active', () => {
        const { onSelect, border, container } = setup();
        fireEvent.click(border('Live Wire'));
        expect(onSelect).toHaveBeenLastCalledWith('livewire');
        expect(border('Live Wire').className).toContain('border-yellow-400');
        expect(container.textContent).toContain('ACTIVE');
    });

    it('bordures verrouillées (badge ou succès manquant) : boutons désactivés, rien ne change', () => {
        const { onSelect, border } = setup({ unlockedBorders: [], unlockedAchievements: [] });
        expect(border('Lifestream').disabled).toBe(true);
        expect(border('Cosmic Void').disabled).toBe(true);
        fireEvent.click(border('Lifestream'));
        fireEvent.click(border('Cosmic Void'));
        expect(onSelect).not.toHaveBeenCalled();
    });
});

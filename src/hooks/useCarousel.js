/**
 * Hook du carrousel de cartes (D-05 étape 4), extrait de App.jsx.
 * Garde la carte sélectionnée et l'état du glissement (souris ou doigt).
 * Les sons et le blocage (pendant un combat) sont passés en paramètres.
 */
import { useState } from 'react';
import { swipeStep } from '../domain/carousel';

/**
 * @param {{ locked: boolean, onMoveLeft: () => void, onMoveRight: () => void }} options
 *   locked : glisser et cliquer une carte sont ignorés (les flèches restent actives, comme avant).
 */
export const useCarousel = ({ locked, onMoveLeft, onMoveRight }) => {
    const [selectedIndex, setSelectedIndex] = useState(0);
    const [isDragging, setIsDragging] = useState(false);
    const [dragStartX, setDragStartX] = useState(0);

    const move = (step) => {
        setSelectedIndex((p) => p + step);
        if (step > 0) onMoveRight();
        else onMoveLeft();
    };

    const dragStart = (clientX) => {
        if (locked) return;
        setIsDragging(true);
        setDragStartX(clientX);
    };

    // Un seul changement de carte par geste.
    const dragMove = (clientX) => {
        if (!isDragging || locked) return;
        const step = swipeStep(dragStartX, clientX);
        if (step === 0) return;
        move(step);
        setIsDragging(false);
    };

    const dragEnd = () => setIsDragging(false);

    const clickCard = (offset) => {
        if (locked || offset === 0) return;
        move(offset);
    };

    return {
        selectedIndex,
        isDragging,
        dragStart,
        dragMove,
        dragEnd,
        clickCard,
        previous: () => move(-1),
        next: () => move(1),
    };
};

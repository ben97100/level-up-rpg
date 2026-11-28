/**
 * Hook du carrousel de cartes (D-05 étape 4), extrait de App.jsx.
 * Garde la carte sélectionnée et l'état du glissement (souris ou doigt).
 * Les sons et le blocage (pendant un combat) sont passés en paramètres.
 */
import { useState } from 'react';
import { swipeStep } from '../../domain/carousel';

/**
 * @param {{ locked: boolean, onMoveLeft: () => void, onMoveRight: () => void }} options
 *   locked : glisser, cliquer une carte et les flèches sont ignorés (pendant un combat ; flèches bloquées depuis D-29).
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

    // Flèches gauche / droite : bloquées pendant un combat, comme glisser et cliquer (D-29).
    const arrow = (step) => () => {
        if (!locked) move(step);
    };

    return {
        selectedIndex,
        isDragging,
        dragStart,
        dragMove,
        dragEnd,
        clickCard,
        previous: arrow(-1),
        next: arrow(1),
    };
};

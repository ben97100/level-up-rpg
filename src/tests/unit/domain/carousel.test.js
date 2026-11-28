/**
 * Tests unitaires de src/domain/carousel.js (D-05 étape 4).
 * Fonctions pures : on les appelle directement, sans afficher le jeu.
 */
import { describe, it, expect } from 'vitest';
import { visibleItems, swipeStep, VISIBLE_RANGE, SWIPE_THRESHOLD } from '../../../domain/carousel';

const data = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
const ids = (items) => items.map((item) => item.id);

describe('visibleItems', () => {
    it('7 cartes par défaut, de la position -3 à +3, la carte choisie au centre', () => {
        const items = visibleItems(0, data);
        expect(VISIBLE_RANGE).toBe(3);
        expect(items.map((item) => item.offset)).toEqual([-3, -2, -1, 0, 1, 2, 3]);
        expect(items[3]).toEqual({ id: 'a', offset: 0, key: 0 });
    });

    it('boucle dans les deux sens', () => {
        expect(ids(visibleItems(0, data))).toEqual(['a', 'b', 'c', 'a', 'b', 'c', 'a']);
        expect(ids(visibleItems(-4, data, 1))).toEqual(['b', 'c', 'a']);
        expect(ids(visibleItems(7, data, 1))).toEqual(['a', 'b', 'c']);
    });

    it('les clés suivent l’index (sans boucler), pour l’animation', () => {
        expect(visibleItems(10, data, 1).map((item) => item.key)).toEqual([9, 10, 11]);
    });

    it('ne modifie pas les données reçues', () => {
        visibleItems(0, data);
        expect(data[0]).toEqual({ id: 'a' });
    });
});

describe('swipeStep', () => {
    it('seuil de 100 px par défaut', () => {
        expect(SWIPE_THRESHOLD).toBe(100);
        expect(swipeStep(300, 200)).toBe(1);
        expect(swipeStep(300, 400)).toBe(-1);
        expect(swipeStep(300, 201)).toBe(0);
        expect(swipeStep(300, 399)).toBe(0);
    });

    it('seuil personnalisé', () => {
        expect(swipeStep(0, -10, 10)).toBe(1);
        expect(swipeStep(0, 9, 10)).toBe(0);
    });
});

/**
 * Caractérisation D-43 (avant le jeu de trivia) : les jeux à question fixe (Memory, Motifs) et les types inconnus.
 * Le trivia sera un jeu à question fixe : son composant détecte la question suivante parce que `createChallenge`
 * renvoie un NOUVEL objet à chaque appel. Ce test fige cette propriété, sur le code actuel.
 */
import { describe, it, expect } from 'vitest';
import { createChallenge, MANUAL_CHALLENGE } from '../../../domain/challenges';

describe('jeux à question fixe : un nouvel objet à chaque appel (D-43)', () => {
    it.each([
        ['memory', { type: 'memory', question: 'Find Pairs!', answer: 'WIN' }],
        ['patterns', { type: 'patterns', question: 'Simon Says!', answer: 'WIN' }],
    ])('%s : même contenu, objets différents', (type, expected) => {
        const first = createChallenge(type, 1);
        const second = createChallenge(type, 7);
        expect(first).toEqual(expected);
        expect(second).toEqual(expected);
        expect(first).not.toBe(second);
    });

    it('modifier la question reçue ne change pas la suivante (la fiche du jeu n’est pas partagée)', () => {
        const first = createChallenge('memory', 1);
        first.question = 'modifiée';
        expect(createChallenge('memory', 1).question).toBe('Find Pairs!');
    });
});

describe('types sans question à générer ni fiche fixe : la question « manuelle »', () => {
    it.each(['cleaning', 'jeu-inconnu'])('%s : MANUAL_CHALLENGE, copiée à chaque appel', (type) => {
        const challenge = createChallenge(type, 3);
        expect(challenge).toEqual(MANUAL_CHALLENGE);
        expect(challenge).not.toBe(MANUAL_CHALLENGE);
    });
});

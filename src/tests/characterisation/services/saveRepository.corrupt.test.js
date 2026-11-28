/**
 * Caractérisation des lectures de saveRepository face à une sauvegarde abîmée (D-08).
 * - Tests normaux : ce qui doit rester (valeur absente, valide, objet incomplet gardé tel quel).
 * - D-08 corrigé : JSON cassé ou de mauvais type → valeurs par défaut ; profil en cours invalide → profil 1.
 *   (Écrits d'abord en `it.fails`, verts sur l'ancien code, puis passés en tests normaux avec le correctif.)
 * Stockage en mémoire : aucun localStorage.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { createSaveRepository, DEFAULT_PROFILE_NAMES, DEFAULT_PARENT_STATUS } from '../../../services/saveRepository';
import { createMemoryStorage } from '../../../services/storage';

const saves = (initial) => createSaveRepository(createMemoryStorage(initial));
const BAD_JSON = '{pas du json';
const WRONG_TYPES = ['null', '[]', '"texte"', '5', 'true'];

afterEach(() => vi.restoreAllMocks());

describe('noms des profils : ce qui doit rester (caractérisation)', () => {
    it('absent : noms par défaut ; valide : relu tel quel ; incomplet : gardé tel quel', () => {
        expect(saves({}).readProfileNames()).toEqual(DEFAULT_PROFILE_NAMES);
        const names = { 1: 'Tom', 2: 'Léa', 3: 'Zoé' };
        expect(saves({ heroProfileNames_v1: JSON.stringify(names) }).readProfileNames()).toEqual(names);
        expect(saves({ heroProfileNames_v1: '{"1":"Tom"}' }).readProfileNames()).toEqual({ 1: 'Tom' });
    });
});

describe('noms des profils : D-08 corrigé', () => {
    it('D-08 : JSON cassé → noms par défaut', () => {
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        expect(saves({ heroProfileNames_v1: BAD_JSON }).readProfileNames()).toEqual(DEFAULT_PROFILE_NAMES);
    });

    it.each(WRONG_TYPES)('D-08 : JSON valide mais pas un objet (%s) → noms par défaut', (raw) => {
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        expect(saves({ heroProfileNames_v1: raw }).readProfileNames()).toEqual(DEFAULT_PROFILE_NAMES);
    });
});

describe('statut parent : ce qui doit rester (caractérisation)', () => {
    it('absent : par défaut ; valide : relu tel quel ; incomplet : gardé tel quel', () => {
        expect(saves({}).readParentStatus()).toEqual(DEFAULT_PARENT_STATUS);
        const status = { 1: true, 2: false, 3: false };
        expect(saves({ heroParentStatus_v1: JSON.stringify(status) }).readParentStatus()).toEqual(status);
        expect(saves({ heroParentStatus_v1: '{"2":true}' }).readParentStatus()).toEqual({ 2: true });
    });
});

describe('statut parent : D-08 corrigé', () => {
    it('D-08 : JSON cassé → statut par défaut', () => {
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        expect(saves({ heroParentStatus_v1: BAD_JSON }).readParentStatus()).toEqual(DEFAULT_PARENT_STATUS);
    });

    it.each(WRONG_TYPES)('D-08 : JSON valide mais pas un objet (%s) → statut par défaut', (raw) => {
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        expect(saves({ heroParentStatus_v1: raw }).readParentStatus()).toEqual(DEFAULT_PARENT_STATUS);
    });
});

describe('profil en cours : ce qui doit rester (caractérisation)', () => {
    it.each([
        [undefined, 1],
        ['1', 1],
        ['2', 2],
        ['3', 3],
    ])('valeur %s → profil %i', (raw, expected) => {
        expect(saves(raw === undefined ? {} : { currentProfile_v1: raw }).readCurrentProfile()).toBe(expected);
    });
});

describe('profil en cours : D-08 corrigé', () => {
    it.each(['abc', '0', '9', '-1', '2abc'])('D-08 : valeur invalide (%s) → profil 1', (raw) => {
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        expect(saves({ currentProfile_v1: raw }).readCurrentProfile()).toBe(1);
    });
});

describe('délai du Phantom : la lecture renvoie le texte brut (caractérisation)', () => {
    it('absent : null ; présent : le texte tel quel, même illisible', () => {
        expect(saves({}).readPhantomCooldown()).toBeNull();
        expect(saves({ phantomEvent_lastSpawn_v1: 'abc' }).readPhantomCooldown()).toBe('abc');
    });
});

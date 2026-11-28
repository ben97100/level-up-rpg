/**
 * Tests unitaires des lectures protégées de saveRepository (D-08) :
 * avertissement qui cite la clé, copies des valeurs par défaut, lecture sans effet de bord.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createSaveRepository, DEFAULT_PROFILE_NAMES } from '../../../services/saveRepository';
import { createMemoryStorage } from '../../../services/storage';

let warn;
beforeEach(() => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

const make = (initial) => {
    const store = createMemoryStorage(initial);
    const set = vi.spyOn(store, 'set');
    return { saves: createSaveRepository(store), set };
};

describe('lecture protégée des objets JSON (D-08)', () => {
    it('JSON cassé : avertissement qui cite la clé', () => {
        make({ heroParentStatus_v1: '{oops' }).saves.readParentStatus();
        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn.mock.calls[0][0]).toContain('heroParentStatus_v1');
    });

    it('JSON valide mais pas un objet : avertissement qui cite la clé', () => {
        make({ heroProfileNames_v1: 'null' }).saves.readProfileNames();
        expect(warn.mock.calls[0][0]).toContain('heroProfileNames_v1');
    });

    it('valeur valide ou absente : aucun avertissement', () => {
        const { saves } = make({ heroProfileNames_v1: '{"1":"Tom"}' });
        saves.readProfileNames();
        saves.readParentStatus();
        expect(warn).not.toHaveBeenCalled();
    });

    it('valeurs par défaut renvoyées en copie : modifier le résultat ne change pas la constante', () => {
        const names = make({ heroProfileNames_v1: '{oops' }).saves.readProfileNames();
        names[1] = 'modifié';
        expect(DEFAULT_PROFILE_NAMES[1]).toBe('Player 1');
    });

    it('la lecture n’écrit rien (la valeur abîmée reste en place)', () => {
        const { saves, set } = make({ heroProfileNames_v1: '{oops', currentProfile_v1: 'abc' });
        saves.readProfileNames();
        saves.readCurrentProfile();
        expect(set).not.toHaveBeenCalled();
    });
});

describe('profil en cours (D-08)', () => {
    it('invalide : profil 1, avertissement qui cite la clé et la valeur', () => {
        expect(make({ currentProfile_v1: 'abc' }).saves.readCurrentProfile()).toBe(1);
        expect(warn.mock.calls[0][0]).toContain('currentProfile_v1');
        expect(warn.mock.calls[0][0]).toContain('abc');
    });

    it('vide : profil 1, sans avertissement', () => {
        expect(make({ currentProfile_v1: '' }).saves.readCurrentProfile()).toBe(1);
        expect(warn).not.toHaveBeenCalled();
    });
});

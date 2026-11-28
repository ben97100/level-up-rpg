import { describe, it, expect, beforeEach } from 'vitest';
import { createLocalStorageAdapter, createMemoryStorage } from '../../../services/storage';

// Contract commun aux deux implémentations.
const contract = (name, make) => {
    describe(`${name} : contrat commun`, () => {
        it('renvoie null pour une clé absente', () => {
            expect(make().get('absente')).toBeNull();
        });

        it('relit la valeur écrite', () => {
            const s = make();
            expect(s.set('k', 'v')).toBe(true);
            expect(s.get('k')).toBe('v');
        });

        it('convertit la valeur en chaîne', () => {
            const s = make();
            s.set('n', 42);
            expect(s.get('n')).toBe('42');
        });

        it('écrase une valeur existante', () => {
            const s = make();
            s.set('k', 'a');
            s.set('k', 'b');
            expect(s.get('k')).toBe('b');
        });

        it('remove supprime la clé', () => {
            const s = make();
            s.set('k', 'v');
            s.remove('k');
            expect(s.get('k')).toBeNull();
        });
    });
};

contract('memory', () => createMemoryStorage());
contract('localStorage', () => createLocalStorageAdapter(localStorage));

describe('createMemoryStorage', () => {
    it('accepte des valeurs initiales', () => {
        const s = createMemoryStorage({ a: 1, b: 'x' });
        expect(s.get('a')).toBe('1');
        expect(s.get('b')).toBe('x');
    });

    it("n'écrit jamais dans le localStorage réel", () => {
        localStorage.clear();
        createMemoryStorage().set('k', 'v');
        expect(localStorage.getItem('k')).toBeNull();
    });
});

describe('createLocalStorageAdapter : erreurs du navigateur', () => {
    const broken = {
        getItem() {
            throw new Error('SecurityError');
        },
        setItem() {
            throw new Error('QuotaExceededError');
        },
        removeItem() {
            throw new Error('SecurityError');
        },
    };

    it('get renvoie null au lieu de lever une erreur', () => {
        expect(createLocalStorageAdapter(broken).get('k')).toBeNull();
    });

    it('set renvoie false au lieu de lever une erreur (quota dépassé)', () => {
        expect(createLocalStorageAdapter(broken).set('k', 'v')).toBe(false);
    });

    it('remove ne lève pas d erreur', () => {
        expect(() => createLocalStorageAdapter(broken).remove('k')).not.toThrow();
    });
});

describe('createLocalStorageAdapter : utilisation réelle', () => {
    beforeEach(() => localStorage.clear());

    it('écrit dans le storage injecté', () => {
        const fake = createMemoryStorageAsWebStorage();
        createLocalStorageAdapter(fake).set('k', 'v');
        expect(fake.getItem('k')).toBe('v');
    });
});

// Petit faux Storage (API Web) pour vérifier que l'adaptateur délègue bien.
function createMemoryStorageAsWebStorage() {
    const data = new Map();
    return {
        getItem: (k) => (data.has(k) ? data.get(k) : null),
        setItem: (k, v) => data.set(k, String(v)),
        removeItem: (k) => data.delete(k),
    };
}

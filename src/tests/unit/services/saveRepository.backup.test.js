/**
 * Tests unitaires de la copie de secours d'une progression illisible (D-17), dans src/services/saveRepository.js.
 * Stockage en mémoire : aucun localStorage.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createSaveRepository, corruptSkillsKey, skillsKey, LEGACY_SKILLS_KEY } from '../../../services/saveRepository';
import { createMemoryStorage } from '../../../services/storage';

const BROKEN = '{"skills":{"math":{"level":42';
let warn;

beforeEach(() => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

describe('corruptSkillsKey', () => {
    it('clé de la progression suivie de « _corrupt »', () => {
        expect(corruptSkillsKey(2)).toBe('heroSkills_v23_p2_corrupt');
        expect(corruptSkillsKey(3)).toBe(`${skillsKey(3)}_corrupt`);
    });
});

describe('readSkillsSave : progression illisible', () => {
    it('renvoie null et copie la valeur brute, sans toucher à la clé d’origine', () => {
        const store = createMemoryStorage({ heroSkills_v23_p2: BROKEN });
        expect(createSaveRepository(store).readSkillsSave(2)).toBeNull();
        expect(store.get('heroSkills_v23_p2_corrupt')).toBe(BROKEN);
        expect(store.get('heroSkills_v23_p2')).toBe(BROKEN);
    });

    it('avertissement : cite la clé abîmée et la clé de secours, avec l’erreur', () => {
        createSaveRepository(createMemoryStorage({ heroSkills_v23_p1: BROKEN })).readSkillsSave(1);
        expect(warn).toHaveBeenCalledWith(
            '[saveRepository] « heroSkills_v23_p1 » illisible : copie gardée dans « heroSkills_v23_p1_corrupt », progression neuve utilisée',
            expect.any(SyntaxError),
        );
    });

    it('une copie déjà présente n’est jamais écrasée (la plus ancienne est la plus précieuse)', () => {
        const store = createMemoryStorage({ heroSkills_v23_p1: '{autre', heroSkills_v23_p1_corrupt: BROKEN });
        createSaveRepository(store).readSkillsSave(1);
        expect(store.get('heroSkills_v23_p1_corrupt')).toBe(BROKEN);
        expect(warn.mock.calls[0][0]).toContain('copie gardée dans « heroSkills_v23_p1_corrupt »');
    });

    it('écriture refusée (stockage plein) : renvoie null, avertissement « copie impossible », rien ne plante', () => {
        const store = { ...createMemoryStorage({ heroSkills_v23_p1: BROKEN }), set: vi.fn(() => false) };
        expect(createSaveRepository(store).readSkillsSave(1)).toBeNull();
        expect(warn.mock.calls[0][0]).toBe(
            '[saveRepository] « heroSkills_v23_p1 » illisible : copie impossible, progression neuve utilisée',
        );
    });

    it('profil 1, clé legacy illisible (pas de _p1) : copie dans la clé de secours du profil 1', () => {
        const store = createMemoryStorage({ [LEGACY_SKILLS_KEY]: BROKEN });
        createSaveRepository(store).readSkillsSave(1);
        expect(store.get('heroSkills_v23_p1_corrupt')).toBe(BROKEN);
    });
});

describe('readSkillsSave : pas de copie quand tout va bien', () => {
    it.each([
        ['sauvegarde valide', { heroSkills_v23_p1: '{"theme":"spy"}' }],
        ['sauvegarde absente', {}],
    ])('%s : aucune clé de secours, aucun avertissement', (_label, initial) => {
        const store = createMemoryStorage(initial);
        createSaveRepository(store).readSkillsSave(1);
        expect(store.get('heroSkills_v23_p1_corrupt')).toBeNull();
        expect(warn).not.toHaveBeenCalled();
    });
});

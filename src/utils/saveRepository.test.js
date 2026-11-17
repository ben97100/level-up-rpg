import { describe, it, expect, vi, afterEach } from 'vitest';
import { createSaveRepository, skillsKey, LEGACY_SKILLS_KEY } from './saveRepository';
import { createMemoryStorage } from './storage';

afterEach(() => vi.restoreAllMocks());

const make = (initial = {}) => {
    const store = createMemoryStorage(initial);
    return { store, saves: createSaveRepository(store) };
};

describe('clés', () => {
    it('gardent les noms historiques', () => {
        expect(skillsKey(2)).toBe('heroSkills_v23_p2');
        expect(LEGACY_SKILLS_KEY).toBe('heroSkills_v23');
    });
});

describe('progression', () => {
    it('relit ce qui a été écrit', () => {
        const { saves } = make();
        saves.writeSkillsSave(1, { skills: { math: { level: 3 } }, theme: 'kpop', stats: {} });
        expect(saves.readSkillsSave(1).skills.math.level).toBe(3);
    });

    it('renvoie null si la clé est absente', () => {
        expect(make().saves.readSkillsSave(2)).toBeNull();
    });

    it('renvoie null si le JSON est invalide, et journalise', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const { saves } = make({ heroSkills_v23_p1: '{pas du json' });
        expect(saves.readSkillsSave(1)).toBeNull();
        expect(warn).toHaveBeenCalled();
    });

    it('repli sur la clé legacy pour le profil 1 seulement', () => {
        const legacy = JSON.stringify({ skills: { math: { level: 4 } } });
        const { saves } = make({ heroSkills_v23: legacy });
        expect(saves.readSkillsSave(1).skills.math.level).toBe(4);
        expect(saves.readSkillsSave(2)).toBeNull();
    });

    it('la clé propre au profil prime sur la legacy', () => {
        const { saves } = make({
            heroSkills_v23: JSON.stringify({ theme: 'old' }),
            heroSkills_v23_p1: JSON.stringify({ theme: 'new' }),
        });
        expect(saves.readSkillsSave(1).theme).toBe('new');
    });

    it('removeSkillsSave pour le profil 1 supprime aussi la legacy', () => {
        const { store, saves } = make({
            heroSkills_v23: '{}',
            heroSkills_v23_p1: '{}',
            heroSkills_v23_p2: '{}',
        });
        saves.removeSkillsSave(1);
        expect(store.get('heroSkills_v23_p1')).toBeNull();
        expect(store.get('heroSkills_v23')).toBeNull();
        expect(store.get('heroSkills_v23_p2')).toBe('{}');
    });

    it('removeSkillsSave pour le profil 2 ne touche pas la legacy', () => {
        const { store, saves } = make({ heroSkills_v23: '{}', heroSkills_v23_p2: '{}' });
        saves.removeSkillsSave(2);
        expect(store.get('heroSkills_v23')).toBe('{}');
    });
});

describe('profil courant', () => {
    it('vaut 1 par défaut, puis la valeur écrite', () => {
        const { saves } = make();
        expect(saves.readCurrentProfile()).toBe(1);
        saves.writeCurrentProfile(3);
        expect(saves.readCurrentProfile()).toBe(3);
    });
});

describe('noms et statut parental', () => {
    it('renvoie les valeurs par défaut sans écriture préalable', () => {
        const { saves } = make();
        expect(saves.readProfileNames()).toEqual({ 1: 'Player 1', 2: 'Player 2', 3: 'Player 3' });
        expect(saves.readParentStatus()).toEqual({ 1: false, 2: false, 3: false });
    });

    it('les valeurs par défaut sont des copies (pas partagées entre appels)', () => {
        const { saves } = make();
        saves.readProfileNames()[1] = 'modifié';
        expect(saves.readProfileNames()[1]).toBe('Player 1');
    });

    it('lève une erreur sur JSON invalide (D-08 : comportement conservé)', () => {
        const { saves } = make({ heroProfileNames_v1: '{pas du json' });
        expect(() => saves.readProfileNames()).toThrow();
    });
});

describe('cosmétiques et Phantom', () => {
    it('renvoient null quand rien n a été écrit', () => {
        const { saves } = make();
        expect(saves.readBorderEffect(1)).toBeNull();
        expect(saves.readBorderColor(1)).toBeNull();
        expect(saves.readPhantomCooldown()).toBeNull();
    });

    it('relisent les valeurs écrites par profil', () => {
        const { saves } = make();
        saves.writeBorderEffect(2, 'gold');
        saves.writeBorderColor(2, '#000000');
        saves.writePhantomCooldown('123');
        expect(saves.readBorderEffect(2)).toBe('gold');
        expect(saves.readBorderColor(2)).toBe('#000000');
        expect(saves.readPhantomCooldown()).toBe('123');
    });
});

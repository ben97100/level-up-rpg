import { describe, it, expect, vi, afterEach } from 'vitest';
import { createSaveRepository, skillsKey, LEGACY_SKILLS_KEY } from '../../../services/saveRepository';
import { createMemoryStorage } from '../../../services/storage';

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

    it('JSON invalide : valeurs par défaut (D-08 corrigé ; avant, une erreur était levée)', () => {
        const { saves } = make({ heroProfileNames_v1: '{pas du json' });
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        expect(saves.readProfileNames()).toEqual({ 1: 'Player 1', 2: 'Player 2', 3: 'Player 3' });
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

describe('migrateLegacySave (D-07) : heroSkills_v23 -> heroSkills_v23_p1', () => {
    const legacy = JSON.stringify({ skills: { math: { level: 4 } }, theme: 'kpop', stats: {} });
    const current = JSON.stringify({ skills: { math: { level: 9 } }, theme: 'spy', stats: {} });

    it("ne fait rien sans clé legacy ('none')", () => {
        const { store, saves } = make({ heroSkills_v23_p1: current });
        expect(saves.migrateLegacySave()).toBe('none');
        expect(store.get('heroSkills_v23_p1')).toBe(current);
    });

    it("copie la legacy à l'identique vers _p1, puis la supprime ('migrated')", () => {
        const { store, saves } = make({ heroSkills_v23: legacy });
        expect(saves.migrateLegacySave()).toBe('migrated');
        expect(store.get('heroSkills_v23_p1')).toBe(legacy);
        expect(store.get('heroSkills_v23')).toBeNull();
    });

    it("supprime la legacy quand _p1 existe et est lisible ('cleaned')", () => {
        const { store, saves } = make({ heroSkills_v23: legacy, heroSkills_v23_p1: current });
        expect(saves.migrateLegacySave()).toBe('cleaned');
        expect(store.get('heroSkills_v23_p1')).toBe(current);
        expect(store.get('heroSkills_v23')).toBeNull();
    });

    it("garde la legacy quand _p1 est corrompu ('kept')", () => {
        const { store, saves } = make({ heroSkills_v23: legacy, heroSkills_v23_p1: '{pas du json' });
        expect(saves.migrateLegacySave()).toBe('kept');
        expect(store.get('heroSkills_v23')).toBe(legacy);
        expect(store.get('heroSkills_v23_p1')).toBe('{pas du json');
    });

    it("garde la legacy quand elle est corrompue, sans écrire _p1 ('kept')", () => {
        const { store, saves } = make({ heroSkills_v23: '{pas du json' });
        expect(saves.migrateLegacySave()).toBe('kept');
        expect(store.get('heroSkills_v23')).toBe('{pas du json');
        expect(store.get('heroSkills_v23_p1')).toBeNull();
    });

    it("garde la legacy si l'écriture échoue ('failed')", () => {
        const store = createMemoryStorage({ heroSkills_v23: legacy });
        const failing = { ...store, set: () => false };
        expect(createSaveRepository(failing).migrateLegacySave()).toBe('failed');
        expect(store.get('heroSkills_v23')).toBe(legacy);
    });

    it("garde la legacy si la relecture diffère de ce qui a été écrit ('failed')", () => {
        const store = createMemoryStorage({ heroSkills_v23: legacy });
        const lossy = { ...store, set: (key) => store.set(key, '{}') };
        expect(createSaveRepository(lossy).migrateLegacySave()).toBe('failed');
        expect(store.get('heroSkills_v23')).toBe(legacy);
    });

    it('est idempotente : un 2e passage ne change plus rien', () => {
        const { store, saves } = make({ heroSkills_v23: legacy });
        saves.migrateLegacySave();
        expect(saves.migrateLegacySave()).toBe('none');
        expect(store.get('heroSkills_v23_p1')).toBe(legacy);
    });

    it('après migration, le profil 1 se charge comme avant', () => {
        const { saves } = make({ heroSkills_v23: legacy });
        const before = saves.readSkillsSave(1);
        saves.migrateLegacySave();
        expect(saves.readSkillsSave(1)).toEqual(before);
    });
});

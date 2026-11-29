/**
 * Caractérisation de getProfileStats (D-05 étape 3), dans App.jsx : le résumé de chaque profil
 * affiché dans Réglages → Select File. ProfileCard est remplacé par une version de test qui
 * enregistre les données reçues (prop `stats`) ; le reste du jeu est réel.
 * Ces tests ne doivent pas être modifiés pendant le refactoring.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, cleanup } from '@testing-library/react';
import App from '../../../app/App';

const received = {};
vi.mock('../../../components/profile/ProfileCard', () => ({
    default: (props) => {
        received[props.id] = props.stats;
        return null;
    },
}));

const seedProfile = (id, data) => localStorage.setItem(`heroSkills_v23_p${id}`, JSON.stringify(data));
const openSettings = () => {
    const { container } = render(<App />);
    fireEvent.click(container.querySelector('button[style*="left: 24px"]')); // bouton Réglages
};

beforeEach(() => {
    localStorage.clear();
    for (const id of Object.keys(received)) delete received[id];
    vi.spyOn(Math, 'random').mockReturnValue(0);
    // jsdom ne joue pas d'audio : play() renvoie une promesse, comme dans un navigateur (clic du bouton Réglages).
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.resolve());
});

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

describe('getProfileStats : profil en cours (caractérisation)', () => {
    it('calculé à partir des compétences en mémoire : les compétences absentes comptent pour 1', () => {
        seedProfile(1, { skills: { math: { level: 7 } }, theme: 'spy', stats: {} });
        openSettings();
        // 7 (maths) + 6 compétences créées au niveau 1
        expect(received[1]).toMatchObject({ totalLevel: 13, highestLevel: 7, theme: 'spy' });
        expect(Object.keys(received[1].skills)).toHaveLength(7);
        expect(received[1].skills.math.level).toBe(7);
    });

    it('nouveau profil : 7 compétences au niveau 1, thème par défaut', () => {
        openSettings();
        expect(received[1]).toMatchObject({ totalLevel: 7, highestLevel: 1, theme: 'minecraft' });
    });
});

describe('getProfileStats : autres profils, lus dans leur sauvegarde (caractérisation)', () => {
    it('niveau total, niveau max, compétences et thème sauvegardés', () => {
        seedProfile(2, { skills: { math: { level: 3 }, reading: { level: 5 } }, theme: 'kpop', stats: {} });
        openSettings();
        expect(received[2]).toEqual({
            totalLevel: 8,
            highestLevel: 5,
            skills: { math: { level: 3 }, reading: { level: 5 } },
            theme: 'kpop',
        });
    });

    it('profil vide : null', () => {
        openSettings();
        expect(received[2]).toBeNull();
        expect(received[3]).toBeNull();
    });

    it('ancien format sans enveloppe { skills } et sans thème : thème par défaut', () => {
        seedProfile(3, { math: { level: 4 } });
        openSettings();
        expect(received[3]).toEqual({
            totalLevel: 4,
            highestLevel: 4,
            skills: { math: { level: 4 } },
            theme: 'minecraft',
        });
    });

    it('les niveaux non numériques et les compétences vides sont ignorés dans le total', () => {
        seedProfile(2, { skills: { math: { level: '9' }, reading: { level: 2 }, writing: null }, theme: 'spy' });
        openSettings();
        expect(received[2]).toMatchObject({ totalLevel: 2, highestLevel: 2 });
    });

    it('sauvegarde corrompue : null', () => {
        localStorage.setItem('heroSkills_v23_p2', '{pas du json');
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        openSettings();
        expect(received[2]).toBeNull();
    });
});

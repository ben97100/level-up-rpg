/**
 * Caractérisation D-22 (avant le vrai rapport de bug) : parcours dans le jeu complet, tel qu'aujourd'hui.
 * - le bouton « bug » (coin en bas à droite) ouvre la fenêtre, ferme un tiroir ouvert et joue le clic ;
 * - la fenêtre affiche son titre et son sous-titre ; un clic sur le fond la ferme ;
 * - rien n'est envoyé, téléchargé ni ouvert (aucun fetch, aucun fichier, aucune fenêtre, aucun mailto),
 *   et la sauvegarde n'est pas modifiée par l'ouverture.
 * Les textes de la fenêtre sont aussi figés par i18n.components.english (snapshot « signaler un bug »).
 * D-22 (modifié avec accord) : le dernier test vérifiait que la fenêtre n'avait ni champ ni bouton (défaut corrigé) ;
 * il vérifie maintenant qu'à l'ouverture rien ne part encore et que le formulaire de rapport est proposé.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import App from '../../../app/App';
import * as sounds from '../../../services/soundManager';

vi.mock('../../../services/soundManager', async (importOriginal) => {
    const original = await importOriginal();
    const mocked = {};
    for (const [name, value] of Object.entries(original)) {
        mocked[name] = typeof value === 'function' ? vi.fn() : value;
    }
    mocked.getBGMManager = vi.fn(() => ({ isPlaying: false, play: vi.fn(), setVolume: vi.fn() }));
    mocked.getSfxVolume = vi.fn(() => 0.5);
    return mocked;
});

let container;
const bugButton = () => container.querySelector('svg.lucide-bug').closest('button');
const modalBackdrop = () => container.querySelector('.absolute.inset-0.bg-black\\/70');
const savedState = () => JSON.stringify(Object.entries(localStorage).sort());

beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.resolve());
    ({ container } = render(<App />));
});

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

describe('fenêtre de rapport de bug : ouverture et fermeture (caractérisation D-22)', () => {
    it('fermée au départ', () => {
        expect(screen.queryByText('Discovered a bug?')).toBeNull();
    });

    it('le bouton bug ouvre la fenêtre (titre et sous-titre) et joue le clic', () => {
        fireEvent.click(bugButton());
        expect(screen.getByText('Discovered a bug?')).toBeTruthy();
        expect(screen.getByText('Whoa... That sucks...')).toBeTruthy();
        expect(sounds.playClick).toHaveBeenCalledTimes(1);
    });

    it('un tiroir ouvert (Réglages) se ferme quand on ouvre la fenêtre', () => {
        const settingsButton = container.querySelector('svg.lucide-settings').closest('button');
        fireEvent.click(settingsButton);
        expect(container.querySelector('.translate-x-0')).not.toBeNull();
        fireEvent.click(bugButton());
        expect(container.querySelector('.translate-x-0')).toBeNull();
        expect(screen.getByText('Discovered a bug?')).toBeTruthy();
    });

    it('un clic sur le fond assombri ferme la fenêtre, sans clic sonore', () => {
        fireEvent.click(bugButton());
        vi.clearAllMocks();
        fireEvent.click(modalBackdrop());
        expect(screen.queryByText('Discovered a bug?')).toBeNull();
        expect(sounds.playClick).not.toHaveBeenCalled();
    });
});

describe('fenêtre de rapport de bug : à l’ouverture, rien ne part encore (D-22)', () => {
    it('ni requête, ni fichier, ni fenêtre, ni e-mail ; sauvegarde inchangée ; formulaire proposé', () => {
        const fetchSpy = vi.fn();
        vi.stubGlobal('fetch', fetchSpy);
        const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
        const objectUrl = vi.fn();
        URL.createObjectURL = objectUrl;
        const before = savedState();

        fireEvent.click(bugButton());

        expect(fetchSpy).not.toHaveBeenCalled();
        expect(openSpy).not.toHaveBeenCalled();
        expect(objectUrl).not.toHaveBeenCalled();
        expect(savedState()).toBe(before);
        const modal = modalBackdrop().parentElement;
        expect(modal.querySelector('textarea')).not.toBeNull();
        // D-55 : la capture prise à l'ouverture n'est pas finie : le bouton d'envoi attend (désactivé).
        expect(screen.getByRole('button', { name: 'Taking screenshot…' }).disabled).toBe(true);
        vi.unstubAllGlobals();
    });
});

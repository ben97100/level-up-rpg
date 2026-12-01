/**
 * Accessibilité de l'écran principal (Lighthouse, 2026-12-01) : chaque bouton a un nom lisible par un lecteur d'écran,
 * dans la langue du joueur (D-23 : aucun texte en dur).
 * Avant : les boutons Réglages, Cosmétiques, Succès, Rapport de bug, Difficulté − / + et les flèches du carrousel
 * n'affichaient qu'une icône,
 * sans nom ; le nom du bouton plein écran était écrit en dur en anglais.
 * Nom calculé comme un lecteur d'écran (dom-accessibility-api, utilisé par Testing Library).
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { computeAccessibleName } from 'dom-accessibility-api';
import App from '../../../app/App';
import I18nProvider from '../../../i18n/I18nProvider';
import DifficultySelector from '../../../components/skills/card/DifficultySelector';

vi.mock('../../../components/app/PhantomEvent', () => ({ default: () => null }));

const buttonNames = (container) => [...container.querySelectorAll('button')].map((b) => computeAccessibleName(b));

beforeEach(() => {
    localStorage.clear();
    vi.spyOn(Math, 'random').mockReturnValue(0);
});
afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

describe('accessibilité de l’écran principal', () => {
    it('chaque bouton a un nom', () => {
        const { container } = render(<App />);
        const names = buttonNames(container);
        expect(names.length).toBeGreaterThan(5);
        expect(names.filter((name) => name.trim() === '')).toEqual([]);
    });

    it('en français, les noms des boutons d’icône sont traduits', () => {
        localStorage.setItem('language_v1', 'fr');
        const { container } = render(
            <I18nProvider>
                <App />
            </I18nProvider>,
        );
        expect(buttonNames(container)).toEqual(
            expect.arrayContaining([
                'Ouvrir les réglages',
                'Ouvrir les thèmes et cosmétiques',
                'Passer en plein écran',
                'Ouvrir les succès',
                'Signaler un bug',
                'Compétence précédente',
                'Compétence suivante',
            ]),
        );
    });
});

// Le sélecteur n'apparaît qu'une fois une difficulté supérieure débloquée : testé seul.
describe('accessibilité du sélecteur de difficulté', () => {
    it('les boutons − et + ont un nom traduit', () => {
        localStorage.setItem('language_v1', 'fr');
        const { container } = render(
            <I18nProvider>
                <DifficultySelector difficulty={2} unlockedDifficulty={3} setDifficulty={() => {}} />
            </I18nProvider>,
        );
        expect(buttonNames(container)).toEqual(['Baisser la difficulté', 'Augmenter la difficulté']);
    });
});

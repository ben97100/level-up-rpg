/**
 * Traduction (D-23) : I18nProvider, useT et useLanguage, avec un stockage en mémoire.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { act, cleanup, render, renderHook, screen } from '@testing-library/react';
import I18nProvider from '../../../i18n/I18nProvider';
import { useLanguage, useT } from '../../../i18n/useT';
import { createSaveRepository, LANGUAGE_KEY } from '../../../services/saveRepository';
import { createMemoryStorage } from '../../../services/storage';

const savesWith = (initial = {}) => {
    const store = createMemoryStorage(initial);
    return { store, saves: createSaveRepository(store) };
};

const Title = () => <p>{useT()('settings.title')}</p>;

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    document.documentElement.lang = 'en';
});

describe('sans I18nProvider', () => {
    it('useT donne l’anglais ; useLanguage : anglais, changement sans effet, liste des langues', () => {
        render(<Title />);
        expect(screen.getByText('Settings')).toBeTruthy();
        const { result } = renderHook(() => useLanguage());
        expect(result.current.language).toBe('en');
        expect(result.current.languages.map((l) => l.code)).toEqual(['en', 'fr']);
        expect(() => result.current.setLanguage('fr')).not.toThrow();
    });
});

describe('I18nProvider', () => {
    it('aucune langue sauvegardée (premier lancement) : anglais, <html lang="en">', () => {
        const { saves } = savesWith();
        render(
            <I18nProvider saves={saves}>
                <Title />
            </I18nProvider>,
        );
        expect(screen.getByText('Settings')).toBeTruthy();
        expect(document.documentElement.lang).toBe('en');
    });

    it('langue sauvegardée « fr » : français dès le démarrage, <html lang="fr">', () => {
        const { saves } = savesWith({ [LANGUAGE_KEY]: 'fr' });
        render(
            <I18nProvider saves={saves}>
                <Title />
            </I18nProvider>,
        );
        expect(screen.getByText('Paramètres')).toBeTruthy();
        expect(document.documentElement.lang).toBe('fr');
    });

    it('langue sauvegardée inconnue : anglais, avec un avertissement', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const { saves } = savesWith({ [LANGUAGE_KEY]: 'xx' });
        render(
            <I18nProvider saves={saves}>
                <Title />
            </I18nProvider>,
        );
        expect(screen.getByText('Settings')).toBeTruthy();
        expect(warn).toHaveBeenCalledWith(expect.stringContaining('« xx »'));
    });

    it('changer de langue : textes traduits tout de suite, langue sauvegardée, <html lang> mis à jour', () => {
        const { store, saves } = savesWith();
        const wrapper = ({ children }) => <I18nProvider saves={saves}>{children}</I18nProvider>;
        const { result } = renderHook(() => ({ ...useLanguage(), t: useT() }), { wrapper });

        act(() => result.current.setLanguage('fr'));

        expect(result.current.language).toBe('fr');
        expect(result.current.t('settings.title')).toBe('Paramètres');
        expect(store.get(LANGUAGE_KEY)).toBe('fr');
        expect(document.documentElement.lang).toBe('fr');
    });

    it('changer pour une langue inconnue : anglais sauvegardé', () => {
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        const { store, saves } = savesWith({ [LANGUAGE_KEY]: 'fr' });
        const wrapper = ({ children }) => <I18nProvider saves={saves}>{children}</I18nProvider>;
        const { result } = renderHook(() => useLanguage(), { wrapper });

        act(() => result.current.setLanguage('xx'));

        expect(result.current.language).toBe('en');
        expect(store.get(LANGUAGE_KEY)).toBe('en');
    });
});

describe('saveRepository : langue', () => {
    it('readLanguage : texte brut sauvegardé ; absent : null ; writeLanguage écrit language_v1', () => {
        const { store, saves } = savesWith();
        expect(LANGUAGE_KEY).toBe('language_v1');
        expect(saves.readLanguage()).toBeNull();
        saves.writeLanguage('fr');
        expect(store.get('language_v1')).toBe('fr');
        expect(saves.readLanguage()).toBe('fr');
    });
});

/**
 * Traduction (D-23) branchée dans l'interface : choix de la langue dans les Réglages, écran de chargement,
 * et script de `index.html` qui affiche le titre de chargement avant le JavaScript.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cloneElement } from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import I18nProvider from '../../../i18n/I18nProvider';
import { LOCALES } from '../../../i18n';
import SettingsDrawer from '../../../components/drawers/SettingsDrawer';
import { LoadingScreen } from '../../../components/app/LoadingScreen';
import { createSaveRepository, LANGUAGE_KEY } from '../../../services/saveRepository';
import { createMemoryStorage } from '../../../services/storage';

const renderWith = (ui, initial = {}) => {
    const store = createMemoryStorage(initial);
    render(<I18nProvider saves={createSaveRepository(store)}>{ui}</I18nProvider>);
    return store;
};

const settings = (
    <SettingsDrawer
        isOpen
        onReset={vi.fn()}
        bgmVol={0.3}
        setBgmVol={vi.fn()}
        sfxVol={0.5}
        setSfxVol={vi.fn()}
        currentProfile={1}
        onSwitchProfile={vi.fn()}
        profileNames={{ 1: 'P1', 2: 'P2', 3: 'P3' }}
        onRenameProfile={vi.fn()}
        getProfileStats={() => ({ totalLevel: 1, theme: 'minecraft' })}
        parentStatus={{}}
        onParentVerified={vi.fn()}
        currentSkills={{}}
    />
);

afterEach(() => {
    cleanup();
    localStorage.clear();
    document.documentElement.lang = 'en';
});

describe('Réglages : choix de la langue', () => {
    it('un bouton par langue disponible, la langue en cours marquée', () => {
        renderWith(settings);
        expect(screen.getByText('Language')).toBeTruthy();
        expect(screen.getByRole('button', { name: 'English' }).getAttribute('aria-pressed')).toBe('true');
        expect(screen.getByRole('button', { name: 'Français' }).getAttribute('aria-pressed')).toBe('false');
    });

    it('choisir Français : le panneau passe en français tout de suite, et le choix est sauvegardé', () => {
        const store = renderWith(settings);
        fireEvent.click(screen.getByRole('button', { name: 'Français' }));

        for (const text of [
            'Paramètres',
            'Choisir une partie',
            'Réglages du son',
            'Volume de la musique',
            'Volume des effets',
            'Langue',
            'Zone de danger',
            'EFFACER LA PROGRESSION DU PROFIL',
        ]) {
            expect(screen.getByText(text)).toBeTruthy();
        }
        expect(screen.getByRole('button', { name: 'Français' }).getAttribute('aria-pressed')).toBe('true');
        expect(store.get(LANGUAGE_KEY)).toBe('fr');
    });

    it('revenir à English : le panneau repasse en anglais', () => {
        renderWith(settings, { [LANGUAGE_KEY]: 'fr' });
        fireEvent.click(screen.getByRole('button', { name: 'English' }));
        expect(screen.getByText('Settings')).toBeTruthy();
    });
});

describe('Réglages : curseurs de volume (Scout Rule, lignes ré-indentées par D-23)', () => {
    it('déplacer un curseur transmet le nouveau volume (nombre)', () => {
        const setBgmVol = vi.fn();
        const setSfxVol = vi.fn();
        renderWith(cloneElement(settings, { setBgmVol, setSfxVol }));
        const [music, effects] = screen.getAllByRole('slider');
        fireEvent.change(music, { target: { value: '0.8' } });
        fireEvent.change(effects, { target: { value: '0.25' } });
        expect(setBgmVol).toHaveBeenCalledWith(0.8);
        expect(setSfxVol).toHaveBeenCalledWith(0.25);
    });
});

describe('Écran de chargement traduit', () => {
    it('en français : titre, pourcentage et nom de la barre', () => {
        renderWith(<LoadingScreen percent={42} />, { [LANGUAGE_KEY]: 'fr' });
        expect(screen.getByText('Chargement...')).toBeTruthy();
        expect(screen.getByText('42 %')).toBeTruthy();
        expect(screen.getByRole('progressbar', { name: 'Progression du chargement' })).toBeTruthy();
    });
});

describe('index.html : titre de chargement avant le JavaScript', () => {
    const html = readFileSync(resolve('index.html'), 'utf8');
    const script = /<script id="boot-language">([\s\S]*?)<\/script>/.exec(html)[1];
    // Évalué comme du JavaScript : accepte { "fr": "…" } comme { fr: '…' } (l'exemple du guide AJOUTER_UNE_LANGUE).
    const titles = new Function(`return ${/var titles = (\{[^}]*\});/.exec(script)[1]}`)();

    /** Charge le HTML de index.html dans la page, puis exécute son script de langue (innerHTML ne l'exécute pas). */
    const boot = () => {
        document.documentElement.innerHTML = html.replace(/^<!doctype html>/i, '');
        new Function(script)();
        return document.querySelector('.boot-loading p').textContent;
    };

    it('chaque langue a son titre dans index.html, identique à « loading.title » ; l’anglais est le texte par défaut', () => {
        for (const [code, locale] of Object.entries(LOCALES)) {
            if (code === 'en') expect(html).toContain(`<p>${locale.messages['loading.title']}</p>`);
            else expect(titles[code], `titre ${code} dans index.html`).toBe(locale.messages['loading.title']);
        }
    });

    it('aucune langue sauvegardée : « Loading... »', () => {
        expect(boot()).toBe('Loading...');
    });

    it('langue « fr » sauvegardée : « Chargement... » et <html lang="fr">', () => {
        localStorage.setItem(LANGUAGE_KEY, 'fr');
        expect(boot()).toBe('Chargement...');
        expect(document.documentElement.lang).toBe('fr');
    });

    it('langue inconnue : « Loading... »', () => {
        localStorage.setItem(LANGUAGE_KEY, 'xx');
        expect(boot()).toBe('Loading...');
    });

    it('stockage inaccessible : « Loading... », sans erreur', () => {
        vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
            throw new Error('bloqué');
        });
        expect(boot()).toBe('Loading...');
        vi.restoreAllMocks();
    });
});

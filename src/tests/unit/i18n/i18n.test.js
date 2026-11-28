/**
 * Traduction (D-23), src/i18n/index.js et les fichiers de langue : tests unitaires.
 * Le test « mêmes clés » empêche d'oublier un texte dans une langue.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { DEFAULT_LANGUAGE, LANGUAGES, LOCALES, compareLanguages, resolveLanguage, translate } from '../../../i18n';

const placeholders = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

afterEach(() => {
    vi.restoreAllMocks();
});

describe('fichiers de langue', () => {
    it('anglais (par défaut) et français disponibles ; anglais en tête de liste', () => {
        expect(DEFAULT_LANGUAGE).toBe('en');
        expect(LANGUAGES).toEqual([
            { code: 'en', name: 'English' },
            { code: 'fr', name: 'Français' },
        ]);
    });

    // D-23 PR 3 : le message liste les clés manquantes et en trop (165 clés de données s'ajoutent, générées).
    it('chaque langue a exactement les mêmes clés que l’anglais', () => {
        const reference = new Set(Object.keys(LOCALES.en.messages));
        for (const locale of Object.values(LOCALES)) {
            const keys = new Set(Object.keys(locale.messages));
            const missing = [...reference].filter((key) => !keys.has(key));
            const extra = [...keys].filter((key) => !reference.has(key));
            expect({ missing, extra }, `langue ${locale.code} : clés manquantes / en trop`).toEqual({
                missing: [],
                extra: [],
            });
        }
    });

    it('aucun texte vide, et les mêmes {valeurs} que l’anglais dans chaque texte', () => {
        for (const locale of Object.values(LOCALES)) {
            for (const [key, text] of Object.entries(locale.messages)) {
                expect(text.trim(), `${locale.code} ${key}`).not.toBe('');
                expect(placeholders(text), `${locale.code} ${key}`).toEqual(placeholders(LOCALES.en.messages[key]));
            }
        }
    });

    it('le code écrit dans le fichier correspond à son nom de fichier', () => {
        for (const [code, locale] of Object.entries(LOCALES)) expect(locale.code).toBe(code);
        expect(Object.keys(LOCALES).sort()).toEqual(['en', 'fr']);
    });
});

describe('compareLanguages', () => {
    it('langue par défaut en tête, quel que soit son nom ; les autres par ordre alphabétique', () => {
        const list = [
            { code: 'es', name: 'Español' },
            { code: 'fr', name: 'Français' },
            { code: 'en', name: 'English' },
            { code: 'de', name: 'Deutsch' },
        ];
        expect([...list].sort(compareLanguages).map((l) => l.code)).toEqual(['en', 'de', 'es', 'fr']);
        expect(
            [...list]
                .reverse()
                .sort(compareLanguages)
                .map((l) => l.code),
        ).toEqual(['en', 'de', 'es', 'fr']);
    });
});

describe('translate', () => {
    it('texte de la langue demandée', () => {
        expect(translate('en', 'settings.title')).toBe('Settings');
        expect(translate('fr', 'settings.title')).toBe('Paramètres');
    });

    it('remplace les {valeurs} ; une valeur non fournie reste visible', () => {
        expect(translate('en', 'loading.percent', { value: 42 })).toBe('42%');
        expect(translate('fr', 'loading.percent', { value: 42 })).toBe('42 %');
        expect(translate('en', 'loading.percent')).toBe('{value}%');
    });

    it('langue inconnue : texte anglais ; clé inconnue partout : la clé elle-même', () => {
        expect(translate('xx', 'settings.title')).toBe('Settings');
        expect(translate('fr', 'nope.key')).toBe('nope.key');
    });

    it('clé absente d’une langue : texte anglais', () => {
        const { messages } = LOCALES.fr;
        const saved = messages['settings.title'];
        delete messages['settings.title'];
        try {
            expect(translate('fr', 'settings.title')).toBe('Settings');
        } finally {
            messages['settings.title'] = saved;
        }
    });
});

describe('resolveLanguage', () => {
    it('langue connue : elle-même', () => {
        expect(resolveLanguage('fr')).toBe('fr');
        expect(resolveLanguage('en')).toBe('en');
    });

    it('absente : anglais, sans avertissement', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        expect(resolveLanguage(null)).toBe('en');
        expect(resolveLanguage('')).toBe('en');
        expect(warn).not.toHaveBeenCalled();
    });

    it('inconnue : anglais, avec un avertissement qui la cite', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        expect(resolveLanguage('klingon')).toBe('en');
        expect(warn).toHaveBeenCalledWith(expect.stringMatching(/\[i18n\].*« klingon »/));
    });
});

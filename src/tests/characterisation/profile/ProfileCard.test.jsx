/**
 * Caractérisation D-40 : la carte d'un profil (src/components/profile/ProfileCard.jsx) AVANT ses corrections et son
 * découpage. Fige l'affichage (nom, niveau, compétences, cadre actif/parent), le clic, la case parent et le contrôle
 * parental, et le renommage. Défauts connus écrits avec `it.fails` (D-40) : nom vide accepté, brouillon de renommage
 * gardé après abandon, pas d'annulation par Échap, crayon non utilisable au clavier, virgule après le nom.
 * Étape 2 (modifié avec accord) : défauts corrigés, les 5 `it.fails` passent en `it` ; plus de virgules (« P1 », nom).
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import ProfileCard from '../../../components/profile/ProfileCard';
import { SKILL_DATA } from '../../../constants/gameData';
import I18nProvider from '../../../i18n/I18nProvider';
import { createSaveRepository, LANGUAGE_KEY } from '../../../services/saveRepository';
import { createMemoryStorage } from '../../../services/storage';

afterEach(cleanup);

const STATS = {
    totalLevel: 42,
    theme: 'minecraft',
    skills: {
        reading: { level: 20 },
        math: { level: 60 },
        writing: { level: 100 },
        memory: { level: 160 },
        patterns: { level: 5 },
    },
};

const show = (props = {}) => {
    const handlers = { onSwitch: vi.fn(), onRename: vi.fn(), onParentVerified: vi.fn() };
    const all = { id: 1, name: 'Alex', stats: STATS, isCurrent: true, isParent: false, ...handlers, ...props };
    const view = render(<ProfileCard {...all} />);
    return { ...view, ...handlers, rerenderWith: (next) => view.rerender(<ProfileCard {...all} {...next} />) };
};
const card = (container) => container.firstElementChild;
const pencil = (container) => container.querySelector('.lucide-pencil');
const nameInput = (container) => container.querySelector('input[type="text"]');
const validate = (container) => fireEvent.click(container.querySelector('.lucide-check').closest('button'));
const startRename = (container, value) => {
    fireEvent.click(pencil(container));
    if (value !== undefined) fireEvent.change(nameInput(container), { target: { value } });
};
const parentalForm = () => document.body.querySelector('form');

describe('carte de profil : affichage', () => {
    it('numéro, nom, niveau total, sans virgules (D-40, modifié avec accord)', () => {
        const { container } = show();
        expect(container.querySelector('h3').textContent).toBe('Alex');
        expect(container.textContent).toContain('P1Alex');
        expect(container.textContent).not.toContain(',');
        expect(container.textContent).toContain('LV.42');
    });

    it('sans stats : niveau 0, pas de fond, compétences toutes au niveau 1', () => {
        const { container } = show({ stats: undefined });
        expect(container.textContent).toContain('LV.0');
        expect(container.querySelectorAll('.grayscale')).toHaveLength(SKILL_DATA.length * 10);
    });

    it('bande des compétences : chaque compétence répétée 10 fois ; niveau > 1 en couleur avec son niveau', () => {
        const { container } = show();
        const icons = [...container.querySelectorAll('.animate-scroll-left > div')];
        expect(icons).toHaveLength(SKILL_DATA.length * 10);
        const first = icons.slice(0, SKILL_DATA.length);
        const badge = (i) => first[i].querySelector('.rounded-full');
        const byId = Object.fromEntries(SKILL_DATA.map((s, i) => [s.id, i]));
        expect(badge(byId.cleaning)).toBeNull();
        expect(first[byId.cleaning].querySelector('.grayscale')).not.toBeNull();
        expect(badge(byId.reading).textContent).toBe('20');
        expect(badge(byId.reading).className).toContain('text-amber-700 border-amber-800');
        expect(badge(byId.math).className).toContain('text-yellow-400 border-yellow-500');
        expect(badge(byId.writing).className).toContain('text-emerald-400 border-emerald-500');
        expect(badge(byId.memory).className).toContain('text-rainbow border-purple-500');
        expect(badge(byId.patterns).className).toContain('text-white border-slate-600');
    });

    it.each([
        [{ isCurrent: true, isParent: false }, 'ring-4 ring-yellow-400 z-10', 'rgba(250, 204, 21, 0.3) 0px 0px 20px'],
        [{ isCurrent: true, isParent: true }, 'ring-rainbow z-10', 'rgba(255, 215, 0, 0.5) 0px 0px 30px'],
        [{ isCurrent: false, isParent: false }, 'opacity-70 hover:opacity-100', 'rgba(0, 0, 0, 0.5) 0px 4px 6px'],
    ])('cadre selon le profil %o', (props, classes, shadow) => {
        const { container } = show(props);
        expect(card(container).className).toContain(classes);
        expect(card(container).style.boxShadow).toBe(shadow);
        expect(card(container).style.backgroundColor).toBe('rgb(15, 23, 42)');
    });

    it('le crayon de renommage n’apparaît que sur le profil en cours', () => {
        expect(pencil(show().container)).not.toBeNull();
        cleanup();
        expect(pencil(show({ isCurrent: false }).container)).toBeNull();
    });
});

describe('carte de profil : choisir le profil', () => {
    it('un clic sur la carte choisit ce profil', () => {
        const { container, onSwitch } = show({ isCurrent: false });
        fireEvent.click(card(container));
        expect(onSwitch).toHaveBeenCalledWith(1);
    });

    it('pendant le renommage, un clic sur la carte ne change pas de profil', () => {
        const { container, onSwitch } = show();
        startRename(container);
        fireEvent.click(card(container));
        expect(onSwitch).not.toHaveBeenCalled();
    });
});

describe('carte de profil : parent', () => {
    it('profil parent : couronne et « Parent », pas de case', () => {
        const { container } = show({ isParent: true });
        expect(container.querySelector('.lucide-crown')).not.toBeNull();
        expect(container.textContent).toContain('Parent');
        expect(container.querySelector('input[type="checkbox"]')).toBeNull();
    });

    it('case « Parent? » : ouvre le contrôle parental sans changer de profil', () => {
        const { container, onSwitch } = show({ isCurrent: false });
        expect(container.textContent).toContain('Parent?');
        expect(parentalForm()).toBeNull();
        fireEvent.click(container.querySelector('input[type="checkbox"]'));
        expect(parentalForm()).not.toBeNull();
        expect(onSwitch).not.toHaveBeenCalled();
    });

    it('bonne réponse au contrôle parental : profil marqué parent, fenêtre fermée', () => {
        const { container, onParentVerified } = show();
        fireEvent.click(container.querySelector('input[type="checkbox"]'));
        fireEvent.change(parentalForm().querySelector('input'), { target: { value: 'FLOPPYDISK' } });
        fireEvent.submit(parentalForm());
        expect(onParentVerified).toHaveBeenCalledWith(1, true);
        expect(parentalForm()).toBeNull();
    });

    it('sans onParentVerified : la bonne réponse ferme la fenêtre sans erreur', () => {
        const { container } = show({ onParentVerified: undefined });
        fireEvent.click(container.querySelector('input[type="checkbox"]'));
        fireEvent.change(parentalForm().querySelector('input'), { target: { value: 'FLOPPYDISK' } });
        fireEvent.submit(parentalForm());
        expect(parentalForm()).toBeNull();
    });

    it('fermer le contrôle parental : rien n’est enregistré', () => {
        const { container, onParentVerified } = show();
        fireEvent.click(container.querySelector('input[type="checkbox"]'));
        fireEvent.click(document.body.querySelector('.lucide-x').closest('button'));
        expect(parentalForm()).toBeNull();
        expect(onParentVerified).not.toHaveBeenCalled();
    });
});

describe('carte de profil : renommer', () => {
    it('crayon → champ prérempli avec le nom ; ✓ enregistre le nouveau nom et ferme le champ', () => {
        const { container, onRename, onSwitch } = show();
        startRename(container);
        expect(nameInput(container).value).toBe('Alex');
        fireEvent.change(nameInput(container), { target: { value: 'Sam' } });
        validate(container);
        expect(onRename).toHaveBeenCalledWith(1, 'Sam');
        expect(nameInput(container)).toBeNull();
        expect(onSwitch).not.toHaveBeenCalled();
    });

    it('le profil n’est plus en cours : le champ se ferme sans enregistrer', () => {
        const { container, onRename, rerenderWith } = show();
        startRename(container, 'Sam');
        rerenderWith({ isCurrent: false });
        expect(nameInput(container)).toBeNull();
        expect(onRename).not.toHaveBeenCalled();
    });

    it('le nom est enregistré tel que tapé (espaces compris)', () => {
        const { container, onRename } = show();
        startRename(container, '  Sam ');
        validate(container);
        expect(onRename).toHaveBeenCalledWith(1, '  Sam ');
    });

    // Défauts corrigés (D-40) : écrits en it.fails à la caractérisation, passés en it (modifié avec accord).
    it('D-40 : un nom vide ou fait d’espaces est refusé (l’ancien nom est gardé)', () => {
        const { container, onRename } = show();
        startRename(container, '   ');
        validate(container);
        expect(onRename).not.toHaveBeenCalled();
    });

    it('D-40 : après un renommage abandonné, le crayon repart du vrai nom', () => {
        const { container, rerenderWith } = show();
        startRename(container, 'Brouillon');
        rerenderWith({ isCurrent: false });
        rerenderWith({ isCurrent: true });
        startRename(container);
        expect(nameInput(container).value).toBe('Alex');
    });

    it('D-40 : Échap annule le renommage', () => {
        const { container, onRename } = show();
        startRename(container, 'Sam');
        fireEvent.keyDown(nameInput(container), { key: 'Escape' });
        expect(nameInput(container)).toBeNull();
        expect(onRename).not.toHaveBeenCalled();
    });

    it('D-40 : le crayon est un bouton (clavier, lecteur d’écran)', () => {
        const { container } = show();
        expect(pencil(container).closest('button')).not.toBeNull();
    });

    it('D-40 : pas de virgule après le nom', () => {
        expect(show().container.querySelector('h3').textContent).toBe('Alex');
    });
});

describe('carte de profil : clavier et accessibilité (D-40)', () => {
    it('Entrée enregistre le nouveau nom et ferme le champ', () => {
        const { container, onRename } = show();
        startRename(container, 'Sam');
        fireEvent.keyDown(nameInput(container), { key: 'Enter' });
        expect(onRename).toHaveBeenCalledWith(1, 'Sam');
        expect(nameInput(container)).toBeNull();
    });

    it('Entrée avec un nom vide : rien n’est enregistré, le champ se ferme', () => {
        const { container, onRename } = show();
        startRename(container, '');
        fireEvent.keyDown(nameInput(container), { key: 'Enter' });
        expect(onRename).not.toHaveBeenCalled();
        expect(nameInput(container)).toBeNull();
    });

    it('une autre touche ne ferme pas le champ', () => {
        const { container, onRename } = show();
        startRename(container, 'Sam');
        fireEvent.keyDown(nameInput(container), { key: 'a' });
        expect(nameInput(container)).not.toBeNull();
        expect(onRename).not.toHaveBeenCalled();
    });

    it('le crayon et ✓ ont un nom lisible (anglais par défaut)', () => {
        const { container } = show();
        expect(pencil(container).closest('button').getAttribute('aria-label')).toBe('Rename profile');
        startRename(container);
        expect(container.querySelector('.lucide-check').closest('button').getAttribute('aria-label')).toBe('Save name');
    });

    it('en français : « Renommer le profil », « Enregistrer le nom »', () => {
        const { container } = render(
            <I18nProvider saves={createSaveRepository(createMemoryStorage({ [LANGUAGE_KEY]: 'fr' }))}>
                <ProfileCard id={1} name="Alex" stats={STATS} isCurrent onSwitch={() => {}} onRename={() => {}} />
            </I18nProvider>,
        );
        expect(pencil(container).closest('button').getAttribute('aria-label')).toBe('Renommer le profil');
        startRename(container);
        expect(container.querySelector('.lucide-check').closest('button').getAttribute('aria-label')).toBe(
            'Enregistrer le nom',
        );
    });
});

/**
 * D-40 : modules extraits de la carte d'un profil. Fonctions pures (domain/profileCard.js), renommage
 * (hooks/useProfileRename.js) et champ de renommage (ProfileName). Le comportement de la carte entière est figé par
 * src/tests/characterisation/profile/ProfileCard.test.jsx.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { act, cleanup, fireEvent, render, renderHook } from '@testing-library/react';
import {
    SKILL_STRIP,
    levelBadgeColors,
    profileCardClasses,
    profileCardStyle,
    skillLevel,
    themeBackground,
} from '../../../domain/profileCard';
import { useProfileRename } from '../../../hooks/app/useProfileRename';
import ProfileName from '../../../components/profile/ProfileName';
import { SKILL_DATA } from '../../../constants/skills';

afterEach(cleanup);

describe('domain/profileCard', () => {
    it('bande des compétences : 10 fois chaque compétence, dans l’ordre', () => {
        expect(SKILL_STRIP).toHaveLength(SKILL_DATA.length * 10);
        expect(SKILL_STRIP.slice(SKILL_DATA.length, SKILL_DATA.length * 2)).toEqual(SKILL_DATA);
    });

    it('fond : vignette du thème sauvegardé ; absent ou inconnu : null', () => {
        expect(themeBackground({ theme: 'spy' })).toBe('assets/themes/spy.png'); // D-57 : scifi retiré
        expect(themeBackground({ theme: 'inconnu' })).toBeNull();
        expect(themeBackground({})).toBeNull();
        expect(themeBackground(undefined)).toBeNull();
    });

    it('niveau d’une compétence : celui des stats, 1 si inconnu', () => {
        expect(skillLevel({ skills: { math: { level: 7 } } }, 'math')).toBe(7);
        expect(skillLevel({ skills: {} }, 'math')).toBe(1);
        expect(skillLevel(undefined, 'math')).toBe(1);
    });

    it.each([
        [1, 'text-white border-slate-600'],
        [19, 'text-white border-slate-600'],
        [20, 'text-amber-700 border-amber-800'],
        [59, 'text-amber-700 border-amber-800'],
        [60, 'text-yellow-400 border-yellow-500'],
        [100, 'text-emerald-400 border-emerald-500'],
        [159, 'text-emerald-400 border-emerald-500'],
        [160, 'text-rainbow border-purple-500'],
    ])('badge du niveau %i : %s', (level, colors) => {
        expect(levelBadgeColors(level)).toBe(colors);
    });

    it('cadre : anneau jaune, arc-en-ciel si parent, réduit si pas en cours', () => {
        expect(profileCardClasses({ isCurrent: true, isParent: false })).toMatch(/ ring-4 ring-yellow-400 z-10$/);
        expect(profileCardClasses({ isCurrent: true, isParent: true })).toMatch(/ ring-rainbow z-10$/);
        expect(profileCardClasses({ isCurrent: false, isParent: true })).toMatch(/opacity-70 hover:opacity-100$/);
        expect(profileCardStyle({ isCurrent: false, isParent: true }).boxShadow).toBe('0 4px 6px rgba(0,0,0,0.5)');
    });
});

describe('useProfileRename', () => {
    const setup = (props = {}) => {
        const onRename = vi.fn();
        const hook = renderHook((p) => useProfileRename({ id: 2, name: 'Léa', isCurrent: true, onRename, ...p }), {
            initialProps: props,
        });
        return { ...hook, onRename };
    };

    it('start repart du nom ; save enregistre le brouillon non vide', () => {
        const { result, onRename } = setup();
        act(() => result.current.start());
        expect(result.current).toMatchObject({ isEditing: true, draft: 'Léa' });
        act(() => result.current.setDraft('Zoé'));
        act(() => result.current.save());
        expect(onRename).toHaveBeenCalledWith(2, 'Zoé');
        expect(result.current.isEditing).toBe(false);
    });

    it('profil plus en cours : champ fermé ; redevenu en cours : il reste fermé', () => {
        const { result, rerender } = setup();
        act(() => result.current.start());
        rerender({ isCurrent: false });
        expect(result.current.isEditing).toBe(false);
        rerender({ isCurrent: true });
        expect(result.current.isEditing).toBe(false);
    });
});

describe('ProfileName : champ de renommage', () => {
    it('un clic dans le champ ne remonte pas jusqu’à la carte', () => {
        const onCardClick = vi.fn();
        const rename = { isEditing: true, draft: 'Léa', setDraft: () => {}, onKeyDown: () => {}, save: () => {} };
        const { container } = render(
            <div onClick={onCardClick}>
                <ProfileName id={2} name="Léa" totalLevel={3} isCurrent rename={rename} />
            </div>,
        );
        fireEvent.click(container.querySelector('input'));
        expect(onCardClick).not.toHaveBeenCalled();
    });
});

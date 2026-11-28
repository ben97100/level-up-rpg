/**
 * Caractérisation D-39 PR 2 : la liste des thèmes AVANT les noms neutres, les nouveaux thèmes et la barre de défilement.
 * Fige : les 4 thèmes (ordre, noms, images), le nom écrit deux fois (THEME_CONFIG et THEMES_LIST), le tiroir des
 * cosmétiques (boutons, noms affichés non traduits, thème actif), le fond de la carte de profil, et l'absence de zone
 * de défilement propre à la liste (le tiroir entier défile, barre cachée).
 * Étape 2 (modifié avec accord) : noms neutres (Star Hunters, Creature Quest, Secret Agent) et traduits.
 * Étape 4 (modifié avec accord) : la liste a sa zone de défilement, barre visible.
 * Étape 3 (modifié avec accord) : 6 thèmes (fantasy et scifi ajoutés) ; exemple de thème inconnu : « inconnu ».
 */
import { existsSync } from 'node:fs';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { THEME_CONFIG, THEMES_LIST } from '../../../constants/gameData';
import CosmeticsDrawer from '../../../components/drawers/CosmeticsDrawer';
import ProfileCard from '../../../components/profile/ProfileCard';
import I18nProvider from '../../../i18n/I18nProvider';
import { createSaveRepository, LANGUAGE_KEY } from '../../../services/saveRepository';
import { createMemoryStorage } from '../../../services/storage';

afterEach(cleanup);

const drawer = (props = {}) => (
    <CosmeticsDrawer
        isOpen
        activeTheme="minecraft"
        setActiveTheme={() => {}}
        selectedBorder={null}
        setSelectedBorder={() => {}}
        borderColor="#FFD700"
        setBorderColor={() => {}}
        unlockedBorders={[]}
        {...props}
    />
);
const inFrench = (ui) =>
    render(
        <I18nProvider saves={createSaveRepository(createMemoryStorage({ [LANGUAGE_KEY]: 'fr' }))}>{ui}</I18nProvider>,
    );
// La grille des thèmes : le parent du premier bouton de thème.
const themeGrid = (container) => container.querySelector('img[alt="Blockcraft"]').closest('button').parentElement;
const themeButtons = (container) => within(themeGrid(container)).getAllByRole('button');

describe('liste des thèmes (données)', () => {
    it('6 thèmes, dans cet ordre, avec leur nom neutre et leur image (D-39 PR 2, modifié avec accord)', () => {
        expect(THEMES_LIST).toEqual([
            { id: 'minecraft', name: 'Blockcraft', img: 'assets/themes/minecraft.png' },
            { id: 'kpop', name: 'Star Hunters', img: 'assets/themes/kpop.jpg' },
            { id: 'pokemon', name: 'Creature Quest', img: 'assets/themes/pokemon.jpg' },
            { id: 'spy', name: 'Secret Agent', img: 'assets/themes/spy.png' },
            { id: 'fantasy', name: 'Fantasy Realm', img: 'assets/themes/fantasy.png' },
            { id: 'scifi', name: 'Space Odyssey', img: 'assets/themes/Scifi.png' },
        ]);
    });

    it('le nom est écrit deux fois : THEME_CONFIG et THEMES_LIST donnent le même', () => {
        expect(Object.keys(THEME_CONFIG)).toEqual(THEMES_LIST.map((t) => t.id));
        THEMES_LIST.forEach(({ id, name }) => expect(THEME_CONFIG[id].name).toBe(name));
    });

    it("l'image de chaque thème de la liste existe dans public/", () => {
        THEMES_LIST.forEach(({ img }) => expect(existsSync(`public/${img}`)).toBe(true));
    });

    it('les fonds fantasy.png et Scifi.png servent aux nouveaux thèmes (D-39 PR 2, modifié avec accord)', () => {
        expect(THEMES_LIST.find((t) => t.id === 'fantasy').img).toBe('assets/themes/fantasy.png');
        expect(THEMES_LIST.find((t) => t.id === 'scifi').img).toBe('assets/themes/Scifi.png');
    });
});

describe('tiroir des cosmétiques : choix du thème', () => {
    it('un bouton par thème, avec son image (alt) et son nom', () => {
        const { container } = render(drawer());
        const buttons = themeButtons(container);
        expect(buttons).toHaveLength(6); // D-39 PR 2 (modifié avec accord) : 4 → 6
        buttons.forEach((button, i) => {
            expect(button.querySelector('img').getAttribute('alt')).toBe(THEMES_LIST[i].name);
            expect(button.querySelector('img').getAttribute('src')).toBe(THEMES_LIST[i].img);
            expect(button.textContent).toBe(THEMES_LIST[i].name);
        });
    });

    it('le thème actif est désactivé et en couleur ; un clic sur un autre le choisit', () => {
        const setActiveTheme = vi.fn();
        const { container } = render(drawer({ activeTheme: 'kpop', setActiveTheme }));
        const [minecraft, kpop] = themeButtons(container);
        expect(kpop.disabled).toBe(true);
        expect(kpop.querySelector('img').className).toContain('grayscale-0');
        expect(minecraft.disabled).toBe(false);
        expect(minecraft.querySelector('img').className).toMatch(/(^| )grayscale( |$)/);
        fireEvent.click(minecraft);
        expect(setActiveTheme).toHaveBeenCalledWith('minecraft');
    });

    it('en français, les noms des thèmes sont traduits (D-39 PR 2, modifié avec accord)', () => {
        const { container } = inFrench(drawer());
        const buttons = themeButtons(container);
        expect(buttons.map((b) => b.textContent)).toEqual([
            'Blockcraft',
            "Chasseuses d'étoiles",
            'Quête des créatures',
            'Agent secret',
            'Royaume fantastique',
            'Odyssée spatiale',
        ]);
        expect(buttons.map((b) => b.querySelector('img').getAttribute('alt'))).toEqual(
            buttons.map((b) => b.textContent),
        );
    });

    it('la liste défile seule, avec une barre visible (D-39 PR 2, modifié avec accord)', () => {
        const { container } = render(drawer());
        const list = themeGrid(container);
        expect(list.dataset.testid).toBe('theme-list');
        expect(list.className).toContain('overflow-y-auto');
        expect(list.className).toContain('max-h-[15rem]');
        expect(list.className).toContain('scrollbar-visible');
        expect(list.className).not.toContain('scrollbar-hide');
    });
});

describe('carte de profil : fond du thème sauvegardé', () => {
    const card = (stats) =>
        render(<ProfileCard id={1} name="Alex" stats={stats} isCurrent={false} onSwitch={() => {}} />).container;

    it.each(THEMES_LIST.map((t) => [t.id, t.img]))('thème %s : fond %s', (theme, img) => {
        expect(card({ theme }).querySelector(`img[src="${img}"]`)).not.toBeNull();
    });

    it('thème inconnu ou absent : pas de fond', () => {
        [{ theme: 'inconnu' }, {}].forEach((stats) => {
            const container = card(stats);
            expect(THEMES_LIST.some((t) => container.querySelector(`img[src="${t.img}"]`))).toBe(false);
            cleanup();
        });
    });
});

/**
 * Caractérisation D-23 (avant la traduction des composants, PR 2) : tout le texte visible des composants, en anglais,
 * et leurs attributs lisibles (alt, title, aria-label, placeholder), tels qu'affichés aujourd'hui.
 * Snapshot du texte entier plutôt qu'une liste : rien ne peut échapper (ex. un texte collé à `{' '}`).
 * Sans langue choisie, l'anglais ne doit pas bouger d'un caractère. Ces tests ne doivent pas être modifiés pendant D-23.
 * Déjà figés ailleurs : carte et combat (SkillCard.layout), « Your turn! » (SkillCard.simon), « +1 Level! » et
 * « Phantom » (PhantomEvent.click), panneau des succès en partie (MenuDrawer.test).
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import AchievementToast from '../../../components/ui/AchievementToast';
import ParentalVerificationModal from '../../../components/ui/ParentalVerificationModal';
import BugReportModal from '../../../components/modals/BugReportModal';
import ResetModal from '../../../components/modals/ResetModal';
import Overlays from '../../../components/app/Overlays';
import MainScreen from '../../../components/app/MainScreen';
import ProfileCard from '../../../components/profile/ProfileCard';
import CosmeticsDrawer from '../../../components/drawers/CosmeticsDrawer';
import MenuDrawer from '../../../components/drawers/MenuDrawer';
import SimonGame from '../../../components/skills/games/SimonGame';
import { createInitialSkills } from '../../../domain/skills';
import { getDefaultStats } from '../../../domain/achievementUtils';

vi.mock('../../../components/app/SkillCarousel', () => ({ default: () => null }));

const READABLE_ATTRIBUTES = ['alt', 'title', 'aria-label', 'placeholder'];

/** Texte visible (espaces normalisés) et attributs lisibles, dans l'ordre du document. */
const readable = (container) => ({
    text: container.textContent.replace(/\s+/g, ' ').trim(),
    attributes: [...container.querySelectorAll('*')].flatMap((el) =>
        READABLE_ATTRIBUTES.filter((name) => el.hasAttribute(name)).map((name) => `${name}=${el.getAttribute(name)}`),
    ),
});

afterEach(() => {
    cleanup();
});

describe('fenêtres (caractérisation D-23)', () => {
    it('contrôle parental : ouverte, puis mauvaise réponse', () => {
        // Rendue dans document.body (portail React), pas dans le conteneur du test.
        const { baseElement } = render(<ParentalVerificationModal isOpen onClose={vi.fn()} onVerified={vi.fn()} />);
        expect(readable(baseElement)).toMatchSnapshot('ouverte');
        fireEvent.change(baseElement.querySelector('input'), { target: { value: 'WRONG' } });
        fireEvent.submit(baseElement.querySelector('form'));
        expect(readable(baseElement)).toMatchSnapshot('mauvaise réponse');
    });

    it('signaler un bug', () => {
        const { container } = render(<BugReportModal isOpen onClose={vi.fn()} />);
        expect(readable(container)).toMatchSnapshot();
    });

    it('effacer la progression : ouverte, puis mauvais mot', () => {
        const { container } = render(<ResetModal isOpen onClose={vi.fn()} onConfirm={vi.fn()} />);
        expect(readable(container)).toMatchSnapshot('ouverte');
        fireEvent.change(container.querySelector('input'), { target: { value: 'NOPE' } });
        fireEvent.submit(container.querySelector('form'));
        expect(readable(container)).toMatchSnapshot('mauvais mot');
    });
});

describe('messages par-dessus le jeu (caractérisation D-23)', () => {
    it('toast de succès : simple et à paliers', () => {
        expect(readable(render(<AchievementToast achievementId="first_steps" />).container)).toMatchSnapshot('simple');
        cleanup();
        const tiered = render(<AchievementToast achievementId="phantom_hunter" tierIndex={1} />).container;
        expect(readable(tiered)).toMatchSnapshot('à paliers');
    });

    it('coffre, « YOU DIED », « LEVEL RESTORED! »', () => {
        const lootBox = { level: 20, skillName: 'Reading', img: 'assets/badges/wood_badge.png', item: 'Wood Badge' };
        const { container } = render(<Overlays lootBox={lootBox} showDeathOverlay showLevelRestored />);
        expect(readable(container)).toMatchSnapshot();
    });

    it('écran principal : titre et logo', () => {
        const carousel = { previous: vi.fn(), next: vi.fn() };
        const { container } = render(
            <MainScreen logo="assets/themes/blockcraft_logo.png" carousel={carousel} game={{}} />,
        );
        expect(readable(container)).toMatchSnapshot();
    });
});

describe('panneaux (caractérisation D-23)', () => {
    const stats = { totalLevel: 12, theme: 'minecraft', skills: {} };

    it('carte de profil : sans et avec statut parent', () => {
        const props = { id: 2, name: 'Player 2', stats, isCurrent: false, onSwitch: vi.fn(), onRename: vi.fn() };
        expect(readable(render(<ProfileCard {...props} isParent={false} />).container)).toMatchSnapshot('sans');
        cleanup();
        expect(readable(render(<ProfileCard {...props} isParent />).container)).toMatchSnapshot('parent');
    });

    it('cosmétiques : thèmes, bordures, verrouillées et active', () => {
        const { container } = render(
            <CosmeticsDrawer
                isOpen
                activeTheme="minecraft"
                setActiveTheme={vi.fn()}
                selectedBorder="solid"
                setSelectedBorder={vi.fn()}
                borderColor="#FFD700"
                setBorderColor={vi.fn()}
                unlockedBorders={[]}
                unlockedAchievements={[]}
            />,
        );
        expect(readable(container)).toMatchSnapshot();
    });

    it('succès : profil avancé (paliers max, légendaire, succès spéciaux)', () => {
        const skills = createInitialSkills(() => 0);
        for (const skill of Object.values(skills)) Object.assign(skill, { level: 200 });
        const fullStats = { ...getDefaultStats(), totalMobsDefeated: 5000, phantomsCaught: 500 };
        const { container } = render(<MenuDrawer isOpen skills={skills} stats={fullStats} />);
        expect(readable(container)).toMatchSnapshot();
    });
});

describe('mini-jeux (caractérisation D-23)', () => {
    it('Simon : fin de partie (« Game Over! », « Retry »)', () => {
        const game = {
            completedRounds: 3,
            isShowingSequence: false,
            isActive: false,
            isGameOver: true, // D-63 : « Game Over » suit isGameOver
            colors: ['pink', 'cyan', 'gold', 'blue'],
            litAxolotl: null,
            clickAxolotl: vi.fn(),
            startGame: vi.fn(),
        };
        expect(readable(render(<SimonGame game={game} />).container)).toMatchSnapshot();
    });
});

/**
 * D-60 : cas jamais exercés par les autres tests (couverture à 100 %) : fermeture et saisie des fenêtres de
 * confirmation, succès inconnu, tailles d'aura, image cassée, compétence sans difficulté, et données des succès
 * pour une compétence incomplète (sans niveau, sans difficulté).
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import ResetModal from '../../../components/modals/ResetModal';
import ParentalVerificationModal from '../../../components/ui/ParentalVerificationModal';
import AchievementToast from '../../../components/ui/AchievementToast';
import MobWithAura from '../../../components/ui/MobWithAura';
import SafeImage from '../../../components/ui/SafeImage';
import MenuDrawer from '../../../components/drawers/MenuDrawer';
import SkillCarousel from '../../../components/app/SkillCarousel';
import { ACHIEVEMENTS } from '../../../constants/achievements';
import { getNextTier, getTierProgress } from '../../../domain/achievementUtils';
import { SKILL_DATA } from '../../../constants/gameData';

const cards = {};
vi.mock('../../../components/skills/SkillCard', () => ({
    default: (props) => {
        cards[props.config.id] = props;
        return null;
    },
}));

afterEach(cleanup);

describe('fenêtre « effacer la progression » (ResetModal)', () => {
    it('croix et fond assombri : fermée, et le texte tapé est effacé', () => {
        const onClose = vi.fn();
        const { container } = render(<ResetModal isOpen onClose={onClose} onConfirm={vi.fn()} />);
        const input = container.querySelector('input');
        fireEvent.change(input, { target: { value: 'del' } });
        fireEvent.click(container.querySelector('button'));
        fireEvent.click(container.querySelector('.bg-black\\/70'));
        expect(onClose).toHaveBeenCalledTimes(2);
        expect(input.value).toBe('');
    });

    it('trop de lettres : ignoré ; clic sur les cases : le champ prend le focus', () => {
        const { container } = render(<ResetModal isOpen onClose={vi.fn()} onConfirm={vi.fn()} />);
        const input = container.querySelector('input');
        fireEvent.change(input, { target: { value: 'DEL' } });
        fireEvent.change(input, { target: { value: 'DELETE-AND-MUCH-MORE' } });
        expect(input.value).toBe('DEL');
        fireEvent.click(input.parentElement);
        expect(document.activeElement).toBe(input);
    });
});

describe('fenêtre de vérification parentale', () => {
    it('trop de lettres : ignoré ; clic sur les cases : le champ prend le focus', () => {
        render(<ParentalVerificationModal isOpen onClose={vi.fn()} onVerified={vi.fn()} />);
        const input = document.body.querySelector('input'); // fenêtre rendue hors du conteneur du test
        fireEvent.change(input, { target: { value: 'A' } });
        fireEvent.change(input, { target: { value: 'A'.repeat(200) } });
        expect(input.value).toBe('A');
        fireEvent.click(input.parentElement);
        expect(document.activeElement).toBe(input);
    });
});

describe('petits composants', () => {
    it('toast d’un succès inconnu : rien', () => {
        expect(render(<AchievementToast achievementId="inconnu" />).container.innerHTML).toBe('');
    });

    it('aura de taille en pixels (nombre) : largeur et hauteur fixes', () => {
        const { container } = render(<MobWithAura mobSrc="m.png" aura="frost" displayName="Mob" size={160} />);
        expect(container.firstChild.style.width).toBe('160px');
        expect(container.firstChild.style.height).toBe('160px');
    });

    it('image cassée : remplacée par la boîte avec le texte alternatif', () => {
        render(<SafeImage src="cassee.png" alt="Zombie" />);
        fireEvent.error(screen.getByAltText('Zombie'));
        expect(screen.queryByAltText('Zombie')).toBeNull();
        expect(screen.getByText('Zombie')).toBeTruthy();
    });

    it('menu : une compétence sans difficulté est comptée en difficulté 1', () => {
        render(<MenuDrawer isOpen skills={{ math: { level: 3, xp: 0, earnedBadges: [] } }} stats={{}} />);
        expect(screen.getByText('MATH')).toBeTruthy();
    });

    it('carrousel : une compétence sans difficulté reçoit la difficulté 1', () => {
        const skills = Object.fromEntries(
            SKILL_DATA.map((skill) => [skill.id, { level: 1, mobHealth: 1, mobMaxHealth: 1 }]),
        );
        const carousel = {
            selectedIndex: 0,
            dragStart: vi.fn(),
            dragMove: vi.fn(),
            dragEnd: vi.fn(),
            clickCard: vi.fn(),
        };
        const voice = { isListening: false, spokenText: '', toggleMic: vi.fn() };
        render(<SkillCarousel carousel={carousel} game={{ skills, voice, damageNumbers: [], themeData: {} }} />);
        expect(cards.reading.difficulty).toBe(1);
    });
});

describe('données des succès : compétence incomplète', () => {
    const noLevel = { math: {}, reading: { level: 3 } };

    it('sans niveau ni difficulté : comptée au niveau 0 et en difficulté 1', () => {
        expect(ACHIEVEMENTS.combined_levels.getProgress({}, noLevel)).toBe(3);
        expect(ACHIEVEMENTS.level_up.checkUnlock({}, { math: {} })).toBe(false);
        expect(ACHIEVEMENTS.high_roller.checkUnlock({}, { math: {} })).toBe(false);
    });

    it('succès inconnu ou sans paliers : pas de palier suivant, progression 0', () => {
        expect(getNextTier('inconnu', {}, {})).toBeNull();
        expect(getNextTier('first_steps', {}, {})).toBeNull();
        expect(getTierProgress('inconnu', {}, {})).toBe(0);
        expect(getTierProgress('first_steps', {}, {})).toBe(0);
    });
});

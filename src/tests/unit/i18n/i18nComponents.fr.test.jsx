/**
 * Traduction des composants (D-23, PR 2) : les mêmes composants en français.
 * Vérifie les textes français (snapshot, à relire par un francophone) et les deux comportements qui dépendent de la
 * langue : le mot à taper pour effacer la progression (EFFACER) et la réponse du contrôle parental (DISQUETTE).
 * D-23 PR 3 (modifié avec accord) : données traduites (succès, badges, bordures, compétences, auras, coffre) ;
 * l'exemple du coffre passe aux identifiants (skillId, itemKey) ; snapshots français mis à jour.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import I18nProvider from '../../../i18n/I18nProvider';
import { LOCALES } from '../../../i18n';
import { createSaveRepository, LANGUAGE_KEY } from '../../../services/saveRepository';
import { createMemoryStorage } from '../../../services/storage';
import ResetModal from '../../../components/modals/ResetModal';
import ParentalVerificationModal from '../../../components/ui/ParentalVerificationModal';
import BugReportModal from '../../../components/modals/BugReportModal';
import Overlays from '../../../components/app/Overlays';
import AchievementToast from '../../../components/ui/AchievementToast';
import ProfileCard from '../../../components/profile/ProfileCard';
import CosmeticsDrawer from '../../../components/drawers/CosmeticsDrawer';
import MenuDrawer from '../../../components/drawers/MenuDrawer';
import SimonGame from '../../../components/skills/games/SimonGame';
import BattleInfoPanel from '../../../components/skills/card/BattleInfoPanel';
import HpBar from '../../../components/skills/card/HpBar';
import ReadingGame from '../../../components/skills/games/ReadingGame';
import CleaningGame from '../../../components/skills/games/CleaningGame';
import QuestionBox from '../../../components/skills/games/QuestionBox';
import { createInitialSkills } from '../../../domain/skills';
import { getDefaultStats } from '../../../domain/achievementUtils';
import SkillCard from '../../../components/skills/SkillCard';
import { SKILL_DATA, THEME_CONFIG } from '../../../constants/gameData';

const inFrench = (ui) =>
    render(
        <I18nProvider saves={createSaveRepository(createMemoryStorage({ [LANGUAGE_KEY]: 'fr' }))}>{ui}</I18nProvider>,
    );
const text = (root) => root.textContent.replace(/\s+/g, ' ').trim();

afterEach(() => {
    cleanup();
    document.documentElement.lang = 'en';
});

describe('effacer la progression, en français', () => {
    it('demande de taper EFFACER, qui confirme ; DELETE ne suffit plus', () => {
        const onConfirm = vi.fn();
        const { container } = inFrench(<ResetModal isOpen onClose={vi.fn()} onConfirm={onConfirm} />);
        expect(text(container)).toContain('Tapez EFFACER pour confirmer :');

        fireEvent.change(container.querySelector('input'), { target: { value: 'DELETE' } });
        fireEvent.submit(container.querySelector('form'));
        expect(onConfirm).not.toHaveBeenCalled();
        expect(text(container)).toContain('Tapez EFFACER pour confirmer.');

        fireEvent.change(container.querySelector('input'), { target: { value: 'effacer' } });
        fireEvent.submit(container.querySelector('form'));
        expect(onConfirm).toHaveBeenCalledTimes(1);
    });
});

describe('contrôle parental, en français', () => {
    it('la bonne réponse est DISQUETTE (cases à remplir comprises) ; FLOPPY DISK est refusée', () => {
        const onVerified = vi.fn();
        const { baseElement } = inFrench(
            <ParentalVerificationModal isOpen onClose={vi.fn()} onVerified={onVerified} />,
        );
        const input = baseElement.querySelector('input');
        expect(input.maxLength).toBe('DISQUETTE'.length);

        fireEvent.change(input, { target: { value: 'FLOPPYDIS' } });
        fireEvent.submit(baseElement.querySelector('form'));
        expect(onVerified).not.toHaveBeenCalled();
        expect(text(baseElement)).toContain('Mauvaise réponse. Réessayez !');

        fireEvent.change(input, { target: { value: 'disquette' } });
        fireEvent.submit(baseElement.querySelector('form'));
        expect(onVerified).toHaveBeenCalledTimes(1);
    });
});

// Écrans affichés en français (mêmes composants que la caractérisation en anglais).
const skills = createInitialSkills(() => 0);
const screens = {
    signalementDeBug: <BugReportModal isOpen onClose={vi.fn()} />,
    messages: (
        <Overlays
            lootBox={{
                level: 20,
                skillName: 'Rune Table',
                skillId: 'reading',
                item: 'New Rank!',
                itemKey: 'newRank',
                img: 'x.png',
            }}
            showDeathOverlay
            showLevelRestored
        />
    ),
    toastDeSucces: <AchievementToast achievementId="phantom_hunter" tierIndex={1} />,
    carteDeProfil: (
        <ProfileCard
            id={2}
            name="Léa"
            stats={{ totalLevel: 12, theme: 'minecraft', skills: {} }}
            isCurrent={false}
            onSwitch={vi.fn()}
            onRename={vi.fn()}
            isParent={false}
        />
    ),
    cosmetiques: (
        <CosmeticsDrawer
            isOpen
            activeTheme="minecraft"
            setActiveTheme={vi.fn()}
            selectedBorder="solid"
            setSelectedBorder={vi.fn()}
            borderColor="#FFD700"
            setBorderColor={vi.fn()}
            unlockedBorders={[]}
        />
    ),
    succes: <MenuDrawer isOpen skills={skills} stats={getDefaultStats()} />,
    combat: <BattleInfoPanel targetName="Zombie" skillName="Calcul" level={3} quest="2 + 2 = ?" fantasyName="Forge" />,
    barreDeVie: <HpBar percent={80} />,
    lecture: <ReadingGame isListening={false} onMicClick={vi.fn()} />,
    microCoupe: <QuestionBox challengeType="reading" challenge={{ question: 'CAT' }} isListening={false} />,
    nettoyage: <CleaningGame onComplete={vi.fn()} />,
    simon: (
        <SimonGame
            game={{
                completedRounds: 3,
                isShowingSequence: false,
                isActive: false,
                isGameOver: true, // D-63 : « Game Over » suit isGameOver
                colors: [],
                litAxolotl: null,
                clickAxolotl: vi.fn(),
                startGame: vi.fn(),
            }}
        />
    ),
};

describe('textes français des composants (à relire)', () => {
    it.each(Object.keys(screens))('%s', (name) => {
        expect(text(inFrench(screens[name]).container)).toMatchSnapshot();
    });

    // Écrans qui affichent aussi des données encore en anglais (noms et descriptions des succès, des bordures) :
    // traduites à la PR 3 de D-23. Leurs textes d'interface français sont vérifiés par les snapshots ci-dessus.
    const DATA_SCREENS = ['succes', 'toastDeSucces', 'cosmetiques'];

    it('aucun texte anglais de l’interface ne reste dans ces écrans en français', () => {
        // Textes anglais de l'interface (sans leurs {valeurs}) qui diffèrent en français et contiennent un mot.
        const english = Object.entries(LOCALES.en.messages)
            .filter(([key, value]) => LOCALES.fr.messages[key] !== value)
            .map(([, value]) => value.replace(/\{\w+\}/g, '').trim())
            .filter((value) => /[a-z]{4,}/i.test(value));
        for (const [name, ui] of Object.entries(screens)) {
            if (DATA_SCREENS.includes(name)) continue;
            const shown = text(inFrench(ui).container);
            for (const value of english) expect(shown, `« ${value} » encore affiché`).not.toContain(value);
            cleanup();
        }
    });
});

// D-23 PR 3 : textes des compétences, des thèmes et des auras sur la carte, en français.
const skillCardProps = (overrides) => ({
    config: SKILL_DATA.find((skill) => skill.id === 'reading'),
    data: { level: 1, xp: 10, difficulty: 1, mobHealth: 60, mobMaxHealth: 60, earnedBadges: [] },
    themeData: THEME_CONFIG.minecraft,
    isCenter: true,
    isBattling: false,
    mobName: 'Zombie',
    mobAura: null,
    challenge: { type: 'reading', question: 'CAT', answer: 'CAT' },
    isListening: false,
    spokenText: '',
    damageNumbers: [],
    onStartBattle: vi.fn(),
    onEndBattle: vi.fn(),
    onMathSubmit: vi.fn(),
    onMicClick: vi.fn(),
    difficulty: 1,
    unlockedDifficulty: 3,
    setDifficulty: vi.fn(),
    selectedBorder: 'solid',
    borderColor: '#FFD700',
    bossHealing: false,
    audioPlayer: { play: vi.fn() },
    ...overrides,
});

describe('carte de compétence, en français (données)', () => {
    it('thème K-Pop : nom de la compétence dans le thème, table, quête et bouton', () => {
        const { container } = inFrench(<SkillCard {...skillCardProps({ themeData: THEME_CONFIG.kpop })} />);
        const shown = text(container);
        for (const part of ['Décryptage', 'Table des runes', 'Prononcez les mots anciens', 'Lancer !']) {
            expect(shown).toContain(part);
        }
    });

    it('en combat, aura de givre : « Zombie gelé » (adjectif après le nom), dans le panneau et l’image', () => {
        inFrench(<SkillCard {...skillCardProps({ isBattling: true, mobAura: 'frost' })} />);
        expect(text(document.body)).toContain('Zombie gelé');
        expect(document.body.querySelector('img[alt="Zombie gelé"]')).not.toBeNull();
    });

    it('coffre : nom de la table et objet traduits par identifiant', () => {
        const lootBox = {
            level: 5,
            skillName: 'Spark Circuit',
            skillId: 'math',
            item: 'Phantom Bonus!',
            itemKey: 'phantomBonus',
        };
        const shown = text(inFrench(<Overlays lootBox={{ ...lootBox, img: 'x.png' }} />).container);
        expect(shown).toContain('Circuit d’étincelles');
        expect(shown).toContain('Bonus Phantom !');
    });

    it('coffre sans identifiant (ancien format) : textes reçus affichés tels quels', () => {
        const shown = text(
            inFrench(<Overlays lootBox={{ level: 5, skillName: 'X', item: 'Y', img: 'x.png' }} />).container,
        );
        expect(shown).toContain('X');
        expect(shown).toContain('Y');
    });
});

/**
 * Fichiers de thème dans le jeu (D-39) : avec des fichiers simulés (module src/themes/themeFiles remplacé),
 * la carte montre l'image et le nom du mob du thème, le Memory son dos de carte, et l'écran son fond et son logo.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import SkillCard from '../../../components/skills/SkillCard';
import { MemoryBattle } from '../../../components/skills/games/battles';
import { SKILL_DATA, THEME_CONFIG } from '../../../constants/gameData';
import I18nProvider from '../../../i18n/I18nProvider';
import { createSaveRepository, LANGUAGE_KEY } from '../../../services/saveRepository';
import { createMemoryStorage } from '../../../services/storage';

vi.mock('../../../themes/themeFiles', () => ({
    fileForTheme: (themeId, key, fallback = null) =>
        ({ 'kpop/dos-de-carte': '/kpop/dos.png', 'kpop/fond': '/kpop/fond.png', 'kpop/logo': '/kpop/logo.png' })[
            `${themeId}/${key}`
        ] ?? fallback,
    mobImageForTheme: (themeId, mobName) => (themeId === 'kpop' && mobName === 'Zombie' ? '/kpop/zombie.gif' : null),
    mobNameForTheme: (themeId, mobName, language) =>
        themeId === 'kpop' && mobName === 'Zombie' ? { fr: 'Démon', en: 'Demon' }[language] : null,
    musicForTheme: () => [],
}));

const card = (theme, overrides = {}) => (
    <SkillCard
        config={SKILL_DATA.find((s) => s.id === 'reading')}
        data={{ level: 1, xp: 10, difficulty: 1, mobHealth: 60, mobMaxHealth: 60, earnedBadges: [] }}
        themeData={THEME_CONFIG[theme]}
        isCenter
        isBattling={false}
        mobName="Zombie"
        mobAura={null}
        challenge={{ type: 'reading', question: 'CAT', answer: 'CAT' }}
        isListening={false}
        spokenText=""
        damageNumbers={[]}
        onStartBattle={vi.fn()}
        onEndBattle={vi.fn()}
        onMathSubmit={vi.fn()}
        onMicClick={vi.fn()}
        difficulty={1}
        unlockedDifficulty={3}
        setDifficulty={vi.fn()}
        selectedBorder="solid"
        borderColor="#FFD700"
        bossHealing={false}
        audioPlayer={{ play: vi.fn() }}
        {...overrides}
    />
);
const inLanguage = (language, ui) =>
    render(
        <I18nProvider saves={createSaveRepository(createMemoryStorage({ [LANGUAGE_KEY]: language }))}>
            {ui}
        </I18nProvider>,
    );

afterEach(() => {
    cleanup();
    document.documentElement.lang = 'en';
});

describe('carte : mob du thème', () => {
    it('thème qui fournit le Zombie : son image et son nom (selon la langue)', () => {
        inLanguage('en', card('kpop'));
        expect(document.querySelector('img[src="/kpop/zombie.gif"]')).not.toBeNull();
        expect(document.body.textContent).toContain('Demon');
        cleanup();
        inLanguage('fr', card('kpop'));
        expect(document.body.textContent).toContain('Démon');
    });

    it('en combat avec une aura : le nom du thème dans le gabarit (« Démon gelé »)', () => {
        inLanguage('fr', card('kpop', { isBattling: true, mobAura: 'frost' }));
        expect(document.body.textContent).toContain('Démon gelé');
    });

    it('thème qui ne fournit rien : image et nom d’origine', () => {
        inLanguage('en', card('pokemon'));
        expect(document.querySelector('img[src="/kpop/zombie.gif"]')).toBeNull();
        expect(document.body.textContent).toContain('Zombie');
    });
});

describe('Memory : dos des cartes du thème', () => {
    const memory = (theme) => (
        <MemoryBattle
            difficulty={1}
            isBattling
            onMathSubmit={vi.fn()}
            sounds={{ click: vi.fn(), match: vi.fn(), mismatch: vi.fn() }}
            themeData={THEME_CONFIG[theme]}
        />
    );

    it('fourni par le thème : le sien ; sinon celui d’origine', () => {
        const { container, unmount } = render(memory('kpop'));
        expect(container.querySelector('img[src="/kpop/dos.png"]')).not.toBeNull();
        unmount();
        const other = render(memory('pokemon')).container;
        expect(other.querySelector(`img[src="${THEME_CONFIG.pokemon.assets.cardBack}"]`)).not.toBeNull();
    });
});

/**
 * Caractérisation D-23 (avant la traduction des données, PR 3) : textes venus des données, en anglais, tels qu'affichés.
 * - la carte de chaque compétence dans chacun des 4 thèmes (nom de la compétence dans le thème, nom de la table,
 *   bouton d'action, description de la quête) ;
 * - en combat, le nom du mob avec chacune des 8 auras (adjectif avant le nom), écrit en toutes lettres.
 * Déjà figés ailleurs : succès, paliers et badges (i18n.components.english, panneau des succès et toast), bordures
 * (i18n.components.english, cosmétiques), « New Rank! » (App.hits, useHits), « Phantom Bonus! » (smallHooks).
 * Ces tests ne doivent pas être modifiés pendant D-23.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import SkillCard from '../../../components/skills/SkillCard';
import { SKILL_DATA, THEME_CONFIG } from '../../../constants/gameData';

vi.mock('../../../services/soundManager', () => ({ playClick: vi.fn(), getSfxVolume: vi.fn(() => 0.5) }));

const CHALLENGES = {
    reading: { type: 'reading', question: 'CAT', answer: 'CAT' },
    math: { type: 'math', question: '5 + 7', answer: '12' },
    writing: { type: 'writing', question: 'Spell it!', answer: 'CAKE', images: ['a.png'] },
    cleaning: { type: 'manual', question: 'Task Complete?', answer: 'yes' },
    memory: { type: 'memory', question: 'Find Pairs!', answer: 'WIN' },
    patterns: { type: 'patterns', question: 'Simon Says!', answer: 'WIN' },
};

const renderCard = ({ id, theme = 'minecraft', isBattling = false, mobAura = null }) =>
    render(
        <SkillCard
            config={SKILL_DATA.find((s) => s.id === id)}
            data={{ level: 1, xp: 10, difficulty: 1, mobHealth: 60, mobMaxHealth: 60, earnedBadges: [] }}
            themeData={THEME_CONFIG[theme]}
            isCenter
            isBattling={isBattling}
            mobName="Zombie"
            mobAura={mobAura}
            challenge={CHALLENGES[id]}
            isListening={false}
            spokenText=""
            damageNumbers={[]}
            onStartBattle={vi.fn()}
            onEndBattle={vi.fn()}
            onMathSubmit={vi.fn()}
            onReadingSubmit={vi.fn()}
            onMicClick={vi.fn()}
            difficulty={1}
            unlockedDifficulty={3}
            setDifficulty={vi.fn()}
            selectedBorder="solid"
            borderColor="#FFD700"
            bossHealing={false}
            audioPlayer={{ play: vi.fn() }}
        />,
    );

const visibleText = (root) => root.textContent.replace(/\s+/g, ' ').trim();

afterEach(() => {
    cleanup();
});

describe('carte de chaque compétence, dans chaque thème (caractérisation D-23)', () => {
    it.each(Object.keys(THEME_CONFIG))('thème %s', (theme) => {
        const cards = Object.fromEntries(
            SKILL_DATA.map(({ id }) => {
                const { container } = renderCard({ id, theme });
                const text = visibleText(container);
                cleanup();
                return [id, text];
            }),
        );
        expect(cards).toMatchSnapshot();
    });
});

describe('nom du mob avec son aura, en combat (caractérisation D-23)', () => {
    it.each([
        ['frost', 'Frozen Zombie'],
        ['lava', 'Flaming Zombie'],
        ['shadow', 'Shadowy Zombie'],
        ['rainbow', 'Prismatic Zombie'],
        ['gradient', 'Shifting Zombie'],
        ['sparkle', 'Glittering Zombie'],
        ['plasma', 'Volatile Zombie'],
        ['nature', 'Overgrown Zombie'],
    ])('aura %s : « %s » (panneau BATTLE et texte alternatif de l’image)', (aura, expected) => {
        renderCard({ id: 'reading', isBattling: true, mobAura: aura });
        expect(visibleText(document.body)).toContain(expected);
        expect(document.body.querySelector(`img[alt="${expected}"]`)).not.toBeNull();
    });

    it('sans aura : le nom seul', () => {
        renderCard({ id: 'reading', isBattling: true });
        expect(document.body.querySelector('img[alt="Zombie"]')).not.toBeNull();
    });
});

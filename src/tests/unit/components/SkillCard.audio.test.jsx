/**
 * Test unitaire du prop `audioPlayer` de SkillCard (D-14 étape 2) : les sons de la carte
 * passent par le lecteur injecté, sans `Audio` du navigateur.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, fireEvent, cleanup } from '@testing-library/react';
import SkillCard from '../../../components/skills/SkillCard';
import { SKILL_DATA, THEME_CONFIG, BASE_ASSETS } from '../../../constants/gameData';

vi.mock('../../../services/soundManager', () => ({ playClick: vi.fn(), getSfxVolume: vi.fn(() => 0.4) }));

afterEach(() => cleanup());

const renderMathCard = (audioPlayer) =>
    render(
        <SkillCard
            config={SKILL_DATA.find((s) => s.id === 'math')}
            data={{ level: 1, xp: 0, difficulty: 1, mobHealth: 60, mobMaxHealth: 60, earnedBadges: [] }}
            themeData={THEME_CONFIG.minecraft}
            isCenter
            isBattling
            mobName="Zombie"
            mobAura={null}
            challenge={{ type: 'math', question: '5 + 7', answer: '12' }}
            isListening={false}
            spokenText=""
            damageNumbers={[]}
            onStartBattle={vi.fn()}
            onEndBattle={vi.fn()}
            onMathSubmit={vi.fn()}
            onMicClick={vi.fn()}
            difficulty={1}
            setDifficulty={vi.fn()}
            unlockedDifficulty={1}
            selectedBorder="solid"
            borderColor="#FFD700"
            bossHealing={false}
            audioPlayer={audioPlayer}
        />,
    );

describe('SkillCard : lecteur de sons injecté', () => {
    it('mauvaise réponse : le son « raté » passe par le lecteur, au volume des effets', () => {
        const audioPlayer = { play: vi.fn() };
        const stubAudio = vi.fn();
        vi.stubGlobal('Audio', stubAudio);
        renderMathCard(audioPlayer);
        fireEvent.change(document.body.querySelector('input[inputmode="numeric"]'), { target: { value: '13' } });
        expect(audioPlayer.play).toHaveBeenCalledWith(BASE_ASSETS.audio.mismatch, 0.4);
        expect(stubAudio).not.toHaveBeenCalled();
        vi.unstubAllGlobals();
    });
});

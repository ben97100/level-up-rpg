/**
 * D-60 : un jeu sans question (hasChallenge: false) qui ne finit pas le combat à la victoire : après un coup, ni
 * nouvelle question ni fin de combat. Aucune compétence actuelle n'est dans ce cas (toutes ont une question) : une
 * compétence de test est ajoutée aux données.
 */
import { describe, it, expect, vi } from 'vitest';
import { useState } from 'react';
import { act, renderHook } from '@testing-library/react';
import { useHits } from '../../../hooks/game/useHits';

vi.mock('../../../constants/gameData', async (importOriginal) => {
    const original = await importOriginal();
    const noChallenge = {
        ...original.SKILL_DATA.find((s) => s.id === 'math'),
        id: 'sansQuestion',
        hasChallenge: false,
    };
    return { ...original, SKILL_DATA: [...original.SKILL_DATA, noChallenge] };
});

describe('useHits : jeu sans question', () => {
    it('bonne réponse : ni question suivante, ni fin de combat', () => {
        const battle = {
            battlingSkillId: 'sansQuestion',
            nextChallenge: vi.fn(),
            finishBattle: vi.fn(),
            leaveBattle: vi.fn(),
        };
        const sounds = Object.fromEntries(
            [
                'playDeath',
                'playFail',
                'playLevelUp',
                'playNotification',
                'playSuccessfulHit',
                'playMobHurt',
                'playMobDeath',
            ].map((name) => [name, vi.fn()]),
        );
        const hook = renderHook(() => {
            const [skills, setSkills] = useState({
                sansQuestion: { level: 1, xp: 0, difficulty: 1, mobHealth: 60, mobMaxHealth: 60, earnedBadges: [] },
            });
            return useHits({
                skills,
                setSkills,
                setStats: vi.fn(),
                battle,
                onAchievementCheck: vi.fn(),
                showLootBox: vi.fn(),
                onReadingChallenge: vi.fn(),
                sounds,
                random: () => 0,
            });
        });
        act(() => hook.result.current.handleSuccessHit('sansQuestion', false));
        expect(battle.nextChallenge).not.toHaveBeenCalled();
        expect(battle.finishBattle).not.toHaveBeenCalled();
        expect(sounds.playSuccessfulHit).toHaveBeenCalled();
    });
});

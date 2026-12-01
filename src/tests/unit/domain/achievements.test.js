/**
 * Tests unitaires de src/domain/achievements.js (D-05 étape 10).
 */
import { describe, it, expect } from 'vitest';
import { pickAchievementToast } from '../../../domain/achievements';

describe('pickAchievementToast', () => {
    it('rien de nouveau : null', () => {
        expect(pickAchievementToast({}, {}, {}, {})).toBeNull();
    });

    it('achievement « une fois » : sans palier', () => {
        expect(pickAchievementToast({}, { themeChanges: 1 }, {}, {})).toEqual({
            achievementId: 'fashion_forward',
            tierIndex: null,
        });
    });

    it('1er palier : compté comme nouvellement débloqué, avec son numéro (D-84 : avant, tierIndex null)', () => {
        expect(pickAchievementToast({ phantomsCaught: 4 }, { phantomsCaught: 5 }, {}, {})).toEqual({
            achievementId: 'phantom_hunter',
            tierIndex: 0,
        });
    });

    it('palier suivant : avec son numéro', () => {
        expect(pickAchievementToast({ phantomsCaught: 9 }, { phantomsCaught: 10 }, {}, {})).toEqual({
            achievementId: 'phantom_hunter',
            tierIndex: 1,
        });
    });

    it('les deux à la fois : priorité au « nouvellement débloqué »', () => {
        const old = { phantomsCaught: 9 };
        expect(pickAchievementToast(old, { phantomsCaught: 10, themeChanges: 1 }, {}, {}).achievementId).toBe(
            'fashion_forward',
        );
    });
});

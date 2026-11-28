/**
 * Test unitaire de src/components/skills/card/CardMob.jsx (D-06 étape 5).
 */
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import CardMob from '../../../components/skills/card/CardMob';

afterEach(() => cleanup());

const renderMob = (overrides) =>
    render(
        <CardMob
            mobSrc="zombie.png"
            displayName="Zombie"
            displayNameWithAura="Zombie"
            mobAura={null}
            isHit={false}
            bossHealing={false}
            damageNumbers={[]}
            {...overrides}
        />,
    );

describe('CardMob', () => {
    it('au repos : le mob flotte (animate-bob)', () => {
        renderMob();
        expect(screen.getByAltText('Zombie').className).toContain('animate-bob');
    });

    it('boss qui se soigne (sans aura) : tremblement et couleur', () => {
        renderMob({ bossHealing: true });
        const mob = screen.getByAltText('Zombie');
        expect(mob.className).toContain('animate-shake');
        expect(mob.className).toContain('brightness-150 hue-rotate-90');
    });

    it('touché : recul, même pendant le soin', () => {
        renderMob({ isHit: true, bossHealing: true });
        expect(screen.getByAltText('Zombie').className).toContain('animate-knockback');
    });
});

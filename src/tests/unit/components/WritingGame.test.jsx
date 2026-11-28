/**
 * Test unitaire de src/components/skills/games/WritingGame.jsx (D-06 étape 3).
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import WritingGame from '../../../components/skills/games/WritingGame';

afterEach(() => cleanup());

describe('WritingGame', () => {
    it('réponse courte avec espace : case vide large (w-10), cases de lettres grandes', () => {
        const { container } = render(
            <WritingGame answer="AB C" value="" isWrong={false} inputRef={{ current: null }} onSubmit={vi.fn()} />,
        );
        const slots = [...container.querySelector('input').nextElementSibling.children];
        expect(slots[2].className).toBe('w-10');
        expect(slots[0].className).toContain('w-10 h-12 text-2xl');
    });
});

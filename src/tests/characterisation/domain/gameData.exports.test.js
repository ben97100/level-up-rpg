/**
 * Caractérisation D-10 : fige le contrat public de `constants/gameData` AVANT son découpage par domaine.
 * - la liste exacte des exports ;
 * - le contenu complet de chaque donnée (snapshot, un par export) ;
 * - les données calculées à partir d'autres (pools d'écriture, icônes de SKILL_DATA).
 * Restés verts sans modification après le découpage (D-10 étape 2). Modifiés à l'étape 3, avec accord :
 * les 3 exports morts `formatDisplayName`, `MOB_KEYS` et `WRITING_ITEMS_BY_LENGTH` ont été supprimés.
 */
import { describe, it, expect } from 'vitest';
import * as gameData from '../../../constants/gameData';

const EXPORTS = [
    'BADGE_TIERS',
    'BASE_ASSETS',
    'BOSS_MOBS',
    'CHEST_BLOCKS',
    'DIFFICULTY_CONTENT',
    'DIFFICULTY_IMAGES',
    'FRIENDLY_MOBS',
    'FUNNY_LONG_WORDS',
    'HOMOPHONES',
    'HOSTILE_MOBS',
    'MINIBOSS_MOBS',
    'READING_WORDS',
    'SKILL_DATA',
    'SPECIAL_CHESTS',
    'SPELLING_ITEMS',
    'THEMES_LIST',
    'THEME_CONFIG',
    'WRITING_DIFFICULTY_POOLS',
    'WRITING_WORD_INDEX',
];

describe('gameData : liste des exports', () => {
    it('exporte exactement ces 19 noms', () => {
        expect(Object.keys(gameData).sort()).toEqual([...EXPORTS].sort());
    });
});

describe('gameData : contenu des données', () => {
    it.each(EXPORTS)('%s est inchangé', (name) => {
        expect(gameData[name]).toMatchSnapshot();
    });
});

describe('gameData : données calculées', () => {
    it('les pools d’écriture filtrent WRITING_WORD_INDEX par longueur (mêmes objets)', () => {
        const limits = { 1: [3, 5], 2: [5, 7], 3: [6, 8], 4: [7, 10], 5: [9, 15] };
        for (const [level, [min, max]] of Object.entries(limits)) {
            const expected = gameData.WRITING_WORD_INDEX.filter((w) => w.length >= min && w.length <= max);
            expect(gameData.WRITING_DIFFICULTY_POOLS[level]).toEqual(expected);
            gameData.WRITING_DIFFICULTY_POOLS[level].forEach((item, i) => expect(item).toBe(expected[i]));
        }
    });

    it('chaque compétence prend son icône dans BASE_ASSETS.skillIcons', () => {
        for (const skill of gameData.SKILL_DATA) {
            // D-43 : le trivia n'a pas encore sa propre icône, il utilise celle des Motifs.
            const own = gameData.BASE_ASSETS.skillIcons[skill.name] ?? gameData.BASE_ASSETS.skillIcons.Patterns;
            expect(skill.img).toBe(own);
        }
    });
});

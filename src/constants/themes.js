/**
 * Thèmes (configuration, liste affichée) et paliers de badges.
 * La clé de thème `minecraft` est écrite dans les sauvegardes : ne pas la renommer (ADR 0008).
 * Extrait de gameData (D-10).
 */
export const THEME_CONFIG = {
    minecraft: {
        name: 'Blockcraft',
        style: {
            backgroundImage: `url('assets/themes/minecraft.png')`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
        },
        assets: {
            logo: 'assets/themes/minecraft_logo.png',
            cardBack: 'assets/themes/memorycard.jpg',
            mobs: {
                Zombie: 'assets/mobs/hostile/zombie.png',
                Creeper: 'assets/mobs/hostile/creeper.png',
                Skeleton: 'assets/mobs/hostile/skeleton.png',
                'Ender Dragon': 'assets/mobs/boss/enderdragon.gif',
                Axolotl: 'assets/mobs/axolotl/axolotl_pink.gif',
                Spider: 'assets/mobs/hostile/spider.png',
                Phantom: 'assets/mobs/hostile/phantom.gif',
                Enderman: 'assets/mobs/hostile/enderman.png',
                Blaze: 'assets/mobs/hostile/blaze.gif',
                Ghast: 'assets/mobs/hostile/ghast.gif',
                Slime: 'assets/mobs/hostile/slime.png',
                Witch: 'assets/mobs/hostile/witch.png',
                Pillager: 'assets/mobs/hostile/pillager.png',
                Wither: 'assets/mobs/boss/wither.png',
                Warden: 'assets/mobs/boss/warden.gif',
            },
        },
        skills: {
            reading: { name: 'Reading', boss: 'Ender Dragon', mobType: 'Standard' },
            math: { name: 'Math', boss: 'Wither', mobType: 'Creeper' },
            writing: { name: 'Writing', boss: 'Warden', mobType: 'Skeleton' },
            cleaning: { name: 'Cleaning', boss: 'Ender Chest', mobType: 'Chest' },
            memory: { name: 'Memory', boss: 'Axolotl', mobType: 'Mascot' },
            patterns: { name: 'Pattern Recognition', boss: 'Iron Golem', mobType: 'Standard' },
            trivia: { name: 'Trivia', boss: 'Quiz Master' },
        },
    },
    kpop: {
        name: 'Star Hunters',
        style: {
            backgroundImage: `url('assets/themes/kpop.jpg')`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
        },
        assets: {
            logo: 'assets/themes/kpop_logo.png',
            cardBack: 'assets/themes/memorycard.jpg', // D-39 : kpop_memorycard.jpg n'a jamais existé
            mobs: {},
        },
        skills: {
            reading: { name: 'Decryption', boss: 'Cyborg King' },
            math: { name: 'Engineering', boss: 'Mecha-Brain' },
            writing: { name: 'Hacking', boss: 'Mainframe' },
            cleaning: { name: 'Waste Mgmt', boss: 'Trash Bot' },
            memory: { name: 'Droid Repair', boss: 'Droid' },
            patterns: { name: 'Navigation', boss: 'Star Map' },
            trivia: { name: 'Fan Quiz', boss: 'Quiz Idol' },
        },
    },
    pokemon: {
        name: 'Creature Quest',
        style: {
            backgroundImage: `url('assets/themes/pokemon.jpg')`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
        },
        assets: {
            logo: 'assets/themes/pokemon_logo.png',
            cardBack: 'assets/themes/memorycard.jpg', // D-39 : pokemon_memorycard.jpg n'a jamais existé
            mobs: {},
        },
        skills: {
            reading: { name: 'Spellcasting', boss: 'Lich King' },
            math: { name: 'Alchemy', boss: 'Golem' },
            writing: { name: 'Scribing', boss: 'Dragon' },
            cleaning: { name: 'Looting', boss: 'Mimic' },
            memory: { name: 'Runes', boss: 'Wisp' },
            patterns: { name: 'Rituals', boss: 'Cultist' },
            trivia: { name: 'Lore Quiz', boss: 'Sage' },
        },
    },
    spy: {
        name: 'Secret Agent',
        style: {
            backgroundImage: `url('assets/themes/minecraft.png')`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
        },
        assets: {
            logo: 'assets/themes/minecraft_logo.png', // D-39 : spy_logo.png n'a jamais existé
            cardBack: 'assets/themes/memorycard.jpg', // D-39 : spy_memorycard.jpg n'a jamais existé
            mobs: {},
        },
        skills: {
            reading: { name: 'Intel Analysis', boss: 'Double Agent' },
            math: { name: 'Gadgetry', boss: 'Mad Scientist' },
            writing: { name: 'Forgery', boss: 'Bureaucrat' },
            cleaning: { name: 'Evidence', boss: 'Safe' },
            memory: { name: 'Identities', boss: 'Mole' },
            patterns: { name: 'Code Breaking', boss: 'Hacker' },
            trivia: { name: 'Briefing', boss: 'Handler' },
        },
    },
    // D-39 PR 2 : nouveau thème, sans fichier propre au départ (logo, dos des cartes, mobs et sons : thème par défaut).
    fantasy: {
        name: 'Fantasy Realm',
        style: {
            backgroundImage: `url('assets/themes/fantasy.png')`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
        },
        assets: {
            logo: 'assets/themes/minecraft_logo.png',
            cardBack: 'assets/themes/memorycard.jpg',
            mobs: {},
        },
        skills: {
            reading: { name: 'Scroll Reading', boss: 'Dark Knight' },
            math: { name: 'Treasury', boss: 'Goblin King' },
            writing: { name: 'Heraldry', boss: 'Ogre' },
            cleaning: { name: 'Castle Chores', boss: 'Troll' },
            memory: { name: 'Royal Seals', boss: 'Griffin' },
            patterns: { name: 'Tournament', boss: 'Black Dragon' },
            trivia: { name: 'Lore Master', boss: 'Sphinx' },
        },
    },
    // D-39 PR 2 : nouveau thème, sans fichier propre au départ (logo, dos des cartes, mobs et sons : thème par défaut).
    scifi: {
        name: 'Space Odyssey',
        style: {
            backgroundImage: `url('assets/themes/Scifi.png')`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
        },
        assets: {
            logo: 'assets/themes/minecraft_logo.png',
            cardBack: 'assets/themes/memorycard.jpg',
            mobs: {},
        },
        skills: {
            reading: { name: 'Star Logs', boss: 'Alien Envoy' },
            math: { name: 'Orbital Math', boss: 'Black Hole' },
            writing: { name: 'Transmissions', boss: 'Space Pirate' },
            cleaning: { name: 'Debris Sweep', boss: 'Asteroid' },
            memory: { name: 'Constellations', boss: 'Comet' },
            patterns: { name: 'Warp Codes', boss: 'Nebula Beast' },
            trivia: { name: 'Mission Quiz', boss: 'Oracle AI' },
        },
    },
};

// Vignette de chaque thème dans le choix des thèmes (et fond de la carte de profil), dans l'ordre affiché.
const THEME_THUMBNAILS = {
    minecraft: 'assets/themes/minecraft.png',
    kpop: 'assets/themes/kpop.jpg',
    pokemon: 'assets/themes/pokemon.jpg',
    spy: 'assets/themes/spy.png',
    fantasy: 'assets/themes/fantasy.png',
    scifi: 'assets/themes/Scifi.png',
};

/**
 * Liste affichée des thèmes. Le nom vient de THEME_CONFIG (écrit une seule fois) ; à l'écran il est traduit
 * (clé `themes.<id>.name`, D-39). Noms neutres, sans marque : ADR 0008.
 */
export const THEMES_LIST = Object.entries(THEME_THUMBNAILS).map(([id, img]) => ({
    id,
    name: THEME_CONFIG[id].name,
    img,
}));

export const BADGE_TIERS = [
    { level: 20, title: 'Wood' },
    { level: 40, title: 'Stone' },
    { level: 60, title: 'Gold' },
    { level: 80, title: 'Iron' },
    { level: 100, title: 'Emerald' },
    { level: 120, title: 'Diamond' },
    { level: 140, title: 'Black Titanium' },
    { level: 160, title: 'Obsidian' },
];

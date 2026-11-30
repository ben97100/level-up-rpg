/**
 * Sound Manager Utility
 * Centralized sound management for the game including BGM shuffle, UI sounds, and mob sounds.
 * D-14 : les sons passent par un lecteur injectable (src/services/audioPlayer.js) et le hasard est injectable ;
 * plus d'état global de module : chaque gestionnaire créé par createSoundManager a son propre état.
 * Les exports nommés (playClick, getBGMManager…) sont ceux du gestionnaire par défaut, comme avant.
 */
import { defaultAudioPlayer } from './audioPlayer';
import { THEME_SPEC, mobSlug } from '../domain/themeFiles';
import { fileForTheme, musicForTheme, mobImageForTheme } from '../themes/themeFiles';

// BGM tracks discovered from public/assets/sounds/bgm/
const BGM_TRACKS = [
    'assets/sounds/bgm/calm1.mp3',
    'assets/sounds/bgm/calm2.mp3',
    'assets/sounds/bgm/calm3.mp3',
    'assets/sounds/bgm/piano1.mp3',
    'assets/sounds/bgm/piano2.mp3',
    'assets/sounds/bgm/piano3.mp3',
];

// UI sound paths
const UI_SOUNDS = {
    actioncard_left: 'assets/sounds/ui/actioncard_left.mp3',
    actioncard_right: 'assets/sounds/ui/actioncard_right.mp3',
    click: 'assets/sounds/ui/click.mp3',
    death: 'assets/sounds/ui/death.mp3',
    fail: 'assets/sounds/ui/fail.mp3',
    levelup: 'assets/sounds/ui/levelup.mp3',
    notification: 'assets/sounds/ui/notification.mp3',
    successful_hit: 'assets/sounds/ui/successful_hit.mp3',
};

// Mob name to folder name mapping (handles differences between display names and folder names)
const MOB_FOLDER_MAP = {
    // Hostile mobs
    Zombie: 'zombie',
    Creeper: 'creeper',
    Skeleton: 'skeleton',
    Spider: 'spider',
    Enderman: 'endermen',
    Blaze: 'blaze',
    Ghast: 'ghast',
    Slime: 'slime',
    Phantom: 'phantom',
    Piglin: 'piglin',
    Hoglin: 'hoglin',
    Drowned: 'drowned',
    Pillager: 'pillager',
    Evoker: 'evoker',
    Guardian: 'guardian',
    'Magma Cube': 'magmacube',
    Witch: 'witch',
    // Boss mobs
    'Ender Dragon': 'enderdragon',
    Wither: 'wither',
    Warden: 'warden',
    // Miniboss mobs
    'Elder Guardian': 'elderguardian',
    Ravager: 'ravager',
    'Wither Skeleton': 'wither_skeleton',
    Creaking: 'creaking',
    // Friendly mobs
    Cat: 'cat',
    Chicken: 'chicken',
    Cow: 'cow',
    Pig: 'pig',
    Sheep: 'sheep',
    Wolf: 'wolf',
    Dolphin: 'dolphin',
    Fox: 'fox',
    Panda: 'panda',
    Parrot: 'parrot',
    Horse: 'horse',
    Turtle: 'turtle',
    Rabbit: 'rabbit',
    Bunny: 'rabbit',
    Mooshroom: 'mooshroom',
    'Polar Bear': 'polarbear',
    Llama: 'llama',
    Bat: 'bat',
    Bee: 'bee',
    Villager: 'villager',
    'Iron Golem': 'irongolem',
    'Wandering Trader': 'wandering_trader',
    Strider: 'strider',
};

// Class for managing BGM playback with shuffle
class BGMManager {
    constructor({ audioPlayer, random }) {
        this.audioPlayer = audioPlayer;
        this.random = random;
        this.audio = null;
        this.volume = 0.3;
        this.isPlaying = false;
        this.currentTrackIndex = -1;
        this.tracks = [...BGM_TRACKS];
    }

    // D-39 : musiques du thème ; liste vide = musiques d'origine. Le morceau en cours continue, les suivants changent.
    setTracks(tracks) {
        this.tracks = tracks.length > 0 ? [...tracks] : [...BGM_TRACKS];
        this.currentTrackIndex = -1;
    }

    setVolume(vol) {
        this.volume = vol;
        if (this.audio) {
            this.audio.volume = vol;
        }
    }

    getRandomTrack() {
        // Get a random track that's different from the current one
        const availableIndices = this.tracks.map((_, i) => i).filter((i) => i !== this.currentTrackIndex);

        // If only one track or no other tracks available, return current
        if (availableIndices.length === 0) {
            return this.currentTrackIndex >= 0 ? this.currentTrackIndex : 0;
        }

        const randomIndex = Math.floor(this.random() * availableIndices.length);
        return availableIndices[randomIndex];
    }

    play() {
        if (!this.audio) {
            this.currentTrackIndex = this.getRandomTrack();
            this.audio = this.audioPlayer.load(this.tracks[this.currentTrackIndex], this.volume);

            // When a track ends, play a new random track
            this.audio.addEventListener('ended', () => {
                this.playNextTrack();
            });
        }

        this.audioPlayer.start(this.audio);
        this.isPlaying = true;
    }

    playNextTrack() {
        this.currentTrackIndex = this.getRandomTrack();
        if (this.audio) {
            this.audio.src = this.tracks[this.currentTrackIndex];
            this.audio.volume = this.volume; // Ensure volume is set for new track
            this.audioPlayer.start(this.audio);
        }
    }

    pause() {
        if (this.audio) {
            this.audio.pause();
            this.isPlaying = false;
        }
    }

    toggle() {
        if (this.isPlaying) {
            this.pause();
        } else {
            this.play();
        }
    }
}

// Only use explicit mappings to avoid loading non-existent files
const getMobFolder = (mobName) => MOB_FOLDER_MAP[mobName] || null;

/** Fichiers des thèmes (src/themes/themeFiles.js) : son `key` du thème, et ses musiques. */
const DEFAULT_THEME_SOUNDS = {
    file: (themeId, key) => fileForTheme(themeId, key),
    music: musicForTheme,
    // D-44 : le thème montre sa propre image à la place de ce monstre.
    replacesMob: (themeId, mobName) => mobImageForTheme(themeId, mobName) !== null,
};

/**
 * Crée un gestionnaire de sons avec son propre état (lecteur de musique, volume des effets, thème en cours).
 * @param {{ audioPlayer?: object, random?: () => number, themeSounds?: typeof DEFAULT_THEME_SOUNDS }} [options]
 *   audioPlayer : lecteur (src/services/audioPlayer.js) ; random : hasard pour le choix des morceaux ;
 *   themeSounds : sons fournis par les thèmes (D-39), injectables.
 */
export const createSoundManager = ({
    audioPlayer = defaultAudioPlayer,
    random = () => Math.random(),
    themeSounds = DEFAULT_THEME_SOUNDS,
} = {}) => {
    let bgmManager = null; // lecteur de musique, créé à la première demande
    let sfxVolume = 0.5; // volume des effets (séparé de la musique)
    let themeId = null; // D-39 : thème en cours ; aucun = sons d'origine
    const themed = (key) => (themeId ? themeSounds.file(themeId, key) : null);

    const getBGMManager = () => {
        if (!bgmManager) {
            bgmManager = new BGMManager({ audioPlayer, random });
            if (themeId) bgmManager.setTracks(themeSounds.music(themeId));
        }
        return bgmManager;
    };

    // Play a UI sound (click, death, fail, levelup, etc.)
    const playUISound = (soundName) => {
        const path = UI_SOUNDS[soundName];
        if (!path) return;
        audioPlayer.play(themed(`sons/${THEME_SPEC.sonsInterface[soundName]}`) ?? path, sfxVolume);
    };

    // Play a mob sound (standardized file names: hurt.mp3, death.mp3, say.mp3 ; WAV avant D-36)
    const playMobSound = (mobName, file) => {
        const themedSound = themed(`sons/mobs/${mobSlug(mobName)}-${THEME_SPEC.sonsMob[file]}`);
        if (themedSound) return audioPlayer.play(themedSound, sfxVolume);
        // D-44 : un monstre remplacé par le thème ne reprend pas le cri de l'original (silence).
        if (themeId && themeSounds.replacesMob(themeId, mobName)) return;
        const folder = getMobFolder(mobName);
        if (!folder) return;
        audioPlayer.play(`assets/sounds/mob/${folder}/${file}.mp3`, sfxVolume);
    };

    // D-39 : change le thème des sons (appelé par App à chaque rendu : sans effet si le thème ne change pas).
    const setSoundTheme = (nextThemeId) => {
        if (nextThemeId === themeId) return;
        themeId = nextThemeId;
        if (bgmManager) bgmManager.setTracks(themeSounds.music(themeId));
    };

    return {
        getBGMManager,
        setSoundTheme,
        setSfxVolume: (vol) => {
            sfxVolume = vol;
        },
        getSfxVolume: () => sfxVolume,
        playUISound,
        playActionCardLeft: () => playUISound('actioncard_left'),
        playActionCardRight: () => playUISound('actioncard_right'),
        playClick: () => playUISound('click'),
        playDeath: () => playUISound('death'), // player death
        playFail: () => playUISound('fail'), // player takes damage but doesn't die
        playLevelUp: () => playUISound('levelup'),
        playNotification: () => playUISound('notification'),
        playSuccessfulHit: () => playUISound('successful_hit'),
        playAchievement: () => playUISound('notification'), // achievements use the notification sound
        playMobHurt: (mobName) => playMobSound(mobName, 'hurt'),
        playMobDeath: (mobName) => playMobSound(mobName, 'death'),
        playMobSay: (mobName) => playMobSound(mobName, 'say'), // friendly mobs
    };
};

// Gestionnaire par défaut : ses fonctions sont les exports utilisés par le jeu (inchangés).
export const {
    getBGMManager,
    setSoundTheme,
    setSfxVolume,
    getSfxVolume,
    playUISound,
    playActionCardLeft,
    playActionCardRight,
    playClick,
    playDeath,
    playFail,
    playLevelUp,
    playNotification,
    playSuccessfulHit,
    playAchievement,
    playMobHurt,
    playMobDeath,
    playMobSay,
} = createSoundManager();

// Export UI sound names for reference
export const UI_SOUND_NAMES = Object.keys(UI_SOUNDS);

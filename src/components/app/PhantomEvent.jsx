import { useState, useEffect, useRef, useCallback } from 'react';
import { HOSTILE_MOBS } from '../../constants/gameData';
import { playSuccessfulHit } from '../../services/soundManager';
import { defaultSaves as saves } from '../../services/saveRepository';
import { systemClock } from '../../lib/clock';
import { logger } from '../../services/logger';
import { useT } from '../../i18n/useT';
import {
    FLIGHT_DURATION_MS,
    isUnreadableSpawn,
    nextSpawnDelay,
    readLastSpawn,
    startsFromLeft,
} from '../../domain/phantom';

// Les règles (délai, côté de départ, heure sauvegardée) sont dans src/domain/phantom.js (D-15) ;
// ce composant ne garde que les minuteries, l'état et l'affichage.
const PHANTOM_OFFSCREEN_LEFT = '-120px'; // Start position offscreen on the left

// D-48 : planification de la prochaine apparition (délai calculé par src/domain/phantom.js).
const useSpawnScheduler = ({ clock, random }) => {
    const timeoutRef = useRef(null);
    const flightTimeoutRef = useRef(null);
    const spawnPhantomRef = useRef(null);

    const scheduleNextSpawn = useCallback(() => {
        const raw = saves.readPhantomCooldown();
        if (isUnreadableSpawn(raw)) {
            logger.warn(
                `[phantom] heure de la dernière apparition illisible (« ${raw} ») : traitée comme jamais apparu`,
            );
        }
        const lastSpawn = readLastSpawn(raw);
        const delay = nextSpawnDelay({ now: clock.now(), lastSpawn, random });
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
        }
        // D-60 : spawnPhantomRef est rempli avant le premier minuteur (son effet est déclaré avant celui du démarrage).
        timeoutRef.current = setTimeout(() => spawnPhantomRef.current(), delay);
    }, [clock, random]);

    // Annule les minuteurs en cours (démontage) ; D-60 : clearTimeout ignore une valeur vide (Phantom jamais apparu).
    const cancelTimers = useCallback(() => {
        clearTimeout(timeoutRef.current);
        clearTimeout(flightTimeoutRef.current);
    }, []);

    return { flightTimeoutRef, spawnPhantomRef, scheduleNextSpawn, cancelTimers };
};

// D-48 : état du Phantom : apparition, vol d'un bord à l'autre, clic (récompense), puis prochaine apparition.
const usePhantom = ({ battlingSkillId, onAwardLevel, onPhantomCaught, clock, random }) => {
    const [isActive, setIsActive] = useState(false);
    const [fromLeft, setFromLeft] = useState(true);
    const [clicked, setClicked] = useState(false);
    const { flightTimeoutRef, spawnPhantomRef, scheduleNextSpawn, cancelTimers } = useSpawnScheduler({ clock, random });

    const spawnPhantom = useCallback(() => {
        setFromLeft(startsFromLeft(random));
        setClicked(false);
        setIsActive(true);
        saves.writePhantomCooldown(clock.now().toString()); // Record spawn time
        // Set timeout for when phantom reaches the other side
        if (flightTimeoutRef.current) {
            clearTimeout(flightTimeoutRef.current);
        }
        flightTimeoutRef.current = setTimeout(() => {
            setIsActive(false);
            scheduleNextSpawn();
        }, FLIGHT_DURATION_MS);
    }, [scheduleNextSpawn, clock, random, flightTimeoutRef]);

    // Keep ref updated (avant l'effet du démarrage : voir useSpawnScheduler)
    useEffect(() => {
        spawnPhantomRef.current = spawnPhantom;
    }, [spawnPhantom, spawnPhantomRef]);

    const handleClick = useCallback(() => {
        if (clicked) return; // Prevent multiple clicks
        setClicked(true);
        playSuccessfulHit();
        if (onPhantomCaught) onPhantomCaught(); // Track phantom caught
        if (battlingSkillId) onAwardLevel(battlingSkillId); // Award level if skill is active
        // Remove phantom after brief delay for visual feedback
        setTimeout(() => {
            setIsActive(false);
            clearTimeout(flightTimeoutRef.current); // D-60 : toujours rempli quand le Phantom est cliquable
            scheduleNextSpawn();
        }, 200);
    }, [clicked, battlingSkillId, onAwardLevel, onPhantomCaught, scheduleNextSpawn, flightTimeoutRef]);

    // Initialize on mount
    useEffect(() => {
        scheduleNextSpawn();
        return cancelTimers;
    }, [scheduleNextSpawn, cancelTimers]);

    return { isActive, fromLeft, clicked, handleClick };
};

// clock : horloge injectable (D-13), par défaut l'horloge réelle.
// random : hasard injectable (D-12), par défaut Math.random (référence stable pour les hooks).
const PhantomEvent = ({
    battlingSkillId,
    onAwardLevel,
    onPhantomCaught,
    clock = systemClock,
    random = Math.random,
}) => {
    const t = useT();
    const { isActive, fromLeft, clicked, handleClick } = usePhantom({
        battlingSkillId,
        onAwardLevel,
        onPhantomCaught,
        clock,
        random,
    });

    if (!isActive) return null;

    const phantomSrc = HOSTILE_MOBS['Phantom'];

    return (
        <div
            className="fixed top-4 z-[9999] cursor-pointer select-none"
            style={{
                left: fromLeft ? PHANTOM_OFFSCREEN_LEFT : 'calc(100vw)',
                animation: `${fromLeft ? 'phantomFlyLeft' : 'phantomFlyRight'} ${FLIGHT_DURATION_MS}ms linear forwards`,
                opacity: clicked ? 0 : 1,
                transition: 'opacity 0.2s ease-out',
            }}
            onClick={handleClick}
        >
            <div style={{ transform: fromLeft ? 'scaleX(-1)' : 'scaleX(1)' }}>
                <img
                    key={`phantom-${fromLeft}`}
                    src={phantomSrc}
                    alt={t('phantom.alt')}
                    className="w-24 h-24 object-contain drop-shadow-[0_0_10px_rgba(100,200,255,0.8)]"
                    draggable={false}
                />
            </div>
            {clicked && (
                <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-yellow-400 text-2xl font-bold animate-bounce drop-shadow-[0_0_5px_rgba(255,215,0,0.8)]">
                        {t('phantom.reward')}
                    </span>
                </div>
            )}
        </div>
    );
};

export default PhantomEvent;

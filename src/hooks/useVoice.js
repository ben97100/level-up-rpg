/**
 * Hook du micro (D-09, D-05 étape 9), extrait de App.jsx : reconnaissance vocale pour la lecture.
 * Le micro est injecté (getRecognition, par défaut window.webkitSpeechRecognition) : testable sans navigateur.
 * Les règles (texte entendu, verdict) sont dans src/domain/voice.js.
 * Comportement identique à l'ancien code, y compris le défaut connu : battlingSkillId est celui du moment
 * où le micro est créé, donc lancé au début du combat il ne redémarre pas seul (voir D-09).
 */
import { useState, useRef, useEffect } from 'react';
import { normalizeTranscript, judgeSpokenAnswer } from '../domain/voice';
import { logger } from '../utils/logger';

export const MIC_OFF_TEXT = 'Mic Off';
const LISTENING_TEXT = 'Listening...';
const RESTART_DELAY = 100; // ms, évite des redémarrages trop rapides

const browserRecognition = () => window.webkitSpeechRecognition;

// Le micro s'arrête seul : redémarre en lecture, sinon « Mic Off ».
const handleEnd = (ctx, targetId, restart) => {
    logger.log('[Speech Recognition] Ended');
    ctx.setIsListening(false);
    if (ctx.battlingSkillId === 'reading' || targetId === 'reading') {
        setTimeout(() => {
            if (ctx.battlingSkillId === 'reading') {
                logger.log('[Speech Recognition] Auto-restarting');
                ctx.recognitionRef.current = null; // permet de recréer le micro
                restart(targetId);
            }
        }, RESTART_DELAY);
    } else {
        ctx.setSpokenText(MIC_OFF_TEXT);
    }
};

const handleError = (ctx, event) => {
    logger.error('[Speech Recognition] Error:', event.error);
    if (event.error === 'no-speech') {
        logger.log('[Speech Recognition] No speech detected, continuing...');
    } else if (event.error === 'not-allowed') {
        logger.error('[Speech Recognition] Microphone permission denied');
        ctx.setSpokenText('Mic permission denied');
        ctx.setIsListening(false);
    } else {
        logger.error('[Speech Recognition] Error type:', event.error);
    }
};

// Mot entendu : affiché, puis jugé avec la question en cours (lue dans la ref, toujours à jour).
const handleResult = (ctx, targetId, event) => {
    const text = normalizeTranscript(event.results[event.results.length - 1][0].transcript);
    logger.log('[Speech Recognition] Recognized text:', text);
    ctx.setSpokenText(text);
    const verdict = judgeSpokenAnswer(text, ctx.challengeDataRef.current);
    if (verdict === 'correct') {
        logger.log('[Speech Recognition] Correct answer!');
        ctx.onAnswer(targetId || ctx.battlingSkillId);
    } else if (verdict === 'wrong') {
        logger.log('[Speech Recognition] Wrong answer');
        ctx.onAnswer(targetId || ctx.battlingSkillId, 'WRONG');
    }
};

const createRecognition = (ctx, Recognition, targetId, restart) => {
    logger.log('[Speech Recognition] Initializing for skill:', targetId);
    const recognition = new Recognition();
    ctx.recognitionRef.current = recognition;
    recognition.lang = 'en-US';
    recognition.continuous = true;
    recognition.onstart = () => {
        logger.log('[Speech Recognition] Started listening');
        ctx.setIsListening(true);
        ctx.setSpokenText(LISTENING_TEXT);
    };
    recognition.onend = () => handleEnd(ctx, targetId, restart);
    recognition.onerror = (event) => handleError(ctx, event);
    recognition.onresult = (event) => handleResult(ctx, targetId, event);
    try {
        recognition.start();
        logger.log('[Speech Recognition] Start command issued');
    } catch (error) {
        logger.error('[Speech Recognition] Failed to start:', error);
    }
};

/**
 * @param {{ battlingSkillId: string|null, challengeData: object|null,
 *   onAnswer: (skillId, isWrong?) => void, getRecognition?: () => Function|undefined }} options
 */
export const useVoice = ({ battlingSkillId, challengeData, onAnswer, getRecognition = browserRecognition }) => {
    const [isListening, setIsListening] = useState(false);
    const [spokenText, setSpokenText] = useState('');
    const recognitionRef = useRef(null);
    const challengeDataRef = useRef(null);

    useEffect(() => {
        challengeDataRef.current = challengeData;
    }, [challengeData]);

    const ctx = { battlingSkillId, onAnswer, recognitionRef, challengeDataRef, setIsListening, setSpokenText };

    const stopListening = () => {
        if (recognitionRef.current) {
            try {
                recognitionRef.current.stop();
                logger.log('[Speech Recognition] Stopped');
            } catch (error) {
                logger.warn('[Speech Recognition] Error stopping:', error);
            }
            recognitionRef.current = null;
        }
        setIsListening(false);
        setSpokenText(MIC_OFF_TEXT);
    };

    const startListening = (targetId) => {
        const Recognition = getRecognition();
        if (!Recognition) {
            logger.warn('[Speech Recognition] Web Speech API not available');
            return;
        }
        if (recognitionRef.current) {
            logger.log('[Speech Recognition] Already initialized, skipping');
            return;
        }
        createRecognition(ctx, Recognition, targetId, startListening);
    };

    // Bouton micro : arrête si on écoute, sinon démarre.
    const toggleMic = (targetId) => {
        logger.log('[Mic Toggle] isListening:', isListening);
        if (!getRecognition()) {
            logger.warn('[Mic Toggle] Web Speech API not available');
            setSpokenText('Mic not available');
            return;
        }
        if (recognitionRef.current && isListening) stopListening();
        else startListening(targetId);
    };

    return {
        isListening,
        spokenText,
        isAvailable: () => Boolean(getRecognition()),
        startListening,
        stopListening,
        toggleMic,
        clearSpokenText: () => setSpokenText(''),
    };
};

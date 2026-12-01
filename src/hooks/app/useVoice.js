/**
 * Hook du micro (D-09, D-05 étape 9), extrait de App.jsx : reconnaissance vocale pour la lecture.
 * Le micro est injecté (getRecognition, par défaut window.webkitSpeechRecognition) : testable sans navigateur.
 * Les règles (texte entendu, verdict) sont dans src/domain/voice.js.
 * D-09 : la compétence en combat est lue dans une ref toujours à jour (comme la question en cours). Avant, le micro
 * gardait celle du moment où il était créé (encore vide au début du combat) et ne redémarrait pas seul.
 */
import { useState, useRef, useEffect } from 'react';
import { normalizeTranscript, judgeSpokenAnswer } from '../../domain/voice';
import { logger } from '../../services/logger';
import { LOCALES } from '../../i18n';
import { useLanguage } from '../../i18n/useT';

// Textes posés dans spokenText par le micro ; QuestionBox les affiche traduits (D-23).
export const MIC_OFF_TEXT = 'Mic Off';
export const LISTENING_TEXT = 'Listening...';
export const MIC_DENIED_TEXT = 'Mic permission denied';
export const MIC_UNAVAILABLE_TEXT = 'Mic not available';
const DEFAULT_SPEECH_LANG = 'en-US';
const RESTART_DELAY = 100; // ms, évite des redémarrages trop rapides

const browserRecognition = () => window.webkitSpeechRecognition;

// Le micro s'arrête seul : redémarre en lecture, sinon « Mic Off ».
const handleEnd = (ctx, targetId, restart) => {
    logger.log('[Speech Recognition] Ended');
    ctx.setIsListening(false);
    if (ctx.battlingSkillIdRef.current === 'reading' || targetId === 'reading') {
        setTimeout(() => {
            if (ctx.battlingSkillIdRef.current === 'reading') {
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
        ctx.setSpokenText(MIC_DENIED_TEXT);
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
    const verdict = judgeSpokenAnswer(text, ctx.challengeDataRef.current, ctx.homophones);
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
    recognition.lang = ctx.speechLang; // D-23 : langue du joueur (fr-FR…), en-US par défaut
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
// Arrête le micro s'il écoute, puis « Mic Off » (sorti de useVoice pour le garder sous 60 lignes, D-23).
const stopRecognition = (ctx) => {
    if (ctx.recognitionRef.current) {
        try {
            ctx.recognitionRef.current.stop();
            logger.log('[Speech Recognition] Stopped');
        } catch (error) {
            logger.warn('[Speech Recognition] Error stopping:', error);
        }
        ctx.recognitionRef.current = null;
    }
    ctx.setIsListening(false);
    ctx.setSpokenText(MIC_OFF_TEXT);
};

/** D-23 : langue du micro et homophones de la langue du joueur (anglais si la langue n'a pas de mots). */
const useSpeechLanguage = () => {
    const { language } = useLanguage();
    const words = LOCALES[language]?.words;
    return { speechLang: words?.speech ?? DEFAULT_SPEECH_LANG, homophones: words?.homophones };
};

export const useVoice = ({ battlingSkillId, challengeData, onAnswer, getRecognition = browserRecognition }) => {
    const [isListening, setIsListening] = useState(false);
    const [spokenText, setSpokenText] = useState('');
    const recognitionRef = useRef(null);
    const challengeDataRef = useRef(null);
    const battlingSkillIdRef = useRef(battlingSkillId);
    // D-85 : le micro, créé au début du combat, appelle toujours la dernière version de onAnswer
    // (avant : celle du moment de sa création, qui voyait un combat pas encore commencé et des compétences périmées).
    const onAnswerRef = useRef(onAnswer);
    useEffect(() => {
        onAnswerRef.current = onAnswer;
    }, [onAnswer]);

    useEffect(() => {
        challengeDataRef.current = challengeData;
    }, [challengeData]);
    useEffect(() => {
        battlingSkillIdRef.current = battlingSkillId;
    }, [battlingSkillId]);

    const speech = useSpeechLanguage();
    const ctx = {
        battlingSkillId,
        battlingSkillIdRef,
        onAnswer: (...args) => onAnswerRef.current(...args),
        recognitionRef,
        challengeDataRef,
        setIsListening,
        setSpokenText,
        ...speech,
    };

    const stopListening = () => stopRecognition(ctx);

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
            setSpokenText(MIC_UNAVAILABLE_TEXT);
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

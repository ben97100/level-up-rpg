/**
 * Effets visuels de SkillCard (D-06), sans `setState` dans un effet :
 * la valeur précédente est comparée pendant l'affichage (méthode recommandée par React),
 * et seules les minuteries passent par un effet (lancées puis nettoyées).
 * Comportement identique à l'ancien code (SkillCard.effects.test.jsx).
 */
import { useState, useEffect } from 'react';
import { isWrongWord } from '../../domain/voice';

const HIT_DURATION = 400; // ms de recul du mob
const READING_WRONG_DURATION = 500; // ms de tremblement de la case du mot
const STATUS_TEXTS = ['Listening...', 'Mic Off']; // textes du micro, pas des mots dits

/**
 * Drapeau vrai pendant `duration` ms après raise(). Un 2e raise pendant ce temps ne le prolonge pas
 * (comme l'ancien code : il redevient faux `duration` ms après le 1er).
 */
export const useTemporaryFlag = (duration) => {
    const [on, setOn] = useState(false);
    useEffect(() => {
        if (!on) return undefined;
        const timer = setTimeout(() => setOn(false), duration);
        return () => clearTimeout(timer);
    }, [on, duration]);
    return [on, () => setOn(true)];
};

/** Appelle reset() pendant l'affichage quand `value` change (ex. nouvelle question : champ vidé). */
export const useResetOnChange = (value, reset) => {
    const [previous, setPrevious] = useState(value);
    if (value !== previous) {
        setPrevious(value);
        reset();
    }
};

/** Recul du mob : vrai 400 ms quand le nombre de chiffres de dégâts augmente. */
export const useHitFlash = (damageCount) => {
    const [isHit, raise] = useTemporaryFlag(HIT_DURATION);
    const [previousCount, setPreviousCount] = useState(0);
    if (damageCount !== previousCount) {
        setPreviousCount(damageCount);
        if (damageCount > previousCount) raise();
    }
    return isHit;
};

/**
 * Case du mot qui tremble 500 ms quand un nouveau mot dit est faux.
 * Le mot n'est mémorisé que si `enabled` (lecture en combat) et si ce n'est pas un texte du micro.
 */
export const useReadingWrongFlash = ({ enabled, spokenText, answer }) => {
    const [isWrong, raise] = useTemporaryFlag(READING_WRONG_DURATION);
    const [previousText, setPreviousText] = useState('');
    const isSpokenWord = enabled && Boolean(spokenText) && !STATUS_TEXTS.includes(spokenText);
    if (isSpokenWord && spokenText !== previousText) {
        setPreviousText(spokenText);
        if (isWrongWord(spokenText, answer)) raise();
    }
    return isWrong;
};

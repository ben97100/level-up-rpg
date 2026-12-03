/**
 * État de la fenêtre de rapport de bug (D-22) : capture prise à l'ouverture, description, éléments joints,
 * envoi et résultat. Capture, envoi, sauvegarde, journaux et heure sont injectés (testable sans navigateur).
 */
import { useEffect, useState } from 'react';
import { buildBugReport, buildReportContext, isDescriptionLongEnough, reportSummary } from '../../domain/bugReport';
import { bugReportConfig } from '../../config/bugReport';
import { captureScreenshot } from '../../services/screenshot';
import { sendBugReport } from '../../services/bugReportSender';
import { defaultSaves } from '../../services/saveRepository';
import { getRecentLogs } from '../../services/logger';
import { systemClock } from '../../lib/clock';
import { useLanguage, useT } from '../../i18n/useT';
import { version } from '../../../package.json';

export const ALL_INCLUDED = { screenshot: true, saves: true, logs: true };

/** D-91 : commit du build, injecté par vite.config.js (dev, build et tests) : scripts/buildInfo.js. */
const BUILD = { version, commit: import.meta.env.VITE_APP_COMMIT };

/** D-94 : ce que le navigateur dit de lui : identifiant, fenêtre, écran, densité de pixels, fuseau horaire. */
export const readBrowserInfo = (win = window) => ({
    userAgent: win.navigator.userAgent,
    innerWidth: win.innerWidth,
    innerHeight: win.innerHeight,
    screenWidth: win.screen.width,
    screenHeight: win.screen.height,
    pixelRatio: win.devicePixelRatio,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
});

/**
 * Contexte joint au rapport (domain/bugReport.js) : build, langue, profil et thème en cours, `where`, navigateur.
 * Valeurs par défaut ici plutôt que dans useBugReport (complexité du hook, règle ESLint du D-03).
 */
const reportContext = ({ saves, language, where = null, build = BUILD, browser = readBrowserInfo }) => {
    const profile = saves.readCurrentProfile();
    const theme = saves.readSkillsSave(profile)?.theme ?? null;
    return buildReportContext({ ...build, language, profile, theme, where, browser: browser() });
};

/**
 * Capture du jeu prise quand la fenêtre s'ouvre (la fenêtre elle-même est exclue de l'image).
 * D-55 : `capturing` est vrai tant que la capture n'est pas finie (plusieurs secondes dans un vrai navigateur), pour
 * ne pas envoyer un rapport sans capture. Une capture qui échoue (null ou erreur) termine aussi l'attente.
 */
const useScreenshotOnOpen = (isOpen, capture) => {
    const [screenshot, setScreenshot] = useState(null);
    const [pending, setPending] = useState(true);
    useEffect(() => {
        if (!isOpen) return undefined;
        let active = true;
        const done = (image) => {
            if (!active) return;
            setScreenshot(image);
            setPending(false);
        };
        capture().then(done, () => done(null));
        return () => {
            active = false;
            setPending(true); // prête pour la prochaine ouverture
        };
    }, [isOpen, capture]);
    return [screenshot, setScreenshot, isOpen && pending];
};

/**
 * @param {object} options `where` (D-94) : où en est le joueur à l'ouverture (carte, combat, tiroir d'où il vient…),
 *   fourni par App ; le reste est injectable pour les tests.
 */
export const useBugReport = ({
    isOpen,
    where,
    capture = captureScreenshot,
    send = sendBugReport,
    saves = defaultSaves,
    logs = getRecentLogs,
    clock = systemClock,
    config = bugReportConfig(),
    build,
    browser,
} = {}) => {
    const t = useT();
    const { language } = useLanguage();
    const [screenshot, setScreenshot, capturing] = useScreenshotOnOpen(isOpen, capture);
    const [description, setDescription] = useState('');
    const [include, setInclude] = useState(ALL_INCLUDED);
    const [result, setResult] = useState(null); // null | { status: 'sending' | 'sent' | 'downloaded' | 'fallback' | 'error', fileName? }

    const report = buildBugReport({
        description,
        include,
        screenshot,
        saves: saves.exportAll(),
        logs: logs(),
        context: reportContext({ saves, language, where, build, browser }),
        now: clock.now(),
    });

    const submit = async () => {
        setResult({ status: 'sending' });
        const mail = {
            subject: t('bugReport.mailSubject'),
            body: (fileName) => t('bugReport.mailBody', { description, file: fileName }),
        };
        try {
            setResult(await send(report, { config, mail }));
        } catch {
            setResult({ status: 'error' });
        }
    };

    const reset = () => {
        setDescription('');
        setInclude(ALL_INCLUDED);
        setResult(null);
        setScreenshot(null);
    };

    const toggle = (part) => setInclude((current) => ({ ...current, [part]: !current[part] }));
    return {
        screenshot,
        capturing,
        description,
        setDescription,
        include,
        toggle,
        summary: reportSummary(report),
        canSubmit: isDescriptionLongEnough(description), // D-93
        result,
        submit,
        reset,
    };
};

/**
 * Fenêtre de rapport de bug (D-22, ADR 0012) : description, éléments joints (capture, fichiers de jeu, journal),
 * envoi automatique ou fichier de secours avec e-mail prérempli. État et envoi : src/hooks/app/useBugReport.js.
 * `data-bug-report` exclut la fenêtre de la capture d'écran (on capture le jeu, pas la fenêtre).
 */
import { useBugReport } from '../../hooks/app/useBugReport';
import { MIN_DESCRIPTION_LENGTH } from '../../domain/bugReport';
import { useT } from '../../i18n/useT';

const FINISHED = ['sent', 'downloaded', 'fallback', 'error'];
const BUTTON = 'flex-1 py-3 px-6 rounded-lg font-bold uppercase tracking-wider transition-all border-2';

// Case à cocher d'un élément joint au rapport.
const IncludeOption = ({ checked, onChange, label }) => (
    <label className="flex items-center gap-2 text-stone-300 text-sm cursor-pointer">
        <input type="checkbox" checked={checked} onChange={onChange} className="w-4 h-4 accent-yellow-400" />
        {label}
    </label>
);

const IncludeOptions = ({ report }) => {
    const t = useT();
    const { include, toggle, summary } = report;
    return (
        <fieldset className="w-full text-left mb-4">
            <legend className="text-stone-400 text-sm mb-2">{t('bugReport.attach')}</legend>
            <IncludeOption
                checked={include.screenshot}
                onChange={() => toggle('screenshot')}
                label={t('bugReport.includeScreenshot')}
            />
            {include.screenshot && report.screenshot && (
                <img
                    src={report.screenshot}
                    alt={t('bugReport.screenshotAlt')}
                    className="my-2 max-h-24 rounded border border-stone-600"
                />
            )}
            <IncludeOption
                checked={include.saves}
                onChange={() => toggle('saves')}
                label={t('bugReport.includeSaves', { count: summary.saveKeys })}
            />
            <IncludeOption
                checked={include.logs}
                onChange={() => toggle('logs')}
                label={t('bugReport.includeLogs', { count: summary.logCount })}
            />
        </fieldset>
    );
};

// Texte du bouton d'envoi : envoi en cours, capture en cours (D-55), ou prêt.
const sendLabelKey = (sending, waitingForScreenshot) => {
    if (sending) return 'bugReport.sending';
    return waitingForScreenshot ? 'bugReport.capturing' : 'bugReport.send';
};

const BugReportForm = ({ report, onCancel }) => {
    const t = useT();
    const sending = report.result?.status === 'sending';
    // D-55 : pas d'envoi tant que la capture cochée n'est pas prête (sinon le rapport partirait sans elle).
    const waitingForScreenshot = report.capturing && report.include.screenshot;
    return (
        <>
            <label className="w-full text-left text-stone-300 font-bold mb-1" htmlFor="bug-report-description">
                {t('bugReport.describe')}
            </label>
            <textarea
                id="bug-report-description"
                value={report.description}
                onChange={(event) => report.setDescription(event.target.value)}
                placeholder={t('bugReport.placeholder')}
                aria-describedby="bug-report-hint"
                rows={4}
                className="w-full mb-1 p-2 rounded bg-stone-800 border-2 border-stone-600 text-white"
            />
            {/* D-93 : une description vide ou trop courte (« ccccc ») ne permet pas de comprendre le bug. */}
            <p id="bug-report-hint" className="w-full text-left text-stone-400 text-sm mb-4">
                {report.canSubmit ? '\u00a0' : t('bugReport.tooShort', { min: MIN_DESCRIPTION_LENGTH })}
            </p>
            <IncludeOptions report={report} />
            <div className="flex gap-4 w-full">
                <button
                    type="button"
                    onClick={onCancel}
                    className={`${BUTTON} bg-stone-700 text-white border-stone-500`}
                >
                    {t('common.cancel')}
                </button>
                <button
                    type="button"
                    onClick={report.submit}
                    disabled={sending || waitingForScreenshot || !report.canSubmit}
                    className={`${BUTTON} bg-blue-600 text-white border-blue-400 disabled:opacity-60`}
                >
                    {t(sendLabelKey(sending, waitingForScreenshot))}
                </button>
            </div>
        </>
    );
};

// Résultat : envoyé, fichier téléchargé (pas d'URL), secours (envoi échoué) ou erreur.
const ResultMessage = ({ result, onClose }) => {
    const t = useT();
    return (
        <>
            <p role="status" className="text-stone-200 text-lg mb-6">
                {t(`bugReport.${result.status}`, { file: result.fileName })}
            </p>
            <button
                type="button"
                onClick={onClose}
                className={`${BUTTON} w-full bg-stone-700 text-white border-stone-500`}
            >
                {t('common.close')}
            </button>
        </>
    );
};

const BugReportModal = ({ isOpen, onClose, ...injected }) => {
    const t = useT();
    const report = useBugReport({ isOpen, ...injected });
    if (!isOpen) return null;
    const close = () => {
        report.reset();
        onClose();
    };
    const finished = FINISHED.includes(report.result?.status);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center" data-bug-report>
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={close}></div>
            <div className="relative bg-stone-900 border-4 border-stone-600 rounded-2xl p-8 max-w-md mx-4 shadow-2xl">
                <div className="flex flex-col items-center text-center">
                    <h2 className="text-3xl font-bold text-slate-300 uppercase tracking-wider mb-4">
                        {t('bugReport.title')}
                    </h2>
                    <p className="text-stone-400 text-xl mb-4">{t('bugReport.subtitle')}</p>
                    {finished ? (
                        <ResultMessage result={report.result} onClose={close} />
                    ) : (
                        <BugReportForm report={report} onCancel={close} />
                    )}
                </div>
            </div>
        </div>
    );
};

export default BugReportModal;

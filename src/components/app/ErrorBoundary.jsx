/**
 * Plantage du jeu (D-90) : sans ce composant, une erreur pendant l'affichage laissait un écran blanc, sans bouton de
 * rapport, et sans trace dans le journal. L'erreur et l'endroit où elle a eu lieu (pile des composants) sont écrits
 * dans le journal central ; un écran de secours propose d'envoyer un rapport de bug (qui joint ce journal) ou de
 * recharger le jeu.
 */
import { Component, useState } from 'react';
import BugReportModal from '../modals/BugReportModal';
import { useT } from '../../i18n/useT';
import { logger } from '../../services/logger';
import { describeError } from '../../services/errorCapture';

const COMPONENT_LINES = 5;
const BUTTON = 'py-3 px-6 rounded-lg font-bold uppercase tracking-wider border-2';
const reloadPage = () => window.location.reload();

/** Écran affiché à la place du jeu planté. `onReload` est injectable (jsdom ne sait pas recharger la page). */
export const CrashScreen = ({ onReload = reloadPage }) => {
    const t = useT();
    const [reporting, setReporting] = useState(false);
    return (
        <div className="min-h-screen flex flex-col items-center justify-center gap-6 p-8 text-center bg-stone-900 text-stone-100">
            <h1 className="text-3xl font-bold uppercase tracking-wider">{t('crash.title')}</h1>
            <p className="text-stone-300 text-xl max-w-md">{t('crash.message')}</p>
            <div className="flex gap-4">
                <button
                    type="button"
                    onClick={() => setReporting(true)}
                    className={`${BUTTON} bg-blue-600 text-white border-blue-400`}
                >
                    {t('crash.report')}
                </button>
                <button
                    type="button"
                    onClick={onReload}
                    className={`${BUTTON} bg-stone-700 text-white border-stone-500`}
                >
                    {t('crash.reload')}
                </button>
            </div>
            <BugReportModal isOpen={reporting} onClose={() => setReporting(false)} where={{ screen: 'crash' }} />
        </div>
    );
};

export default class ErrorBoundary extends Component {
    state = { crashed: false };

    static getDerivedStateFromError() {
        return { crashed: true };
    }

    componentDidCatch(error, info) {
        const components = String(info?.componentStack ?? '')
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean)
            .slice(0, COMPONENT_LINES);
        logger.error(`[erreur] plantage de l'affichage : ${[describeError(error), ...components].join('\n')}`);
    }

    render() {
        return this.state.crashed ? <CrashScreen onReload={this.props.onReload} /> : this.props.children;
    }
}

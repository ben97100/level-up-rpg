/**
 * Rapport de bug utile pour corriger (D-90 à D-95), d'après la lecture d'un vrai rapport reçu (2026-12-03) :
 * journal vide, version « 0.0.0 », description « ccccc », contexte sans l'écran du jeu, capture PNG de 2,2 Mo.
 * - D-90 : erreurs non rattrapées et plantages de l'affichage dans le journal ; étapes du jeu notées ;
 * - D-91 : commit du build ; D-93 : description d'au moins 10 caractères ;
 * - D-94 : contexte (où en est le joueur, exe ou navigateur, fenêtre et écran, fuseau) ; D-95 : capture en JPEG.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import BugReportModal from '../../../components/modals/BugReportModal';
import ErrorBoundary, { CrashScreen } from '../../../components/app/ErrorBoundary';
import I18nProvider from '../../../i18n/I18nProvider';
import { describeError, installErrorCapture } from '../../../services/errorCapture';
import { captureScreenshot, JPEG_QUALITY } from '../../../services/screenshot';
import { logger } from '../../../services/logger';
import { createSaveRepository, LANGUAGE_KEY } from '../../../services/saveRepository';
import { createMemoryStorage } from '../../../services/storage';
import { readBrowserInfo } from '../../../hooks/app/useBugReport';
import { usePanels } from '../../../hooks/app/usePanels';
import {
    buildReportContext,
    isDescriptionLongEnough,
    MIN_DESCRIPTION_LENGTH,
    platformOf,
} from '../../../domain/bugReport';
import { gitCommit, UNKNOWN_COMMIT } from '../../../../scripts/buildInfo.js';

const CHROME = 'Mozilla/5.0 (Macintosh) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36';
const ELECTRON =
    'Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 (KHTML, like Gecko) level-up-rpg/0.0.0 Chrome/138 Electron/37.2.0 Safari/537.36';
const BROWSER = {
    userAgent: CHROME,
    innerWidth: 1900,
    innerHeight: 1058,
    screenWidth: 2560,
    screenHeight: 1440,
    pixelRatio: 2,
    timeZone: 'Indian/Reunion',
};

const inEnglish = (ui) => {
    const store = createMemoryStorage({ [LANGUAGE_KEY]: 'en' });
    return render(<I18nProvider saves={createSaveRepository(store)}>{ui}</I18nProvider>);
};

beforeEach(() => {
    logger.clear();
    for (const level of ['debug', 'warn', 'error']) vi.spyOn(console, level).mockImplementation(() => {});
});
afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

describe('D-90 : erreurs non rattrapées dans le journal (installErrorCapture)', () => {
    it('exception non rattrapée : message, pile d’appels et endroit ; promesse rejetée : sa raison', () => {
        const target = new EventTarget();
        const log = { error: vi.fn() };
        installErrorCapture({ target, log });

        const error = new TypeError('skills is undefined');
        error.stack = 'TypeError: skills is undefined\n    at SkillCard (SkillCard.jsx:12:5)\n    at App (App.jsx:3:1)';
        target.dispatchEvent(
            Object.assign(new Event('error'), { error, filename: 'app.js', lineno: 12, colno: 5, message: 'x' }),
        );
        target.dispatchEvent(Object.assign(new Event('unhandledrejection'), { reason: 'réseau coupé' }));

        expect(log.error.mock.calls).toEqual([
            [
                '[erreur] TypeError: skills is undefined\nat SkillCard (SkillCard.jsx:12:5)\nat App (App.jsx:3:1) (app.js:12:5)',
            ],
            ['[erreur] promesse rejetée : réseau coupé'],
        ]);
    });

    it('erreur sans objet Error ni fichier (script d’une autre origine) : le message seul', () => {
        const target = new EventTarget();
        const log = { error: vi.fn() };
        installErrorCapture({ target, log });
        target.dispatchEvent(Object.assign(new Event('error'), { error: null, message: 'Script error.' }));
        expect(log.error).toHaveBeenCalledWith('[erreur] Script error.');
    });

    it('débranchée : plus rien n’est noté ; par défaut, la fenêtre et le journal central', () => {
        const target = new EventTarget();
        const log = { error: vi.fn() };
        installErrorCapture({ target, log })();
        target.dispatchEvent(new Event('error'));
        expect(log.error).not.toHaveBeenCalled();

        const uninstall = installErrorCapture();
        window.dispatchEvent(Object.assign(new Event('unhandledrejection'), { reason: new Error('boom') }));
        uninstall();
        expect(logger.getRecentLogs().map((entry) => entry.message)).toEqual([
            expect.stringMatching(/^\[erreur\] promesse rejetée : Error: boom/),
        ]);
    });

    it('describeError : 5 lignes de pile au plus, sans répéter l’en-tête ; erreur sans pile : l’en-tête', () => {
        const error = new Error('boom');
        error.stack = ['Error: boom', ...Array.from({ length: 8 }, (_, i) => `    at f${i} (a.js:${i}:1)`)].join('\n');
        expect(describeError(error).split('\n')).toEqual([
            'Error: boom',
            'at f0 (a.js:0:1)',
            'at f1 (a.js:1:1)',
            'at f2 (a.js:2:1)',
            'at f3 (a.js:3:1)',
            'at f4 (a.js:4:1)',
        ]);
        const bare = new RangeError('trop loin');
        bare.stack = undefined;
        expect(describeError(bare)).toBe('RangeError: trop loin');
        expect(describeError(undefined)).toBe('undefined');
    });
});

describe('D-90 : plantage de l’affichage (ErrorBoundary)', () => {
    const Broken = () => {
        throw new Error('carte cassée');
    };

    it('sans plantage : le jeu est affiché tel quel', () => {
        inEnglish(
            <ErrorBoundary>
                <p>jeu</p>
            </ErrorBoundary>,
        );
        expect(screen.getByText('jeu')).toBeTruthy();
    });

    it('plantage : écran de secours au lieu d’un écran blanc ; l’erreur et le composant sont dans le journal', () => {
        inEnglish(
            <ErrorBoundary>
                <Broken />
            </ErrorBoundary>,
        );
        expect(screen.getByText('Oops, the game crashed')).toBeTruthy();
        const [entry] = logger.getRecentLogs();
        expect(entry.level).toBe('error');
        expect(entry.message).toMatch(/^\[erreur\] plantage de l'affichage : Error: carte cassée/);
        expect(entry.message).toContain('Broken');
    });

    it('« Report the bug » ouvre la fenêtre de rapport (écran « crash ») ; « Reload the game » recharge', async () => {
        const onReload = vi.fn();
        inEnglish(
            <ErrorBoundary onReload={onReload}>
                <Broken />
            </ErrorBoundary>,
        );
        fireEvent.click(screen.getByRole('button', { name: 'Reload the game' }));
        expect(onReload).toHaveBeenCalledTimes(1);
        await act(async () => {
            fireEvent.click(screen.getByRole('button', { name: 'Report the bug' }));
        });
        expect(screen.getByText('Discovered a bug?')).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
        expect(screen.queryByText('Discovered a bug?')).toBeNull();
    });

    it('écran de secours, recharger par défaut : window.location.reload', () => {
        const reload = vi.fn();
        vi.spyOn(window, 'location', 'get').mockReturnValue({ reload });
        inEnglish(<CrashScreen />);
        fireEvent.click(screen.getByRole('button', { name: 'Reload the game' }));
        expect(reload).toHaveBeenCalledTimes(1);
    });

    it('componentDidCatch sans pile de composants : l’erreur seule', () => {
        const boundary = new ErrorBoundary({});
        boundary.componentDidCatch(new Error('x'), undefined);
        expect(logger.getRecentLogs()[0].message).toMatch(/^\[erreur\] plantage de l'affichage : Error: x/);
    });
});

describe('D-90 : étapes du jeu dans le journal (usePanels)', () => {
    it('tiroir, rapport de bug et réinitialisation notés ; D-94 : le tiroir ouvert avant le rapport est gardé', () => {
        const log = { debug: vi.fn() };
        const { result } = renderHook(() => usePanels({ onClick: vi.fn(), log }));
        expect(result.current.bugReportFrom).toBeNull();
        act(() => result.current.openDrawer('settings'));
        act(() => result.current.openBugReport());
        act(() => result.current.openReset());
        expect(result.current.bugReportFrom).toBe('settings');
        expect(result.current.isOpen.settings).toBe(false);
        expect(log.debug.mock.calls.flat()).toEqual([
            '[jeu] tiroir ouvert : settings',
            '[jeu] rapport de bug ouvert',
            '[jeu] fenêtre de réinitialisation ouverte',
        ]);
    });
});

describe('D-91 : commit du build (scripts/buildInfo.js)', () => {
    it('sortie de git describe, sans les espaces ; vide ou git absent : « inconnu »', () => {
        const run = vi.fn(() => 'abc1234-dirty\n');
        expect(gitCommit(run)).toBe('abc1234-dirty');
        expect(run).toHaveBeenCalledWith(['describe', '--always', '--dirty', '--abbrev=7', '--exclude=*']);
        expect(gitCommit(() => '')).toBe(UNKNOWN_COMMIT);
        expect(
            gitCommit(() => {
                throw new Error('git: command not found');
            }),
        ).toBe(UNKNOWN_COMMIT);
    });

    it('dans le dépôt : un vrai hash (7 caractères hexadécimaux au moins)', () => {
        expect(gitCommit()).toMatch(/^[0-9a-f]{7,}(-dirty)?$/);
    });

    it('injecté dans le code par vite.config.js (import.meta.env.VITE_APP_COMMIT)', () => {
        expect(import.meta.env.VITE_APP_COMMIT).toBe(gitCommit());
    });
});

describe('D-93 : description assez longue', () => {
    it(`au moins ${MIN_DESCRIPTION_LENGTH} caractères, sans compter les espaces autour`, () => {
        expect(isDescriptionLongEnough('ccccc')).toBe(false);
        expect(isDescriptionLongEnough('    son coupé    ')).toBe(false);
        expect(isDescriptionLongEnough('le son est coupé')).toBe(true);
        expect(isDescriptionLongEnough(undefined)).toBe(false);
    });

    it('fenêtre : envoi désactivé et indication tant que la description est trop courte', async () => {
        const send = vi.fn(async () => ({ status: 'sent' }));
        inEnglish(<BugReportModal isOpen onClose={vi.fn()} capture={async () => null} send={send} />);
        await act(async () => {});
        const button = () => screen.getByRole('button', { name: 'Send report' });
        const hint = 'Please describe the problem in a few words (at least 10 characters).';
        expect(button().disabled).toBe(true);
        expect(screen.getByText(hint)).toBeTruthy();

        fireEvent.change(screen.getByLabelText('What happened?'), { target: { value: 'ccccc' } });
        await act(async () => fireEvent.click(button()));
        expect(send).not.toHaveBeenCalled();

        fireEvent.change(screen.getByLabelText('What happened?'), { target: { value: 'The music stops' } });
        expect(button().disabled).toBe(false);
        expect(screen.queryByText(hint)).toBeNull();
        await act(async () => fireEvent.click(button()));
        expect(send).toHaveBeenCalledTimes(1);
    });
});

describe('D-94 : contexte du rapport (domaine)', () => {
    it('build, joueur, plateforme, fenêtre et écran, densité, fuseau', () => {
        const where = { screen: 'game', card: 'math', battle: 'math', difficulty: 3 };
        expect(
            buildReportContext({
                version: '0.0.0',
                commit: 'abc1234',
                language: 'fr',
                profile: 1,
                theme: 'spy',
                where,
                browser: BROWSER,
            }),
        ).toEqual({
            version: '0.0.0',
            commit: 'abc1234',
            language: 'fr',
            profile: 1,
            theme: 'spy',
            where,
            platform: 'web',
            userAgent: CHROME,
            window: '1900x1058',
            screen: '2560x1440',
            pixelRatio: 2,
            timeZone: 'Indian/Reunion',
        });
    });

    it('sans `where` : null ; exe Electron reconnu à son identifiant', () => {
        const context = buildReportContext({ version: '0', commit: 'c', browser: { ...BROWSER, userAgent: ELECTRON } });
        expect(context).toMatchObject({ where: null, platform: 'electron' });
        expect(platformOf(undefined)).toBe('web');
    });
});

describe('D-94 : contexte lu dans le navigateur et envoyé', () => {
    it('readBrowserInfo : lit la fenêtre donnée (par défaut, la vraie)', () => {
        const win = {
            navigator: { userAgent: ELECTRON },
            innerWidth: 1280,
            innerHeight: 720,
            screen: { width: 1920, height: 1080 },
            devicePixelRatio: 1.5,
        };
        expect(readBrowserInfo(win)).toEqual({
            userAgent: ELECTRON,
            innerWidth: 1280,
            innerHeight: 720,
            screenWidth: 1920,
            screenHeight: 1080,
            pixelRatio: 1.5,
            timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        });
        expect(readBrowserInfo().userAgent).toBe(navigator.userAgent);
    });

    it('fenêtre de rapport : `where`, commit et plateforme partent avec le rapport', async () => {
        const send = vi.fn(async () => ({ status: 'sent' }));
        const where = { screen: 'game', card: 'reading', battle: null, openedFrom: 'settings' };
        inEnglish(
            <BugReportModal
                isOpen
                onClose={vi.fn()}
                capture={async () => null}
                send={send}
                where={where}
                build={{ version: '0.0.0', commit: 'abc1234' }}
                browser={() => ({ ...BROWSER, userAgent: ELECTRON })}
            />,
        );
        await act(async () => {});
        fireEvent.change(screen.getByLabelText('What happened?'), { target: { value: 'The music stops' } });
        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Send report' })));
        expect(send.mock.calls[0][0].context).toMatchObject({
            commit: 'abc1234',
            where,
            platform: 'electron',
            window: '1900x1058',
        });
    });
});

describe('D-95 : capture en JPEG', () => {
    it('qualité 0,8, fond noir (pas de transparence en JPEG), une image par pixel CSS', async () => {
        const render = vi.fn(async () => 'data:image/jpeg;base64,AAA');
        expect(await captureScreenshot({ node: document.createElement('div'), render })).toBe(
            'data:image/jpeg;base64,AAA',
        );
        expect(render.mock.calls[0][1]).toMatchObject({
            pixelRatio: 1,
            quality: JPEG_QUALITY,
            backgroundColor: '#000000',
        });
        expect(JPEG_QUALITY).toBe(0.8);
    });
});

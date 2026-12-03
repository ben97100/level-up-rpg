/**
 * Fenêtre de rapport de bug (D-22) : capture à l'ouverture, formulaire, envoi et résultats, en anglais et en français.
 * Capture, envoi, sauvegarde, journaux, heure et contact sont injectés : ni navigateur réel, ni réseau.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import BugReportModal from '../../../components/modals/BugReportModal';
import I18nProvider from '../../../i18n/I18nProvider';
import { captureScreenshot } from '../../../services/screenshot';
import { createSaveRepository, LANGUAGE_KEY, PROFILE_NAMES_KEY } from '../../../services/saveRepository';
import { createMemoryStorage } from '../../../services/storage';
import { version } from '../../../../package.json';

const NOW = Date.UTC(2026, 10, 27, 21, 0, 0);
const SHOT = 'data:image/png;base64,SHOT';
const saves = () =>
    createSaveRepository(
        createMemoryStorage({
            [PROFILE_NAMES_KEY]: JSON.stringify({ 1: 'Léa', 2: 'Tom', 3: 'Player 3' }),
            currentProfile_v1: '2',
            heroSkills_v23_p2: JSON.stringify({ skills: {}, theme: 'kpop', stats: {} }),
        }),
    );
const logs = () => [{ level: 'error', message: '[audio] son introuvable', time: NOW }];

const open = async (props = {}, language = 'en') => {
    const send = props.send ?? vi.fn(async () => ({ status: 'sent' }));
    const capture = props.capture ?? vi.fn(async () => SHOT);
    const onClose = vi.fn();
    const store = createMemoryStorage({ [LANGUAGE_KEY]: language });
    render(
        <I18nProvider saves={createSaveRepository(store)}>
            <BugReportModal
                isOpen
                onClose={onClose}
                capture={capture}
                send={send}
                saves={saves()}
                logs={logs}
                clock={{ now: () => NOW }}
                config={{ url: 'http://localhost:4300/bug-reports', email: 'team@test.dev' }}
                {...props}
            />
        </I18nProvider>,
    );
    await act(async () => {}); // capture asynchrone
    return { send, capture, onClose };
};
// D-93 : l'envoi demande une description d'au moins 10 caractères ; `submit` en écrit une si le champ est vide.
const DESCRIPTION = 'The Math card froze';
const fill = (text = DESCRIPTION) =>
    fireEvent.change(screen.getByLabelText(/What happened\?|Que s’est-il passé/), { target: { value: text } });
const submit = async () => {
    if (screen.getByLabelText(/What happened\?|Que s’est-il passé/).value === '') fill();
    await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: /Send report|Envoyer le rapport/ }));
    });
};

beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    document.documentElement.lang = 'en';
});

describe('ouverture', () => {
    it('fermée : rien affiché, aucune capture', async () => {
        const capture = vi.fn(async () => SHOT);
        render(<BugReportModal isOpen={false} onClose={vi.fn()} capture={capture} />);
        expect(screen.queryByText('Discovered a bug?')).toBeNull();
        expect(capture).not.toHaveBeenCalled();
    });

    it('ouverte : capture prise et montrée ; éléments joints cochés, avec leur nombre', async () => {
        const { capture } = await open();
        expect(capture).toHaveBeenCalledTimes(1);
        expect(screen.getByAltText('Screenshot that will be attached').getAttribute('src')).toBe(SHOT);
        expect(screen.getByText('Game files (3 entries, player names hidden)')).toBeTruthy();
        expect(screen.getByText('Technical log (1 messages)')).toBeTruthy();
        expect(screen.getAllByRole('checkbox').map((box) => box.checked)).toEqual([true, true, true]);
    });

    it('capture impossible : pas d’image, le reste du formulaire est là', async () => {
        await open({ capture: vi.fn(async () => null) });
        expect(screen.queryByAltText('Screenshot that will be attached')).toBeNull();
        expect(screen.getByRole('button', { name: 'Send report' })).toBeTruthy();
    });
});

describe('envoi', () => {
    it('rapport complet envoyé : description, capture, sauvegarde anonymisée, journal, contexte ; merci affiché', async () => {
        const { send } = await open();
        fireEvent.change(screen.getByLabelText('What happened?'), { target: { value: 'Math card frozen' } });
        await submit();

        const [report, options] = send.mock.calls[0];
        expect(report).toMatchObject({
            description: 'Math card frozen',
            screenshot: SHOT,
            logs: logs(),
            context: { version, language: 'en', profile: 2, theme: 'kpop' },
            createdAt: new Date(NOW).toISOString(),
        });
        expect(JSON.parse(report.saves[PROFILE_NAMES_KEY])).toEqual({ 1: 'Player 1', 2: 'Player 2', 3: 'Player 3' });
        expect(options.config).toEqual({ url: 'http://localhost:4300/bug-reports', email: 'team@test.dev' });
        expect(options.mail.subject).toBe('Level Up RPG – bug report');
        expect(options.mail.body('r.json')).toBe('Math card frozen\n\nReport files to attach: r.json');
        expect(screen.getByRole('status').textContent).toBe('Thank you! Your report has been sent to the team.');
    });

    it('éléments décochés : non joints', async () => {
        const { send } = await open();
        for (const box of screen.getAllByRole('checkbox')) fireEvent.click(box);
        await submit();
        expect(send.mock.calls[0][0]).toMatchObject({ screenshot: null, saves: null, logs: null });
    });

    it('pendant l’envoi : bouton désactivé, « Sending… »', async () => {
        let finish;
        const send = vi.fn(() => new Promise((resolve) => (finish = resolve)));
        await open({ send });
        await submit();
        const button = screen.getByRole('button', { name: 'Sending…' });
        expect(button.disabled).toBe(true);
        await act(async () => finish({ status: 'sent' }));
        expect(screen.getByRole('status')).toBeTruthy();
    });

    it.each([
        ['downloaded', 'The report was saved: r.json. Attach these files to the email that just opened.'],
        [
            'fallback',
            'Sending failed, so the report was saved (r.json). Attach these files to the email that just opened.',
        ],
    ])('résultat %s : message avec le nom du fichier', async (status, message) => {
        await open({ send: vi.fn(async () => ({ status, fileName: 'r.json', mailto: 'mailto:x' })) });
        await submit();
        expect(screen.getByRole('status').textContent).toBe(message);
    });

    it('erreur inattendue pendant l’envoi : message d’erreur', async () => {
        await open({
            send: vi.fn(async () => {
                throw new Error('boom');
            }),
        });
        await submit();
        expect(screen.getByRole('status').textContent).toBe('Something went wrong. Please try again.');
    });
});

/*
 * D-55 : la capture est prise à l'ouverture, de façon asynchrone (plusieurs secondes dans un vrai navigateur).
 * Défaut corrigé : avant, « Send report » restait actif pendant ce temps, et un envoi partait sans capture, sans
 * avertissement (figé par deux `it.fails`, devenus `it` avec le correctif).
 */
// Capture qui ne finit que quand le test le décide.
const pendingCapture = () => {
    let finish;
    const capture = vi.fn(() => new Promise((resolve) => (finish = resolve)));
    return { capture, finish: (image) => act(async () => finish(image)) };
};

describe('capture en cours (D-55)', () => {
    it('tant que la capture est en cours, « Send report » est désactivé', async () => {
        await open({ capture: pendingCapture().capture });
        expect(screen.getByRole('button', { name: /Send report|Taking screenshot/ }).disabled).toBe(true);
    });

    it('cliquer sur « Send report » pendant la capture n’envoie pas un rapport sans capture', async () => {
        const { send } = await open({ capture: pendingCapture().capture });
        await act(async () => {
            fireEvent.click(screen.getByRole('button', { name: 'Taking screenshot…' }));
        });
        expect(send).not.toHaveBeenCalled();
    });

    it('capture finie : le bouton redevient « Send report » et le rapport part avec la capture', async () => {
        const shot = pendingCapture();
        const { send } = await open({ capture: shot.capture });
        expect(screen.getByRole('button', { name: 'Taking screenshot…' })).toBeTruthy();
        await shot.finish(SHOT);
        fill();
        expect(screen.getByRole('button', { name: 'Send report' }).disabled).toBe(false);
        await submit();
        expect(send.mock.calls[0][0].screenshot).toBe(SHOT);
    });

    it('case « capture » décochée : envoi possible tout de suite, sans capture', async () => {
        const { send } = await open({ capture: pendingCapture().capture });
        fireEvent.click(screen.getAllByRole('checkbox')[0]);
        fill();
        expect(screen.getByRole('button', { name: 'Send report' }).disabled).toBe(false);
        await submit();
        expect(send.mock.calls[0][0].screenshot).toBeNull();
    });

    it('capture en échec (erreur) : l’attente s’arrête, envoi possible sans capture', async () => {
        const { send } = await open({
            capture: vi.fn(async () => {
                throw new Error('canvas');
            }),
        });
        expect(screen.queryByAltText('Screenshot that will be attached')).toBeNull();
        await submit();
        expect(send.mock.calls[0][0].screenshot).toBeNull();
    });

    it('rouverte : la nouvelle capture est de nouveau attendue', async () => {
        const first = pendingCapture();
        const props = { onClose: vi.fn(), capture: first.capture, send: vi.fn(), saves: saves(), logs };
        const { rerender } = render(<BugReportModal isOpen {...props} />);
        await first.finish(SHOT);
        fill();
        expect(screen.getByRole('button', { name: 'Send report' }).disabled).toBe(false);

        const second = pendingCapture();
        rerender(<BugReportModal isOpen={false} {...props} capture={second.capture} />);
        rerender(<BugReportModal isOpen {...props} capture={second.capture} />);
        await act(async () => {});
        expect(screen.getByRole('button', { name: 'Taking screenshot…' }).disabled).toBe(true);
    });

    it('en français : « Capture en cours… »', async () => {
        await open({ capture: pendingCapture().capture }, 'fr');
        expect(screen.getByRole('button', { name: 'Capture en cours…' }).disabled).toBe(true);
    });
});

describe('fermeture', () => {
    it('« Close » après l’envoi : onClose ; rouverte, la fenêtre repart d’un formulaire vide', async () => {
        const onClose = vi.fn();
        const props = {
            onClose,
            capture: vi.fn(async () => SHOT),
            send: vi.fn(async () => ({ status: 'sent' })),
            saves: saves(),
            logs,
        };
        const { rerender } = render(<BugReportModal isOpen {...props} />);
        await act(async () => {});
        fill('The card froze after a battle');
        await submit();
        fireEvent.click(screen.getByRole('button', { name: 'Close' }));
        expect(onClose).toHaveBeenCalledTimes(1);

        rerender(<BugReportModal isOpen={false} {...props} />);
        rerender(<BugReportModal isOpen {...props} />);
        await act(async () => {});
        expect(screen.getByLabelText('What happened?').value).toBe('');
        expect(screen.queryByRole('status')).toBeNull();
    });

    it('« Cancel » et fond assombri : onClose', async () => {
        const { onClose } = await open();
        fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
        fireEvent.click(document.querySelector('.absolute.inset-0.bg-black\\/70'));
        expect(onClose).toHaveBeenCalledTimes(2);
    });
});

describe('en français', () => {
    it('textes et e-mail traduits ; langue du contexte « fr »', async () => {
        const { send } = await open({}, 'fr');
        expect(screen.getByText('Que s’est-il passé ?')).toBeTruthy();
        expect(screen.getByText('Fichiers de jeu (3 éléments, prénoms masqués)')).toBeTruthy();
        await submit();
        const [report, options] = send.mock.calls[0];
        expect(report.context.language).toBe('fr');
        expect(options.mail.subject).toBe('Level Up RPG – rapport de bug');
        expect(screen.getByRole('status').textContent).toBe('Merci ! Le rapport a été envoyé à l’équipe.');
    });
});

describe('capture d’écran (captureScreenshot)', () => {
    it('image de la page, sans les éléments marqués data-bug-report', async () => {
        const render = vi.fn(async () => SHOT);
        const node = document.createElement('div');
        expect(await captureScreenshot({ node, render })).toBe(SHOT);
        const { filter } = render.mock.calls[0][1];
        const modal = document.createElement('div');
        modal.setAttribute('data-bug-report', '');
        expect(filter(modal)).toBe(false);
        expect(filter(document.createElement('p'))).toBe(true);
        expect(filter(document.createTextNode('x'))).toBe(true);
    });

    it('échec : pas de capture (null), avertissement', async () => {
        const render = vi.fn(async () => {
            throw new Error('canvas');
        });
        expect(await captureScreenshot({ render })).toBeNull();
        expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('[bugReport]'), expect.any(Error));
    });
});

// @vitest-environment node
/**
 * Règles de sécurité de la fenêtre Electron (D-26, ADR 0017), electron/security.js : testées avec de fausses fenêtre,
 * session et ouverture système, sans lancer Electron. La fenêtre réelle se vérifie à la main (docs/SECURITE.md §4).
 */
import { describe, it, expect, vi } from 'vitest';
import {
    ALLOWED_PERMISSIONS,
    hardenWindow,
    isAppPage,
    isExternalAllowed,
    navigationGuard,
    permissionHandler,
    windowOpenHandler,
} from '../../../../electron/security.js';

const APP_URL = 'file:///C:/Jeux/Level%20Up%20RPG/resources/app.asar/dist/index.html';
const MAILTO = 'mailto:equipe@example.org?subject=Bug';

describe('liens et pages', () => {
    it('seul mailto: peut être confié au système ; http, file, javascript ou adresse illisible : non', () => {
        expect(isExternalAllowed(MAILTO)).toBe(true);
        for (const url of [
            'https://site.example',
            'http://localhost:4300',
            'file:///etc/passwd',
            'javascript:alert(1)',
        ]) {
            expect(isExternalAllowed(url)).toBe(false);
        }
        expect(isExternalAllowed('pas une url')).toBe(false);
    });

    it('page du jeu : même adresse, au fragment près', () => {
        expect(isAppPage(APP_URL, APP_URL)).toBe(true);
        expect(isAppPage(`${APP_URL}#menu`, APP_URL)).toBe(true);
        expect(isAppPage('file:///C:/autre/index.html', APP_URL)).toBe(false);
        expect(isAppPage('https://site.example/', APP_URL)).toBe(false);
    });
});

describe('nouvelles fenêtres (window.open)', () => {
    it('toujours refusées ; mailto: ouvert par le système, le reste ignoré', () => {
        const openExternal = vi.fn();
        const handler = windowOpenHandler(openExternal);
        expect(handler({ url: MAILTO })).toEqual({ action: 'deny' });
        expect(handler({ url: 'https://site.example' })).toEqual({ action: 'deny' });
        expect(openExternal.mock.calls).toEqual([[MAILTO]]);
    });
});

describe('navigation (will-navigate)', () => {
    const navigate = (url) => {
        const event = { preventDefault: vi.fn() };
        const openExternal = vi.fn();
        navigationGuard(APP_URL, openExternal)(event, url);
        return { prevented: event.preventDefault.mock.calls.length === 1, opened: openExternal.mock.calls };
    };

    it('la page du jeu (rechargement, fragment) : laissée faire', () => {
        expect(navigate(`${APP_URL}#x`)).toEqual({ prevented: false, opened: [] });
    });

    it('un autre site ou un autre fichier : bloqué, rien d’ouvert', () => {
        expect(navigate('https://site.example/')).toEqual({ prevented: true, opened: [] });
        expect(navigate('file:///C:/Windows/system32/')).toEqual({ prevented: true, opened: [] });
    });

    it('un lien mailto: : bloqué dans la fenêtre, ouvert par la messagerie du système', () => {
        expect(navigate(MAILTO)).toEqual({ prevented: true, opened: [[MAILTO]] });
    });
});

describe('permissions', () => {
    it('micro et plein écran accordés ; tout le reste refusé', () => {
        expect(ALLOWED_PERMISSIONS).toEqual(['media', 'fullscreen']);
        const answer = (permission) => {
            const callback = vi.fn();
            permissionHandler({}, permission, callback);
            return callback.mock.calls[0][0];
        };
        expect(answer('media')).toBe(true);
        expect(answer('fullscreen')).toBe(true);
        for (const permission of [
            'geolocation',
            'notifications',
            'clipboard-read',
            'display-capture',
            'openExternal',
        ]) {
            expect(answer(permission)).toBe(false);
        }
    });
});

describe('hardenWindow', () => {
    it('branche les trois règles sur la fenêtre et sa session', () => {
        const listeners = {};
        const webContents = {
            setWindowOpenHandler: vi.fn(),
            on: vi.fn((name, listener) => {
                listeners[name] = listener;
            }),
            session: { setPermissionRequestHandler: vi.fn() },
        };
        const openExternal = vi.fn();
        hardenWindow({ webContents }, { appUrl: APP_URL, openExternal });

        expect(webContents.setWindowOpenHandler.mock.calls[0][0]({ url: MAILTO })).toEqual({ action: 'deny' });
        const event = { preventDefault: vi.fn() };
        listeners['will-navigate'](event, 'https://site.example/');
        expect(event.preventDefault).toHaveBeenCalled();
        expect(webContents.session.setPermissionRequestHandler).toHaveBeenCalledWith(permissionHandler);
        expect(openExternal.mock.calls).toEqual([[MAILTO]]);
    });
});

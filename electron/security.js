/**
 * Règles de sécurité de la fenêtre Electron (D-26, ADR 0017), en fonctions sans Electron : testables avec des faux
 * (src/tests/unit/security/electronSecurity.test.js). main.js les branche sur la fenêtre et la session.
 * - aucune nouvelle fenêtre : les liens mailto: (e-mail de secours du rapport de bug) vont à la messagerie du système ;
 * - aucune navigation hors de la page du jeu ;
 * - permissions : micro (useVoice) et plein écran (useFullscreen) seulement.
 * Voir docs/SECURITE.md.
 */
export const EXTERNAL_PROTOCOLS = ['mailto:'];
export const ALLOWED_PERMISSIONS = ['media', 'fullscreen'];

/** Lien que le système peut ouvrir (messagerie) ; tout le reste, ou une adresse illisible : non. */
export const isExternalAllowed = (url) => {
    try {
        return EXTERNAL_PROTOCOLS.includes(new URL(url).protocol);
    } catch {
        return false;
    }
};

/** Même page que le jeu, au fragment (#…) près. */
export const isAppPage = (url, appUrl) => String(url).split('#')[0] === String(appUrl).split('#')[0];

/** window.open / target=_blank : jamais de nouvelle fenêtre ; mailto: confié au système. */
export const windowOpenHandler =
    (openExternal) =>
    ({ url }) => {
        if (isExternalAllowed(url)) openExternal(url);
        return { action: 'deny' };
    };

/** will-navigate : la page du jeu reste chargée ; mailto: confié au système, le reste ignoré. */
export const navigationGuard = (appUrl, openExternal) => (event, url) => {
    if (isAppPage(url, appUrl)) return;
    event.preventDefault();
    if (isExternalAllowed(url)) openExternal(url);
};

/** Demandes de permission de la page : accordées pour le micro et le plein écran seulement. */
export const permissionHandler = (_webContents, permission, callback) => callback(ALLOWED_PERMISSIONS.includes(permission));

/**
 * Branche les règles sur une fenêtre et sa session.
 * @param {{ webContents: object }} window fenêtre Electron (BrowserWindow)
 * @param {{ appUrl: string, openExternal: (url: string) => void }} options adresse file:// de la page du jeu ;
 *   ouverture par le système (shell.openExternal).
 */
export const hardenWindow = (window, { appUrl, openExternal }) => {
    const { webContents } = window;
    webContents.setWindowOpenHandler(windowOpenHandler(openExternal));
    webContents.on('will-navigate', navigationGuard(appUrl, openExternal));
    webContents.session.setPermissionRequestHandler(permissionHandler);
};


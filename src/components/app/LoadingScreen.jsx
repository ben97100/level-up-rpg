/**
 * Écran de chargement (D-24) : titre, barre et pourcentage pendant le préchargement des images du démarrage,
 * puis le jeu. Mêmes couleurs que l'écran de `index.html`, affiché avant le JavaScript, pour éviter un saut.
 * Textes traduits (D-23) : clés `loading.*` de src/i18n/locales/.
 */
import { useT } from '../../i18n/useT';
import { useAssetPreload } from '../../hooks/app/useAssetPreload';

export const LoadingScreen = ({ percent }) => {
    const t = useT();
    return (
        <div className="fixed inset-0 flex flex-col items-center justify-center gap-6 bg-stone-900 text-yellow-400">
            <p className="text-5xl tracking-widest uppercase drop-shadow-[3px_3px_0_#000]">{t('loading.title')}</p>
            <div
                role="progressbar"
                aria-label={t('loading.progressLabel')}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percent}
                className="w-80 h-6 border-4 border-stone-600 bg-stone-800"
            >
                <div
                    className="h-full bg-yellow-400 transition-[width] duration-200"
                    style={{ width: `${percent}%` }}
                />
            </div>
            <p className="text-3xl">{t('loading.percent', { value: percent })}</p>
        </div>
    );
};

/** Affiche l'écran de chargement tant que les images ne sont pas prêtes, puis `children` (le jeu). */
const LoadingGate = ({ urls, loadImage, timeoutMs, children }) => {
    const { percent, ready } = useAssetPreload(urls, { loadImage, timeoutMs });
    return ready ? children : <LoadingScreen percent={percent} />;
};

export default LoadingGate;

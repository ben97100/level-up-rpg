/**
 * Boutons des coins, cœurs du joueur, tiroirs (cosmétiques, réglages, menu) et fenêtres
 * (réinitialisation, bug) de l'écran principal. D-05 étape 11 : extrait de App.jsx,
 * dans le même ordre qu'avant (l'ordre des éléments à l'écran ne change pas).
 * Taille des boutons : p-3 (12px) + icône (48px) + p-3 (12px) + bordures (4px) = 76px, + 12px d'écart.
 * Accessibilité : chaque bouton d'icône a un nom traduit (`aria-label`, et `title` en info-bulle).
 */
import { Menu, Sparkles, Maximize, Minimize, Settings, Bug } from 'lucide-react';
import PixelHeart from '../ui/PixelHeart';
import ResetModal from '../modals/ResetModal';
import BugReportModal from '../modals/BugReportModal';
import SettingsDrawer from '../drawers/SettingsDrawer';
import CosmeticsDrawer from '../drawers/CosmeticsDrawer';
import MenuDrawer from '../drawers/MenuDrawer';
import CornerButton from './CornerButton';
import DrawerBackdrop from './DrawerBackdrop';
import { useT } from '../../i18n/useT';

const MAX_HEARTS = 10;
const SECOND_SLOT = 'calc(24px + 76px + 12px)'; // 2e bouton à partir du coin

const HealthBar = ({ playerHealth }) => (
    <div className="absolute z-40 flex gap-1.5" style={{ bottom: '20px', left: '50%', transform: 'translateX(-50%)' }}>
        {Array(MAX_HEARTS)
            .fill(0)
            .map((_, i) => (
                <PixelHeart key={i} size={48} filled={i < playerHealth} />
            ))}
    </div>
);

const FullscreenButton = ({ isFullscreen, onToggle }) => {
    const t = useT();
    const label = t(isFullscreen ? 'a11y.exitFullscreen' : 'a11y.enterFullscreen');
    return (
        <CornerButton onClick={onToggle} style={{ top: '24px', right: SECOND_SLOT }} aria-label={label} title={label}>
            {isFullscreen ? <Minimize size={48} /> : <Maximize size={48} />}
        </CornerButton>
    );
};

/**
 * @param {{ panels: object, playerHealth: number, isFullscreen: boolean, onToggleFullscreen: () => void,
 *   cosmetics: object, settings: object, menu: { skills, stats }, onResetConfirm: () => void,
 *   bugReportWhere?: object }} props
 *   cosmetics / settings : props transmises telles quelles aux tiroirs.
 *   bugReportWhere (D-94) : où en est le joueur, joint au rapport de bug.
 */
const GameMenus = ({
    panels,
    playerHealth,
    isFullscreen,
    onToggleFullscreen,
    cosmetics,
    settings,
    menu,
    onResetConfirm,
    bugReportWhere = null,
}) => {
    const t = useT();
    const named = (key) => ({ 'aria-label': t(key), title: t(key) });
    return (
        <>
            <CornerButton
                onClick={() => panels.openDrawer('settings')}
                style={{ top: '24px', left: '24px' }}
                {...named('a11y.openSettings')}
            >
                <Settings size={48} className="text-slate-400" />
            </CornerButton>
            <CornerButton
                onClick={() => panels.openDrawer('cosmetics')}
                style={{ top: '24px', left: SECOND_SLOT }}
                {...named('a11y.openCosmetics')}
            >
                <Sparkles size={48} className="text-purple-400" />
            </CornerButton>
            <HealthBar playerHealth={playerHealth} />

            <DrawerBackdrop isOpen={panels.isOpen.cosmetics} onClose={panels.closeDrawer} />
            <CosmeticsDrawer isOpen={panels.isOpen.cosmetics} {...cosmetics} />
            <DrawerBackdrop isOpen={panels.isOpen.settings} onClose={panels.closeDrawer} />
            <SettingsDrawer isOpen={panels.isOpen.settings} onReset={panels.openReset} {...settings} />
            <ResetModal isOpen={panels.isOpen.reset} onClose={panels.closeReset} onConfirm={onResetConfirm} />
            <BugReportModal isOpen={panels.isOpen.bugReport} onClose={panels.closeBugReport} where={bugReportWhere} />

            <FullscreenButton isFullscreen={isFullscreen} onToggle={onToggleFullscreen} />
            <CornerButton
                onClick={() => panels.openDrawer('menu')}
                style={{ top: '24px', right: '24px' }}
                {...named('a11y.openAchievements')}
            >
                <Menu size={48} />
            </CornerButton>
            <DrawerBackdrop isOpen={panels.isOpen.menu} onClose={panels.closeDrawer} />
            <MenuDrawer isOpen={panels.isOpen.menu} skills={menu.skills} stats={menu.stats} />

            <CornerButton
                onClick={panels.openBugReport}
                style={{ bottom: '24px', right: '24px' }}
                {...named('a11y.reportBug')}
            >
                <Bug size={48} className="text-red-400" />
            </CornerButton>
        </>
    );
};

export default GameMenus;

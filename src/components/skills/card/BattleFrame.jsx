/**
 * Cadre du combat (D-06 étape 5), extrait de SkillCard.jsx : la carte agrandie (×1,5) au centre de l'écran,
 * dans un portail React, et un panneau d'informations à côté. Clic sur le fond : quitter le combat.
 */
import ReactDOM from 'react-dom';

const BattleFrame = ({ onEndBattle, sidePanel, children }) =>
    ReactDOM.createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={onEndBattle}>
            <div className="flex items-center justify-center relative" onClick={(e) => e.stopPropagation()}>
                {/* Carte de combat, au centre */}
                <div
                    style={{
                        transform: 'scale(1.5)',
                        transformOrigin: 'center center',
                    }}
                >
                    {children}
                </div>
                {sidePanel}
            </div>
        </div>,
        document.body,
    );

export default BattleFrame;
